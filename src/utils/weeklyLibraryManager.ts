import { GradeLevel, PpctItem } from '../types/gdtc';
import { MasterPlanItem, masterPlansTuan8 } from '../data/masterTemplateTuan8';
import { masterPlansTuan9 } from '../data/masterTemplateTuan9';
import { getGradePpctInfo, getWeekDateInfo } from './academicCalendar';
import { getPpctPeriodItem, getStoredPpctData } from '../data/defaultPpctData';
import { getAppStateDB, safeLocalStorageSet, setAppStateDB } from './db';
import {
  LessonPlanVersion,
  PlanVersionStore,
  getPlanVersionKey,
  getPreferredVersionForPlan,
  getVersionsForPlan
} from './planVersionHistory';

export type WeekLibraryActionKind = 'generated' | 'edited' | 'official' | 'imported';

export interface WeekLibraryMetaEntry {
  week: number;
  grades: GradeLevel[];
  lastAction: WeekLibraryActionKind;
  createdAt: number;
  updatedAt: number;
  customNote?: string;
  isPinned?: boolean;
}

export type WeeklyLibraryMetaMap = Record<number, WeekLibraryMetaEntry>;

const DB_META_KEY = 'gdtc_weekly_library_meta_v1';
const LS_META_KEY = 'gdtc_weekly_library_meta_v1';
const LS_DRAFT_PREFIX = 'gdtc_draft_plan_v1_';

export const WEEKLY_LIBRARY_EVENT = 'gdtc:weekly-library-updated';

export async function loadWeeklyLibraryMetaDB(): Promise<WeeklyLibraryMetaMap> {
  try {
    const dbVal = await getAppStateDB<WeeklyLibraryMetaMap | null>(DB_META_KEY, null);
    if (dbVal && typeof dbVal === 'object' && Object.keys(dbVal).length > 0) {
      return dbVal;
    }
  } catch {
    // ignore IndexedDB read error
  }
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = localStorage.getItem(LS_META_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    }
  } catch {
    // ignore localStorage read error
  }
  return {};
}

export async function saveWeeklyLibraryMetaDB(meta: WeeklyLibraryMetaMap): Promise<void> {
  try {
    safeLocalStorageSet(LS_META_KEY, JSON.stringify(meta));
  } catch {
    // ignore quota errors
  }
  try {
    await setAppStateDB(DB_META_KEY, meta);
  } catch {
    // ignore db write errors
  }
}

export function markWeekInLibraryMeta(
  prev: WeeklyLibraryMetaMap,
  week: number,
  gradesToAdd: GradeLevel[],
  actionKind: WeekLibraryActionKind
): WeeklyLibraryMetaMap {
  if (!Number.isInteger(week) || week < 1 || week > 35) return prev;
  const now = Date.now();
  const existing = prev[week];
  const mergedGrades = Array.from(
    new Set<GradeLevel>([...(existing?.grades || []), ...gradesToAdd])
  ).sort((a, b) => a - b);

  // Preserve 'official' or 'edited' precedence unless explicitly upgrading to 'official'
  let nextAction: WeekLibraryActionKind = actionKind;
  if (existing?.lastAction === 'official' && actionKind !== 'official') {
    nextAction = existing.lastAction;
  } else if (existing?.lastAction === 'edited' && actionKind === 'generated') {
    nextAction = 'edited';
  }

  return {
    ...prev,
    [week]: {
      week,
      grades: mergedGrades,
      lastAction: nextAction,
      createdAt: existing?.createdAt || now,
      updatedAt: now,
      customNote: existing?.customNote,
      isPinned: existing?.isPinned
    }
  };
}

export function renameWeekNoteInLibraryMeta(
  prev: WeeklyLibraryMetaMap,
  week: number,
  customNote: string
): WeeklyLibraryMetaMap {
  const now = Date.now();
  const existing = prev[week];
  const trimmed = customNote.trim();
  return {
    ...prev,
    [week]: {
      week,
      grades: existing?.grades || [],
      lastAction: existing?.lastAction || 'edited',
      createdAt: existing?.createdAt || now,
      updatedAt: existing?.updatedAt || now,
      customNote: trimmed || undefined,
      isPinned: existing?.isPinned
    }
  };
}

