import React, { useCallback, useEffect, useState } from 'react';
import {
  Zap,
  X,
  Trash2,
  ShieldCheck,
  Smartphone,
  Monitor,
  Tablet,
  RefreshCw,
  CheckCircle2,
  Gauge,
  HardDrive,
  Layers,
  History,
  Sparkles
} from 'lucide-react';
import {
  PerformanceDiagnostics,
  PerformanceMode,
  SafeCleanupResult,
  formatBytesVi,
  getPerformanceDiagnostics,
  getPerformanceMode,
  runSafeCleanupAndBoost,
  setPerformanceMode
} from '../utils/performanceBooster';
import type { PlanVersionStore } from '../utils/planVersionHistory';
import { useSeasonTheme } from '../contexts/SeasonThemeContext';

interface PerformanceBoosterModalProps {
  isOpen: boolean;
  onClose: () => void;
  planVersionStore: PlanVersionStore;
  onPruneOldVersions: () => { removedCount: number; freedBytesApprox: number } | null;
  showToast?: (msg: string) => void;
}

export const PerformanceBoosterModal: React.FC<PerformanceBoosterModalProps> = ({
  isOpen,
  onClose,
  planVersionStore,
  onPruneOldVersions,
  showToast
}) => {
  const { bannerCollapsed, setBannerCollapsed, setEffectsEnabled } = useSeasonTheme();
  const [diag, setDiag] = useState<PerformanceDiagnostics | null>(null);
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [isCleaning, setIsCleaning] = useState<boolean>(false);
  const [perfMode, setPerfModeState] = useState<PerformanceMode>(() => getPerformanceMode());
  const [optPruneDrafts, setOptPruneDrafts] = useState<boolean>(true);
  const [optEnableTurbo, setOptEnableTurbo] = useState<boolean>(true);
  const [optClearPwaCache, setOptClearPwaCache] = useState<boolean>(false);
  const [lastResult, setLastResult] = useState<SafeCleanupResult | null>(null);

  const refreshDiagnostics = useCallback(async () => {
    setIsScanning(true);
    try {
      const next = await getPerformanceDiagnostics(planVersionStore);
      setDiag(next);
      setPerfModeState(next.mode);
    } finally {
      setIsScanning(false);
    }
  }, [planVersionStore]);

  useEffect(() => {
    if (!isOpen) return;
    setLastResult(null);
    refreshDiagnostics();
  }, [isOpen, refreshDiagnostics]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleTogglePerfMode = (nextMode: PerformanceMode) => {
    setPerformanceMode(nextMode);
    setPerfModeState(nextMode);
    if (nextMode === 'turbo') {
      setEffectsEnabled(false);
      showToast?.('⚡ Đã bật Chế độ Siêu mượt (Turbo) — Tắt hiệu ứng nặng để thao tác nhanh hơn!');
    } else {
      setEffectsEnabled(true);
      showToast?.('✨ Đã chuyển về Chế độ Chuẩn (đầy đủ hiệu ứng 4 mùa).');
    }
    refreshDiagnostics();
  };

  const handleRunCleanup = async () => {
    setIsCleaning(true);
    try {
      const result = await runSafeCleanupAndBoost({
        pruneOldDrafts: optPruneDrafts,
        clearBrowserAssetCache: optClearPwaCache,
        enableTurboMode: optEnableTurbo ? true : undefined,
        onPruneVersions: optPruneDrafts ? onPruneOldVersions : undefined
      });
      if (optEnableTurbo) {
        setEffectsEnabled(false);
        setPerfModeState('turbo');
      }
      setLastResult(result);
      await refreshDiagnostics();
      const summaryParts: string[] = [];
      if (result.totalFreedBytesApprox > 0) {
        summaryParts.push(`giải phóng ~${formatBytesVi(result.totalFreedBytesApprox)}`);
      }
      if (result.freedRamEntries > 0) {
        summaryParts.push(`dọn ${result.freedRamEntries} bộ đệm RAM`);
      }
      if (result.prunedVersionsCount > 0) {
        summaryParts.push(`thu gọn ${result.prunedVersionsCount} bản nháp cũ`);
      }
      if (result.clearedCacheBuckets > 0) {
        summaryParts.push(`làm sạch ${result.clearedCacheBuckets} kho đệm trình duyệt`);
      }
      if (result.turboEnabled) {
        summaryParts.push('bật Siêu mượt');
      }
      showToast?.(
        `⚡ Đã dọn dẹp & tăng tốc xong (${result.durationMs}ms)${summaryParts.length > 0 ? ': ' + summaryParts.join(', ') : ''}!`
      );
    } finally {
      setIsCleaning(false);
    }
  };

  const handleSoftReload = () => {
    showToast?.('🔄 Đang làm mới bộ nhớ trình duyệt (giữ nguyên toàn bộ giáo án đã lưu)...');
    window.setTimeout(() => {
      window.location.reload();
    }, 250);
  };

  const DeviceIcon =
    diag?.device.deviceType === 'mobile'
      ? Smartphone
      : diag?.device.deviceType === 'tablet'
        ? Tablet
        : Monitor;

  const healthBadge =
    diag?.healthLevel === 'heavy'
      ? { label: 'Nên dọn dẹp & tăng tốc', cls: 'bg-amber-100 text-amber-900 border-amber-300' }
      : diag?.healthLevel === 'moderate'
        ? { label: 'Có bộ nhớ tạm có thể dọn', cls: 'bg-sky-100 text-sky-900 border-sky-300' }
        : { label: 'Đang gọn nhẹ & mượt', cls: 'bg-emerald-100 text-emerald-900 border-emerald-300' };

  return (
    <div
      className="fixed inset-0 z-[90] bg-slate-900/55 flex items-end sm:items-center justify-center p-0 sm:p-4 no-print"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="perf-booster-title"
    >
      <div
        className="w-full sm:max-w-xl max-h-[92vh] bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 sm:px-5 py-4 bg-gradient-to-r from-emerald-700 via-teal-700 to-sky-700 text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
              <Zap className="w-5 h-5 text-amber-300" />
            </div>
            <div className="min-w-0">
              <h2 id="perf-booster-title" className="text-base sm:text-lg font-extrabold leading-tight truncate">
                Dọn Dẹp &amp; Tăng Tốc Ứng Dụng
              </h2>
              <p className="text-xs text-emerald-100 flex items-center gap-1.5 mt-0.5 truncate">
                <DeviceIcon className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {diag?.device.deviceLabel || 'Thiết bị'}
                  {diag?.device.memoryGb ? ` · RAM ~${diag.device.memoryGb}GB` : ''}
                  {perfMode === 'turbo' ? ' · Đang bật Siêu mượt' : ' · Chế độ Chuẩn'}
                </span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[38px] min-w-[38px] rounded-xl bg-white/15 hover:bg-white/25 text-white flex items-center justify-center shrink-0 cursor-pointer"
            aria-label="Đóng cửa sổ tăng tốc"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto overscroll-contain p-4 sm:p-5 space-y-4">
          {/* Safety Guarantee */}
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-emerald-950">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              <strong>An toàn tuyệt đối 100%:</strong> Chỉ dọn bộ nhớ tạm, bộ đệm ảnh/SVG dư thừa và bản nháp tự động cũ.{' '}
              <strong>Không xóa</strong> giáo án đã lưu, PPCT 5 khối, sơ đồ tự thiết kế hay tài khoản của thầy cô.
            </p>
          </div>

          {/* Live Status & Diagnostics Grid */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-xs font-extrabold text-slate-700 flex items-center gap-1.5">
                <Gauge className="w-4 h-4 text-emerald-600" />
                Tình trạng bộ nhớ hiện tại
              </span>
              <div className="flex items-center gap-1.5">
                {diag && (
                  <span className={`px-2 py-0.5 rounded-md border text-[11px] font-bold ${healthBadge.cls}`}>
                    {healthBadge.label}
                  </span>
                )}
                <button
                  type="button"
                  onClick={refreshDiagnostics}
                  disabled={isScanning}
                  className="p-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600 cursor-pointer"
                  title="Quét lại bộ nhớ"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isScanning ? 'animate-spin' : ''}`} />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
                  <Layers className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                  <span>Bộ đệm RAM sơ đồ</span>
                </div>
                <div className="text-base font-extrabold text-slate-900 mt-1 tabular-nums">
                  {diag ? `${diag.formationRamEntries} mục` : '—'}
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                  {diag ? `~${formatBytesVi(diag.formationRamBytes)} · ${diag.domImagesCount} ảnh trên trang` : 'Đang đo...'}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
                  <Trash2 className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span>Rác bộ nhớ nhanh</span>
                </div>
                <div className="text-base font-extrabold text-slate-900 mt-1 tabular-nums">
                  {diag ? formatBytesVi(diag.disposableLocalStorageBytes) : '—'}
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                  {diag ? `${diag.disposableLocalStorageKeysCount} khóa thừa / Tổng ${formatBytesVi(diag.localStorageTotalBytes)}` : 'Đang đo...'}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
                  <History className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                  <span>Bản nháp cũ thừa</span>
                </div>
                <div className="text-base font-extrabold text-slate-900 mt-1 tabular-nums">
                  {diag ? `${diag.prunableVersionsCount} bản` : '—'}
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                  {diag ? `Tiết kiệm ~${formatBytesVi(diag.prunableVersionsBytes)}` : 'Đang đo...'}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
                  <HardDrive className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>Kho đệm Offline</span>
                </div>
                <div className="text-base font-extrabold text-slate-900 mt-1 tabular-nums">
                  {diag ? `${diag.indexedDbUsedMB.toFixed(1)} MB` : '—'}
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                  {diag ? `${diag.pwaCacheEntriesCount} tệp đệm · Hạn mức ${diag.storageQuotaLabel}` : 'Đang đo...'}
                </div>
              </div>
            </div>
          </div>

          {/* Cleanup Success Result Banner */}
          {lastResult && (
            <div className="rounded-xl bg-emerald-600 text-white px-4 py-3 flex items-start gap-2.5 shadow-sm">
              <CheckCircle2 className="w-5 h-5 text-emerald-100 shrink-0 mt-0.5" />
              <div className="text-xs leading-relaxed">
                <div className="font-extrabold text-sm">
                  Đã dọn dẹp &amp; tăng tốc thành công trong {lastResult.durationMs}ms!
                </div>
                <div className="text-emerald-50 mt-0.5">
                  Giải phóng bộ nhớ tạm ~<strong>{formatBytesVi(lastResult.totalFreedBytesApprox)}</strong> · Làm sạch{' '}
                  <strong>{lastResult.freedRamEntries}</strong> đệm RAM · Xóa{' '}
                  <strong>{lastResult.clearedLocalStorageKeys}</strong> khóa đệm thừa
                  {lastResult.prunedVersionsCount > 0 && (
                    <> · Thu gọn <strong>{lastResult.prunedVersionsCount}</strong> bản nháp cũ</>
                  )}
                  {lastResult.clearedCacheBuckets > 0 && (
                    <> · Dọn <strong>{lastResult.clearedCacheBuckets}</strong> kho đệm ảnh/âm thanh</>
                  )}
                  .
                </div>
              </div>
            </div>
          )}

          {/* Cleanup Options & Primary 1-Click Boost CTA */}
          <div className="rounded-2xl border border-slate-200 bg-white p-3.5 space-y-3">
            <p className="text-xs font-extrabold text-slate-800">Tùy chọn dọn dẹp 1 chạm</p>

            <div className="space-y-2 text-xs text-slate-700">
              <label className="flex items-start gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={optEnableTurbo}
                  onChange={(e) => setOptEnableTurbo(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded accent-emerald-600"
                />
                <span>
                  <strong className="text-slate-900">Bật kèm Chế độ Siêu mượt (Turbo)</strong> — Tắt hiệu ứng mờ nền, hạt rơi 4 mùa &amp; chuyển slide tự động (rất hiệu quả trên điện thoại và laptop cũ).
                </span>
              </label>

              <label className="flex items-start gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={optPruneDrafts}
                  onChange={(e) => setOptPruneDrafts(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded accent-emerald-600"
                />
                <span>
                  <strong className="text-slate-900">Thu gọn bản nháp tự động cũ</strong> — Luôn giữ lại bản gắn sao ★ và 2 phiên bản gần nhất của từng tiết.
                </span>
              </label>

              <label className="flex items-start gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={optClearPwaCache}
                  onChange={(e) => setOptClearPwaCache(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded accent-emerald-600"
                />
                <span>
                  <strong className="text-slate-900">Dọn sâu bộ đệm ảnh &amp; âm thanh PWA cũ</strong> — Ảnh SGK sẽ tự tải lại bản mới nhất khi mở.
                </span>
              </label>
            </div>

            <button
              type="button"
              onClick={handleRunCleanup}
              disabled={isCleaning}
              className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] disabled:opacity-60 text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-sm cursor-pointer"
            >
              {isCleaning ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Đang dọn dẹp &amp; tối ưu tốc độ...</span>
                </>
              ) : (
                <>
                  <Zap className="w-4 h-4 text-amber-200" />
                  <span>Dọn Dẹp &amp; Tăng Tốc Ngay</span>
                </>
              )}
            </button>
          </div>

          {/* Dedicated Turbo Speed Mode Switcher + Quick Banner Collapse */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                  Chế độ hiển thị &amp; tốc độ phản hồi
                </p>
                <p className="text-[11px] text-slate-600 mt-0.5">
                  Áp dụng ngay lập tức cho cả Máy tính &amp; Điện thoại
                </p>
              </div>
              {diag?.device.isLowSpecRecommended && perfMode !== 'turbo' && (
                <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 text-[10.5px] font-bold border border-amber-300 whitespace-nowrap">
                  Khuyên bật
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleTogglePerfMode('turbo')}
                aria-pressed={perfMode === 'turbo'}
                className={`min-h-[54px] p-2.5 rounded-xl border text-left cursor-pointer ${
                  perfMode === 'turbo'
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                    : 'bg-white text-slate-800 border-slate-200 hover:border-emerald-300'
                }`}
              >
                <div className="text-xs font-extrabold flex items-center gap-1.5">
                  <Zap className={`w-3.5 h-3.5 ${perfMode === 'turbo' ? 'text-amber-200' : 'text-emerald-600'}`} />
                  <span>Siêu mượt (Turbo)</span>
                </div>
                <div className={`text-[10.5px] mt-0.5 leading-snug ${perfMode === 'turbo' ? 'text-emerald-50' : 'text-slate-500'}`}>
                  Phản hồi 0ms · Tắt hiệu ứng nặng
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleTogglePerfMode('standard')}
                aria-pressed={perfMode === 'standard'}
                className={`min-h-[54px] p-2.5 rounded-xl border text-left cursor-pointer ${
                  perfMode === 'standard'
                    ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                    : 'bg-white text-slate-800 border-slate-200 hover:border-blue-300'
                }`}
              >
                <div className="text-xs font-extrabold flex items-center gap-1.5">
                  <Sparkles className={`w-3.5 h-3.5 ${perfMode === 'standard' ? 'text-blue-100' : 'text-blue-600'}`} />
                  <span>Chuẩn (Đầy đủ)</span>
                </div>
                <div className={`text-[10.5px] mt-0.5 leading-snug ${perfMode === 'standard' ? 'text-blue-100' : 'text-slate-500'}`}>
                  Hiệu ứng 4 mùa &amp; chuyển cảnh mượt
                </div>
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-200">
              <button
                type="button"
                onClick={() => {
                  const next = !bannerCollapsed;
                  setBannerCollapsed(next);
                  showToast?.(
                    next
                      ? '⚡ Đã thu gọn Banner đầu trang để tăng không gian soạn bài & giảm tải cuộn!'
                      : '🖼️ Đã mở lại Banner đầu trang.'
                  );
                }}
                className="min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
              >
                {bannerCollapsed ? 'Hiện lại Banner đầu trang' : 'Thu gọn Banner đầu trang (nhẹ hơn)'}
              </button>

              <button
                type="button"
                onClick={handleSoftReload}
                className="min-h-[36px] px-3 py-1.5 rounded-lg border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-900 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                title="Tải lại trang nhẹ để giải phóng toàn bộ RAM sau nhiều giờ làm việc"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Làm mới RAM trang</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
