import React from 'react';
import { Lock, X, ShieldCheck, Mail, CheckCircle2 } from 'lucide-react';
import { ADMIN_OWNER_EMAIL } from '../utils/subscriptionPlans';
import { AppFeatureKey, getAppFeatureDefinition } from '../utils/featureAccess';

interface FeatureLockedNoticeModalProps {
  featureKey: AppFeatureKey | null;
  onClose: () => void;
  onOpenContactUpgrade?: () => void;
}

export const FeatureLockedNoticeModal: React.FC<FeatureLockedNoticeModalProps> = ({
  featureKey,
  onClose,
  onOpenContactUpgrade,
}) => {
  if (!featureKey) return null;
  const def = getAppFeatureDefinition(featureKey);

  return (
    <div
      className="fixed inset-0 z-[96] bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 no-print"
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
                {def.lockedTitle}
              </h3>
              <p className="text-[11px] text-amber-100 truncate">
                Quản trị viên có thể mở khóa toàn hệ thống hoặc theo tài khoản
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
            {def.lockedMessage}
          </div>

          {def.highlights.length > 0 && (
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-1.5">
              <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">
                Quyền lợi sau khi được mở khóa:
              </p>
              <ul className="space-y-1">
                {def.highlights.slice(0, 3).map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-xs text-slate-700">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="rounded-xl bg-blue-50/70 border border-blue-200 px-3.5 py-2.5 flex items-center gap-2.5 text-xs text-slate-700">
            <Mail className="w-4 h-4 text-blue-600 shrink-0" />
            <div className="min-w-0">
              <span className="font-bold text-slate-900">Đơn vị phát triển &amp; Hỗ trợ:</span>{' '}
              <span>@HL PE SM2.0 ({ADMIN_OWNER_EMAIL})</span>
            </div>
          </div>

          <div className="flex items-center gap-2 pt-1">
            {onOpenContactUpgrade && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenContactUpgrade();
                }}
                className="flex-1 py-2.5 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer shadow-xs"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Liên hệ mở khóa / Nhập mã</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition cursor-pointer"
            >
              Đóng
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
