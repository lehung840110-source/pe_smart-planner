import React, { useEffect, useState } from 'react';
import { WifiOff, RefreshCw, CheckCircle2, X } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { useLanguage } from '../contexts/LanguageContext';
import {
  applyPwaUpdate,
  PWA_NEED_REFRESH_EVENT,
  PWA_OFFLINE_READY_EVENT
} from '../utils/pwaManager';

export const OfflineIndicator: React.FC = () => {
  const { bi } = useLanguage();
  const isOnline = useOnlineStatus();
  const [needRefresh, setNeedRefresh] = useState(false);
  const [offlineReadyBanner, setOfflineReadyBanner] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);

  useEffect(() => {
    const onNeedRefresh = () => setNeedRefresh(true);
    let hideTimer: number | null = null;
    const onOfflineReady = () => {
      setOfflineReadyBanner(true);
      if (hideTimer !== null) window.clearTimeout(hideTimer);
      hideTimer = window.setTimeout(() => setOfflineReadyBanner(false), 4500);
    };

    window.addEventListener(PWA_NEED_REFRESH_EVENT, onNeedRefresh);
    window.addEventListener(PWA_OFFLINE_READY_EVENT, onOfflineReady);
    return () => {
      window.removeEventListener(PWA_NEED_REFRESH_EVENT, onNeedRefresh);
      window.removeEventListener(PWA_OFFLINE_READY_EVENT, onOfflineReady);
      if (hideTimer !== null) window.clearTimeout(hideTimer);
    };
  }, []);

  const handleApplyUpdate = async () => {
    setIsUpdating(true);
    await applyPwaUpdate();
  };

  return (
    <>
      {!isOnline && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 left-4 z-[60] flex items-center gap-2 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white shadow-lg border border-amber-400/50 max-w-[calc(100vw-2rem)] no-print"
        >
          <WifiOff className="w-3.5 h-3.5 shrink-0" />
          <span>
            {bi(
              'Chế độ Offline — Soạn bài, xem ảnh & xuất Word bình thường bằng dữ liệu trên máy',
              'Offline Mode — Edit lessons, browse visuals & export Word using local device data'
            )}
          </span>
        </div>
      )}

      {offlineReadyBanner && isOnline && !needRefresh && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 right-4 z-[60] flex items-center gap-2 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white shadow-lg border border-emerald-500/50 no-print"
        >
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-200" />
          <span>
            {bi(
              'PE SmartPlan 2.0 đã sẵn sàng hoạt động Offline!',
              'PE SmartPlan 2.0 is ready to work Offline!'
            )}
          </span>
        </div>
      )}

      {needRefresh && (
        <div
          role="alert"
          className="fixed bottom-4 right-4 z-[65] flex items-center gap-2.5 rounded-xl bg-slate-900 px-3.5 py-2.5 text-xs font-semibold text-white shadow-xl border border-blue-400/40 max-w-[calc(100vw-2rem)] no-print"
        >
          <RefreshCw className={`w-4 h-4 text-sky-300 shrink-0 ${isUpdating ? 'animate-spin' : ''}`} />
          <span>
            {bi('Đã có phiên bản PE SmartPlan mới', 'A new PE SmartPlan update is ready')}
          </span>
          <button
            type="button"
            onClick={handleApplyUpdate}
            disabled={isUpdating}
            className="px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold text-[11px] transition cursor-pointer shrink-0 disabled:opacity-60"
          >
            {isUpdating ? bi('Đang cập nhật...', 'Updating...') : bi('Cập nhật ngay', 'Update Now')}
          </button>
          <button
            type="button"
            onClick={() => setNeedRefresh(false)}
            className="p-1 rounded-md text-slate-400 hover:text-white transition cursor-pointer"
            aria-label={bi('Đóng thông báo cập nhật', 'Dismiss update notice')}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </>
  );
};
