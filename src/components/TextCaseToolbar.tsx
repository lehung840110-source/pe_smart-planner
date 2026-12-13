import React, { useEffect, useState, useRef } from 'react';
import {
  TextCaseMode,
  applyTextCaseToEditableElement
} from '../utils/textCaseHelper';
import { useLanguage } from '../contexts/LanguageContext';

interface TextCaseButtonsProps {
  /** Optional explicit callback to resolve the target <textarea> or <input> */
  getTargetElement?: (btnEl: HTMLButtonElement) => HTMLTextAreaElement | HTMLInputElement | null;
  /** Optional direct controlled value updater (if omitted, dispatches React-compatible native input event) */
  onChangeValue?: (nextValue: string) => void;
  /** Compact mode for dense table toolbars */
  compact?: boolean;
  className?: string;
}

const CASE_ACTIONS: Array<{
  mode: TextCaseMode;
  label: string;
  titleVi: string;
  titleEn: string;
}> = [
  {
    mode: 'lower',
    label: 'aa',
    titleVi: 'Đổi sang chữ thường (bôi đen đoạn chữ hoặc đặt con trỏ trên dòng cần đổi)',
    titleEn: 'Convert to lowercase (highlight text or place cursor on the line)'
  },
  {
    mode: 'sentence',
    label: 'Aa',
    titleVi: 'Viết hoa chữ cái đầu câu',
    titleEn: 'Convert to Sentence case'
  },
  {
    mode: 'title',
    label: 'Aa Bb',
    titleVi: 'Viết Hoa Chữ Cái Đầu Từ',
    titleEn: 'Convert to Title Case'
  },
  {
    mode: 'upper',
    label: 'AA',
    titleVi: 'Đổi sang CHỮ IN HOA (Phím tắt nhanh: Shift + F3)',
    titleEn: 'Convert to UPPERCASE (Shortcut: Shift + F3)'
  }
];

function findNearestEditableField(btnEl: HTMLButtonElement): HTMLTextAreaElement | HTMLInputElement | null {
  const cellOrWrapper =
    btnEl.closest('td') ||
    btnEl.closest('[data-case-field]') ||
    btnEl.parentElement?.parentElement ||
    btnEl.parentElement;

  const active = document.activeElement;
  if (
    cellOrWrapper &&
    active &&
    (active instanceof HTMLTextAreaElement ||
      (active instanceof HTMLInputElement && (active.type === 'text' || active.type === 'search' || !active.type))) &&
    cellOrWrapper.contains(active)
  ) {
    return active;
  }

  if (cellOrWrapper) {
    const found = cellOrWrapper.querySelector<HTMLTextAreaElement | HTMLInputElement>(
      'textarea:not([readonly]):not([disabled]), input[type="text"]:not([readonly]):not([disabled]), input:not([type]):not([readonly]):not([disabled])'
    );
    if (found) return found;
  }

  return null;
}

export const TextCaseButtons: React.FC<TextCaseButtonsProps> = ({
  getTargetElement,
  onChangeValue,
  compact = true,
  className = ''
}) => {
  const { isEn } = useLanguage();
  return (
    <div
      className={`inline-flex items-center rounded border border-slate-300/90 bg-white/95 shadow-2xs overflow-hidden no-print ${className}`}
      title={
        isEn
          ? 'Change text case for highlighted selection (or current line). Shortcut: Shift + F3'
          : 'Đổi chữ hoa / chữ thường cho đoạn bôi đen (hoặc dòng hiện tại). Phím tắt: Shift + F3'
      }
    >
      {CASE_ACTIONS.map((act, idx) => (
        <button
          key={act.mode}
          type="button"
          onMouseDown={(e) => {
            e.preventDefault();
          }}
          onClick={(e) => {
            const targetEl = getTargetElement
              ? getTargetElement(e.currentTarget)
              : findNearestEditableField(e.currentTarget);
            applyTextCaseToEditableElement(targetEl, act.mode, onChangeValue);
          }}
          className={`${
            compact ? 'px-1.5 py-0.5 text-[9.5px]' : 'px-2 py-1 text-[10.5px]'
          } font-bold text-slate-700 hover:bg-blue-600 hover:text-white active:bg-blue-700 transition leading-none ${
            idx > 0 ? 'border-l border-slate-200' : ''
          }`}
          title={isEn ? act.titleEn : act.titleVi}
        >
          {act.label}
        </button>
      ))}
    </div>
  );
};

