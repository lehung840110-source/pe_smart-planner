import { GradeLevel, LessonRow } from '../types/gdtc';
import { MasterPlanItem } from '../data/masterTemplateTuan8';
import { getGradePpctInfo } from './academicCalendar';

export const BATCH_GRADES_STORAGE_KEY = 'gdtc_preview_bundle_grades_v2';

export interface BatchGradePreset {
  id: string;
  label: string;
  shortLabel: string;
  grades: GradeLevel[];
  description: string;
}

export const BATCH_GRADE_PRESETS: BatchGradePreset[] = [
  {
    id: '3_k135',
    label: '3 Khối (K1, K3, K5)',
    shortLabel: '3 Khối: K1,3,5',
    grades: [1, 3, 5],
    description: 'Nhóm 3 khối phổ biến (6 tiết/tuần)'
  },
  {
    id: '3_k123',
    label: '3 Khối (K1, K2, K3)',
    shortLabel: '3 Khối: K1–K3',
    grades: [1, 2, 3],
    description: 'Khối lớp đầu cấp (6 tiết/tuần)'
  },
  {
    id: '3_k345',
    label: '3 Khối (K3, K4, K5)',
    shortLabel: '3 Khối: K3–K5',
    grades: [3, 4, 5],
    description: 'Khối lớp cuối cấp (6 tiết/tuần)'
  },
  {
    id: '5_all',
    label: 'Cả 5 Khối (K1–K5)',
    shortLabel: '5 Khối: K1–K5',
    grades: [1, 2, 3, 4, 5],
    description: 'Toàn trường tiểu học (10 tiết/tuần)'
  }
];

export function loadSavedBatchGrades(): GradeLevel[] {
  try {
    const saved = localStorage.getItem(BATCH_GRADES_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) {
        const valid = Array.from(
          new Set(
            parsed
              .map((n) => Number(n))
              .filter((n): n is GradeLevel => [1, 2, 3, 4, 5].includes(n))
          )
        ).sort((a, b) => a - b);
        if (valid.length > 0) return valid;
      }
    }
  } catch {
    // ignore storage errors
  }
  return [1, 3, 5];
}

export function saveBatchGrades(grades: GradeLevel[]): void {
  try {
    const normalized = normalizeBatchGrades(grades);
    localStorage.setItem(BATCH_GRADES_STORAGE_KEY, JSON.stringify(normalized));
  } catch {
    // ignore storage errors
  }
}

export function normalizeBatchGrades(grades: GradeLevel[]): GradeLevel[] {
  const valid = Array.from(
    new Set(
      (grades || [])
        .map((n) => Number(n))
        .filter((n): n is GradeLevel => [1, 2, 3, 4, 5].includes(n))
    )
  ).sort((a, b) => a - b);
  return valid.length > 0 ? valid : [1, 3, 5];
}

export function isSameGradeSet(a: GradeLevel[], b: GradeLevel[]): boolean {
  const na = normalizeBatchGrades(a);
  const nb = normalizeBatchGrades(b);
  return na.length === nb.length && na.every((g, idx) => g === nb[idx]);
}

export function formatBatchGradesShort(grades: GradeLevel[]): string {
  const norm = normalizeBatchGrades(grades);
  if (norm.length === 5) return '5 khối (K1–K5)';
  if (norm.length === 3) return `3 khối (K${norm.join(', K')})`;
  return `${norm.length} khối (K${norm.join(', K')})`;
}

/**
 * Authoritative week <-> PPCT period helper (2 periods/week, Weeks 1–35 -> Periods 1–70).
 * Always snaps any period into the exact PPCT period pair for (grade, week).
 */
export function resolvePpctPeriodForWeek(
  grade: GradeLevel,
  targetWeek: number,
  preferredLessonNum?: number
): number {
  const safeWeek = Math.min(35, Math.max(1, Math.round(targetWeek || 1)));
  const ppct = getGradePpctInfo(grade, safeWeek);
  const p1 = ppct.periods[0] ?? (safeWeek - 1) * 2 + 1;
  const p2 = ppct.periods[1] ?? (safeWeek - 1) * 2 + 2;
  if (preferredLessonNum === p1 || preferredLessonNum === p2) {
    return preferredLessonNum;
  }
  if (typeof preferredLessonNum === 'number' && preferredLessonNum > 0 && preferredLessonNum % 2 === 0) {
    return p2;
  }
  return p1;
}

/**
 * Returns the canonical week (1..35) for a given PPCT period (1..70).
 */
export function resolveWeekForPpctPeriod(period: number): number {
  const safePeriod = Math.min(70, Math.max(1, Math.round(period || 1)));
  return Math.min(35, Math.max(1, Math.ceil(safePeriod / 2)));
}

export type BatchSectionTarget =
  | '1.1'
  | '1.2'
  | '1.3'
  | '2.1'
  | '3.5'
  | '4.1'
  | '4.2';

