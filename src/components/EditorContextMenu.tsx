import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  ArrowUpDown,
  Bold,
  Check,
  Clipboard,
  Copy,
  Edit3,
  Eraser,
  Italic,
  Layers,
  List,
  ListOrdered,
  PlusCircle,
  Redo2,
  RotateCcw,
  Scissors,
  Sparkles,
  Trash2,
  Type,
  Underline,
  Undo2
} from 'lucide-react';
import { ScheduleCellStyle } from '../utils/weeklyScheduleMerge';
import { TextCaseMode, applyTextCaseToEditableElement } from '../utils/textCaseHelper';

export interface ScheduleContextMenuPayload {
  kind: 'schedule_table';
  x: number;
  y: number;
  rowIndex: number;
  colIndex: number;
  rowId: string;
  selectionLabel: string;
  selectionCellCount: number;
  selectedRowCount: number;
  canMergeSelection: boolean;
  canMergeDown: boolean;
  canMergeRight: boolean;
  hasMergedInSelection: boolean;
  totalActiveMerges: number;
  isEditMode: boolean;
  canMoveUp: boolean;
  canMoveDown: boolean;
  canUndo: boolean;
  canRedo: boolean;
  hasCopiedCells: boolean;
  isCustomColumn: boolean;
  canInsertColumn: boolean;
  columnLabel: string;
  currentStyle: ScheduleCellStyle;
  editableEl: HTMLTextAreaElement | HTMLInputElement | null;
}

export interface TextEditorContextMenuPayload {
  kind: 'text_editor';
  x: number;
  y: number;
  editableEl: HTMLTextAreaElement | HTMLInputElement;
  hasSelection: boolean;
  selectedLength: number;
}

export type EditorContextMenuState =
  | ScheduleContextMenuPayload
  | TextEditorContextMenuPayload
  | null;

interface EditorContextMenuProps {
  menu: EditorContextMenuState;
  onClose: () => void;
  // Schedule table callbacks
  onMergeSelection?: () => void;
  onQuickMergeDown?: (rowIndex: number, colIndex: number) => void;
  onQuickMergeRight?: (rowIndex: number, colIndex: number) => void;
  onUnmergeSelection?: () => void;
  onAutoMergeSameGrade?: () => void;
  onGroupByGradeAndAutoMerge?: () => void;
  onUnmergeAll?: () => void;
  onApplyCellStyle?: (patch: Partial<ScheduleCellStyle>) => void;
  onClearCellStyle?: () => void;
  onSelectEntireRow?: (rowIndex: number) => void;
  onCopySelection?: () => void;
  onPasteAtSelection?: () => void;
  onUndoSchedule?: () => void;
  onRedoSchedule?: () => void;
  onInsertRowAbove?: (rowId: string) => void;
  onInsertRowBelow?: (rowId: string) => void;
  onMoveRowUp?: (rowId: string) => void;
  onMoveRowDown?: (rowId: string) => void;
  onDeleteRow?: (rowId: string) => void;
  onInsertColLeft?: (colIndex: number) => void;
  onInsertColRight?: (colIndex: number) => void;
  onDeleteCustomCol?: (colIndex: number) => void;
  onToggleEditMode?: () => void;
  onApplyScheduleTextCase?: (mode: TextCaseMode) => void;
  onNotify?: (msg: string) => void;
}

const TEXT_COLORS: Array<{ hex: string; label: string }> = [
  { hex: '#0f172a', label: 'Đen chuẩn' },
  { hex: '#1e3a8a', label: 'Xanh đậm' },
  { hex: '#b91c1c', label: 'Đỏ đô' },
  { hex: '#047857', label: 'Xanh lá' },
  { hex: '#92400e', label: 'Nâu hổ phách' }
];

const BG_COLORS: Array<{ hex: string; label: string }> = [
  { hex: '#ffffff', label: 'Không nền (Trắng)' },
  { hex: '#f1f5f9', label: 'Xám nhạt' },
  { hex: '#fef9c3', label: 'Vàng nhạt' },
  { hex: '#e0f2fe', label: 'Xanh dương nhạt' },
  { hex: '#dcfce7', label: 'Xanh lá nhạt' },
  { hex: '#ffe4e6', label: 'Hồng nhạt' }
];

const FONT_SIZES = [10, 11, 12, 13, 14];
const QUICK_SYMBOLS = ['→', '•', '–', '×', 'm', 'phút', 'lần'];

/**
 * Sets value on a controlled React <textarea> or <input> so React onChange fires immediately.
 */
