import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ListOrdered,
  ChevronLeft,
  ChevronRight,
  GripHorizontal,
  X,
  Save,
  CheckCircle2,
  Eye,
  Edit3,
  Check,
  Plus,
  Pin,
  ArrowUp,
  ArrowDown,
  Lock,
  Compass,
  Wrench,
  Wand2,
  Layers,
  Sparkles,
  ShieldCheck,
  BookOpen,
  FileCheck,
  FolderArchive,
  History,
  PlusCircle,
  RefreshCw
} from 'lucide-react';
import type { LessonRow } from '../types/gdtc';
import { sanitizeInlineImageTagsInText } from '../utils/inlineImageHelper';

export interface Tab5FloatingNavigatorProps {
  isOpen: boolean;
  activeTab: 'nav' | 'tools';
  onChangeTab: (tab: 'nav' | 'tools') => void;
  onToggleOpen: () => void;
  onClose: () => void;
  week: number;
  grade: number;
  lessonNum: number;
  lessonRows: LessonRow[];
  isEditMode: boolean;
  isGuest: boolean;
  justSavedFeedback: boolean;
  isAiGenerating: boolean;
  sgkPage?: number;
  versionsCount: number;
  auditScore: number;
  auditIs100Percent: boolean;
  onToggleEditMode: () => void;
  onQuickSave: () => void;
  onSwitchToExport: () => void;
  onAddRow: () => void;
  onJumpToActivity: (idx: number) => void;
  onJumpToTop: () => void;
  onJumpToBottom: () => void;
  // Tool handlers
  onAutoGenerateFromMaster: () => void;
  onSplitAndBalanceRows: () => void;
  onAutoScanLibraryAndAttach: () => void;
  onAiRefine: () => void;
  onAuditAndFixPedagogicalRules: () => void;
  onAutoNormalize100Percent?: () => void;
  onInsertOfficialIntegration: () => void;
  onNavigateToScan?: () => void;
  onOpenSgvModal: () => void;
  onOpenBindingManager: () => void;
  onOpenWeeklyLibrary?: () => void;
  onOpenImport?: () => void;
  onSwitchToMasterTemplate: () => void;
  onSaveNewVersion?: () => void;
  onOpenVersionModal: () => void;
}

interface FloatingPos {
  x: number;
  y: number;
}

const POS_STORAGE_KEY = 'gdtc_tab5_nav_pos';
const PANEL_WIDTH = 304;

function extractActivitySummary(row: LessonRow, idx: number): { label: string; mediaCount: number; lvdText: string } {
  const cleaned = sanitizeInlineImageTagsInText(row.content || '')
    .replace(/\r/g, '')
    .split('\n')
    .map((line) => line.replace(/^[-•*]\s*/, '').trim())
    .filter(Boolean);

  let label = cleaned[0] || `Hoạt động ${idx + 1}`;
  if (/^\d+(\.\d+)?\.?$/.test(label) && cleaned[1]) {
    label = `${label} ${cleaned[1]}`;
  } else if (label.length < 18 && cleaned[1] && !/^[A-ZÀ-Ỹ\s\d.]+$/.test(label)) {
    label = `${label} — ${cleaned[1]}`;
  }

  const contentImgsCount =
    row.contentImages && row.contentImages.length > 0
      ? row.contentImages.filter((im) => Boolean(im?.url?.trim())).length
      : row.contentImgUrl?.trim()
      ? 1
      : 0;
  const gvImgsCount =
    row.gvImages && row.gvImages.length > 0
      ? row.gvImages.filter((im) => Boolean(im?.url?.trim())).length
      : row.gvImgUrl?.trim()
      ? 1
      : 0;
  const hsImgsCount =
    row.hsImages && row.hsImages.length > 0
      ? row.hsImages.filter((im) => Boolean(im?.url?.trim())).length
      : row.hsImgUrl?.trim()
      ? 1
      : 0;

  const lvdText = (row.lvd || '').replace(/\s*\n+\s*/g, ' · ').trim();

  return {
    label,
    mediaCount: contentImgsCount + gvImgsCount + hsImgsCount,
    lvdText
  };
}

