import type { WeeklyMasterScheduleRow } from '../types/gdtc';
import { getAppStateDB, safeLocalStorageSet, setAppStateDB } from './db';

export const SCHEDULE_COL_COUNT = 7;

export type ScheduleColKey =
  | 'dayOfWeek'
  | 'period'
  | 'className'
  | 'lessonTitle'
  | 'ppct'
  | 'integrationNotes'
  | 'equipment';

export const SCHEDULE_COL_KEYS: ScheduleColKey[] = [
  'dayOfWeek',
  'period',
  'className',
  'lessonTitle',
  'ppct',
  'integrationNotes',
  'equipment'
];

export const SCHEDULE_COL_LABELS: string[] = [
  'Thứ',
  'Tiết',
  'Lớp',
  'Bài học',
  'PPCT',
  'ND Tích hợp/điều chỉnh',
  'ĐDDH'
];

export interface ScheduleColumnDef {
  id: string;
  label: string;
  widthPct: number;
  isBuiltIn: boolean;
  builtInKey?: ScheduleColKey;
  defaultAlign: 'left' | 'center' | 'right';
  defaultBold?: boolean;
}

export const DEFAULT_SCHEDULE_COLUMNS: ScheduleColumnDef[] = [
  { id: 'dayOfWeek', label: 'Thứ', widthPct: 13, isBuiltIn: true, builtInKey: 'dayOfWeek', defaultAlign: 'center', defaultBold: true },
  { id: 'period', label: 'Tiết', widthPct: 8, isBuiltIn: true, builtInKey: 'period', defaultAlign: 'center', defaultBold: true },
  { id: 'className', label: 'Lớp', widthPct: 9, isBuiltIn: true, builtInKey: 'className', defaultAlign: 'center', defaultBold: true },
  { id: 'lessonTitle', label: 'Bài học', widthPct: 28.5, isBuiltIn: true, builtInKey: 'lessonTitle', defaultAlign: 'left', defaultBold: false },
  { id: 'ppct', label: 'PPCT', widthPct: 9.5, isBuiltIn: true, builtInKey: 'ppct', defaultAlign: 'center', defaultBold: true },
  { id: 'integrationNotes', label: 'ND Tích hợp/điều chỉnh', widthPct: 20, isBuiltIn: true, builtInKey: 'integrationNotes', defaultAlign: 'left', defaultBold: false },
  { id: 'equipment', label: 'ĐDDH', widthPct: 12, isBuiltIn: true, builtInKey: 'equipment', defaultAlign: 'center', defaultBold: false }
];

const COLS_STORAGE_PREFIX = 'gdtc_schedule_cols_w';
const MAX_SCHEDULE_COLS = 14;

export function getScheduleColumnsStorageKey(week: number): string {
  return `${COLS_STORAGE_PREFIX}${week}`;
}

export function normalizeScheduleColumnWidths(cols: ScheduleColumnDef[]): ScheduleColumnDef[] {
  if (!cols.length) return DEFAULT_SCHEDULE_COLUMNS.map((c) => ({ ...c }));
  const enforceReadableFloors = cols.length <= 8;
  const minWidthFor = (c: ScheduleColumnDef): number => {
    if (!enforceReadableFloors) return 4;
    if (c.builtInKey === 'period') return 7.5;
    if (c.builtInKey === 'ppct') return 8.5;
    if (c.builtInKey === 'className') return 8;
    return 4;
  };
  const rawSum = cols.reduce((acc, c) => acc + (Number.isFinite(c.widthPct) && c.widthPct > 0 ? c.widthPct : 8), 0) || 100;
  const scaled = cols.map((c) => {
    const base = Number.isFinite(c.widthPct) && c.widthPct > 0 ? c.widthPct : 8;
    const minW = minWidthFor(c);
    return {
      ...c,
      widthPct: Math.max(minW, Math.round((base / rawSum) * 1000) / 10)
    };
  });
  const total = scaled.reduce((a, b) => a + b.widthPct, 0);
  const diff = Math.round((100 - total) * 10) / 10;
  if (scaled.length > 0 && Math.abs(diff) > 0) {
    // Adjust widest column so total equals exact 100%
    let widestIdx = 0;
    for (let i = 1; i < scaled.length; i++) {
      if (scaled[i].widthPct > scaled[widestIdx].widthPct) widestIdx = i;
    }
    scaled[widestIdx] = {
      ...scaled[widestIdx],
      widthPct: Math.max(minWidthFor(scaled[widestIdx]), Math.round((scaled[widestIdx].widthPct + diff) * 10) / 10)
    };
  }
  return scaled;
}

export function sanitizeScheduleColumns(raw: unknown): ScheduleColumnDef[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    return DEFAULT_SCHEDULE_COLUMNS.map((c) => ({ ...c }));
  }
  const builtInMap = new Map(DEFAULT_SCHEDULE_COLUMNS.map((c) => [c.id, c]));
  const seen = new Set<string>();
  const out: ScheduleColumnDef[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const c = item as Partial<ScheduleColumnDef>;
    const id = String(c.id || '').trim();
    if (!id || seen.has(id)) continue;
    seen.add(id);
    const builtIn = builtInMap.get(id);
    if (builtIn) {
      out.push({
        ...builtIn,
        label: typeof c.label === 'string' && c.label.trim() ? c.label.trim() : builtIn.label,
        widthPct: Number.isFinite(Number(c.widthPct)) && Number(c.widthPct) >= 4 ? Number(c.widthPct) : builtIn.widthPct
      });
    } else if (out.length < MAX_SCHEDULE_COLS) {
      out.push({
        id,
        label: typeof c.label === 'string' && c.label.trim() ? c.label.trim() : 'Cột mới',
        widthPct: Number.isFinite(Number(c.widthPct)) && Number(c.widthPct) >= 4 ? Number(c.widthPct) : 10,
        isBuiltIn: false,
        defaultAlign: c.defaultAlign === 'center' || c.defaultAlign === 'right' ? c.defaultAlign : 'left',
        defaultBold: Boolean(c.defaultBold)
      });
    }
  }
  if (out.length === 0) return DEFAULT_SCHEDULE_COLUMNS.map((c) => ({ ...c }));
  return normalizeScheduleColumnWidths(out);
}

export function loadSavedScheduleColumns(week: number): ScheduleColumnDef[] {
  if (typeof window === 'undefined' || !window.localStorage) {
    return DEFAULT_SCHEDULE_COLUMNS.map((c) => ({ ...c }));
  }
  try {
    const raw = window.localStorage.getItem(getScheduleColumnsStorageKey(week));
    if (!raw) return DEFAULT_SCHEDULE_COLUMNS.map((c) => ({ ...c }));
    return sanitizeScheduleColumns(JSON.parse(raw));
  } catch {
    return DEFAULT_SCHEDULE_COLUMNS.map((c) => ({ ...c }));
  }
}

export async function hydrateScheduleColumnsFromDB(week: number): Promise<ScheduleColumnDef[]> {
  const fromLs = loadSavedScheduleColumns(week);
  const isCustomLs =
    fromLs.length !== DEFAULT_SCHEDULE_COLUMNS.length ||
    fromLs.some((c, i) => c.id !== DEFAULT_SCHEDULE_COLUMNS[i]?.id || c.label !== DEFAULT_SCHEDULE_COLUMNS[i]?.label);
  if (isCustomLs) return fromLs;
  try {
    const fromDb = await getAppStateDB<ScheduleColumnDef[] | null>(getScheduleColumnsStorageKey(week), null);
    if (Array.isArray(fromDb) && fromDb.length > 0) {
      const clean = sanitizeScheduleColumns(fromDb);
      safeLocalStorageSet(getScheduleColumnsStorageKey(week), JSON.stringify(clean));
      return clean;
    }
    return fromLs;
  } catch {
    return fromLs;
  }
}

