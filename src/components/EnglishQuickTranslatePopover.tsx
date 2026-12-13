import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  ArrowUp,
  Check,
  Copy,
  Eye,
  Languages,
  Loader2,
  Pin,
  PinOff,
  RefreshCw,
  Sparkles,
  X,
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

export const QUICK_TRANSLATE_EVENT = 'pe:quick-translate';

export interface QuickTranslateRequestDetail {
  text: string;
  label?: string;
  from?: 'auto' | 'en' | 'vi';
  to?: 'vi' | 'en';
}

/** Dispatches a global event to open the floating Vietnamese quick-translate popover with any text */
export function requestQuickTranslate(
  text: string,
  options?: { label?: string; from?: 'auto' | 'en' | 'vi'; to?: 'vi' | 'en' }
): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent<QuickTranslateRequestDetail>(QUICK_TRANSLATE_EVENT, {
      detail: {
        text,
        label: options?.label,
        from: options?.from || 'auto',
        to: options?.to || 'vi',
      },
    })
  );
}

/** Instant local glossary fallback for common PE SmartPlan terms when offline */
const LOCAL_PE_GLOSSARY_FALLBACK: Array<[RegExp, string]> = [
  [/\bWarm-up\b/gi, 'Khởi động'],
  [/\bSkill Exploration\b/gi, 'Hình thành kiến thức & Khám phá kỹ năng'],
  [/\bPractice & Games\b/gi, 'Luyện tập & Trò chơi vận động'],
  [/\bCool-down\b/gi, 'Thả lỏng & Hồi tĩnh'],
  [/\bTeacher:/gi, 'Giáo viên:'],
  [/\bStudents:/gi, 'Học sinh:'],
  [/\bDifferentiation:/gi, 'Phân hóa đối tượng:'],
  [/\bInclusive PE:/gi, 'GDTC hòa nhập:'],
  [/\bEmerging:/gi, 'Mới bắt đầu:'],
  [/\bProficient:/gi, 'Thành thạo:'],
  [/\bAdvanced:/gi, 'Nâng cao:'],
  [/\bLearning Objectives\b/gi, 'Mục tiêu bài học'],
  [/\bEquipment Required\b/gi, 'Dụng cụ cần chuẩn bị'],
  [/\bSafety Notes\b/gi, 'Lưu ý an toàn'],
];

function applyLocalGlossaryHint(text: string): string {
  let out = text;
  for (const [re, rep] of LOCAL_PE_GLOSSARY_FALLBACK) {
    out = out.replace(re, rep);
  }
  return out;
}

const clientCache = new Map<string, string>();

async function fetchQuickTranslation(
  text: string,
  from: 'auto' | 'en' | 'vi',
  to: 'vi' | 'en'
): Promise<{ translatedText: string; detectedSource: 'en' | 'vi' }> {
  const cleaned = text.trim().slice(0, 2400);
  const key = `${from}|${to}|${cleaned}`;
  const hit = clientCache.get(key);
  if (hit) {
    return { translatedText: hit, detectedSource: from === 'vi' ? 'vi' : 'en' };
  }

  const resp = await fetch('/api/translate-quick', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: cleaned, from, to }),
  });
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok || !data?.success || !data?.translatedText) {
    throw new Error(data?.error || 'Không thể dịch nhanh lúc này.');
  }
  const translatedText = String(data.translatedText);
  clientCache.set(key, translatedText);
  return {
    translatedText,
    detectedSource: data.detectedSource === 'vi' ? 'vi' : 'en',
  };
}

interface SelectionBubbleState {
  text: string;
  x: number;
  y: number;
}

