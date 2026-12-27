import React, { useState, useRef, useEffect, useCallback } from 'react';
import { X, GripVertical, EyeOff, Music2 } from 'lucide-react';
import { useSeasonTheme } from '../contexts/SeasonThemeContext';
import { useLanguage } from '../contexts/LanguageContext';
import { SOUND_TRACKS } from '../utils/ambientSoundEngine';

const POS_STORAGE_KEY = 'pe_smartplan_mini_audio_pos_v1';
const HIDDEN_STORAGE_KEY = 'pe_smartplan_mini_audio_hidden_v1';

interface DragPos {
  x: number;
  y: number;
}

const clampPos = (x: number, y: number, elWidth: number, elHeight: number): DragPos => {
  if (typeof window === 'undefined') return { x, y };
  const margin = 8;
  const maxX = Math.max(margin, window.innerWidth - elWidth - margin);
  const maxY = Math.max(margin, window.innerHeight - elHeight - margin);
  return {
    x: Math.min(Math.max(margin, x), maxX),
    y: Math.min(Math.max(margin, y), maxY),
  };
};

/** Draggable & hideable floating bar shown while relaxation audio is actively playing across tabs */
export const FloatingMiniAudioBar: React.FC<{
  onOpenLounge: () => void;
}> = React.memo(({ onOpenLounge }) => {
  const { activeSoundTrack, customTrackTitle, stopSoundTrack } = useSeasonTheme();
  const { isEn, bi } = useLanguage();

  const containerRef = useRef<HTMLDivElement | null>(null);
  const justDraggedRef = useRef<boolean>(false);
  const dragStateRef = useRef<{
    pointerId: number;
    startClientX: number;
    startClientY: number;
    originX: number;
    originY: number;
    moved: boolean;
  } | null>(null);

  const [pos, setPos] = useState<DragPos | null>(() => {
    if (typeof window === 'undefined') return null;
    try {
      const raw = window.localStorage.getItem(POS_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as Partial<DragPos>;
      if (typeof parsed.x === 'number' && typeof parsed.y === 'number') {
        return { x: parsed.x, y: parsed.y };
      }
    } catch {
      // Ignore storage errors
    }
    return null;
  });

  const [isHiddenCompact, setIsHiddenCompact] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.localStorage.getItem(HIDDEN_STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  });

  const [isDragging, setIsDragging] = useState<boolean>(false);

  const toggleCompactHidden = useCallback((next: boolean) => {
    setIsHiddenCompact(next);
    try {
      window.localStorage.setItem(HIDDEN_STORAGE_KEY, next ? '1' : '0');
    } catch {
      // Ignore storage errors
    }
  }, []);

  // Keep custom position clamped inside viewport on window resize or compact/expanded switch
  useEffect(() => {
    if (!pos || !activeSoundTrack) return;
    const syncBounds = () => {
      const rect = containerRef.current?.getBoundingClientRect();
      const w = rect?.width || (isHiddenCompact ? 48 : 280);
      const h = rect?.height || (isHiddenCompact ? 48 : 56);
      setPos((prev) => {
        if (!prev) return prev;
        const clamped = clampPos(prev.x, prev.y, w, h);
        if (clamped.x === prev.x && clamped.y === prev.y) return prev;
        return clamped;
      });
    };
    syncBounds();
    window.addEventListener('resize', syncBounds);
    return () => window.removeEventListener('resize', syncBounds);
  }, [pos !== null, isHiddenCompact, activeSoundTrack]);

  if (!activeSoundTrack) return null;

  const meta = SOUND_TRACKS.find((t) => t.id === activeSoundTrack);
  const displayTitle =
    activeSoundTrack === 'custom_file' && customTrackTitle
      ? customTrackTitle
      : (isEn ? meta?.titleEn : meta?.title) || bi('Nhạc nền thư giãn', 'Focus Background Music');

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // Allow dragging anywhere except explicit action buttons (close/hide/stop)
    const target = e.target as HTMLElement;
    if (target.closest('button[data-no-drag="true"]')) return;

    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();

    dragStateRef.current = {
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      originX: rect.left,
      originY: rect.top,
      moved: false,
    };
    try {
      el.setPointerCapture(e.pointerId);
    } catch {
      // Ignore capture errors
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;

    const dx = e.clientX - drag.startClientX;
    const dy = e.clientY - drag.startClientY;
    if (!drag.moved && Math.hypot(dx, dy) < 5) return;

    if (!drag.moved) {
      drag.moved = true;
      setIsDragging(true);
    }

    const rect = containerRef.current?.getBoundingClientRect();
    const w = rect?.width || (isHiddenCompact ? 48 : 280);
    const h = rect?.height || (isHiddenCompact ? 48 : 56);
    const nextPos = clampPos(drag.originX + dx, drag.originY + dy, w, h);
    setPos(nextPos);
  };

  const handlePointerUpOrCancel = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;

    const wasDragged = drag.moved;
    dragStateRef.current = null;
    setIsDragging(false);

    try {
      containerRef.current?.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore
    }

    if (wasDragged) {
      justDraggedRef.current = true;
      window.setTimeout(() => {
        justDraggedRef.current = false;
      }, 120);
      const rect = containerRef.current?.getBoundingClientRect();
      if (rect) {
        const finalPos = clampPos(rect.left, rect.top, rect.width, rect.height);
        setPos(finalPos);
        try {
          window.localStorage.setItem(POS_STORAGE_KEY, JSON.stringify(finalPos));
        } catch {
          // Ignore storage errors
        }
      }
    }
  };

  const positionStyle: React.CSSProperties | undefined = pos
    ? { left: `${pos.x}px`, top: `${pos.y}px`, bottom: 'auto', right: 'auto' }
    : undefined;

  if (isHiddenCompact) {
    return (
      <div
        ref={containerRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUpOrCancel}
        onPointerCancel={handlePointerUpOrCancel}
        style={positionStyle}
        className={`fixed z-40 no-print select-none touch-none ${
          pos ? '' : 'bottom-[76px] md:bottom-5 left-3 md:left-5'
        } ${isDragging ? 'cursor-grabbing scale-105' : 'cursor-grab'}`}
      >
        <div className="bg-slate-900/95 text-white border border-slate-700/80 backdrop-blur-md rounded-full shadow-xl p-1.5 flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              if (justDraggedRef.current) {
                justDraggedRef.current = false;
                return;
              }
              toggleCompactHidden(false);
            }}
            className="relative w-9 h-9 rounded-full overflow-hidden flex items-center justify-center bg-emerald-600 text-white shrink-0 cursor-pointer hover:brightness-110 transition"
            title={bi(
              `Đang phát: ${displayTitle} — Bấm để hiện thanh nhạc hoặc kéo di chuyển`,
              `Playing: ${displayTitle} — Click to restore or drag to move`
            )}
            aria-label={bi('Hiện thanh phát nhạc', 'Show music bar')}
          >
            {meta?.coverImage ? (
              <>
                <img
                  src={meta.coverImage}
                  alt={displayTitle}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <span className="absolute inset-0 bg-slate-950/35 flex items-center justify-center">
                  <span className="flex items-end gap-0.5 h-3">
                    <span className="w-0.5 h-3 bg-emerald-300 rounded-full audio-eq-bar" />
                    <span
                      className="w-0.5 h-2 bg-white rounded-full audio-eq-bar"
                      style={{ animationDelay: '0.18s' }}
                    />
                    <span
                      className="w-0.5 h-3 bg-emerald-300 rounded-full audio-eq-bar"
                      style={{ animationDelay: '0.36s' }}
                    />
                  </span>
                </span>
              </>
            ) : (
              <Music2 className="w-4 h-4" />
            )}
          </button>
          <button
            type="button"
            data-no-drag="true"
            onClick={stopSoundTrack}
            className="w-7 h-7 rounded-full bg-white/15 hover:bg-rose-500/80 text-white flex items-center justify-center shrink-0 cursor-pointer transition"
            title={bi('Tắt nhạc nền', 'Stop music')}
            aria-label={bi('Tắt nhạc nền', 'Stop music')}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUpOrCancel}
      onPointerCancel={handlePointerUpOrCancel}
      style={positionStyle}
      className={`fixed z-40 no-print select-none touch-none ${
        pos ? '' : 'bottom-[76px] md:bottom-5 left-3 md:left-5'
      } ${isDragging ? 'cursor-grabbing opacity-95' : 'cursor-grab'}`}
    >
      <div className="bg-slate-900/95 text-white border border-slate-700/80 backdrop-blur-md rounded-2xl shadow-xl px-2.5 py-2 flex items-center gap-2.5">
        <div
          className="text-slate-400 hover:text-white flex items-center justify-center shrink-0"
          title={bi('Kéo để di chuyển thanh nhạc đến vị trí bất kỳ', 'Drag to move music bar anywhere')}
        >
          <GripVertical className="w-4 h-4" />
        </div>

        {meta?.coverImage ? (
          <div className="w-9 h-9 rounded-xl overflow-hidden border border-white/20 shrink-0 bg-slate-800 pointer-events-none">
            <img
              src={meta.coverImage}
              alt={displayTitle}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        ) : null}

        <div className="flex items-end gap-0.5 h-4 shrink-0 pointer-events-none">
          <span className="w-1 h-4 bg-emerald-400 rounded-full audio-eq-bar" />
          <span
            className="w-1 h-3 bg-emerald-300 rounded-full audio-eq-bar"
            style={{ animationDelay: '0.18s' }}
          />
          <span
            className="w-1 h-4 bg-emerald-400 rounded-full audio-eq-bar"
            style={{ animationDelay: '0.36s' }}
          />
        </div>

        <button
          type="button"
          onClick={() => {
            if (justDraggedRef.current) {
              justDraggedRef.current = false;
              return;
            }
            onOpenLounge();
          }}
          className="text-left min-w-0 cursor-pointer hover:opacity-90"
        >
          <p className="text-xs font-extrabold leading-tight max-w-[165px] truncate">
            {displayTitle}
          </p>
          <p className="text-[10.5px] text-white/75 leading-tight">
            {bi('Kéo di chuyển · Bấm mở Góc Giải Trí', 'Drag to move · Click for Lounge')}
          </p>
        </button>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            data-no-drag="true"
            onClick={() => toggleCompactHidden(true)}
            className="min-h-[30px] min-w-[30px] rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 hover:text-white flex items-center justify-center cursor-pointer transition"
            title={bi('Thu gọn / Ẩn thanh nhạc (vẫn phát nhạc)', 'Minimize / Hide bar (keep playing)')}
            aria-label={bi('Thu gọn thanh nhạc', 'Minimize music bar')}
          >
            <EyeOff className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            data-no-drag="true"
            onClick={stopSoundTrack}
            className="min-h-[30px] min-w-[30px] rounded-xl bg-white/15 hover:bg-rose-500/80 text-white flex items-center justify-center cursor-pointer transition"
            title={bi('Tắt nhạc nền', 'Stop music')}
            aria-label={bi('Tắt nhạc nền', 'Stop music')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
});
FloatingMiniAudioBar.displayName = 'FloatingMiniAudioBar';