export function togglePinWeekInLibraryMeta(
  prev: WeeklyLibraryMetaMap,
  week: number
): WeeklyLibraryMetaMap {
  const now = Date.now();
  const existing = prev[week];
  return {
    ...prev,
    [week]: {
      week,
      grades: existing?.grades || [],
      lastAction: existing?.lastAction || 'generated',
      createdAt: existing?.createdAt || now,
      updatedAt: existing?.updatedAt || now,
      customNote: existing?.customNote,
      isPinned: !existing?.isPinned
    }
  };
}

export interface LibraryPeriodSlotSummary {
  lessonNum: number;
  title: string;
  topic: string;
  versionCount: number;
  latestVersion: LessonPlanVersion | null;
  hasSavedSnapshot: boolean;
  updatedAt: number | null;
  sourceTab?: LessonPlanVersion['sourceTab'];
  status?: LessonPlanVersion['status'];
}

export interface LibraryGradeSummary {
  grade: GradeLevel;
  hasSavedGrade: boolean;
  versionCount: number;
  lastUpdatedAt: number | null;
  periods: LibraryPeriodSlotSummary[];
}

export interface WeeklyLibraryCatalogItem {
  week: number;
  semester: 1 | 2;
  dateShort: string;
  periodLabel: string;
  topic: string;
  title: string;
  p1Title: string;
  p2Title: string;
  isSavedInLibrary: boolean;
  isCreatedInAccount: boolean;
  isDownloadedInAccount: boolean;
  statusKind: 'official' | 'edited' | 'generated' | 'imported' | 'baseline';
  savedGrades: GradeLevel[];
  totalSavedLessons: number;
  totalVersionsCount: number;
  lastUpdatedAt: number | null;
  customNote?: string;
  isPinned: boolean;
  perGrade: LibraryGradeSummary[];
}

function isFactorySeedOnlyPlan(plan: MasterPlanItem, week: number): boolean {
  const shortKey = `k${plan.grade}_t${plan.lessonNum}`;
  if (week === 8 && masterPlansTuan8[shortKey]) {
    return JSON.stringify(masterPlansTuan8[shortKey].rows) === JSON.stringify(plan.rows);
  }
  if (week === 9 && masterPlansTuan9[shortKey]) {
    return JSON.stringify(masterPlansTuan9[shortKey].rows) === JSON.stringify(plan.rows);
  }
  return false;
}