export const EnglishQuickTranslatePopover: React.FC = () => {
  const { isEn } = useLanguage();

  const [selectionBubble, setSelectionBubble] = useState<SelectionBubbleState | null>(null);
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [isPinned, setIsPinned] = useState<boolean>(false);
  const [showOriginal, setShowOriginal] = useState<boolean>(false);

  const [sourceLang, setSourceLang] = useState<'auto' | 'en' | 'vi'>('auto');
  const [targetLang, setTargetLang] = useState<'vi' | 'en'>('vi');
  const [contextLabel, setContextLabel] = useState<string>('');
  const [sourceText, setSourceText] = useState<string>('');
  const [translatedText, setTranslatedText] = useState<string>('');
  const [quickInput, setQuickInput] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);

  // Draggable popover position (null = centered top-middle on desktop, bottom-sheet style on small mobile)
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const bubbleRef = useRef<HTMLButtonElement | null>(null);
  const reqSeqRef = useRef<number>(0);

  const runTranslate = useCallback(
    async (
      rawText: string,
      opts?: { label?: string; from?: 'auto' | 'en' | 'vi'; to?: 'vi' | 'en' }
    ) => {
      const cleaned = rawText.trim();
      if (!cleaned) return;
      const from = opts?.from ?? sourceLang;
      const to = opts?.to ?? targetLang;
      if (opts?.from) setSourceLang(opts.from);
      if (opts?.to) setTargetLang(opts.to);
      setContextLabel(opts?.label || '');
      setSourceText(cleaned);
      setErrorMsg('');
      setIsOpen(true);
      setSelectionBubble(null);
      setIsLoading(true);

      const seq = ++reqSeqRef.current;
      try {
        const res = await fetchQuickTranslation(cleaned, from, to);
        if (seq !== reqSeqRef.current) return;
        setTranslatedText(res.translatedText);
      } catch (err: any) {
        if (seq !== reqSeqRef.current) return;
        setTranslatedText(applyLocalGlossaryHint(cleaned));
        setErrorMsg(err?.message || 'Đang hiển thị bản dịch nhanh cục bộ.');
      } finally {
        if (seq === reqSeqRef.current) {
          setIsLoading(false);
        }
      }
    },
    [sourceLang, targetLang]
  );

  // Listen for 1-click "Dịch VI" events from English Lesson Planner & A4 Preview
  useEffect(() => {
    const handleEvent = (ev: Event) => {
      const custom = ev as CustomEvent<QuickTranslateRequestDetail>;
      const detail = custom.detail;
      if (!detail?.text) return;
      runTranslate(detail.text, {
        label: detail.label,
        from: detail.from || 'auto',
        to: detail.to || 'vi',
      });
    };
    window.addEventListener(QUICK_TRANSLATE_EVENT, handleEvent);
    return () => window.removeEventListener(QUICK_TRANSLATE_EVENT, handleEvent);
  }, [runTranslate]);

  // Detect highlighted/selected English text anywhere (including inside <textarea> & <input>)
  useEffect(() => {
    if (!isEn) {
      setSelectionBubble(null);
      return;
    }

    let timer: number | null = null;

    const inspectSelection = (mouseX?: number, mouseY?: number) => {
      const activeEl = document.activeElement as HTMLElement | null;
      if (activeEl && popoverRef.current?.contains(activeEl)) {
        setSelectionBubble(null);
        return;
      }

      let selected = '';
      let x = mouseX ?? window.innerWidth / 2;
      let y = mouseY ?? window.innerHeight / 2;

      if (
        activeEl &&
        (activeEl.tagName === 'TEXTAREA' ||
          (activeEl.tagName === 'INPUT' &&
            ['text', 'search', 'url'].includes((activeEl as HTMLInputElement).type)))
      ) {
        const inp = activeEl as HTMLInputElement | HTMLTextAreaElement;
        const start = inp.selectionStart ?? 0;
        const end = inp.selectionEnd ?? 0;
        if (end > start) {
          selected = inp.value.slice(start, end).trim();
          const rect = inp.getBoundingClientRect();
          if (mouseX === undefined || mouseY === undefined) {
            x = rect.left + Math.min(rect.width / 2, 220);
            y = Math.max(70, rect.top + 14);
          }
        }
      }

      if (!selected) {
        const sel = window.getSelection();
        if (sel && sel.rangeCount > 0 && !sel.isCollapsed) {
          const anchorNode = sel.anchorNode;
          if (anchorNode && popoverRef.current?.contains(anchorNode)) {
            setSelectionBubble(null);
            return;
          }
          selected = sel.toString().trim();
          if (selected) {
            const rect = sel.getRangeAt(0).getBoundingClientRect();
            if (rect.width > 0 || rect.height > 0) {
              x = rect.left + rect.width / 2;
              y = Math.max(66, rect.top - 10);
            }
          }
        }
      }

      if (selected.length >= 2) {
        const clampedX = Math.max(95, Math.min(window.innerWidth - 95, x));
        const clampedY = Math.max(64, Math.min(window.innerHeight - 110, y));
        setSelectionBubble({
          text: selected.slice(0, 2400),
          x: clampedX,
          y: clampedY,
        });
      } else {
        setSelectionBubble(null);
      }
    };

    const handleMouseUp = (e: MouseEvent) => {
      if (
        popoverRef.current?.contains(e.target as Node) ||
        bubbleRef.current?.contains(e.target as Node)
      ) {
        return;
      }
      if (timer) window.clearTimeout(timer);
      timer = window.setTimeout(() => inspectSelection(e.clientX, e.clientY - 14), 30);
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.shiftKey || e.ctrlKey || e.metaKey) {
        if (timer) window.clearTimeout(timer);
        timer = window.setTimeout(() => inspectSelection(), 50);
      }
    };

    const handleTouchEnd = () => {
      if (timer) window.clearTimeout(timer);
      timer = window.setTimeout(() => inspectSelection(), 120);
    };

    document.addEventListener('mouseup', handleMouseUp);
    document.addEventListener('keyup', handleKeyUp);
    document.addEventListener('touchend', handleTouchEnd);
    return () => {
      if (timer) window.clearTimeout(timer);
      document.removeEventListener('mouseup', handleMouseUp);
      document.removeEventListener('keyup', handleKeyUp);
      document.removeEventListener('touchend', handleTouchEnd);
    };
  }, [isEn]);

  // Close when clicking outside ONLY if unpinned
  useEffect(() => {
    if (!isOpen || isPinned) return;
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (popoverRef.current?.contains(target) || bubbleRef.current?.contains(target)) return;
      // Don't close if user clicked a "Dịch VI" hint trigger button
      if ((target as HTMLElement)?.closest?.('[data-quick-translate-trigger="true"]')) return;
      setIsOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [isOpen, isPinned]);

  // Close on Escape
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isPinned) setIsOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, isPinned]);

  // Dragging handlers for the floating popover
  const handleDragStart = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!popoverRef.current) return;
    const rect = popoverRef.current.getBoundingClientRect();
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: rect.left,
      origY: rect.top,
    };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handleDragMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current || !popoverRef.current) return;
    const rect = popoverRef.current.getBoundingClientRect();
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    const nextX = Math.max(8, Math.min(window.innerWidth - rect.width - 8, dragRef.current.origX + dx));
    const nextY = Math.max(8, Math.min(window.innerHeight - 100, dragRef.current.origY + dy));
    setPos({ x: nextX, y: nextY });
  };

  const handleDragEnd = () => {
    dragRef.current = null;
  };

  const handleSwapLanguages = () => {
    const nextTarget: 'vi' | 'en' = targetLang === 'vi' ? 'en' : 'vi';
    const nextSource: 'auto' | 'en' | 'vi' = nextTarget === 'vi' ? 'en' : 'vi';
    setSourceLang(nextSource);
    setTargetLang(nextTarget);
    const nextInput = translatedText || sourceText;
    if (nextInput.trim()) {
      runTranslate(nextInput, { label: contextLabel, from: nextSource, to: nextTarget });
    }
  };

  const handleCopyTranslation = async () => {
    const textToCopy = translatedText || sourceText;
    if (!textToCopy) return;
    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  if (!isEn) return null;

  return (
    <>
      {/* 1. Floating Selection Bubble ("Dịch Tiếng Việt") */}
      {selectionBubble && (
        <button
          ref={bubbleRef}
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => runTranslate(selectionBubble.text, { label: 'Đoạn vừa chọn' })}
          style={{
            left: `${selectionBubble.x}px`,
            top: `${selectionBubble.y}px`,
            transform: 'translate(-50%, -100%)',
          }}
          className="no-print fixed z-[95] px-3 py-1.5 rounded-full bg-[#1f2128] hover:bg-slate-900 text-white border border-white/15 shadow-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition animate-in fade-in zoom-in-95 duration-150 whitespace-nowrap"
        >
          <Languages className="w-3.5 h-3.5 text-sky-400" />
          <span>Dịch Tiếng Việt</span>
        </button>
      )}

      {/* 2. Subtle Bottom-Right Quick Translator Launcher in English Mode */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          title="Mở bảng dịch nhanh & gợi ý Tiếng Việt khi xem bản Tiếng Anh"
          className="no-print fixed right-4 bottom-20 z-[85] h-10 px-3.5 rounded-full bg-[#1f2128]/95 hover:bg-slate-900 text-white border border-white/15 shadow-lg text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition backdrop-blur-sm"
        >
          <Languages className="w-4 h-4 text-sky-400" />
          <span>Dịch VI</span>
        </button>
      )}

      {/* 3. Floating Translucent Dark Translate Popover (Draggable & Pinnable) */}
      {isOpen && (
        <div
          ref={popoverRef}
          style={
            pos
              ? { left: `${pos.x}px`, top: `${pos.y}px` }
              : {
                  left: '50%',
                  top: 'max(72px, 12vh)',
                  transform: 'translateX(-50%)',
                }
          }
          className="no-print fixed z-[96] w-[calc(100vw-24px)] max-w-[440px] rounded-2xl bg-[#1e2028]/96 backdrop-blur-xl text-slate-100 border border-white/12 shadow-[0_24px_60px_rgba(0,0,0,0.45)] flex flex-col max-h-[78vh] overflow-hidden"
        >
          {/* Draggable Header */}
          <div
            onPointerDown={handleDragStart}
            onPointerMove={handleDragMove}
            onPointerUp={handleDragEnd}
            className="px-4 pt-2.5 pb-2.5 border-b border-white/10 select-none cursor-grab active:cursor-grabbing"
          >
            <div className="w-8 h-1 rounded-full bg-white/25 mx-auto mb-2" />
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-6 h-6 rounded-full bg-indigo-500/25 border border-indigo-400/40 text-indigo-300 flex items-center justify-center shrink-0">
                  <Sparkles className="w-3.5 h-3.5" />
                </div>
                <span className="text-sm font-bold text-white truncate">
                  Translate · Gợi ý Tiếng Việt
                </span>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={() => setIsPinned((p) => !p)}
                  title={isPinned ? 'Bỏ ghim khung dịch' : 'Ghim khung dịch để vừa xem vừa cuộn giáo án'}
                  className={`w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer transition ${
                    isPinned
                      ? 'bg-indigo-500/30 text-indigo-200 border border-indigo-400/40'
                      : 'text-slate-400 hover:text-white hover:bg-white/10'
                  }`}
                >
                  {isPinned ? <Pin className="w-3.5 h-3.5" /> : <PinOff className="w-3.5 h-3.5" />}
                </button>
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={() => {
                    setIsPinned(false);
                    setIsOpen(false);
                  }}
                  aria-label="Đóng khung dịch"
                  className="w-7 h-7 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 flex items-center justify-center cursor-pointer transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Language Selector Bar */}
          <div className="px-4 py-2.5 flex items-center gap-2 border-b border-white/8 bg-white/[0.02]">
            <select
              value={sourceLang}
              onChange={(e) => {
                const next = e.target.value as 'auto' | 'en' | 'vi';
                setSourceLang(next);
                if (sourceText.trim()) {
                  runTranslate(sourceText, { label: contextLabel, from: next, to: targetLang });
                }
              }}
              aria-label="Ngôn ngữ nguồn"
              className="flex-1 h-9 px-3 rounded-xl bg-white/10 border border-white/10 text-xs font-semibold text-slate-100 focus:outline-none focus:border-indigo-400 cursor-pointer"
            >
              <option value="auto" className="bg-slate-900 text-white">
                Auto Detect (Tự nhận diện)
              </option>
              <option value="en" className="bg-slate-900 text-white">
                English
              </option>
              <option value="vi" className="bg-slate-900 text-white">
                Tiếng Việt
              </option>
            </select>

            <button
              type="button"
              onClick={handleSwapLanguages}
              title="Đổi chiều dịch EN ⇄ VI"
              className="w-8 h-8 rounded-lg hover:bg-white/10 text-slate-300 hover:text-white flex items-center justify-center shrink-0 cursor-pointer transition"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
            </button>

            <select
              value={targetLang}
              onChange={(e) => {
                const next = e.target.value as 'vi' | 'en';
                setTargetLang(next);
                if (sourceText.trim()) {
                  runTranslate(sourceText, { label: contextLabel, from: sourceLang, to: next });
                }
              }}
              aria-label="Ngôn ngữ đích"
              className="flex-1 h-9 px-3 rounded-xl bg-white/10 border border-white/10 text-xs font-semibold text-slate-100 focus:outline-none focus:border-indigo-400 cursor-pointer"
            >
              <option value="vi" className="bg-slate-900 text-white">
                Tiếng Việt
              </option>
              <option value="en" className="bg-slate-900 text-white">
                English
              </option>
            </select>
          </div>

          {/* Translation Output Area */}
          <div className="px-4 py-3.5 overflow-y-auto flex-1 space-y-2.5 min-h-[120px]">
            {contextLabel && (
              <div className="text-[11px] font-bold text-sky-300/90 flex items-center justify-between gap-2">
                <span className="truncate">{contextLabel}</span>
                {sourceText && (
                  <button
                    type="button"
                    onClick={() => setShowOriginal((v) => !v)}
                    className="text-[10.5px] font-semibold text-slate-400 hover:text-slate-200 inline-flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <Eye className="w-3 h-3" />
                    <span>{showOriginal ? 'Ẩn bản gốc' : 'Xem bản gốc'}</span>
                  </button>
                )}
              </div>
            )}

            {showOriginal && sourceText && (
              <div className="rounded-xl bg-white/5 border border-white/10 p-2.5 text-[11.5px] text-slate-300 whitespace-pre-line leading-relaxed">
                {sourceText}
              </div>
            )}

            {isLoading ? (
              <div className="py-6 flex items-center justify-center gap-2 text-xs text-slate-300">
                <Loader2 className="w-4 h-4 animate-spin text-sky-400" />
                <span>Đang dịch nhanh sang {targetLang === 'vi' ? 'Tiếng Việt' : 'English'}...</span>
              </div>
            ) : translatedText ? (
              <div className="text-[13px] text-slate-100 whitespace-pre-line leading-relaxed font-normal">
                {translatedText}
              </div>
            ) : (
              <div className="py-4 text-xs text-slate-400 leading-relaxed space-y-1.5">
                <p className="font-semibold text-slate-200">
                  Mẹo xem nhanh bản Tiếng Anh bằng Tiếng Việt:
                </p>
                <p>• Bôi đen bất kỳ dòng tiếng Anh nào trong giáo án rồi bấm <strong>Dịch Tiếng Việt</strong>.</p>
                <p>• Hoặc bấm nút <strong>Dịch VI</strong> ngay trên từng giai đoạn bài dạy (Warm-up, Skill, Games, Cool-down).</p>
                <p>• Hoặc dán/nhập trực tiếp vào ô bên dưới để dịch 0đ không tốn hạn mức AI.</p>
              </div>
            )}

            {errorMsg && (
              <p className="text-[11px] text-amber-300/90">{errorMsg}</p>
            )}
          </div>

          {/* Action Toolbar + Quick Input */}
          <div className="px-4 pt-2 pb-3.5 border-t border-white/10 space-y-2.5 bg-white/[0.02]">
            <div className="flex items-center justify-between gap-2 text-slate-400">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={handleSwapLanguages}
                  title="Đổi chiều dịch"
                  className="w-8 h-8 rounded-lg hover:bg-white/10 hover:text-white flex items-center justify-center cursor-pointer transition"
                >
                  <ArrowLeftRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handleCopyTranslation}
                  disabled={!translatedText}
                  title="Sao chép bản dịch"
                  className="w-8 h-8 rounded-lg hover:bg-white/10 hover:text-white flex items-center justify-center cursor-pointer transition disabled:opacity-40"
                >
                  {copied ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (sourceText.trim()) {
                      clientCache.delete(`${sourceLang}|${targetLang}|${sourceText.trim().slice(0, 2400)}`);
                      runTranslate(sourceText, { label: contextLabel, from: sourceLang, to: targetLang });
                    }
                  }}
                  disabled={!sourceText || isLoading}
                  title="Dịch lại"
                  className="w-8 h-8 rounded-lg hover:bg-white/10 hover:text-white flex items-center justify-center cursor-pointer transition disabled:opacity-40"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
                </button>
              </div>
              <span className="text-[10.5px] text-slate-400">
                {copied ? 'Đã sao chép!' : 'Miễn phí · Không tốn hạn mức AI'}
              </span>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!quickInput.trim()) return;
                runTranslate(quickInput, { label: 'Dịch nhanh trực tiếp' });
                setQuickInput('');
              }}
              className="flex items-center gap-2 rounded-full bg-white/10 border border-white/12 pl-3.5 pr-1.5 py-1 focus-within:border-indigo-400/70"
            >
              <input
                type="text"
                value={quickInput}
                onChange={(e) => setQuickInput(e.target.value)}
                placeholder="Nhập hoặc dán đoạn tiếng Anh để dịch nhanh..."
                className="flex-1 bg-transparent text-xs text-white placeholder:text-slate-400 focus:outline-none min-w-0"
              />
              <button
                type="submit"
                disabled={!quickInput.trim() || isLoading}
                aria-label="Dịch ngay"
                className="w-7 h-7 rounded-full bg-white/15 hover:bg-indigo-500 text-white flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-40 transition"
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