export function saveScheduleColumns(week: number, cols: ScheduleColumnDef[]): void {
  const clean = sanitizeScheduleColumns(cols);
  const key = getScheduleColumnsStorageKey(week);
  const isDefault =
    clean.length === DEFAULT_SCHEDULE_COLUMNS.length &&
    clean.every(
      (c, i) =>
        c.id === DEFAULT_SCHEDULE_COLUMNS[i].id &&
        c.label === DEFAULT_SCHEDULE_COLUMNS[i].label &&
        Math.abs(c.widthPct - DEFAULT_SCHEDULE_COLUMNS[i].widthPct) < 0.2
    );
  if (typeof window !== 'undefined' && window.localStorage) {
    if (isDefault) {
      try {
        window.localStorage.removeItem(key);
      } catch {
        // ignore
      }
    } else {
      safeLocalStorageSet(key, JSON.stringify(clean));
    }
  }
  setAppStateDB(key, isDefault ? null : clean).catch(() => {});
}

export function hasCustomScheduleColumns(cols: ScheduleColumnDef[]): boolean {
  if (cols.length !== DEFAULT_SCHEDULE_COLUMNS.length) return true;
  return cols.some(
    (c, i) =>
      c.id !== DEFAULT_SCHEDULE_COLUMNS[i].id ||
      c.label !== DEFAULT_SCHEDULE_COLUMNS[i].label
  );
}

/**
 * Represents a merged rectangular cell block in the Weekly Master Schedule Table.
 * - Vertical merge (same column across multiple rows): rowIds.length > 1, colSpan === 1
 * - Horizontal merge (multiple columns in same row): rowIds.length === 1, colSpan > 1
 * - Block merge (multiple rows x multiple columns): rowIds.length > 1, colSpan > 1
 */
export interface ScheduleMergeRegion {
  id: string;
  /** First (anchor) row ID of the merged region */
  startRowId: string;
  /** Ordered row IDs covered vertically by this region */
  rowIds: string[];
  /** Starting column index (0..6) */
  startCol: number;
  /** Horizontal column span (1..7) */
  colSpan: number;
  /** Optional custom text override (used primarily for horizontal / multi-col merges) */
  mergedText?: string;
}

export interface AutoMergeColumnOptions {
  dayOfWeek?: boolean;
  lessonTitle?: boolean;
  ppct?: boolean;
  integrationNotes?: boolean;
  equipment?: boolean;
}

export const DEFAULT_AUTO_MERGE_COLUMNS: Required<AutoMergeColumnOptions> = {
  dayOfWeek: true,
  lessonTitle: true,
  ppct: true,
  integrationNotes: true,
  equipment: true
};

export interface ScheduleRenderedCell {
  rowIndex: number;
  colIndex: number;
  rowSpan: number;
  colSpan: number;
  /** True if this cell is covered by another anchor cell above/left (skip rendering in HTML; emit vMerge continue in DOCX) */
  hidden: boolean;
  /** True if covered ONLY by a vertical merge from above (needed by OOXML DOCX to emit <w:vMerge/> continuation cell) */
  isVerticalContinuation: boolean;
  /** True if covered by a horizontal gridSpan from the left in the same row (skip emitting <w:tc> in DOCX) */
  isHorizontalContinuation: boolean;
  /** Width span (for vertical continuation cells that also had a horizontal gridSpan on the anchor row) */
  continuationColSpan: number;
  /** Associated merge region if this cell belongs to a merged block */
  region: ScheduleMergeRegion | null;
}

const LEGACY_STORAGE_PREFIX = 'gdtc_schedule_merges_w';
const STORAGE_PREFIX = 'gdtc_schedule_merges_v2_w';
const ROW_ORDER_TS_PREFIX = 'gdtc_schedule_order_ts_v2_w';
const GLOBAL_TEMPLATE_STORAGE_KEY = 'gdtc_schedule_default_merge_template_v2';

interface SavedScheduleMergesEnvelope {
  version: 2;
  updatedAt: number;
  merges: ScheduleMergeRegion[];
}

export function getScheduleMergesStorageKey(week: number): string {
  return `${STORAGE_PREFIX}${week}`;
}

export function markScheduleRowOrderEdited(week: number, ts: number = Date.now()): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  safeLocalStorageSet(`${ROW_ORDER_TS_PREFIX}${week}`, String(ts));
}

export function getScheduleRowOrderEditedAt(week: number): number {
  if (typeof window === 'undefined' || !window.localStorage) return 0;
  try {
    const raw = window.localStorage.getItem(`${ROW_ORDER_TS_PREFIX}${week}`);
    const n = raw ? Number(raw) : 0;
    return Number.isFinite(n) && n > 0 ? n : 0;
  } catch {
    return 0;
  }
}

export function clearScheduleRowOrderEdited(week: number): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.removeItem(`${ROW_ORDER_TS_PREFIX}${week}`);
  } catch {
    // ignore
  }
}

function parseSavedMergesEnvelope(raw: unknown): SavedScheduleMergesEnvelope | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = raw as Partial<SavedScheduleMergesEnvelope>;
  if (obj.version !== 2 || !Array.isArray(obj.merges)) return null;
  return {
    version: 2,
    updatedAt: typeof obj.updatedAt === 'number' && Number.isFinite(obj.updatedAt) ? obj.updatedAt : 0,
    merges: sanitizeScheduleMerges(obj.merges)
  };
}

function loadSavedScheduleMergesEnvelope(week: number): SavedScheduleMergesEnvelope | null {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  try {
    const raw = window.localStorage.getItem(getScheduleMergesStorageKey(week));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parseSavedMergesEnvelope(parsed);
  } catch {
    return null;
  }
}

export function hasSavedScheduleMerges(week: number): boolean {
  const env = loadSavedScheduleMergesEnvelope(week);
  if (!env) return false;
  const globalTpl = loadGlobalScheduleMergeTemplate();
  if (globalTpl && env.updatedAt < globalTpl.updatedAt) {
    return false;
  }
  return true;
}

export function loadSavedScheduleMerges(week: number): ScheduleMergeRegion[] {
  const env = loadSavedScheduleMergesEnvelope(week);
  if (!env) return [];
  const globalTpl = loadGlobalScheduleMergeTemplate();
  if (globalTpl && env.updatedAt < globalTpl.updatedAt) {
    return [];
  }
  return env.merges;
}

export async function hydrateScheduleMergesFromDB(week: number): Promise<ScheduleMergeRegion[] | null> {
  const globalTpl = loadGlobalScheduleMergeTemplate();
  const minTs = globalTpl?.updatedAt ?? 0;

  const fromLs = loadSavedScheduleMergesEnvelope(week);
  if (fromLs && fromLs.updatedAt >= minTs) {
    return fromLs.merges;
  }
  try {
    const rawDb = await getAppStateDB<unknown>(getScheduleMergesStorageKey(week), null);
    const fromDb = parseSavedMergesEnvelope(rawDb);
    if (!fromDb) return null;
    // Reject any IndexedDB entry older than the latest Global Default Template ("Mặc định 35 tuần")
    if (fromDb.updatedAt < minTs) {
      return null;
    }
    safeLocalStorageSet(getScheduleMergesStorageKey(week), JSON.stringify(fromDb));
    return fromDb.merges;
  } catch {
    return null;
  }
}

export function saveScheduleMerges(
  week: number,
  regions: ScheduleMergeRegion[],
  updatedAt: number = Date.now()
): void {
  const clean = sanitizeScheduleMerges(regions);
  const envelope: SavedScheduleMergesEnvelope = {
    version: 2,
    updatedAt,
    merges: clean
  };
  const key = getScheduleMergesStorageKey(week);
  if (typeof window !== 'undefined' && window.localStorage) {
    // Always persist envelope (including merges: [] when user intentionally unmerges all)
    // so unedited weeks inherit the default/global template while explicitly unmerged weeks stay unmerged!
    safeLocalStorageSet(key, JSON.stringify(envelope));
  }
  setAppStateDB(key, envelope).catch(() => {});
}

export function clearSavedScheduleMergesForWeek(week: number): Promise<void> {
  const key = getScheduleMergesStorageKey(week);
  const legacyKey = `${LEGACY_STORAGE_PREFIX}${week}`;
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.removeItem(key);
      window.localStorage.removeItem(legacyKey);
    } catch {
      // ignore
    }
  }
  return Promise.all([
    setAppStateDB(key, null).catch(() => {}),
    setAppStateDB(legacyKey, null).catch(() => {})
  ]).then(() => undefined);
}

