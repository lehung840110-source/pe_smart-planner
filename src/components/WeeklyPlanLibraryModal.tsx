import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  X,
  BookOpen,
  Download,
  Lock,
  Unlock,
  Sparkles,
  Search,
  CheckCircle2,
  History,
  Wand2,
  LogIn,
  Loader2,
  Calendar,
  CreditCard,
  Gift,
  Pin,
  Trash2,
  ChevronDown,
  ChevronUp,
  Edit3,
  Eye,
  FileJson,
  Upload,
  FolderArchive,
  Layers,
  Check,
  Pencil,
  Compass
} from 'lucide-react';
import {
  GradeLevel,
  SchoolSettings,
  CustomLayoutBlueprint,
  WeeklyMasterScheduleRow
} from '../types/gdtc';
import { MasterPlanItem, normalizeMasterPlan } from '../data/masterTemplateTuan8';
import { WeeklyIntegrationThemes } from '../utils/academicCalendar';
import { buildWordExportPackage } from '../utils/exportUtils';
import { useAuth, LessonActivityRecord } from '../contexts/AuthContext';
import { useAppConfig } from '../contexts/AppConfigContext';
import {
  DOWNLOAD_PRICING,
  SEMESTER_DURATION_WEEKS,
  formatVnd,
  getFreeLibraryPolicyStatus,
  getShortPaidPlanBadge,
  getWeeklyDownloadAccess,
  hasActiveFullPlan
} from '../utils/subscriptionPlans';
import { PlanVersionStore, formatRelativeTimeVi } from '../utils/planVersionHistory';
import {
  WeeklyLibraryMetaMap,
  buildWeeklyLibraryCatalog,
  WeeklyLibraryCatalogItem
} from '../utils/weeklyLibraryManager';
import type { SemesterExportScope } from './SemesterBundleExportModal';
import type { ResolvedWeekBundle } from '../utils/weekPlanResolver';

interface WeeklyPlanLibraryModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialGrade: GradeLevel;
  currentWeek: number;
  schoolSettings: SchoolSettings;
  planVersionStore: PlanVersionStore;
  allMasterPlans: Record<string, MasterPlanItem>;
  weeklyLibraryMeta: WeeklyLibraryMetaMap;
  resolveWeekPlansForGrade: (week: number, grade: GradeLevel) => ResolvedWeekBundle;
  resolveFullWeekPlans: (week: number, grades?: GradeLevel[]) => ResolvedWeekBundle;
  lessonPlanColWidths?: number[];
  scheduleColWidths?: number[];
  imageMaxHeightPt?: number;
  layoutBlueprint?: CustomLayoutBlueprint | null;
  onOpenWeekInApp: (
    week: number,
    grade: GradeLevel,
    targetTab?: 'tab-generator' | 'tab-export',
    lessonNum?: number
  ) => void;
  onDeleteSavedWeek: (week: number, grade?: GradeLevel) => void;
  onTogglePinWeek: (week: number) => void;
  onRenameWeekNote: (week: number, note: string) => void;
  onImportWeekJson?: (
    plans: MasterPlanItem[],
    scheduleRows?: WeeklyMasterScheduleRow[],
    week?: number
  ) => void;
  onOpenPaymentModal: (grade: GradeLevel, scope: SemesterExportScope, week: number) => void;
  onOpenAccountModal: (reason?: string) => void;
  onOpenOerSearch?: () => void;
  showToast: (msg: string) => void;
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 60000);
}

const STATUS_BADGE_META: Record<
  WeeklyLibraryCatalogItem['statusKind'],
  { label: string; cls: string }
> = {
  official: {
    label: 'Bản chính thức',
    cls: 'bg-emerald-50 text-emerald-700 border-emerald-200'
  },
  edited: {
    label: 'Đã chỉnh sửa',
    cls: 'bg-blue-50 text-blue-700 border-blue-200'
  },
  generated: {
    label: 'Đã tạo tự động',
    cls: 'bg-indigo-50 text-indigo-700 border-indigo-200'
  },
  imported: {
    label: 'Đã nhập JSON',
    cls: 'bg-purple-50 text-purple-700 border-purple-200'
  },
  baseline: {
    label: 'Mẫu chuẩn',
    cls: 'bg-slate-100 text-slate-600 border-slate-200'
  }
};