function dispatchControlledValue(
  el: HTMLTextAreaElement | HTMLInputElement,
  nextValue: string,
  selStart?: number,
  selEnd?: number
) {
  const proto =
    el instanceof HTMLTextAreaElement
      ? window.HTMLTextAreaElement.prototype
      : window.HTMLInputElement.prototype;
  const descriptor = Object.getOwnPropertyDescriptor(proto, 'value');
  if (descriptor?.set) {
    descriptor.set.call(el, nextValue);
  } else {
    el.value = nextValue;
  }
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.focus();
  if (typeof selStart === 'number') {
    const end = typeof selEnd === 'number' ? selEnd : selStart;
    try {
      el.setSelectionRange(selStart, end);
    } catch {
      // ignore inputs that do not support selectionRange
    }
  }
}

function applyListPrefixToEditable(
  el: HTMLTextAreaElement | HTMLInputElement,
  mode: 'dash' | 'plus' | 'number' | 'clean'
) {
  const raw = el.value ?? '';
  const start = el.selectionStart ?? 0;
  const end = el.selectionEnd ?? 0;
  const hasSel = end > start;

  // Expand to full line bounds of selection (or entire field if no selection)
  const blockStart = hasSel ? raw.lastIndexOf('\n', start - 1) + 1 : 0;
  const nextNl = hasSel ? raw.indexOf('\n', end) : -1;
  const blockEnd = hasSel ? (nextNl === -1 ? raw.length : nextNl) : raw.length;

  const target = raw.slice(blockStart, blockEnd);
  let transformed = target;

  if (mode === 'clean') {
    transformed = target
      .split('\n')
      .map((l) => l.replace(/[ \t]+/g, ' ').trim())
      .filter((l, i, arr) => l.length > 0 || (i > 0 && arr[i - 1].length > 0))
      .join('\n')
      .trim();
  } else {
    const lines = target.split('\n');
    const stripPrefix = (line: string) =>
      line.replace(/^\s*(?:[-+•*]\s+|\d+[.)]\s+)/, '');

    if (mode === 'dash') {
      const allHaveDash = lines.every((l) => !l.trim() || /^\s*-\s+/.test(l));
      transformed = lines
        .map((l) => {
          if (!l.trim()) return l;
          return allHaveDash ? l.replace(/^\s*-\s+/, '') : `- ${stripPrefix(l)}`;
        })
        .join('\n');
    } else if (mode === 'plus') {
      const allHavePlus = lines.every((l) => !l.trim() || /^\s*\+\s+/.test(l));
      transformed = lines
        .map((l) => {
          if (!l.trim()) return l;
          return allHavePlus ? l.replace(/^\s*\+\s+/, '') : `+ ${stripPrefix(l)}`;
        })
        .join('\n');
    } else if (mode === 'number') {
      let n = 1;
      transformed = lines
        .map((l) => {
          if (!l.trim()) return l;
          return `${n++}. ${stripPrefix(l)}`;
        })
        .join('\n');
    }
  }

  const nextValue = raw.slice(0, blockStart) + transformed + raw.slice(blockEnd);
  dispatchControlledValue(el, nextValue, blockStart, blockStart + transformed.length);
}

function insertTextAtCursor(el: HTMLTextAreaElement | HTMLInputElement, insertStr: string) {
  const raw = el.value ?? '';
  const start = el.selectionStart ?? raw.length;
  const end = el.selectionEnd ?? raw.length;
  const nextValue = raw.slice(0, start) + insertStr + raw.slice(end);
  const nextCaret = start + insertStr.length;
  dispatchControlledValue(el, nextValue, nextCaret, nextCaret);
}