export function sanitizeScheduleMerges(
  raw: unknown,
  maxCols: number = MAX_SCHEDULE_COLS
): ScheduleMergeRegion[] {
  if (!Array.isArray(raw)) return [];
  const out: ScheduleMergeRegion[] = [];
  const seenIds = new Set<string>();
  const colCap = Math.max(SCHEDULE_COL_COUNT, maxCols);
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const r = item as Partial<ScheduleMergeRegion>;
    const rowIds = Array.isArray(r.rowIds)
      ? Array.from(new Set(r.rowIds.map((x) => String(x || '').trim()).filter(Boolean)))
      : [];
    const startCol = Math.max(0, Math.min(colCap - 1, Number(r.startCol ?? 0) | 0));
    const colSpan = Math.max(
      1,
      Math.min(colCap - startCol, Number(r.colSpan ?? 1) | 0)
    );
    if (rowIds.length === 0) continue;
    if (rowIds.length === 1 && colSpan === 1) continue;
    const id =
      typeof r.id === 'string' && r.id.trim()
        ? r.id.trim()
        : `m_${rowIds[0]}_c${startCol}_${rowIds.length}x${colSpan}`;
    if (seenIds.has(id)) continue;
    seenIds.add(id);
    out.push({
      id,
      startRowId: rowIds[0],
      rowIds,
      startCol,
      colSpan,
      mergedText: typeof r.mergedText === 'string' ? r.mergedText : undefined
    });
  }
  return out;
}

export function normalizeCompareText(str: string | number | undefined | null): string {
  return String(str ?? '')
    .toLowerCase()
    .normalize('NFC')
    .replace(/\s+/g, ' ')
    .trim();
}

export function getRowCellRawText(
  row: WeeklyMasterScheduleRow,
  colIndex: number,
  columns?: ScheduleColumnDef[]
): string {
  if (columns && columns[colIndex]) {
    const col = columns[colIndex];
    if (col.isBuiltIn && col.builtInKey) {
      const val = row[col.builtInKey];
      return val === undefined || val === null ? '' : String(val);
    }
    return row.extraCells?.[col.id] ?? '';
  }
  const key = SCHEDULE_COL_KEYS[colIndex];
  if (!key) return '';
  const val = row[key];
  return val === undefined || val === null ? '' : String(val);
}

export function setRowCellRawText(
  row: WeeklyMasterScheduleRow,
  colIndex: number,
  value: string,
  columns?: ScheduleColumnDef[]
): WeeklyMasterScheduleRow {
  const col = columns?.[colIndex];
  if (col && !col.isBuiltIn) {
    return {
      ...row,
      extraCells: {
        ...(row.extraCells || {}),
        [col.id]: value
      }
    };
  }
  const key = col?.builtInKey || SCHEDULE_COL_KEYS[colIndex];
  if (!key) return row;
  if (key === 'period' || key === 'ppct') {
    const parsed = parseInt(value, 10);
    return { ...row, [key]: Number.isFinite(parsed) && parsed > 0 ? parsed : row[key] };
  }
  return { ...row, [key]: value };
}

/**
 * Checks whether two schedule rows belong to the same grade and teach the exact same lesson.
 */
export function isSameGradeAndLesson(
  a: WeeklyMasterScheduleRow,
  b: WeeklyMasterScheduleRow
): boolean {
  if (!a || !b) return false;
  if (Number(a.grade) !== Number(b.grade)) return false;
  const titleA = normalizeCompareText(a.lessonTitle);
  const titleB = normalizeCompareText(b.lessonTitle);
  const samePpct = Number(a.ppct) === Number(b.ppct);
  if (titleA && titleB) {
    return samePpct && titleA === titleB;
  }
  return samePpct;
}

/**
 * Groups rows so classes of the same grade teaching the same lesson sit consecutively
 * (preserving the first-seen order of each grade+lesson group so chronological flow stays natural).
 */
export function groupScheduleRowsByGradeAndLesson(
  rows: WeeklyMasterScheduleRow[]
): WeeklyMasterScheduleRow[] {
  const groups = new Map<string, WeeklyMasterScheduleRow[]>();
  const orderedKeys: string[] = [];

  for (const row of rows) {
    const key = `g${row.grade}::p${row.ppct}::${normalizeCompareText(row.lessonTitle)}`;
    if (!groups.has(key)) {
      groups.set(key, []);
      orderedKeys.push(key);
    }
    groups.get(key)!.push(row);
  }

  const result: WeeklyMasterScheduleRow[] = [];
  for (const key of orderedKeys) {
    result.push(...(groups.get(key) || []));
  }
  return result;
}

/**
 * Automatically generates vertical merge regions for consecutive rows of the SAME GRADE
 * that share the SAME LESSON (plus consecutive identical Thứ/Buổi within the same grade/day block).
 */
export function buildAutoSameGradeLessonMerges(
  rows: WeeklyMasterScheduleRow[],
  options: AutoMergeColumnOptions = DEFAULT_AUTO_MERGE_COLUMNS,
  columns: ScheduleColumnDef[] = DEFAULT_SCHEDULE_COLUMNS
): ScheduleMergeRegion[] {
  const opts = { ...DEFAULT_AUTO_MERGE_COLUMNS, ...options };
  const regions: ScheduleMergeRegion[] = [];
  if (!rows || rows.length < 2) return regions;

  const findColIdx = (builtInKey: ScheduleColKey) =>
    columns.findIndex((c) => c.isBuiltIn && c.builtInKey === builtInKey);

  const dayColIdx = findColIdx('dayOfWeek');
  const lessonColIdx = findColIdx('lessonTitle');
  const ppctColIdx = findColIdx('ppct');
  const integColIdx = findColIdx('integrationNotes');
  const equipColIdx = findColIdx('equipment');

  // 1. Merge consecutive identical "Thứ" when same dayOfWeek & same grade
  if (opts.dayOfWeek && dayColIdx >= 0) {
    let i = 0;
    while (i < rows.length) {
      let j = i + 1;
      const dayI = normalizeCompareText(rows[i].dayOfWeek);
      while (
        j < rows.length &&
        dayI &&
        normalizeCompareText(rows[j].dayOfWeek) === dayI &&
        Number(rows[j].grade) === Number(rows[i].grade)
      ) {
        j++;
      }
      if (j - i >= 2) {
        const sliceIds = rows.slice(i, j).map((r) => r.id);
        regions.push({
          id: `auto_day_${sliceIds[0]}_${sliceIds.length}`,
          startRowId: sliceIds[0],
          rowIds: sliceIds,
          startCol: dayColIdx,
          colSpan: 1
        });
      }
      i = j;
    }
  }

  // 2. Find contiguous runs of rows belonging to the same grade & same lesson
  let i = 0;
  while (i < rows.length) {
    let j = i + 1;
    while (j < rows.length && isSameGradeAndLesson(rows[i], rows[j])) {
      j++;
    }
    if (j - i >= 2) {
      const groupRows = rows.slice(i, j);
      const groupIds = groupRows.map((r) => r.id);

      // Bài học
      if (opts.lessonTitle && lessonColIdx >= 0) {
        regions.push({
          id: `auto_lesson_${groupIds[0]}_${groupIds.length}`,
          startRowId: groupIds[0],
          rowIds: groupIds,
          startCol: lessonColIdx,
          colSpan: 1
        });
      }

      // PPCT
      if (opts.ppct && ppctColIdx >= 0) {
        regions.push({
          id: `auto_ppct_${groupIds[0]}_${groupIds.length}`,
          startRowId: groupIds[0],
          rowIds: groupIds,
          startCol: ppctColIdx,
          colSpan: 1
        });
      }

      // ND Tích hợp/điều chỉnh — merge contiguous sub-runs with matching integration text
      if (opts.integrationNotes && integColIdx >= 0) {
        let k = 0;
        while (k < groupRows.length) {
          let m = k + 1;
          const noteK = normalizeCompareText(groupRows[k].integrationNotes);
          while (
            m < groupRows.length &&
            normalizeCompareText(groupRows[m].integrationNotes) === noteK
          ) {
            m++;
          }
          if (m - k >= 2) {
            const subIds = groupRows.slice(k, m).map((r) => r.id);
            regions.push({
              id: `auto_integ_${subIds[0]}_${subIds.length}`,
              startRowId: subIds[0],
              rowIds: subIds,
              startCol: integColIdx,
              colSpan: 1
            });
          }
          k = m;
        }
      }

      // ĐDDH — merge contiguous sub-runs with matching equipment text
      if (opts.equipment && equipColIdx >= 0) {
        let k = 0;
        while (k < groupRows.length) {
          let m = k + 1;
          const eqK = normalizeCompareText(groupRows[k].equipment);
          while (
            m < groupRows.length &&
            normalizeCompareText(groupRows[m].equipment) === eqK
          ) {
            m++;
          }
          if (m - k >= 2) {
            const subIds = groupRows.slice(k, m).map((r) => r.id);
            regions.push({
              id: `auto_eq_${subIds[0]}_${subIds.length}`,
              startRowId: subIds[0],
              rowIds: subIds,
              startCol: equipColIdx,
              colSpan: 1
            });
          }
          k = m;
        }
      }
    }
    i = j;
  }

  return regions;
}

