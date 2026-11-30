import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Wrench,
  ChevronLeft,
  ChevronRight,
  GripHorizontal,
  X,
  RotateCcw,
  Edit3,
  Check,
  Save,
  FileText,
  FileDown,
  Printer,
  Sparkles,
  Gamepad2,
  History,
  Upload,
  BookOpen,
  ShieldCheck,
  Compass,
  School,
  FlaskConical,
  FolderArchive,
  HardDrive,
  Type,
  Image as ImageIcon,
  Lock,
  Pin
} from 'lucide-react';
import type { GradeLevel } from '../types/gdtc';

export interface RightFloatingToolsPanelProps {
  isOpen: boolean;
  onToggleOpen: () => void;
  onClose: () => void;
  selectedWeek: number;
  isEditMode: boolean;
  onToggleEditMode: () => void;
  canUndo: boolean;
  onUndo: () => void;
  onSaveWeekPlans: () => void;
  viewMode: string;
  bundleGradesShortLabel: string;
  isExportingWord: boolean;
  isPaidDownloadUnlocked: boolean;
  isSemesterDownloadUnlocked: boolean;
  isGuest: boolean;
  auditOverallScore: number;
  auditAllPassed: boolean;
  versionsCount: number;
  isAllFiveBundleSelected: boolean;
  activeLayoutBlueprintName?: string | null;
  // Handlers
  onExportWord: (forceAllFive: boolean, format: 'doc' | 'docx') => void;
  onPrint: () => void;
  onSplitAndBalance: () => void;
  onAutoSyncSharedGameImages: () => void;
  onNavigateToGenerator?: () => void;
  onOpenVersionModal: () => void;
  onOpenUploadPlanModal: () => void;
  onOpenPpctManager: () => void;
  onOpenAuditModal: () => void;
  onOpenSgvModal: () => void;
  onSyncSgv: () => void;
  onOpenGradeFormationStyle: () => void;
  isHeaderEditorOpen: boolean;
  onToggleHeaderEditor: () => void;
  onNavigateToTemplateLab?: () => void;
  onClearActiveLayoutBlueprint?: () => void;
  onOpenSemesterBundle: () => void;
  onOpenGoogleDrive?: () => void;
  onOpenWeeklyLibrary?: () => void;
  onOpenOerPlatformSearch?: () => void;
  // Typography & image sizing
  fontFamily: 'Times New Roman' | 'Arial' | 'Roboto' | 'Calibri';
  onChangeFontFamily: (v: 'Times New Roman' | 'Arial' | 'Roboto' | 'Calibri') => void;
  fontSize: '11pt' | '12pt' | '13pt' | '14pt';
  onChangeFontSize: (v: '11pt' | '12pt' | '13pt' | '14pt') => void;
  imageHeight: number;
  onChangeImageHeight: (v: number) => void;
  showImageCaptions: boolean;
  onChangeShowImageCaptions: (v: boolean) => void;
  // Quick grade view helper
  selectedBundleGradesCount?: number;
  gradeTabsActive?: GradeLevel[];
}

interface FloatingPos {
  x: number;
  y: number;
}

const POS_STORAGE_KEY = 'gdtc_tab6_right_tools_pos';
const PANEL_WIDTH = 348;