export const EditorContextMenu: React.FC<EditorContextMenuProps> = ({
  menu,
  onClose,
  onMergeSelection,
  onQuickMergeDown,
  onQuickMergeRight,
  onUnmergeSelection,
  onAutoMergeSameGrade,
  onGroupByGradeAndAutoMerge,
  onUnmergeAll,
  onApplyCellStyle,
  onClearCellStyle,
  onSelectEntireRow,
  onCopySelection,
  onPasteAtSelection,
  onUndoSchedule,
  onRedoSchedule,
  onInsertRowAbove,
  onInsertRowBelow,
  onMoveRowUp,
  onMoveRowDown,
  onDeleteRow,
  onInsertColLeft,
  onInsertColRight,
  onDeleteCustomCol,
  onToggleEditMode,
  onApplyScheduleTextCase,
  onNotify
}) => {
  const menuRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number }>({ left: -9999, top: -9999 });

  useLayoutEffect(() => {
    if (!menu || !menuRef.current) return;
    const rect = menuRef.current.getBoundingClientRect();
    const pad = 10;
    const maxLeft = Math.max(pad, window.innerWidth - rect.width - pad);
    const maxTop = Math.max(pad, window.innerHeight - rect.height - pad);
    setPos({
      left: Math.max(pad, Math.min(menu.x, maxLeft)),
      top: Math.max(pad, Math.min(menu.y, maxTop))
    });
  }, [menu]);

  useEffect(() => {
    if (!menu) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (menuRef.current && menuRef.current.contains(e.target as Node)) return;
      onClose();
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const handleScroll = (e: Event) => {
      if (menuRef.current && menuRef.current.contains(e.target as Node)) return;
      onClose();
    };
    document.addEventListener('mousedown', handlePointerDown, true);
    document.addEventListener('keydown', handleKeyDown, true);
    window.addEventListener('scroll', handleScroll, true);
    window.addEventListener('resize', onClose);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown, true);
      document.removeEventListener('keydown', handleKeyDown, true);
      window.removeEventListener('scroll', handleScroll, true);
      window.removeEventListener('resize', onClose);
    };
  }, [menu, onClose]);

  if (!menu) return null;

  const handleCopyText = async (el: HTMLTextAreaElement | HTMLInputElement, isCut: boolean) => {
    const raw = el.value ?? '';
    const start = el.selectionStart ?? 0;
    const end = el.selectionEnd ?? 0;
    const text = end > start ? raw.slice(start, end) : raw;
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      if (isCut) {
        const nextVal = end > start ? raw.slice(0, start) + raw.slice(end) : '';
        dispatchControlledValue(el, nextVal, end > start ? start : 0);
      }
      onNotify?.(isCut ? '✂️ Đã cắt đoạn văn bản.' : '📋 Đã sao chép đoạn văn bản.');
    } catch {
      onNotify?.('Trình duyệt chặn Clipboard — vui lòng dùng Ctrl+C / Ctrl+X.');
    }
    onClose();
  };

  const handlePasteText = async (el: HTMLTextAreaElement | HTMLInputElement) => {
    try {
      const clip = await navigator.clipboard.readText();
      if (clip) {
        insertTextAtCursor(el, clip);
        onNotify?.('📋 Đã dán nội dung vào vị trí con trỏ.');
      }
    } catch {
      onNotify?.('Trình duyệt chưa cấp quyền đọc Clipboard — vui lòng nhấn Ctrl+V.');
    }
    onClose();
  };

  if (menu.kind === 'schedule_table') {
    const st = menu.currentStyle || {};
    const effectiveAlign = st.align || 'left';
    const effectiveVAlign = st.vAlign || 'top';
    const effectiveSize = st.fontSize || 11;

    return (
      <div
        ref={menuRef}
        data-custom-context-menu="true"
        onMouseDown={(e) => {
          // Preserve highlighted text selection inside editable inputs while clicking menu buttons
          e.preventDefault();
        }}
        onContextMenu={(e) => e.preventDefault()}
        style={{ left: `${pos.left}px`, top: `${pos.top}px` }}
        className="no-print fixed z-[9999] w-[min(308px,calc(100vw-20px))] max-h-[min(88dvh,calc(100dvh-20px))] overflow-y-auto overscroll-contain rounded-xl bg-white/98 backdrop-blur-md border border-slate-200/95 shadow-2xl text-slate-800 text-xs select-none"
      >
        {/* Header Bar + Quick Undo / Redo */}
        <div className="px-2.5 py-2 bg-gradient-to-r from-indigo-600 to-blue-600 text-white flex items-center justify-between gap-1.5">
          <div className="flex items-center gap-1.5 font-bold truncate">
            <Layers className="w-3.5 h-3.5 text-indigo-100 shrink-0" />
            <span className="truncate">{menu.selectionLabel}</span>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              disabled={!menu.canUndo}
              onClick={() => {
                onUndoSchedule?.();
                onClose();
              }}
              className="px-1.5 py-0.5 rounded bg-white/20 hover:bg-white/30 disabled:opacity-35 text-white text-[10.5px] font-bold flex items-center gap-0.5 transition"
              title="Hoàn tác (Ctrl+Z)"
            >
              <Undo2 className="w-3 h-3" />
              <span>Undo</span>
            </button>
            <button
              type="button"
              disabled={!menu.canRedo}
              onClick={() => {
                onRedoSchedule?.();
                onClose();
              }}
              className="px-1.5 py-0.5 rounded bg-white/20 hover:bg-white/30 disabled:opacity-35 text-white text-[10.5px] font-bold flex items-center gap-0.5 transition"
              title="Làm lại (Ctrl+Y)"
            >
              <Redo2 className="w-3 h-3" />
              <span>Redo</span>
            </button>
          </div>
        </div>

        {/* Quick Copy / Paste / Select Row strip */}
        <div className="px-2 py-1.5 border-b border-slate-200 bg-white flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              if (menu.editableEl && (menu.editableEl.selectionEnd ?? 0) > (menu.editableEl.selectionStart ?? 0)) {
                handleCopyText(menu.editableEl, false);
              } else {
                onCopySelection?.();
                onClose();
              }
            }}
            className="flex-1 py-1 px-1.5 rounded-md bg-slate-100 hover:bg-blue-600 hover:text-white text-slate-700 font-bold text-[11px] flex items-center justify-center gap-1 transition"
            title="Sao chép nội dung ô / hàng đang chọn (Ctrl+C)"
          >
            <Copy className="w-3 h-3" />
            <span>Sao chép</span>
          </button>
          <button
            type="button"
            onClick={() => {
              if (menu.editableEl && !menu.hasCopiedCells) {
                handlePasteText(menu.editableEl);
              } else {
                onPasteAtSelection?.();
                onClose();
              }
            }}
            className={`flex-1 py-1 px-1.5 rounded-md font-bold text-[11px] flex items-center justify-center gap-1 transition ${
              menu.hasCopiedCells
                ? 'bg-emerald-50 hover:bg-emerald-600 text-emerald-800 hover:text-white border border-emerald-200'
                : 'bg-slate-100 hover:bg-blue-600 hover:text-white text-slate-700'
            }`}
            title="Dán nội dung đã sao chép vào ô hiện tại (Ctrl+V)"
          >
            <Clipboard className="w-3 h-3" />
            <span>Dán</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onSelectEntireRow?.(menu.rowIndex);
              onClose();
            }}
            className="py-1 px-2 rounded-md bg-indigo-50 hover:bg-indigo-600 hover:text-white text-indigo-800 border border-indigo-200 font-bold text-[11px] whitespace-nowrap transition"
            title="Chọn toàn bộ các cột của dòng này để di chuyển hoặc sao chép"
          >
            Chọn cả hàng
          </button>
        </div>

        {/* 1. WORD-STYLE MINI FORMAT TOOLBAR */}
        <div className="p-2.5 border-b border-slate-200 bg-slate-50/80 space-y-2">
          {/* Row 1: B I U + Horizontal Align + Vertical Align */}
          <div className="flex items-center justify-between gap-1">
            <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white overflow-hidden">
              <button
                type="button"
                onClick={() => onApplyCellStyle?.({ bold: !st.bold })}
                className={`p-1.5 transition ${st.bold ? 'bg-indigo-600 text-white' : 'hover:bg-slate-100 text-slate-700'}`}
                title="In đậm (Bold)"
              >
                <Bold className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onApplyCellStyle?.({ italic: !st.italic })}
                className={`p-1.5 border-l border-slate-200 transition ${st.italic ? 'bg-indigo-600 text-white' : 'hover:bg-slate-100 text-slate-700'}`}
                title="In nghiêng (Italic)"
              >
                <Italic className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onApplyCellStyle?.({ underline: !st.underline })}
                className={`p-1.5 border-l border-slate-200 transition ${st.underline ? 'bg-indigo-600 text-white' : 'hover:bg-slate-100 text-slate-700'}`}
                title="Gạch chân (Underline)"
              >
                <Underline className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white overflow-hidden">
              <button
                type="button"
                onClick={() => onApplyCellStyle?.({ align: 'left' })}
                className={`p-1.5 transition ${effectiveAlign === 'left' && st.align ? 'bg-indigo-600 text-white' : 'hover:bg-slate-100 text-slate-700'}`}
                title="Căn trái"
              >
                <AlignLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onApplyCellStyle?.({ align: 'center' })}
                className={`p-1.5 border-l border-slate-200 transition ${effectiveAlign === 'center' && st.align ? 'bg-indigo-600 text-white' : 'hover:bg-slate-100 text-slate-700'}`}
                title="Căn giữa ngang"
              >
                <AlignCenter className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onApplyCellStyle?.({ align: 'right' })}
                className={`p-1.5 border-l border-slate-200 transition ${effectiveAlign === 'right' && st.align ? 'bg-indigo-600 text-white' : 'hover:bg-slate-100 text-slate-700'}`}
                title="Căn phải"
              >
                <AlignRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white overflow-hidden text-[10px] font-bold">
              {(
                [
                  ['top', 'Trên'],
                  ['middle', 'Giữa'],
                  ['bottom', 'Dưới']
                ] as const
              ).map(([va, label], idx) => (
                <button
                  key={va}
                  type="button"
                  onClick={() => onApplyCellStyle?.({ vAlign: va })}
                  className={`px-1.5 py-1.5 transition ${idx > 0 ? 'border-l border-slate-200' : ''} ${
                    effectiveVAlign === va && st.vAlign
                      ? 'bg-indigo-600 text-white'
                      : 'hover:bg-slate-100 text-slate-700'
                  }`}
                  title={`Căn dọc: ${label} ô`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Row 2: Font Size + Text Case quick switch */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1">
              <span className="text-[10.5px] font-semibold text-slate-500">Cỡ:</span>
              <div className="inline-flex rounded-md border border-slate-200 bg-white overflow-hidden">
                {FONT_SIZES.map((sz, i) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => onApplyCellStyle?.({ fontSize: sz })}
                    className={`px-1.5 py-0.5 text-[10.5px] font-bold transition ${i > 0 ? 'border-l border-slate-200' : ''} ${
                      effectiveSize === sz && st.fontSize
                        ? 'bg-indigo-600 text-white'
                        : 'hover:bg-slate-100 text-slate-700'
                    }`}
                    title={`Cỡ chữ ${sz}pt (áp dụng cả khi xuất Word/In)`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>

            <div className="inline-flex rounded-md border border-slate-200 bg-white overflow-hidden">
              {(
                [
                  ['lower', 'aa', 'chữ thường'],
                  ['sentence', 'Aa', 'Đầu câu'],
                  ['title', 'Aa Bb', 'Đầu Từ'],
                  ['upper', 'AA', 'CHỮ HOA']
                ] as Array<[TextCaseMode, string, string]>
              ).map(([mode, lbl, title], i) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => {
                    if (menu.editableEl) {
                      applyTextCaseToEditableElement(menu.editableEl, mode);
                    } else {
                      onApplyScheduleTextCase?.(mode);
                    }
                  }}
                  className={`px-1.5 py-0.5 text-[10px] font-bold text-slate-700 hover:bg-blue-600 hover:text-white transition ${
                    i > 0 ? 'border-l border-slate-200' : ''
                  }`}
                  title={title}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          {/* Row 3: Text Color & Cell Shading */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1">
              <span className="text-[10px] font-semibold text-slate-500">Chữ:</span>
              {TEXT_COLORS.map((c) => (
                <button
                  key={c.hex}
                  type="button"
                  onClick={() => onApplyCellStyle?.({ textColor: c.hex })}
                  className={`w-4 h-4 rounded-full border flex items-center justify-center transition ${
                    st.textColor === c.hex ? 'ring-2 ring-indigo-500 ring-offset-1 border-white' : 'border-slate-300'
                  }`}
                  style={{ backgroundColor: c.hex }}
                  title={c.label}
                >
                  {st.textColor === c.hex && <Check className="w-2.5 h-2.5 text-white" />}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1">
              <span className="text-[10px] font-semibold text-slate-500">Nền:</span>
              {BG_COLORS.map((c) => (
                <button
                  key={c.hex}
                  type="button"
                  onClick={() => onApplyCellStyle?.({ bgColor: c.hex === '#ffffff' ? undefined : c.hex })}
                  className={`w-4 h-4 rounded border flex items-center justify-center transition ${
                    (st.bgColor || '#ffffff') === c.hex
                      ? 'ring-2 ring-indigo-500 ring-offset-1 border-indigo-500'
                      : 'border-slate-300'
                  }`}
                  style={{ backgroundColor: c.hex }}
                  title={c.label}
                />
              ))}
            </div>
          </div>
        </div>

        {/* 2. MERGE & SPLIT TABLE ACTIONS */}
        <div className="py-1 border-b border-slate-200">
          <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Gộp / Tách ô bảng biểu
          </div>
          {menu.canMergeSelection && (
            <button
              type="button"
              onClick={() => {
                onMergeSelection?.();
                onClose();
              }}
              className="w-full px-3 py-2 text-left flex items-center justify-between gap-2 bg-indigo-50/90 hover:bg-indigo-100 text-indigo-900 font-bold transition"
            >
              <span className="flex items-center gap-2">
                <Layers className="w-3.5 h-3.5 text-indigo-600" />
                Gộp các ô đang chọn
              </span>
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-indigo-600 text-white">
                {menu.selectionCellCount} ô
              </span>
            </button>
          )}

          {menu.canMergeDown && (
            <button
              type="button"
              onClick={() => {
                onQuickMergeDown?.(menu.rowIndex, menu.colIndex);
                onClose();
              }}
              className="w-full px-3 py-1.5 text-left flex items-center gap-2 hover:bg-indigo-50 text-slate-800 font-semibold transition"
            >
              <ArrowDown className="w-3.5 h-3.5 text-indigo-600" />
              <span>Gộp nhanh với ô ngay phía dưới</span>
            </button>
          )}

          {menu.canMergeRight && (
            <button
              type="button"
              onClick={() => {
                onQuickMergeRight?.(menu.rowIndex, menu.colIndex);
                onClose();
              }}
              className="w-full px-3 py-1.5 text-left flex items-center gap-2 hover:bg-indigo-50 text-slate-800 font-semibold transition"
            >
              <ArrowRight className="w-3.5 h-3.5 text-indigo-600" />
              <span>Gộp nhanh với ô bên phải (gộp cột)</span>
            </button>
          )}

          {menu.hasMergedInSelection && (
            <button
              type="button"
              onClick={() => {
                onUnmergeSelection?.();
                onClose();
              }}
              className="w-full px-3 py-1.5 text-left flex items-center gap-2 hover:bg-rose-50 text-rose-700 font-bold transition"
            >
              <Scissors className="w-3.5 h-3.5 text-rose-600" />
              <span>Tách ô đã gộp tại vị trí này</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              onAutoMergeSameGrade?.();
              onClose();
            }}
            className="w-full px-3 py-1.5 text-left flex items-center gap-2 hover:bg-emerald-50 text-emerald-800 font-semibold transition"
          >
            <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
            <span>Gộp tự động bài cùng khối</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onGroupByGradeAndAutoMerge?.();
              onClose();
            }}
            className="w-full px-3 py-1.5 text-left flex items-center gap-2 hover:bg-teal-50 text-teal-800 font-semibold transition"
          >
            <ArrowUpDown className="w-3.5 h-3.5 text-teal-600" />
            <span>Xếp nhóm cùng khối &amp; Gộp tự động</span>
          </button>

          {menu.totalActiveMerges > 0 && (
            <button
              type="button"
              onClick={() => {
                onUnmergeAll?.();
                onClose();
              }}
              className="w-full px-3 py-1.5 text-left flex items-center gap-2 hover:bg-rose-50 text-rose-700 font-medium transition"
            >
              <RotateCcw className="w-3.5 h-3.5 text-rose-500" />
              <span>Tách tất cả ô gộp ({menu.totalActiveMerges} vùng)</span>
            </button>
          )}
        </div>

        {/* 3. ROW & COLUMN OPERATIONS */}
        <div className="py-1 border-b border-slate-200">
          <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Di chuyển &amp; Chèn hàng / cột
          </div>
          <div className="grid grid-cols-2 gap-0.5 px-1.5">
            <button
              type="button"
              disabled={!menu.canMoveUp}
              onClick={() => {
                onMoveRowUp?.(menu.rowId);
                onClose();
              }}
              className="px-2 py-1.5 rounded-md text-left flex items-center gap-1.5 bg-blue-50/70 hover:bg-blue-100 disabled:opacity-40 text-blue-900 font-bold"
              title="Di chuyển dòng (hoặc khối dòng đang chọn) lên trên — tự động nhảy qua khối ô gộp kế bên"
            >
              <ArrowUp className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              <span>{menu.selectedRowCount > 1 ? `Đưa ${menu.selectedRowCount} dòng lên` : 'Đưa dòng lên trên'}</span>
            </button>
            <button
              type="button"
              disabled={!menu.canMoveDown}
              onClick={() => {
                onMoveRowDown?.(menu.rowId);
                onClose();
              }}
              className="px-2 py-1.5 rounded-md text-left flex items-center gap-1.5 bg-blue-50/70 hover:bg-blue-100 disabled:opacity-40 text-blue-900 font-bold"
              title="Di chuyển dòng (hoặc khối dòng đang chọn) xuống dưới — tự động nhảy qua khối ô gộp kế bên"
            >
              <ArrowDown className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              <span>{menu.selectedRowCount > 1 ? `Đưa ${menu.selectedRowCount} dòng xuống` : 'Đưa dòng xuống'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onInsertRowAbove?.(menu.rowId);
                onClose();
              }}
              className="px-2 py-1.5 rounded-md text-left flex items-center gap-1.5 hover:bg-slate-100 text-slate-700 font-medium"
            >
              <PlusCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Chèn hàng trên</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onInsertRowBelow?.(menu.rowId);
                onClose();
              }}
              className="px-2 py-1.5 rounded-md text-left flex items-center gap-1.5 hover:bg-slate-100 text-slate-700 font-medium"
            >
              <PlusCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Chèn hàng dưới</span>
            </button>
            <button
              type="button"
              disabled={!menu.canInsertColumn}
              onClick={() => {
                onInsertColLeft?.(menu.colIndex);
                onClose();
              }}
              className="px-2 py-1.5 rounded-md text-left flex items-center gap-1.5 hover:bg-indigo-50 disabled:opacity-40 text-indigo-800 font-medium"
              title={`Chèn 1 cột mới bên trái cột "${menu.columnLabel}"`}
            >
              <PlusCircle className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
              <span>Chèn cột trái</span>
            </button>
            <button
              type="button"
              disabled={!menu.canInsertColumn}
              onClick={() => {
                onInsertColRight?.(menu.colIndex);
                onClose();
              }}
              className="px-2 py-1.5 rounded-md text-left flex items-center gap-1.5 hover:bg-indigo-50 disabled:opacity-40 text-indigo-800 font-medium"
              title={`Chèn 1 cột mới bên phải cột "${menu.columnLabel}"`}
            >
              <PlusCircle className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
              <span>Chèn cột phải</span>
            </button>
          </div>
          <div className="flex items-center gap-1 px-1.5 mt-0.5">
            <button
              type="button"
              onClick={() => {
                onDeleteRow?.(menu.rowId);
                onClose();
              }}
              className="flex-1 px-2 py-1.5 rounded-md text-left flex items-center gap-1.5 hover:bg-rose-50 text-rose-700 font-medium transition"
            >
              <Trash2 className="w-3.5 h-3.5 text-rose-500 shrink-0" />
              <span>Xóa dòng này</span>
            </button>
            {menu.isCustomColumn && (
              <button
                type="button"
                onClick={() => {
                  onDeleteCustomCol?.(menu.colIndex);
                  onClose();
                }}
                className="flex-1 px-2 py-1.5 rounded-md text-left flex items-center gap-1.5 hover:bg-rose-50 text-rose-700 font-bold transition"
                title={`Xóa cột tự thêm "${menu.columnLabel}"`}
              >
                <Trash2 className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                <span>Xóa cột này</span>
              </button>
            )}
          </div>
        </div>

        {/* 4. EDIT & RESET FOOTER */}
        <div className="py-1">
          <button
            type="button"
            onClick={() => {
              onToggleEditMode?.();
              onClose();
            }}
            className="w-full px-3 py-1.5 text-left flex items-center gap-2 hover:bg-blue-50 text-blue-800 font-semibold transition"
          >
            <Edit3 className="w-3.5 h-3.5 text-blue-600" />
            <span>{menu.isEditMode ? 'Tắt chế độ sửa văn bản' : 'Bật sửa chữ trực tiếp trong ô'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onClearCellStyle?.();
              onClose();
            }}
            className="w-full px-3 py-1.5 text-left flex items-center gap-2 hover:bg-slate-100 text-slate-600 font-medium transition"
          >
            <Eraser className="w-3.5 h-3.5 text-slate-500" />
            <span>Xóa định dạng ô về mặc định</span>
          </button>
        </div>
      </div>
    );
  }

  // TEXT EDITOR CONTEXT MENU (Right-click inside ANY editable textarea / input in Lesson Plan)
  const el = menu.editableEl;
  return (
    <div
      ref={menuRef}
      data-custom-context-menu="true"
      onMouseDown={(e) => {
        // Keep text selection alive while clicking formatting commands!
        e.preventDefault();
      }}
      onContextMenu={(e) => e.preventDefault()}
      style={{ left: `${pos.left}px`, top: `${pos.top}px` }}
      className="no-print fixed z-[9999] w-[min(276px,calc(100vw-20px))] max-h-[min(85dvh,calc(100dvh-20px))] overflow-y-auto overscroll-contain rounded-xl bg-white/98 backdrop-blur-md border border-slate-200 shadow-2xl text-slate-800 text-xs select-none"
    >
      <div className="px-3 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white flex items-center justify-between gap-2">
        <span className="font-bold flex items-center gap-1.5">
          <Type className="w-3.5 h-3.5 text-blue-100" />
          Chỉnh sửa Văn bản nhanh
        </span>
        {menu.hasSelection && (
          <span className="text-[10px] font-semibold bg-white/20 px-1.5 py-0.5 rounded">
            {menu.selectedLength} ký tự
          </span>
        )}
      </div>

      {/* Clipboard Row */}
      <div className="p-2 border-b border-slate-200 bg-slate-50 flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => handleCopyText(el, true)}
          className="flex-1 py-1.5 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 font-bold text-[11px] flex items-center justify-center gap-1"
        >
          <Scissors className="w-3 h-3" /> Cắt
        </button>
        <button
          type="button"
          onClick={() => handleCopyText(el, false)}
          className="flex-1 py-1.5 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 font-bold text-[11px] flex items-center justify-center gap-1"
        >
          <Copy className="w-3 h-3" /> Sao chép
        </button>
        <button
          type="button"
          onClick={() => handlePasteText(el)}
          className="flex-1 py-1.5 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 font-bold text-[11px] flex items-center justify-center gap-1"
        >
          <Clipboard className="w-3 h-3" /> Dán
        </button>
      </div>

      {/* Case conversion */}
      <div className="p-2 border-b border-slate-200 space-y-1.5">
        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-1">
          Đổi chữ HOA / chữ thường
        </div>
        <div className="grid grid-cols-2 gap-1">
          {(
            [
              ['upper', 'AA · CHỮ HOA'],
              ['lower', 'aa · chữ thường'],
              ['sentence', 'Aa · Đầu câu'],
              ['title', 'Aa Bb · Đầu Từ']
            ] as Array<[TextCaseMode, string]>
          ).map(([mode, label]) => (
            <button
              key={mode}
              type="button"
              onClick={() => {
                applyTextCaseToEditableElement(el, mode);
                onClose();
              }}
              className="px-2 py-1.5 rounded-lg bg-slate-50 hover:bg-blue-600 hover:text-white border border-slate-200 text-slate-700 font-bold text-[11px] text-left transition"
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Paragraph & Bullet Formatting */}
      <div className="py-1 border-b border-slate-200">
        <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
          Định dạng đoạn &amp; danh sách
        </div>
        <button
          type="button"
          onClick={() => {
            applyListPrefixToEditable(el, 'dash');
            onClose();
          }}
          className="w-full px-3 py-1.5 text-left flex items-center gap-2 hover:bg-blue-50 text-slate-700 font-medium"
        >
          <List className="w-3.5 h-3.5 text-blue-600" />
          <span>Thêm / bỏ gạch đầu dòng (- )</span>
        </button>
        <button
          type="button"
          onClick={() => {
            applyListPrefixToEditable(el, 'plus');
            onClose();
          }}
          className="w-full px-3 py-1.5 text-left flex items-center gap-2 hover:bg-blue-50 text-slate-700 font-medium"
        >
          <PlusCircle className="w-3.5 h-3.5 text-emerald-600" />
          <span>Thêm / bỏ dấu cộng (+ )</span>
        </button>
        <button
          type="button"
          onClick={() => {
            applyListPrefixToEditable(el, 'number');
            onClose();
          }}
          className="w-full px-3 py-1.5 text-left flex items-center gap-2 hover:bg-blue-50 text-slate-700 font-medium"
        >
          <ListOrdered className="w-3.5 h-3.5 text-indigo-600" />
          <span>Đánh số thứ tự (1. 2. 3.)</span>
        </button>
        <button
          type="button"
          onClick={() => {
            applyListPrefixToEditable(el, 'clean');
            onClose();
          }}
          className="w-full px-3 py-1.5 text-left flex items-center gap-2 hover:bg-blue-50 text-slate-700 font-medium"
        >
          <Sparkles className="w-3.5 h-3.5 text-amber-600" />
          <span>Chuẩn hóa khoảng trắng &amp; dòng trống</span>
        </button>
      </div>

      {/* Quick PE Symbols */}
      <div className="p-2 space-y-1">
        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-1">
          Chèn nhanh ký hiệu GDTC
        </div>
        <div className="flex flex-wrap gap-1 px-0.5">
          {QUICK_SYMBOLS.map((sym) => (
            <button
              key={sym}
              type="button"
              onClick={() => {
                insertTextAtCursor(el, sym);
                onClose();
              }}
              className="px-2 py-1 rounded-md bg-slate-100 hover:bg-indigo-600 hover:text-white text-slate-700 font-bold text-[11px] transition"
            >
              {sym}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