interface FloatingSelectionState {
  target: HTMLTextAreaElement | HTMLInputElement;
  selectedLength: number;
}

export const GlobalFloatingTextCaseBar: React.FC = React.memo(() => {
  const { isEn } = useLanguage();
  const [selectionState, setSelectionState] = useState<FloatingSelectionState | null>(null);
  const activeTargetRef = useRef<HTMLTextAreaElement | HTMLInputElement | null>(null);
  const lastSelKeyRef = useRef<string>('');

  useEffect(() => {
    const isEditableTextControl = (el: Element | null): el is HTMLTextAreaElement | HTMLInputElement => {
      if (!el) return false;
      const tag = el.tagName;
      if (tag === 'TEXTAREA') {
        const ta = el as HTMLTextAreaElement;
        return !ta.readOnly && !ta.disabled;
      }
      if (tag === 'INPUT') {
        const inp = el as HTMLInputElement;
        const t = (inp.type || 'text').toLowerCase();
        return (t === 'text' || t === 'search') && !inp.readOnly && !inp.disabled;
      }
      return false;
    };

    const clearSelectionBar = () => {
      if (!lastSelKeyRef.current) return;
      lastSelKeyRef.current = '';
      activeTargetRef.current = null;
      setSelectionState(null);
    };

    const refreshSelectionBar = () => {
      const active = document.activeElement;
      if (!isEditableTextControl(active)) {
        clearSelectionBar();
        return;
      }

      const start = active.selectionStart ?? 0;
      const end = active.selectionEnd ?? 0;
      if (end <= start) {
        clearSelectionBar();
        return;
      }

      const selected = active.value.slice(start, end);
      if (!selected.trim()) {
        clearSelectionBar();
        return;
      }

      const nextKey = `${start}:${end}:${selected.length}`;
      if (activeTargetRef.current === active && lastSelKeyRef.current === nextKey) {
        return;
      }
      activeTargetRef.current = active;
      lastSelKeyRef.current = nextKey;
      setSelectionState({
        target: active,
        selectedLength: selected.length
      });
    };

    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if (e.shiftKey && e.key === 'F3') {
        const active = document.activeElement;
        if (isEditableTextControl(active)) {
          e.preventDefault();
          applyTextCaseToEditableElement(active, 'cycle');
          setTimeout(refreshSelectionBar, 20);
        }
      }
    };

    document.addEventListener('selectionchange', refreshSelectionBar, { passive: true });
    document.addEventListener('mouseup', refreshSelectionBar, { passive: true });
    document.addEventListener('keyup', refreshSelectionBar, { passive: true });
    document.addEventListener('keydown', handleGlobalKeyDown);

    return () => {
      document.removeEventListener('selectionchange', refreshSelectionBar);
      document.removeEventListener('mouseup', refreshSelectionBar);
      document.removeEventListener('keyup', refreshSelectionBar);
      document.removeEventListener('keydown', handleGlobalKeyDown);
    };
  }, []);

  if (!selectionState) return null;

  return (
    <div
      onMouseDown={(e) => {
        e.preventDefault();
      }}
      className="no-print fixed bottom-5 left-1/2 -translate-x-1/2 z-[9999] flex items-center gap-1.5 px-3 py-2 rounded-2xl bg-slate-900/95 text-white shadow-2xl border border-slate-700/90"
    >
      <span className="text-[11px] font-semibold text-slate-300 pr-1.5 border-r border-slate-700 whitespace-nowrap">
        {isEn
          ? `Text Case (${selectionState.selectedLength} chars)`
          : `Đổi HOA/thường (${selectionState.selectedLength} ký tự)`}
      </span>
      {CASE_ACTIONS.map((act) => (
        <button
          key={act.mode}
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            applyTextCaseToEditableElement(selectionState.target, act.mode);
          }}
          className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-blue-600 text-white text-xs font-bold transition whitespace-nowrap"
          title={isEn ? act.titleEn : act.titleVi}
        >
          {act.label}
        </button>
      ))}
      <span className="hidden sm:inline text-[10px] text-slate-400 pl-1.5 border-l border-slate-700 whitespace-nowrap">
        {isEn ? 'Shortcut: Shift+F3' : 'Phím tắt: Shift+F3'}
      </span>
    </div>
  );
});
GlobalFloatingTextCaseBar.displayName = 'GlobalFloatingTextCaseBar';
