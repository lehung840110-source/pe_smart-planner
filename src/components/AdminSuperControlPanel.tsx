import React, { useEffect, useRef, useState } from 'react';
import {
  Crown,
  Sliders,
  Megaphone,
  Landmark,
  Download,
  Upload,
  RotateCcw,
  Save,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Image as ImageIcon,
  ShieldAlert,
  CalendarRange,
  Loader2,
  Unlock,
  Lock,
  ScanSearch,
  Wand2,
  BookOpen,
  Video,
  FlaskConical,
  UserCheck,
  Search,
  Gift,
  RefreshCw,
  Minus,
  MessageSquareHeart,
  Trash2,
  Mail,
  GraduationCap
} from 'lucide-react';
import { useAppConfig } from '../contexts/AppConfigContext';
import {
  AnnouncementTone,
  DEFAULT_APP_CONFIG,
  DEFAULT_FREE_QUOTA_REOPEN_MESSAGE,
  LiveAppConfig,
  adminReopenTeacherFreeQuota,
  adminSetTeacherExtraFreeWeeks,
  adminSetUserFeatureGrants,
  buildLiveVietQrUrl,
  fetchUserAccountGrant,
  fetchUserFeatureGrant,
  getCachedUserAccountGrant,
  getCachedUserFeatureGrant,
  normalizeAppConfig
} from '../services/appConfigService';
import {
  ALL_APP_FEATURE_KEYS,
  APP_FEATURE_DEFINITIONS,
  AppFeatureKey
} from '../utils/featureAccess';
import { formatVnd } from '../utils/subscriptionPlans';
import {
  deleteAdminTeacherSurvey,
  EDUCATION_LEVEL_LABELS,
  fetchAdminTeacherSurveys,
  Q1_LABELS,
  Q2_LABELS,
  Q3_LABELS,
  Q4_LABELS,
  Q5_LABELS,
  TeacherWelcomeSurveyRecord
} from '../services/teacherSurveyService';

interface AdminSuperControlPanelProps {
  authToken: string | null;
  knownTeacherEmails?: string[];
  onOpenBannerCustomizer?: () => void;
}

type ControlSubTab = 'app_modules' | 'features' | 'branding' | 'pricing' | 'survey_feedback' | 'backup';

const ANNOUNCEMENT_PRESETS: Array<{ label: string; tone: AnnouncementTone; text: string }> = [
  {
    label: 'Mở trải nghiệm 4 tuần',
    tone: 'success',
    text: '🎉 Ưu đãi trải nghiệm: Tài khoản miễn phí hiện được mở khóa tải Tuần hiện hành & Tạo trọn bộ 4 Tuần liên tiếp hoàn toàn miễn phí!'
  },
  {
    label: 'Chào mừng 20/11',
    tone: 'holiday',
    text: '💐 Kính chúc quý Thầy Cô ngày Nhà giáo Việt Nam 20/11 dồi dào sức khỏe, hạnh phúc và tràn đầy nhiệt huyết!'
  },
  {
    label: 'Thông báo cập nhật',
    tone: 'info',
    text: '📢 Hệ thống vừa cập nhật kho ảnh SGK & công cụ xuất Word 4 tuần liên tiếp mượt mà hơn trên cả máy tính và điện thoại.'
  }
];