/**
 * Resolves a validated, non-overlapping 2D matrix of ScheduleRenderedCell for the given rows & merge regions.
 * Only contiguous row runs present in `rows` are activated, so filtering grades or reordering rows never corrupts the table layout!
 */
export function buildScheduleMergeGrid(
  rows: WeeklyMasterScheduleRow[],
  regions: ScheduleMergeRegion[],
  colCount: number = SCHEDULE_COL_COUNT
): ScheduleRenderedCell[][] {
  const rowCount = rows.length;
  const safeColCount = Math.max(1, colCount);
  const grid: ScheduleRenderedCell[][] = Array.from({ length: rowCount }, (_, rIdx) =>
    Array.from({ length: safeColCount }, (_, cIdx) => ({
      rowIndex: rIdx,
      colIndex: cIdx,
      rowSpan: 1,
      colSpan: 1,
      hidden: false,
      isVerticalContinuation: false,
      isHorizontalContinuation: false,
      continuationColSpan: 1,
      region: null
    }))
  );

  if (rowCount === 0 || !regions || regions.length === 0) return grid;

  const rowIndexById = new Map<string, number>();
  rows.forEach((row, idx) => rowIndexById.set(row.id, idx));

  const occupied = Array.from({ length: rowCount }, () =>
    Array<boolean>(safeColCount).fill(false)
  );

  for (const region of regions) {
    // Map region rowIds to visible row indices and verify they form a contiguous vertical run
    const indices = region.rowIds
      .map((id) => rowIndexById.get(id))
      .filter((idx): idx is number => typeof idx === 'number')
      .sort((a, b) => a - b);

    if (indices.length === 0) continue;

    // Extract longest contiguous run starting from indices[0] (or split cleanly if rows were filtered)
    let contiguousEnd = 0;
    while (
      contiguousEnd + 1 < indices.length &&
      indices[contiguousEnd + 1] === indices[contiguousEnd] + 1
    ) {
      contiguousEnd++;
    }
    const startR = indices[0];
    const rowSpan = contiguousEnd + 1;
    if (region.startCol < 0 || region.startCol >= safeColCount) continue;
    const startC = region.startCol;
    const colSpan = Math.max(1, Math.min(safeColCount - startC, region.colSpan));

    if (rowSpan === 1 && colSpan === 1) continue;

    // Check overlap with already-placed regions
    let hasOverlap = false;
    for (let r = startR; r < startR + rowSpan && !hasOverlap; r++) {
      for (let c = startC; c < startC + colSpan; c++) {
        if (occupied[r][c]) {
          hasOverlap = true;
          break;
        }
      }
    }
    if (hasOverlap) continue;

    // Place anchor and covered cells
    for (let r = startR; r < startR + rowSpan; r++) {
      for (let c = startC; c < startC + colSpan; c++) {
        occupied[r][c] = true;
        if (r === startR && c === startC) {
          grid[r][c] = {
            rowIndex: r,
            colIndex: c,
            rowSpan,
            colSpan,
            hidden: false,
            isVerticalContinuation: false,
            isHorizontalContinuation: false,
            continuationColSpan: colSpan,
            region
          };
        } else if (c === startC) {
          // Same left column, lower row -> vertical continuation cell (needed for DOCX <w:vMerge/>)
          grid[r][c] = {
            rowIndex: r,
            colIndex: c,
            rowSpan: 1,
            colSpan: 1,
            hidden: true,
            isVerticalContinuation: true,
            isHorizontalContinuation: false,
            continuationColSpan: colSpan,
            region
          };
        } else {
          // Covered horizontally by gridSpan on either anchor row or lower row
          grid[r][c] = {
            rowIndex: r,
            colIndex: c,
            rowSpan: 1,
            colSpan: 1,
            hidden: true,
            isVerticalContinuation: false,
            isHorizontalContinuation: true,
            continuationColSpan: 1,
            region
          };
        }
      }
    }
  }

  return grid;
}

/**
 * Merges a user-selected rectangular range [r1..r2] x [c1..c2] on `rows`.
 * Automatically removes any existing regions intersecting the target rectangle so merges never corrupt the grid.
 */
export function mergeScheduleRange(
  rows: WeeklyMasterScheduleRow[],
  existingRegions: ScheduleMergeRegion[],
  r1: number,
  c1: number,
  r2: number,
  c2: number,
  columns?: ScheduleColumnDef[]
): ScheduleMergeRegion[] {
  const colCount = columns?.length || SCHEDULE_COL_COUNT;
  const minR = Math.max(0, Math.min(r1, r2));
  const maxR = Math.min(rows.length - 1, Math.max(r1, r2));
  const minC = Math.max(0, Math.min(c1, c2));
  const maxC = Math.min(colCount - 1, Math.max(c1, c2));

  const rowSpan = maxR - minR + 1;
  const colSpan = maxC - minC + 1;
  if (rowSpan <= 0 || colSpan <= 0 || (rowSpan === 1 && colSpan === 1)) {
    return existingRegions;
  }

  const targetRowIds = rows.slice(minR, maxR + 1).map((r) => r.id);
  const targetRowIdSet = new Set(targetRowIds);

  // Drop any existing region that overlaps our target rectangle
  const nonOverlapping = existingRegions.filter((reg) => {
    const regRowHit = reg.rowIds.some((id) => targetRowIdSet.has(id));
    if (!regRowHit) return true;
    const regColStart = reg.startCol;
    const regColEnd = reg.startCol + reg.colSpan - 1;
    const colOverlap = !(regColEnd < minC || regColStart > maxC);
    return !colOverlap;
  });

  // For horizontal / multi-col merges, compute a clean default combined text from unique non-empty cells
  let mergedText: string | undefined = undefined;
  if (colSpan > 1) {
    const parts: string[] = [];
    const seen = new Set<string>();
    for (let r = minR; r <= maxR; r++) {
      for (let c = minC; c <= maxC; c++) {
        const txt = getRowCellRawText(rows[r], c, columns).trim();
        const norm = normalizeCompareText(txt);
        if (txt && !seen.has(norm)) {
          seen.add(norm);
          parts.push(txt);
        }
      }
    }
    mergedText = parts.join(' · ');
  }

  const newRegion: ScheduleMergeRegion = {
    id: `manual_${targetRowIds[0]}_c${minC}_${rowSpan}x${colSpan}_${Date.now()}`,
    startRowId: targetRowIds[0],
    rowIds: targetRowIds,
    startCol: minC,
    colSpan,
    mergedText
  };

  return [...nonOverlapping, newRegion];
}

/**
 * Unmerges any region overlapping the given cell (rowId, colIndex).
 */
export function unmergeScheduleAtCell(
  existingRegions: ScheduleMergeRegion[],
  rowId: string,
  colIndex: number
): ScheduleMergeRegion[] {
  return existingRegions.filter((reg) => {
    const rowHit = reg.rowIds.includes(rowId);
    const colHit = colIndex >= reg.startCol && colIndex < reg.startCol + reg.colSpan;
    return !(rowHit && colHit);
  });
}

/**
 * Unmerges all regions overlapping a rectangular selection.
 */
