import React, { useState } from 'react';
import {
  Check,
  Gift,
  Heart,
  MessageSquareHeart,
  Share2,
  Sparkles,
  Unlock,
  X
} from 'lucide-react';
import { DEFAULT_FREE_QUOTA_REOPEN_MESSAGE } from '../services/appConfigService';

interface FreeQuotaReopenedModalProps {
  isOpen: boolean;
  teacherName?: string;
  noticeText?: string;
  remainingFreeWeeks?: number;
  freeWeeksLimit?: number;
  extraFreeWeeks?: number;
  onClose: () => void;
  onNavigateToFeedback: () => void;
  onShareCopied?: (msg: string) => void;
}

const PUBLIC_SHARE_URL = 'https://giaoan2018.vercel.app';

export const FreeQuotaReopenedModal: React.FC<FreeQuotaReopenedModalProps> = ({
  isOpen,
  teacherName,
  noticeText,
  remainingFreeWeeks,
  freeWeeksLimit,
  extraFreeWeeks,
  onClose,
  onNavigateToFeedback,
  onShareCopied
}) => {
  const [copiedShare, setCopiedShare] = useState(false);

  if (!isOpen) return null;

  const displayMessage = (noticeText || '').trim() || DEFAULT_FREE_QUOTA_REOPEN_MESSAGE;

  const handleShareApp = async () => {
    const shareText = [
      '📚 Giới thiệu tới Quý thầy cô ứng dụng soạn Giáo án GDTC theo Công văn 2345 (PE SmartPlan 2.0) rất tiện lợi — xuất Word chuẩn, có ảnh SGK, sơ đồ đội hình và học liệu minh họa!',
      `👉 Truy cập trải nghiệm miễn phí: ${PUBLIC_SHARE_URL}`
    ].join('\n');

    try {
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        await navigator.share({
          title: 'PE SmartPlan 2.0 — Soạn Giáo án GDTC chuẩn CV 2345',
          text: shareText,
          url: PUBLIC_SHARE_URL
        });
        setCopiedShare(true);
        onShareCopied?.('🎉 Cảm ơn Quý thầy cô đã chia sẻ ứng dụng tới đồng nghiệp!');
        window.setTimeout(() => setCopiedShare(false), 3000);
        return;
      }
    } catch {
      // Fallback to clipboard copy if user dismissed native share sheet
    }

    try {
      await navigator.clipboard.writeText(shareText);
      setCopiedShare(true);
      onShareCopied?.(
        '📋 Đã sao chép link & lời giới thiệu — Quý thầy cô dán vào nhóm Zalo / Facebook để chia sẻ cho đồng nghiệp nhé!'
      );
      window.setTimeout(() => setCopiedShare(false), 3000);
    } catch {
      onShareCopied?.(`Quý thầy cô sao chép địa chỉ ứng dụng: ${PUBLIC_SHARE_URL}`);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[110] bg-slate-950/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 overscroll-contain no-print"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-t-3xl sm:rounded-2xl max-w-lg w-full shadow-2xl border-2 border-emerald-300 overflow-hidden max-h-[92dvh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Celebratory Header */}
        <div className="px-5 py-4 bg-gradient-to-r from-emerald-700 via-teal-600 to-emerald-600 text-white flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-white/20 border border-white/30 flex items-center justify-center shrink-0 shadow-xs">
              <Gift className="w-6 h-6 text-amber-200" />
            </div>
            <div className="min-w-0">
              <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-300/25 border border-amber-200/40 text-amber-100 text-[10.5px] font-extrabold uppercase tracking-wide mb-1">
                <Sparkles className="w-3 h-3" />
                <span>Thông báo từ Quản trị viên</span>
              </div>
              <h3 className="font-extrabold text-base sm:text-lg leading-snug">
                Đã Mở Lại Lượt Tạo &amp; Tải Giáo Án!
              </h3>
              {teacherName && (
                <p className="text-xs text-emerald-100 truncate mt-0.5">
                  Tài khoản: <strong className="text-white">{teacherName}</strong>
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng thông báo"
            className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/15 transition shrink-0 cursor-pointer"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4 overflow-y-auto">
          {/* Official Admin Message */}
          <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-50 via-white to-teal-50 border border-emerald-200 shadow-2xs space-y-2.5">
            <div className="flex items-center gap-2 text-emerald-800 font-extrabold text-xs">
              <Unlock className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Quyền sử dụng lượt tạo tiếp theo đã được kích hoạt</span>
            </div>
            <p className="text-[13.5px] sm:text-sm font-semibold text-slate-800 leading-relaxed">
              {displayMessage}
            </p>
          </div>

          {/* Live Quota Status Row */}
          {typeof remainingFreeWeeks === 'number' && typeof freeWeeksLimit === 'number' && (
            <div className="grid grid-cols-2 gap-2.5 text-center">
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2.5">
                <p className="text-[11px] font-bold text-emerald-700">Lượt còn lại hiện tại</p>
                <p className="text-lg font-extrabold text-emerald-900 tabular-nums mt-0.5">
                  {remainingFreeWeeks} / {freeWeeksLimit} lượt
                </p>
              </div>
              <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2.5">
                <p className="text-[11px] font-bold text-amber-800">Quản trị viên cấp thêm</p>
                <p className="text-lg font-extrabold text-amber-900 tabular-nums mt-0.5">
                  +{extraFreeWeeks || 0} lượt mới
                </p>
              </div>
            </div>
          )}

          {/* Encouragement Strip */}
          <div className="rounded-xl bg-blue-50/70 border border-blue-200/80 px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-blue-950">
            <Heart className="w-4 h-4 text-rose-500 fill-rose-500 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              Mỗi lời đánh giá góp ý và lượt chia sẻ ứng dụng tới đồng nghiệp là nguồn động lực to lớn để đội ngũ tiếp tục hoàn thiện <strong>PE SmartPlan</strong> và tặng thêm lượt trải nghiệm mới cho Quý thầy cô!
            </p>
          </div>

          {/* Action Buttons */}
          <div className="space-y-2 pt-1">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNavigateToFeedback();
                }}
                className="w-full py-2.5 px-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs sm:text-[13px] inline-flex items-center justify-center gap-1.5 shadow-xs transition cursor-pointer"
              >
                <MessageSquareHeart className="w-4 h-4 shrink-0" />
                <span>Gửi đánh giá &amp; góp ý ngay</span>
              </button>

              <button
                type="button"
                onClick={handleShareApp}
                className="w-full py-2.5 px-3.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs sm:text-[13px] inline-flex items-center justify-center gap-1.5 shadow-xs transition cursor-pointer"
              >
                {copiedShare ? (
                  <Check className="w-4 h-4 shrink-0" />
                ) : (
                  <Share2 className="w-4 h-4 shrink-0" />
                )}
                <span>{copiedShare ? 'Đã chép link chia sẻ!' : 'Chia sẻ cho đồng nghiệp'}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 shadow-sm transition cursor-pointer"
            >
              <Sparkles className="w-4 h-4 shrink-0" />
              <span>Tiếp tục soạn &amp; tải giáo án ngay</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
