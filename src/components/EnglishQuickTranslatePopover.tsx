import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  ArrowUp,
  BookOpen,
  Check,
  Copy,
  Eye,
  Languages,
  Loader2,
  Pin,
  PinOff,
  RefreshCw,
  ScanText,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import {
  PE_ACADEMIC_GLOSSARY,
  PE_GLOSSARY_CATEGORY_META,
  type PeAcademicTerm,
  type PeGlossaryCategory,
  findAcademicTermsInText,
  findExactAcademicTerm,
  scanVisibleScreenForAcademicTerms,
} from '../data/peAcademicGlossary';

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

const VI_DIACRITIC_RE =
  /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i;
const ENGLISH_WORD_RE = /[A-Za-z]{3,}/;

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

function detectLangLocal(text: string, from: 'auto' | 'en' | 'vi'): 'en' | 'vi' {
  if (from === 'en' || from === 'vi') return from;
  return VI_DIACRITIC_RE.test(text) ? 'vi' : 'en';
}

function splitLineIntoChunks(line: string, maxLen = 390): string[] {
  const trimmed = line.trim();
  if (trimmed.length <= maxLen) return [trimmed];
  const parts: string[] = [];
  const sentences = trimmed.split(/(?<=[.!?;])\s+/);
  let bucket = '';
  for (const s of sentences) {
    if (!bucket) bucket = s;
    else if (bucket.length + 1 + s.length <= maxLen) bucket += ' ' + s;
    else {
      parts.push(bucket);
      bucket = s;
    }
  }
  if (bucket) parts.push(bucket);
  const out: string[] = [];
  for (const p of parts) {
    if (p.length <= maxLen) out.push(p);
    else {
      for (let i = 0; i < p.length; i += maxLen) out.push(p.slice(i, i + maxLen));
    }
  }
  return out;
}

/** Direct browser Google Translate public GTX (works fast with full CORS on residential IPs like Vercel users) */
async function tryDirectGoogleGtx(text: string, src: 'en' | 'vi', dst: 'en' | 'vi'): Promise<string | null> {
  const ctrl = new AbortController();
  const timer = window.setTimeout(() => ctrl.abort(), 5000);
  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${src}&tl=${dst}&dt=t&q=${encodeURIComponent(text)}`;
    const resp = await fetch(url, { signal: ctrl.signal });
    if (!resp.ok) return null;
    const parsed = await resp.json().catch(() => null);
    if (Array.isArray(parsed?.[0])) {
      const joined = parsed[0]
        .map((seg: any) => (Array.isArray(seg) ? String(seg[0] || '') : ''))
        .join('')
        .trim();
      if (joined) return joined;
    }
  } catch {
    // fall through
  } finally {
    window.clearTimeout(timer);
  }
  return null;
}

/** Direct browser MyMemory free API (verified Access-Control-Allow-Origin: * on all hosts) */
async function tryDirectMyMemoryChunk(chunk: string, src: 'en' | 'vi', dst: 'en' | 'vi'): Promise<string | null> {
  if (!chunk.trim()) return chunk;
  const cacheKey = `${src}|${dst}|${chunk}`;
  const hit = clientCache.get(cacheKey);
  if (hit) return hit;

  const ctrl = new AbortController();
  const timer = window.setTimeout(() => ctrl.abort(), 5500);
  try {
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(chunk)}&langpair=${src}|${dst}`;
    const resp = await fetch(url, { signal: ctrl.signal });
    if (!resp.ok) return null;
    const json: any = await resp.json().catch(() => null);
    const translated = String(json?.responseData?.translatedText || '').trim();
    const status = Number(json?.responseStatus || 200);
    if (translated && status === 200 && !translated.toUpperCase().includes('MYMEMORY WARNING')) {
      clientCache.set(cacheKey, translated);
      return translated;
    }
  } catch {
    // fall through
  } finally {
    window.clearTimeout(timer);
  }
  return null;
}

