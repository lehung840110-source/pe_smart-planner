import React, { useMemo, useRef, useState } from 'react';
import {
  Check,
  Cloud,
  Copy,
  Database,
  Download,
  ExternalLink,
  FileJson,
  Link2,
  Loader2,
  RefreshCw,
  Rocket,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  AdminMarketingPost,
  AdminTeacherGroup,
  MarketingBridgeInfo,
} from '../services/adminMarketingService';
import { fetchMarketingBridgeInfo } from '../services/adminMarketingService';
import {
  buildCompanionAppAiStudioPrompt,
  buildMarketingTransferBundle,
  buildSharedFirebaseSnippet,
  buildStandaloneMarketingUrl,
  getPublicFirebaseBridgeDescriptor,
  loadExternalCompanionAppConfig,
  parseMarketingTransferBundleJson,
  sanitizeExternalCompanionUrl,
  saveExternalCompanionAppConfig,
  type ExternalCompanionAppConfig,
  type ParsedMarketingBundlePreview,
} from '../utils/marketingTransferBundle';

interface MarketingExternalBridgePanelProps {
  posts: AdminMarketingPost[];
  groups: AdminTeacherGroup[];
  authToken?: string | null;
  cloudConnected: boolean;
  onConnectCloud: () => Promise<void> | void;
  onImportBundleData: (
    preview: ParsedMarketingBundlePreview
  ) => Promise<{
    savedPosts: number;
    savedGroups: number;
    plan30Applied: boolean;
    partnersApplied: boolean;
    libraryPostedMergedCount: number;
  }>;
  onCompanionAppChange: (config: ExternalCompanionAppConfig | null) => void;
  onNotify: (message: string, tone?: 'success' | 'error' | 'info') => void;
}

const STANDALONE_TAB_OPTIONS: Array<{ id: string; label: string }> = [
  { id: 'composer', label: 'Soạn bài & AI tạo Poster/Video' },
  { id: 'calendar', label: 'Kho bài & Lịch đăng Fanpage' },
  { id: 'fanpage_feed', label: 'Quản lý Fanpage & Tương tác' },
  { id: 'plan30', label: 'Lộ trình 30 ngày' },
  { id: 'partners', label: 'Đối tác & Tài trợ GDTC' },
  { id: 'groups', label: 'Hội nhóm Giáo viên Facebook' },
  { id: 'connect', label: 'Kết nối Fanpage & Tách App' },
];

