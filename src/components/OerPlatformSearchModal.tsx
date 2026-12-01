import React, { useEffect, useMemo, useState } from 'react';
import {
  X,
  Search,
  Globe,
  ExternalLink,
  Copy,
  Check,
  Download,
  FileJson,
  Plus,
  Trash2,
  ChevronDown,
  ChevronUp,
  Loader2,
  Compass,
  Lock,
  Sparkles,
  BookOpen,
  AlertCircle
} from 'lucide-react';
import {
  EducationalUploadPlatform,
  VERIFIED_UPLOAD_PLATFORMS,
  loadCustomOerPortals,
  saveCustomOerPortals,
  sanitizeSafeHttpUrl
} from '../data/openEducationalPlatforms';
import {
  CustomLayoutBlueprint,
  GradeLevel,
  SchoolSettings
} from '../types/gdtc';
import { buildWordExportPackage } from '../utils/exportUtils';
import { ResolvedWeekBundle } from '../utils/weekPlanResolver';
import { useAuth } from '../contexts/AuthContext';
import { useAppConfig } from '../contexts/AppConfigContext';
import { getWeeklyDownloadAccess } from '../utils/subscriptionPlans';
import type { SemesterExportScope } from './SemesterBundleExportModal';

interface LiveSearchPlatformResult {
  id: string;
  name: string;
  url: string;
  uploadUrl: string;
  region: 'vn' | 'global';
  accessType: 'free_login' | 'edu_account' | 'open_cc';
  accessLabel: string;
  acceptedFormats: string[];
  description: string;
  uploadSteps: string[];
}

interface GroundingSource {
  title: string;
  uri: string;
}

type FilterMode =
  | 'all'
  | 'free_login'
  | 'edu_account'
  | 'vn'
  | 'global'
  | 'docx'
  | 'custom';

interface OerPlatformSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentWeek: number;
  currentGrade: GradeLevel;
  schoolSettings: SchoolSettings;
  resolveWeekPlansForGrade: (week: number, grade: GradeLevel) => ResolvedWeekBundle;
  resolveFullWeekPlans: (week: number, grades?: GradeLevel[]) => ResolvedWeekBundle;
  lessonPlanColWidths?: number[];
  scheduleColWidths?: number[];
  imageMaxHeightPt?: number;
  layoutBlueprint?: CustomLayoutBlueprint | null;
  onOpenPaymentModal: (grade: GradeLevel, scope: SemesterExportScope, week: number) => void;
  onOpenAccountModal: (reason?: string) => void;
  showToast: (msg: string) => void;
}

const PRESET_QUERIES = [
  'Kho học liệu GDTC tiểu học',
  'Tải lên giáo án Word miễn phí',
  'Cổng học liệu Sở Phòng GD&ĐT',
  'OER Physical Education Elementary'
];

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