export const Tab5FloatingNavigator: React.FC<Tab5FloatingNavigatorProps> = ({
  isOpen,
  activeTab,
  onChangeTab,
  onToggleOpen,
  onClose,
  week,
  grade,
  lessonNum,
  lessonRows,
  isEditMode,
  isGuest,
  justSavedFeedback,
  isAiGenerating,
  sgkPage,
  versionsCount,
  auditScore,
  auditIs100Percent,
  onToggleEditMode,
  onQuickSave,
  onSwitchToExport,
  onAddRow,
  onJumpToActivity,
  onJumpToTop,
  onJumpToBottom,
  onAutoGenerateFromMaster,
  onSplitAndBalanceRows,
  onAutoScanLibraryAndAttach,
  onAiRefine,
  onAuditAndFixPedagogicalRules,
  onAutoNormalize100Percent,
  onInsertOfficialIntegration,
  onNavigateToScan,
  onOpenSgvModal,
  onOpenBindingManager,
  onOpenWeeklyLibrary,
  onOpenImport,
  onSwitchToMasterTemplate,
  onSaveNewVersion,
  onOpenVersionModal
}) => {
  const [activeActivityIdx, setActiveActivityIdx] = useState<number>(0);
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
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [isPinned, setIsPinned] = useState<boolean>(false);

  const panelRef = useRef<HTMLDivElement | null>(null);
  const dragMetaRef = useRef<{
    startPointerX: number;
    startPointerY: number;
    originX: number;
    originY: number;
  } | null>(null);

  const activityItems = useMemo(
    () => lessonRows.map((row, idx) => ({ idx, ...extractActivitySummary(row, idx) })),
    [lessonRows]
  );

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

  // Track currently visible Activity while scrolling on mobile or desktop
  useEffect(() => {
    if (lessonRows.length === 0) return;
    let rafId = 0;

    const updateActiveFromScroll = () => {
      rafId = 0;
      const nodes = Array.from(
        document.querySelectorAll<HTMLElement>('[data-tab5-activity-idx]')
      ).filter((el) => el.getClientRects().length > 0);

      if (nodes.length === 0) return;

      const anchorY = 165;
      let bestIdx = 0;
      let bestPassedIdx = -1;

      for (const el of nodes) {
        const idxAttr = el.getAttribute('data-tab5-activity-idx');
        const idx = idxAttr ? parseInt(idxAttr, 10) : NaN;
        if (Number.isNaN(idx)) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= anchorY) {
          bestPassedIdx = idx;
        }
        if (rect.top <= anchorY && rect.bottom >= anchorY) {
          bestIdx = idx;
          bestPassedIdx = idx;
          break;
        }
      }

      const resolved = bestPassedIdx >= 0 ? bestPassedIdx : bestIdx;
      setActiveActivityIdx((prev) => (prev === resolved ? prev : resolved));
    };

    const scheduleUpdate = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(updateActiveFromScroll);
    };

    updateActiveFromScroll();
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
    };
  }, [lessonRows.length]);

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

  const handleSelectActivity = (idx: number, closeOnMobile: boolean) => {
    setActiveActivityIdx(idx);
    onJumpToActivity(idx);
    if (closeOnMobile || !isPinned) {
      onClose();
    }
  };

  const runTool = (fn: () => void, isMobileDrawer: boolean) => {
    if (isMobileDrawer) onClose();
    fn();
  };

  const renderPanelContent = (isMobileDrawer: boolean) => (
    <>
      {/* Sticky Top Action Bar inside Floating Panel */}
      <div className="p-2.5 border-b border-[var(--season-border)] bg-slate-50/95 space-y-1.5 shrink-0">
        <button
          type="button"
          onClick={onQuickSave}
          className={`w-full min-h-[40px] px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition shadow-xs cursor-pointer ${
            justSavedFeedback
              ? 'bg-emerald-600 text-white'
              : 'bg-indigo-600 hover:bg-indigo-700 text-white'
          }`}
          title="Lưu ngay mọi thay đổi và đồng bộ làm bản cuối sang Tab 6"
        >
          {justSavedFeedback ? (
            <>
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span className="whitespace-nowrap">Đã Lưu &amp; Đồng Bộ Tab 6</span>
            </>
          ) : (
            <>
              <Save className="w-4 h-4 shrink-0" />
              <span className="whitespace-nowrap">Lưu &amp; Đồng Bộ Tab 6</span>
              {isGuest && <Lock className="w-3 h-3 text-amber-200 shrink-0" />}
            </>
          )}
        </button>

        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => runTool(onSwitchToExport, isMobileDrawer)}
            className="min-h-[36px] px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer whitespace-nowrap"
          >
            <Eye className="w-3.5 h-3.5 shrink-0" />
            <span>Xem &amp; In</span>
          </button>

          <button
            type="button"
            onClick={onToggleEditMode}
            className={`min-h-[36px] px-2.5 py-1.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer whitespace-nowrap ${
              isEditMode
                ? 'bg-amber-500 hover:bg-amber-600 text-white'
                : 'bg-white hover:bg-slate-100 text-slate-800 border border-slate-300'
            }`}
          >
            {isEditMode ? <Check className="w-3.5 h-3.5 shrink-0" /> : <Edit3 className="w-3.5 h-3.5 shrink-0" />}
            <span>{isEditMode ? 'Đang Sửa' : 'Bật Sửa'}</span>
            {!isEditMode && isGuest && <Lock className="w-3 h-3 text-amber-500 shrink-0" />}
          </button>
        </div>

        {/* 2-Tab Switcher: Mục lục Hoạt động | Công cụ Sinh GA */}
        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-200/75 text-[11px] pt-1">
          <button
            type="button"
            onClick={() => onChangeTab('nav')}
            className={`min-h-[32px] px-2 py-1 rounded-lg font-bold flex items-center justify-center gap-1.5 transition cursor-pointer whitespace-nowrap ${
              activeTab === 'nav' ? 'bg-white text-indigo-700 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ListOrdered className="w-3.5 h-3.5 shrink-0" />
            <span className="tabular-nums">Mục lục ({activityItems.length})</span>
          </button>

          <button
            type="button"
            onClick={() => onChangeTab('tools')}
            className={`min-h-[32px] px-2 py-1 rounded-lg font-bold flex items-center justify-center gap-1.5 transition cursor-pointer whitespace-nowrap ${
              activeTab === 'tools' ? 'bg-white text-blue-700 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Wrench className="w-3.5 h-3.5 shrink-0" />
            <span>Công cụ &amp; Mẫu</span>
          </button>
        </div>
      </div>

      {/* TAB 1: MỤC LỤC HOẠT ĐỘNG */}
      {activeTab === 'nav' ? (
        <div className="flex-1 overflow-y-auto px-2.5 py-2.5 space-y-1.5">
          <div className="grid grid-cols-3 gap-1.5 pb-1">
            <button
              type="button"
              onClick={onAddRow}
              className="min-h-[34px] px-2 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 text-[11px] font-bold flex items-center justify-center gap-1 transition cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5 shrink-0" />
              <span>Thêm HĐ</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onJumpToTop();
                if (isMobileDrawer) onClose();
              }}
              className="min-h-[34px] px-2 py-1 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-[11px] font-bold flex items-center justify-center gap-1 transition cursor-pointer whitespace-nowrap"
              title="Cuộn nhanh lên đầu giáo án"
            >
              <ArrowUp className="w-3.5 h-3.5 shrink-0" />
              <span>Đầu</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onJumpToBottom();
                if (isMobileDrawer) onClose();
              }}
              className="min-h-[34px] px-2 py-1 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-[11px] font-bold flex items-center justify-center gap-1 transition cursor-pointer whitespace-nowrap"
              title="Cuộn nhanh xuống cuối giáo án"
            >
              <ArrowDown className="w-3.5 h-3.5 shrink-0" />
              <span>Cuối</span>
            </button>
          </div>

          <div className="flex items-center justify-between px-1 pb-0.5">
            <span className="text-[11px] font-extrabold text-slate-600 flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              <span>Nhảy nhanh Hoạt động</span>
            </span>
            <span className="text-[11px] font-bold text-slate-500 tabular-nums">
              HĐ {Math.min(activeActivityIdx + 1, Math.max(1, activityItems.length))}/{activityItems.length}
            </span>
          </div>

          {activityItems.map((item) => {
            const isCurrent = item.idx === activeActivityIdx;
            return (
              <button
                key={`nav_act_${item.idx}`}
                type="button"
                onClick={() => handleSelectActivity(item.idx, isMobileDrawer)}
                className={`w-full min-h-[44px] px-2.5 py-2 rounded-xl border text-left flex items-start gap-2.5 transition cursor-pointer ${
                  isCurrent
                    ? 'bg-blue-50 border-blue-400 text-slate-900 shadow-2xs'
                    : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-700'
                }`}
              >
                <span
                  className={`w-6 h-6 rounded-lg text-[11px] font-extrabold flex items-center justify-center shrink-0 mt-0.5 tabular-nums ${
                    isCurrent ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {item.idx + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className={`text-xs leading-snug line-clamp-2 ${isCurrent ? 'font-bold text-blue-950' : 'font-semibold text-slate-800'}`}>
                    {item.label}
                  </p>
                  {(item.lvdText || item.mediaCount > 0) && (
                    <div className="flex items-center gap-1.5 text-[10.5px] text-slate-500 mt-0.5 tabular-nums truncate">
                      {item.lvdText && <span className="truncate">{item.lvdText}</span>}
                      {item.lvdText && item.mediaCount > 0 && <span aria-hidden="true">·</span>}
                      {item.mediaCount > 0 && <span>{item.mediaCount} ảnh/sơ đồ</span>}
                    </div>
                  )}
                </div>
                <ChevronRight className={`w-3.5 h-3.5 shrink-0 mt-1 ${isCurrent ? 'text-blue-600' : 'text-slate-300'}`} />
              </button>
            );
          })}
        </div>
      ) : (
        /* TAB 2: CÔNG CỤ SINH GIÁO ÁN, SGK, SGV & MẪU */
        <div className="flex-1 overflow-y-auto px-2.5 py-2.5 space-y-3 text-xs">
          {/* Group 1: Sinh & Xử lý giáo án */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between px-0.5">
              <p className="text-[10.5px] font-extrabold text-slate-500 uppercase tracking-wide">
                Sinh &amp; Xử lý bài dạy
              </p>
              <span
                className={`text-[10.5px] font-bold tabular-nums ${
                  auditIs100Percent ? 'text-emerald-700' : 'text-amber-700'
                }`}
              >
                {auditIs100Percent ? '✓ 100% SGK' : `SGK: ${auditScore}%`}
              </span>
            </div>

            {!auditIs100Percent && onAutoNormalize100Percent && (
              <button
                type="button"
                onClick={() => runTool(onAutoNormalize100Percent, isMobileDrawer)}
                className="w-full min-h-[38px] px-3 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold flex items-center justify-between gap-2 transition cursor-pointer"
              >
                <span className="flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-200 shrink-0" />
                  <span>Chuẩn hóa Khớp 100% SGK</span>
                </span>
                {isGuest && <Lock className="w-3 h-3 text-amber-200 shrink-0" />}
              </button>
            )}

            <button
              type="button"
              onClick={() => runTool(onAutoGenerateFromMaster, isMobileDrawer)}
              className="w-full min-h-[38px] px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold flex items-center gap-2 transition cursor-pointer"
            >
              <Wand2 className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span className="flex-1 text-left">Sinh Giáo Án Chuẩn</span>
            </button>

            <button
              type="button"
              onClick={() => runTool(onSplitAndBalanceRows, isMobileDrawer)}
              className="w-full min-h-[38px] px-3 py-2 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white font-bold flex items-center justify-between gap-2 transition cursor-pointer"
            >
              <span className="flex items-center gap-2 min-w-0">
                <Layers className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                <span className="truncate">Tách 3.1, 3.2, 3.3 &amp; Cân ô</span>
              </span>
              {isGuest && <Lock className="w-3 h-3 text-amber-200 shrink-0" />}
            </button>

            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => runTool(onAutoScanLibraryAndAttach, isMobileDrawer)}
                className="min-h-[38px] px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center gap-1.5 text-left transition cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-200 shrink-0" />
                <span className="leading-tight flex-1">Quét gắn ảnh</span>
                {isGuest && <Lock className="w-3 h-3 text-amber-200 shrink-0" />}
              </button>

              <button
                type="button"
                onClick={() => runTool(onAiRefine, isMobileDrawer)}
                disabled={isAiGenerating}
                className="min-h-[38px] px-2.5 py-1.5 rounded-xl bg-purple-50 hover:bg-purple-100 disabled:opacity-50 text-purple-800 border border-purple-200 font-bold flex items-center gap-1.5 text-left transition cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                <span className="leading-tight flex-1">{isAiGenerating ? 'AI xử lý...' : 'Gemini AI'}</span>
                {isGuest && <Lock className="w-3 h-3 text-amber-600 shrink-0" />}
              </button>

              <button
                type="button"
                onClick={() => runTool(onAuditAndFixPedagogicalRules, isMobileDrawer)}
                className="min-h-[38px] px-2.5 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 font-bold flex items-center gap-1.5 text-left transition cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span className="leading-tight flex-1">Rà soát SP</span>
                {isGuest && <Lock className="w-3 h-3 text-amber-600 shrink-0" />}
              </button>

              <button
                type="button"
                onClick={() => runTool(onSplitAndBalanceRows, isMobileDrawer)}
                className="min-h-[38px] px-2.5 py-1.5 rounded-xl bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 font-bold flex items-center gap-1.5 text-left transition cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                <span className="leading-tight flex-1">Đồng bộ 1:1</span>
                {isGuest && <Lock className="w-3 h-3 text-amber-500 shrink-0" />}
              </button>
            </div>

            <button
              type="button"
              onClick={() => runTool(onInsertOfficialIntegration, isMobileDrawer)}
              className="w-full min-h-[36px] px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-900 border border-indigo-200 font-bold flex items-center gap-1.5 transition cursor-pointer"
            >
              <PlusCircle className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
              <span className="truncate">Chèn Tích hợp chuẩn vào bảng (III)</span>
            </button>
          </div>

          {/* Group 2: SGK, SGV & Kho Mẫu */}
          <div className="space-y-1.5 pt-2 border-t border-slate-100">
            <p className="text-[10.5px] font-extrabold text-slate-500 uppercase tracking-wide px-0.5">
              SGK, SGV, Kho Ảnh &amp; Mẫu
            </p>

            <div className="grid grid-cols-2 gap-1.5">
              {onNavigateToScan && (
                <button
                  type="button"
                  onClick={() => runTool(onNavigateToScan, isMobileDrawer)}
                  className="min-h-[38px] px-2.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold flex items-center gap-1.5 text-left transition cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5 text-white shrink-0" />
                  <span className="leading-tight flex-1 tabular-nums">SGK (Tr.{sgkPage ?? 1})</span>
                  {isGuest && <Lock className="w-3 h-3 text-amber-200 shrink-0" />}
                </button>
              )}

              <button
                type="button"
                onClick={() => runTool(onOpenSgvModal, isMobileDrawer)}
                className="min-h-[38px] px-2.5 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold flex items-center gap-1.5 text-left transition cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5 text-teal-100 shrink-0" />
                <span className="leading-tight flex-1">Sách Giáo Viên</span>
              </button>

              <button
                type="button"
                onClick={() => runTool(onOpenBindingManager, isMobileDrawer)}
                className="min-h-[38px] px-2.5 py-1.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-bold flex items-center gap-1.5 text-left transition cursor-pointer"
              >
                <Pin className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                <span className="leading-tight flex-1">Khớp Ảnh &amp; SĐ</span>
              </button>

              {onOpenWeeklyLibrary && (
                <button
                  type="button"
                  onClick={() => runTool(onOpenWeeklyLibrary, isMobileDrawer)}
                  className="min-h-[38px] px-2.5 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold flex items-center gap-1.5 text-left transition cursor-pointer"
                >
                  <FolderArchive className="w-3.5 h-3.5 text-white shrink-0" />
                  <span className="leading-tight flex-1">Thư Viện Tuần</span>
                </button>
              )}

              {onOpenImport && (
                <button
                  type="button"
                  onClick={() => runTool(onOpenImport, isMobileDrawer)}
                  className="min-h-[38px] px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center gap-1.5 text-left transition cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-200 shrink-0" />
                  <span className="leading-tight flex-1">Nạp Mẫu Mới</span>
                  {isGuest && <Lock className="w-3 h-3 text-amber-200 shrink-0" />}
                </button>
              )}

              <button
                type="button"
                onClick={() => runTool(onSwitchToMasterTemplate, isMobileDrawer)}
                className="min-h-[38px] px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-bold flex items-center gap-1.5 text-left transition cursor-pointer"
              >
                <FileCheck className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                <span className="leading-tight flex-1">Sửa Mẫu Gốc</span>
                {isGuest && <Lock className="w-3 h-3 text-amber-300 shrink-0" />}
              </button>
            </div>
          </div>

          {/* Group 3: Phiên bản & Lịch sử */}
          <div className="space-y-1.5 pt-2 border-t border-slate-100">
            <p className="text-[10.5px] font-extrabold text-slate-500 uppercase tracking-wide px-0.5">
              Phiên bản &amp; Lưu trữ
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {onSaveNewVersion && (
                <button
                  type="button"
                  onClick={() => runTool(onSaveNewVersion, isMobileDrawer)}
                  className="min-h-[36px] px-2.5 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 font-bold flex items-center gap-1.5 text-left transition cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span className="leading-tight flex-1">Lưu bản mới</span>
                  {isGuest && <Lock className="w-3 h-3 text-amber-600 shrink-0" />}
                </button>
              )}

              <button
                type="button"
                onClick={() => runTool(onOpenVersionModal, isMobileDrawer)}
                className="min-h-[36px] px-2.5 py-1.5 rounded-xl bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 font-bold flex items-center gap-1.5 text-left transition cursor-pointer tabular-nums"
              >
                <History className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                <span className="leading-tight flex-1">Lịch sử ({versionsCount})</span>
                {isGuest && <Lock className="w-3 h-3 text-amber-500 shrink-0" />}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );

  const uiContent = (
    <>
      {/* 1. AUTO-TUCKED RIGHT-EDGE HANDLE (Recessed into right edge until hovered, 1-Click Open) */}
      {!isOpen && (
        <>
          {/* Desktop Right-Edge Auto-Tucked Arrow Button */}
          <button
            type="button"
            onClick={onToggleOpen}
            title="Mở bảng Truy cập nhanh Hoạt động & Công cụ Sinh giáo án"
            aria-label="Hiện bảng truy cập nhanh và công cụ"
            className="hidden md:flex fixed right-0 top-[148px] z-30 no-print bg-white/90 hover:bg-indigo-600 text-slate-700 hover:text-white border border-r-0 border-[var(--season-border-strong)] rounded-l-xl shadow-md px-1.5 py-2.5 flex-col items-center gap-1 translate-x-[calc(100%-16px)] hover:translate-x-0 focus-visible:translate-x-0 opacity-65 hover:opacity-100 focus-visible:opacity-100 transition-all duration-200 cursor-pointer group"
          >
            <ChevronLeft className="w-3.5 h-3.5 text-indigo-600 group-hover:text-white shrink-0" />
            <Wrench className="w-3.5 h-3.5 text-blue-600 group-hover:text-white shrink-0" />
            <span className="text-[10px] font-extrabold leading-tight text-center tabular-nums">
              {Math.min(activeActivityIdx + 1, Math.max(1, lessonRows.length))}/{lessonRows.length}
            </span>
          </button>

          {/* Mobile Right-Edge Arrow Button — Compact & Translucent */}
          <button
            type="button"
            onClick={onToggleOpen}
            title="Mở bảng Truy cập nhanh Hoạt động & Công cụ"
            aria-label="Mở truy cập nhanh và công cụ"
            className="md:hidden fixed right-0 top-[76px] z-30 no-print min-h-[36px] bg-white/80 active:bg-indigo-600 text-slate-700 active:text-white border border-r-0 border-[var(--season-border-strong)] rounded-l-xl shadow-sm px-1.5 py-1.5 opacity-75 active:opacity-100 flex items-center gap-0.5 backdrop-blur-xs"
          >
            <ChevronLeft className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
            <span className="text-[10px] font-extrabold tabular-nums whitespace-nowrap">
              {Math.min(activeActivityIdx + 1, Math.max(1, lessonRows.length))}/{lessonRows.length}
            </span>
          </button>
        </>
      )}

      {/* 2. DESKTOP FLOATING + DRAGGABLE RIGHT QUICK-JUMP & TOOLS PANEL */}
      {isOpen && (
        <aside
          ref={panelRef}
          aria-label="Truy cập nhanh hoạt động và công cụ sinh giáo án"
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
            isDragging ? 'ring-2 ring-indigo-500 select-none' : ''
          }`}
        >
          {/* Draggable Header Bar with Collapse Arrow */}
          <div
            onPointerDown={handleDragStart}
            title="Nhấn giữ và kéo để di chuyển bảng tới bất kỳ vị trí nào"
            className={`px-3 py-2.5 border-b border-[var(--season-border)] bg-gradient-to-r from-slate-50 to-indigo-50/70 flex items-center justify-between gap-2 shrink-0 ${
              isDragging ? 'cursor-grabbing' : 'cursor-grab'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-7 h-7 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-2xs">
                <ListOrdered className="w-3.5 h-3.5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1">
                  <p className="text-xs font-extrabold text-slate-900 truncate">Truy Cập &amp; Công Cụ</p>
                  <GripHorizontal className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                </div>
                <p className="text-[10.5px] text-slate-500 truncate tabular-nums">
                  Tuần {week} · Lớp {grade} · Tiết {lessonNum}
                </p>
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
                title={isPinned ? 'Bỏ ghim để bảng tự ẩn khi bấm ra ngoài' : 'Ghim giữ bảng mở cố định'}
                aria-label={isPinned ? 'Bỏ ghim bảng truy cập nhanh' : 'Ghim bảng truy cập nhanh'}
                aria-pressed={isPinned}
                className={`px-1.5 py-1 rounded-lg border text-[10.5px] font-bold flex items-center gap-0.5 cursor-pointer transition ${
                  isPinned
                    ? 'bg-indigo-600 border-indigo-600 text-white'
                    : 'bg-white border-[var(--season-border)] text-slate-600 hover:bg-indigo-50 hover:text-indigo-700'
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
                title="Thu gọn sang cạnh phải (1 chạm)"
                aria-label="Thu gọn truy cập nhanh"
                className="px-2 py-1 rounded-lg border border-[var(--season-border)] bg-white hover:bg-rose-50 text-slate-700 hover:text-rose-700 text-[10.5px] font-bold flex items-center gap-0.5 cursor-pointer"
              >
                <span>Ẩn</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {renderPanelContent(false)}
        </aside>
      )}

      {/* 3. MOBILE SLIDE-IN RIGHT DRAWER (Rendered via Portal above Header & Bottom Bar) */}
      {isOpen && (
        <div
          className="md:hidden fixed inset-0 z-50 bg-slate-900/45 flex justify-end no-print"
          onClick={onClose}
        >
          <aside
            aria-label="Truy cập nhanh và công cụ trên điện thoại"
            className="w-[288px] max-w-[82vw] h-full bg-white shadow-2xl flex flex-col overflow-hidden pb-safe"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-3 py-3 border-b border-[var(--season-border)] flex items-center justify-between gap-2 shrink-0 bg-slate-50">
              <div className="flex items-center gap-2 min-w-0">
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Thu gọn bảng sang phải"
                  title="Ẩn sang cạnh phải"
                  className="min-h-[38px] px-2 rounded-xl border border-slate-300 bg-white active:bg-indigo-50 text-indigo-700 font-bold text-xs flex items-center gap-0.5 shrink-0"
                >
                  <span>Ẩn</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-slate-900 truncate">Truy Cập &amp; Công Cụ</p>
                  <p className="text-[10.5px] text-slate-500 tabular-nums truncate">
                    T.{week} · Lớp {grade} · Tiết {lessonNum}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Đóng"
                className="min-h-[38px] min-w-[38px] rounded-xl bg-slate-100 active:bg-slate-200 text-slate-700 flex items-center justify-center shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {renderPanelContent(true)}
          </aside>
        </div>
      )}
    </>
  );

  if (typeof document !== 'undefined' && document.body) {
    return createPortal(uiContent, document.body);
  }
  return uiContent;
};