async function tryDirectMyMemoryBlock(text: string, src: 'en' | 'vi', dst: 'en' | 'vi'): Promise<string | null> {
  const lines = text.split('\n');
  let anyTranslated = false;
  const outLines = await Promise.all(
    lines.map(async (line) => {
      if (!line.trim()) return '';
      const prefixMatch = line.match(/^(\s*(?:[•\-–—*]|\d+[.)])\s*)/);
      const prefix = prefixMatch ? prefixMatch[1] : '';
      const body = line.slice(prefix.length);
      if (!body.trim()) return line;
      const chunks = splitLineIntoChunks(body, 390);
      const translatedChunks = await Promise.all(
        chunks.map(async (c) => {
          const res = await tryDirectMyMemoryChunk(c, src, dst);
          if (res && res.trim() !== c.trim()) anyTranslated = true;
          return res || c;
        })
      );
      return `${prefix}${translatedChunks.join(' ')}`;
    })
  );
  return anyTranslated ? outLines.join('\n') : null;
}

async function fetchQuickTranslation(
  text: string,
  from: 'auto' | 'en' | 'vi',
  to: 'vi' | 'en'
): Promise<{ translatedText: string; detectedSource: 'en' | 'vi' }> {
  const cleaned = text.trim().slice(0, 2400);
  const src = detectLangLocal(cleaned, from);
  if (src === to) {
    return { translatedText: cleaned, detectedSource: src };
  }

  const key = `${src}|${to}|${cleaned}`;
  const hit = clientCache.get(key);
  if (hit) {
    return { translatedText: hit, detectedSource: src };
  }

  // Layer 1: Direct browser Google Translate GTX (crisp natural Vietnamese, handles full paragraphs)
  const gtx = await tryDirectGoogleGtx(cleaned, src, to);
  if (gtx) {
    clientCache.set(key, gtx);
    return { translatedText: gtx, detectedSource: src };
  }

  // Layer 2: Direct browser MyMemory (100% CORS-enabled free fallback — works everywhere including Vercel)
  const mm = await tryDirectMyMemoryBlock(cleaned, src, to);
  if (mm) {
    clientCache.set(key, mm);
    return { translatedText: mm, detectedSource: src };
  }

  // Layer 3: Backend proxy (/api/translate-quick on AI Studio or Vercel serverless)
  try {
    const resp = await fetch('/api/translate-quick', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: cleaned, from: src, to }),
    });
    const data = await resp.json().catch(() => ({}));
    if (resp.ok && data?.success && data?.translatedText) {
      const translatedText = String(data.translatedText);
      clientCache.set(key, translatedText);
      return { translatedText, detectedSource: src };
    }
  } catch {
    // fall through
  }

  throw new Error('Không kết nối được dịch vụ dịch nhanh. Vui lòng kiểm tra mạng và thử lại.');
}

async function fetchBatchTranslationsEnToVi(texts: string[]): Promise<string[]> {
  const results: string[] = new Array(texts.length).fill('');
  const uncachedIndices: number[] = [];
  const uncachedTexts: string[] = [];

  texts.forEach((raw, idx) => {
    const cleaned = raw.trim().slice(0, 1400);
    const key = `en|vi|${cleaned}`;
    const hit = clientCache.get(key);
    if (hit) {
      results[idx] = hit;
    } else if (cleaned) {
      uncachedIndices.push(idx);
      uncachedTexts.push(cleaned);
    }
  });

  if (uncachedTexts.length === 0) return results;

  // Deduplicate & translate cleanly in parallel batches directly from the browser (works on Vercel & AI Studio!)
  const uniqueList = Array.from(new Set(uncachedTexts));
  const translatedMap = new Map<string, string>();
  const CONCURRENCY = 5;

  for (let i = 0; i < uniqueList.length; i += CONCURRENCY) {
    const slice = uniqueList.slice(i, i + CONCURRENCY);
    await Promise.all(
      slice.map(async (item) => {
        try {
          const res = await fetchQuickTranslation(item, 'en', 'vi');
          translatedMap.set(item, res.translatedText);
        } catch {
          translatedMap.set(item, applyLocalGlossaryHint(item));
        }
      })
    );
  }

  uncachedIndices.forEach((origIdx, i) => {
    const srcText = uncachedTexts[i];
    const translated = translatedMap.get(srcText) || srcText;
    results[origIdx] = translated;
  });

  return results;
}

/* ============================================================================
 * NON-DESTRUCTIVE IN-PLACE CURRENT-SCREEN VIETNAMESE HINT OVERLAY ENGINE
 * ============================================================================ */

interface ScreenTranslateTarget {
  el: HTMLElement;
  text: string;
  insertMode: 'after' | 'append';
  priority: number;
}