export function unmergeScheduleInRange(
  rows: WeeklyMasterScheduleRow[],
  existingRegions: ScheduleMergeRegion[],
  r1: number,
  c1: number,
  r2: number,
  c2: number,
  colCount: number = SCHEDULE_COL_COUNT
): ScheduleMergeRegion[] {
  const minR = Math.max(0, Math.min(r1, r2));
  const maxR = Math.min(rows.length - 1, Math.max(r1, r2));
  const minC = Math.max(0, Math.min(c1, c2));
  const maxC = Math.min(colCount - 1, Math.max(c1, c2));
  const targetRowIdSet = new Set(rows.slice(minR, maxR + 1).map((r) => r.id));

  return existingRegions.filter((reg) => {
    const rowHit = reg.rowIds.some((id) => targetRowIdSet.has(id));
    if (!rowHit) return true;
    const regColEnd = reg.startCol + reg.colSpan - 1;
    const colOverlap = !(regColEnd < minC || reg.startCol > maxC);
    return !colOverlap;
  });
}

/**
 * Helper to sum column widths (percentage or twips) across [startCol, startCol + colSpan).
 */
export function sumSpannedWidths(widths: number[], startCol: number, colSpan: number): number {
  let sum = 0;
  for (let c = startCol; c < startCol + colSpan && c < widths.length; c++) {
    sum += Number(widths[c]) || 0;
  }
  return Math.round(sum * 100) / 100;
}

/**
 * Per-cell formatting overrides for the Weekly Schedule Table (synced to Print, Word .doc & Native .docx).
 */
export interface ScheduleCellStyle {
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  align?: 'left' | 'center' | 'right';
  vAlign?: 'top' | 'middle' | 'bottom';
  fontSize?: number; // pt (8..18)
  textColor?: string; // 6-digit hex '#rrggbb'
  bgColor?: string; // 6-digit hex '#rrggbb'
}

export type ScheduleCellStyleMap = Record<string, ScheduleCellStyle>;

const STYLE_STORAGE_PREFIX = 'gdtc_schedule_styles_w';
const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

export function getScheduleCellStyleKey(rowId: string, colIndex: number): string {
  return `${rowId}:${colIndex}`;
}

export function getScheduleStylesStorageKey(week: number): string {
  return `${STYLE_STORAGE_PREFIX}${week}`;
}

export function sanitizeScheduleCellStyles(raw: unknown): ScheduleCellStyleMap {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: ScheduleCellStyleMap = {};
  for (const [key, val] of Object.entries(raw as Record<string, unknown>)) {
    if (!key || !val || typeof val !== 'object') continue;
    const s = val as Partial<ScheduleCellStyle>;
    const clean: ScheduleCellStyle = {};
    if (typeof s.bold === 'boolean') clean.bold = s.bold;
    if (typeof s.italic === 'boolean') clean.italic = s.italic;
    if (typeof s.underline === 'boolean') clean.underline = s.underline;
    if (s.align === 'left' || s.align === 'center' || s.align === 'right') clean.align = s.align;
    if (s.vAlign === 'top' || s.vAlign === 'middle' || s.vAlign === 'bottom') clean.vAlign = s.vAlign;
    if (typeof s.fontSize === 'number' && Number.isFinite(s.fontSize)) {
      clean.fontSize = Math.max(8, Math.min(18, Math.round(s.fontSize)));
    }
    if (typeof s.textColor === 'string' && HEX_COLOR_RE.test(s.textColor.trim())) {
      clean.textColor = s.textColor.trim();
    }
    if (typeof s.bgColor === 'string' && HEX_COLOR_RE.test(s.bgColor.trim())) {
      clean.bgColor = s.bgColor.trim();
    }
    if (Object.keys(clean).length > 0) {
      out[key] = clean;
    }
  }
  return out;
}

export function loadSavedScheduleCellStyles(week: number): ScheduleCellStyleMap {
  if (typeof window === 'undefined' || !window.localStorage) return {};
  try {
    const raw = window.localStorage.getItem(getScheduleStylesStorageKey(week));
    if (!raw) return {};
    return sanitizeScheduleCellStyles(JSON.parse(raw));
  } catch {
    return {};
  }
}

export async function hydrateScheduleCellStylesFromDB(week: number): Promise<ScheduleCellStyleMap> {
  const fromLs = loadSavedScheduleCellStyles(week);
  if (Object.keys(fromLs).length > 0) return fromLs;
  try {
    const fromDb = await getAppStateDB<ScheduleCellStyleMap>(getScheduleStylesStorageKey(week), {});
    const clean = sanitizeScheduleCellStyles(fromDb);
    if (Object.keys(clean).length > 0) {
      safeLocalStorageSet(getScheduleStylesStorageKey(week), JSON.stringify(clean));
    }
    return clean;
  } catch {
    return fromLs;
  }
}

export function saveScheduleCellStyles(week: number, styles: ScheduleCellStyleMap): void {
  const clean = sanitizeScheduleCellStyles(styles);
  const key = getScheduleStylesStorageKey(week);
  if (typeof window !== 'undefined' && window.localStorage) {
    if (Object.keys(clean).length === 0) {
      try {
        window.localStorage.removeItem(key);
      } catch {
        // ignore
      }
    } else {
      safeLocalStorageSet(key, JSON.stringify(clean));
    }
  }
  setAppStateDB(key, clean).catch(() => {});
}

/**
 * Inserts a new custom column at `insertAtIndex` (0..columns.length),
 * automatically shifting existing merge regions and cell style column indices.
 */
