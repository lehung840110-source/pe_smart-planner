import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ChevronLeft,
  ChevronRight,
  GripHorizontal,
  Pin,
  Wrench,
  X
} from 'lucide-react';

export interface FloatingToolsDrawerRenderCtx {
  isMobileDrawer: boolean;
  closeOnMobile: () => void;
}

export interface FloatingToolsDrawerProps {
  isOpen: boolean;
  onToggleOpen: () => void;
  onClose: () => void;
  storageKeyPrefix: string;
  title: string;
  subtitle?: string;
  badgeText?: string;
  icon?: React.ComponentType<{ className?: string }>;
  edgeLabel?: string;
  widthPx?: number;
  children: (ctx: FloatingToolsDrawerRenderCtx) => React.ReactNode;
}

interface FloatingPos {
  x: number;
  y: number;
}

export function useFloatingToolsOpenState(_storageKey: string, _defaultDesktopOpen = false): [boolean, (next: boolean) => void, () => void] {
  const [isOpen, setIsOpenState] = useState<boolean>(false);

  const setIsOpen = (next: boolean) => {
    setIsOpenState(next);
  };

  const toggle = () => setIsOpenState((prev) => !prev);

  return [isOpen, setIsOpen, toggle];
}

export const FloatingToolsDrawer: React.FC<FloatingToolsDrawerProps> = ({
  isOpen,
  onToggleOpen,
  onClose,
  storageKeyPrefix,
  title,
  subtitle,
  badgeText,
  icon: IconComponent = Wrench,
  edgeLabel = 'Công cụ',
  widthPx = 308,
  children
}) => {
  const posKey = `${storageKeyPrefix}_pos`;
  const [floatingPos, setFloatingPos] = useState<FloatingPos | null>(() => {
    try {
      const raw = localStorage.getItem(posKey);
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
        localStorage.setItem(posKey, JSON.stringify(next));
      } else {
        localStorage.removeItem(posKey);
      }
    } catch {
      // ignore storage errors
    }
  };

  useEffect(() => {
    if (!isOpen || !floatingPos) return;
    const clampToViewport = () => {
      const panelWidth = panelRef.current?.offsetWidth || widthPx;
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
  }, [isOpen, floatingPos, widthPx]);

  useEffect(() => {
    if (!isDragging) return;
    const handlePointerMove = (e: PointerEvent) => {
      if (!dragMetaRef.current) return;
      const dx = e.clientX - dragMetaRef.current.startPointerX;
      const dy = e.clientY - dragMetaRef.current.startPointerY;
      const panelWidth = panelRef.current?.offsetWidth || widthPx;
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
          if (latest) localStorage.setItem(posKey, JSON.stringify(latest));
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
  }, [isDragging, posKey, widthPx]);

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

  const closeOnMobile = () => {
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      onClose();
    }
  };

  const uiContent = (
    <>
      {/* 1. AUTO-TUCKED RIGHT-EDGE HANDLE (Recessed into right edge until hovered, 1-Click Open) */}
      {!isOpen && (
        <>
          <button
            type="button"
            onClick={onToggleOpen}
            title={`Mở ${title} (kéo rê tự do, ẩn/hiện 1 chạm)`}
            aria-label={`Hiện ${title}`}
            className="hidden md:flex fixed right-0 top-[148px] z-30 no-print bg-white/90 hover:bg-blue-600 text-slate-700 hover:text-white border border-r-0 border-[var(--season-border-strong)] rounded-l-xl shadow-md px-1.5 py-2.5 flex-col items-center gap-1 translate-x-[calc(100%-16px)] hover:translate-x-0 focus-visible:translate-x-0 opacity-65 hover:opacity-100 focus-visible:opacity-100 transition-all duration-200 cursor-pointer group"
          >
            <ChevronLeft className="w-3.5 h-3.5 text-blue-600 group-hover:text-white shrink-0" />
            <IconComponent className="w-3.5 h-3.5 text-amber-600 group-hover:text-white shrink-0" />
            <span className="text-[10px] font-extrabold leading-tight text-center whitespace-nowrap">
              {badgeText || edgeLabel}
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleOpen}
            title={`Mở ${title}`}
            aria-label={`Hiện ${title}`}
            className="md:hidden fixed right-0 top-[76px] z-30 no-print min-h-[36px] bg-white/80 active:bg-blue-600 text-slate-700 active:text-white border border-r-0 border-[var(--season-border-strong)] rounded-l-xl shadow-sm px-1.5 py-1.5 opacity-75 active:opacity-100 flex items-center gap-0.5 backdrop-blur-xs"
          >
            <ChevronLeft className="w-3.5 h-3.5 text-blue-600 shrink-0" />
            <IconComponent className="w-3.5 h-3.5 text-amber-600 shrink-0" />
            {badgeText && (
              <span className="text-[10px] font-extrabold tabular-nums whitespace-nowrap">
                {badgeText}
              </span>
            )}
          </button>
        </>
      )}

      {/* 2. DESKTOP FLOATING + DRAGGABLE PANEL */}
      {isOpen && (
        <aside
          ref={panelRef}
          aria-label={title}
          style={
            floatingPos
              ? {
                  left: `${floatingPos.x}px`,
                  top: `${floatingPos.y}px`,
                  width: `${widthPx}px`,
                  maxHeight: 'calc(100dvh - 24px)'
                }
              : {
                  right: '16px',
                  top: '84px',
                  width: `${widthPx}px`,
                  maxHeight: 'calc(100dvh - 100px)'
                }
          }
          className={`hidden md:flex fixed z-40 no-print bg-white/98 backdrop-blur-md border border-[var(--season-border-strong)] rounded-2xl shadow-2xl flex-col overflow-hidden ${
            isDragging ? 'ring-2 ring-blue-500 select-none' : ''
          }`}
        >
          <div
            onPointerDown={handleDragStart}
            title="Nhấn giữ và kéo để di chuyển bảng công cụ tới bất kỳ vị trí nào"
            className={`px-3 py-2.5 border-b border-[var(--season-border)] bg-gradient-to-r from-slate-50 to-blue-50/70 flex items-center justify-between gap-2 shrink-0 ${
              isDragging ? 'cursor-grabbing' : 'cursor-grab'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-7 h-7 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-2xs">
                <IconComponent className="w-3.5 h-3.5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1">
                  <p className="text-xs font-extrabold text-slate-900 truncate">{title}</p>
                  <GripHorizontal className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                </div>
                {subtitle && (
                  <p className="text-[10.5px] text-slate-500 truncate tabular-nums">{subtitle}</p>
                )}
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
                aria-label={isPinned ? `Bỏ ghim ${title}` : `Ghim ${title}`}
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
                title="Thu gọn sang cạnh phải (1 chạm)"
                aria-label={`Ẩn ${title}`}
                className="px-2 py-1 rounded-lg border border-[var(--season-border)] bg-white hover:bg-rose-50 text-slate-700 hover:text-rose-700 text-[10.5px] font-bold flex items-center gap-0.5 cursor-pointer"
              >
                <span>Ẩn</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-3 py-3 space-y-2.5 text-xs">
            {children({ isMobileDrawer: false, closeOnMobile })}
          </div>
        </aside>
      )}

      {/* 3. MOBILE SLIDE-IN RIGHT DRAWER (Portal above Header & BottomBar) */}
      {isOpen && (
        <div
          className="md:hidden fixed inset-0 z-50 bg-slate-900/45 flex justify-end no-print"
          onClick={onClose}
        >
          <aside
            aria-label={title}
            className="w-[292px] max-w-[82vw] h-full bg-white shadow-2xl flex flex-col overflow-hidden pb-safe"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-3 py-3 border-b border-[var(--season-border)] flex items-center justify-between gap-2 shrink-0 bg-slate-50">
              <div className="flex items-center gap-2 min-w-0">
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Thu gọn sang phải"
                  title="Ẩn sang cạnh phải"
                  className="min-h-[38px] px-2 rounded-xl border border-slate-300 bg-white active:bg-blue-50 text-blue-700 font-bold text-xs flex items-center gap-0.5 shrink-0"
                >
                  <span>Ẩn</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-slate-900 truncate">{title}</p>
                  {subtitle && (
                    <p className="text-[10.5px] text-slate-500 truncate tabular-nums">{subtitle}</p>
                  )}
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

            <div className="flex-1 overflow-y-auto px-3 py-3 space-y-2.5 text-xs">
              {children({ isMobileDrawer: true, closeOnMobile })}
            </div>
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