function clearAllScreenViHints(): void {
  if (typeof document === 'undefined') return;
  document.querySelectorAll('[data-pe-vi-hint="true"]').forEach((node) => node.remove());
}

function isElementVisible(el: HTMLElement): boolean {
  if (el.offsetParent === null && getComputedStyle(el).position !== 'fixed') return false;
  const style = getComputedStyle(el);
  if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') {
    return false;
  }
  const rect = el.getBoundingClientRect();
  return rect.width > 12 && rect.height > 8;
}

function isUsefulEnglishBlock(text: string, minLen: number): boolean {
  const cleaned = text.trim();
  if (cleaned.length < minLen) return false;
  if (VI_DIACRITIC_RE.test(cleaned)) return false;
  if (!ENGLISH_WORD_RE.test(cleaned)) return false;
  if (/^https?:\/\/\S+$/i.test(cleaned)) return false;
  if (/^[\w.+-]+@[\w.-]+\.[a-z]{2,}$/i.test(cleaned)) return false;
  return true;
}

function findActiveScreenRoot(): HTMLElement {
  // Prefer an open top-level modal dialog if one is visible (excluding our own translator UI)
  const fixedOverlays = Array.from(document.querySelectorAll<HTMLElement>('.fixed.inset-0'));
  for (let i = fixedOverlays.length - 1; i >= 0; i--) {
    const overlay = fixedOverlays[i];
    if (overlay.closest('[data-pe-translator-ui="true"]')) continue;
    if (isElementVisible(overlay)) {
      return overlay;
    }
  }
  return (document.querySelector('main') as HTMLElement) || document.body;
}

function collectVisibleEnglishTargets(): ScreenTranslateTarget[] {
  const root = findActiveScreenRoot();
  const targets: ScreenTranslateTarget[] = [];
  const seenElements = new Set<HTMLElement>();

  const shouldSkip = (el: HTMLElement): boolean => {
    if (el.closest('[data-pe-translator-ui="true"]')) return true;
    if (el.closest('[data-pe-vi-hint="true"]')) return true;
    if (el.closest('nav, header, footer, script, style, svg, select')) return true;
    if (!isElementVisible(el)) return true;
    return false;
  };

  // 1. High priority: <textarea> and text <input> values (Lesson Plan rows, objectives, titles)
  root.querySelectorAll<HTMLTextAreaElement>('textarea').forEach((ta) => {
    if (shouldSkip(ta)) return;
    const val = (ta.value || '').trim();
    if (!isUsefulEnglishBlock(val, 6)) return;
    seenElements.add(ta);
    targets.push({ el: ta, text: val, insertMode: 'after', priority: 1 });
  });

  root.querySelectorAll<HTMLInputElement>('input[type="text"], input:not([type])').forEach((inp) => {
    if (shouldSkip(inp)) return;
    const val = (inp.value || '').trim();
    if (!isUsefulEnglishBlock(val, 10)) return;
    seenElements.add(inp);
    targets.push({ el: inp, text: val, insertMode: 'after', priority: 2 });
  });

  // 2. Visible readable content blocks: headings, paragraphs, table cells, list items
  const selector = 'h1, h2, h3, h4, p, td, li';
  root.querySelectorAll<HTMLElement>(selector).forEach((el) => {
    if (shouldSkip(el)) return;
    if (el.closest('button, a')) return;
    // Skip container elements that hold inputs/textareas/buttons or nested target blocks
    if (el.querySelector('textarea, input, select, table')) return;
    if (el.tagName === 'TD' && el.querySelector('img, svg') && (el.innerText || '').trim().length < 25) {
      return;
    }
    if (el.tagName === 'LI' && el.querySelector('p, h1, h2, h3, h4')) return;
    // Skip if an ancestor is already queued
    let parent = el.parentElement;
    while (parent && parent !== root) {
      if (seenElements.has(parent)) return;
      parent = parent.parentElement;
    }

    const text = (el.innerText || '').trim();
    const minLen = el.tagName.startsWith('H') ? 8 : 14;
    if (!isUsefulEnglishBlock(text, minLen)) return;

    seenElements.add(el);
    targets.push({
      el,
      text,
      insertMode: el.tagName === 'TD' || el.tagName === 'LI' ? 'append' : 'after',
      priority: el.tagName === 'TD' ? 1 : el.tagName.startsWith('H') ? 2 : 3,
    });
  });

  // Prioritize elements near or inside the current viewport, while keeping reading order
  const vh = window.innerHeight || 800;
  const scored = targets.map((t, idx) => {
    const rect = t.el.getBoundingClientRect();
    const inViewport = rect.bottom >= -150 && rect.top <= vh + 400;
    return { t, idx, inViewport };
  });

  scored.sort((a, b) => {
    if (a.inViewport !== b.inViewport) return a.inViewport ? -1 : 1;
    if (a.t.priority !== b.t.priority) return a.t.priority - b.t.priority;
    return a.idx - b.idx;
  });

  return scored.slice(0, 42).map((s) => s.t);
}

