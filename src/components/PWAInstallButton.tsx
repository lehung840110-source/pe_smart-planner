import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Download,
  MonitorDown,
  X,
  CheckCircle2,
  Laptop,
  Smartphone,
  HardDriveDownload,
  WifiOff,
  Share,
  ExternalLink,
  FolderArchive,
  Database,
  Loader2,
  ShieldCheck,
  RefreshCw,
  ChevronDown
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import {
  getOfflineReadinessStats,
  OfflineReadinessStats,
  OfflineWarmupProgress,
  warmOfflineResources
} from '../utils/pwaManager';

interface PWAInstallButtonProps {
  variant?: 'desktop' | 'mobile';
  onAfterClick?: () => void;
  showToast?: (msg: string) => void;
}

const START_BAT_CONTENT = `@echo off
chcp 65001 >nul
title PE SmartPlan 2.0 - Khoi dong che do Offline
cd /d "%~dp0\\.."

where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [LOI] May tinh chua cai Node.js. Hay cai tai https://nodejs.org
    pause
    exit /b 1
)

if not exist "node_modules" call npm install
if not exist "dist\\index.html" call npm run build

set NODE_ENV=production
set PORT=3000
start "" /b cmd /c "npx tsx server.ts"
timeout /t 3 /nobreak >nul

set "EDGE=%ProgramFiles(x86)%\\Microsoft\\Edge\\Application\\msedge.exe"
set "EDGE64=%ProgramFiles%\\Microsoft\\Edge\\Application\\msedge.exe"
set "CHROME=%ProgramFiles%\\Google\\Chrome\\Application\\chrome.exe"

if exist "%EDGE%" (
    start "" "%EDGE%" --app=http://localhost:3000
) else if exist "%EDGE64%" (
    start "" "%EDGE64%" --app=http://localhost:3000
) else if exist "%CHROME%" (
    start "" "%CHROME%" --app=http://localhost:3000
) else (
    start "" "http://localhost:3000"
)

echo PE SmartPlan 2.0 dang chay OFFLINE tai http://localhost:3000
pause
`;