export function buildWeeklyLibraryCatalog(params: {
  selectedGrade: GradeLevel;
  planVersionStore: PlanVersionStore;
  allMasterPlans?: Record<string, MasterPlanItem>;
  weeklyLibraryMeta: WeeklyLibraryMetaMap;
  userCreatedWeeks?: number[];
  userDownloadedWeeks?: number[];
  ppctList?: PpctItem[];
}): WeeklyLibraryCatalogItem[] {
  const {
    selectedGrade,
    planVersionStore,
    allMasterPlans = {},
    weeklyLibraryMeta,
    userCreatedWeeks = [],
    userDownloadedWeeks = [],
    ppctList = getStoredPpctData()
  } = params;

  const createdSet = new Set<number>(userCreatedWeeks);
  const downloadedSet = new Set<number>(userDownloadedWeeks);
  const grades: GradeLevel[] = [1, 2, 3, 4, 5];

  return Array.from({ length: 35 }, (_, idx) => {
    const week = idx + 1;
    const ppctSelected = getGradePpctInfo(selectedGrade, week);
    const p1SelectedPpct = getPpctPeriodItem(selectedGrade, ppctSelected.periods[0], ppctList);
    const p2SelectedPpct = getPpctPeriodItem(selectedGrade, ppctSelected.periods[1], ppctList);
    const dateInfo = getWeekDateInfo(week);
    const meta = weeklyLibraryMeta[week];

    let totalSavedLessons = 0;
    let totalVersionsCount = 0;
    let maxUpdatedAt: number | null = meta?.updatedAt || null;
    let hasAnyOfficial = false;
    let hasAnyEdited = false;
    let hasAnyGenerated = false;
    const savedGradesSet = new Set<GradeLevel>(meta?.grades || []);

    const perGrade: LibraryGradeSummary[] = grades.map((g) => {
      const gPpct = getGradePpctInfo(g, week);
      let gradeHasSaved = false;
      let gradeVersionCount = 0;
      let gradeUpdatedAt: number | null = null;

      const periods: LibraryPeriodSlotSummary[] = gPpct.periods.map((lessonNum, pIdx) => {
        const ppctItem = getPpctPeriodItem(g, lessonNum, ppctList);
        const defaultTitle =
          ppctItem?.lessonTitle ||
          (pIdx === 0 ? gPpct.period1Title : gPpct.period2Title) ||
          gPpct.defaultTitle;
        const defaultTopic = ppctItem?.topic || gPpct.defaultTopic;

        const versions = getVersionsForPlan(planVersionStore, week, g, lessonNum);
        const preferred = getPreferredVersionForPlan(planVersionStore, week, g, lessonNum);

        const weekDictPlan = allMasterPlans[`k${g}_t${lessonNum}_w${week}`];
        const hasDictPlan =
          Boolean(weekDictPlan && weekDictPlan.rows && weekDictPlan.rows.length > 0) &&
          !isFactorySeedOnlyPlan(weekDictPlan, week);

        const hasSavedSnapshot = versions.length > 0 || hasDictPlan;
        if (hasSavedSnapshot) {
          gradeHasSaved = true;
          savedGradesSet.add(g);
          totalSavedLessons += 1;
        }
        if (versions.length > 0) {
          gradeVersionCount += versions.length;
          totalVersionsCount += versions.length;
          const vUpdated = preferred?.updatedAt || versions[0]?.updatedAt || null;
          if (vUpdated && (!gradeUpdatedAt || vUpdated > gradeUpdatedAt)) {
            gradeUpdatedAt = vUpdated;
          }
          if (vUpdated && (!maxUpdatedAt || vUpdated > maxUpdatedAt)) {
            maxUpdatedAt = vUpdated;
          }
          if (versions.some((v) => v.status === 'saved' || v.status === 'best')) {
            hasAnyOfficial = true;
          }
          if (versions.some((v) => v.sourceTab === 'tab-export' || (v.changeSummary || []).some((s) => s.startsWith('Sửa')))) {
            hasAnyEdited = true;
          } else {
            hasAnyGenerated = true;
          }
        } else if (hasDictPlan) {
          hasAnyGenerated = true;
        }

        const resolvedTitle = preferred?.snapshot?.title || weekDictPlan?.title || defaultTitle;
        const resolvedTopic = preferred?.snapshot?.topic || weekDictPlan?.topic || defaultTopic;

        return {
          lessonNum,
          title: resolvedTitle,
          topic: resolvedTopic,
          versionCount: versions.length,
          latestVersion: preferred,
          hasSavedSnapshot,
          updatedAt: preferred?.updatedAt || null,
          sourceTab: preferred?.sourceTab,
          status: preferred?.status
        };
      });

      if (!gradeHasSaved && meta?.grades?.includes(g)) {
        gradeHasSaved = true;
      }

      return {
        grade: g,
        hasSavedGrade: gradeHasSaved,
        versionCount: gradeVersionCount,
        lastUpdatedAt: gradeUpdatedAt,
        periods
      };
    });

    const selectedGradeSummary = perGrade.find((g) => g.grade === selectedGrade);
    const p1Title =
      selectedGradeSummary?.periods[0]?.title ||
      p1SelectedPpct?.lessonTitle ||
      ppctSelected.period1Title ||
      ppctSelected.defaultTitle;
    const p2Title =
      selectedGradeSummary?.periods[1]?.title ||
      p2SelectedPpct?.lessonTitle ||
      ppctSelected.period2Title ||
      ppctSelected.defaultTitle;

    const isCreatedInAccount = createdSet.has(week);
    const isSavedInLibrary =
      totalSavedLessons > 0 || Boolean(meta && meta.grades.length > 0) || isCreatedInAccount;

    let statusKind: WeeklyLibraryCatalogItem['statusKind'] = 'baseline';
    if (isSavedInLibrary) {
      if (meta?.lastAction === 'imported') {
        statusKind = 'imported';
      } else if (hasAnyOfficial || meta?.lastAction === 'official') {
        statusKind = 'official';
      } else if (hasAnyEdited || meta?.lastAction === 'edited') {
        statusKind = 'edited';
      } else if (hasAnyGenerated || meta?.lastAction === 'generated' || isCreatedInAccount) {
        statusKind = 'generated';
      } else {
        statusKind = 'generated';
      }
    }

    return {
      week,
      semester: week <= 18 ? 1 : 2,
      dateShort: `${dateInfo.startDateStr.slice(0, 5)} – ${dateInfo.endDateStr.slice(0, 5)}`,
      periodLabel: ppctSelected.periodLabel,
      topic: selectedGradeSummary?.periods[0]?.topic || ppctSelected.defaultTopic,
      title: p1Title,
      p1Title,
      p2Title,
      isSavedInLibrary,
      isCreatedInAccount,
      isDownloadedInAccount: downloadedSet.has(week),
      statusKind,
      savedGrades: Array.from(savedGradesSet).sort((a, b) => a - b),
      totalSavedLessons,
      totalVersionsCount,
      lastUpdatedAt: maxUpdatedAt,
      customNote: meta?.customNote,
      isPinned: Boolean(meta?.isPinned),
      perGrade
    };
  });
}

