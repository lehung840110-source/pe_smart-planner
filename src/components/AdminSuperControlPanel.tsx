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
  Loader2
} from 'lucide-react';
import { useAppConfig } from '../contexts/AppConfigContext';
import {
  AnnouncementTone,
  DEFAULT_APP_CONFIG,
  LiveAppConfig,
  buildLiveVietQrUrl,
  normalizeAppConfig
} from '../services/appConfigService';
import { formatVnd } from '../utils/subscriptionPlans';

interface AdminSuperControlPanelProps {
  authToken: string | null;
  onOpenBannerCustomizer?: () => void;
}

type ControlSubTab = 'features' | 'branding' | 'pricing' | 'backup';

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
  onOpenBannerCustomizer
}) => {
  const { appConfig, updateAppConfig, resetAppConfigToDefault } = useAppConfig();
  const [subTab, setSubTab] = useState<ControlSubTab>('features');
  const [draft, setDraft] = useState<LiveAppConfig>(appConfig);
  const [isSaving, setIsSaving] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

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
      | 'announcementEnabled'
      | 'maintenanceMode',
    nextVal: boolean,
    label: string
  ) => {
    const nextDraft = { ...draft, [key]: nextVal };
    setDraft(nextDraft);
    await handleSavePatch(
      { [key]: nextVal },
      `${nextVal ? 'Đã BẬT' : 'Đã TẮT'}: ${label}`
    );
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
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 p-1.5 bg-slate-100 border-b border-slate-200 text-[11px]">
        {[
          { id: 'features' as ControlSubTab, label: 'Mở 4 Tuần & Quyền', icon: CalendarRange },
          { id: 'branding' as ControlSubTab, label: 'Thương hiệu & TB', icon: Megaphone },
          { id: 'pricing' as ControlSubTab, label: 'Giá & VietQR', icon: Landmark },
          { id: 'backup' as ControlSubTab, label: 'Sao lưu & Bảo trì', icon: Sliders }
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
        {/* SUB-TAB 1: FREE EXPERIENCE & FEATURE FLAGS */}
        {subTab === 'features' && (
          <div className="space-y-2.5">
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
                  placeholder="VD: 09xx.xxx.xxx"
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
      </div>
    </div>
  );
};
