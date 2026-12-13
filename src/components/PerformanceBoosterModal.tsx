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
import { useLanguage } from '../contexts/LanguageContext';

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
  const { isEn, bi } = useLanguage();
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

  const deviceLabelText = isEn
    ? diag?.device.deviceType === 'mobile'
      ? 'Mobile Phone'
      : diag?.device.deviceType === 'tablet'
        ? 'Tablet'
        : 'Desktop / Laptop'
    : diag?.device.deviceLabel || 'Thiết bị';

  const handleTogglePerfMode = (nextMode: PerformanceMode) => {
    setPerformanceMode(nextMode);
    setPerfModeState(nextMode);
    if (nextMode === 'turbo') {
      setEffectsEnabled(false);
      showToast?.(
        bi(
          '⚡ Đã bật Chế độ Siêu mượt (Turbo) — Tắt hiệu ứng nặng để thao tác nhanh hơn!',
          'Turbo Mode enabled — heavy visual effects disabled for faster response!'
        )
      );
    } else {
      setEffectsEnabled(true);
      showToast?.(
        bi(
          '✨ Đã chuyển về Chế độ Chuẩn (đầy đủ hiệu ứng 4 mùa).',
          'Switched back to Standard Mode (full animations enabled).'
        )
      );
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
        summaryParts.push(
          bi(
            `giải phóng ~${formatBytesVi(result.totalFreedBytesApprox)}`,
            `freed ~${formatBytesVi(result.totalFreedBytesApprox)}`
          )
        );
      }
      if (result.freedRamEntries > 0) {
        summaryParts.push(
          bi(`dọn ${result.freedRamEntries} bộ đệm RAM`, `cleared ${result.freedRamEntries} RAM entries`)
        );
      }
      if (result.prunedVersionsCount > 0) {
        summaryParts.push(
          bi(`thu gọn ${result.prunedVersionsCount} bản nháp cũ`, `pruned ${result.prunedVersionsCount} old drafts`)
        );
      }
      if (result.clearedCacheBuckets > 0) {
        summaryParts.push(
          bi(
            `làm sạch ${result.clearedCacheBuckets} kho đệm trình duyệt`,
            `cleared ${result.clearedCacheBuckets} cache buckets`
          )
        );
      }
      if (result.turboEnabled) {
        summaryParts.push(bi('bật Siêu mượt', 'Turbo Mode active'));
      }
      showToast?.(
        bi(
          `⚡ Đã dọn dẹp & tăng tốc xong (${result.durationMs}ms)${summaryParts.length > 0 ? ': ' + summaryParts.join(', ') : ''}!`,
          `Cleanup & boost complete (${result.durationMs}ms)${summaryParts.length > 0 ? ': ' + summaryParts.join(', ') : ''}!`
        )
      );
    } finally {
      setIsCleaning(false);
    }
  };

  const handleSoftReload = () => {
    showToast?.(
      bi(
        '🔄 Đang làm mới bộ nhớ trình duyệt (giữ nguyên toàn bộ giáo án đã lưu)...',
        'Refreshing browser memory (all saved lesson plans stay intact)...'
      )
    );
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
      ? {
          label: bi('Nên dọn dẹp & tăng tốc', 'Cleanup recommended'),
          cls: 'bg-amber-100 text-amber-900 border-amber-300'
        }
      : diag?.healthLevel === 'moderate'
        ? {
            label: bi('Có bộ nhớ tạm có thể dọn', 'Temporary cache ready to clear'),
            cls: 'bg-sky-100 text-sky-900 border-sky-300'
          }
        : {
            label: bi('Đang gọn nhẹ & mượt', 'Lightweight & fast'),
            cls: 'bg-emerald-100 text-emerald-900 border-emerald-300'
          };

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
                {bi('Dọn Dẹp & Tăng Tốc Ứng Dụng', 'Speed Boost & Safe Cleanup')}
              </h2>
              <p className="text-xs text-emerald-100 flex items-center gap-1.5 mt-0.5 truncate">
                <DeviceIcon className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {deviceLabelText}
                  {diag?.device.memoryGb ? ` · RAM ~${diag.device.memoryGb}GB` : ''}
                  {perfMode === 'turbo'
                    ? bi(' · Đang bật Siêu mượt', ' · Turbo Mode On')
                    : bi(' · Chế độ Chuẩn', ' · Standard Mode')}
                </span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[38px] min-w-[38px] rounded-xl bg-white/15 hover:bg-white/25 text-white flex items-center justify-center shrink-0 cursor-pointer"
            aria-label={bi('Đóng cửa sổ tăng tốc', 'Close Speed Boost dialog')}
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
              {isEn ? (
                <>
                  <strong>100% Safe Cleanup:</strong> Only clears temporary memory, redundant image/SVG buffers, and old auto-drafts.{' '}
                  <strong>Never deletes</strong> your saved lesson plans, curriculum maps, custom formations, or school profile.
                </>
              ) : (
                <>
                  <strong>An toàn tuyệt đối 100%:</strong> Chỉ dọn bộ nhớ tạm, bộ đệm ảnh/SVG dư thừa và bản nháp tự động cũ.{' '}
                  <strong>Không xóa</strong> giáo án đã lưu, PPCT 5 khối, sơ đồ tự thiết kế hay tài khoản của thầy cô.
                </>
              )}
            </p>
          </div>

          {/* Live Status & Diagnostics Grid */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-xs font-extrabold text-slate-700 flex items-center gap-1.5">
                <Gauge className="w-4 h-4 text-emerald-600" />
                {bi('Tình trạng bộ nhớ hiện tại', 'Current Memory & Cache Status')}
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
                  title={bi('Quét lại bộ nhớ', 'Rescan memory')}
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isScanning ? 'animate-spin' : ''}`} />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
                  <Layers className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                  <span>{bi('Bộ đệm RAM sơ đồ', 'Diagram RAM Cache')}</span>
                </div>
                <div className="text-base font-extrabold text-slate-900 mt-1 tabular-nums">
                  {diag ? bi(`${diag.formationRamEntries} mục`, `${diag.formationRamEntries} items`) : '—'}
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                  {diag
                    ? bi(
                        `~${formatBytesVi(diag.formationRamBytes)} · ${diag.domImagesCount} ảnh trên trang`,
                        `~${formatBytesVi(diag.formationRamBytes)} · ${diag.domImagesCount} images loaded`
                      )
                    : bi('Đang đo...', 'Scanning...')}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
                  <Trash2 className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span>{bi('Rác bộ nhớ nhanh', 'Temporary Storage')}</span>
                </div>
                <div className="text-base font-extrabold text-slate-900 mt-1 tabular-nums">
                  {diag ? formatBytesVi(diag.disposableLocalStorageBytes) : '—'}
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                  {diag
                    ? bi(
                        `${diag.disposableLocalStorageKeysCount} khóa thừa / Tổng ${formatBytesVi(diag.localStorageTotalBytes)}`,
                        `${diag.disposableLocalStorageKeysCount} temp keys / Total ${formatBytesVi(diag.localStorageTotalBytes)}`
                      )
                    : bi('Đang đo...', 'Scanning...')}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
                  <History className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                  <span>{bi('Bản nháp cũ thừa', 'Old Auto-Drafts')}</span>
                </div>
                <div className="text-base font-extrabold text-slate-900 mt-1 tabular-nums">
                  {diag ? bi(`${diag.prunableVersionsCount} bản`, `${diag.prunableVersionsCount} drafts`) : '—'}
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                  {diag
                    ? bi(
                        `Tiết kiệm ~${formatBytesVi(diag.prunableVersionsBytes)}`,
                        `Reclaim ~${formatBytesVi(diag.prunableVersionsBytes)}`
                      )
                    : bi('Đang đo...', 'Scanning...')}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
                  <HardDrive className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>{bi('Kho đệm Offline', 'Offline Asset Cache')}</span>
                </div>
                <div className="text-base font-extrabold text-slate-900 mt-1 tabular-nums">
                  {diag ? `${diag.indexedDbUsedMB.toFixed(1)} MB` : '—'}
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                  {diag
                    ? bi(
                        `${diag.pwaCacheEntriesCount} tệp đệm · Hạn mức ${diag.storageQuotaLabel}`,
                        `${diag.pwaCacheEntriesCount} cached files · Quota ${diag.storageQuotaLabel}`
                      )
                    : bi('Đang đo...', 'Scanning...')}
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
                  {bi(
                    `Đã dọn dẹp & tăng tốc thành công trong ${lastResult.durationMs}ms!`,
                    `Cleaned & boosted in ${lastResult.durationMs}ms!`
                  )}
                </div>
                <div className="text-emerald-50 mt-0.5">
                  {isEn ? (
                    <>
                      Freed ~<strong>{formatBytesVi(lastResult.totalFreedBytesApprox)}</strong> · Cleared{' '}
                      <strong>{lastResult.freedRamEntries}</strong> RAM entries · Removed{' '}
                      <strong>{lastResult.clearedLocalStorageKeys}</strong> temp keys
                      {lastResult.prunedVersionsCount > 0 && (
                        <> · Pruned <strong>{lastResult.prunedVersionsCount}</strong> old drafts</>
                      )}
                      {lastResult.clearedCacheBuckets > 0 && (
                        <> · Cleared <strong>{lastResult.clearedCacheBuckets}</strong> asset cache buckets</>
                      )}
                      .
                    </>
                  ) : (
                    <>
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
                    </>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Cleanup Options & Primary 1-Click Boost CTA */}
          <div className="rounded-2xl border border-slate-200 bg-white p-3.5 space-y-3">
            <p className="text-xs font-extrabold text-slate-800">
              {bi('Tùy chọn dọn dẹp 1 chạm', 'One-Click Cleanup Options')}
            </p>

            <div className="space-y-2 text-xs text-slate-700">
              <label className="flex items-start gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={optEnableTurbo}
                  onChange={(e) => setOptEnableTurbo(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded accent-emerald-600"
                />
                <span>
                  {isEn ? (
                    <>
                      <strong className="text-slate-900">Enable Turbo Speed Mode</strong> — Disables heavy blurs, ambient particles, and auto-slides (great on phones and older laptops).
                    </>
                  ) : (
                    <>
                      <strong className="text-slate-900">Bật kèm Chế độ Siêu mượt (Turbo)</strong> — Tắt hiệu ứng mờ nền, hạt rơi 4 mùa &amp; chuyển slide tự động (rất hiệu quả trên điện thoại và laptop cũ).
                    </>
                  )}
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
                  {isEn ? (
                    <>
                      <strong className="text-slate-900">Prune old auto-saved drafts</strong> — Always keeps starred versions and the 2 most recent revisions per lesson.
                    </>
                  ) : (
                    <>
                      <strong className="text-slate-900">Thu gọn bản nháp tự động cũ</strong> — Luôn giữ lại bản gắn sao ★ và 2 phiên bản gần nhất của từng tiết.
                    </>
                  )}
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
                  {isEn ? (
                    <>
                      <strong className="text-slate-900">Deep-clean offline image &amp; audio cache</strong> — Visuals automatically re-fetch fresh copies when opened.
                    </>
                  ) : (
                    <>
                      <strong className="text-slate-900">Dọn sâu bộ đệm ảnh &amp; âm thanh PWA cũ</strong> — Ảnh SGK sẽ tự tải lại bản mới nhất khi mở.
                    </>
                  )}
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
                  <span>{bi('Đang dọn dẹp & tối ưu tốc độ...', 'Cleaning & optimizing performance...')}</span>
                </>
              ) : (
                <>
                  <Zap className="w-4 h-4 text-amber-200" />
                  <span>{bi('Dọn Dẹp & Tăng Tốc Ngay', 'Clean & Boost Now')}</span>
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
                  {bi('Chế độ hiển thị & tốc độ phản hồi', 'Display & Responsiveness Mode')}
                </p>
                <p className="text-[11px] text-slate-600 mt-0.5">
                  {bi(
                    'Áp dụng ngay lập tức cho cả Máy tính & Điện thoại',
                    'Applies immediately on both desktop and mobile'
                  )}
                </p>
              </div>
              {diag?.device.isLowSpecRecommended && perfMode !== 'turbo' && (
                <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 text-[10.5px] font-bold border border-amber-300 whitespace-nowrap">
                  {bi('Khuyên bật', 'Recommended')}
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
                  <span>{bi('Siêu mượt (Turbo)', 'Turbo (Ultra-Fast)')}</span>
                </div>
                <div className={`text-[10.5px] mt-0.5 leading-snug ${perfMode === 'turbo' ? 'text-emerald-50' : 'text-slate-500'}`}>
                  {bi('Phản hồi 0ms · Tắt hiệu ứng nặng', 'Instant UI · No heavy animations')}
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
                  <span>{bi('Chuẩn (Đầy đủ)', 'Standard (Full)')}</span>
                </div>
                <div className={`text-[10.5px] mt-0.5 leading-snug ${perfMode === 'standard' ? 'text-blue-100' : 'text-slate-500'}`}>
                  {bi('Hiệu ứng 4 mùa & chuyển cảnh mượt', 'Full animations & smooth transitions')}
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
                      ? bi(
                          '⚡ Đã thu gọn Banner đầu trang để tăng không gian soạn bài & giảm tải cuộn!',
                          'Top hero banner collapsed for more workspace!'
                        )
                      : bi('🖼️ Đã mở lại Banner đầu trang.', 'Top hero banner restored.')
                  );
                }}
                className="min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
              >
                {bannerCollapsed
                  ? bi('Hiện lại Banner đầu trang', 'Show Top Banner')
                  : bi('Thu gọn Banner đầu trang (nhẹ hơn)', 'Collapse Top Banner (Lighter)')}
              </button>

              <button
                type="button"
                onClick={handleSoftReload}
                className="min-h-[36px] px-3 py-1.5 rounded-lg border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-900 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                title={bi(
                  'Tải lại trang nhẹ để giải phóng toàn bộ RAM sau nhiều giờ làm việc',
                  'Reload page cleanly to reclaim full RAM after long sessions'
                )}
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>{bi('Làm mới RAM trang', 'Refresh Page RAM')}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