export interface BatchSectionOption {
  id: BatchSectionTarget;
  label: string;
  hint: string;
}

export const BATCH_SECTION_OPTIONS: BatchSectionOption[] = [
  { id: '1.1', label: '1.1. Mở đầu – Nhận lớp', hint: 'Ổn định tổ chức, kiểm tra sĩ số, trang phục, phổ biến nhiệm vụ' },
  { id: '1.2', label: '1.2. Khởi động chung', hint: 'Xoay các khớp, chạy nhẹ nhàng, giãn cơ' },
  { id: '1.3', label: '1.3. Trò chơi khởi động', hint: 'Trò chơi bổ trợ tạo hứng thú đầu giờ' },
  { id: '2.1', label: '2.1. Khám phá / Kiến thức mới', hint: 'Làm quen động tác mới, phân tích kỹ thuật' },
  { id: '3.5', label: '3.5. Bài tập phát triển thể lực', hint: 'Củng cố thể lực cuối phần Luyện tập' },
  { id: '4.1', label: '4.1. Hồi tĩnh – Thả lỏng', hint: 'Thả lỏng cơ bắp, hít thở sâu sau vận động' },
  { id: '4.2', label: '4.2 / 4.3. Vận dụng – Nhận xét – Dặn dò', hint: 'Tổng kết giờ học, vận dụng thực tế, vệ sinh sân tập' }
];

export function matchesBatchSectionRow(row: LessonRow, target: BatchSectionTarget, rowIndex: number, totalRows: number): boolean {
  const c = (row.content || '').toLowerCase();
  switch (target) {
    case '1.1':
      return c.includes('1.1') || c.includes('nhận lớp') || (rowIndex === 0 && c.includes('mở đầu'));
    case '1.2':
      return c.includes('1.2') || (c.includes('khởi động chung') && !c.includes('1.3'));
    case '1.3':
      return c.includes('1.3') || (c.includes('trò chơi') && (c.includes('khởi động') || c.includes('mở đầu')));
    case '2.1':
      return c.includes('2.1') || c.includes('hình thành') || c.includes('kiến thức mới') || c.includes('khám phá');
    case '3.5':
      return c.includes('phát triển thể lực') || (c.includes('3.5') && !c.includes('trò chơi'));
    case '4.1':
      return (c.includes('4.1') || c.includes('hồi tĩnh') || c.includes('thả lỏng')) && !c.includes('4.2');
    case '4.2':
      return (
        c.includes('4.2') ||
        c.includes('4.3') ||
        c.includes('nhận xét') ||
        c.includes('dặn dò') ||
        (rowIndex === totalRows - 1 && (c.includes('vận dụng') || c.includes('kết thúc')))
      );
    default:
      return false;
  }
}

export interface BatchSectionEditPayload {
  sectionTarget: BatchSectionTarget;
  column: 'content' | 'lvd' | 'gv' | 'hs';
  mode: 'replace' | 'append';
  text: string;
}

export interface BatchMetaEditPayload {
  dateRange?: string;
  location?: string;
  teacherTools?: string;
  studentTools?: string;
  disabledStudentsSpecial?: string;
}

export interface BatchFindReplacePayload {
  findText: string;
  replaceText: string;
  caseSensitive?: boolean;
}

function replaceTextAll(source: string, findText: string, replaceText: string, caseSensitive: boolean): { next: string; count: number } {
  if (!source || !findText) return { next: source, count: 0 };
  const escaped = findText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(escaped, caseSensitive ? 'g' : 'gi');
  const matches = source.match(regex);
  if (!matches || matches.length === 0) return { next: source, count: 0 };
  return {
    next: source.replace(regex, replaceText),
    count: matches.length
  };
}

export function applyBatchSectionEditToPlans(
  plans: MasterPlanItem[],
  targetGrades: GradeLevel[],
  payload: BatchSectionEditPayload
): { updatedPlans: MasterPlanItem[]; modifiedPlansCount: number; modifiedRowsCount: number } {
  const gradeSet = new Set<number>(targetGrades);
  const trimmed = payload.text.trim();
  if (!trimmed) return { updatedPlans: plans, modifiedPlansCount: 0, modifiedRowsCount: 0 };

  let modifiedPlansCount = 0;
  let modifiedRowsCount = 0;

  const updatedPlans = plans.map((plan) => {
    if (!gradeSet.has(Number(plan.grade))) return plan;
    let planModified = false;
    const total = plan.rows.length;
    const nextRows = plan.rows.map((row, idx) => {
      if (!matchesBatchSectionRow(row, payload.sectionTarget, idx, total)) return row;
      planModified = true;
      modifiedRowsCount += 1;
      const currentVal = (row[payload.column] || '').trim();
      const nextVal =
        payload.mode === 'replace'
          ? trimmed
          : currentVal
          ? `${currentVal}\n${trimmed}`
          : trimmed;
      return {
        ...row,
        [payload.column]: nextVal
      };
    });

    if (!planModified) return plan;
    modifiedPlansCount += 1;
    return {
      ...plan,
      rows: nextRows
    };
  });

  return { updatedPlans, modifiedPlansCount, modifiedRowsCount };
}