export const RightFloatingToolsPanel: React.FC<RightFloatingToolsPanelProps> = ({
  isOpen,
  onToggleOpen,
  onClose,
  selectedWeek,
  isEditMode,
  onToggleEditMode,
  canUndo,
  onUndo,
  onSaveWeekPlans,
  viewMode,
  bundleGradesShortLabel,
  isExportingWord,
  isPaidDownloadUnlocked,
  isSemesterDownloadUnlocked,
  isGuest,
  auditOverallScore,
  auditAllPassed,
  versionsCount,
  isAllFiveBundleSelected,
  activeLayoutBlueprintName,
  onExportWord,
  onPrint,
  onSplitAndBalance,
  onAutoSyncSharedGameImages,
  onNavigateToGenerator,
  onOpenVersionModal,
  onOpenUploadPlanModal,
  onOpenPpctManager,
  onOpenAuditModal,
  onOpenSgvModal,
  onSyncSgv,
  onOpenGradeFormationStyle,
  isHeaderEditorOpen,
  onToggleHeaderEditor,
  onNavigateToTemplateLab,
  onClearActiveLayoutBlueprint,
  onOpenSemesterBundle,
  onOpenGoogleDrive,
  onOpenWeeklyLibrary,
  onOpenOerPlatformSearch,
  fontFamily,
  onChangeFontFamily,
  fontSize,
  onChangeFontSize,
  imageHeight,
  onChangeImageHeight,
  showImageCaptions,
  onChangeShowImageCaptions
}) => {
  const [sectionTab, setSectionTab] = useState<'all' | 'edit_sgv' | 'export_a4'>('all');
  const [floatingPos, setFloatingPos] = useState<FloatingPos | null>(() => {
    try {
      const raw = localStorage.getItem(POS_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (typeof parsed?.x === 'number' && typeof parsed?.y === 'number') {
        return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return null;
  });
  const [isDragging, setIsDragging] = useState(false);
  const [isPinned, setIsPinned] = useState(false);

  const panelRef = useRef<HTMLDivElement | null>(null);
  const dragMetaRef = useRef<{
    startPointerX: number;
    startPointerY: number;
    originX: number;
    originY: number;
  } | null>(null);

  // Close drawer on Escape key or clicking outside when not pinned
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    const onPointerDownOutside = (e: MouseEvent) => {
      if (isPinned || isDragging) return;
      if (typeof window !== 'undefined' && window.innerWidth < 768) return;
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (panelRef.current?.contains(target)) return;
      if (target.closest('[aria-expanded="true"], [role="dialog"]')) return;
      onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onPointerDownOutside);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onPointerDownOutside);
    };
  }, [isOpen, isPinned, isDragging, onClose]);

  const persistPos = (next: FloatingPos | null) => {
    setFloatingPos(next);
    try {
      if (next) {
        localStorage.setItem(POS_STORAGE_KEY, JSON.stringify(next));
      } else {
        localStorage.removeItem(POS_STORAGE_KEY);
      }
    } catch {
      // ignore storage errors
    }
  };

  // Clamp saved floating position inside viewport if window resizes
  useEffect(() => {
    if (!isOpen || !floatingPos) return;
    const clampToViewport = () => {
      const panelWidth = panelRef.current?.offsetWidth || PANEL_WIDTH;
      const maxX = Math.max(8, window.innerWidth - panelWidth - 8);
      const maxY = Math.max(8, window.innerHeight - 140);
      const clampedX = Math.min(Math.max(8, floatingPos.x), maxX);
      const clampedY = Math.min(Math.max(8, floatingPos.y), maxY);
      if (clampedX !== floatingPos.x || clampedY !== floatingPos.y) {
        persistPos({ x: clampedX, y: clampedY });
      }
    };
    clampToViewport();
    window.addEventListener('resize', clampToViewport);
    return () => window.removeEventListener('resize', clampToViewport);
  }, [isOpen, floatingPos]);

  useEffect(() => {
    if (!isDragging) return;
    const handlePointerMove = (e: PointerEvent) => {
      if (!dragMetaRef.current) return;
      const dx = e.clientX - dragMetaRef.current.startPointerX;
      const dy = e.clientY - dragMetaRef.current.startPointerY;
      const panelWidth = panelRef.current?.offsetWidth || PANEL_WIDTH;
      const maxX = Math.max(8, window.innerWidth - panelWidth - 8);
      const maxY = Math.max(8, window.innerHeight - 120);
      const nextX = Math.min(Math.max(8, dragMetaRef.current.originX + dx), maxX);
      const nextY = Math.min(Math.max(8, dragMetaRef.current.originY + dy), maxY);
      setFloatingPos({ x: nextX, y: nextY });
    };

    const handlePointerUp = () => {
      setIsDragging(false);
      dragMetaRef.current = null;
      setFloatingPos((latest) => {
        try {
          if (latest) localStorage.setItem(POS_STORAGE_KEY, JSON.stringify(latest));
        } catch {
          // ignore
        }
        return latest;
      });
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [isDragging]);

  const handleDragStart = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    const rect = panelRef.current?.getBoundingClientRect();
    if (!rect) return;
    e.preventDefault();
    dragMetaRef.current = {
      startPointerX: e.clientX,
      startPointerY: e.clientY,
      originX: rect.left,
      originY: rect.top
    };
    setFloatingPos({ x: rect.left, y: rect.top });
    setIsDragging(true);
  };

  const renderPanelBody = () => (
    <div className="flex-1 overflow-y-auto px-3 py-3 space-y-3 text-xs">
      {/* Sticky-feel Quick Edit & Save Bar */}
      <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={onToggleEditMode}
            className={`min-h-[36px] px-2.5 py-1.5 rounded-xl font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
              isEditMode
                ? 'bg-amber-500 hover:bg-amber-600 text-white shadow-xs'
                : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs'
            }`}
            title="Bật/Tắt chỉnh sửa trực tiếp ngay tại dòng đang cuộn"
          >
            {isEditMode ? <Check className="w-3.5 h-3.5 shrink-0" /> : <Edit3 className="w-3.5 h-3.5 shrink-0" />}
            <span className="truncate">{isEditMode ? 'Đang Bật Sửa' : 'Sửa Giáo Án'}</span>
            {!isEditMode && isGuest && <Lock className="w-3 h-3 text-amber-200 shrink-0" />}
          </button>

          <button
            type="button"
            onClick={onSaveWeekPlans}
            className="min-h-[36px] px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center justify-center gap-1.5 transition shadow-xs cursor-pointer"
            title="Lưu toàn bộ thay đổi của tuần hiện hành"
          >
            <Save className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{viewMode === 'custom_template' ? 'Lưu Mẫu' : `Lưu T.${selectedWeek}`}</span>
            {isGuest && <Lock className="w-3 h-3 text-amber-200 shrink-0" />}
          </button>
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          <button
            type="button"
            onClick={onUndo}
            disabled={!isEditMode || !canUndo}
            className="min-h-[34px] px-2 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-40 text-slate-700 font-bold flex items-center justify-center gap-1 cursor-pointer"
            title="Hoàn tác thao tác sửa vừa rồi"
          >
            <RotateCcw className="w-3.5 h-3.5 shrink-0" />
            <span>Hoàn tác</span>
          </button>

          <button
            type="button"
            onClick={() => onExportWord(false, 'docx')}
            disabled={isExportingWord}
            className="min-h-[34px] px-2 py-1.5 rounded-lg bg-blue-800 hover:bg-blue-900 disabled:opacity-50 text-white font-bold flex items-center justify-center gap-1 cursor-pointer"
            title="Tải file Word .DOCX"
          >
            <FileText className="w-3.5 h-3.5 text-sky-300 shrink-0" />
            <span>{isExportingWord ? '...' : '.DOCX'}</span>
            {!isPaidDownloadUnlocked && <Lock className="w-3 h-3 text-amber-300 shrink-0" />}
          </button>

          <button
            type="button"
            onClick={onPrint}
            className="min-h-[34px] px-2 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold flex items-center justify-center gap-1 cursor-pointer"
            title="In A4 hoặc lưu file PDF"
          >
            <Printer className="w-3.5 h-3.5 shrink-0" />
            <span>In/PDF</span>
            {!isPaidDownloadUnlocked && <Lock className="w-3 h-3 text-amber-200 shrink-0" />}
          </button>
        </div>
      </div>

      {/* Mini Filter Tabs inside Floating Panel */}
      <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200 text-[11px]">
        <button
          type="button"
          onClick={() => setSectionTab('all')}
          className={`py-1.5 rounded-lg font-bold transition cursor-pointer ${
            sectionTab === 'all' ? 'bg-white text-blue-700 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Tất cả
        </button>
        <button
          type="button"
          onClick={() => setSectionTab('edit_sgv')}
          className={`py-1.5 rounded-lg font-bold transition cursor-pointer ${
            sectionTab === 'edit_sgv' ? 'bg-white text-blue-700 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Xử lý &amp; SGV
        </button>
        <button
          type="button"
          onClick={() => setSectionTab('export_a4')}
          className={`py-1.5 rounded-lg font-bold transition cursor-pointer ${
            sectionTab === 'export_a4' ? 'bg-white text-blue-700 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Xuất &amp; Cỡ chữ
        </button>
      </div>

      {/* SECTION 1: XỬ LÝ BÀI DẠY, CHƯƠNG TRÌNH & SGV */}
      {(sectionTab === 'all' || sectionTab === 'edit_sgv') && (
        <div className="space-y-2.5">
          <div className="space-y-1.5">
            <p className="text-[10.5px] font-extrabold text-slate-500 uppercase tracking-wide px-0.5">
              Xử lý nội dung &amp; Lịch sử
            </p>
            <button
              type="button"
              onClick={onSplitAndBalance}
              className="w-full px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-950 border border-amber-300 font-bold flex items-center justify-between gap-2 text-left transition cursor-pointer"
              title="Tách 3.1, 3.2, 3.3 thành từng ô riêng, cân bằng chiều cao ô Cột GV (100-120 từ) và gắn ảnh chuẩn 100%"
            >
              <span className="flex items-center gap-2 min-w-0">
                <Sparkles className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                <span className="truncate">⚡ Tách 3.1, 3.2, 3.3 &amp; Cân bằng (100–120 từ)</span>
              </span>
              {isGuest && <Lock className="w-3 h-3 text-amber-600 shrink-0" />}
            </button>

            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={onAutoSyncSharedGameImages}
                className="px-2.5 py-2 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-900 border border-purple-300 font-bold flex items-center gap-1.5 text-left transition cursor-pointer"
                title="Tự động ghép ảnh trò chơi có tên giống nhau trên cả 5 khối"
              >
                <Gamepad2 className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                <span className="leading-tight flex-1">Ghép ảnh trò chơi</span>
                {isGuest && <Lock className="w-3 h-3 text-purple-600 shrink-0" />}
              </button>

              <button
                type="button"
                onClick={onOpenVersionModal}
                className="px-2.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 font-bold flex items-center gap-1.5 text-left transition tabular-nums cursor-pointer"
                title="Xem lịch sử chỉnh sửa & khôi phục phiên bản"
              >
                <History className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                <span className="leading-tight flex-1">Lịch sử ({versionsCount})</span>
                {isGuest && <Lock className="w-3 h-3 text-amber-500 shrink-0" />}
              </button>
            </div>

            {onNavigateToGenerator && (
              <button
                type="button"
                onClick={onNavigateToGenerator}
                className="w-full px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                <span>{isGuest ? 'Xem Tại Tab 5' : 'Chỉnh Sửa Chi Tiết Tại Tab 5'}</span>
              </button>
            )}
          </div>

          <div className="space-y-1.5 pt-2 border-t border-slate-100">
            <p className="text-[10.5px] font-extrabold text-slate-500 uppercase tracking-wide px-0.5">
              Chương trình, PPCT &amp; SGV
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={onOpenUploadPlanModal}
                className="px-2.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold flex items-center gap-1.5 text-left transition cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5 text-blue-200 shrink-0" />
                <span className="leading-tight flex-1">Nạp file kế hoạch</span>
                {isGuest && <Lock className="w-3 h-3 text-amber-200 shrink-0" />}
              </button>

              <button
                type="button"
                onClick={onOpenPpctManager}
                className="px-2.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center gap-1.5 text-left transition cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5 text-emerald-200 shrink-0" />
                <span className="leading-tight flex-1">PPCT 5 Khối</span>
                {isGuest && <Lock className="w-3 h-3 text-amber-200 shrink-0" />}
              </button>

              <button
                type="button"
                onClick={onOpenSgvModal}
                className="px-2.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold flex items-center gap-1.5 text-left transition cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5 text-teal-100 shrink-0" />
                <span className="leading-tight flex-1">Sách Giáo Viên</span>
              </button>

              <button
                type="button"
                onClick={onSyncSgv}
                className="px-2.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold flex items-center gap-1.5 text-left transition cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-emerald-200 shrink-0" />
                <span className="leading-tight flex-1">Đồng Bộ SGV</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onOpenAuditModal}
              className="w-full px-3 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-900 border border-indigo-200 font-bold flex items-center justify-between gap-2 transition cursor-pointer"
            >
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                <span>Rà Soát &amp; Đồng Bộ SGK</span>
              </span>
              <span
                className={`text-[10.5px] px-2 py-0.5 rounded-full font-extrabold tabular-nums ${
                  auditAllPassed ? 'bg-emerald-500 text-white' : 'bg-amber-400 text-amber-950'
                }`}
              >
                {auditOverallScore}%
              </span>
            </button>
          </div>

          <div className="space-y-1.5 pt-2 border-t border-slate-100">
            <p className="text-[10.5px] font-extrabold text-slate-500 uppercase tracking-wide px-0.5">
              Đội hình, Header BGH &amp; Mẫu trường
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={onOpenGradeFormationStyle}
                className="px-2.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 font-bold flex items-center gap-1.5 text-left transition cursor-pointer"
              >
                <Compass className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                <span className="leading-tight flex-1">Đổi đội hình K1–K5</span>
                {isGuest && <Lock className="w-3 h-3 text-amber-600 shrink-0" />}
              </button>

              <button
                type="button"
                onClick={onToggleHeaderEditor}
                className={`px-2.5 py-2 rounded-xl border font-bold flex items-center gap-1.5 text-left transition cursor-pointer ${
                  isHeaderEditorOpen
                    ? 'bg-blue-600 text-white border-blue-700'
                    : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-300'
                }`}
              >
                <School className={`w-3.5 h-3.5 shrink-0 ${isHeaderEditorOpen ? 'text-white' : 'text-slate-500'}`} />
                <span className="leading-tight flex-1">Header &amp; BGH</span>
                {isGuest && <Lock className="w-3 h-3 text-amber-500 shrink-0" />}
              </button>
            </div>

            {onNavigateToTemplateLab && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={onNavigateToTemplateLab}
                  className="flex-1 px-2.5 py-2 rounded-xl bg-indigo-50 border border-indigo-200 hover:bg-indigo-100 text-indigo-800 font-bold flex items-center gap-1.5 text-left transition cursor-pointer"
                >
                  <FlaskConical className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                  <span className="truncate">
                    {activeLayoutBlueprintName ? `Mẫu: ${activeLayoutBlueprintName}` : 'Thử mẫu riêng (Tab 7)'}
                  </span>
                </button>
                {activeLayoutBlueprintName && onClearActiveLayoutBlueprint && (
                  <button
                    type="button"
                    onClick={onClearActiveLayoutBlueprint}
                    className="px-2.5 py-2 rounded-xl bg-rose-50 border border-rose-200 hover:bg-rose-100 text-rose-700 font-bold shrink-0 cursor-pointer"
                    title="Quay về mẫu chuẩn 4 cột"
                  >
                    4 cột
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* SECTION 2: XUẤT MỞ RỘNG, THƯ VIỆN & ĐỊNH DẠNG A4 */}
      {(sectionTab === 'all' || sectionTab === 'export_a4') && (
        <div className="space-y-2.5 pt-2 border-t border-slate-100">
          <p className="text-[10.5px] font-extrabold text-slate-500 uppercase tracking-wide px-0.5">
            Xuất file mở rộng &amp; Lưu trữ
          </p>

          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => onExportWord(false, 'doc')}
              disabled={isExportingWord}
              className="px-2.5 py-2 rounded-xl bg-slate-900 hover:bg-black disabled:opacity-50 text-white font-bold flex items-center gap-1.5 text-left transition cursor-pointer"
            >
              <FileDown className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span className="leading-tight flex-1 truncate">
                {viewMode === 'all_grades' ? `Tải ${bundleGradesShortLabel} (.DOC)` : 'Tải file (.DOC)'}
              </span>
              {!isPaidDownloadUnlocked && <Lock className="w-3 h-3 text-amber-300 shrink-0" />}
            </button>

            <button
              type="button"
              onClick={onOpenSemesterBundle}
              className="px-2.5 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-teal-600 hover:from-indigo-700 hover:to-teal-700 text-white font-bold flex items-center gap-1.5 text-left transition cursor-pointer"
            >
              <FolderArchive className="w-3.5 h-3.5 text-amber-200 shrink-0" />
              <span className="leading-tight flex-1">Bộ Học Kỳ / Năm</span>
              {!isSemesterDownloadUnlocked && <Lock className="w-3 h-3 text-amber-200 shrink-0" />}
            </button>

            {onOpenGoogleDrive && (
              <button
                type="button"
                onClick={onOpenGoogleDrive}
                className="px-2.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold flex items-center gap-1.5 text-left transition cursor-pointer"
              >
                <HardDrive className="w-3.5 h-3.5 text-amber-200 shrink-0" />
                <span className="leading-tight flex-1">Google Docs</span>
                {isGuest && <Lock className="w-3 h-3 text-amber-200 shrink-0" />}
              </button>
            )}

            {onOpenWeeklyLibrary && (
              <button
                type="button"
                onClick={onOpenWeeklyLibrary}
                className="px-2.5 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-300 font-bold flex items-center gap-1.5 text-left transition cursor-pointer"
              >
                <FolderArchive className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                <span className="leading-tight flex-1">Thư Viện Tuần</span>
              </button>
            )}

            {onOpenOerPlatformSearch && (
              <button
                type="button"
                onClick={onOpenOerPlatformSearch}
                className="col-span-2 px-2.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-300 font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
              >
                <Compass className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                <span>Tìm Nơi Up Học Liệu Mở</span>
              </button>
            )}
          </div>

          {(viewMode !== 'all_grades' || !isAllFiveBundleSelected) && (
            <button
              type="button"
              onClick={() => onExportWord(true, 'docx')}
              disabled={isExportingWord}
              className="w-full px-3 py-2 rounded-xl bg-slate-700 hover:bg-slate-800 disabled:opacity-50 text-white font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
            >
              <span>+ Tải Cả 5 Khối (.DOCX)</span>
              {!isPaidDownloadUnlocked && <Lock className="w-3 h-3 text-amber-300 shrink-0" />}
            </button>
          )}

          {/* Typography & Image Sizing Controls */}
          <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
            <p className="text-[10.5px] font-extrabold text-slate-500 uppercase tracking-wide">
              Định dạng chữ &amp; Cỡ ảnh A4
            </p>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] font-bold text-slate-500 block mb-1 flex items-center gap-1">
                  <Type className="w-3 h-3" /> Phông chữ
                </label>
                <select
                  value={fontFamily}
                  onChange={(e) => onChangeFontFamily(e.target.value as any)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-2 py-1 text-xs font-semibold"
                >
                  <option value="Times New Roman">Times New Roman</option>
                  <option value="Arial">Arial</option>
                  <option value="Roboto">Roboto</option>
                  <option value="Calibri">Calibri</option>
                </select>
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-500 block mb-1">Cỡ chữ</label>
                <select
                  value={fontSize}
                  onChange={(e) => onChangeFontSize(e.target.value as any)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-2 py-1 text-xs font-semibold"
                >
                  <option value="11pt">11pt (Nhỏ)</option>
                  <option value="12pt">12pt (Chuẩn)</option>
                  <option value="13pt">13pt (Vừa)</option>
                  <option value="14pt">14pt (Lớn)</option>
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-semibold text-slate-600 flex items-center gap-1">
                  <ImageIcon className="w-3.5 h-3.5 text-slate-400" />
                  Cỡ ảnh: <strong className="text-slate-900 tabular-nums">{imageHeight}px</strong>
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onChangeImageHeight(95)}
                    className={`px-1.5 py-0.5 rounded text-[10px] cursor-pointer ${
                      imageHeight === 95 ? 'bg-blue-600 text-white font-bold' : 'bg-white border border-slate-300 text-slate-700'
                    }`}
                  >
                    95
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeImageHeight(120)}
                    className={`px-1.5 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                      imageHeight === 120
                        ? 'bg-emerald-600 text-white'
                        : 'bg-emerald-50 border border-emerald-300 text-emerald-800'
                    }`}
                    title="Kích thước chuẩn in A4/Word (120px)"
                  >
                    ⭐ 120
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeImageHeight(145)}
                    className={`px-1.5 py-0.5 rounded text-[10px] cursor-pointer ${
                      imageHeight === 145 ? 'bg-blue-600 text-white font-bold' : 'bg-white border border-slate-300 text-slate-700'
                    }`}
                  >
                    145
                  </button>
                </div>
              </div>
              <input
                type="range"
                min="65"
                max="180"
                step="5"
                value={imageHeight}
                onChange={(e) => onChangeImageHeight(parseInt(e.target.value, 10))}
                className="w-full accent-blue-600 cursor-pointer"
              />
            </div>

            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer select-none pt-0.5">
              <input
                type="checkbox"
                checked={showImageCaptions}
                onChange={(e) => onChangeShowImageCaptions(e.target.checked)}
                className="rounded text-blue-600 focus:ring-0 cursor-pointer"
              />
              <span>Hiện ghi chú tên hình dưới ảnh</span>
            </label>
          </div>
        </div>
      )}
    </div>
  );

  const panelContent = (
    <>
      {/* 1. AUTO-TUCKED RIGHT-EDGE BUTTONS (Recessed into right edge until hovered, 1-Click Open) */}
      {!isOpen && (
        <>
          {/* Desktop Right-Edge Auto-Tucked Arrow Button */}
          <button
            type="button"
            onClick={onToggleOpen}
            title="Hiện thanh công cụ bên phải (kéo rê tự do, chỉnh sửa không cần cuộn lên đầu trang)"
            aria-label="Hiện thanh công cụ bên phải"
            className="hidden md:flex fixed right-0 top-[148px] z-30 no-print bg-white/90 hover:bg-blue-600 text-slate-700 hover:text-white border border-r-0 border-[var(--season-border-strong)] rounded-l-xl shadow-md px-1.5 py-2.5 flex-col items-center gap-1 translate-x-[calc(100%-16px)] hover:translate-x-0 focus-visible:translate-x-0 opacity-65 hover:opacity-100 focus-visible:opacity-100 transition-all duration-200 cursor-pointer group"
          >
            <ChevronLeft className="w-3.5 h-3.5 text-blue-600 group-hover:text-white shrink-0" />
            <Wrench className="w-3.5 h-3.5 text-amber-600 group-hover:text-white shrink-0" />
            <span className="text-[10px] font-extrabold leading-tight text-center">
              Công
              <br />
              cụ
            </span>
          </button>

          {/* Mobile Right-Edge Reopen Arrow Button — Compact & Translucent */}
          <button
            type="button"
            onClick={onToggleOpen}
            title="Hiện thanh công cụ"
            aria-label="Hiện thanh công cụ"
            className="md:hidden fixed right-0 top-[76px] z-30 no-print bg-white/80 active:bg-blue-600 text-slate-700 active:text-white border border-r-0 border-[var(--season-border-strong)] rounded-l-xl shadow-sm px-1.5 py-2 opacity-75 active:opacity-100 flex items-center gap-0.5 backdrop-blur-xs"
          >
            <ChevronLeft className="w-3.5 h-3.5 text-blue-600 shrink-0" />
            <Wrench className="w-3.5 h-3.5 text-amber-600 shrink-0" />
          </button>
        </>
      )}

      {/* 2. DESKTOP FLOATING + DRAGGABLE RIGHT TOOLS PANEL */}
      {isOpen && (
        <aside
          ref={panelRef}
          aria-label="Thanh công cụ bên phải có thể kéo rê"
          style={
            floatingPos
              ? {
                  left: `${floatingPos.x}px`,
                  top: `${floatingPos.y}px`,
                  width: `${PANEL_WIDTH}px`,
                  maxHeight: 'calc(100dvh - 24px)'
                }
              : {
                  right: '16px',
                  top: '84px',
                  width: `${PANEL_WIDTH}px`,
                  maxHeight: 'calc(100dvh - 100px)'
                }
          }
          className={`hidden md:flex fixed z-40 no-print bg-white/98 backdrop-blur-md border border-[var(--season-border-strong)] rounded-2xl shadow-2xl flex-col overflow-hidden ${
            isDragging ? 'ring-2 ring-blue-500 select-none' : ''
          }`}
        >
          {/* Draggable Header Bar */}
          <div
            onPointerDown={handleDragStart}
            title="Nhấn giữ và kéo để di chuyển bảng công cụ tới bất kỳ vị trí nào trên màn hình"
            className={`px-3 py-2.5 border-b border-[var(--season-border)] bg-gradient-to-r from-slate-50 to-blue-50/60 flex items-center justify-between gap-2 shrink-0 ${
              isDragging ? 'cursor-grabbing' : 'cursor-grab'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-7 h-7 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-2xs">
                <Wrench className="w-3.5 h-3.5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1">
                  <p className="text-xs font-extrabold text-slate-900 truncate">Thanh Công Cụ</p>
                  <GripHorizontal className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                </div>
                <p className="text-[10px] text-slate-500 truncate">Kéo rê tự do · Chỉnh mọi nơi</p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {floatingPos && (
                <button
                  type="button"
                  onClick={() => persistPos(null)}
                  title="Neo gọn lại sát cạnh phải màn hình"
                  className="px-2 py-1 rounded-lg border border-slate-300 bg-white hover:bg-blue-50 text-slate-700 hover:text-blue-700 text-[10.5px] font-bold flex items-center gap-1 cursor-pointer"
                >
                  <span>Neo phải</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setIsPinned((prev) => !prev)}
                title={isPinned ? 'Bỏ ghim để bảng tự ẩn khi bấm ra ngoài' : 'Ghim giữ bảng công cụ mở cố định'}
                aria-label={isPinned ? 'Bỏ ghim thanh công cụ' : 'Ghim thanh công cụ'}
                aria-pressed={isPinned}
                className={`px-1.5 py-1 rounded-lg border text-[10.5px] font-bold flex items-center gap-0.5 cursor-pointer transition ${
                  isPinned
                    ? 'bg-blue-600 border-blue-600 text-white'
                    : 'bg-white border-[var(--season-border)] text-slate-600 hover:bg-blue-50 hover:text-blue-700'
                }`}
              >
                <Pin className="w-3 h-3" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsPinned(false);
                  onClose();
                }}
                title="Ẩn thanh công cụ bên phải (1 chạm)"
                aria-label="Ẩn thanh công cụ"
                className="px-2 py-1 rounded-lg border border-[var(--season-border)] bg-white hover:bg-rose-50 text-slate-700 hover:text-rose-700 text-[10.5px] font-bold flex items-center gap-0.5 cursor-pointer"
              >
                <span>Ẩn</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {renderPanelBody()}
        </aside>
      )}

      {/* 3. MOBILE SLIDE-IN RIGHT DRAWER */}
      {isOpen && (
        <div
          className="md:hidden fixed inset-0 z-50 bg-slate-900/50 flex justify-end no-print"
          onClick={onClose}
        >
          <aside
            aria-label="Thanh công cụ trên điện thoại"
            className="w-[300px] max-w-[85vw] h-full bg-white shadow-2xl flex flex-col overflow-hidden pb-safe"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-3.5 py-3 border-b border-[var(--season-border)] flex items-center justify-between gap-2 shrink-0 bg-slate-50">
              <div className="flex items-center gap-2 min-w-0">
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Thu gọn thanh công cụ sang phải"
                  className="min-h-[38px] px-2 rounded-xl border border-slate-300 bg-white active:bg-blue-50 text-blue-700 text-xs font-bold flex items-center gap-0.5 shrink-0"
                >
                  <span>Ẩn</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
                <Wrench className="w-4 h-4 text-blue-600 shrink-0" />
                <p className="text-sm font-extrabold text-slate-900 truncate">Thanh Công Cụ</p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="min-h-[38px] min-w-[38px] rounded-xl bg-slate-100 active:bg-slate-200 text-slate-700 flex items-center justify-center shrink-0"
                aria-label="Đóng"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {renderPanelBody()}
          </aside>
        </div>
      )}
    </>
  );

  if (typeof document !== 'undefined' && document.body) {
    return createPortal(panelContent, document.body);
  }
  return panelContent;
};