export const OerPlatformSearchModal: React.FC<OerPlatformSearchModalProps> = ({
  isOpen,
  onClose,
  currentWeek,
  currentGrade,
  schoolSettings,
  resolveWeekPlansForGrade,
  resolveFullWeekPlans,
  lessonPlanColWidths,
  scheduleColWidths,
  imageMaxHeightPt = 92,
  layoutBlueprint,
  onOpenPaymentModal,
  onOpenAccountModal,
  showToast
}) => {
  const { user, consumeWeeklyDownload } = useAuth();
  const { appConfig } = useAppConfig();

  const [query, setQuery] = useState('');
  const [filterMode, setFilterMode] = useState<FilterMode>('all');
  const [customPortals, setCustomPortals] = useState<EducationalUploadPlatform[]>(() =>
    loadCustomOerPortals()
  );
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Live Web Search state
  const [isSearchingWeb, setIsSearchingWeb] = useState(false);
  const [liveSummary, setLiveSummary] = useState<string | null>(null);
  const [liveResults, setLiveResults] = useState<LiveSearchPlatformResult[]>([]);
  const [groundingSources, setGroundingSources] = useState<GroundingSource[]>([]);
  const [webSearchError, setWebSearchError] = useState<string | null>(null);

  // Prep file state
  const [prepWeek, setPrepWeek] = useState<number>(currentWeek);
  const [prepScope, setPrepScope] = useState<'grade' | 'all5'>('grade');
  const [prepGrade, setPrepGrade] = useState<GradeLevel>(currentGrade);
  const [isPreparingDocx, setIsPreparingDocx] = useState(false);

  // Add custom portal form
  const [isAddFormOpen, setIsAddFormOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [newAccessNote, setNewAccessNote] = useState('Chỉ cần đăng nhập tài khoản trường / sở');
  const [addFormError, setAddFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setPrepWeek(currentWeek);
    setPrepGrade(currentGrade);
  }, [isOpen, currentWeek, currentGrade]);

  const allLocalPlatforms = useMemo(
    () => [...customPortals, ...VERIFIED_UPLOAD_PLATFORMS],
    [customPortals]
  );

  const filteredLocalPlatforms = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allLocalPlatforms.filter((p) => {
      if (filterMode === 'free_login' && p.accessType === 'edu_account') return false;
      if (filterMode === 'edu_account' && p.accessType !== 'edu_account') return false;
      if (filterMode === 'vn' && p.region !== 'vn') return false;
      if (filterMode === 'global' && p.region !== 'global') return false;
      if (filterMode === 'docx' && !p.supportsWordDocx) return false;
      if (filterMode === 'custom' && !p.isCustom) return false;

      if (!q) return true;
      const hay = [
        p.name,
        p.domain,
        p.accessLabel,
        p.description,
        ...p.acceptedFormats,
        ...p.tags
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [allLocalPlatforms, filterMode, query]);

  const currentPrepBundle = useMemo(() => {
    if (!isOpen) return null;
    return prepScope === 'all5'
      ? resolveFullWeekPlans(prepWeek, [1, 2, 3, 4, 5])
      : resolveWeekPlansForGrade(prepWeek, prepGrade);
  }, [isOpen, prepScope, prepWeek, prepGrade, resolveFullWeekPlans, resolveWeekPlansForGrade]);

  if (!isOpen) return null;

  const handleRunLiveWebSearch = async (overrideQuery?: string) => {
    const targetQuery = (overrideQuery ?? query).trim() || 'hệ thống học liệu cho phép tải lên giáo án miễn phí hoặc chỉ cần đăng nhập';
    if (overrideQuery !== undefined) {
      setQuery(overrideQuery);
    }

    setIsSearchingWeb(true);
    setWebSearchError(null);
    try {
      const serverFilter =
        filterMode === 'vn'
          ? 'vietnam'
          : filterMode === 'global'
          ? 'international'
          : filterMode === 'free_login'
          ? 'free_open'
          : filterMode === 'edu_account'
          ? 'login_only'
          : 'all';

      const resp = await fetch('/api/resources/search-upload-platforms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: targetQuery,
          filterMode: serverFilter
        })
      });

      if (!resp.ok) {
        throw new Error(`Máy chủ trả về mã ${resp.status}`);
      }
      const data = await resp.json();
      setLiveSummary(data.summary || null);
      setLiveResults(Array.isArray(data.platforms) ? data.platforms : []);
      setGroundingSources(Array.isArray(data.groundingSources) ? data.groundingSources : []);
    } catch (err: any) {
      setWebSearchError(
        err?.message || 'Không thể tìm kiếm trực tuyến lúc này. Vui lòng thử lại hoặc sử dụng danh sách đã kiểm chứng bên dưới.'
      );
    } finally {
      setIsSearchingWeb(false);
    }
  };

  const handleCopyLessonMetadata = async (platformId: string) => {
    const firstPlan = currentPrepBundle?.plans?.[0];
    const scopeText = prepScope === 'all5' ? 'Cả 5 Khối (Lớp 1–5)' : `Lớp ${prepGrade}`;
    const summaryText = [
      `Kế hoạch bài dạy môn Giáo dục Thể chất - ${scopeText} - Tuần ${prepWeek}`,
      firstPlan?.topic ? `Chủ đề: ${firstPlan.topic}` : '',
      firstPlan?.title ? `Bài học: ${firstPlan.title}` : '',
      `Chương trình GDPT 2018 · Sách Giáo khoa Kết nối tri thức với cuộc sống · Tích hợp Chiến lược 6C`,
      schoolSettings.teacherName ? `Giáo viên soạn: ${schoolSettings.teacherName}` : '',
      schoolSettings.schoolName ? `Đơn vị: ${schoolSettings.schoolName}` : ''
    ]
      .filter(Boolean)
      .join('\n');

    try {
      await navigator.clipboard.writeText(summaryText);
      setCopiedId(platformId);
      setTimeout(() => setCopiedId((prev) => (prev === platformId ? null : prev)), 2200);
      showToast('Đã sao chép tên bài & mô tả giáo án để dán nhanh khi tải lên hệ thống học liệu!');
    } catch {
      showToast('Không thể truy cập bảng nhớ tạm trên trình duyệt này.');
    }
  };

  const handlePrepareDocxForUpload = async () => {
    if (!user) {
      onOpenAccountModal('Đăng nhập để tải file Word (.DOCX) chuẩn bị đưa lên hệ thống học liệu');
      return;
    }
    const access = getWeeklyDownloadAccess(user, prepWeek, appConfig);
    if (access === 'locked' || access === 'free_quota_exhausted') {
      showToast(
        access === 'free_quota_exhausted'
          ? '🔒 Tài khoản miễn phí đã hết lượt tải theo chính sách trải nghiệm miễn phí. Vui lòng liên hệ Quản trị viên hoặc nâng cấp gói.'
          : '🔒 Tải file Word trực tiếp từ Thư viện đang khóa cho tài khoản miễn phí. Vui lòng chờ Quản trị viên mở khóa hoặc nâng cấp gói.'
      );
      onOpenPaymentModal(prepGrade, 'week_1', prepWeek);
      return;
    }
    if (access === 'needs_relogin') {
      showToast('Vui lòng đăng xuất & đăng nhập lại để nhận lượt tải miễn phí cho tuần tự tạo.');
      return;
    }
    if (access === 'needs_create_week') {
      showToast(`Hãy mở & tạo Tuần ${prepWeek} trong ứng dụng trước để nhận lượt tải 0 đ.`);
      return;
    }

    setIsPreparingDocx(true);
    try {
      const resolved =
        prepScope === 'all5'
          ? resolveFullWeekPlans(prepWeek, [1, 2, 3, 4, 5])
          : resolveWeekPlansForGrade(prepWeek, prepGrade);
      const firstTitle = resolved.plans[0]?.title || `Giáo án Tuần ${prepWeek}`;
      const consumeRes = await consumeWeeklyDownload({
        week: prepWeek,
        gradeLabel: prepScope === 'all5' ? 'Cả 5 Khối (K1–K5)' : `Khối ${prepGrade}`,
        title: firstTitle,
        source: 'oer_upload_prep'
      });

      if (!consumeRes.success) {
        showToast(consumeRes.error || 'Không thể tải file Word lúc này.');
        return;
      }

      const yearSlug = (schoolSettings.schoolYear || '2025-2026')
        .replace(/[^0-9]+/g, '-')
        .replace(/^-|-$/g, '');
      const filename =
        prepScope === 'all5'
          ? `GDTC_5_Khoi_Tuan_${pad2(prepWeek)}_${yearSlug}.docx`
          : `GDTC_Khoi_${prepGrade}_Tuan_${pad2(prepWeek)}_${yearSlug}.docx`;

      const pkg = await buildWordExportPackage({
        plans: resolved.plans,
        scheduleRows:
          prepScope === 'all5'
            ? resolved.scheduleRows
            : resolved.scheduleRows.filter((r) => r.grade === prepGrade),
        settings: schoolSettings,
        week: prepWeek,
        includeSchedule: prepScope === 'all5',
        weeklyThemes: resolved.themes || undefined,
        filename,
        format: 'docx',
        approvalDate: resolved.approvalDate,
        dateRange: resolved.dateRange,
        imageMaxHeightPt,
        lessonPlanColWidths,
        scheduleColWidths,
        layoutBlueprint: layoutBlueprint ?? null
      });

      triggerBlobDownload(pkg.docxBlob, filename);
      showToast(`Đã tải xuống file ${filename} — thầy/cô có thể chọn file này để tải lên ngay!`);
    } catch (err: any) {
      showToast(err?.message || 'Có lỗi khi tạo file Word giáo án.');
    } finally {
      setIsPreparingDocx(false);
    }
  };

  const handlePrepareJsonForUpload = () => {
    try {
      const resolved = resolveFullWeekPlans(prepWeek, [1, 2, 3, 4, 5]);
      const payload = {
        format: 'pe_smartplan_week_bundle_v1',
        week: prepWeek,
        exportedAt: new Date().toISOString(),
        dateRange: resolved.dateRange,
        approvalDate: resolved.approvalDate,
        plans: resolved.plans,
        scheduleRows: resolved.scheduleRows
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      triggerBlobDownload(blob, `GiaoAn_GDTC_Tuan_${pad2(prepWeek)}_5Khoi.json`);
      showToast(`Đã tải gói dữ liệu Tuần ${prepWeek} (.JSON) sẵn sàng chia sẻ lên kho lưu trữ mở!`);
    } catch (err: any) {
      showToast(err?.message || 'Không thể đóng gói file JSON.');
    }
  };

  const handleAddCustomPortal = (e: React.FormEvent) => {
    e.preventDefault();
    setAddFormError(null);
    const trimmedName = newName.trim();
    const validUrl = sanitizeSafeHttpUrl(newUrl);
    if (!trimmedName) {
      setAddFormError('Vui lòng nhập tên cổng học liệu (ví dụ: Kho học liệu Trường Tiểu học...).');
      return;
    }
    if (!validUrl) {
      setAddFormError('Đường dẫn chưa hợp lệ (cần bắt đầu bằng https:// hoặc http://).');
      return;
    }
    const hostname = new URL(validUrl).hostname.replace(/^www\./, '');
    const nextItem: EducationalUploadPlatform = {
      id: `custom_${Date.now()}`,
      name: trimmedName,
      domain: hostname,
      region: 'vn',
      accessType: 'edu_account',
      accessLabel: newAccessNote.trim() || 'Cổng trường / Phòng GD',
      freeToUpload: true,
      loginRequired: true,
      supportsWordDocx: true,
      acceptedFormats: ['.docx', '.pdf'],
      homeUrl: validUrl,
      uploadUrl: validUrl,
      description: 'Hệ thống học liệu riêng do giáo viên tự lưu để nộp hoặc chia sẻ giáo án.',
      uploadSteps: [
        `Mở trang ${hostname} và đăng nhập tài khoản trường / cá nhân.`,
        'Chọn mục Kho học liệu / Nộp giáo án và tải tệp .DOCX đã chuẩn bị lên.'
      ],
      tags: ['Cổng của tôi', 'Tự lưu'],
      isCustom: true
    };
    const nextList = [nextItem, ...customPortals];
    setCustomPortals(nextList);
    saveCustomOerPortals(nextList);
    setNewName('');
    setNewUrl('');
    setIsAddFormOpen(false);
    setFilterMode('all');
    showToast(`Đã lưu cổng "${trimmedName}" vào danh sách tìm kiếm!`);
  };

  const handleDeleteCustomPortal = (id: string) => {
    const nextList = customPortals.filter((p) => p.id !== id);
    setCustomPortals(nextList);
    saveCustomOerPortals(nextList);
    showToast('Đã xóa cổng học liệu tự lưu.');
  };

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const wordAccess = user ? getWeeklyDownloadAccess(user, prepWeek, appConfig) : 'needs_login';
  const canDownloadDocxDirectly =
    wordAccess === 'admin' ||
    wordAccess === 'plan_unlimited' ||
    wordAccess === 'free_experience' ||
    wordAccess === 'paid_credit' ||
    wordAccess === 'free_created_bonus';

  return (
    <div
      className="fixed inset-0 z-[85] bg-slate-950/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-6xl bg-white rounded-t-3xl sm:rounded-2xl border border-slate-200 shadow-2xl overflow-hidden max-h-[94dvh] flex flex-col pb-safe"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Bar */}
        <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-blue-500/20 border border-blue-400/35 flex items-center justify-center shrink-0">
              <Compass className="w-5 h-5 text-sky-300" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-bold tracking-tight truncate">
                Tìm Hệ Thống Học Liệu Cho Phép Tải Giáo Án Miễn Phí
              </h3>
              <p className="text-xs text-slate-300 truncate mt-0.5">
                Lọc các cổng học liệu mở (không thu phí đăng tải hoặc chỉ cần tài khoản đăng nhập) &amp; chuẩn bị sẵn file giáo án để đưa lên.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg bg-white/10 hover:bg-rose-500 text-white transition shrink-0"
            aria-label="Đóng cửa sổ tìm học liệu"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Prepare Lesson File Strip */}
        <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3 shrink-0">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-700">
            <span className="font-bold text-slate-900 inline-flex items-center gap-1.5">
              <BookOpen className="w-4 h-4 text-blue-600" />
              Chuẩn bị file tải lên:
            </span>
            <select
              value={prepWeek}
              onChange={(e) => setPrepWeek(Number(e.target.value))}
              aria-label="Chọn tuần chuẩn bị tải lên"
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-900 tabular-nums"
            >
              {Array.from({ length: 35 }, (_, i) => i + 1).map((w) => (
                <option key={w} value={w}>
                  Tuần {pad2(w)}
                </option>
              ))}
            </select>
            <select
              value={prepScope === 'all5' ? 'all5' : String(prepGrade)}
              onChange={(e) => {
                if (e.target.value === 'all5') {
                  setPrepScope('all5');
                } else {
                  setPrepScope('grade');
                  setPrepGrade(Number(e.target.value) as GradeLevel);
                }
              }}
              aria-label="Chọn khối chuẩn bị tải lên"
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-900"
            >
              <option value="1">Khối 1</option>
              <option value="2">Khối 2</option>
              <option value="3">Khối 3</option>
              <option value="4">Khối 4</option>
              <option value="5">Khối 5</option>
              <option value="all5">Gộp cả 5 Khối (K1–K5)</option>
            </select>
            <span className="text-slate-500 hidden sm:inline truncate max-w-[260px]">
              {currentPrepBundle?.plans?.[0]?.title || `Tuần ${prepWeek}`}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleCopyLessonMetadata('header_prep')}
              className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 text-xs font-semibold inline-flex items-center gap-1.5 transition whitespace-nowrap shrink-0"
            >
              {copiedId === 'header_prep' ? (
                <Check className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-slate-600" />
              )}
              <span>{copiedId === 'header_prep' ? 'Đã chép mô tả' : 'Chép mô tả bài'}</span>
            </button>

            <button
              type="button"
              onClick={handlePrepareJsonForUpload}
              className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 text-xs font-semibold inline-flex items-center gap-1.5 transition whitespace-nowrap shrink-0"
              title="Tải miễn phí gói dữ liệu .JSON để lưu trữ lên Archive.org hoặc chia sẻ cho đồng nghiệp"
            >
              <FileJson className="w-3.5 h-3.5 text-emerald-600" />
              <span>Tải .JSON (Miễn phí)</span>
            </button>

            {canDownloadDocxDirectly ? (
              <button
                type="button"
                disabled={isPreparingDocx}
                onClick={handlePrepareDocxForUpload}
                className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-1.5 transition whitespace-nowrap shrink-0"
              >
                {isPreparingDocx ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Download className="w-3.5 h-3.5" />
                )}
                <span>Tải sẵn .DOCX để up</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() =>
                  !user
                    ? onOpenAccountModal('Đăng nhập để tải file Word chuẩn bị đưa lên hệ thống học liệu')
                    : onOpenPaymentModal(prepGrade, 'week_1', prepWeek)
                }
                className="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold inline-flex items-center gap-1.5 transition whitespace-nowrap shrink-0"
              >
                <Lock className="w-3.5 h-3.5 text-amber-300" />
                <span>{!user ? 'Đăng nhập để tải .DOCX' : 'Mở khóa tải .DOCX'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Search & Filters */}
        <div className="px-5 py-3.5 border-b border-slate-200 bg-white space-y-3 shrink-0">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleRunLiveWebSearch();
            }}
            className="flex flex-col sm:flex-row gap-2"
          >
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Nhập tên trang, định dạng (.docx), hoặc từ khóa để tìm hệ thống học liệu mở..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:border-blue-600"
              />
            </div>

            <button
              type="submit"
              disabled={isSearchingWeb}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition"
            >
              {isSearchingWeb ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Globe className="w-4 h-4" />
              )}
              <span>{isSearchingWeb ? 'Đang tìm trên Web...' : 'Tìm trực tuyến trên Web'}</span>
            </button>

            <button
              type="button"
              onClick={() => setIsAddFormOpen((v) => !v)}
              className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition"
            >
              <Plus className="w-4 h-4 text-blue-600" />
              <span>Thêm cổng trường/sở</span>
            </button>
          </form>

          {/* Quick Presets & Interactive Filter Segmented Bar */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
            <div className="flex items-center gap-1.5 flex-wrap">
              {[
                { id: 'all', label: `Tất cả (${allLocalPlatforms.length})` },
                { id: 'free_login', label: 'ĐK miễn phí' },
                { id: 'edu_account', label: 'TK ngành GD / Trường' },
                { id: 'vn', label: 'Việt Nam' },
                { id: 'global', label: 'Quốc tế (OER)' },
                { id: 'docx', label: 'Nhận file .DOCX' },
                ...(customPortals.length > 0
                  ? [{ id: 'custom', label: `Cổng của tôi (${customPortals.length})` }]
                  : [])
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilterMode(tab.id as FilterMode)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition whitespace-nowrap shrink-0 tabular-nums ${
                    filterMode === tab.id
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5 flex-wrap text-xs">
              <span className="text-slate-500 font-medium">Gợi ý tìm nhanh:</span>
              {PRESET_QUERIES.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => handleRunLiveWebSearch(preset)}
                  className="text-blue-700 hover:text-blue-900 hover:underline font-medium px-1.5 py-0.5 whitespace-nowrap"
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          {/* Inline Form: Add Custom School / Department Portal */}
          {isAddFormOpen && (
            <form
              onSubmit={handleAddCustomPortal}
              className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-1 md:grid-cols-12 gap-2.5 items-end"
            >
              <div className="md:col-span-4">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tên hệ thống học liệu / Cổng trường
                </label>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="VD: Kho học liệu Phòng GD huyện..."
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs text-slate-900"
                />
              </div>
              <div className="md:col-span-4">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Đường dẫn trang tải lên (https://...)
                </label>
                <input
                  type="text"
                  value={newUrl}
                  onChange={(e) => setNewUrl(e.target.value)}
                  placeholder="https://hoclieu.truongcuaban.edu.vn"
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs text-slate-900"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Yêu cầu đăng nhập
                </label>
                <input
                  type="text"
                  value={newAccessNote}
                  onChange={(e) => setNewAccessNote(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs text-slate-900"
                />
              </div>
              <div className="md:col-span-2 flex items-center gap-1.5">
                <button
                  type="submit"
                  className="flex-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                >
                  Lưu cổng
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsAddFormOpen(false);
                    setAddFormError(null);
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-200 text-slate-700 text-xs font-semibold"
                >
                  Hủy
                </button>
              </div>
              {addFormError && (
                <p className="md:col-span-12 text-xs text-rose-700 font-medium">{addFormError}</p>
              )}
            </form>
          )}
        </div>

        {/* Main Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5 bg-slate-50/60">
          {/* Live Web Search Results (when triggered) */}
          {(isSearchingWeb || liveSummary || webSearchError) && (
            <section className="bg-white rounded-xl border border-blue-200 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-blue-600 shrink-0" />
                  <h4 className="text-sm font-bold text-slate-900">
                    Kết quả tìm kiếm trực tuyến trên Web
                  </h4>
                </div>
                {liveSummary && !isSearchingWeb && (
                  <button
                    type="button"
                    onClick={() => {
                      setLiveSummary(null);
                      setLiveResults([]);
                      setGroundingSources([]);
                      setWebSearchError(null);
                    }}
                    className="text-xs text-slate-500 hover:text-slate-800 font-medium"
                  >
                    Ẩn kết quả web
                  </button>
                )}
              </div>

              {isSearchingWeb ? (
                <div className="py-6 flex items-center justify-center gap-2 text-xs text-slate-600">
                  <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                  <span>Đang rà soát các hệ thống học liệu cho phép đăng giáo án miễn phí...</span>
                </div>
              ) : webSearchError ? (
                <div className="flex items-start gap-2 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-3">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{webSearchError}</span>
                </div>
              ) : (
                <>
                  {liveSummary && (
                    <p className="text-xs text-slate-700 leading-relaxed">{liveSummary}</p>
                  )}

                  {liveResults.length > 0 && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {liveResults.map((item) => {
                        const safeUploadUrl = sanitizeSafeHttpUrl(item.uploadUrl || item.url);
                        if (!safeUploadUrl) return null;
                        return (
                          <div
                            key={item.id}
                            className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 flex flex-col justify-between gap-2.5"
                          >
                            <div className="space-y-1">
                              <div className="flex items-center justify-between gap-2">
                                <h5 className="text-sm font-bold text-slate-900">{item.name}</h5>
                              </div>
                              <div className="flex items-center gap-1.5 flex-wrap text-xs text-slate-500">
                                <span>{item.region === 'vn' ? 'Việt Nam' : 'Quốc tế'}</span>
                                <span aria-hidden="true">·</span>
                                <span className="text-emerald-700 font-semibold">{item.accessLabel}</span>
                                <span aria-hidden="true">·</span>
                                <span>{item.acceptedFormats.join(', ')}</span>
                              </div>
                              {item.description && (
                                <p className="text-xs text-slate-700 leading-relaxed pt-1">
                                  {item.description}
                                </p>
                              )}
                              {item.uploadSteps.length > 0 && (
                                <ol className="list-decimal list-inside text-xs text-slate-600 space-y-0.5 pt-1">
                                  {item.uploadSteps.map((st, idx) => (
                                    <li key={idx}>{st}</li>
                                  ))}
                                </ol>
                              )}
                            </div>
                            <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200">
                              <button
                                type="button"
                                onClick={() => handleCopyLessonMetadata(item.id)}
                                className="text-xs font-semibold text-slate-700 hover:text-slate-900 inline-flex items-center gap-1"
                              >
                                {copiedId === item.id ? (
                                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5" />
                                )}
                                <span>{copiedId === item.id ? 'Đã chép' : 'Chép mô tả bài'}</span>
                              </button>
                              <a
                                href={safeUploadUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5 transition"
                              >
                                <span>Mở hệ thống</span>
                                <ExternalLink className="w-3.5 h-3.5" />
                              </a>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {groundingSources.length > 0 && (
                    <div className="pt-2 border-t border-slate-200 space-y-1.5">
                      <p className="text-xs font-semibold text-slate-600">
                        Liên kết xác thực từ kết quả tìm kiếm:
                      </p>
                      <div className="flex flex-wrap gap-x-4 gap-y-1">
                        {groundingSources.slice(0, 8).map((src, idx) => {
                          const safeUri = sanitizeSafeHttpUrl(src.uri);
                          if (!safeUri) return null;
                          return (
                            <a
                              key={idx}
                              href={safeUri}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-xs text-blue-700 hover:underline inline-flex items-center gap-1 max-w-[260px] truncate"
                            >
                              <span className="truncate">{src.title}</span>
                              <ExternalLink className="w-3 h-3 shrink-0" />
                            </a>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </>
              )}
            </section>
          )}

          {/* Verified Local Directory */}
          <section className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-sm font-bold text-slate-900">
                Danh bạ hệ thống học liệu đã kiểm chứng ({filteredLocalPlatforms.length})
              </h4>
              <span className="text-xs text-slate-500">
                Chỉ gồm các cổng cho phép đăng tải miễn phí hoặc chỉ cần đăng nhập tài khoản
              </span>
            </div>

            {filteredLocalPlatforms.length === 0 ? (
              <div className="bg-white rounded-xl border border-slate-200 p-8 text-center space-y-3">
                <p className="text-sm text-slate-600">
                  Không tìm thấy hệ thống nào khớp với bộ lọc hiện tại trong danh bạ sẵn có.
                </p>
                <div className="flex items-center justify-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => handleRunLiveWebSearch()}
                    className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    <Globe className="w-3.5 h-3.5" />
                    <span>Tìm trực tuyến với từ khóa "{query || 'học liệu mở'}"</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setQuery('');
                      setFilterMode('all');
                    }}
                    className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-semibold"
                  >
                    Đặt lại bộ lọc
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {filteredLocalPlatforms.map((platform) => {
                  const safeUploadUrl = sanitizeSafeHttpUrl(platform.uploadUrl);
                  const safeHomeUrl = sanitizeSafeHttpUrl(platform.homeUrl);
                  const isExpanded = Boolean(expandedIds[platform.id]);

                  return (
                    <article
                      key={platform.id}
                      className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h5 className="text-sm sm:text-base font-bold text-slate-900 leading-snug">
                              {platform.name}
                            </h5>
                            <div className="flex items-center gap-1.5 flex-wrap text-xs text-slate-500 mt-1">
                              <span>{platform.region === 'vn' ? 'Việt Nam' : 'Quốc tế'}</span>
                              <span aria-hidden="true">·</span>
                              <span className="text-emerald-700 font-semibold">
                                {platform.accessLabel}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="tabular-nums">{platform.domain}</span>
                            </div>
                          </div>

                          {platform.isCustom && (
                            <button
                              type="button"
                              onClick={() => handleDeleteCustomPortal(platform.id)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition shrink-0"
                              title="Xóa cổng tự lưu"
                              aria-label={`Xóa ${platform.name}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>

                        <p className="text-xs sm:text-[13px] text-slate-700 leading-relaxed">
                          {platform.description}
                        </p>

                        <div className="text-xs text-slate-600">
                          <span className="font-semibold text-slate-800">Định dạng nhận: </span>
                          <span>{platform.acceptedFormats.join(' · ')}</span>
                        </div>

                        {isExpanded && (
                          <div className="pt-2 border-t border-slate-100 space-y-1.5">
                            <p className="text-xs font-bold text-slate-800">
                              Các bước đưa giáo án lên {platform.domain}:
                            </p>
                            <ol className="list-decimal list-inside text-xs text-slate-700 space-y-1 leading-relaxed">
                              {platform.uploadSteps.map((step, idx) => (
                                <li key={idx}>{step}</li>
                              ))}
                            </ol>
                          </div>
                        )}
                      </div>

                      <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => toggleExpand(platform.id)}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold inline-flex items-center gap-1 transition"
                          >
                            {isExpanded ? (
                              <ChevronUp className="w-3.5 h-3.5" />
                            ) : (
                              <ChevronDown className="w-3.5 h-3.5" />
                            )}
                            <span>{isExpanded ? 'Thu gọn' : 'Cách tải lên'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleCopyLessonMetadata(platform.id)}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center gap-1 transition"
                            title="Sao chép tên bài, khối lớp và chủ đề để dán vào biểu mẫu đăng tải"
                          >
                            {copiedId === platform.id ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                            <span>{copiedId === platform.id ? 'Đã chép' : 'Chép mô tả'}</span>
                          </button>
                        </div>

                        <div className="flex items-center gap-2">
                          {safeHomeUrl && safeHomeUrl !== safeUploadUrl && (
                            <a
                              href={safeHomeUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-xs font-semibold text-slate-600 hover:text-slate-900 hover:underline px-1.5"
                            >
                              Trang chủ
                            </a>
                          )}
                          {safeUploadUrl && (
                            <a
                              href={safeUploadUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5 transition whitespace-nowrap"
                            >
                              <span>Mở trang tải lên</span>
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 bg-white border-t border-slate-200 flex items-center justify-between gap-2 text-xs text-slate-600 shrink-0">
          <span>
            Mẹo: Bấm <strong>Tải sẵn .DOCX để up</strong> (hoặc <strong>Tải .JSON</strong>) rồi mở trực tiếp cổng học liệu tương ứng để đăng nhập và nộp bài.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-xs transition shrink-0"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
};