export function insertScheduleColumn(
  columns: ScheduleColumnDef[],
  merges: ScheduleMergeRegion[],
  styles: ScheduleCellStyleMap,
  insertAtIndex: number,
  label?: string
): {
  columns: ScheduleColumnDef[];
  merges: ScheduleMergeRegion[];
  styles: ScheduleCellStyleMap;
  newCol: ScheduleColumnDef;
} | null {
  if (columns.length >= MAX_SCHEDULE_COLS) return null;
  const idx = Math.max(0, Math.min(columns.length, insertAtIndex));
  const customCount = columns.filter((c) => !c.isBuiltIn).length + 1;
  const newCol: ScheduleColumnDef = {
    id: `custom_col_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    label: (label || '').trim() || (customCount === 1 ? 'Ghi chú' : `Cột ${customCount}`),
    widthPct: 10,
    isBuiltIn: false,
    defaultAlign: 'left',
    defaultBold: false
  };

  const nextColsRaw = [...columns];
  nextColsRaw.splice(idx, 0, newCol);
  const nextColumns = normalizeScheduleColumnWidths(nextColsRaw);

  const nextMerges = merges.map((m) => {
    if (m.startCol >= idx) {
      return { ...m, startCol: m.startCol + 1 };
    }
    if (m.startCol < idx && m.startCol + m.colSpan > idx) {
      return { ...m, colSpan: m.colSpan + 1 };
    }
    return m;
  });

  const nextStyles: ScheduleCellStyleMap = {};
  for (const [k, v] of Object.entries(styles)) {
    const sep = k.lastIndexOf(':');
    if (sep <= 0) continue;
    const rowId = k.slice(0, sep);
    const colIdx = parseInt(k.slice(sep + 1), 10);
    if (!Number.isFinite(colIdx)) continue;
    const shifted = colIdx >= idx ? colIdx + 1 : colIdx;
    nextStyles[getScheduleCellStyleKey(rowId, shifted)] = v;
  }

  return { columns: nextColumns, merges: nextMerges, styles: nextStyles, newCol };
}

/**
 * Deletes a custom (non-built-in) column at `colIndex`, shifting merges and cell styles cleanly.
 */
export function deleteScheduleColumn(
  columns: ScheduleColumnDef[],
  merges: ScheduleMergeRegion[],
  styles: ScheduleCellStyleMap,
  colIndex: number
): {
  columns: ScheduleColumnDef[];
  merges: ScheduleMergeRegion[];
  styles: ScheduleCellStyleMap;
} | null {
  const target = columns[colIndex];
  if (!target || target.isBuiltIn || columns.length <= 1) return null;

  const nextColsRaw = columns.filter((_, i) => i !== colIndex);
  const nextColumns = normalizeScheduleColumnWidths(nextColsRaw);

  const nextMerges: ScheduleMergeRegion[] = [];
  for (const m of merges) {
    const endCol = m.startCol + m.colSpan - 1;
    if (endCol < colIndex) {
      nextMerges.push(m);
    } else if (m.startCol > colIndex) {
      nextMerges.push({ ...m, startCol: m.startCol - 1 });
    } else {
      // Column falls inside [startCol..endCol]
      const newSpan = m.colSpan - 1;
      if (newSpan >= 1 && (m.rowIds.length > 1 || newSpan > 1)) {
        nextMerges.push({ ...m, colSpan: newSpan });
      }
    }
  }

  const nextStyles: ScheduleCellStyleMap = {};
  for (const [k, v] of Object.entries(styles)) {
    const sep = k.lastIndexOf(':');
    if (sep <= 0) continue;
    const rowId = k.slice(0, sep);
    const c = parseInt(k.slice(sep + 1), 10);
    if (!Number.isFinite(c) || c === colIndex) continue;
    const shifted = c > colIndex ? c - 1 : c;
    nextStyles[getScheduleCellStyleKey(rowId, shifted)] = v;
  }

  return { columns: nextColumns, merges: nextMerges, styles: nextStyles };
}

/**
 * Smart Move for a single row or contiguous block of rows [startIdx..endIdx] up (-1) or down (+1).
 * If moving past an adjacent row that belongs to a multi-row merged group NOT overlapping the moving block,
 * jumps cleanly over the entire merged group so neighboring merged blocks never get shattered!
 */
export function moveScheduleRowBlock(
  rows: WeeklyMasterScheduleRow[],
  merges: ScheduleMergeRegion[],
  startIdx: number,
  endIdx: number,
  direction: -1 | 1
): {
  rows: WeeklyMasterScheduleRow[];
  newStartIdx: number;
  newEndIdx: number;
  jumpedBlockSize: number;
} | null {
  const minR = Math.max(0, Math.min(startIdx, endIdx));
  const maxR = Math.min(rows.length - 1, Math.max(startIdx, endIdx));
  if (minR > maxR) return null;

  const movingIdSet = new Set(rows.slice(minR, maxR + 1).map((r) => r.id));
  const indexById = new Map(rows.map((r, i) => [r.id, i]));

  if (direction === -1) {
    if (minR <= 0) return null;
    // Determine insertion index above minR: jump over any external vertical merge group that ends at minR - 1
    let destIdx = minR - 1;
    let expanded = true;
    while (expanded) {
      expanded = false;
      const destRowId = rows[destIdx]?.id;
      if (!destRowId) break;
      for (const m of merges) {
        if (m.rowIds.length <= 1) continue;
        if (!m.rowIds.includes(destRowId)) continue;
        // Skip merges that also include any moving row (moving inside same group -> normal 1-row step)
        if (m.rowIds.some((id) => movingIdSet.has(id))) continue;
        const mIndices = m.rowIds
          .map((id) => indexById.get(id))
          .filter((n): n is number => typeof n === 'number');
        const mMin = Math.min(...mIndices);
        if (mMin < destIdx) {
          destIdx = mMin;
          expanded = true;
        }
      }
    }
    const block = rows.slice(minR, maxR + 1);
    const remaining = [...rows.slice(0, minR), ...rows.slice(maxR + 1)];
    remaining.splice(destIdx, 0, ...block);
    return {
      rows: remaining,
      newStartIdx: destIdx,
      newEndIdx: destIdx + block.length - 1,
      jumpedBlockSize: minR - destIdx
    };
  } else {
    if (maxR >= rows.length - 1) return null;
    // Determine last index below maxR to jump past any external vertical merge group starting at maxR + 1
    let targetEnd = maxR + 1;
    let expanded = true;
    while (expanded) {
      expanded = false;
      const targetRowId = rows[targetEnd]?.id;
      if (!targetRowId) break;
      for (const m of merges) {
        if (m.rowIds.length <= 1) continue;
        if (!m.rowIds.includes(targetRowId)) continue;
        if (m.rowIds.some((id) => movingIdSet.has(id))) continue;
        const mIndices = m.rowIds
          .map((id) => indexById.get(id))
          .filter((n): n is number => typeof n === 'number');
        const mMax = Math.max(...mIndices);
        if (mMax > targetEnd) {
          targetEnd = mMax;
          expanded = true;
        }
      }
    }
    const block = rows.slice(minR, maxR + 1);
    const jumped = targetEnd - maxR;
    const remaining = [...rows.slice(0, minR), ...rows.slice(maxR + 1)];
    const insertIdx = minR + jumped;
    remaining.splice(insertIdx, 0, ...block);
    return {
      rows: remaining,
      newStartIdx: insertIdx,
      newEndIdx: insertIdx + block.length - 1,
      jumpedBlockSize: jumped
    };
  }
}

/**
 * Default session-aware merge pattern for all 35 weeks:
 * - Splits Bài học, PPCT, ND Tích hợp/điều chỉnh, ĐDDH merges cleanly per buổi (dayOfWeek)
 *   for consecutive classes of the same grade teaching the same lesson
 *   (e.g. Thứ 2 – Sáng: 1A4/1A5/1A3; Thứ 2 – Chiều: 1A1/1A2; Thứ 3 – Chiều: 5A1/5A2; Thứ 6 – Sáng: 1A4/1A5/1A3; Thứ 6 – Chiều: 5A1/5A2).
 * - Merges the "Thứ" column across consecutive identical dayOfWeek rows in the same session
 *   (e.g. Thứ 2 – Sáng [3], Thứ 2 – Chiều [2], Thứ 3 – Chiều [5A1/5A2 or whole session], Thứ 6 – Sáng [3], Thứ 6 – Chiều [1A2/5A1/5A2]).
 */
export function buildDefaultSessionScheduleMerges(
  rows: WeeklyMasterScheduleRow[],
  options: AutoMergeColumnOptions = DEFAULT_AUTO_MERGE_COLUMNS,
  columns: ScheduleColumnDef[] = DEFAULT_SCHEDULE_COLUMNS
): ScheduleMergeRegion[] {
  const opts = { ...DEFAULT_AUTO_MERGE_COLUMNS, ...options };
  const regions: ScheduleMergeRegion[] = [];
  if (!rows || rows.length < 2) return regions;

  const findColIdx = (builtInKey: ScheduleColKey) =>
    columns.findIndex((c) => c.isBuiltIn && c.builtInKey === builtInKey);

  const dayColIdx = findColIdx('dayOfWeek');
  const lessonColIdx = findColIdx('lessonTitle');
  const ppctColIdx = findColIdx('ppct');
  const integColIdx = findColIdx('integrationNotes');
  const equipColIdx = findColIdx('equipment');

  // 1. Merge "Thứ" across consecutive identical dayOfWeek rows
  if (opts.dayOfWeek && dayColIdx >= 0) {
    let i = 0;
    while (i < rows.length) {
      let j = i + 1;
      const dayI = normalizeCompareText(rows[i].dayOfWeek);
      while (j < rows.length && dayI && normalizeCompareText(rows[j].dayOfWeek) === dayI) {
        j++;
      }
      if (j - i >= 2) {
        const sliceIds = rows.slice(i, j).map((r) => r.id);
        regions.push({
          id: `def_day_${sliceIds[0]}_${sliceIds.length}`,
          startRowId: sliceIds[0],
          rowIds: sliceIds,
          startCol: dayColIdx,
          colSpan: 1
        });
      }
      i = j;
    }
  }

  // 2. Merge Bài học, PPCT, ND Tích hợp, ĐDDH for consecutive rows with SAME dayOfWeek + SAME grade + SAME lesson
  let i = 0;
  while (i < rows.length) {
    let j = i + 1;
    const dayI = normalizeCompareText(rows[i].dayOfWeek);
    while (
      j < rows.length &&
      normalizeCompareText(rows[j].dayOfWeek) === dayI &&
      isSameGradeAndLesson(rows[i], rows[j])
    ) {
      j++;
    }
    if (j - i >= 2) {
      const groupRows = rows.slice(i, j);
      const groupIds = groupRows.map((r) => r.id);

      if (opts.lessonTitle && lessonColIdx >= 0) {
        regions.push({
          id: `def_lesson_${groupIds[0]}_${groupIds.length}`,
          startRowId: groupIds[0],
          rowIds: groupIds,
          startCol: lessonColIdx,
          colSpan: 1
        });
      }

      if (opts.ppct && ppctColIdx >= 0) {
        regions.push({
          id: `def_ppct_${groupIds[0]}_${groupIds.length}`,
          startRowId: groupIds[0],
          rowIds: groupIds,
          startCol: ppctColIdx,
          colSpan: 1
        });
      }

      if (opts.integrationNotes && integColIdx >= 0) {
        let k = 0;
        while (k < groupRows.length) {
          let m = k + 1;
          const noteK = normalizeCompareText(groupRows[k].integrationNotes);
          while (
            m < groupRows.length &&
            normalizeCompareText(groupRows[m].integrationNotes) === noteK
          ) {
            m++;
          }
          if (m - k >= 2) {
            const subIds = groupRows.slice(k, m).map((r) => r.id);
            regions.push({
              id: `def_integ_${subIds[0]}_${subIds.length}`,
              startRowId: subIds[0],
              rowIds: subIds,
              startCol: integColIdx,
              colSpan: 1
            });
          }
          k = m;
        }
      }

      if (opts.equipment && equipColIdx >= 0) {
        let k = 0;
        while (k < groupRows.length) {
          let m = k + 1;
          const eqK = normalizeCompareText(groupRows[k].equipment);
          while (
            m < groupRows.length &&
            normalizeCompareText(groupRows[m].equipment) === eqK
          ) {
            m++;
          }
          if (m - k >= 2) {
            const subIds = groupRows.slice(k, m).map((r) => r.id);
            regions.push({
              id: `def_eq_${subIds[0]}_${subIds.length}`,
              startRowId: subIds[0],
              rowIds: subIds,
              startCol: equipColIdx,
              colSpan: 1
            });
          }
          k = m;
        }
      }
    }
    i = j;
  }

  return regions;
}

/**
 * Portable slot signature for projecting a user's custom merge + row-order pattern from one week onto all other weeks (1..35).
 */
export interface GlobalScheduleMergeTemplate {
  version: number;
  sourceWeek: number;
  /** Ordered slot keys representing row order: "dayOfWeek|period|className|grade" */
  slotOrder: string[];
  /** Relative merge regions encoded by slot keys so they map cleanly to any week's row IDs */
  merges: Array<{
    slotKeys: string[];
    startCol: number;
    colSpan: number;
  }>;
  updatedAt: number;
}

function normalizeDaySlotText(str: string | undefined | null): string {
  return normalizeCompareText(str).replace(/\s*[-–—]\s*/g, ' - ');
}

function getRowSlotKey(row: WeeklyMasterScheduleRow): string {
  return `${normalizeDaySlotText(row.dayOfWeek)}|${Number(row.period) || 0}|${normalizeCompareText(row.className)}|${Number(row.grade) || 0}`;
}

function getRowLooseSlotKey(row: WeeklyMasterScheduleRow): string {
  return `${normalizeDaySlotText(row.dayOfWeek)}|${normalizeCompareText(row.className)}|${Number(row.grade) || 0}`;
}

function toLooseSlotKey(strictKey: string): string {
  const [base, occ] = strictKey.split('#');
  const parts = (base || '').split('|');
  if (parts.length < 4) return strictKey;
  return `${parts[0]}|${parts[2]}|${parts[3]}#${occ || '0'}`;
}

export function buildGlobalScheduleMergeTemplate(
  sourceWeek: number,
  rows: WeeklyMasterScheduleRow[],
  merges: ScheduleMergeRegion[]
): GlobalScheduleMergeTemplate {
  // Handle duplicate slot keys cleanly by appending occurrence index (#0, #1, ...)
  const occCount = new Map<string, number>();
  const rowIdToUniqueSlot = new Map<string, string>();
  const rowIndexById = new Map<string, number>();
  const slotOrder: string[] = [];

  rows.forEach((r, idxRow) => {
    rowIndexById.set(r.id, idxRow);
    const base = getRowSlotKey(r);
    const idx = occCount.get(base) || 0;
    occCount.set(base, idx + 1);
    const uniqueKey = `${base}#${idx}`;
    rowIdToUniqueSlot.set(r.id, uniqueKey);
    slotOrder.push(uniqueKey);
  });

  const encodedMerges: GlobalScheduleMergeTemplate['merges'] = [];
  for (const m of merges) {
    const sortedRowIds = [...m.rowIds]
      .filter((id) => rowIdToUniqueSlot.has(id))
      .sort((a, b) => (rowIndexById.get(a) ?? 0) - (rowIndexById.get(b) ?? 0));
    const slotKeys = sortedRowIds
      .map((id) => rowIdToUniqueSlot.get(id))
      .filter((k): k is string => Boolean(k));
    if (slotKeys.length > 1 || (slotKeys.length === 1 && m.colSpan > 1)) {
      encodedMerges.push({
        slotKeys,
        startCol: m.startCol,
        colSpan: m.colSpan
      });
    }
  }

  return {
    version: 2,
    sourceWeek,
    slotOrder,
    merges: encodedMerges,
    updatedAt: Date.now()
  };
}

export function saveGlobalScheduleMergeTemplate(tpl: GlobalScheduleMergeTemplate): void {
  if (typeof window !== 'undefined' && window.localStorage) {
    safeLocalStorageSet(GLOBAL_TEMPLATE_STORAGE_KEY, JSON.stringify(tpl));
  }
  setAppStateDB(GLOBAL_TEMPLATE_STORAGE_KEY, tpl).catch(() => {});
}

export function loadGlobalScheduleMergeTemplate(): GlobalScheduleMergeTemplate | null {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  try {
    const raw = window.localStorage.getItem(GLOBAL_TEMPLATE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<GlobalScheduleMergeTemplate>;
    if (!parsed || !Array.isArray(parsed.slotOrder) || !Array.isArray(parsed.merges)) return null;
    return parsed as GlobalScheduleMergeTemplate;
  } catch {
    return null;
  }
}

export async function hydrateGlobalScheduleMergeTemplateFromDB(): Promise<GlobalScheduleMergeTemplate | null> {
  const fromLs = loadGlobalScheduleMergeTemplate();
  if (fromLs) return fromLs;
  try {
    const fromDb = await getAppStateDB<GlobalScheduleMergeTemplate | null>(
      GLOBAL_TEMPLATE_STORAGE_KEY,
      null
    );
    if (fromDb && Array.isArray(fromDb.slotOrder) && Array.isArray(fromDb.merges)) {
      safeLocalStorageSet(GLOBAL_TEMPLATE_STORAGE_KEY, JSON.stringify(fromDb));
      return fromDb;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Detects legacy cached default row orders (where 3A1 sat between 5A1 & 5A2 on Thứ 3 – Chiều,
 * or 1A2 sat after 5A1 & 5A2 on Thứ 6 – Chiều) and upgrades them cleanly to the session-grouped order
 * so same-grade classes in the same session sit adjacent and merge cleanly.
 */
function upgradeLegacyDefaultRowOrder(rows: WeeklyMasterScheduleRow[]): WeeklyMasterScheduleRow[] {
  if (!rows || rows.length < 3) return rows;
  const next = [...rows];

  // 1. Within Thứ 3 – Chiều, if 5A1, 3A1, 5A2 appear in legacy order, group 5A1 & 5A2 consecutively before 3A1
  for (let i = 0; i <= next.length - 3; i++) {
    const a = next[i];
    const b = next[i + 1];
    const c = next[i + 2];
    const dayA = normalizeDaySlotText(a.dayOfWeek);
    if (
      dayA === 'thứ 3 - chiều' &&
      normalizeDaySlotText(b.dayOfWeek) === dayA &&
      normalizeDaySlotText(c.dayOfWeek) === dayA &&
      Number(a.grade) === 5 &&
      Number(b.grade) === 3 &&
      Number(c.grade) === 5
    ) {
      next[i + 1] = c;
      next[i + 2] = b;
    }
  }

  // 2. Within Thứ 6 – Chiều, if 5A1, 5A2, 1A2 appear in legacy order, place 1A2 above 5A1 & 5A2
  for (let i = 0; i <= next.length - 3; i++) {
    const a = next[i];
    const b = next[i + 1];
    const c = next[i + 2];
    const dayA = normalizeDaySlotText(a.dayOfWeek);
    if (
      dayA === 'thứ 6 - chiều' &&
      normalizeDaySlotText(b.dayOfWeek) === dayA &&
      normalizeDaySlotText(c.dayOfWeek) === dayA &&
      Number(a.grade) === 5 &&
      Number(b.grade) === 5 &&
      Number(c.grade) === 1
    ) {
      next[i] = c;
      next[i + 1] = a;
      next[i + 2] = b;
    }
  }

  return next;
}

/**
 * Reorders a week's rows to match a saved GlobalScheduleMergeTemplate's row order.
 */
export function applyGlobalRowOrderToWeekRows(
  rows: WeeklyMasterScheduleRow[],
  tpl: GlobalScheduleMergeTemplate | null
): WeeklyMasterScheduleRow[] {
  if (!tpl || tpl.slotOrder.length === 0 || rows.length === 0) return rows;
  const strictOcc = new Map<string, number>();
  const looseOcc = new Map<string, number>();
  const byStrictSlot = new Map<string, WeeklyMasterScheduleRow>();
  const byLooseSlot = new Map<string, WeeklyMasterScheduleRow>();

  for (const r of rows) {
    const sBase = getRowSlotKey(r);
    const sIdx = strictOcc.get(sBase) || 0;
    strictOcc.set(sBase, sIdx + 1);
    byStrictSlot.set(`${sBase}#${sIdx}`, r);

    const lBase = getRowLooseSlotKey(r);
    const lIdx = looseOcc.get(lBase) || 0;
    looseOcc.set(lBase, lIdx + 1);
    byLooseSlot.set(`${lBase}#${lIdx}`, r);
  }

  const ordered: WeeklyMasterScheduleRow[] = [];
  const usedIds = new Set<string>();
  for (const key of tpl.slotOrder) {
    const match = byStrictSlot.get(key) || byLooseSlot.get(toLooseSlotKey(key));
    if (match && !usedIds.has(match.id)) {
      ordered.push(match);
      usedIds.add(match.id);
    }
  }
  for (const r of rows) {
    if (!usedIds.has(r.id)) ordered.push(r);
  }
  return ordered;
}

/**
 * Normalizes a week's loaded/default schedule rows so untouched or legacy-cached weeks
 * always adopt either the active Global Default Template's row order or the clean session-grouped default order.
 */
export function normalizeScheduleRowsForWeek(
  week: number,
  rows: WeeklyMasterScheduleRow[],
  tpl: GlobalScheduleMergeTemplate | null = loadGlobalScheduleMergeTemplate()
): WeeklyMasterScheduleRow[] {
  if (!rows || rows.length === 0) return rows;
  const editedAt = getScheduleRowOrderEditedAt(week);
  if (tpl && editedAt < tpl.updatedAt) {
    return applyGlobalRowOrderToWeekRows(rows, tpl);
  }
  if (editedAt === 0) {
    return upgradeLegacyDefaultRowOrder(rows);
  }
  return rows;
}

/**
 * Projects a saved GlobalScheduleMergeTemplate onto a specific week's rows.
 */
export function projectGlobalMergeTemplateToRows(
  rows: WeeklyMasterScheduleRow[],
  tpl: GlobalScheduleMergeTemplate,
  maxCols: number = SCHEDULE_COL_COUNT
): ScheduleMergeRegion[] {
  const strictOcc = new Map<string, number>();
  const looseOcc = new Map<string, number>();
  const byStrictSlot = new Map<string, WeeklyMasterScheduleRow>();
  const byLooseSlot = new Map<string, WeeklyMasterScheduleRow>();
  const rowIndexById = new Map<string, number>();

  rows.forEach((r, idxRow) => {
    rowIndexById.set(r.id, idxRow);
    const sBase = getRowSlotKey(r);
    const sIdx = strictOcc.get(sBase) || 0;
    strictOcc.set(sBase, sIdx + 1);
    byStrictSlot.set(`${sBase}#${sIdx}`, r);

    const lBase = getRowLooseSlotKey(r);
    const lIdx = looseOcc.get(lBase) || 0;
    looseOcc.set(lBase, lIdx + 1);
    byLooseSlot.set(`${lBase}#${lIdx}`, r);
  });

  const projected: ScheduleMergeRegion[] = [];
  tpl.merges.forEach((m, idx) => {
    if (m.startCol < 0 || m.startCol >= maxCols) return;
    const mappedIds = Array.from(
      new Set(
        m.slotKeys
          .map((sk) => byStrictSlot.get(sk)?.id || byLooseSlot.get(toLooseSlotKey(sk))?.id)
          .filter((id): id is string => Boolean(id))
      )
    ).sort((a, b) => (rowIndexById.get(a) ?? 0) - (rowIndexById.get(b) ?? 0));

    const safeSpan = Math.max(1, Math.min(maxCols - m.startCol, m.colSpan));
    if (mappedIds.length > 1 || (mappedIds.length === 1 && safeSpan > 1)) {
      projected.push({
        id: `tpl_${idx}_${mappedIds[0]}_c${m.startCol}_${mappedIds.length}x${safeSpan}`,
        startRowId: mappedIds[0],
        rowIds: mappedIds,
        startCol: m.startCol,
        colSpan: safeSpan
      });
    }
  });
  return projected;
}

/**
 * Resolves the active merge regions for any week (1..35):
 * 1. If the user has an explicit v2 merge save for this week NEWER than any global template, use it (validating IDs against `rows`).
 * 2. Else if a Global Default Merge Template has been saved ("Mặc định 35 tuần"), project it onto `rows`.
 * 3. Else apply the built-in default session-aware merge pattern automatically so EVERY week (1..35) is pre-merged cleanly!
 */
export function resolveScheduleMergesForWeek(
  week: number,
  rows: WeeklyMasterScheduleRow[],
  columns: ScheduleColumnDef[] = DEFAULT_SCHEDULE_COLUMNS
): ScheduleMergeRegion[] {
  const globalTpl = loadGlobalScheduleMergeTemplate();
  const savedEnv = loadSavedScheduleMergesEnvelope(week);
  const rowIdSet = new Set(rows.map((r) => r.id));

  if (savedEnv && (!globalTpl || savedEnv.updatedAt >= globalTpl.updatedAt)) {
    if (savedEnv.merges.length === 0) {
      // Teacher explicitly cleared/unmerged all cells for this week
      return [];
    }
    const validMatches = savedEnv.merges.filter((m) =>
      m.rowIds.some((id) => rowIdSet.has(id))
    );
    if (validMatches.length > 0) {
      return validMatches;
    }
  }

  if (globalTpl) {
    const projected = projectGlobalMergeTemplateToRows(rows, globalTpl, columns.length);
    if (projected.length > 0 || globalTpl.merges.length === 0) {
      return projected;
    }
  }

  return buildDefaultSessionScheduleMerges(rows, DEFAULT_AUTO_MERGE_COLUMNS, columns);
}

/**
 * Saves the current week's row order + merge pattern as the global default template
 * and clears stale per-week overrides on all OTHER weeks (1..35) so every remaining week adopts it immediately.
 */
export function setCurrentWeekMergePatternAsDefaultForAllWeeks(
  currentWeek: number,
  currentRows: WeeklyMasterScheduleRow[],
  currentMerges: ScheduleMergeRegion[]
): GlobalScheduleMergeTemplate {
  const tpl = buildGlobalScheduleMergeTemplate(currentWeek, currentRows, currentMerges);
  saveGlobalScheduleMergeTemplate(tpl);
  // Keep current week's explicit merges & row order timestamp synchronized with the template
  saveScheduleMerges(currentWeek, currentMerges, tpl.updatedAt);
  markScheduleRowOrderEdited(currentWeek, tpl.updatedAt);

  for (let w = 1; w <= 35; w++) {
    if (w === currentWeek) continue;
    clearSavedScheduleMergesForWeek(w);
    clearScheduleRowOrderEdited(w);
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        const rawSched = window.localStorage.getItem(`gdtc_schedule_w${w}`);
        if (rawSched) {
          const parsed = JSON.parse(rawSched);
          if (Array.isArray(parsed) && parsed.length > 0) {
            const reordered = applyGlobalRowOrderToWeekRows(parsed, tpl);
            safeLocalStorageSet(`gdtc_schedule_w${w}`, JSON.stringify(reordered));
            setAppStateDB(`gdtc_schedule_w${w}`, reordered).catch(() => {});
          }
        }
      } catch {
        // ignore
      }
    }
  }
  return tpl;
}