export const WeeklyPlanLibraryModal: React.FC<WeeklyPlanLibraryModalProps> = ({
  isOpen,
  onClose,
  initialGrade,
  currentWeek,
  schoolSettings,
  planVersionStore,
  allMasterPlans,
  weeklyLibraryMeta,
  resolveWeekPlansForGrade,
  resolveFullWeekPlans,
  lessonPlanColWidths,
  scheduleColWidths,
  imageMaxHeightPt = 92,
  layoutBlueprint,
  onOpenWeekInApp,
  onDeleteSavedWeek,
  onTogglePinWeek,
  onRenameWeekNote,
  onImportWeekJson,
  onOpenPaymentModal,
  onOpenAccountModal,
  onOpenOerSearch,
  showToast
}) => {
  const {
    user,
    token,
    recordCreatedWeek,
    consumeWeeklyDownload,
    getMyLessonHistory,
    refreshUser
  } = useAuth();
  const { appConfig, updateAppConfig } = useAppConfig();

  const [activeTab, setActiveTab] = useState<'library' | 'history'>('library');
  const [selectedGrade, setSelectedGrade] = useState<GradeLevel>(initialGrade);
  const [semesterFilter, setSemesterFilter] = useState<
    'all' | 'saved' | 'pinned' | 'hk1' | 'hk2'
  >('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [downloadingKey, setDownloadingKey] = useState<string | null>(null);
  const [creatingWeek, setCreatingWeek] = useState<number | null>(null);
  const [isTogglingLibraryGate, setIsTogglingLibraryGate] = useState(false);
  const [expandedWeek, setExpandedWeek] = useState<number | null>(null);
  const [editingNoteWeek, setEditingNoteWeek] = useState<number | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);
  const [statusBanner, setStatusBanner] = useState<{
    type: 'success' | 'info' | 'warning';
    text: string;
  } | null>(null);
  const [myHistory, setMyHistory] = useState<LessonActivityRecord[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const jsonInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setSelectedGrade(initialGrade);
    setStatusBanner(null);
    setConfirmDeleteKey(null);
    setEditingNoteWeek(null);
    if (user) {
      refreshUser();
      setLoadingHistory(true);
      getMyLessonHistory().then((res) => {
        if (res.success) setMyHistory(res.activities || []);
        setLoadingHistory(false);
      });
    } else {
      setMyHistory([]);
    }
  }, [isOpen, initialGrade, user?.id]);

  const catalog = useMemo(() => {
    return buildWeeklyLibraryCatalog({
      selectedGrade,
      planVersionStore,
      allMasterPlans,
      weeklyLibraryMeta,
      userCreatedWeeks: user?.createdWeeks || [],
      userDownloadedWeeks: user?.downloadedWeeks || []
    });
  }, [
    selectedGrade,
    planVersionStore,
    allMasterPlans,
    weeklyLibraryMeta,
    user?.createdWeeks,
    user?.downloadedWeeks
  ]);

  const savedWeeksCount = useMemo(
    () => catalog.filter((item) => item.isSavedInLibrary).length,
    [catalog]
  );
  const pinnedWeeksCount = useMemo(
    () => catalog.filter((item) => item.isPinned).length,
    [catalog]
  );
  const totalSavedLessonsCount = useMemo(
    () => catalog.reduce((sum, item) => sum + item.totalSavedLessons, 0),
    [catalog]
  );

  const filteredWeeks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = catalog.filter((item) => {
      if (semesterFilter === 'hk1' && item.semester !== 1) return false;
      if (semesterFilter === 'hk2' && item.semester !== 2) return false;
      if (semesterFilter === 'saved' && !item.isSavedInLibrary) return false;
      if (semesterFilter === 'pinned' && !item.isPinned) return false;
      if (!q) return true;
      return (
        `tuần ${item.week}`.includes(q) ||
        String(item.week) === q ||
        item.title.toLowerCase().includes(q) ||
        item.p1Title.toLowerCase().includes(q) ||
        item.p2Title.toLowerCase().includes(q) ||
        item.topic.toLowerCase().includes(q) ||
        (item.customNote || '').toLowerCase().includes(q)
      );
    });
    // Sort pinned weeks first when viewing saved/all if any are pinned
    if (semesterFilter === 'saved' || semesterFilter === 'pinned') {
      return [...list].sort((a, b) => {
        if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
        return (b.lastUpdatedAt || 0) - (a.lastUpdatedAt || 0);
      });
    }
    return list;
  }, [catalog, semesterFilter, searchQuery]);

  const historyUsedWeeks = useMemo(
    () =>
      Array.from(
        new Set(
          myHistory
            .map((h) => Number(h.week))
            .filter((w) => Number.isInteger(w) && w >= 1 && w <= 35)
        )
      ),
    [myHistory]
  );

  if (!isOpen) return null;

  const isAdmin = user?.planTier === 'admin_lifetime';
  const isFullPlan = hasActiveFullPlan(user);
  const freePolicy = getFreeLibraryPolicyStatus(user, appConfig, historyUsedWeeks);
  const isFreeExperienceOpen = Boolean(user && freePolicy.isLibraryFreeUnlocked);
  const paidCredits = user?.weeklyPaidCredits || 0;
  const pendingBonus = user?.pendingBonusAfterRelogin || 0;
  const freeBonusCredits = user?.freeCreatedWeekCredits || 0;

  const handleToggleAdminLibraryFreeGate = async () => {
    if (!isAdmin || isTogglingLibraryGate) return;
    setIsTogglingLibraryGate(true);
    try {
      const nextVal = !appConfig.allowFreeLibraryDownload;
      const res = await updateAppConfig({ allowFreeLibraryDownload: nextVal }, token);
      if (res.success) {
        const msg = nextVal
          ? `🔓 Đã MỞ tải trực tiếp trong Thư viện cho tài khoản miễn phí (áp dụng chính sách tối đa ${
              freePolicy.isUnlimitedEvent ? '35' : freePolicy.freeWeeksLimit
            } tuần).`
          : '🔒 Đã KHÓA tải trực tiếp trong Thư viện cho tài khoản miễn phí!';
        setStatusBanner({ type: nextVal ? 'success' : 'warning', text: msg });
        showToast(msg);
      } else {
        showToast(res.error || 'Không thể cập nhật quyền mở/khóa Thư viện.');
      }
    } finally {
      setIsTogglingLibraryGate(false);
    }
  };

  const handleOpenSavedWeek = (
    week: number,
    targetGrade: GradeLevel,
    targetTab: 'tab-generator' | 'tab-export',
    lessonNum?: number
  ) => {
    onOpenWeekInApp(week, targetGrade, targetTab, lessonNum);
    onClose();
  };

  const handleCreateWeekWithApp = async (week: number, title: string) => {
    if (user) {
      setCreatingWeek(week);
      try {
        const res = await recordCreatedWeek({
          week,
          gradeLabel: `Khối ${selectedGrade}`,
          title,
          source: 'weekly_library_create'
        });
        if (res.success) {
          const hist = await getMyLessonHistory();
          if (hist.success) setMyHistory(hist.activities || []);
          showToast(
            pendingBonus > 0
              ? `✅ Đã ghi nhận Tuần ${week} (Khối ${selectedGrade})! Đăng xuất & đăng nhập lại để tải Tuần ${week} miễn phí 0 đ.`
              : freeBonusCredits > 0
              ? `✅ Đã mở & lưu Tuần ${week} (Khối ${selectedGrade})! Bạn có thể tải Tuần ${week} miễn phí 0 đ ngay.`
              : `✅ Đã mở Tuần ${week} (Khối ${selectedGrade}) để soạn giáo án.`
          );
        }
      } finally {
        setCreatingWeek(null);
      }
    }
    onOpenWeekInApp(week, selectedGrade, 'tab-generator');
    onClose();
  };

  const handleDownloadWordFromLibrary = async (
    week: number,
    title: string,
    mode: 'grade' | 'all5',
    targetGrade: GradeLevel = selectedGrade
  ) => {
    if (!user) {
      onOpenAccountModal('Đăng nhập Email để tải file Word giáo án tuần từ Thư viện');
      return;
    }

    const access = getWeeklyDownloadAccess(user, week, appConfig, historyUsedWeeks);
    if (access === 'locked') {
      if (!appConfig.allowFreeLibraryDownload) {
        const lockMsg = `🔒 Tải giáo án trực tiếp từ Thư viện đang khóa cho tài khoản miễn phí. Vui lòng chờ Quản trị viên cho phép mở (khi mở sẽ áp dụng chính sách miễn phí tối đa ${freePolicy.freeWeeksLimit} tuần) hoặc nâng cấp gói để tải ngay.`;
        setStatusBanner({ type: 'warning', text: lockMsg });
        showToast(lockMsg);
      }
      onOpenPaymentModal(targetGrade, 'week_1', week);
      return;
    }
    if (access === 'free_quota_exhausted') {
      const quotaMsg = `🔒 Tài khoản miễn phí đã sử dụng hết ${freePolicy.usedFreeWeeks.length}/${freePolicy.freeWeeksLimit} tuần theo chính sách trải nghiệm miễn phí (đã dùng: ${freePolicy.usedFreeWeeks
        .map((w) => `Tuần ${w}`)
        .join(', ')}). Vui lòng liên hệ Quản trị viên hoặc nâng cấp gói để tải Tuần ${week}!`;
      setStatusBanner({ type: 'warning', text: quotaMsg });
      showToast(quotaMsg);
      onOpenPaymentModal(targetGrade, 'week_1', week);
      return;
    }
    if (access === 'needs_relogin') {
      setStatusBanner({
        type: 'warning',
        text: 'Bạn đã dùng xong lượt mua 20k và tính năng tải đang khóa. Hãy tạo 1 tuần bằng ứng dụng, sau đó Đăng xuất & Đăng nhập lại để tải tuần tự tạo miễn phí 0 đ!'
      });
      showToast('🔄 Đăng xuất & đăng nhập lại để mở khóa tải miễn phí 0 đ cho tuần bạn tự tạo!');
      return;
    }
    if (access === 'needs_create_week') {
      setStatusBanner({
        type: 'info',
        text: `Bạn đang có ${freeBonusCredits} lượt tải MIỄN PHÍ 0 đ cho tuần tự tạo! Hãy bấm "Tạo bằng app" ở Tuần ${week} trước (hoặc chọn tuần đã lưu trong thư viện) để tải 0 đ.`
      });
      showToast(`Hãy bấm "Tạo bằng app" ở Tuần ${week} trước để tải miễn phí 0 đ!`);
      return;
    }

    const busyId = `${mode}_${week}_${targetGrade}`;
    setDownloadingKey(busyId);
    setStatusBanner(null);

    try {
      const consumeRes = await consumeWeeklyDownload({
        week,
        gradeLabel: mode === 'all5' ? 'Cả 5 Khối (K1–K5)' : `Khối ${targetGrade}`,
        title,
        source: 'weekly_library'
      });

      if (!consumeRes.success) {
        setStatusBanner({
          type: 'warning',
          text: consumeRes.error || 'Tính năng tải giáo án tuần đang bị khóa.'
        });
        showToast(consumeRes.error || '🔒 Tính năng tải giáo án tuần đang bị khóa.');
        return;
      }

      const yearSlug = (schoolSettings.schoolYear || '2025-2026')
        .replace(/[^0-9]+/g, '-')
        .replace(/^-|-$/g, '');

      const resolved =
        mode === 'all5'
          ? resolveFullWeekPlans(week, [1, 2, 3, 4, 5])
          : resolveWeekPlansForGrade(week, targetGrade);

      const filename =
        mode === 'all5'
          ? `PE_SmartPlan_Giao_An_GDTC_5_Khoi_Tuan_${pad2(week)}_${yearSlug}.docx`
          : `PE_SmartPlan_Giao_An_GDTC_Khoi_${targetGrade}_Tuan_${pad2(week)}_${yearSlug}.docx`;

      const pkg = await buildWordExportPackage({
        plans: resolved.plans,
        scheduleRows:
          mode === 'all5'
            ? resolved.scheduleRows
            : resolved.scheduleRows.filter((r) => r.grade === targetGrade),
        settings: schoolSettings,
        week,
        includeSchedule: mode === 'all5',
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

      const hist = await getMyLessonHistory();
      if (hist.success) setMyHistory(hist.activities || []);

      const scopeLabel = mode === 'all5' ? '5 Khối (K1–K5)' : `Khối ${targetGrade}`;
      if (consumeRes.action === 'downloaded_paid_week') {
        const msg = `✅ Đã tải Tuần ${week} (${scopeLabel}) trực tiếp từ Thư viện! Tính năng tải tuần đã TỰ ĐỘNG KHÓA NGAY. Bây giờ bạn có thể tự tạo 1 tuần bằng app rồi đăng nhập lại để tải 0 đ.`;
        setStatusBanner({ type: 'success', text: msg });
        showToast(msg);
      } else if (consumeRes.action === 'downloaded_free_bonus') {
        const msg = `🎁 Đã tải MIỄN PHÍ 0 đ giáo án tự tạo Tuần ${week} (${scopeLabel}) từ Thư viện!`;
        setStatusBanner({ type: 'success', text: msg });
        showToast(msg);
      } else {
        const msg = `✅ Đã tải trực tiếp Giáo án GDTC ${scopeLabel} · Tuần ${week} từ Thư viện.`;
        setStatusBanner({ type: 'success', text: msg });
        showToast(msg);
      }
    } catch (err: any) {
      setStatusBanner({
        type: 'warning',
        text: err?.message || 'Có lỗi khi tạo file Word giáo án tuần.'
      });
    } finally {
      setDownloadingKey(null);
    }
  };

  const handleDownloadJsonFromLibrary = (week: number) => {
    try {
      const resolved = resolveFullWeekPlans(week, [1, 2, 3, 4, 5]);
      const payload = {
        format: 'pe_smartplan_week_bundle_v1',
        week,
        exportedAt: new Date().toISOString(),
        dateRange: resolved.dateRange,
        approvalDate: resolved.approvalDate,
        plans: resolved.plans,
        scheduleRows: resolved.scheduleRows
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: 'application/json'
      });
      triggerBlobDownload(blob, `ThuVien_GiaoAn_Tuan_${pad2(week)}_5Khoi.json`);
      showToast(`📦 Đã tải gói dữ liệu lưu trữ Tuần ${week} (.JSON) từ Thư viện!`);
    } catch (err: any) {
      showToast(`⚠️ Lỗi xuất JSON: ${err?.message || 'Không thể đóng gói tuần.'}`);
    }
  };

  const handleJsonFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const rawPlans: MasterPlanItem[] = Array.isArray(parsed?.plans)
        ? parsed.plans
        : parsed?.currentMasterPlan
        ? [parsed.currentMasterPlan]
        : Array.isArray(parsed)
        ? parsed
        : [];
      const normalizedPlans = rawPlans
        .filter((p) => p && Array.isArray(p.rows) && p.rows.length > 0)
        .map((p) => normalizeMasterPlan(p));

      if (normalizedPlans.length === 0) {
        setStatusBanner({
          type: 'warning',
          text: 'File JSON không chứa giáo án hợp lệ (cần mảng plans hoặc currentMasterPlan).'
        });
        return;
      }
      const targetWeek = Number(parsed?.week || normalizedPlans[0]?.week) || currentWeek;
      const scheduleRows: WeeklyMasterScheduleRow[] | undefined = Array.isArray(parsed?.scheduleRows)
        ? parsed.scheduleRows
        : Array.isArray(parsed?.mergedBundleSchedule)
        ? parsed.mergedBundleSchedule
        : undefined;

      if (onImportWeekJson) {
        onImportWeekJson(normalizedPlans, scheduleRows, targetWeek);
      }
      setStatusBanner({
        type: 'success',
        text: `✅ Đã nhập & tự động lưu ${normalizedPlans.length} tiết giáo án (Tuần ${targetWeek}) vào Thư viện!`
      });
      setSemesterFilter('saved');
    } catch {
      setStatusBanner({
        type: 'warning',
        text: 'Không thể đọc file JSON. Vui lòng chọn đúng file .json đã tải từ PE SmartPlan.'
      });
    }
  };

  const handleConfirmDeleteAction = (deleteKey: string, week: number, targetGrade?: GradeLevel) => {
    if (confirmDeleteKey !== deleteKey) {
      setConfirmDeleteKey(deleteKey);
      return;
    }
    setConfirmDeleteKey(null);
    onDeleteSavedWeek(week, targetGrade);
    setStatusBanner({
      type: 'info',
      text: targetGrade
        ? `🗑️ Đã xóa bản lưu Khối ${targetGrade} · Tuần ${week} (đã đưa về mẫu chuẩn ban đầu).`
        : `🗑️ Đã xóa toàn bộ bản lưu Tuần ${week} khỏi Thư viện (có thể tạo lại bất cứ lúc nào).`
    });
  };

  return (
    <div
      className="fixed inset-0 z-[82] bg-slate-950/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-6xl bg-white rounded-t-3xl sm:rounded-2xl border border-slate-200 shadow-2xl overflow-hidden max-h-[93dvh] flex flex-col pb-safe"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-sky-500/20 border border-sky-400/35 flex items-center justify-center shrink-0">
              <FolderArchive className="w-5 h-5 text-sky-300" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm sm:text-base font-bold tracking-tight truncate">
                  Thư Viện &amp; Quản Lý Giáo Án Tuần (Tuần 1 – 35)
                </h3>
                <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-[10.5px] font-bold tabular-nums">
                  Đã lưu tự động {savedWeeksCount}/35 tuần · {totalSavedLessonsCount} tiết
                </span>
              </div>
              <p className="text-[11px] text-slate-300 truncate mt-0.5">
                Mỗi tuần được tạo hoặc chỉnh sửa đều tự động lưu tại đây — mở lại ngay không cần tạo lại và tải trực tiếp không cần vào trình soạn thảo.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <input
              ref={jsonInputRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={handleJsonFileUpload}
            />
            {onOpenOerSearch && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenOerSearch();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-bold text-white transition whitespace-nowrap"
                title="Tìm các hệ thống học liệu cho phép tải giáo án lên miễn phí hoặc chỉ cần đăng nhập"
              >
                <Compass className="w-3.5 h-3.5 text-sky-200" />
                <span className="hidden sm:inline">Tìm nơi up giáo án miễn phí</span>
                <span className="sm:hidden">Up học liệu</span>
              </button>
            )}
            {onImportWeekJson && (
              <button
                type="button"
                onClick={() => jsonInputRef.current?.click()}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-bold text-white transition"
                title="Nhập lại file JSON giáo án tuần đã sao lưu trước đó"
              >
                <Upload className="w-3.5 h-3.5 text-sky-300" />
                <span>Nhập Tuần (.JSON)</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg bg-white/10 hover:bg-rose-500 text-white transition shrink-0"
              aria-label="Đóng thư viện"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Status & Credit Strip */}
        <div className="px-5 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2.5 text-xs shrink-0">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-slate-700 min-w-0">
            {isFullPlan ? (
              <span className="inline-flex items-center gap-1.5 font-bold text-emerald-800">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>
                  {user?.planTier === 'admin_lifetime'
                    ? 'Quản trị viên · Tải trực tiếp không giới hạn 35 tuần'
                    : `Đang dùng ${user?.paidPlanLabel || getShortPaidPlanBadge(user?.paidPlanId)} (còn ${user?.daysRemaining ?? 0} ngày) · Tải trực tiếp miễn phí 0 đ toàn thư viện`}
                </span>
              </span>
            ) : isFreeExperienceOpen ? (
              freePolicy.isUnlimitedEvent ? (
                <span className="inline-flex items-center gap-1.5 font-bold text-emerald-800">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>
                    Quản trị viên đang mở sự kiện tải miễn phí toàn bộ 35 tuần · Bấm tải trực tiếp file Word (.DOCX) về máy
                  </span>
                </span>
              ) : freePolicy.remainingFreeWeeks > 0 ? (
                <span className="inline-flex items-center gap-1.5 font-bold text-emerald-800 tabular-nums">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>
                    Quản trị viên đã mở tải Thư viện theo chính sách tài khoản miễn phí · Đã dùng{' '}
                    <strong>
                      {freePolicy.usedFreeWeeks.length}/{freePolicy.freeWeeksLimit} tuần
                    </strong>{' '}
                    (còn <strong>{freePolicy.remainingFreeWeeks} tuần</strong> miễn phí)
                  </span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 font-bold text-amber-900 tabular-nums">
                  <Lock className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>
                    Đã dùng hết{' '}
                    <strong>
                      {freePolicy.usedFreeWeeks.length}/{freePolicy.freeWeeksLimit} tuần
                    </strong>{' '}
                    theo chính sách tài khoản miễn phí · Các tuần khác đang khóa (liên hệ Quản trị viên hoặc nâng cấp gói để tải thêm)
                  </span>
                </span>
              )
            ) : paidCredits > 0 ? (
              <span className="inline-flex items-center gap-1.5 font-bold text-blue-900">
                <CreditCard className="w-4 h-4 text-blue-600 shrink-0" />
                <span className="tabular-nums">
                  Có {paidCredits} lượt tải tuần (20k) · Tải trực tiếp Word tại đây không cần vào chương trình soạn
                </span>
              </span>
            ) : freeBonusCredits > 0 ? (
              <span className="inline-flex items-center gap-1.5 font-bold text-emerald-900">
                <Gift className="w-4 h-4 text-emerald-600 shrink-0" />
                <span className="tabular-nums">
                  Có {freeBonusCredits} lượt tải MIỄN PHÍ 0 đ cho tuần tự tạo
                </span>
              </span>
            ) : pendingBonus > 0 ? (
              <span className="inline-flex items-center gap-1.5 font-bold text-amber-900">
                <LogIn className="w-4 h-4 text-amber-600 shrink-0" />
                <span>
                  Đã tạo tuần bằng app · Đăng xuất &amp; Đăng nhập lại để nhận lượt tải 0 đ
                </span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 font-semibold text-amber-900">
                <Lock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                <span>
                  Tải file Word trực tiếp từ Thư viện đang <strong>khóa cho tài khoản miễn phí</strong> · Chờ <strong>Quản trị viên</strong> cho phép mở (tối đa {freePolicy.freeWeeksLimit} tuần theo chính sách miễn phí) hoặc nâng cấp gói để tải ngay.
                </span>
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {isAdmin && (
              <button
                type="button"
                disabled={isTogglingLibraryGate}
                onClick={handleToggleAdminLibraryFreeGate}
                title="Quản trị viên: Bật/tắt quyền tải trực tiếp từ Thư viện cho tài khoản miễn phí (áp dụng theo chính sách miễn phí)"
                className={`px-2.5 py-1.5 rounded-lg font-bold text-[11px] inline-flex items-center gap-1.5 transition cursor-pointer disabled:opacity-60 ${
                  appConfig.allowFreeLibraryDownload
                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-2xs'
                    : 'bg-amber-600 hover:bg-amber-700 text-white shadow-2xs'
                }`}
              >
                {isTogglingLibraryGate ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : appConfig.allowFreeLibraryDownload ? (
                  <Unlock className="w-3.5 h-3.5" />
                ) : (
                  <Lock className="w-3.5 h-3.5" />
                )}
                <span>
                  {appConfig.allowFreeLibraryDownload
                    ? `Thư viện miễn phí: Đang mở (${freePolicy.isUnlimitedEvent ? '35T' : `${freePolicy.freeWeeksLimit}T`})`
                    : 'Thư viện miễn phí: Đang khóa (Bấm mở)'}
                </span>
              </button>
            )}
            {pendingBonus > 0 && !isFullPlan && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAccountModal('Đăng xuất & đăng nhập lại để nhận lượt tải miễn phí 0 đ cho tuần tự tạo');
                }}
                className="px-2.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-[11px] inline-flex items-center gap-1 transition"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Đăng nhập lại</span>
              </button>
            )}
            <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
              <button
                type="button"
                onClick={() => setActiveTab('library')}
                className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition ${
                  activeTab === 'library'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Thư viện 35 Tuần
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('history');
                  if (user) {
                    setLoadingHistory(true);
                    getMyLessonHistory().then((res) => {
                      if (res.success) setMyHistory(res.activities || []);
                      setLoadingHistory(false);
                    });
                  }
                }}
                className={`px-2.5 py-1 rounded-md text-[11px] font-bold inline-flex items-center gap-1 transition tabular-nums ${
                  activeTab === 'history'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <History className="w-3 h-3" />
                <span>Lịch sử TK ({myHistory.length})</span>
              </button>
            </div>
          </div>
        </div>

        {/* Live Action Banner */}
        {statusBanner && (
          <div
            className={`mx-5 mt-3 px-3.5 py-2.5 rounded-xl border text-xs font-semibold flex items-start justify-between gap-2 shrink-0 ${
              statusBanner.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : statusBanner.type === 'warning'
                ? 'bg-amber-50 border-amber-200 text-amber-950'
                : 'bg-blue-50 border-blue-200 text-blue-900'
            }`}
          >
            <span className="leading-relaxed">{statusBanner.text}</span>
            <button
              type="button"
              onClick={() => setStatusBanner(null)}
              className="text-slate-400 hover:text-slate-700 shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Body */}
        {activeTab === 'library' ? (
          <div className="flex-1 overflow-y-auto px-5 py-3.5 space-y-3">
            {/* Filter Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              {/* Grade Switcher */}
              <div className="flex items-center gap-1 flex-wrap">
                {([1, 2, 3, 4, 5] as GradeLevel[]).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setSelectedGrade(g)}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-bold transition ${
                      selectedGrade === g
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-blue-300'
                    }`}
                  >
                    Khối {g}
                  </button>
                ))}
              </div>

              {/* Filter Tabs + Search */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-[11px] font-bold flex-wrap">
                  {[
                    { id: 'all', label: '35 Tuần' },
                    { id: 'saved', label: `Đã lưu (${savedWeeksCount})` },
                    { id: 'pinned', label: `Đã ghim (${pinnedWeeksCount})` },
                    { id: 'hk1', label: 'HK I (1–18)' },
                    { id: 'hk2', label: 'HK II (19–35)' }
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setSemesterFilter(f.id as any)}
                      className={`px-2.5 py-1 rounded-md transition tabular-nums ${
                        semesterFilter === f.id
                          ? 'bg-white text-slate-900 shadow-2xs border border-slate-200'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Tìm tuần, tên bài, ghi chú..."
                    className="pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-800 w-44 sm:w-56 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>
            </div>

            {/* 35-Week Library List */}
            {filteredWeeks.length === 0 ? (
              <div className="py-12 text-center border border-slate-200 rounded-xl bg-slate-50 text-xs text-slate-500 space-y-2">
                <p>
                  {semesterFilter === 'saved'
                    ? 'Chưa có tuần nào được tạo hoặc chỉnh sửa. Khi bạn tạo hoặc sửa bất kỳ tuần nào, giáo án sẽ tự động lưu tại đây.'
                    : semesterFilter === 'pinned'
                    ? 'Chưa có tuần nào được ghim. Bấm biểu tượng Ghim trên từng tuần để đánh dấu giáo án quan trọng.'
                    : 'Không tìm thấy tuần giáo án phù hợp.'}
                </p>
                {semesterFilter !== 'all' && (
                  <button
                    type="button"
                    onClick={() => setSemesterFilter('all')}
                    className="px-3 py-1.5 rounded-lg bg-blue-600 text-white font-bold text-xs"
                  >
                    Xem tất cả 35 tuần
                  </button>
                )}
              </div>
            ) : (
              <div className="border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-200 bg-white">
                {filteredWeeks.map((item) => {
                  const access = getWeeklyDownloadAccess(user, item.week, appConfig, historyUsedWeeks);
                  const isCurrent = item.week === currentWeek;
                  const isExpanded = expandedWeek === item.week;
                  const isCreating = creatingWeek === item.week;
                  const isBusyGrade = downloadingKey === `grade_${item.week}_${selectedGrade}`;
                  const isBusyAll5 = downloadingKey === `all5_${item.week}_${selectedGrade}`;
                  const badgeMeta = STATUS_BADGE_META[item.statusKind];
                  const canDirectDownload =
                    access === 'admin' ||
                    access === 'plan_unlimited' ||
                    access === 'free_experience' ||
                    access === 'paid_credit' ||
                    access === 'free_created_bonus';
                  const fullDeleteKey = `week_${item.week}`;
                  const isEditingNote = editingNoteWeek === item.week;

                  return (
                    <div
                      key={item.week}
                      className={`transition ${
                        isCurrent
                          ? 'bg-blue-50/35'
                          : item.isSavedInLibrary
                          ? 'bg-emerald-50/15 hover:bg-slate-50/80'
                          : 'hover:bg-slate-50/70'
                      }`}
                    >
                      {/* Main Row */}
                      <div className="px-3.5 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                        {/* Left: Week Meta + Status + Title + Saved Grade Pills */}
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-center gap-1.5 flex-wrap text-[11px] text-slate-500 tabular-nums">
                            <button
                              type="button"
                              onClick={() => onTogglePinWeek(item.week)}
                              className={`p-1 rounded-md border transition ${
                                item.isPinned
                                  ? 'bg-amber-50 border-amber-300 text-amber-600'
                                  : 'bg-white border-slate-200 text-slate-400 hover:text-slate-700'
                              }`}
                              title={item.isPinned ? 'Bỏ ghim tuần này' : 'Ghim tuần này lên đầu'}
                            >
                              <Pin className="w-3 h-3" />
                            </button>

                            <span className="font-extrabold text-slate-900 text-xs">
                              Tuần {pad2(item.week)}
                            </span>
                            <span>·</span>
                            <span className="font-semibold text-slate-700">
                              {item.semester === 1 ? 'HK I' : 'HK II'}
                            </span>
                            <span>·</span>
                            <span>{item.periodLabel}</span>
                            <span>·</span>
                            <span className="inline-flex items-center gap-1">
                              <Calendar className="w-3 h-3 text-slate-400" />
                              {item.dateShort}
                            </span>

                            <span
                              className={`px-1.5 py-0.5 rounded border font-bold text-[10px] ${badgeMeta.cls}`}
                            >
                              {badgeMeta.label}
                            </span>

                            {item.isSavedInLibrary && item.savedGrades.length > 0 && (
                              <span className="inline-flex items-center gap-0.5">
                                {item.savedGrades.map((g) => (
                                  <span
                                    key={g}
                                    className={`px-1.5 py-0.5 rounded text-[10px] font-bold border ${
                                      g === selectedGrade
                                        ? 'bg-blue-600 text-white border-blue-600'
                                        : 'bg-slate-100 text-slate-700 border-slate-200'
                                    }`}
                                  >
                                    K{g}
                                  </span>
                                ))}
                              </span>
                            )}

                            {item.lastUpdatedAt && (
                              <span className="text-[10.5px] text-slate-400">
                                · Lưu {formatRelativeTimeVi(item.lastUpdatedAt)}
                              </span>
                            )}
                          </div>

                          <div className="text-xs font-bold text-slate-900 leading-snug truncate">
                            Khối {selectedGrade}: {item.p1Title}
                            {item.p2Title && item.p2Title !== item.p1Title ? ` / ${item.p2Title}` : ''}
                          </div>

                          <div className="flex items-center gap-2 flex-wrap text-[11px] text-slate-500">
                            <span className="truncate">{item.topic}</span>
                            {item.customNote && !isEditingNote && (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-900 font-semibold text-[10.5px]">
                                📝 {item.customNote}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Right: Management & Direct Download Actions */}
                        <div className="flex items-center gap-1.5 flex-wrap shrink-0">
                          <button
                            type="button"
                            onClick={() => setExpandedWeek(isExpanded ? null : item.week)}
                            className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 transition ${
                              isExpanded
                                ? 'bg-slate-900 text-white border-slate-900'
                                : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-200'
                            }`}
                            title="Xem chi tiết 5 khối (K1–K5), ghi chú, xóa bản lưu hoặc mở từng khối"
                          >
                            {isExpanded ? (
                              <ChevronUp className="w-3.5 h-3.5" />
                            ) : (
                              <ChevronDown className="w-3.5 h-3.5" />
                            )}
                            <span>Quản lý</span>
                          </button>

                          {item.isSavedInLibrary ? (
                            <>
                              <button
                                type="button"
                                onClick={() =>
                                  handleOpenSavedWeek(item.week, selectedGrade, 'tab-export')
                                }
                                className="px-2.5 py-1.5 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-800 font-bold text-[11px] inline-flex items-center gap-1 transition"
                                title="Mở lại bản đã lưu để xem & in A4 ngay (không cần tạo lại)"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                <span>Mở lại</span>
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleOpenSavedWeek(item.week, selectedGrade, 'tab-generator')
                                }
                                className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-800 font-bold text-[11px] inline-flex items-center gap-1 transition"
                                title="Mở lại bản đã lưu trong Tab 5 để chỉnh sửa tiếp"
                              >
                                <Edit3 className="w-3.5 h-3.5 text-indigo-600" />
                                <span>Sửa</span>
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              disabled={isCreating}
                              onClick={() => handleCreateWeekWithApp(item.week, item.title)}
                              className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-800 font-bold text-[11px] inline-flex items-center gap-1 transition disabled:opacity-50"
                              title={`Mở & tự tạo Giáo án Tuần ${item.week} Khối ${selectedGrade} bằng ứng dụng`}
                            >
                              {isCreating ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600" />
                              ) : (
                                <Wand2 className="w-3.5 h-3.5 text-indigo-600" />
                              )}
                              <span>Tạo bằng app</span>
                            </button>
                          )}

                          {/* Free portable JSON backup/download directly from Library */}
                          <button
                            type="button"
                            onClick={() => handleDownloadJsonFromLibrary(item.week)}
                            className="px-2 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 font-bold text-[11px] inline-flex items-center gap-1 transition"
                            title="Tải gói dữ liệu lưu trữ Tuần (.JSON) miễn phí trực tiếp từ Thư viện"
                          >
                            <FileJson className="w-3.5 h-3.5 text-emerald-600" />
                            <span>JSON</span>
                          </button>

                          {/* Direct Word Download actions (no need to enter Tab 5 / Tab 6) */}
                          {canDirectDownload ? (
                            <>
                              <button
                                type="button"
                                disabled={Boolean(downloadingKey)}
                                onClick={() =>
                                  handleDownloadWordFromLibrary(
                                    item.week,
                                    item.title,
                                    'grade',
                                    selectedGrade
                                  )
                                }
                                className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-[11px] inline-flex items-center gap-1 transition"
                                title={`Tải trực tiếp file Word Giáo án Khối ${selectedGrade} · Tuần ${item.week} từ Thư viện`}
                              >
                                {isBusyGrade ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <Download className="w-3.5 h-3.5" />
                                )}
                                <span>Word K{selectedGrade}</span>
                              </button>
                              <button
                                type="button"
                                disabled={Boolean(downloadingKey)}
                                onClick={() =>
                                  handleDownloadWordFromLibrary(
                                    item.week,
                                    item.title,
                                    'all5',
                                    selectedGrade
                                  )
                                }
                                className="px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold text-[11px] inline-flex items-center gap-1 transition"
                                title={`Tải trực tiếp file Word gộp cả 5 Khối (kèm TKB) Tuần ${item.week} không cần vào chương trình`}
                              >
                                {isBusyAll5 ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <Layers className="w-3.5 h-3.5" />
                                )}
                                <span>Word 5 Khối</span>
                              </button>
                            </>
                          ) : access === 'needs_relogin' && item.isCreatedInAccount ? (
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                onOpenAccountModal(
                                  `Đăng xuất & đăng nhập lại để tải Tuần ${item.week} miễn phí 0 đ`
                                );
                              }}
                              className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-[11px] inline-flex items-center gap-1 transition"
                            >
                              <LogIn className="w-3.5 h-3.5" />
                              <span>Đăng nhập lại (0 đ)</span>
                            </button>
                          ) : access === 'free_quota_exhausted' ? (
                            <button
                              type="button"
                              onClick={() => {
                                const msg = `🔒 Bạn đã dùng hết ${freePolicy.usedFreeWeeks.length}/${freePolicy.freeWeeksLimit} tuần theo chính sách tài khoản miễn phí. Liên hệ Quản trị viên hoặc nâng cấp gói để tải thêm Tuần ${item.week}.`;
                                setStatusBanner({ type: 'warning', text: msg });
                                showToast(msg);
                                onOpenPaymentModal(selectedGrade, 'week_1', item.week);
                              }}
                              className="px-3 py-1.5 rounded-lg bg-amber-900 hover:bg-amber-800 text-white font-bold text-[11px] inline-flex items-center gap-1 transition tabular-nums"
                              title={`Đã dùng hết ${freePolicy.usedFreeWeeks.length}/${freePolicy.freeWeeksLimit} tuần miễn phí`}
                            >
                              <Lock className="w-3 h-3 text-amber-300" />
                              <span>Hết lượt ({freePolicy.usedFreeWeeks.length}/{freePolicy.freeWeeksLimit}T)</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                if (!user) {
                                  onOpenAccountModal(
                                    'Đăng nhập Email để sử dụng Thư viện giáo án tuần'
                                  );
                                } else {
                                  if (!appConfig.allowFreeLibraryDownload) {
                                    const lockMsg = `🔒 Tải giáo án trực tiếp từ Thư viện đang khóa cho tài khoản miễn phí — chờ Quản trị viên cho phép mở (tối đa ${freePolicy.freeWeeksLimit} tuần) hoặc nâng cấp gói để tải ngay.`;
                                    setStatusBanner({ type: 'warning', text: lockMsg });
                                    showToast(lockMsg);
                                  }
                                  onOpenPaymentModal(selectedGrade, 'week_1', item.week);
                                }
                              }}
                              className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-blue-700 text-white font-bold text-[11px] inline-flex items-center gap-1 transition tabular-nums"
                              title={
                                user
                                  ? 'Tải Word từ Thư viện đang khóa cho tài khoản miễn phí · Chờ Quản trị viên mở hoặc nâng cấp gói'
                                  : 'Đăng nhập Email để xem quyền tải giáo án'
                              }
                            >
                              <Lock className="w-3 h-3 text-amber-300" />
                              <span>{user ? 'Đang khóa tải Word' : 'Đăng nhập tải Word'}</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Expanded 5-Grade Manager Drawer */}
                      {isExpanded && (
                        <div className="px-4 pb-3.5 pt-2 bg-slate-50/90 border-t border-slate-200 space-y-2.5">
                          {/* Note + Reset Row */}
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            {isEditingNote ? (
                              <div className="flex items-center gap-1.5 flex-1 min-w-[220px]">
                                <input
                                  type="text"
                                  value={noteDraft}
                                  onChange={(e) => setNoteDraft(e.target.value)}
                                  placeholder="Ví dụ: Đã sửa xong cho lớp 3A, 3B..."
                                  className="flex-1 px-2.5 py-1 rounded-lg border border-blue-300 bg-white text-xs text-slate-800 focus:outline-none"
                                  autoFocus
                                />
                                <button
                                  type="button"
                                  onClick={() => {
                                    onRenameWeekNote(item.week, noteDraft);
                                    setEditingNoteWeek(null);
                                  }}
                                  className="px-2.5 py-1 rounded-lg bg-blue-600 text-white text-xs font-bold inline-flex items-center gap-1"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                  <span>Lưu</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingNoteWeek(null)}
                                  className="px-2 py-1 rounded-lg bg-slate-200 text-slate-700 text-xs font-semibold"
                                >
                                  Hủy
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingNoteWeek(item.week);
                                  setNoteDraft(item.customNote || '');
                                }}
                                className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-[11px] font-semibold inline-flex items-center gap-1"
                              >
                                <Pencil className="w-3 h-3 text-blue-600" />
                                <span>{item.customNote ? 'Sửa ghi chú tuần' : 'Thêm ghi chú quản lý'}</span>
                              </button>
                            )}

                            {item.isSavedInLibrary && (
                              <button
                                type="button"
                                onClick={() => handleConfirmDeleteAction(fullDeleteKey, item.week)}
                                className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 transition ${
                                  confirmDeleteKey === fullDeleteKey
                                    ? 'bg-rose-600 text-white border-rose-600'
                                    : 'bg-white text-rose-700 border-rose-200 hover:bg-rose-50'
                                }`}
                              >
                                <Trash2 className="w-3 h-3" />
                                <span>
                                  {confirmDeleteKey === fullDeleteKey
                                    ? `Bấm lần nữa để xóa bản lưu Tuần ${item.week}`
                                    : `Xóa bản lưu Tuần ${item.week}`}
                                </span>
                              </button>
                            )}
                          </div>

                          {/* 5-Grade Cards Grid */}
                          <div className="grid grid-cols-1 md:grid-cols-5 gap-2">
                            {item.perGrade.map((gSummary) => {
                              const gradeDelKey = `week_${item.week}_g_${gSummary.grade}`;
                              const p1 = gSummary.periods[0];
                              const p2 = gSummary.periods[1];
                              return (
                                <div
                                  key={gSummary.grade}
                                  className={`p-2.5 rounded-xl border bg-white flex flex-col justify-between gap-2 ${
                                    gSummary.hasSavedGrade
                                      ? 'border-blue-200 shadow-2xs'
                                      : 'border-slate-200 opacity-85'
                                  }`}
                                >
                                  <div className="space-y-1">
                                    <div className="flex items-center justify-between gap-1">
                                      <span className="text-xs font-extrabold text-slate-900">
                                        Khối {gSummary.grade}
                                      </span>
                                      <span
                                        className={`px-1.5 py-0.5 rounded text-[9.5px] font-bold border ${
                                          gSummary.hasSavedGrade
                                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                            : 'bg-slate-100 text-slate-500 border-slate-200'
                                        }`}
                                      >
                                        {gSummary.hasSavedGrade
                                          ? gSummary.versionCount > 0
                                            ? `${gSummary.versionCount} bản lưu`
                                            : 'Đã lưu'
                                          : 'Chưa sửa'}
                                      </span>
                                    </div>
                                    {p1 && (
                                      <p className="text-[10.5px] text-slate-700 leading-snug line-clamp-2">
                                        <strong>T{p1.lessonNum}:</strong> {p1.title}
                                      </p>
                                    )}
                                    {p2 && (
                                      <p className="text-[10.5px] text-slate-600 leading-snug line-clamp-2">
                                        <strong>T{p2.lessonNum}:</strong> {p2.title}
                                      </p>
                                    )}
                                  </div>

                                  <div className="flex items-center gap-1 flex-wrap pt-1 border-t border-slate-100">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleOpenSavedWeek(
                                          item.week,
                                          gSummary.grade,
                                          'tab-generator',
                                          p1?.lessonNum
                                        )
                                      }
                                      className="flex-1 px-1.5 py-1 rounded bg-slate-100 hover:bg-blue-50 text-slate-800 hover:text-blue-700 text-[10px] font-bold transition"
                                      title="Mở tiết này ở Tab 5"
                                    >
                                      Sửa
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleOpenSavedWeek(
                                          item.week,
                                          gSummary.grade,
                                          'tab-export',
                                          p1?.lessonNum
                                        )
                                      }
                                      className="flex-1 px-1.5 py-1 rounded bg-blue-50 hover:bg-blue-100 text-blue-700 text-[10px] font-bold transition"
                                      title="Mở Khối này ở Tab 6 Xem & In A4"
                                    >
                                      Xem A4
                                    </button>
                                    {canDirectDownload && (
                                      <button
                                        type="button"
                                        disabled={Boolean(downloadingKey)}
                                        onClick={() =>
                                          handleDownloadWordFromLibrary(
                                            item.week,
                                            p1?.title || item.title,
                                            'grade',
                                            gSummary.grade
                                          )
                                        }
                                        className="px-1.5 py-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold transition"
                                        title={`Tải trực tiếp Word Khối ${gSummary.grade} Tuần ${item.week}`}
                                      >
                                        DOCX
                                      </button>
                                    )}
                                    {gSummary.hasSavedGrade && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleConfirmDeleteAction(
                                            gradeDelKey,
                                            item.week,
                                            gSummary.grade
                                          )
                                        }
                                        className={`p-1 rounded transition ${
                                          confirmDeleteKey === gradeDelKey
                                            ? 'bg-rose-600 text-white'
                                            : 'text-rose-500 hover:bg-rose-50'
                                        }`}
                                        title={
                                          confirmDeleteKey === gradeDelKey
                                            ? 'Bấm lần nữa để xác nhận xóa Khối này'
                                            : `Xóa bản lưu Khối ${gSummary.grade}`
                                        }
                                      >
                                        <Trash2 className="w-3 h-3" />
                                      </button>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          /* Tab 2: Account Lesson History */
          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
            {!user ? (
              <div className="py-12 text-center border border-slate-200 rounded-xl bg-slate-50 space-y-2.5">
                <p className="text-xs text-slate-600 font-medium">
                  Giáo án tuần bạn tạo/sửa vẫn được tự động lưu cục bộ ở tab "Thư viện 35 Tuần". Đăng nhập Email nếu bạn muốn đồng bộ thêm lịch sử tài khoản.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenAccountModal('Đăng nhập để đồng bộ lịch sử tạo & tải giáo án');
                  }}
                  className="px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs"
                >
                  Đăng nhập ngay
                </button>
              </div>
            ) : loadingHistory ? (
              <div className="py-12 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                <span>Đang tải lịch sử giáo án...</span>
              </div>
            ) : myHistory.length === 0 ? (
              <div className="py-12 text-center border border-slate-200 rounded-xl bg-slate-50 text-xs text-slate-500">
                Chưa có lịch sử tài khoản. Khi bạn tạo hoặc tải giáo án tuần, hệ thống sẽ tự động ghi nhận tại đây.
              </div>
            ) : (
              <div className="border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-100 bg-white">
                {myHistory.map((item) => {
                  const badge =
                    item.action === 'created'
                      ? { label: 'Đã tạo bằng app', cls: 'bg-indigo-50 text-indigo-700 border-indigo-200' }
                      : item.action === 'downloaded_paid_week'
                      ? { label: 'Đã tải (Mua 20k)', cls: 'bg-blue-50 text-blue-700 border-blue-200' }
                      : item.action === 'downloaded_free_bonus'
                      ? { label: 'Đã tải (Tặng 0 đ)', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' }
                      : { label: 'Đã tải (Gói bản quyền)', cls: 'bg-teal-50 text-teal-700 border-teal-200' };
                  return (
                    <div
                      key={item.id}
                      className="px-4 py-2.5 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-2 flex-wrap tabular-nums">
                          <span className="font-extrabold text-slate-900">Tuần {item.week}</span>
                          <span className="text-slate-400">·</span>
                          <span className="font-semibold text-slate-700">{item.gradeLabel}</span>
                          <span className={`px-1.5 py-0.5 rounded border text-[10px] font-bold ${badge.cls}`}>
                            {badge.label}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-600 truncate">{item.title}</div>
                      </div>
                      <div className="text-[11px] text-slate-400 tabular-nums shrink-0">
                        {new Date(item.createdAt).toLocaleString('vi-VN')}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Footer */}
        <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            {appConfig.allowFreeLibraryDownload &&
              appConfig.allowFreeConsecutiveWeeksDownload &&
              user &&
              (isFullPlan || freePolicy.isUnlimitedEvent || freePolicy.remainingFreeWeeks > 0) && (
                <button
                  type="button"
                  onClick={() => onOpenPaymentModal(selectedGrade, 'weeks_4', currentWeek)}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold inline-flex items-center gap-1.5 transition tabular-nums"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Tạo &amp; Tải {appConfig.freeConsecutiveWeeksCount} Tuần Miễn Phí (0 đ)</span>
                </button>
              )}
            {!isFullPlan && (!isFreeExperienceOpen || freePolicy.remainingFreeWeeks === 0) && (
              <>
                <button
                  type="button"
                  onClick={() => onOpenPaymentModal(selectedGrade, 'hk1', currentWeek)}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold inline-flex items-center gap-1.5 transition tabular-nums"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-200" />
                  <span>Gói 1 Học kỳ ({SEMESTER_DURATION_WEEKS} tuần · {formatVnd(DOWNLOAD_PRICING.semesterVnd)})</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenPaymentModal(selectedGrade, 'full_year', currentWeek)}
                  className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold inline-flex items-center gap-1.5 transition tabular-nums"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                  <span>Gói Cả năm (2 HK · {formatVnd(DOWNLOAD_PRICING.fullYearVnd)})</span>
                </button>
              </>
            )}
          </div>
          <div className="flex items-center gap-2">
            {onImportWeekJson && (
              <button
                type="button"
                onClick={() => jsonInputRef.current?.click()}
                className="sm:hidden px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-800 font-bold text-xs inline-flex items-center gap-1"
              >
                <Upload className="w-3.5 h-3.5 text-blue-600" />
                <span>Nhập JSON</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-xs transition"
            >
              Đóng
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