const README_OFFLINE_CONTENT = `HƯỚNG DẪN CÀI ĐẶT OFFLINE PE SMARTPLAN 2.0 (CHUẨN PWA)
======================================================

1. CÀI TRỰC TIẾP LÊN MÁY TÍNH / ĐIỆN THOẠI (KHUYÊN DÙNG - KHÔNG CẦN CÀI THÊM PHẦN MỀM):
   - Mở trang ứng dụng bằng Chrome, Microsoft Edge (Windows/Mac/Android) hoặc Safari (iPhone/iPad).
   - Bấm nút "Cài Offline" trên thanh tiêu đề → Chọn "Cài Đặt Ngay".
   - Bấm "Tải sẵn toàn bộ ảnh SGK & học liệu Offline" để lưu đầy đủ tranh động tác & cẩm nang PDF xuống máy.
   - Từ giờ có thể mở ứng dụng từ màn hình Desktop / Điện thoại và soạn, sửa, xuất Word/PDF ngay cả khi tắt mạng.
`;

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'desktop',
  onAfterClick,
  showToast,
}) => {
  const { isInstallable, isInstalled, isIOS, isEmbeddedIframe, install } = usePWAInstall();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDownloadingKit, setIsDownloadingKit] = useState(false);
  const [isWarmingOffline, setIsWarmingOffline] = useState(false);
  const [warmupProgress, setWarmupProgress] = useState<OfflineWarmupProgress | null>(null);
  const [offlineStats, setOfflineStats] = useState<OfflineReadinessStats | null>(null);
  const warmupAbortRef = useRef<AbortController | null>(null);

  const refreshStats = useCallback(async () => {
    const stats = await getOfflineReadinessStats();
    setOfflineStats(stats);
  }, []);

  useEffect(() => {
    if (isModalOpen) {
      refreshStats();
    }
    return () => {
      if (!isModalOpen && warmupAbortRef.current) {
        warmupAbortRef.current.abort();
        warmupAbortRef.current = null;
      }
    };
  }, [isModalOpen, refreshStats]);

  // Suppress install button automatically when already running as an installed standalone PWA
  if (isInstalled) {
    return null;
  }

  const handleTriggerClick = () => {
    setIsModalOpen(true);
    onAfterClick?.();
  };

  const handleNativeInstall = async () => {
    const accepted = await install();
    if (accepted) {
      showToast?.('Đã cài đặt PE SmartPlan 2.0 lên thiết bị! Bạn có thể mở trực tiếp từ màn hình chính ở chế độ Offline.');
    }
  };

  const handleWarmOfflinePack = async () => {
    if (isWarmingOffline) {
      warmupAbortRef.current?.abort();
      warmupAbortRef.current = null;
      setIsWarmingOffline(false);
      return;
    }

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      showToast?.('Cần kết nối mạng lần đầu để tải sẵn gói ảnh SGK về máy.');
      return;
    }

    const ctrl = new AbortController();
    warmupAbortRef.current = ctrl;
    setIsWarmingOffline(true);
    setWarmupProgress({
      done: 0,
      total: 1,
      cachedCount: 0,
      failedCount: 0,
      currentLabel: 'Đang chuẩn bị danh sách ảnh SGK & học liệu...'
    });

    try {
      const result = await warmOfflineResources((p) => {
        setWarmupProgress(p);
      }, ctrl.signal);

      if (!ctrl.signal.aborted) {
        await refreshStats();
        showToast?.(
          `Đã lưu sẵn ${result.cachedCount}/${result.total} tệp ảnh SGK & học liệu để dùng Offline ngay cả khi mất mạng!`
        );
      }
    } catch {
      if (!ctrl.signal.aborted) {
        showToast?.('Không thể hoàn tất tải gói Offline lúc này, thầy cô thử lại nhé.');
      }
    } finally {
      if (warmupAbortRef.current === ctrl) {
        warmupAbortRef.current = null;
      }
      setIsWarmingOffline(false);
    }
  };

  const handleDownloadWindowsKit = async () => {
    try {
      setIsDownloadingKit(true);
      const { default: JSZip } = await import('jszip');
      const zip = new JSZip();
      const folder = zip.folder('desktop');
      folder?.file('Start-SmartPlan-Offline.bat', START_BAT_CONTENT);
      folder?.file('HUONG_DAN_CAI_DAT_OFFLINE.txt', README_OFFLINE_CONTENT);
      const blob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'PE-SmartPlan-2.0-Offline-Guide.zip';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast?.('Đã tải hướng dẫn & script chạy Offline (.zip) về máy!');
    } catch {
      showToast?.('Không thể tạo file tải xuống, thầy thử lại nhé.');
    } finally {
      setIsDownloadingKit(false);
    }
  };

  const openCurrentAppInNewTab = () => {
    const currentUrl = window.location.href;
    const link = document.createElement('a');
    link.href = currentUrl;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const progressPct =
    warmupProgress && warmupProgress.total > 0
      ? Math.min(100, Math.round((warmupProgress.done / warmupProgress.total) * 100))
      : 0;

  return (
    <>
      {variant === 'desktop' ? (
        <button
          type="button"
          onClick={handleTriggerClick}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-900 text-white font-semibold text-xs shadow-2xs transition whitespace-nowrap shrink-0 border border-slate-700 cursor-pointer"
          title="Cài đặt PE SmartPlan 2.0 thành ứng dụng PWA chạy Offline trên Máy tính & Điện thoại"
        >
          <MonitorDown className="w-3.5 h-3.5 text-sky-300 shrink-0" />
          <span className="hidden xl:inline">Cài App Offline</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={handleTriggerClick}
          className="min-h-[48px] px-3 py-2.5 rounded-xl bg-slate-100 border border-slate-300 text-slate-900 font-semibold text-xs flex items-center gap-2 text-left active:bg-slate-200 cursor-pointer"
        >
          <MonitorDown className="w-4 h-4 text-blue-600 shrink-0" />
          <span className="leading-tight flex-1">Cài App Offline (PC / ĐT)</span>
        </button>
      )}

      {isModalOpen && (
        <div
          className="fixed inset-0 z-[80] bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 no-print"
          onClick={() => setIsModalOpen(false)}
        >
          <div
            className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden max-h-[92vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-slate-900 via-blue-900 to-indigo-900 text-white px-5 py-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
                  <Laptop className="w-5 h-5 text-sky-300" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-bold leading-tight">
                    Cài Đặt Ứng Dụng PWA &amp; Dữ Liệu Chạy Offline
                  </h3>
                  <p className="text-xs text-sky-200 mt-0.5">
                    Cài ra màn hình Desktop / Điện thoại — giữ trọn tính năng Online &amp; soạn bài ngay cả khi tắt mạng
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-rose-500 text-white transition shrink-0 cursor-pointer"
                title="Đóng"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="p-5 overflow-y-auto space-y-4">
              {/* Step 1: Instant PWA Install */}
              <div className="rounded-2xl border border-blue-200 bg-blue-50/50 p-4 space-y-3">
                <div className="flex items-start gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0 mt-0.5">
                    <Download className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="text-sm font-bold text-slate-900">
                        Bước 1: Cài biểu tượng PE SmartPlan 2.0 lên thiết bị
                      </h4>
                      <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                        Khuyên dùng · PC &amp; Điện thoại
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                      Mở cửa sổ ứng dụng độc lập như phần mềm cài sẵn, không cần thanh địa chỉ trình duyệt và tự động cập nhật mỗi khi có bản nâng cấp mới.
                    </p>
                  </div>
                </div>

                {isInstallable ? (
                  <button
                    type="button"
                    onClick={handleNativeInstall}
                    className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs sm:text-sm shadow-sm transition flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <MonitorDown className="w-4 h-4" />
                    <span>Cài Đặt Ngay Lên Thiết Bị (PE SmartPlan 2.0)</span>
                  </button>
                ) : isIOS ? (
                  <div className="rounded-xl bg-white border border-blue-200 p-3 text-xs text-slate-700 space-y-1.5">
                    <div className="font-bold text-slate-900 flex items-center gap-1.5">
                      <Smartphone className="w-4 h-4 text-blue-600" />
                      <span>Hướng dẫn cài trên iPhone / iPad (Safari):</span>
                    </div>
                    <p>
                      1. Bấm nút <Share className="w-3.5 h-3.5 inline text-blue-600" /> <strong>Chia sẻ</strong> trên thanh công cụ Safari.
                    </p>
                    <p>
                      2. Cuộn xuống chọn <strong>Thêm vào Màn hình chính (Add to Home Screen)</strong> → bấm <strong>Thêm</strong>.
                    </p>
                  </div>
                ) : (
                  <div className="rounded-xl bg-white border border-blue-200 p-3.5 text-xs text-slate-700 space-y-2">
                    {isEmbeddedIframe && (
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-100">
                        <span className="text-amber-800 font-medium">
                          Trình duyệt chỉ hiện nút cài đặt nhanh khi mở ứng dụng ở tab riêng:
                        </span>
                        <button
                          type="button"
                          onClick={openCurrentAppInNewTab}
                          className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs whitespace-nowrap transition shrink-0 cursor-pointer"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>Mở tab riêng để cài</span>
                        </button>
                      </div>
                    )}
                    <p>
                      <strong>Trên Google Chrome / Microsoft Edge (Windows, Mac, Android):</strong>
                    </p>
                    <ol className="list-decimal pl-4 space-y-1 text-slate-600">
                      <li>
                        Nhìn góc phải thanh địa chỉ, bấm biểu tượng <strong>Cài đặt ứng dụng</strong> hoặc mở menu <strong>⋮ → Cài đặt ứng dụng / Thêm vào màn hình chính</strong>.
                      </li>
                      <li>
                        Bấm <strong>Cài đặt (Install)</strong> → Biểu tượng <strong>PE SmartPlan 2.0</strong> sẽ hiện ngay ngoài màn hình chính.
                      </li>
                    </ol>
                  </div>
                )}
              </div>

              {/* Step 2: 1-Click Offline Data Pack Warmup */}
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4 space-y-3">
                <div className="flex items-start gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 mt-0.5">
                    <Database className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h4 className="text-sm font-bold text-slate-900">
                      Bước 2: Tải sẵn toàn bộ ảnh SGK &amp; học liệu dùng Offline
                    </h4>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                      Lưu trước trọn bộ ảnh động tác chuẩn SGK, hình minh họa, banner và Cẩm nang PDF vào bộ nhớ bền vững của máy (~8–12 MB) để mở xem sắc nét ngay cả khi mất mạng hoàn toàn.
                    </p>
                  </div>
                </div>

                {/* Live Offline Readiness Summary */}
                {offlineStats && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px]">
                    <div className="bg-white rounded-xl border border-emerald-200/80 px-3 py-2">
                      <div className="text-slate-500">Tệp học liệu đã lưu</div>
                      <div className="font-extrabold text-slate-900 tabular-nums mt-0.5">
                        {offlineStats.cachedMediaCount} tệp sẵn sàng
                      </div>
                    </div>
                    <div className="bg-white rounded-xl border border-emerald-200/80 px-3 py-2">
                      <div className="text-slate-500">Bộ nhớ cục bộ</div>
                      <div className="font-extrabold text-slate-900 tabular-nums mt-0.5">
                        {offlineStats.usedMB} MB / {offlineStats.quotaMB}
                      </div>
                    </div>
                    <div className="bg-white rounded-xl border border-emerald-200/80 px-3 py-2 col-span-2 sm:col-span-1">
                      <div className="text-slate-500">Bảo vệ dữ liệu</div>
                      <div className="font-extrabold text-emerald-700 flex items-center gap-1 mt-0.5">
                        <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                        <span>{offlineStats.isPersisted ? 'Đã khóa bền vững' : 'Tự động kích hoạt'}</span>
                      </div>
                    </div>
                  </div>
                )}

                {warmupProgress && (
                  <div className="space-y-1.5 bg-white rounded-xl border border-emerald-200 p-3">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-slate-700">
                      <span className="truncate">{warmupProgress.currentLabel}</span>
                      <span className="tabular-nums text-emerald-700 shrink-0">{progressPct}%</span>
                    </div>
                    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-emerald-600 transition-all duration-200"
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleWarmOfflinePack}
                  className={`w-full py-2.5 px-4 rounded-xl font-bold text-xs sm:text-sm shadow-2xs transition flex items-center justify-center gap-2 cursor-pointer ${
                    isWarmingOffline
                      ? 'bg-amber-600 hover:bg-amber-700 text-white'
                      : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                  }`}
                >
                  {isWarmingOffline ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Đang tải gói Offline ({progressPct}%) — Bấm để dừng</span>
                    </>
                  ) : (
                    <>
                      <RefreshCw className="w-4 h-4" />
                      <span>
                        {offlineStats && offlineStats.cachedMediaCount > 20
                          ? 'Cập Nhật & Kiểm Tra Lại Gói Học Liệu Offline'
                          : 'Tải Sẵn Trọn Bộ Ảnh SGK & Học Liệu Offline Ngay'}
                      </span>
                    </>
                  )}
                </button>
              </div>

              {/* What works offline */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs text-slate-800 space-y-1.5">
                <div className="font-bold flex items-center gap-1.5 text-slate-900">
                  <WifiOff className="w-4 h-4 text-blue-600" />
                  <span>Các tính năng chạy 100% khi tắt mạng (và tự đồng bộ khi có mạng lại):</span>
                </div>
                <div className="grid sm:grid-cols-2 gap-x-4 gap-y-1 text-[11px] text-slate-700">
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    Tự nhảy PPCT 35 tuần &amp; sinh đồng loạt 3–5 khối
                  </span>
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    Kho ảnh SGK chuẩn &amp; cắt ảnh thủ công PDF
                  </span>
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    Studio vẽ sơ đồ đội hình &amp; sửa trực tiếp
                  </span>
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    Xuất file Word (.docx), in A4 &amp; nghe lại giọng AI đã lưu
                  </span>
                </div>
              </div>

              {/* Secondary collapsible Windows script kit */}
              <details className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs">
                <summary className="font-semibold text-slate-700 cursor-pointer flex items-center justify-between gap-2 select-none list-none">
                  <span className="flex items-center gap-1.5">
                    <FolderArchive className="w-3.5 h-3.5 text-slate-500" />
                    Tùy chọn nâng cao: Tải script chạy nội bộ trên máy Windows (.zip)
                  </span>
                  <ChevronDown className="w-4 h-4 text-slate-400" />
                </summary>
                <div className="pt-2.5 mt-2 border-t border-slate-100 space-y-2">
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    Dành cho máy tính không dùng trình duyệt mạng thường xuyên, muốn chạy trực tiếp mã nguồn qua file <code className="font-mono text-blue-700">Start-SmartPlan-Offline.bat</code>.
                  </p>
                  <button
                    type="button"
                    onClick={handleDownloadWindowsKit}
                    disabled={isDownloadingKit}
                    className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-800 font-bold text-[11px] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    <FolderArchive className="w-3.5 h-3.5 text-indigo-600" />
                    <span>{isDownloadingKit ? 'Đang tạo file...' : 'Tải gói script (.zip)'}</span>
                  </button>
                </div>
              </details>
            </div>

            {/* Footer */}
            <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-2 text-[11px] text-slate-500">
              <span className="flex items-center gap-1.5">
                <HardDriveDownload className="w-3.5 h-3.5 text-blue-600" />
                Dữ liệu cá nhân được lưu an toàn ngay trên thiết bị của thầy cô.
              </span>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="px-3.5 py-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-xs transition cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
