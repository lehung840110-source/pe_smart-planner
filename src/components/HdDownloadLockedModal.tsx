import React from 'react';
import { Lock, Download, X, ShieldCheck, Mail } from 'lucide-react';
import { HD_DOWNLOAD_LOCKED_MESSAGE } from '../utils/hocLieuImageDownload';
import { ADMIN_OWNER_EMAIL } from '../utils/subscriptionPlans';

interface HdDownloadLockedModalProps {
  isOpen: boolean;
  onClose: () => void;
  imageTitle?: string;
  onDownloadStandard?: () => void;
  onOpenContactUpgrade?: () => void;
}

export const HdDownloadLockedModal: React.FC<HdDownloadLockedModalProps> = ({
  isOpen,
  onClose,
  imageTitle,
  onDownloadStandard,
  onOpenContactUpgrade,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[95] bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 no-print"
      onClick={onClose}
    >
      <div
        className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-amber-200 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 px-5 py-3.5 text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
              <Lock className="w-4 h-4 text-white" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-extrabold leading-tight truncate">
                Tính năng Tải Ảnh Chất Lượng Cao đang tạm khóa
              </h3>
              <p className="text-[11px] text-amber-100 truncate">
                Dành riêng cho tài khoản đã kích hoạt bản quyền
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white transition cursor-pointer shrink-0"
            aria-label="Đóng thông báo"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-xs sm:text-[13px] text-slate-800 leading-relaxed font-medium">
            {HD_DOWNLOAD_LOCKED_MESSAGE}
          </div>

          <div className="rounded-xl bg-slate-50 border border-slate-200 px-3.5 py-2.5 flex items-center gap-2.5 text-xs text-slate-700">
            <Mail className="w-4 h-4 text-blue-600 shrink-0" />
            <div className="min-w-0">
              <span className="font-bold text-slate-900">Đơn vị phát triển &amp; Hỗ trợ:</span>{' '}
              <span>@HL PE SM2.0 ({ADMIN_OWNER_EMAIL})</span>
            </div>
          </div>

          <div className="space-y-2 pt-1">
            {onDownloadStandard && (
              <button
                type="button"
                onClick={() => {
                  onDownloadStandard();
                  onClose();
                }}
                className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-2 transition cursor-pointer shadow-xs"
              >
                <Download className="w-4 h-4" />
                <span>
                  Tải phiên bản ảnh thường (chèn vào giáo án)
                  {imageTitle ? '' : ''}
                </span>
              </button>
            )}

            <div className="flex items-center gap-2">
              {onOpenContactUpgrade && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenContactUpgrade();
                  }}
                  className="flex-1 py-2 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>Liên hệ mở khóa bản quyền</span>
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="py-2 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