export function applyBatchMetaEditToPlans(
  plans: MasterPlanItem[],
  targetGrades: GradeLevel[],
  payload: BatchMetaEditPayload
): { updatedPlans: MasterPlanItem[]; modifiedPlansCount: number } {
  const gradeSet = new Set<number>(targetGrades);
  const hasDate = Boolean(payload.dateRange && payload.dateRange.trim());
  const hasLoc = Boolean(payload.location && payload.location.trim());
  const hasTeacherTools = Boolean(payload.teacherTools && payload.teacherTools.trim());
  const hasStudentTools = Boolean(payload.studentTools && payload.studentTools.trim());
  const hasDisabled = Boolean(payload.disabledStudentsSpecial && payload.disabledStudentsSpecial.trim());

  if (!hasDate && !hasLoc && !hasTeacherTools && !hasStudentTools && !hasDisabled) {
    return { updatedPlans: plans, modifiedPlansCount: 0 };
  }

  let modifiedPlansCount = 0;
  const updatedPlans: MasterPlanItem[] = plans.map((plan) => {
    if (!gradeSet.has(Number(plan.grade))) return plan;
    modifiedPlansCount += 1;
    const prevEquip = plan.locationEquipment || { location: '', teacherTools: '', studentTools: '' };
    return {
      ...plan,
      dateRange: hasDate ? payload.dateRange!.trim() : plan.dateRange,
      locationEquipment:
        hasLoc || hasTeacherTools || hasStudentTools
          ? {
              location: hasLoc ? payload.location!.trim() : prevEquip.location,
              teacherTools: hasTeacherTools ? payload.teacherTools!.trim() : prevEquip.teacherTools,
              studentTools: hasStudentTools ? payload.studentTools!.trim() : prevEquip.studentTools
            }
          : prevEquip,
      specialCompetencies: hasDisabled
        ? {
            ...plan.specialCompetencies,
            disabledStudents: payload.disabledStudentsSpecial!.trim()
          }
        : plan.specialCompetencies
    };
  });

  return { updatedPlans, modifiedPlansCount };
}

export function applyBatchFindReplaceToPlans(
  plans: MasterPlanItem[],
  targetGrades: GradeLevel[],
  payload: BatchFindReplacePayload
): { updatedPlans: MasterPlanItem[]; modifiedPlansCount: number; replacementsCount: number } {
  const gradeSet = new Set<number>(targetGrades);
  if (!payload.findText) {
    return { updatedPlans: plans, modifiedPlansCount: 0, replacementsCount: 0 };
  }
  const cs = Boolean(payload.caseSensitive);
  let modifiedPlansCount = 0;
  let replacementsCount = 0;

  const updatedPlans: MasterPlanItem[] = plans.map((plan) => {
    if (!gradeSet.has(Number(plan.grade))) return plan;
    let planHits = 0;

    const rTopic = replaceTextAll(plan.topic || '', payload.findText, payload.replaceText, cs);
    planHits += rTopic.count;
    const rTitle = replaceTextAll(plan.title || '', payload.findText, payload.replaceText, cs);
    planHits += rTitle.count;

    const prevEquip = plan.locationEquipment || { location: '', teacherTools: '', studentTools: '' };
    const rLoc = replaceTextAll(prevEquip.location || '', payload.findText, payload.replaceText, cs);
    const rGvTools = replaceTextAll(prevEquip.teacherTools || '', payload.findText, payload.replaceText, cs);
    const rHsTools = replaceTextAll(prevEquip.studentTools || '', payload.findText, payload.replaceText, cs);
    planHits += rLoc.count + rGvTools.count + rHsTools.count;

    const nextRows = plan.rows.map((row) => {
      const rC = replaceTextAll(row.content || '', payload.findText, payload.replaceText, cs);
      const rL = replaceTextAll(row.lvd || '', payload.findText, payload.replaceText, cs);
      const rG = replaceTextAll(row.gv || '', payload.findText, payload.replaceText, cs);
      const rH = replaceTextAll(row.hs || '', payload.findText, payload.replaceText, cs);
      const rowHits = rC.count + rL.count + rG.count + rH.count;
      if (rowHits === 0) return row;
      planHits += rowHits;
      return {
        ...row,
        content: rC.next,
        lvd: rL.next,
        gv: rG.next,
        hs: rH.next
      };
    });

    if (planHits === 0) return plan;
    modifiedPlansCount += 1;
    replacementsCount += planHits;
    return {
      ...plan,
      topic: rTopic.next,
      title: rTitle.next,
      locationEquipment: {
        location: rLoc.next,
        teacherTools: rGvTools.next,
        studentTools: rHsTools.next
      },
      rows: nextRows
    };
  });

  return { updatedPlans, modifiedPlansCount, replacementsCount };
}