export function deleteSavedWeekFromStores(params: {
  store: PlanVersionStore;
  allMasterPlans: Record<string, MasterPlanItem>;
  weeklyLibraryMeta: WeeklyLibraryMetaMap;
  week: number;
  grade?: GradeLevel;
}): {
  nextStore: PlanVersionStore;
  nextAllMasterPlans: Record<string, MasterPlanItem>;
  nextMeta: WeeklyLibraryMetaMap;
  removedCount: number;
} {
  const { store, allMasterPlans, weeklyLibraryMeta, week, grade } = params;
  const gradesToDelete: GradeLevel[] = grade ? [grade] : [1, 2, 3, 4, 5];

  const nextVersionsByPlanKey = { ...(store.versionsByPlanKey || {}) };
  const nextActiveVersionIdByPlanKey = { ...(store.activeVersionIdByPlanKey || {}) };
  const nextAllMasterPlans = { ...allMasterPlans };
  let removedCount = 0;

  gradesToDelete.forEach((g) => {
    const ppct = getGradePpctInfo(g, week);
    ppct.periods.forEach((lessonNum) => {
      const planKey = getPlanVersionKey(week, g, lessonNum);
      if (nextVersionsByPlanKey[planKey]?.length) {
        removedCount += nextVersionsByPlanKey[planKey].length;
        delete nextVersionsByPlanKey[planKey];
      }
      if (nextActiveVersionIdByPlanKey[planKey]) {
        delete nextActiveVersionIdByPlanKey[planKey];
      }
      try {
        if (typeof window !== 'undefined' && window.localStorage) {
          localStorage.removeItem(`${LS_DRAFT_PREFIX}${planKey}`);
        }
      } catch {
        // ignore storage errors
      }
      const weekDictKey = `k${g}_t${lessonNum}_w${week}`;
      if (nextAllMasterPlans[weekDictKey]) {
        delete nextAllMasterPlans[weekDictKey];
        removedCount += 1;
      }
      const shortKey = `k${g}_t${lessonNum}`;
      if (nextAllMasterPlans[shortKey] && Number(nextAllMasterPlans[shortKey].week) === week) {
        if (week === 8 && masterPlansTuan8[shortKey]) {
          nextAllMasterPlans[shortKey] = JSON.parse(JSON.stringify(masterPlansTuan8[shortKey]));
        } else if (week === 9 && masterPlansTuan9[shortKey]) {
          nextAllMasterPlans[shortKey] = JSON.parse(JSON.stringify(masterPlansTuan9[shortKey]));
        }
      }
    });
  });

  const nextMeta = { ...weeklyLibraryMeta };
  if (!grade) {
    delete nextMeta[week];
  } else if (nextMeta[week]) {
    const remainingGrades = nextMeta[week].grades.filter((g) => g !== grade);
    if (remainingGrades.length === 0) {
      delete nextMeta[week];
    } else {
      nextMeta[week] = {
        ...nextMeta[week],
        grades: remainingGrades,
        updatedAt: Date.now()
      };
    }
  }

  return {
    nextStore: {
      versionsByPlanKey: nextVersionsByPlanKey,
      activeVersionIdByPlanKey: nextActiveVersionIdByPlanKey
    },
    nextAllMasterPlans,
    nextMeta,
    removedCount
  };
}