export const MarketingExternalBridgePanel: React.FC<MarketingExternalBridgePanelProps> = ({
  posts,
  groups,
  authToken,
  cloudConnected,
  onConnectCloud,
  onImportBundleData,
  onCompanionAppChange,
  onNotify,
}) => {
  const [selectedStandaloneTab, setSelectedStandaloneTab] = useState<string>('calendar');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const initialCompanion = useMemo(() => loadExternalCompanionAppConfig(), []);
  const [companionName, setCompanionName] = useState<string>(initialCompanion?.name || '');
  const [companionUrl, setCompanionUrl] = useState<string>(initialCompanion?.url || '');
  const [savedCompanion, setSavedCompanion] = useState<ExternalCompanionAppConfig | null>(
    initialCompanion
  );
  const [companionError, setCompanionError] = useState<string>('');

  const [checkingBridge, setCheckingBridge] = useState<boolean>(false);
  const [bridgeInfo, setBridgeInfo] = useState<MarketingBridgeInfo | null>(null);
  const [bridgeError, setBridgeError] = useState<string>('');

  const [importPreview, setImportPreview] = useState<ParsedMarketingBundlePreview | null>(null);
  const [importingBundle, setImportingBundle] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const firebaseDescriptor = useMemo(() => getPublicFirebaseBridgeDescriptor(), []);
  const standaloneUrl = useMemo(
    () => buildStandaloneMarketingUrl(selectedStandaloneTab),
    [selectedStandaloneTab]
  );

  const currentBundleSummary = useMemo(
    () => buildMarketingTransferBundle(posts, groups),
    [posts, groups]
  );

  const handleCopyText = async (key: string, text: string, successMessage: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      onNotify(successMessage, 'success');
      window.setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 2200);
    } catch {
      onNotify('Trình duyệt chưa cho phép sao chép tự động. Vui lòng chọn và chép thủ công.', 'error');
    }
  };

  const handleSaveCompanionApp = (e: React.FormEvent) => {
    e.preventDefault();
    setCompanionError('');
    const trimmedUrl = companionUrl.trim();
    if (!trimmedUrl) {
      setCompanionError('Vui lòng nhập đường dẫn ứng dụng ngoài (bắt đầu bằng https://).');
      return;
    }
    const safeUrl = sanitizeExternalCompanionUrl(trimmedUrl);
    if (!safeUrl) {
      setCompanionError(
        'Đường dẫn chưa hợp lệ. Chỉ chấp nhận địa chỉ https:// công khai (hoặc http://localhost khi thử nghiệm).'
      );
      return;
    }
    const saved = saveExternalCompanionAppConfig({
      name: companionName.trim() || 'App Truyền Thông Ngoài',
      url: safeUrl,
    });
    if (!saved) {
      setCompanionError('Không thể lưu cấu hình ứng dụng ngoài.');
      return;
    }
    setSavedCompanion(saved);
    setCompanionName(saved.name);
    setCompanionUrl(saved.url);
    onCompanionAppChange(saved);
    onNotify(`Đã gắn lối tắt "${saved.name}" lên thanh tiêu đề Phòng Truyền Thông.`, 'success');
  };

  const handleClearCompanionApp = () => {
    saveExternalCompanionAppConfig(null);
    setSavedCompanion(null);
    setCompanionName('');
    setCompanionUrl('');
    setCompanionError('');
    onCompanionAppChange(null);
    onNotify('Đã gỡ lối tắt ứng dụng ngoài.', 'info');
  };

  const handleCheckBridgeApi = async () => {
    setCheckingBridge(true);
    setBridgeError('');
    try {
      const info = await fetchMarketingBridgeInfo(authToken);
      setBridgeInfo(info);
      onNotify('Đã xác thực cổng kết nối Phòng Truyền Thông thành công.', 'success');
    } catch (err: any) {
      const msg = err?.message || 'Không thể kiểm tra cổng kết nối lúc này.';
      setBridgeError(msg);
      onNotify(msg, 'error');
    } finally {
      setCheckingBridge(false);
    }
  };

  const handleDownloadBundle = () => {
    try {
      const bundle = buildMarketingTransferBundle(posts, groups);
      const jsonText = JSON.stringify(bundle, null, 2);
      const blob = new Blob([jsonText], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const dateStr = new Date().toISOString().slice(0, 10);
      const a = document.createElement('a');
      a.href = url;
      a.download = `phong-truyen-thong-sync-${dateStr}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      onNotify(
        `Đã tải gói dữ liệu (${bundle.counts.posts} bài viết, ${bundle.counts.groups} hội nhóm, ${bundle.counts.partners} đối tác).`,
        'success'
      );
    } catch {
      onNotify('Không thể xuất tệp dữ liệu lúc này.', 'error');
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      onNotify('Tệp vượt quá giới hạn an toàn 2 MB.', 'error');
      return;
    }
    try {
      const rawText = await file.text();
      const preview = parseMarketingTransferBundleJson(rawText);
      if (!preview.valid) {
        setImportPreview(null);
        onNotify(preview.error || 'Tệp không hợp lệ.', 'error');
        return;
      }
      setImportPreview(preview);
      onNotify('Đã đọc tệp đồng bộ hợp lệ. Vui lòng xem tóm tắt và bấm Xác nhận Nhập.', 'info');
    } catch {
      onNotify('Không thể đọc nội dung tệp JSON đã chọn.', 'error');
    }
  };

  const handleConfirmImport = async () => {
    if (!importPreview || !importPreview.valid) return;
    setImportingBundle(true);
    try {
      const summary = await onImportBundleData(importPreview);
      setImportPreview(null);
      const parts: string[] = [];
      if (summary.savedPosts > 0) parts.push(`${summary.savedPosts} bài viết`);
      if (summary.savedGroups > 0) parts.push(`${summary.savedGroups} hội nhóm`);
      if (summary.plan30Applied) parts.push('Lộ trình 30 ngày');
      if (summary.partnersApplied) parts.push('Danh sách đối tác');
      if (summary.libraryPostedMergedCount > 0) {
        parts.push(`${summary.libraryPostedMergedCount} dấu bài mẫu đã đăng`);
      }
      onNotify(
        parts.length > 0
          ? `Đã nhập & đồng bộ thành công: ${parts.join(', ')}.`
          : 'Đã hoàn tất nhập dữ liệu.',
        'success'
      );
    } catch (err: any) {
      onNotify(err?.message || 'Có lỗi khi nhập dữ liệu đồng bộ.', 'error');
    } finally {
      setImportingBundle(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header Banner */}
      <div className="rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-50 via-white to-sky-50 p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <Rocket className="h-5 w-5 text-indigo-600" />
              Tách Ứng Dụng Độc Lập & Kết Nối Phòng Truyền Thông Qua Ứng Dụng Khác
            </h3>
            <p className="mt-1 text-sm text-slate-600">
              Chọn 1 trong 3 cách bên dưới: mở thẳng Phòng Truyền Thông như một ứng dụng riêng tại{' '}
              <span className="font-mono font-semibold text-indigo-700">/truyen-thong</span>, kết nối
              đồng bộ Cloud 2 chiều với ứng dụng quản trị ngoài, hoặc xuất/nhập toàn bộ dữ liệu bằng tệp{' '}
              <span className="font-mono font-semibold text-slate-800">.json</span>.
            </p>
          </div>
          <a
            href={standaloneUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700"
          >
            <ExternalLink className="h-4 w-4" />
            Mở App Độc Lập Ngay
          </a>
        </div>
      </div>

      {/* Card A: Standalone Dedicated App + External Companion Shortcut */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Link2 className="h-4 w-4 text-indigo-600" />
            Cách 1 · Mở Phòng Truyền Thông Độc Lập & Gắn Lối Tắt App Quản Trị Ngoài
          </h4>
          <span className="rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
            Không hiển thị giao diện Soạn Giáo Án
          </span>
        </div>

        <p className="mt-1.5 text-xs text-slate-600">
          Ghim đường dẫn bên dưới lên thanh dấu trang trình duyệt hoặc màn hình chính điện thoại để mở
          ngay Phòng Truyền Thông toàn màn hình (vẫn bảo vệ bằng tài khoản Quản trị{' '}
          <span className="font-semibold text-slate-800">{firebaseDescriptor.adminEmail}</span>).
        </p>

        <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Màn hình mở mặc định
            </label>
            <select
              value={selectedStandaloneTab}
              onChange={(e) => setSelectedStandaloneTab(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none"
            >
              {STANDALONE_TAB_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
          <div className="lg:col-span-8">
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Đường dẫn Ứng dụng Phòng Truyền Thông riêng
            </label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                readOnly
                value={standaloneUrl}
                className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-700"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() =>
                    handleCopyText(
                      'standalone_url',
                      standaloneUrl,
                      'Đã sao chép đường dẫn Phòng Truyền Thông độc lập.'
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  {copiedKey === 'standalone_url' ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  Chép link
                </button>
                <a
                  href={standaloneUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Mở tab riêng
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* External Companion App Linker */}
        <form
          onSubmit={handleSaveCompanionApp}
          className="mt-4 rounded-xl border border-slate-200 bg-slate-50/80 p-3.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-bold text-slate-800">
              Gắn đường dẫn Ứng dụng Quản trị Ngoài (chuyển nhanh 1 chạm trên thanh tiêu đề)
            </p>
            {savedCompanion && (
              <a
                href={savedCompanion.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:underline"
              >
                Mở {savedCompanion.name}
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
          <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-12">
            <input
              type="text"
              value={companionName}
              onChange={(e) => setCompanionName(e.target.value)}
              placeholder="Tên ứng dụng (VD: Quản trị Truyền thông Pro)"
              maxLength={60}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none sm:col-span-4"
            />
            <input
              type="url"
              value={companionUrl}
              onChange={(e) => setCompanionUrl(e.target.value)}
              placeholder="https://ten-ung-dung-khac.vercel.app"
              maxLength={350}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none sm:col-span-5"
            />
            <div className="flex gap-2 sm:col-span-3">
              <button
                type="submit"
                className="flex-1 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-bold text-white transition hover:bg-indigo-700"
              >
                Lưu lối tắt
              </button>
              {savedCompanion && (
                <button
                  type="button"
                  onClick={handleClearCompanionApp}
                  title="Gỡ lối tắt ứng dụng ngoài"
                  className="inline-flex items-center justify-center rounded-xl border border-rose-200 bg-white px-2.5 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
          {companionError && <p className="mt-2 text-xs font-medium text-rose-600">{companionError}</p>}
        </form>
      </div>

      {/* Card B: Live 2-Way Cloud Firestore Sync + Bridge Verification */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Database className="h-4 w-4 text-emerald-600" />
            Cách 2 · Kết Nối Đồng Bộ Cloud 2 Chiều Với Ứng Dụng Khác (Firebase Firestore Chung)
          </h4>
          {cloudConnected ? (
            <span className="inline-flex items-center gap-1.5 rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
              <Cloud className="h-3.5 w-3.5" />
              Cloud đang đồng bộ
            </span>
          ) : (
            <button
              type="button"
              onClick={() => onConnectCloud()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-800 transition hover:bg-amber-200"
            >
              <Cloud className="h-3.5 w-3.5" />
              Bật đồng bộ Cloud ngay
            </button>
          )}
        </div>

        <p className="mt-1.5 text-xs text-slate-600">
          Mọi bài viết, lịch đăng, hội nhóm và thống kê truy cập đều lưu trên kho Cloud Firestore dùng
          chung. Khi tạo hoặc kết nối một ứng dụng quản trị khác trỏ vào đúng Project ID và Database ID
          này (đăng nhập bằng <span className="font-semibold text-slate-800">{firebaseDescriptor.adminEmail}</span>),
          hai ứng dụng sẽ tự động đồng bộ dữ liệu theo thời gian thực.
        </p>

        <div className="mt-3 grid grid-cols-1 gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs sm:grid-cols-3">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              Firebase Project ID
            </span>
            <p className="mt-0.5 break-all font-mono font-semibold text-slate-800">
              {firebaseDescriptor.projectId || 'Chưa cấu hình'}
            </p>
          </div>
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              Firestore Database ID
            </span>
            <p className="mt-0.5 break-all font-mono font-semibold text-slate-800">
              {firebaseDescriptor.firestoreDatabaseId || '(default)'}
            </p>
          </div>
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              Bảng dữ liệu đồng bộ
            </span>
            <p className="mt-0.5 font-mono text-[11px] font-medium text-indigo-700">
              admin_marketing_posts, admin_teacher_groups, usage_events
            </p>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() =>
              handleCopyText(
                'ai_studio_prompt',
                buildCompanionAppAiStudioPrompt(),
                'Đã chép Prompt chuẩn. Bạn chỉ cần dán sang dự án ứng dụng mới để tạo App Quản trị kết nối chung dữ liệu.'
              )
            }
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-indigo-700"
          >
            {copiedKey === 'ai_studio_prompt' ? (
              <Check className="h-3.5 w-3.5" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            Chép Prompt tạo / kết nối App mới
          </button>

          <button
            type="button"
            onClick={() =>
              handleCopyText(
                'firebase_snippet',
                buildSharedFirebaseSnippet(),
                'Đã chép đoạn mã kết nối Firebase Firestore dùng chung.'
              )
            }
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            {copiedKey === 'firebase_snippet' ? (
              <Check className="h-3.5 w-3.5 text-emerald-600" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            Chép mã kết nối Firebase
          </button>

          <a
            href={firebaseDescriptor.authorizedDomainsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Thêm tên miền App mới trên Firebase
          </a>

          <button
            type="button"
            onClick={handleCheckBridgeApi}
            disabled={checkingBridge}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100 disabled:opacity-60"
          >
            {checkingBridge ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <ShieldCheck className="h-3.5 w-3.5" />
            )}
            Kiểm tra cổng API Bridge
          </button>
        </div>

        {bridgeError && (
          <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
            {bridgeError}
          </div>
        )}

        {bridgeInfo && (
          <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs text-emerald-900">
            <div className="flex flex-wrap items-center justify-between gap-2 font-bold">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                Cổng kết nối máy chủ đã xác thực Quản trị viên ({bridgeInfo.adminEmail})
              </span>
              <span className="font-mono text-[11px] font-normal text-emerald-700">
                {new Date(bridgeInfo.serverTimeMs).toLocaleTimeString('vi-VN')}
              </span>
            </div>
            <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-3">
              <div>
                Fanpage Graph API:{' '}
                <strong className={bridgeInfo.hasServerCredentials ? 'text-emerald-700' : 'text-amber-700'}>
                  {bridgeInfo.hasServerCredentials
                    ? `Sẵn sàng (${bridgeInfo.maskedPageId || 'Đã lưu'})`
                    : 'Chưa gắn token máy chủ'}
                </strong>
              </div>
              <div>
                AI tạo nội dung:{' '}
                <strong className={bridgeInfo.hasAiClient ? 'text-emerald-700' : 'text-amber-700'}>
                  {bridgeInfo.hasAiClient ? 'Đang hoạt động' : 'Chưa gắn API key'}
                </strong>
              </div>
              <div>
                Đường dẫn độc lập:{' '}
                <strong className="font-mono text-indigo-700">{bridgeInfo.standalonePath}</strong>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Card C: Full JSON Transfer Bundle Export / Import */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <FileJson className="h-4 w-4 text-amber-600" />
            Cách 3 · Xuất / Nhập Gói Dữ Liệu Đầy Đủ Sang Ứng Dụng Khác (.json)
          </h4>
          <span className="text-xs font-medium text-slate-500">
            Gồm cả Lộ trình 30 ngày & Đối tác
          </span>
        </div>

        <p className="mt-1.5 text-xs text-slate-600">
          Dùng để sao lưu toàn bộ Phòng Truyền Thông hoặc mang sang một ứng dụng hoàn toàn riêng biệt
          (kể cả khác tài khoản Firebase). Dữ liệu nhập vào sẽ được kiểm tra hợp lệ trước khi gộp và
          đồng bộ lên Cloud.
        </p>

        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-5">
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-center">
            <div className="text-lg font-extrabold text-slate-900">{currentBundleSummary.counts.posts}</div>
            <div className="text-[11px] font-medium text-slate-600">Bài viết</div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-center">
            <div className="text-lg font-extrabold text-slate-900">{currentBundleSummary.counts.groups}</div>
            <div className="text-[11px] font-medium text-slate-600">Hội nhóm FB</div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-center">
            <div className="text-lg font-extrabold text-slate-900">
              {currentBundleSummary.counts.plan30Slots}
            </div>
            <div className="text-[11px] font-medium text-slate-600">Mốc 30 ngày</div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-center">
            <div className="text-lg font-extrabold text-slate-900">
              {currentBundleSummary.counts.partners}
            </div>
            <div className="text-[11px] font-medium text-slate-600">Đối tác</div>
          </div>
          <div className="col-span-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-center sm:col-span-1">
            <div className="text-lg font-extrabold text-slate-900">
              {currentBundleSummary.counts.libraryPostedIds}
            </div>
            <div className="text-[11px] font-medium text-slate-600">Bài mẫu đã đăng</div>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleDownloadBundle}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-amber-700"
          >
            <Download className="h-3.5 w-3.5" />
            Tải tệp chuyển App (.json)
          </button>

          <button
            type="button"
            onClick={() =>
              handleCopyText(
                'bundle_json',
                JSON.stringify(buildMarketingTransferBundle(posts, groups), null, 2),
                'Đã chép toàn bộ JSON gói dữ liệu Phòng Truyền Thông.'
              )
            }
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            {copiedKey === 'bundle_json' ? (
              <Check className="h-3.5 w-3.5 text-emerald-600" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            Chép JSON
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-300 bg-indigo-50 px-3.5 py-2 text-xs font-bold text-indigo-800 transition hover:bg-indigo-100"
          >
            <Upload className="h-3.5 w-3.5" />
            Chọn tệp .json để Nhập
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>

        {importPreview && importPreview.valid && (
          <div className="mt-3 rounded-xl border border-indigo-200 bg-indigo-50/70 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold text-indigo-950">
                Sẵn sàng nhập dữ liệu đồng bộ
                {importPreview.exportedAtIso
                  ? ` (xuất lúc ${new Date(importPreview.exportedAtIso).toLocaleString('vi-VN')})`
                  : ''}
              </p>
              {importPreview.sourceOrigin && (
                <span className="font-mono text-[11px] text-indigo-700">
                  Nguồn: {importPreview.sourceOrigin}
                </span>
              )}
            </div>
            <p className="mt-1.5 text-xs text-slate-700">
              Tìm thấy <strong>{importPreview.posts.length} bài viết</strong>,{' '}
              <strong>{importPreview.groups.length} hội nhóm</strong>
              {importPreview.plan30 ? ', có Lộ trình 30 ngày' : ''}
              {importPreview.partnerOutreach ? ', có Danh sách đối tác' : ''}
              {importPreview.libraryPostedIds.length > 0
                ? `, và ${importPreview.libraryPostedIds.length} bài mẫu đã đánh dấu`
                : ''}
              .
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                disabled={importingBundle}
                onClick={handleConfirmImport}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-indigo-700 disabled:opacity-60"
              >
                {importingBundle ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="h-3.5 w-3.5" />
                )}
                Xác nhận Nhập & Đồng bộ
              </button>
              <button
                type="button"
                disabled={importingBundle}
                onClick={() => setImportPreview(null)}
                className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                Hủy
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