function injectViHintElement(target: ScreenTranslateTarget, viText: string): void {
  if (!viText.trim() || viText.trim() === target.text.trim()) return;
  const hint = document.createElement('div');
  hint.setAttribute('data-pe-vi-hint', 'true');
  hint.setAttribute('data-allow-copy', 'true');
  hint.className =
    'no-print mt-1.5 px-2.5 py-1.5 rounded-lg bg-indigo-50/90 border-l-[3px] border-indigo-500 text-[11.5px] leading-relaxed text-slate-800 whitespace-pre-line font-normal shadow-[0_1px_2px_rgba(15,23,42,0.05)]';

  const badge = document.createElement('span');
  badge.className = 'font-extrabold text-indigo-700 mr-1.5 select-none';
  badge.textContent = '🇻🇳';

  const body = document.createElement('span');
  body.textContent = viText;

  hint.appendChild(badge);
  hint.appendChild(body);

  // Append plain-Vietnamese academic term notes when tricky PE terms appear in the original English text
  const academicHits = findAcademicTermsInText(target.text, 4);
  if (academicHits.length > 0) {
    const glossLine = document.createElement('div');
    glossLine.style.marginTop = '3px';
    glossLine.style.paddingTop = '3px';
    glossLine.style.borderTop = '1px dashed rgba(217, 119, 6, 0.35)';
    glossLine.style.fontSize = '11px';
    glossLine.style.color = '#92400e';
    glossLine.style.lineHeight = '1.4';
    glossLine.textContent =
      'Thuật ngữ: ' +
      academicHits.map((t) => `${t.term} = ${t.viShort}`).join(' · ');
    hint.appendChild(glossLine);
  }

  if (target.insertMode === 'append') {
    target.el.appendChild(hint);
  } else {
    target.el.insertAdjacentElement('afterend', hint);
  }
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

  // 1-Click Auto-Translate Current Screen state
  const [isScreenHintsActive, setIsScreenHintsActive] = useState<boolean>(false);
  const [isScreenTranslating, setIsScreenTranslating] = useState<boolean>(false);
  const [screenTranslatedCount, setScreenTranslatedCount] = useState<number>(0);
  const [screenStatusNote, setScreenStatusNote] = useState<string>('');

  // Built-in International PE Academic Glossary state
  const [activePopoverTab, setActivePopoverTab] = useState<'translate' | 'glossary'>('translate');
  const [screenAcademicTerms, setScreenAcademicTerms] = useState<PeAcademicTerm[]>([]);
  const [glossarySearch, setGlossarySearch] = useState<string>('');
  const [glossaryFilter, setGlossaryFilter] = useState<'screen' | 'all' | PeGlossaryCategory>('screen');

  const detectedTermsInPassage = useMemo(
    () => findAcademicTermsInText(sourceText, 8),
    [sourceText]
  );

  const refreshScreenAcademicTerms = useCallback(() => {
    const found = scanVisibleScreenForAcademicTerms();
    setScreenAcademicTerms(found);
    return found;
  }, []);

  const filteredGlossaryTerms = useMemo(() => {
    const q = glossarySearch.trim().toLowerCase();
    const baseList =
      glossaryFilter === 'screen'
        ? screenAcademicTerms.length > 0
          ? screenAcademicTerms
          : PE_ACADEMIC_GLOSSARY
        : glossaryFilter === 'all'
          ? PE_ACADEMIC_GLOSSARY
          : PE_ACADEMIC_GLOSSARY.filter((item) => item.category === glossaryFilter);

    if (!q) return baseList;
    return PE_ACADEMIC_GLOSSARY.filter(
      (item) =>
        item.term.toLowerCase().includes(q) ||
        item.viShort.toLowerCase().includes(q) ||
        item.viExplain.toLowerCase().includes(q) ||
        item.patterns.some((p) => p.toLowerCase().includes(q))
    );
  }, [glossaryFilter, glossarySearch, screenAcademicTerms]);

  // Draggable popover position
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const bubbleRef = useRef<HTMLButtonElement | null>(null);
  const reqSeqRef = useRef<number>(0);
  const screenSeqRef = useRef<number>(0);

  // Clean up injected DOM hints when leaving English mode or unmounting
  useEffect(() => {
    if (!isEn) {
      clearAllScreenViHints();
      setIsScreenHintsActive(false);
      setScreenTranslatedCount(0);
      setScreenStatusNote('');
    }
    return () => {
      clearAllScreenViHints();
    };
  }, [isEn]);

  const handleAutoTranslateCurrentScreen = useCallback(async () => {
    const seq = ++screenSeqRef.current;
    clearAllScreenViHints();
    setIsScreenTranslating(true);
    setScreenStatusNote('');

    try {
      const targets = collectVisibleEnglishTargets();
      if (targets.length === 0) {
        setIsScreenHintsActive(false);
        setScreenTranslatedCount(0);
        setScreenStatusNote('Không tìm thấy đoạn tiếng Anh mới trên màn hình này.');
        window.setTimeout(() => setScreenStatusNote(''), 3000);
        return;
      }

      const translations = await fetchBatchTranslationsEnToVi(targets.map((t) => t.text));
      if (seq !== screenSeqRef.current) return;

      let injected = 0;
      targets.forEach((target, idx) => {
        if (!document.body.contains(target.el)) return;
        const vi = translations[idx] || applyLocalGlossaryHint(target.text);
        if (vi && vi.trim() !== target.text.trim()) {
          injectViHintElement(target, vi);
          injected++;
        }
      });

      setIsScreenHintsActive(true);
      setScreenTranslatedCount(injected);
    } catch (err: any) {
      if (seq !== screenSeqRef.current) return;
      setScreenStatusNote(err?.message || 'Tạm thời chưa dịch tự động được màn hình.');
      window.setTimeout(() => setScreenStatusNote(''), 4000);
    } finally {
      if (seq === screenSeqRef.current) {
        setIsScreenTranslating(false);
      }
    }
  }, []);

  const handleTurnOffScreenHints = useCallback(() => {
    screenSeqRef.current++;
    clearAllScreenViHints();
    setIsScreenHintsActive(false);
    setIsScreenTranslating(false);
    setScreenTranslatedCount(0);
    setScreenStatusNote('');
  }, []);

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
      setActivePopoverTab('translate');
      setIsOpen(true);
      setSelectionBubble(null);

      // Instant 0ms expert PE Vietnamese explanation when user selects/types a known academic term
      const exactTerm = to === 'vi' ? findExactAcademicTerm(cleaned) : null;
      if (exactTerm) {
        setIsLoading(false);
        setTranslatedText(
          `${exactTerm.viShort}\n\nGiải thích dễ hiểu: ${exactTerm.viExplain}\n${exactTerm.example}`
        );
        return;
      }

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

  const handleOpenAcademicGlossary = useCallback(() => {
    const found = refreshScreenAcademicTerms();
    setGlossaryFilter(found.length > 0 ? 'screen' : 'all');
    setActivePopoverTab('glossary');
    setIsOpen(true);
    setSelectionBubble(null);
  }, [refreshScreenAcademicTerms]);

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

  // Close popover when clicking outside ONLY if unpinned
  useEffect(() => {
    if (!isOpen || isPinned) return;
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (popoverRef.current?.contains(target) || bubbleRef.current?.contains(target)) return;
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
    <div data-pe-translator-ui="true">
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

      {/* 2. Floating Bottom-Right Smart Control Dock: 1-Click Auto-Translate Screen + Quick Popover */}
      <div className="no-print fixed right-3 sm:right-4 bottom-20 z-[88] flex flex-col items-end gap-1.5">
        {screenStatusNote && (
          <div className="px-3 py-1.5 rounded-xl bg-slate-900/95 text-amber-200 border border-white/15 text-[11px] font-semibold shadow-lg max-w-[260px]">
            {screenStatusNote}
          </div>
        )}

        <div className="flex items-center gap-1.5 bg-[#1e2028]/95 backdrop-blur-md p-1 rounded-full border border-white/15 shadow-xl">
          {isScreenHintsActive ? (
            <>
              <button
                type="button"
                disabled={isScreenTranslating}
                onClick={handleAutoTranslateCurrentScreen}
                title="Cập nhật bản dịch tiếng Việt cho màn hình hiện tại (khi vừa chuyển tuần/tab)"
                className="h-8 px-3 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition disabled:opacity-60"
              >
                {isScreenTranslating ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="w-3.5 h-3.5" />
                )}
                <span>Dịch lại ({screenTranslatedCount})</span>
              </button>
              <button
                type="button"
                onClick={handleTurnOffScreenHints}
                title="Tắt chú thích dịch Tiếng Việt trên màn hình"
                className="h-8 px-2.5 rounded-full bg-white/10 hover:bg-rose-600 text-slate-200 hover:text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer transition"
              >
                <X className="w-3.5 h-3.5" />
                <span>Tắt VI</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              disabled={isScreenTranslating}
              onClick={handleAutoTranslateCurrentScreen}
              title="Bấm 1 chạm để tự động dịch toàn bộ nội dung đang hiển thị trên màn hình sang Tiếng Việt (không làm hỏng bản gốc tiếng Anh)"
              className="h-8 px-3.5 rounded-full bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition disabled:opacity-60"
            >
              {isScreenTranslating ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <ScanText className="w-3.5 h-3.5 text-sky-200" />
              )}
              <span>{isScreenTranslating ? 'Đang dịch...' : 'Dịch màn hình (VI)'}</span>
            </button>
          )}

          <button
            type="button"
            data-quick-translate-trigger="true"
            onClick={handleOpenAcademicGlossary}
            title="Giải nghĩa các từ học thuật GDTC quốc tế trên màn hình bằng tiếng Việt dễ hiểu"
            className={`h-8 px-2.5 rounded-full text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition ${
              isOpen && activePopoverTab === 'glossary'
                ? 'bg-amber-500 text-slate-950'
                : 'bg-amber-500/20 hover:bg-amber-500/35 text-amber-200 border border-amber-400/30'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Từ học thuật</span>
          </button>

          <button
            type="button"
            data-quick-translate-trigger="true"
            onClick={() => {
              if (isOpen && activePopoverTab === 'translate') {
                setIsOpen(false);
              } else {
                setActivePopoverTab('translate');
                setIsOpen(true);
              }
            }}
            title="Mở khung dịch rời (dịch đoạn bôi đen hoặc nhập tay)"
            className={`w-8 h-8 rounded-full flex items-center justify-center cursor-pointer transition ${
              isOpen && activePopoverTab === 'translate'
                ? 'bg-sky-500 text-white'
                : 'bg-white/10 hover:bg-white/20 text-sky-300'
            }`}
          >
            <Languages className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 3. Floating Translucent Dark Translate Popover (Draggable & Pinnable) */}
      {isOpen && (
        <div
          ref={popoverRef}
          data-allow-copy="true"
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

          {/* Mode Switcher Tabs: Quick Translate vs Academic PE Glossary */}
          <div className="px-4 py-2 bg-white/[0.03] border-b border-white/10 flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setActivePopoverTab('translate')}
              className={`flex-1 h-8 px-2.5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition ${
                activePopoverTab === 'translate'
                  ? 'bg-indigo-500 text-white shadow-sm'
                  : 'bg-white/5 hover:bg-white/10 text-slate-300'
              }`}
            >
              <Languages className="w-3.5 h-3.5" />
              <span>Dịch nhanh</span>
            </button>
            <button
              type="button"
              onClick={() => {
                const found = refreshScreenAcademicTerms();
                setGlossaryFilter(found.length > 0 ? 'screen' : 'all');
                setActivePopoverTab('glossary');
              }}
              className={`flex-1 h-8 px-2.5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition ${
                activePopoverTab === 'glossary'
                  ? 'bg-amber-500 text-slate-950 shadow-sm'
                  : 'bg-white/5 hover:bg-white/10 text-amber-200'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>
                Từ học thuật
                {screenAcademicTerms.length > 0 ? ` (${screenAcademicTerms.length})` : ''}
              </span>
            </button>
          </div>

          {activePopoverTab === 'glossary' ? (
            <div className="flex flex-col flex-1 min-h-0">
              {/* Glossary Search & Scan Header */}
              <div className="px-4 py-2.5 border-b border-white/10 space-y-2 bg-white/[0.02]">
                <div className="flex items-center gap-1.5">
                  <div className="flex-1 flex items-center gap-2 rounded-xl bg-white/10 border border-white/10 px-2.5 h-8 focus-within:border-amber-400/70">
                    <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <input
                      type="text"
                      value={glossarySearch}
                      onChange={(e) => setGlossarySearch(e.target.value)}
                      placeholder="Tìm từ học thuật (VD: Locomotor, RPE, TGfU, Invasion...)"
                      className="flex-1 bg-transparent text-xs text-white placeholder:text-slate-400 focus:outline-none min-w-0"
                    />
                    {glossarySearch && (
                      <button
                        type="button"
                        onClick={() => setGlossarySearch('')}
                        className="text-slate-400 hover:text-white cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const found = refreshScreenAcademicTerms();
                      setGlossarySearch('');
                      setGlossaryFilter(found.length > 0 ? 'screen' : 'all');
                    }}
                    title="Quét lại các từ học thuật đang xuất hiện trên màn hình này"
                    className="h-8 px-2.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/35 text-amber-200 border border-amber-400/30 text-[11px] font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer transition"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>Quét trang</span>
                  </button>
                </div>

                {/* Category Filter Pills */}
                <div className="flex flex-wrap items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setGlossaryFilter('screen')}
                    className={`px-2 py-1 rounded-lg text-[10.5px] font-bold cursor-pointer transition ${
                      glossaryFilter === 'screen'
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-white/8 hover:bg-white/15 text-slate-300'
                    }`}
                  >
                    Trên màn hình ({screenAcademicTerms.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setGlossaryFilter('all')}
                    className={`px-2 py-1 rounded-lg text-[10.5px] font-bold cursor-pointer transition ${
                      glossaryFilter === 'all'
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-white/8 hover:bg-white/15 text-slate-300'
                    }`}
                  >
                    Tất cả ({PE_ACADEMIC_GLOSSARY.length})
                  </button>
                  {(['movement', 'games', 'pedagogy', 'science'] as PeGlossaryCategory[]).map(
                    (cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setGlossaryFilter(cat)}
                        className={`px-2 py-1 rounded-lg text-[10.5px] font-bold cursor-pointer transition ${
                          glossaryFilter === cat
                            ? 'bg-amber-500 text-slate-950'
                            : 'bg-white/8 hover:bg-white/15 text-slate-300'
                        }`}
                      >
                        {PE_GLOSSARY_CATEGORY_META[cat].shortLabel}
                      </button>
                    )
                  )}
                </div>
              </div>

              {/* Academic Terms List */}
              <div className="px-4 py-3 overflow-y-auto flex-1 space-y-2.5 min-h-[200px]">
                {glossaryFilter === 'screen' && !glossarySearch.trim() && (
                  <p className="text-[11px] text-amber-200/90 leading-snug">
                    {screenAcademicTerms.length > 0
                      ? `Đã phát hiện ${screenAcademicTerms.length} thuật ngữ GDTC quốc tế trên màn hình hiện tại — giải thích bằng tiếng Việt đời thường cho giáo viên GDTC:`
                      : 'Chưa thấy từ học thuật nào trên màn hình này — đang hiển thị trọn bộ từ điển GDTC quốc tế bên dưới:'}
                  </p>
                )}

                {filteredGlossaryTerms.length === 0 ? (
                  <div className="py-6 text-center text-xs text-slate-400 space-y-2">
                    <p>Không tìm thấy thuật ngữ "{glossarySearch}" trong từ điển sẵn có.</p>
                    <button
                      type="button"
                      onClick={() => {
                        const q = glossarySearch.trim();
                        if (q) runTranslate(q, { label: 'Tra nhanh từ học thuật' });
                      }}
                      className="px-3 py-1.5 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-white text-xs font-bold cursor-pointer"
                    >
                      Dịch nhanh "{glossarySearch}" ngay
                    </button>
                  </div>
                ) : (
                  filteredGlossaryTerms.map((item) => {
                    const catMeta = PE_GLOSSARY_CATEGORY_META[item.category];
                    return (
                      <div
                        key={item.id}
                        className="rounded-xl bg-white/[0.05] border border-white/10 p-3 space-y-1.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="font-extrabold text-[12.5px] text-amber-300 leading-snug">
                            {item.term}
                          </div>
                          <span
                            className={`px-1.5 py-0.5 rounded text-[9.5px] font-bold border shrink-0 ${catMeta.badgeClass}`}
                          >
                            {catMeta.shortLabel}
                          </span>
                        </div>
                        <div className="text-[12px] font-bold text-white leading-snug">
                          → {item.viShort}
                        </div>
                        <p className="text-[11.5px] text-slate-300 leading-relaxed">
                          {item.viExplain}
                        </p>
                        <p className="text-[11px] text-emerald-300/90 leading-relaxed">
                          {item.example}
                        </p>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          ) : (
            <>
              {/* 1-Click Auto-Translate Whole Screen Strip */}
              <div className="px-4 py-2 bg-indigo-500/15 border-b border-white/10 flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-indigo-200 leading-snug">
                  Dịch tự động toàn màn hình + tự chú thích từ học thuật khó
                </span>
                <button
                  type="button"
                  disabled={isScreenTranslating}
                  onClick={() => {
                    if (isScreenHintsActive) {
                      handleTurnOffScreenHints();
                    } else {
                      handleAutoTranslateCurrentScreen();
                    }
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold inline-flex items-center gap-1 shrink-0 cursor-pointer transition ${
                    isScreenHintsActive
                      ? 'bg-rose-500/80 hover:bg-rose-500 text-white'
                      : 'bg-indigo-500 hover:bg-indigo-400 text-white'
                  }`}
                >
                  {isScreenTranslating ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <ScanText className="w-3 h-3" />
                  )}
                  <span>{isScreenHintsActive ? 'Tắt dịch trang' : 'Dịch cả trang'}</span>
                </button>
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
                  <>
                    <div className="text-[13px] text-slate-100 whitespace-pre-line leading-relaxed font-normal">
                      {translatedText}
                    </div>
                    {detectedTermsInPassage.length > 0 && !findExactAcademicTerm(sourceText) && (
                      <div className="mt-3 rounded-xl bg-amber-500/12 border border-amber-400/25 p-2.5 space-y-2">
                        <div className="text-[11px] font-extrabold text-amber-300 flex items-center gap-1.5">
                          <BookOpen className="w-3.5 h-3.5 shrink-0" />
                          <span>Giải nghĩa {detectedTermsInPassage.length} từ học thuật trong đoạn này:</span>
                        </div>
                        <div className="space-y-1.5">
                          {detectedTermsInPassage.map((term) => (
                            <div key={term.id} className="text-[11.5px] leading-snug">
                              <span className="font-bold text-amber-200">{term.term}:</span>{' '}
                              <span className="text-white font-semibold">{term.viShort}.</span>{' '}
                              <span className="text-slate-300">{term.viExplain}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="py-3 text-xs text-slate-400 leading-relaxed space-y-1.5">
                    <p className="font-semibold text-slate-200">
                      Cách hiểu nhanh giáo án Tiếng Anh & từ học thuật:
                    </p>
                    <p>• Bấm tab <strong>Từ học thuật</strong> ở trên (hoặc nút <strong>Từ học thuật</strong> góc phải) để quét và giải thích ngay các thuật ngữ GDTC lạ trên màn hình bằng tiếng Việt dễ hiểu.</p>
                    <p>• Bấm <strong>Dịch cả trang</strong> để hiện bản dịch Tiếng Việt kèm chú thích thuật ngữ ngay dưới từng mục.</p>
                    <p>• Hoặc bôi đen bất kỳ từ khó nào (VD: <em>Locomotor, RPE, FITT, TGfU, Invasion</em>) để xem giải thích + ví dụ sân tập ngay lập tức.</p>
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
                    {copied ? 'Đã sao chép!' : 'Miễn phí · Có sẵn Từ điển GDTC Quốc tế'}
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
                    placeholder="Nhập từ học thuật hoặc đoạn tiếng Anh để dịch & giải thích..."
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
            </>
          )}
        </div>
      )}
    </div>
  );
};