export const AdminSuperControlPanel: React.FC<AdminSuperControlPanelProps> = ({
  authToken,
  knownTeacherEmails = [],
  onOpenBannerCustomizer
}) => {
  const { appConfig, updateAppConfig, resetAppConfigToDefault } = useAppConfig();
  const [subTab, setSubTab] = useState<ControlSubTab>('app_modules');
  const [draft, setDraft] = useState<LiveAppConfig>(appConfig);
  const [isSaving, setIsSaving] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Per-account feature grant editor states
  const [grantEmailInput, setGrantEmailInput] = useState('');
  const [grantSelectedFeatures, setGrantSelectedFeatures] = useState<AppFeatureKey[]>([]);
  const [isLoadingGrant, setIsLoadingGrant] = useState(false);
  const [isSavingGrant, setIsSavingGrant] = useState(false);
  const [loadedGrantEmail, setLoadedGrantEmail] = useState<string | null>(null);

  // Per-account free-quota reopen states
  const [reopenEmailInput, setReopenEmailInput] = useState('');
  const [reopenAddWeeks, setReopenAddWeeks] = useState<number>(4);
  const [reopenMessage, setReopenMessage] = useState<string>(DEFAULT_FREE_QUOTA_REOPEN_MESSAGE);
  const [isCheckingReopen, setIsCheckingReopen] = useState(false);
  const [isReopeningQuota, setIsReopeningQuota] = useState(false);
  const [loadedReopenInfo, setLoadedReopenInfo] = useState<{
    email: string;
    extraFreeWeeks: number;
    reopenGrantCount: number;
  } | null>(null);

  // Admin Teacher Welcome Survey viewer states
  const [surveyItems, setSurveyItems] = useState<TeacherWelcomeSurveyRecord[]>([]);
  const [isLoadingSurveys, setIsLoadingSurveys] = useState(false);
  const [surveyError, setSurveyError] = useState<string | null>(null);
  const [surveyNeedsAuth, setSurveyNeedsAuth] = useState(false);

  const loadTeacherSurveys = async () => {
    setIsLoadingSurveys(true);
    setSurveyError(null);
    try {
      const res = await fetchAdminTeacherSurveys(100);
      setSurveyNeedsAuth(res.needsAdminAuth);
      setSurveyItems(res.items);
      if (res.error) setSurveyError(res.error);
    } catch (err) {
      setSurveyError(err instanceof Error ? err.message : 'Không thể tải danh sách khảo sát.');
    } finally {
      setIsLoadingSurveys(false);
    }
  };

  useEffect(() => {
    if (subTab === 'survey_feedback') {
      void loadTeacherSurveys();
    }
  }, [subTab]);

  useEffect(() => {
    setDraft(appConfig);
  }, [appConfig]);

  const showStatus = (type: 'success' | 'error', text: string) => {
    setNotice({ type, text });
    window.setTimeout(() => {
      setNotice((curr) => (curr?.text === text ? null : curr));
    }, 4500);
  };

  const handleSavePatch = async (patch: Partial<LiveAppConfig>, successText?: string) => {
    setIsSaving(true);
    setNotice(null);
    try {
      const res = await updateAppConfig(patch, authToken);
      if (res.success) {
        setDraft(res.config);
        showStatus(
          'success',
          successText ||
            (res.syncedToServer
              ? 'Đã cập nhật trực tiếp lên hệ thống cho toàn bộ người dùng!'
              : 'Đã lưu cục bộ (chế độ ngoại tuyến).')
        );
      } else {
        showStatus('error', res.error || 'Không thể lưu cấu hình lên máy chủ.');
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleQuickToggle = async (
    key:
      | 'allowFreeLibraryDownload'
      | 'allowFreeCurrentWeekDownload'
      | 'allowFreeConsecutiveWeeksDownload'
      | 'allowFreeAllWeeksDownload'
      | 'allowGuestPreviewWithoutLogin'
      | 'allowFreeImageScan'
      | 'allowFreeAiHdCreate'
      | 'allowFreeHdImageDownload'
      | 'allowFreeHocLieuGdtc'
      | 'allowFreeVirtualTeacher'
      | 'allowFreeTemplateLab'
      | 'enableFreeAiMediaMode'
      | 'enablePaidAiMediaMode'
      | 'announcementEnabled'
      | 'maintenanceMode',
    nextVal: boolean,
    label: string
  ) => {
    const nextDraft = { ...draft, [key]: nextVal };
    setDraft(nextDraft);
    const isMediaModeKey = key === 'enableFreeAiMediaMode' || key === 'enablePaidAiMediaMode';
    await handleSavePatch(
      { [key]: nextVal },
      isMediaModeKey
        ? `${nextVal ? 'Đã BẬT' : 'Đã TẮT'}: ${label}`
        : `${nextVal ? 'Đã MỞ KHÓA' : 'Đã TẠM KHÓA'}: ${label}`
    );
  };

  const handleApplyAiMediaPreset = async (
    enableFree: boolean,
    enablePaid: boolean,
    label: string
  ) => {
    const patch: Partial<LiveAppConfig> = {
      enableFreeAiMediaMode: enableFree,
      enablePaidAiMediaMode: enablePaid
    };
    setDraft((prev) => ({ ...prev, ...patch }));
    await handleSavePatch(patch, `Đã chuyển cấu hình tạo Ảnh & Video AI sang: ${label}`);
  };

  const handleBulkToggleAppModules = async (unlockAll: boolean) => {
    const patch: Partial<LiveAppConfig> = {
      allowFreeImageScan: unlockAll,
      allowFreeAiHdCreate: unlockAll,
      allowFreeHdImageDownload: unlockAll,
      allowFreeHocLieuGdtc: unlockAll,
      allowFreeVirtualTeacher: unlockAll,
      allowFreeTemplateLab: unlockAll
    };
    setDraft((prev) => ({ ...prev, ...patch }));
    await handleSavePatch(
      patch,
      unlockAll
        ? 'Đã MỞ KHÓA toàn bộ 6 tính năng ứng dụng cho tài khoản trải nghiệm!'
        : 'Đã KHÓA 6 tính năng nâng cao với tài khoản trải nghiệm (tài khoản bản quyền & Quản trị vẫn dùng bình thường).'
    );
  };

  const handleLoadTeacherGrant = async (rawEmail?: string) => {
    const clean = (rawEmail ?? grantEmailInput).trim().toLowerCase();
    if (!clean || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
      showStatus('error', 'Vui lòng nhập đúng địa chỉ Email tài khoản giáo viên cần mở khóa.');
      return;
    }
    setGrantEmailInput(clean);
    setIsLoadingGrant(true);
    try {
      const cached = getCachedUserFeatureGrant(clean);
      setGrantSelectedFeatures(cached);
      const remote = await fetchUserFeatureGrant(clean);
      setGrantSelectedFeatures(remote);
      setLoadedGrantEmail(clean);
    } finally {
      setIsLoadingGrant(false);
    }
  };

  const handleToggleGrantFeature = (featureKey: AppFeatureKey) => {
    setGrantSelectedFeatures((prev) =>
      prev.includes(featureKey) ? prev.filter((k) => k !== featureKey) : [...prev, featureKey]
    );
  };

  const handleSaveTeacherGrant = async (overrideFeatures?: AppFeatureKey[]) => {
    const clean = grantEmailInput.trim().toLowerCase();
    if (!clean || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
      showStatus('error', 'Vui lòng nhập Email giáo viên hợp lệ trước khi lưu.');
      return;
    }
    const targetFeatures = overrideFeatures ?? grantSelectedFeatures;
    setIsSavingGrant(true);
    try {
      const res = await adminSetUserFeatureGrants(clean, targetFeatures, authToken);
      if (res.success) {
        setGrantSelectedFeatures(res.features);
        setLoadedGrantEmail(clean);
        showStatus(
          'success',
          res.features.length > 0
            ? `Đã mở khóa ${res.features.length} tính năng riêng cho ${clean}${res.syncedToCloud ? ' (đã đồng bộ toàn hệ thống)' : ''}!`
            : `Đã thu hồi các quyền mở khóa riêng của ${clean}.`
        );
      } else {
        showStatus('error', res.error || 'Không thể lưu quyền mở khóa cho tài khoản này.');
      }
    } finally {
      setIsSavingGrant(false);
    }
  };

  const handleCheckReopenAccount = async (rawEmail?: string) => {
    const clean = (rawEmail ?? reopenEmailInput).trim().toLowerCase();
    if (!clean || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
      showStatus('error', 'Vui lòng nhập đúng địa chỉ Email tài khoản giáo viên cần mở lại lượt.');
      return;
    }
    setReopenEmailInput(clean);
    setIsCheckingReopen(true);
    try {
      const cached = getCachedUserAccountGrant(clean);
      setLoadedReopenInfo({
        email: clean,
        extraFreeWeeks: cached.extraFreeWeeks,
        reopenGrantCount: cached.reopenGrantCount
      });
      const remote = await fetchUserAccountGrant(clean);
      setLoadedReopenInfo({
        email: clean,
        extraFreeWeeks: remote.extraFreeWeeks,
        reopenGrantCount: remote.reopenGrantCount
      });
      if (remote.reopenNoticeText) {
        setReopenMessage(remote.reopenNoticeText);
      }
    } finally {
      setIsCheckingReopen(false);
    }
  };

  const handleReopenTeacherQuota = async () => {
    const clean = reopenEmailInput.trim().toLowerCase();
    if (!clean || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
      showStatus('error', 'Vui lòng nhập Email tài khoản giáo viên hợp lệ trước khi mở lại lượt.');
      return;
    }
    setIsReopeningQuota(true);
    try {
      const res = await adminReopenTeacherFreeQuota({
        email: clean,
        addWeeks: reopenAddWeeks,
        baseFreeLimit: draft.freeConsecutiveWeeksCount || 4,
        customMessage: reopenMessage.trim() || DEFAULT_FREE_QUOTA_REOPEN_MESSAGE,
        token: authToken
      });
      if (res.success) {
        setLoadedReopenInfo({
          email: clean,
          extraFreeWeeks: res.grant.extraFreeWeeks,
          reopenGrantCount: res.grant.reopenGrantCount
        });
        showStatus(
          'success',
          `Đã mở lại +${reopenAddWeeks} lượt tạo/tải miễn phí cho ${clean} (tổng cấp thêm: +${res.grant.extraFreeWeeks} lượt) và gửi thông báo chúc mừng trực tiếp tới tài khoản thầy/cô!`
        );
      } else {
        showStatus('error', res.error || 'Không thể mở lại lượt tải cho tài khoản này.');
      }
    } finally {
      setIsReopeningQuota(false);
    }
  };

  const handleAdjustTeacherExtraQuota = async (nextExtraWeeks: number, label: string) => {
    const clean = reopenEmailInput.trim().toLowerCase();
    if (!clean || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
      showStatus('error', 'Vui lòng nhập Email tài khoản giáo viên hợp lệ trước khi giảm lượt.');
      return;
    }
    setIsReopeningQuota(true);
    try {
      const res = await adminSetTeacherExtraFreeWeeks({
        email: clean,
        extraFreeWeeks: Math.max(0, Math.round(nextExtraWeeks)),
        token: authToken
      });
      if (res.success) {
        setLoadedReopenInfo({
          email: clean,
          extraFreeWeeks: res.grant.extraFreeWeeks,
          reopenGrantCount: res.grant.reopenGrantCount
        });
        showStatus(
          'success',
          res.grant.extraFreeWeeks === 0
            ? `Đã đặt lại lượt mở thêm của ${clean} về 0 (trở về giới hạn mặc định).`
            : `Đã điều chỉnh (${label}) lượt mở thêm của ${clean} còn +${res.grant.extraFreeWeeks} lượt.`
        );
      } else {
        showStatus('error', res.error || 'Không thể điều chỉnh lượt cho tài khoản này.');
      }
    } finally {
      setIsReopeningQuota(false);
    }
  };

  const handleSaveAllDraft = async () => {
    await handleSavePatch(draft, 'Đã lưu toàn bộ cấu hình quản trị và áp dụng ngay cho ứng dụng!');
  };

  const handleResetDefaults = async () => {
    setIsSaving(true);
    setConfirmReset(false);
    try {
      const res = await resetAppConfigToDefault(authToken);
      if (res.success) {
        setDraft(res.config);
        showStatus('success', 'Đã khôi phục cấu hình hệ thống về mặc định.');
      } else {
        showStatus('error', res.error || 'Không thể khôi phục mặc định.');
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(draft, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pe-smartplan-app-config-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 5000);
    showStatus('success', 'Đã tải xuống tệp sao lưu cấu hình JSON.');
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 512 * 1024) {
      showStatus('error', 'Tệp cấu hình quá lớn (tối đa 512KB).');
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}'));
        const normalized = normalizeAppConfig(parsed);
        setDraft(normalized);
        await handleSavePatch(normalized, 'Đã nạp & đồng bộ cấu hình từ tệp JSON!');
      } catch {
        showStatus('error', 'Tệp JSON không đúng định dạng cấu hình.');
      }
    };
    reader.readAsText(file);
  };

  const openBannerEditor = () => {
    if (onOpenBannerCustomizer) {
      onOpenBannerCustomizer();
    } else if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('gdtc_open_banner_customizer'));
    }
  };

  const renderReopenFreeQuotaCard = () => (
    <div className="p-3 rounded-xl border-2 border-emerald-300 bg-gradient-to-br from-emerald-50/80 via-white to-teal-50/50 space-y-2.5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-extrabold text-emerald-950 text-xs flex items-center gap-1.5">
            <Gift className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Mở Lại Tài Khoản Hết Lượt Tải &amp; Tạo Cho Quý Thầy Cô</span>
          </p>
          <p className="text-[11px] text-slate-600 leading-snug mt-0.5">
            Cấp thêm lượt tạo &amp; tải giáo án miễn phí cho thầy/cô đã hết lượt để tiếp tục trải nghiệm. Hệ thống tự động bật thông báo chúc mừng kèm nút gửi đánh giá góp ý &amp; chia sẻ ngay trên màn hình thầy/cô.
          </p>
        </div>
        {loadedReopenInfo && (
          <span className="px-2 py-0.5 rounded-md bg-emerald-100 border border-emerald-300 text-emerald-900 text-[10.5px] font-extrabold shrink-0">
            Đã cấp thêm: +{loadedReopenInfo.extraFreeWeeks} lượt ({loadedReopenInfo.reopenGrantCount} lần mở)
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <input
          type="email"
          list="admin-known-teacher-emails-reopen"
          value={reopenEmailInput}
          onChange={(e) => setReopenEmailInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleCheckReopenAccount();
            }
          }}
          placeholder="Nhập email thầy/cô hết lượt (vd: giaovien@gmail.com)..."
          className="flex-1 min-w-[200px] px-2.5 py-1.5 rounded-lg border border-emerald-300 bg-white text-xs font-medium text-slate-900 focus:outline-none focus:border-emerald-500"
        />
        {knownTeacherEmails.length > 0 && (
          <datalist id="admin-known-teacher-emails-reopen">
            {knownTeacherEmails.map((em) => (
              <option key={em} value={em} />
            ))}
          </datalist>
        )}
        <button
          type="button"
          disabled={isCheckingReopen}
          onClick={() => handleCheckReopenAccount()}
          className="px-3 py-1.5 rounded-lg bg-white hover:bg-emerald-50 border border-emerald-300 text-emerald-800 font-bold text-[11px] inline-flex items-center gap-1 transition cursor-pointer shrink-0"
        >
          {isCheckingReopen ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Search className="w-3.5 h-3.5" />
          )}
          <span>Kiểm tra lượt</span>
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] font-bold text-emerald-950">Số lượt tạo &amp; tải cấp thêm:</span>
        <div className="flex flex-wrap items-center gap-1">
          {[1, 2, 4, 8].map((cnt) => (
            <button
              key={cnt}
              type="button"
              onClick={() => setReopenAddWeeks(cnt)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold transition cursor-pointer ${
                reopenAddWeeks === cnt
                  ? 'bg-emerald-600 text-white shadow-2xs'
                  : 'bg-white border border-emerald-200 text-emerald-800 hover:bg-emerald-50'
              }`}
            >
              +{cnt} lượt
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-1">
        <div className="flex items-center justify-between gap-2">
          <label className="text-[11px] font-bold text-slate-700">
            Thông báo hiển thị trên màn hình Quý thầy cô khi mở lại tài khoản:
          </label>
          <button
            type="button"
            onClick={() => setReopenMessage(DEFAULT_FREE_QUOTA_REOPEN_MESSAGE)}
            className="text-[10.5px] font-bold text-emerald-700 hover:text-emerald-900 inline-flex items-center gap-1 cursor-pointer"
          >
            <RefreshCw className="w-3 h-3" />
            <span>Dùng lời nhắn chuẩn</span>
          </button>
        </div>
        <textarea
          rows={3}
          value={reopenMessage}
          onChange={(e) => setReopenMessage(e.target.value)}
          className="w-full px-2.5 py-1.5 rounded-lg border border-emerald-200 bg-white text-[11.5px] leading-relaxed text-slate-800 focus:outline-none focus:border-emerald-500"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {loadedReopenInfo && loadedReopenInfo.extraFreeWeeks > 0 && (
            <>
              <button
                type="button"
                disabled={isReopeningQuota}
                onClick={() =>
                  handleAdjustTeacherExtraQuota(loadedReopenInfo.extraFreeWeeks - 1, '-1 lượt')
                }
                className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-amber-50 disabled:opacity-50 border border-amber-300 text-amber-900 font-bold text-[11px] inline-flex items-center gap-1 transition cursor-pointer"
              >
                <Minus className="w-3 h-3" />
                <span>Giảm 1 lượt</span>
              </button>
              {loadedReopenInfo.extraFreeWeeks >= 2 && (
                <button
                  type="button"
                  disabled={isReopeningQuota}
                  onClick={() =>
                    handleAdjustTeacherExtraQuota(
                      Math.max(0, loadedReopenInfo.extraFreeWeeks - 4),
                      '-4 lượt'
                    )
                  }
                  className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-amber-50 disabled:opacity-50 border border-amber-300 text-amber-900 font-bold text-[11px] inline-flex items-center gap-1 transition cursor-pointer"
                >
                  <Minus className="w-3 h-3" />
                  <span>Giảm {Math.min(4, loadedReopenInfo.extraFreeWeeks)} lượt</span>
                </button>
              )}
              <button
                type="button"
                disabled={isReopeningQuota}
                onClick={() => handleAdjustTeacherExtraQuota(0, 'Đặt về 0')}
                className="px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 disabled:opacity-50 border border-rose-300 text-rose-800 font-bold text-[11px] inline-flex items-center gap-1 transition cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Đặt về 0</span>
              </button>
            </>
          )}
        </div>

        <button
          type="button"
          disabled={isReopeningQuota || !reopenEmailInput.trim()}
          onClick={handleReopenTeacherQuota}
          className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-extrabold text-xs inline-flex items-center gap-1.5 shadow-xs transition cursor-pointer"
        >
          {isReopeningQuota ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Unlock className="w-3.5 h-3.5" />
          )}
          <span>Mở lại tài khoản (+{reopenAddWeeks} lượt) &amp; Gửi thông báo</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="border-2 border-indigo-300 rounded-2xl overflow-hidden bg-white shadow-xs">
      {/* Top Banner */}
      <div className="px-3.5 py-3 bg-gradient-to-r from-indigo-900 via-blue-800 to-indigo-800 text-white flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-amber-400/20 border border-amber-300/40 flex items-center justify-center shrink-0">
            <Crown className="w-4.5 h-4.5 text-amber-300" />
          </div>
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-extrabold leading-tight truncate">
              Trung Tâm Quản Trị Tối Cao (Toàn Quyền)
            </p>
            <p className="text-[10.5px] text-indigo-100 truncate">
              Cập nhật trực tiếp tính năng, gói trải nghiệm, thương hiệu, giá &amp; thông báo — không cần sửa mã nguồn
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={openBannerEditor}
          className="px-2.5 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 border border-white/25 text-white text-[11px] font-bold inline-flex items-center gap-1.5 transition cursor-pointer shrink-0"
        >
          <ImageIcon className="w-3.5 h-3.5 text-amber-200" />
          <span>Quản lý Banner</span>
        </button>
      </div>

      {/* Sub-tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-6 gap-1 p-1.5 bg-slate-100 border-b border-slate-200 text-[11px]">
        {[
          { id: 'app_modules' as ControlSubTab, label: 'Mở Tính Năng', icon: Unlock },
          { id: 'features' as ControlSubTab, label: 'Mở 4 Tuần', icon: CalendarRange },
          { id: 'branding' as ControlSubTab, label: 'Thương hiệu', icon: Megaphone },
          { id: 'pricing' as ControlSubTab, label: 'Giá & QR', icon: Landmark },
          { id: 'survey_feedback' as ControlSubTab, label: 'Khảo sát GV', icon: MessageSquareHeart },
          { id: 'backup' as ControlSubTab, label: 'Sao lưu', icon: Sliders }
        ].map((t) => {
          const Icon = t.icon;
          const active = subTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`min-h-[34px] px-2 py-1.5 rounded-lg font-bold flex items-center justify-center gap-1 transition cursor-pointer ${
                active
                  ? 'bg-indigo-600 text-white shadow-2xs'
                  : 'bg-white text-slate-700 hover:bg-indigo-50 hover:text-indigo-800 border border-slate-200'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Live Notice */}
      {notice && (
        <div
          className={`mx-3.5 mt-3 px-3 py-2 rounded-xl border text-[11.5px] font-bold flex items-center gap-2 ${
            notice.type === 'success'
              ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
              : 'bg-rose-50 border-rose-300 text-rose-900'
          }`}
        >
          {notice.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
          )}
          <span>{notice.text}</span>
        </div>
      )}

      <div className="p-3.5 space-y-3 text-xs">
        {/* SUB-TAB 0: APP MODULE FEATURE UNLOCK / LOCK CONTROLS */}
        {subTab === 'app_modules' && (
          <div className="space-y-3">
            {/* Global Admin Switch: Free (0đ) vs Paid High-Quality (Pro) AI Image & Video Generation */}
            <div className="p-3 rounded-xl border-2 border-emerald-300 bg-gradient-to-br from-emerald-50/80 via-white to-indigo-50/70 space-y-2.5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-extrabold text-slate-950 text-xs flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Bật / Tắt Chế Độ Tạo Ảnh &amp; Video Học Liệu AI (Miễn phí ↔ Trả phí Pro)</span>
                  </p>
                  <p className="text-[11px] text-slate-600 leading-snug mt-0.5">
                    Đồng bộ trực tiếp toàn hệ thống cho cả <strong>Học Liệu GDTC (Tiếng Việt)</strong> và <strong>PE Media Studio (English)</strong>. Tắt chế độ Trả phí Pro để tiết kiệm 100% chi phí API bất cứ lúc nào.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-1 shrink-0">
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() =>
                      handleApplyAiMediaPreset(true, false, 'Chỉ Miễn phí 0đ (Tiết kiệm API)')
                    }
                    className={`px-2 py-1 rounded-lg text-[10.5px] font-extrabold border transition cursor-pointer ${
                      draft.enableFreeAiMediaMode && !draft.enablePaidAiMediaMode
                        ? 'bg-emerald-600 text-white border-emerald-700 shadow-2xs'
                        : 'bg-white text-emerald-800 border-emerald-300 hover:bg-emerald-50'
                    }`}
                  >
                    Chỉ Miễn phí (0đ)
                  </button>
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() =>
                      handleApplyAiMediaPreset(true, true, 'Bật cả 2 (Người dùng tự chuyển đổi)')
                    }
                    className={`px-2 py-1 rounded-lg text-[10.5px] font-extrabold border transition cursor-pointer ${
                      draft.enableFreeAiMediaMode && draft.enablePaidAiMediaMode
                        ? 'bg-indigo-600 text-white border-indigo-700 shadow-2xs'
                        : 'bg-white text-indigo-800 border-indigo-300 hover:bg-indigo-50'
                    }`}
                  >
                    Bật cả 2 chế độ
                  </button>
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() =>
                      handleApplyAiMediaPreset(false, true, 'Chỉ Chất lượng cao Trả phí (Pro)')
                    }
                    className={`px-2 py-1 rounded-lg text-[10.5px] font-extrabold border transition cursor-pointer ${
                      !draft.enableFreeAiMediaMode && draft.enablePaidAiMediaMode
                        ? 'bg-amber-600 text-white border-amber-700 shadow-2xs'
                        : 'bg-white text-amber-800 border-amber-300 hover:bg-amber-50'
                    }`}
                  >
                    Chỉ Trả phí (Pro)
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {/* Free 0đ Mode Switch */}
                <div
                  className={`p-2.5 rounded-xl border flex items-center justify-between gap-2.5 transition ${
                    draft.enableFreeAiMediaMode
                      ? 'border-emerald-300 bg-white'
                      : 'border-slate-200 bg-slate-50/90'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="font-extrabold text-emerald-950 text-xs leading-snug">
                      Chế độ Miễn phí (0đ) · Ảnh Vector &amp; Video 4 Nhịp
                    </p>
                    <p className="text-[10.5px] text-slate-600 leading-snug mt-0.5">
                      Dùng Gemini 4 Hydrogen (Miễn phí) để vẽ tranh SGK sắc nét 2K/4K &amp; dựng Video 4 nhịp có phụ đề, nhạc nền cho giáo viên trải nghiệm.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() =>
                      handleQuickToggle(
                        'enableFreeAiMediaMode',
                        !draft.enableFreeAiMediaMode,
                        'Chế độ tạo Ảnh & Video Học Liệu Miễn phí (0đ)'
                      )
                    }
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-extrabold shrink-0 inline-flex items-center gap-1 transition cursor-pointer ${
                      draft.enableFreeAiMediaMode
                        ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-2xs'
                        : 'bg-slate-500 hover:bg-slate-600 text-white'
                    }`}
                  >
                    {draft.enableFreeAiMediaMode ? (
                      <Unlock className="w-3 h-3" />
                    ) : (
                      <Lock className="w-3 h-3" />
                    )}
                    <span>{draft.enableFreeAiMediaMode ? 'ĐANG BẬT' : 'ĐANG TẮT'}</span>
                  </button>
                </div>

                {/* Paid Pro Mode Switch */}
                <div
                  className={`p-2.5 rounded-xl border flex items-center justify-between gap-2.5 transition ${
                    draft.enablePaidAiMediaMode
                      ? 'border-indigo-300 bg-white'
                      : 'border-amber-300 bg-amber-50/70'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="font-extrabold text-indigo-950 text-xs leading-snug">
                      Chế độ Chất lượng cao Có trả phí (Pro) · Ảnh &amp; Video Omni
                    </p>
                    <p className="text-[10.5px] text-slate-600 leading-snug mt-0.5">
                      Tạo ảnh màu thực tế AI Flash Lite (2K/4K) &amp; Video Điện Ảnh Omni Pro, ghép nhiều phân cảnh, nối dài +10s. Tắt để chặn phát sinh phí API.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() =>
                      handleQuickToggle(
                        'enablePaidAiMediaMode',
                        !draft.enablePaidAiMediaMode,
                        'Chế độ tạo Ảnh & Video Chất lượng cao Có trả phí (Pro)'
                      )
                    }
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-extrabold shrink-0 inline-flex items-center gap-1 transition cursor-pointer ${
                      draft.enablePaidAiMediaMode
                        ? 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-2xs'
                        : 'bg-amber-600 hover:bg-amber-700 text-white shadow-2xs'
                    }`}
                  >
                    {draft.enablePaidAiMediaMode ? (
                      <Unlock className="w-3 h-3" />
                    ) : (
                      <Lock className="w-3 h-3" />
                    )}
                    <span>{draft.enablePaidAiMediaMode ? 'ĐANG BẬT' : 'ĐANG TẮT'}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Global Live Switches Header */}
            <div className="p-3 rounded-xl border border-indigo-200 bg-indigo-50/50 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-extrabold text-indigo-950 text-xs flex items-center gap-1.5">
                    <Unlock className="w-4 h-4 text-indigo-600 shrink-0" />
                    <span>Mở / Khóa Tính Năng Ứng Dụng (Toàn hệ thống)</span>
                  </p>
                  <p className="text-[11px] text-slate-600 leading-snug mt-0.5">
                    Áp dụng trực tiếp cho các <strong>tài khoản trải nghiệm / miễn phí</strong> trên cả AI Studio &amp; Vercel. Riêng tài khoản Quản trị và tài khoản đã kích hoạt bản quyền luôn mở toàn bộ.
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() => handleBulkToggleAppModules(true)}
                    className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-[11px] font-bold inline-flex items-center gap-1 transition cursor-pointer"
                  >
                    <Unlock className="w-3 h-3" />
                    <span>Mở hết (6/6)</span>
                  </button>
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() => handleBulkToggleAppModules(false)}
                    className="px-2.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white text-[11px] font-bold inline-flex items-center gap-1 transition cursor-pointer"
                  >
                    <Lock className="w-3 h-3" />
                    <span>Khóa nâng cao</span>
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                {APP_FEATURE_DEFINITIONS.map((feat, idx) => {
                  const isOpen = Boolean(draft[feat.configFlag]);
                  const IconComp =
                    feat.key === 'image_scan'
                      ? ScanSearch
                      : feat.key === 'ai_hd_create'
                      ? Wand2
                      : feat.key === 'hd_image_download'
                      ? Sparkles
                      : feat.key === 'hoc_lieu_gdtc'
                      ? BookOpen
                      : feat.key === 'virtual_teacher'
                      ? Video
                      : FlaskConical;

                  return (
                    <div
                      key={feat.key}
                      className={`p-2.5 rounded-xl border flex items-center justify-between gap-3 transition ${
                        isOpen
                          ? 'border-emerald-200 bg-white'
                          : 'border-amber-300 bg-amber-50/70'
                      }`}
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        <div
                          className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                            isOpen
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-amber-100 text-amber-800 border border-amber-300'
                          }`}
                        >
                          <IconComp className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-extrabold text-slate-900 text-xs leading-snug">
                            {idx + 1}. {feat.title}
                          </p>
                          <p className="text-[11px] text-slate-600 leading-snug mt-0.5">
                            {feat.description}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={() =>
                          handleQuickToggle(feat.configFlag, !isOpen, feat.title)
                        }
                        className={`px-3 py-1.5 rounded-lg text-[11px] font-extrabold shrink-0 inline-flex items-center gap-1 transition cursor-pointer ${
                          isOpen
                            ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-2xs'
                            : 'bg-amber-600 hover:bg-amber-700 text-white shadow-2xs'
                        }`}
                      >
                        {isOpen ? (
                          <Unlock className="w-3 h-3" />
                        ) : (
                          <Lock className="w-3 h-3" />
                        )}
                        <span>{isOpen ? 'ĐANG MỞ' : 'ĐANG KHÓA'}</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Per-Account Individual Teacher Feature Unlock */}
            <div className="p-3 rounded-xl border border-blue-200 bg-blue-50/40 space-y-2.5">
              <div>
                <p className="font-extrabold text-blue-950 text-xs flex items-center gap-1.5">
                  <UserCheck className="w-4 h-4 text-blue-600 shrink-0" />
                  <span>Mở Khóa Riêng Theo Từng Tài Khoản Giáo Viên (Email)</span>
                </p>
                <p className="text-[11px] text-slate-600 leading-snug mt-0.5">
                  Dùng khi Quản trị viên vẫn giữ khóa chung phía trên nhưng muốn mở riêng từng tính năng (Quét ảnh, Tạo/Tải ảnh HD, Học liệu GDTC, GV Ảo...) cho một thầy/cô cụ thể.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="email"
                  list="admin-known-teacher-emails"
                  value={grantEmailInput}
                  onChange={(e) => setGrantEmailInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleLoadTeacherGrant();
                    }
                  }}
                  placeholder="Nhập email giáo viên (vd: giaovien@gmail.com)..."
                  className="flex-1 min-w-[200px] px-2.5 py-1.5 rounded-lg border border-blue-200 bg-white text-xs font-medium text-slate-900 focus:outline-none focus:border-blue-500"
                />
                {knownTeacherEmails.length > 0 && (
                  <datalist id="admin-known-teacher-emails">
                    {knownTeacherEmails.map((em) => (
                      <option key={em} value={em} />
                    ))}
                  </datalist>
                )}
                <button
                  type="button"
                  disabled={isLoadingGrant}
                  onClick={() => handleLoadTeacherGrant()}
                  className="px-3 py-1.5 rounded-lg bg-white hover:bg-blue-100 border border-blue-300 text-blue-800 font-bold text-[11px] inline-flex items-center gap-1 transition cursor-pointer shrink-0"
                >
                  {isLoadingGrant ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Search className="w-3.5 h-3.5" />
                  )}
                  <span>Kiểm tra quyền</span>
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {APP_FEATURE_DEFINITIONS.map((feat) => {
                  const active = grantSelectedFeatures.includes(feat.key);
                  return (
                    <button
                      key={feat.key}
                      type="button"
                      onClick={() => handleToggleGrantFeature(feat.key)}
                      className={`px-2.5 py-2 rounded-lg border text-left text-[11px] font-bold flex items-center justify-between gap-1.5 transition cursor-pointer ${
                        active
                          ? 'bg-emerald-600 text-white border-emerald-700 shadow-2xs'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-blue-300 hover:bg-blue-50/50'
                      }`}
                    >
                      <span className="truncate">{feat.shortLabel}</span>
                      {active ? (
                        <Unlock className="w-3 h-3 shrink-0" />
                      ) : (
                        <Lock className="w-3 h-3 shrink-0 opacity-50" />
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setGrantSelectedFeatures([...ALL_APP_FEATURE_KEYS])}
                    className="px-2 py-1 rounded-md bg-white hover:bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10.5px] font-bold cursor-pointer"
                  >
                    Chọn hết (6/6)
                  </button>
                  <button
                    type="button"
                    onClick={() => setGrantSelectedFeatures([])}
                    className="px-2 py-1 rounded-md bg-white hover:bg-rose-50 border border-rose-200 text-rose-700 text-[10.5px] font-bold cursor-pointer"
                  >
                    Bỏ chọn hết
                  </button>
                  {loadedGrantEmail && (
                    <span className="text-[10.5px] text-slate-500 truncate max-w-[160px]">
                      Đang sửa: <strong>{loadedGrantEmail}</strong>
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  disabled={isSavingGrant || !grantEmailInput.trim()}
                  onClick={() => handleSaveTeacherGrant()}
                  className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold text-xs inline-flex items-center gap-1.5 transition cursor-pointer"
                >
                  {isSavingGrant ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Save className="w-3.5 h-3.5" />
                  )}
                  <span>Lưu mở khóa cho tài khoản này</span>
                </button>
              </div>
            </div>

            {/* Per-Account Free-Quota Reopen Card */}
            {renderReopenFreeQuotaCard()}
          </div>
        )}

        {/* SUB-TAB 1: FREE EXPERIENCE & FEATURE FLAGS */}
        {subTab === 'features' && (
          <div className="space-y-2.5">
            {/* Per-Account Free-Quota Reopen Card */}
            {renderReopenFreeQuotaCard()}

            {/* Toggle 0: Library Free Download Gate (DEFAULT LOCKED) */}
            <div
              className={`p-3 rounded-xl border-2 flex items-center justify-between gap-3 ${
                draft.allowFreeLibraryDownload
                  ? 'border-emerald-300 bg-emerald-50/70'
                  : 'border-amber-300 bg-amber-50/70'
              }`}
            >
              <div className="min-w-0">
                <p className="font-extrabold text-slate-900 text-xs">
                  0. Mở tải file Word trực tiếp trong Thư viện 35 Tuần cho tài khoản miễn phí
                </p>
                <p className="text-[11px] text-slate-600 leading-snug mt-0.5">
                  <strong>Mặc định KHÓA.</strong> Khi Quản trị viên bật mở, tài khoản miễn phí được tải trực tiếp từ Thư viện theo đúng{' '}
                  <strong>chính sách tài khoản miễn phí</strong> (tối đa{' '}
                  <strong>
                    {draft.allowFreeAllWeeksDownload
                      ? '35 tuần (sự kiện đặc biệt)'
                      : draft.allowFreeConsecutiveWeeksDownload
                      ? `${draft.freeConsecutiveWeeksCount} tuần`
                      : draft.allowFreeCurrentWeekDownload
                      ? '1 tuần'
                      : `${draft.freeConsecutiveWeeksCount} tuần`}
                  </strong>
                  , hết lượt tự động khóa lại).
                </p>
              </div>
              <button
                type="button"
                disabled={isSaving}
                onClick={() =>
                  handleQuickToggle(
                    'allowFreeLibraryDownload',
                    !draft.allowFreeLibraryDownload,
                    'Tải giáo án trực tiếp trong Thư viện cho tài khoản miễn phí'
                  )
                }
                className={`px-3 py-1.5 rounded-full text-[11px] font-extrabold shrink-0 transition cursor-pointer ${
                  draft.allowFreeLibraryDownload
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-amber-600 text-white hover:bg-amber-700 shadow-xs'
                }`}
              >
                {draft.allowFreeLibraryDownload ? 'ĐANG MỞ' : 'ĐANG KHÓA'}
              </button>
            </div>

            {/* Toggle 1: Current week download */}
            <div className="p-3 rounded-xl border border-emerald-200 bg-emerald-50/50 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-extrabold text-slate-900 text-xs">
                  1. Mở tải Tuần hiện hành cho tài khoản miễn phí
                </p>
                <p className="text-[11px] text-slate-600 leading-snug mt-0.5">
                  Người dùng đăng nhập miễn phí được tải ngay file Word (.DOCX) của tuần đang soạn để trải nghiệm thực tế.
                </p>
              </div>
              <button
                type="button"
                disabled={isSaving}
                onClick={() =>
                  handleQuickToggle(
                    'allowFreeCurrentWeekDownload',
                    !draft.allowFreeCurrentWeekDownload,
                    'Tải tuần hiện hành miễn phí'
                  )
                }
                className={`px-3 py-1.5 rounded-full text-[11px] font-extrabold shrink-0 transition cursor-pointer ${
                  draft.allowFreeCurrentWeekDownload
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                }`}
              >
                {draft.allowFreeCurrentWeekDownload ? 'ĐANG MỞ' : 'ĐANG KHÓA'}
              </button>
            </div>

            {/* Toggle 2: Consecutive 4 weeks creation & download */}
            <div className="p-3 rounded-xl border-2 border-indigo-200 bg-indigo-50/50 space-y-2.5">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-extrabold text-indigo-950 text-xs flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                    <span>2. Mở Tạo &amp; Tải {draft.freeConsecutiveWeeksCount} tuần liên tiếp cho người dùng trải nghiệm</span>
                  </p>
                  <p className="text-[11px] text-slate-600 leading-snug mt-0.5">
                    Cho phép tài khoản miễn phí tạo và tải trọn bộ {draft.freeConsecutiveWeeksCount} tuần liên tiếp tính từ tuần hiện hành (đủ ảnh SGK &amp; sơ đồ đội hình).
                  </p>
                </div>
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() =>
                    handleQuickToggle(
                      'allowFreeConsecutiveWeeksDownload',
                      !draft.allowFreeConsecutiveWeeksDownload,
                      `Tạo & tải ${draft.freeConsecutiveWeeksCount} tuần liên tiếp miễn phí`
                    )
                  }
                  className={`px-3 py-1.5 rounded-full text-[11px] font-extrabold shrink-0 transition cursor-pointer ${
                    draft.allowFreeConsecutiveWeeksDownload
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                  }`}
                >
                  {draft.allowFreeConsecutiveWeeksDownload ? 'ĐANG MỞ' : 'ĐANG KHÓA'}
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-indigo-200/70">
                <span className="text-[11px] font-bold text-indigo-900">
                  Số tuần liên tiếp được mở trải nghiệm:
                </span>
                <div className="flex items-center gap-1">
                  {[2, 3, 4, 6, 8].map((cnt) => (
                    <button
                      key={cnt}
                      type="button"
                      disabled={isSaving}
                      onClick={() => {
                        setDraft((p) => ({ ...p, freeConsecutiveWeeksCount: cnt }));
                        handleSavePatch(
                          { freeConsecutiveWeeksCount: cnt },
                          `Đã đặt số tuần trải nghiệm liên tiếp là ${cnt} tuần.`
                        );
                      }}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold transition cursor-pointer ${
                        draft.freeConsecutiveWeeksCount === cnt
                          ? 'bg-indigo-600 text-white'
                          : 'bg-white border border-indigo-200 text-indigo-800 hover:bg-indigo-100'
                      }`}
                    >
                      {cnt} tuần
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Toggle 3: Special event all 35 weeks free */}
            <div className="p-3 rounded-xl border border-amber-200 bg-amber-50/50 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-extrabold text-amber-950 text-xs">
                  3. Sự kiện mở tải TOÀN BỘ 35 tuần miễn phí (HK I, HK II, Cả năm)
                </p>
                <p className="text-[11px] text-slate-600 leading-snug mt-0.5">
                  Dùng khi Quản trị viên muốn tặng toàn bộ giáo án cả năm nhân dịp lễ đặc biệt (20/11, khai giảng...).
                </p>
              </div>
              <button
                type="button"
                disabled={isSaving}
                onClick={() =>
                  handleQuickToggle(
                    'allowFreeAllWeeksDownload',
                    !draft.allowFreeAllWeeksDownload,
                    'Mở tải toàn bộ 35 tuần miễn phí'
                  )
                }
                className={`px-3 py-1.5 rounded-full text-[11px] font-extrabold shrink-0 transition cursor-pointer ${
                  draft.allowFreeAllWeeksDownload
                    ? 'bg-amber-600 text-white shadow-xs'
                    : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                }`}
              >
                {draft.allowFreeAllWeeksDownload ? 'ĐANG MỞ' : 'ĐANG TẮT'}
              </button>
            </div>

            {/* Toggle 4: Guest preview */}
            <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-extrabold text-slate-900 text-xs">
                  4. Cho phép khách xem trước nội dung không cần đăng nhập
                </p>
                <p className="text-[11px] text-slate-600 leading-snug mt-0.5">
                  Tắt tùy chọn này nếu muốn yêu cầu đăng nhập tài khoản trước khi sử dụng.
                </p>
              </div>
              <button
                type="button"
                disabled={isSaving}
                onClick={() =>
                  handleQuickToggle(
                    'allowGuestPreviewWithoutLogin',
                    !draft.allowGuestPreviewWithoutLogin,
                    'Xem trước không cần đăng nhập'
                  )
                }
                className={`px-3 py-1.5 rounded-full text-[11px] font-extrabold shrink-0 transition cursor-pointer ${
                  draft.allowGuestPreviewWithoutLogin
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                }`}
              >
                {draft.allowGuestPreviewWithoutLogin ? 'CHO PHÉP' : 'BẮT ĐĂNG NHẬP'}
              </button>
            </div>
          </div>
        )}

        {/* SUB-TAB 2: BRANDING & LIVE ANNOUNCEMENT CMS */}
        {subTab === 'branding' && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Tên ứng dụng</label>
                <input
                  type="text"
                  value={draft.appName}
                  onChange={(e) => setDraft((p) => ({ ...p, appName: e.target.value }))}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Nhãn phiên bản</label>
                <input
                  type="text"
                  value={draft.appVersionBadge}
                  onChange={(e) => setDraft((p) => ({ ...p, appVersionBadge: e.target.value }))}
                  placeholder="2.0"
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Khẩu hiệu / Dòng phụ dưới tiêu đề</label>
              <input
                type="text"
                value={draft.appSubtitle}
                onChange={(e) => setDraft((p) => ({ ...p, appSubtitle: e.target.value }))}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs"
              />
            </div>

            {/* Global Announcement Bar */}
            <div className="p-3 rounded-xl border border-blue-200 bg-blue-50/40 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-extrabold text-blue-950 text-xs flex items-center gap-1.5">
                  <Megaphone className="w-3.5 h-3.5 text-blue-600" />
                  <span>Thanh Thông Báo Nổi Toàn Hệ Thống</span>
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setDraft((p) => ({ ...p, announcementEnabled: !p.announcementEnabled }))
                  }
                  className={`px-2.5 py-1 rounded-full text-[10.5px] font-extrabold cursor-pointer ${
                    draft.announcementEnabled ? 'bg-blue-600 text-white' : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {draft.announcementEnabled ? 'Đang hiện' : 'Đang ẩn'}
                </button>
              </div>

              <textarea
                rows={2}
                value={draft.announcementText}
                onChange={(e) => setDraft((p) => ({ ...p, announcementText: e.target.value }))}
                placeholder="Nhập thông báo chúc mừng ngày lễ, lịch tập huấn hoặc ưu đãi trải nghiệm..."
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
              />

              <div className="flex flex-wrap items-center gap-1.5">
                {(['info', 'success', 'warning', 'holiday'] as AnnouncementTone[]).map((tone) => (
                  <button
                    key={tone}
                    type="button"
                    onClick={() => setDraft((p) => ({ ...p, announcementTone: tone }))}
                    className={`px-2 py-0.5 rounded-md text-[10.5px] font-bold border cursor-pointer ${
                      draft.announcementTone === tone
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-700 border-slate-300'
                    }`}
                  >
                    {tone === 'info'
                      ? 'Xanh dương'
                      : tone === 'success'
                      ? 'Xanh lá'
                      : tone === 'warning'
                      ? 'Vàng nổi bật'
                      : 'Lễ hội (Đỏ vàng)'}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap gap-1 pt-1">
                {ANNOUNCEMENT_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() =>
                      setDraft((p) => ({
                        ...p,
                        announcementEnabled: true,
                        announcementTone: preset.tone,
                        announcementText: preset.text
                      }))
                    }
                    className="px-2 py-0.5 rounded-md bg-white hover:bg-blue-100 border border-blue-200 text-blue-800 text-[10.5px] font-semibold cursor-pointer"
                  >
                    + Mẫu: {preset.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Author & Footer Info */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Tên tác giả / Quản trị</label>
                <input
                  type="text"
                  value={draft.authorName}
                  onChange={(e) => setDraft((p) => ({ ...p, authorName: e.target.value }))}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Đơn vị công tác</label>
                <input
                  type="text"
                  value={draft.authorOrg}
                  onChange={(e) => setDraft((p) => ({ ...p, authorOrg: e.target.value }))}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Email hỗ trợ</label>
                <input
                  type="email"
                  value={draft.supportEmail}
                  onChange={(e) => setDraft((p) => ({ ...p, supportEmail: e.target.value }))}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">SĐT / Zalo hỗ trợ (tùy chọn)</label>
                <input
                  type="text"
                  value={draft.supportPhone}
                  onChange={(e) => setDraft((p) => ({ ...p, supportPhone: e.target.value }))}
                  placeholder="VD: 0915900112"
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Link Fanpage Facebook chính thức (SEO &amp; Chân trang)</label>
                <input
                  type="url"
                  value={draft.fanpageUrl || ''}
                  onChange={(e) => setDraft((p) => ({ ...p, fanpageUrl: e.target.value }))}
                  placeholder="https://www.facebook.com/PESMARTPLAN20"
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Link Nhóm Cộng đồng Facebook</label>
                <input
                  type="url"
                  value={draft.facebookGroupUrl || ''}
                  onChange={(e) => setDraft((p) => ({ ...p, facebookGroupUrl: e.target.value }))}
                  placeholder="https://www.facebook.com/groups/1439037848220116"
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Mô tả giới thiệu ở chân trang (Footer)</label>
              <textarea
                rows={2}
                value={draft.footerDescription}
                onChange={(e) => setDraft((p) => ({ ...p, footerDescription: e.target.value }))}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs"
              />
            </div>

            <button
              type="button"
              disabled={isSaving}
              onClick={handleSaveAllDraft}
              className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              <span>Lưu Thương Hiệu &amp; Thông Báo Toàn Trang</span>
            </button>
          </div>
        )}

        {/* SUB-TAB 3: PRICING & VIETQR */}
        {subTab === 'pricing' && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Gói 1 Tuần (đ)</label>
                <input
                  type="number"
                  min={0}
                  step={5000}
                  value={draft.priceWeekVnd}
                  onChange={(e) => setDraft((p) => ({ ...p, priceWeekVnd: Number(e.target.value) || 0 }))}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-bold tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Gói 1 Tháng / 4 Tuần (đ)</label>
                <input
                  type="number"
                  min={0}
                  step={5000}
                  value={draft.priceMonthVnd}
                  onChange={(e) => setDraft((p) => ({ ...p, priceMonthVnd: Number(e.target.value) || 0 }))}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-bold tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Gói 1 Học Kỳ (đ)</label>
                <input
                  type="number"
                  min={0}
                  step={10000}
                  value={draft.priceSemesterVnd}
                  onChange={(e) => setDraft((p) => ({ ...p, priceSemesterVnd: Number(e.target.value) || 0 }))}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-bold tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Gói Cả Năm (đ)</label>
                <input
                  type="number"
                  min={0}
                  step={10000}
                  value={draft.priceFullYearVnd}
                  onChange={(e) => setDraft((p) => ({ ...p, priceFullYearVnd: Number(e.target.value) || 0 }))}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-bold tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Số ngày dùng thử</label>
                <input
                  type="number"
                  min={1}
                  max={3650}
                  value={draft.trialDurationDays}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, trialDurationDays: Math.max(1, Number(e.target.value) || 120) }))
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-bold tabular-nums"
                />
              </div>
            </div>

            <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2.5">
              <p className="font-extrabold text-slate-900 text-xs">Thông tin Tài khoản nhận chuyển khoản VietQR</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Mã ngân hàng VietQR (VD: VCB, MB, BIDV, TCB, ACB)</label>
                  <input
                    type="text"
                    value={draft.bankCode}
                    onChange={(e) => setDraft((p) => ({ ...p, bankCode: e.target.value.toUpperCase() }))}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Tên ngân hàng hiển thị</label>
                  <input
                    type="text"
                    value={draft.bankName}
                    onChange={(e) => setDraft((p) => ({ ...p, bankName: e.target.value }))}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Số tài khoản</label>
                  <input
                    type="text"
                    value={draft.bankAccountNumber}
                    onChange={(e) => setDraft((p) => ({ ...p, bankAccountNumber: e.target.value }))}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Chủ tài khoản (có dấu)</label>
                  <input
                    type="text"
                    value={draft.bankAccountHolder}
                    onChange={(e) => setDraft((p) => ({ ...p, bankAccountHolder: e.target.value }))}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Chủ tài khoản KHÔNG DẤU (dùng cho mã QR)</label>
                  <input
                    type="text"
                    value={draft.bankAccountHolderAscii}
                    onChange={(e) => setDraft((p) => ({ ...p, bankAccountHolderAscii: e.target.value.toUpperCase() }))}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-mono"
                  />
                </div>
              </div>

              <div className="flex items-center gap-3 pt-1">
                <img
                  src={buildLiveVietQrUrl(draft, draft.priceWeekVnd, 'Test QR PE SmartPlan')}
                  alt="Xem trước mã VietQR"
                  className="w-20 h-20 rounded-lg border border-slate-300 bg-white object-contain shrink-0"
                />
                <div className="text-[11px] text-slate-600 space-y-0.5">
                  <p className="font-bold text-slate-900">Xem trước mã VietQR trực tiếp</p>
                  <p>
                    {draft.bankName} ({draft.bankCode}) · <span className="font-mono font-bold">{draft.bankAccountNumber}</span>
                  </p>
                  <p>
                    Giá gói: 1 tuần <strong>{formatVnd(draft.priceWeekVnd)}</strong> · 1 HK{' '}
                    <strong>{formatVnd(draft.priceSemesterVnd)}</strong> · Cả năm{' '}
                    <strong>{formatVnd(draft.priceFullYearVnd)}</strong>
                  </p>
                </div>
              </div>
            </div>

            <button
              type="button"
              disabled={isSaving}
              onClick={handleSaveAllDraft}
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              <span>Lưu Bảng Giá &amp; Thông Tin VietQR</span>
            </button>
          </div>
        )}

        {/* SUB-TAB 4: MAINTENANCE & JSON BACKUP */}
        {subTab === 'backup' && (
          <div className="space-y-3">
            {/* Maintenance Mode */}
            <div className="p-3 rounded-xl border-2 border-rose-200 bg-rose-50/50 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-extrabold text-rose-950 text-xs flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 text-rose-600" />
                  <span>Chế độ Bảo trì Hệ thống</span>
                </span>
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() =>
                    handleQuickToggle('maintenanceMode', !draft.maintenanceMode, 'Chế độ bảo trì hệ thống')
                  }
                  className={`px-3 py-1 rounded-full text-[11px] font-extrabold cursor-pointer ${
                    draft.maintenanceMode ? 'bg-rose-600 text-white' : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {draft.maintenanceMode ? 'ĐANG BẢO TRÌ' : 'HOẠT ĐỘNG BÌNH THƯỜNG'}
                </button>
              </div>
              <p className="text-[11px] text-rose-900/80">
                Khi bật, người dùng thường sẽ thấy thông báo bảo trì; riêng tài khoản Quản trị viên vẫn đăng nhập và thao tác bình thường.
              </p>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={draft.maintenanceMessage}
                  onChange={(e) => setDraft((p) => ({ ...p, maintenanceMessage: e.target.value }))}
                  className="flex-1 px-2.5 py-1.5 rounded-lg border border-rose-200 bg-white text-xs"
                />
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() =>
                    handleSavePatch(
                      { maintenanceMessage: draft.maintenanceMessage },
                      'Đã lưu nội dung thông báo bảo trì.'
                    )
                  }
                  className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs cursor-pointer shrink-0"
                >
                  Lưu
                </button>
              </div>
            </div>

            {/* Backup & Restore */}
            <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2.5">
              <p className="font-extrabold text-slate-900 text-xs">Sao lưu &amp; Khôi phục Cấu hình Toàn Hệ Thống</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={handleExportJson}
                  className="py-2 px-3 rounded-xl bg-white hover:bg-blue-50 border border-slate-300 text-slate-800 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-blue-600" />
                  <span>Xuất JSON Sao lưu</span>
                </button>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="py-2 px-3 rounded-xl bg-white hover:bg-emerald-50 border border-slate-300 text-slate-800 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Nạp JSON Cấu hình</span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleImportJson}
                  className="hidden"
                />

                {!confirmReset ? (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="py-2 px-3 rounded-xl bg-white hover:bg-rose-50 border border-rose-200 text-rose-700 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Về mặc định</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={handleResetDefaults}
                      className="flex-1 py-2 px-2 rounded-xl bg-rose-600 text-white font-bold text-[11px] cursor-pointer"
                    >
                      Xác nhận
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="py-2 px-2 rounded-xl bg-slate-200 text-slate-700 font-bold text-[11px] cursor-pointer"
                    >
                      Hủy
                    </button>
                  </div>
                )}
              </div>
              {draft.updatedAt > 0 && (
                <p className="text-[10.5px] text-slate-500">
                  Cập nhật gần nhất: {new Date(draft.updatedAt).toLocaleString('vi-VN')} (mặc định: 4 tuần liên tiếp{' '}
                  {DEFAULT_APP_CONFIG.allowFreeConsecutiveWeeksDownload ? 'mở' : 'khóa'})
                </p>
              )}
            </div>
          </div>
        )}

        {/* SUB-TAB 5: TEACHER TAB 6 WELCOME SURVEY RESPONSES */}
        {subTab === 'survey_feedback' && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-emerald-50 border border-emerald-200">
              <div>
                <p className="font-extrabold text-emerald-950 text-xs flex items-center gap-1.5">
                  <MessageSquareHeart className="w-4 h-4 text-emerald-600" />
                  <span>Phản Hồi &amp; Khảo Sát Quý Thầy Cô (Tab 6 — PeSmartPlan 2.0)</span>
                </p>
                <p className="text-[11px] text-emerald-800 mt-0.5">
                  Tổng hợp tự động các phiếu trắc nghiệm 5 câu và góp ý cải thiện thầy cô gửi từ Tab 6.
                </p>
              </div>
              <button
                type="button"
                disabled={isLoadingSurveys}
                onClick={() => void loadTeacherSurveys()}
                className="px-3 py-1.5 rounded-lg bg-white hover:bg-emerald-100 border border-emerald-300 text-emerald-800 font-bold text-[11px] inline-flex items-center gap-1.5 transition cursor-pointer"
              >
                {isLoadingSurveys ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="w-3.5 h-3.5" />
                )}
                <span>Làm mới</span>
              </button>
            </div>

            {surveyNeedsAuth && (
              <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-900 font-semibold">
                Hãy đăng nhập Google bằng tài khoản Quản trị viên để đồng bộ toàn bộ phiếu khảo sát từ máy chủ Cloud (hiện đang hiển thị bản lưu cục bộ trên máy này).
              </div>
            )}

            {surveyError && (
              <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-[11px] text-rose-800 font-semibold">
                {surveyError}
              </div>
            )}

            {/* Quick KPI Summary */}
            <div className="grid grid-cols-3 gap-2">
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-center">
                <p className="text-[10.5px] font-bold text-slate-500">Tổng phiếu góp ý</p>
                <p className="text-lg font-extrabold text-slate-900">{surveyItems.length}</p>
              </div>
              <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-center">
                <p className="text-[10.5px] font-bold text-emerald-700">Hài lòng / Rất hài lòng</p>
                <p className="text-lg font-extrabold text-emerald-800">
                  {surveyItems.length > 0
                    ? `${Math.round(
                        (surveyItems.filter(
                          (s) => s.q1Satisfied === 'rat_hai_long' || s.q1Satisfied === 'hai_long'
                        ).length /
                          surveyItems.length) *
                          100
                      )}%`
                    : '0%'}
                </p>
              </div>
              <div className="p-2.5 rounded-xl bg-sky-50 border border-sky-200 text-center">
                <p className="text-[10.5px] font-bold text-sky-700">Sẽ tiếp tục quay lại</p>
                <p className="text-lg font-extrabold text-sky-800">
                  {surveyItems.length > 0
                    ? `${Math.round(
                        (surveyItems.filter(
                          (s) =>
                            s.q5UsefulAndReturn === 'rat_huu_ich_se_quay_lai' ||
                            s.q5UsefulAndReturn === 'huu_ich_se_dung_tiep'
                        ).length /
                          surveyItems.length) *
                          100
                      )}%`
                    : '0%'}
                </p>
              </div>
            </div>

            {isLoadingSurveys && surveyItems.length === 0 ? (
              <div className="py-8 text-center text-slate-500 flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
                <span>Đang tải phản hồi của quý thầy cô...</span>
              </div>
            ) : surveyItems.length === 0 ? (
              <div className="py-8 px-4 text-center rounded-xl border border-dashed border-slate-300 text-slate-500 text-xs">
                Chưa có phiếu khảo sát nào được gửi từ Tab 6. Khi quý thầy cô truy cập Tab 6 và bấm gửi góp ý, kết quả sẽ hiển thị ngay tại đây.
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
                {surveyItems.map((item) => (
                  <div
                    key={item.id}
                    className="p-3 rounded-xl border border-slate-200 bg-white space-y-2 shadow-2xs"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="inline-flex items-center gap-1 text-xs font-extrabold text-slate-900">
                            <Mail className="w-3.5 h-3.5 text-emerald-600" />
                            {item.email}
                          </span>
                          {item.teacherName && (
                            <span className="text-[11px] font-semibold text-slate-600">
                              ({item.teacherName})
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-[10.5px] text-slate-500">
                          <span className="inline-flex items-center gap-1 font-bold text-indigo-700">
                            <GraduationCap className="w-3 h-3" />
                            {EDUCATION_LEVEL_LABELS[item.educationLevel]} · {item.teachingGrades}
                          </span>
                          {item.schoolName && <span>· {item.schoolName}</span>}
                          <span>· Tuần {item.weekViewed}</span>
                          <span>· {new Date(item.createdAt).toLocaleString('vi-VN')}</span>
                        </div>
                      </div>
                      {!surveyNeedsAuth && (
                        <button
                          type="button"
                          onClick={async () => {
                            const ok = await deleteAdminTeacherSurvey(item.id);
                            if (ok) {
                              setSurveyItems((prev) => prev.filter((x) => x.id !== item.id));
                              showStatus('success', 'Đã xóa phiếu khảo sát.');
                            }
                          }}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                          title="Xóa phiếu này"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px]">
                      <div className="px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200">
                        <span className="font-bold text-slate-500">1. Hài lòng: </span>
                        <span className="font-bold text-emerald-800">{Q1_LABELS[item.q1Satisfied]}</span>
                      </div>
                      <div className="px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200">
                        <span className="font-bold text-slate-500">2. Giao diện: </span>
                        <span className="font-bold text-slate-800">{Q2_LABELS[item.q2ImproveUi]}</span>
                      </div>
                      <div className="px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200">
                        <span className="font-bold text-slate-500">3. CT &amp; Sư phạm: </span>
                        <span className="font-bold text-slate-800">
                          {Q3_LABELS[item.q3CurriculumPedagogy]}
                        </span>
                      </div>
                      <div className="px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200">
                        <span className="font-bold text-slate-500">4. Khó khăn: </span>
                        <span className="font-bold text-slate-800">
                          {Q4_LABELS[item.q4DifficultyLevel]}
                        </span>
                      </div>
                      <div className="sm:col-span-2 px-2.5 py-1.5 rounded-lg bg-sky-50/70 border border-sky-200">
                        <span className="font-bold text-sky-700">5. Hữu ích &amp; Quay lại: </span>
                        <span className="font-bold text-sky-950">
                          {Q5_LABELS[item.q5UsefulAndReturn]}
                        </span>
                      </div>
                    </div>

                    {item.q4DifficultyDetail && (
                      <div className="px-2.5 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-950">
                        <span className="font-bold">Chi tiết khó khăn: </span>
                        {item.q4DifficultyDetail}
                      </div>
                    )}

                    {item.unreasonableSuggestion && (
                      <div className="px-2.5 py-2 rounded-lg bg-emerald-50/70 border border-emerald-200 text-[11.5px] text-emerald-950">
                        <span className="font-extrabold">Đề xuất / Điểm chưa phù hợp: </span>
                        {item.unreasonableSuggestion}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
