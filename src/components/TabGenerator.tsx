import React, { useState, useMemo, useEffect, useRef, useDeferredValue, lazy, Suspense } from 'react';
import {
  Sparkles,
  Wand2,
  Calendar,
  Layers,
  Image as ImageIcon,
  Users,
  Eye,
  Plus,
  Trash2,
  MoveUp,
  MoveDown,
  BookOpen,
  CheckCircle2,
  RefreshCw,
  FileCheck,
  ShieldCheck,
  ChevronRight,
  ExternalLink,
  Download,
  Palette,
  Edit3,
  PlusCircle,
  Compass,
  History,
  Save,
  Star,
  AlertCircle,
  Lock,
  Pin,
  FolderArchive,
  ListOrdered,
  Wrench,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { GradeLevel, LessonRow, ScenarioItem, SgkImageItem, DiagramAttachment, UserCustomTemplate, SubFolderType } from '../types/gdtc';
import { MasterPlanItem, nextWeeksSyllabusPresets, masterPlansTuan8, normalizeMasterPlan } from '../data/masterTemplateTuan8';
const PlanVersionHistoryModal = lazy(() =>
  import('./PlanVersionHistoryModal').then((m) => ({ default: m.PlanVersionHistoryModal }))
);
import { Tab5FloatingNavigator } from './Tab5FloatingNavigator';
import { TextCaseButtons } from './TextCaseToolbar';
import { useLanguage } from '../contexts/LanguageContext';
import { WeekLibraryActionKind } from '../utils/weeklyLibraryManager';
import { getResolvedDatesForWeek } from '../utils/academicCalendar';
import {
  PlanVersionStore,
  LessonPlanVersion,
  formatRelativeTimeVi,
  getBestVersionForPlan,
  getPlanVersionKey,
  getPreferredVersionForPlan,
  getUnfinishedDraftForPlan,
  getVersionsForPlan
} from '../utils/planVersionHistory';
import {
  generateNextWeekPlan,
  AutoMatchResult,
  autoScanLibraryAndAttachToRows,
  extractMovementNamesFromTitle,
  partitionLessonMovements,
  createBalanced7LessonRows,
  createBalancedGranularLessonRows,
  splitAndAlignRows1to1,
  splitAndBalanceExistingRows,
  resolveAccurateMovement,
  resolveLessonSlotAssets,
  applySgvOfficialLessonToRows,
  insertSgvSectionIntoRows,
  applyGradeDistinctFormationsToRows,
  isInvalidColumn1AttachmentForRow,
  extractGameNameFromRowText,
  ensureWeeklyFitnessRowInRows
} from '../utils/planAutoMatcher';
import { enforceStrict3ColumnSeparation } from '../utils/columnSeparationSanitizer';
import { SgvInsertPayload } from '../utils/sgvSearchAndUsage';
import {
  ASSET_BINDINGS_EVENT,
  saveLessonSlotBinding
} from '../utils/assetBindingRegistry';
import { CUSTOM_FORMATIONS_CHANGED_EVENT } from '../data/formationDiagrams';
import { auditPlanAgainstCurriculum, ComplianceAuditReport } from '../utils/curriculumAuditSync';
import {
  getIntegrationAddressForLesson,
  getLessonActivityIntegrationPlacements,
  applyOfficialIntegrationsToLessonRows,
  buildMasterPlanIntegrationsFromAddress,
  INTEGRATION_DOMAIN_META
} from '../data/integrationAddressesData';
import {
  RichTextWithImages,
  hasInlineMedia,
  sanitizeInlineImageTagsInText,
  registerInlineImage
} from '../utils/inlineImageHelper';
import type { ImageClassificationCategory } from './ClassifiedImagePickerModal';
const SelectFormationModal = lazy(() =>
  import('./SelectFormationModal').then((m) => ({ default: m.SelectFormationModal }))
);
const SelectMovementImageModal = lazy(() =>
  import('./SelectMovementImageModal').then((m) => ({ default: m.SelectMovementImageModal }))
);
const FormationStudioModal = lazy(() =>
  import('./FormationStudioModal').then((m) => ({ default: m.FormationStudioModal }))
);
const AssetBindingManagerModal = lazy(() =>
  import('./AssetBindingManagerModal').then((m) => ({ default: m.AssetBindingManagerModal }))
);
const SgvGuideModal = lazy(() =>
  import('./SgvGuideModal').then((m) => ({ default: m.SgvGuideModal }))
);
import { findOfficialSgvLesson, SgvLessonUnit, SGV_LESSONS_UPDATED_EVENT } from '../data/sgvOfficialData';
import { ImageProvenanceTooltip } from './ImageProvenanceTooltip';
import { resolveSlotMissingImageNotice } from '../utils/imageProvenance';
import { splitColumn1ContentForMedia } from '../utils/column1MediaLayout';
import { FormationDiagram, saveCustomFormationToStorage } from '../data/formationDiagrams';
import { downloadSvgAsPng } from '../utils/imageProcessing';
import { getSgkPageForLesson } from '../data/sgkCurriculumTree';
import { getPpctWeekItems, getPpctPeriodItem } from '../data/defaultPpctData';
import { getGradePpctInfo } from '../utils/academicCalendar';
import {
  applyBatchFindReplaceToPlans,
  applyBatchMetaEditToPlans,
  applyBatchSectionEditToPlans,
  BatchFindReplacePayload,
  BatchMetaEditPayload,
  BatchSectionEditPayload,
  formatBatchGradesShort,
  loadSavedBatchGrades,
  normalizeBatchGrades,
  resolvePpctPeriodForWeek,
  resolveWeekForPpctPeriod
} from '../utils/batchGradeUtils';
import { BatchMultiGradeEditorPanel } from './BatchMultiGradeEditorPanel';
import { useResizableTableColumns } from '../utils/tableColumnWidths';
import { ColumnResizeHandle, ColumnWidthToolbar } from './ResizableColumnControls';
import { LvdDualInput } from './LvdDualInput';

interface TabGeneratorProps {
  week: number;
  setWeek: (w: number) => void;
  grade: number;
  setGrade: (g: number) => void;
  lessonNum: number;
  setLessonNum: (n: number) => void;
  topic: string;
  setTopic: (t: string) => void;
  title: string;
  setTitle: (t: string) => void;
  lessonRows: LessonRow[];
  setLessonRows: React.Dispatch<React.SetStateAction<LessonRow[]>>;
  scenarios: ScenarioItem[];
  images: SgkImageItem[];
  currentMasterPlan: MasterPlanItem;
  onChangeLessonContext?: (nextWeek: number, nextGrade: number, nextLessonNum: number) => void;
  planVersionStore?: PlanVersionStore;
  onSaveOfficialVersion?: (
    plan: MasterPlanItem,
    customLabel?: string,
    markAsBest?: boolean,
    baselinePlan?: MasterPlanItem | null,
    forceNewVersion?: boolean
  ) => LessonPlanVersion | void;
  onLoadPlanVersion?: (planKey: string, versionId: string) => void;
  onToggleBestVersion?: (planKey: string, versionId: string) => void;
  onDeletePlanVersion?: (planKey: string, versionId: string) => void;
  onPruneOldVersions?: (targetPlanKey?: string, keepCount?: number) => void;
  userCustomTemplates?: UserCustomTemplate[];
  activeCustomTemplateId?: string | null;
  onApplyCustomTemplate?: (tpl: UserCustomTemplate) => void;
  onSwitchToExport: () => void;
  onSwitchToMasterTemplate: () => void;
  onOpenImport?: () => void;
  onNavigateToScan?: (targetGrade: GradeLevel, targetPage?: number) => void;
  onAutoSaveGeneratedPlan?: (plan: MasterPlanItem, actionKind?: WeekLibraryActionKind) => void;
  onOpenWeeklyLibrary?: () => void;
  selectedBatchGrades?: GradeLevel[];
  onChangeBatchGrades?: (grades: GradeLevel[]) => void;
  singleGradeFocus?: boolean;
  onEnableMultiGradeMode?: () => void;
  resolveWeekPlansForBatch?: (targetW: number, grades: GradeLevel[]) => MasterPlanItem[];
  onBatchSavePlans?: (plans: MasterPlanItem[], actionKind?: WeekLibraryActionKind) => void;
  versionRefreshNonce?: number;
  isGuest?: boolean;
  onRequireAuth?: (feature: string) => void;
  onOpenRelaxLounge?: (tab?: 'audio' | 'video' | 'break') => void;
  showToast: (msg: string) => void;
}

export const TabGenerator: React.FC<TabGeneratorProps> = React.memo(({
  week,
  setWeek,
  grade,
  setGrade,
  lessonNum,
  setLessonNum,
  topic,
  setTopic,
  title,
  setTitle,
  lessonRows,
  setLessonRows,
  scenarios,
  images,
  currentMasterPlan,
  onChangeLessonContext,
  planVersionStore,
  onSaveOfficialVersion,
  onLoadPlanVersion,
  onToggleBestVersion,
  onDeletePlanVersion,
  onPruneOldVersions,
  userCustomTemplates = [],
  activeCustomTemplateId = null,
  onApplyCustomTemplate,
  onSwitchToExport,
  onSwitchToMasterTemplate,
  onOpenImport,
  onNavigateToScan,
  onAutoSaveGeneratedPlan,
  onOpenWeeklyLibrary,
  selectedBatchGrades: propBatchGrades,
  onChangeBatchGrades,
  singleGradeFocus = false,
  onEnableMultiGradeMode,
  resolveWeekPlansForBatch,
  onBatchSavePlans,
  versionRefreshNonce = 0,
  isGuest = false,
  onRequireAuth,
  showToast,
}) => {
  const { isEn, bi } = useLanguage();
  const [isAiGenerating, setIsAiGenerating] = useState<boolean>(false);
  const [lastAutoMatch, setLastAutoMatch] = useState<AutoMatchResult | null>(null);
  const [isEditMode, setIsEditMode] = useState<boolean>(!isGuest);
  const [isVersionModalOpen, setIsVersionModalOpen] = useState<boolean>(false);
  const [isSgvModalOpen, setIsSgvModalOpen] = useState<boolean>(false);
  const [sgvRefreshTick, setSgvRefreshTick] = useState<number>(0);

  // Batch 3-grade / 5-grade workflow state (default to batch mode so teacher doesn't have to pick 1 grade at a time)
  const [localBatchGrades, setLocalBatchGrades] = useState<GradeLevel[]>(() =>
    propBatchGrades && propBatchGrades.length > 0 ? normalizeBatchGrades(propBatchGrades) : loadSavedBatchGrades()
  );
  const activeBatchGrades = propBatchGrades && propBatchGrades.length > 0 ? propBatchGrades : localBatchGrades;
  const handleUpdateBatchGrades = (next: GradeLevel[]) => {
    const normalized = normalizeBatchGrades(next);
    setLocalBatchGrades(normalized);
    onChangeBatchGrades?.(normalized);
  };
  const [workScopeMode, setWorkScopeMode] = useState<'batch' | 'single'>('batch');
  const [batchRefreshTick, setBatchRefreshTick] = useState<number>(0);

  const safeGrade: GradeLevel = ([1, 2, 3, 4, 5].includes(Number(grade)) ? Number(grade) : 1) as GradeLevel;
  const currentWeekPpct = useMemo(() => getGradePpctInfo(safeGrade, week), [safeGrade, week]);

  // Safety net: keep lessonNum strictly synchronized with the selected week's PPCT period pair
  useEffect(() => {
    const p1 = currentWeekPpct.periods[0];
    const p2 = currentWeekPpct.periods[1];
    if (lessonNum !== p1 && lessonNum !== p2) {
      const snapped = resolvePpctPeriodForWeek(safeGrade, week, lessonNum);
      if (onChangeLessonContext) {
        onChangeLessonContext(week, safeGrade, snapped);
      } else {
        setLessonNum(snapped);
      }
    }
  }, [week, safeGrade]);

  // Defer non-urgent plan store & row snapshots so typing & mobile taps respond in <16ms
  const deferredPlanVersionStore = useDeferredValue(planVersionStore);
  const deferredLessonRows = useDeferredValue(lessonRows);
  const activeBatchGradesKey = activeBatchGrades.join(',');

  // Resolve live plans ONLY for active selected grades (3 khối or 5 khối) when batch mode is active
  const batchWeekPlans = useMemo<MasterPlanItem[]>(() => {
    if (!resolveWeekPlansForBatch || workScopeMode !== 'batch') return [];
    return resolveWeekPlansForBatch(week, activeBatchGrades);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resolveWeekPlansForBatch, week, workScopeMode, activeBatchGradesKey, deferredPlanVersionStore, versionRefreshNonce, batchRefreshTick]);

  const handleBatchUpdateSingleTitleTopic = (
    targetGrade: GradeLevel,
    targetLessonNum: number,
    nextTopic: string,
    nextTitle: string
  ) => {
    const targetPlan = batchWeekPlans.find(
      (p) => Number(p.grade) === Number(targetGrade) && Number(p.lessonNum) === Number(targetLessonNum)
    );
    if (!targetPlan) return;
    const updated: MasterPlanItem = normalizeMasterPlan({
      ...targetPlan,
      topic: nextTopic,
      title: nextTitle,
      integrations: buildMasterPlanIntegrationsFromAddress(targetGrade, week, targetLessonNum, nextTitle)
    });
    onBatchSavePlans?.([updated], 'edited');
    setBatchRefreshTick((t) => t + 1);
  };

  const handleBatchApplySectionEdit = (payload: BatchSectionEditPayload) => {
    const { updatedPlans, modifiedPlansCount, modifiedRowsCount } = applyBatchSectionEditToPlans(
      batchWeekPlans,
      activeBatchGrades,
      payload
    );
    if (modifiedPlansCount === 0) {
      showToast(`⚠️ Không tìm thấy mục ${payload.sectionTarget} phù hợp trong ${formatBatchGradesShort(activeBatchGrades)}.`);
      return;
    }
    const changed = updatedPlans.filter((p) => activeBatchGrades.includes(p.grade as GradeLevel));
    onBatchSavePlans?.(changed, 'edited');
    setBatchRefreshTick((t) => t + 1);
    showToast(
      `✅ Đã sửa đồng loạt mục ${payload.sectionTarget} cho ${formatBatchGradesShort(activeBatchGrades)} (${modifiedPlansCount} tiết · ${modifiedRowsCount} dòng hoạt động)!`
    );
  };

  const handleBatchApplyMetaEdit = (payload: BatchMetaEditPayload) => {
    const { updatedPlans, modifiedPlansCount } = applyBatchMetaEditToPlans(
      batchWeekPlans,
      activeBatchGrades,
      payload
    );
    if (modifiedPlansCount === 0) return;
    const changed = updatedPlans.filter((p) => activeBatchGrades.includes(p.grade as GradeLevel));
    onBatchSavePlans?.(changed, 'edited');
    setBatchRefreshTick((t) => t + 1);
    showToast(
      `✅ Đã cập nhật thông tin chung đồng loạt cho ${formatBatchGradesShort(activeBatchGrades)} (${modifiedPlansCount} tiết)!`
    );
  };

  const handleBatchApplyFindReplace = (payload: BatchFindReplacePayload) => {
    const { updatedPlans, modifiedPlansCount, replacementsCount } = applyBatchFindReplaceToPlans(
      batchWeekPlans,
      activeBatchGrades,
      payload
    );
    if (replacementsCount === 0) {
      showToast(`Không tìm thấy cụm từ "${payload.findText}" trong ${formatBatchGradesShort(activeBatchGrades)} (Tuần ${week}).`);
      return;
    }
    const changed = updatedPlans.filter((p) => activeBatchGrades.includes(p.grade as GradeLevel));
    onBatchSavePlans?.(changed, 'edited');
    setBatchRefreshTick((t) => t + 1);
    showToast(
      `✅ Đã thay thế đồng loạt ${replacementsCount} vị trí trên ${modifiedPlansCount} tiết của ${formatBatchGradesShort(activeBatchGrades)}!`
    );
  };

  const handleBatchGenerateSelectedGrades = () => {
    const generated: MasterPlanItem[] = [];
    activeBatchGrades.forEach((g) => {
      const ppct = getGradePpctInfo(g, week);
      ppct.periods.forEach((pNum, idx) => {
        const existing = batchWeekPlans.find((p) => Number(p.grade) === g && Number(p.lessonNum) === pNum);
        const ppctItem = getPpctPeriodItem(g, pNum);
        const targetTopic =
          existing?.topic ||
          ppctItem?.topic ||
          (idx === 1 ? ppct.period2Topic : ppct.period1Topic) ||
          ppct.defaultTopic;
        const targetTitle =
          existing?.title ||
          ppctItem?.lessonTitle ||
          (idx === 1 ? ppct.period2Title : ppct.period1Title) ||
          ppct.defaultTitle;
        const baseTemplate = existing || currentMasterPlan;
        const match = generateNextWeekPlan(g, week, pNum, targetTopic, targetTitle, baseTemplate, images);
        const rowsWithInteg = enforceStrict3ColumnSeparation(
          ensureWeeklyFitnessRowInRows(
            applyOfficialIntegrationsToLessonRows(match.newRows, g, week, pNum, targetTitle),
            g,
            targetTitle,
            targetTopic,
            week,
            pNum
          ),
          g,
          targetTitle
        );
        const officialInteg = buildMasterPlanIntegrationsFromAddress(g, week, pNum, targetTitle);
        generated.push(
          normalizeMasterPlan({
            ...baseTemplate,
            id: `plan_k${g}_t${pNum}_w${week}`,
            grade: g,
            week,
            lessonNum: pNum,
            topic: targetTopic,
            title: targetTitle,
            integrations: officialInteg,
            rows: rowsWithInteg
          })
        );
      });
    });

    if (generated.length > 0) {
      onBatchSavePlans?.(generated, 'generated');
      setBatchRefreshTick((t) => t + 1);
      showToast(
        `⚡ Đã sinh & tự lưu đồng loạt ${generated.length} tiết giáo án chuẩn SGK cho ${formatBatchGradesShort(activeBatchGrades)} (Tuần ${week})!`
      );
    }
  };

  const handleBatchSyncPpctSelectedGrades = () => {
    const synced: MasterPlanItem[] = [];
    activeBatchGrades.forEach((g) => {
      const ppct = getGradePpctInfo(g, week);
      ppct.periods.forEach((pNum, idx) => {
        const existing = batchWeekPlans.find((p) => Number(p.grade) === g && Number(p.lessonNum) === pNum);
        const ppctItem = getPpctPeriodItem(g, pNum);
        const nextTopic =
          ppctItem?.topic || (idx === 1 ? ppct.period2Topic : ppct.period1Topic) || ppct.defaultTopic;
        const nextTitle =
          ppctItem?.lessonTitle || (idx === 1 ? ppct.period2Title : ppct.period1Title) || ppct.defaultTitle;
        const baseRows = createBalancedGranularLessonRows(g, nextTitle, images, undefined, undefined, week, pNum, nextTopic);
        const finalRows = enforceStrict3ColumnSeparation(
          ensureWeeklyFitnessRowInRows(
            applyOfficialIntegrationsToLessonRows(baseRows, g, week, pNum, nextTitle),
            g,
            nextTitle,
            nextTopic,
            week,
            pNum
          ),
          g,
          nextTitle,
          nextTopic
        );
        const officialInteg = buildMasterPlanIntegrationsFromAddress(g, week, pNum, nextTitle);
        synced.push(
          normalizeMasterPlan({
            ...(existing || currentMasterPlan),
            id: `plan_k${g}_t${pNum}_w${week}`,
            grade: g,
            week,
            lessonNum: pNum,
            topic: nextTopic,
            title: nextTitle,
            integrations: officialInteg,
            rows: finalRows
          })
        );
      });
    });

    if (synced.length > 0) {
      onBatchSavePlans?.(synced, 'edited');
      setBatchRefreshTick((t) => t + 1);
      showToast(
        `🛡️ Đã đồng bộ đúng Tiết PPCT (${(week - 1) * 2 + 1}–${(week - 1) * 2 + 2}), tên bài SGK & tích hợp Tuần ${week} cho ${formatBatchGradesShort(activeBatchGrades)}!`
      );
    }
  };

  const persistGeneratedSnapshot = (
    targetGrade: number,
    targetWeek: number,
    targetLessonNum: number,
    targetTopic: string,
    targetTitle: string,
    nextRows: LessonRow[],
    actionKind: WeekLibraryActionKind = 'generated'
  ) => {
    if (!onAutoSaveGeneratedPlan || !nextRows || nextRows.length === 0) return;
    const officialInteg = buildMasterPlanIntegrationsFromAddress(
      targetGrade,
      targetWeek,
      targetLessonNum,
      targetTitle
    );
    const weekDates = getResolvedDatesForWeek(targetWeek);
    const planSnapshot = normalizeMasterPlan({
      ...currentMasterPlan,
      id: `plan_k${targetGrade}_t${targetLessonNum}_w${targetWeek}`,
      grade: targetGrade as GradeLevel,
      week: targetWeek,
      lessonNum: targetLessonNum,
      topic: targetTopic,
      title: targetTitle,
      dateRange: weekDates.dateRange,
      signatures: {
        ...currentMasterPlan.signatures,
        locationDate: weekDates.approvalDate
      },
      integrations: officialInteg,
      rows: JSON.parse(JSON.stringify(nextRows))
    });
    onAutoSaveGeneratedPlan(planSnapshot, actionKind);
  };

  useEffect(() => {
    const onSgvUpdated = () => setSgvRefreshTick((t) => t + 1);
    window.addEventListener(SGV_LESSONS_UPDATED_EVENT, onSgvUpdated);
    return () => window.removeEventListener(SGV_LESSONS_UPDATED_EVENT, onSgvUpdated);
  }, []);

  const matchedSgvLesson = useMemo(
    () => findOfficialSgvLesson(grade, title, topic),
    [grade, title, topic, sgvRefreshTick]
  );

  const handleApplySgvLessonToCurrent = (sgvUnit: SgvLessonUnit, unitPeriodIndex?: number) => {
    const nextRows = applySgvOfficialLessonToRows(
      sgvUnit,
      grade,
      title || sgvUnit.title,
      images,
      week,
      lessonNum,
      unitPeriodIndex
    );
    setLessonRows(nextRows);
    persistGeneratedSnapshot(grade, week, lessonNum, topic, title || sgvUnit.title, nextRows, 'generated');
    const periodNote =
      unitPeriodIndex && sgvUnit.periods > 1 ? ` (Tiết ${unitPeriodIndex}/${sgvUnit.periods})` : '';
    showToast(
      `✓ Đã phân bổ & tự lưu vào Thư viện: chuẩn SGV Lớp ${sgvUnit.grade} (${sgvUnit.sgvPages})${periodNote} — "${sgvUnit.title}"!`
    );
  };

  useEffect(() => {
    if (isGuest) {
      setIsEditMode(false);
    }
  }, [isGuest]);

  const effectiveEditMode = !isGuest && isEditMode;

  const activePlanKey = useMemo(() => getPlanVersionKey(week, grade, lessonNum), [week, grade, lessonNum]);

  const versionsForCurrent = useMemo(() => {
    if (!planVersionStore) return [];
    return getVersionsForPlan(planVersionStore, week, grade, lessonNum);
  }, [planVersionStore, week, grade, lessonNum]);

  const preferredVersion = useMemo(() => {
    if (!planVersionStore) return null;
    return getPreferredVersionForPlan(planVersionStore, week, grade, lessonNum);
  }, [planVersionStore, week, grade, lessonNum]);

  const bestVersion = useMemo(() => {
    if (!planVersionStore) return null;
    return getBestVersionForPlan(planVersionStore, week, grade, lessonNum);
  }, [planVersionStore, week, grade, lessonNum]);

  const unfinishedDraft = useMemo(() => {
    if (!planVersionStore) return null;
    return getUnfinishedDraftForPlan(planVersionStore, week, grade, lessonNum);
  }, [planVersionStore, week, grade, lessonNum]);

  const currentPlanSnapshot: MasterPlanItem = useMemo(
    () =>
      normalizeMasterPlan({
        ...currentMasterPlan,
        id: `plan_k${grade}_t${lessonNum}_w${week}`,
        grade: grade as GradeLevel,
        week,
        lessonNum,
        topic,
        title,
        rows: deferredLessonRows
      }),
    [currentMasterPlan, grade, lessonNum, week, topic, title, deferredLessonRows]
  );

  const [justSavedFeedback, setJustSavedFeedback] = useState<boolean>(false);

  const [isNavPanelOpen, setIsNavPanelOpen] = useState<boolean>(false);

  const setNavPanelOpen = (next: boolean) => {
    setIsNavPanelOpen(next);
  };

  const toggleNavPanel = () => setNavPanelOpen(!isNavPanelOpen);

  const [navPanelTab, setNavPanelTab] = useState<'nav' | 'tools'>('nav');
  const [isOverviewExpanded, setIsOverviewExpanded] = useState<boolean>(false);
  const [isLessonMetaOpen, setIsLessonMetaOpen] = useState<boolean>(true);
  const [isCurriculumExtraOpen, setIsCurriculumExtraOpen] = useState<boolean>(false);

  const openFloatingMenuTab = (tab: 'nav' | 'tools') => {
    setNavPanelTab(tab);
    setNavPanelOpen(true);
  };

  const [highlightedRowIdx, setHighlightedRowIdx] = useState<number | null>(null);
  const highlightTimerRef = useRef<number | null>(null);
  const topAnchorRef = useRef<HTMLDivElement | null>(null);
  const bottomAnchorRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    return () => {
      if (highlightTimerRef.current) {
        window.clearTimeout(highlightTimerRef.current);
      }
    };
  }, []);

  const handleJumpToActivity = (idx: number) => {
    const candidates = Array.from(
      document.querySelectorAll<HTMLElement>(`[data-tab5-activity-idx="${idx}"]`)
    );
    const visibleTarget = candidates.find((el) => el.getClientRects().length > 0) || candidates[0];
    if (visibleTarget) {
      visibleTarget.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setHighlightedRowIdx(idx);
      if (highlightTimerRef.current) {
        window.clearTimeout(highlightTimerRef.current);
      }
      highlightTimerRef.current = window.setTimeout(() => {
        setHighlightedRowIdx((prev) => (prev === idx ? null : prev));
      }, 1800);
    }
  };

  const handleJumpToTop = () => {
    topAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleJumpToBottom = () => {
    bottomAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  };

  const handleToggleEditMode = () => {
    if (isGuest && onRequireAuth) {
      onRequireAuth('Chỉnh sửa trực tiếp nội dung 4 cột');
      return;
    }
    setIsEditMode(!isEditMode);
  };

  const handleQuickSaveTab5 = () => {
    if (isGuest && onRequireAuth) {
      onRequireAuth('Lưu thay đổi giáo án & đồng bộ sang Tab 6');
      return;
    }
    if (onSaveOfficialVersion) {
      onSaveOfficialVersion(currentPlanSnapshot, undefined, false, null, false);
    }
    setJustSavedFeedback(true);
    setTimeout(() => setJustSavedFeedback(false), 2600);
  };

  // Compute textbook PDF page for current lesson
  const sgkInfo = useMemo(() => getSgkPageForLesson(grade, title, topic), [grade, title, topic]);

  // Real-time MoET & SGK Compliance Audit (deferred so typing & tapping never janks)
  const auditReport: ComplianceAuditReport = useMemo(() => {
    return auditPlanAgainstCurriculum(grade, week, lessonNum, title, deferredLessonRows);
  }, [grade, week, lessonNum, title, deferredLessonRows]);

  // Modals for manual picking
  const [targetRowForFormation, setTargetRowForFormation] = useState<number | null>(null);
  const lessonCols = useResizableTableColumns('lessonPlan');
  const [targetRowForStudio, setTargetRowForStudio] = useState<number | null>(null);
  const [studioInitialDiagram, setStudioInitialDiagram] = useState<FormationDiagram | null>(null);
  const [studioReferenceImage, setStudioReferenceImage] = useState<SgkImageItem | null>(null);
  const [studioRowContext, setStudioRowContext] = useState<string>('');
  const [studioAutoAnalyze, setStudioAutoAnalyze] = useState<boolean>(false);
  const [targetRowForImage, setTargetRowForImage] = useState<number | null>(null);

  const handleOpenStudioFromColumn1Image = (
    rowIdx: number,
    imgUrl: string,
    imgTitle: string | undefined,
    folder: SgkImageItem['folder'],
    rowContent: string
  ) => {
    if (!imgUrl) return;
    setStudioInitialDiagram(null);
    const mappedCategory: SgkImageItem['category'] =
      folder === 'khoiDong'
        ? 'khoi_dong'
        : folder === 'troChoiKhoiDong'
        ? 'tro_choi_khoi_dong'
        : folder === 'luyenTap'
        ? 'tap_luyen'
        : folder === 'troChoi'
        ? 'tro_choi'
        : folder === 'vanDung'
        ? 'van_dung'
        : 'dong_tac';
    setStudioReferenceImage({
      id: `gen_col1_ref_${rowIdx}_${Date.now()}`,
      title: (imgTitle || title || 'Động tác tập luyện').trim(),
      caption: rowContent.replace(/\s+/g, ' ').trim().slice(0, 140),
      grade: String(grade),
      lessonTitle: title,
      folder,
      category: mappedCategory,
      imgUrl,
      createdAt: Date.now()
    });
    setStudioRowContext(rowContent);
    setStudioAutoAnalyze(true);
    setTargetRowForStudio(rowIdx);
  };
  const [isBindingManagerOpen, setIsBindingManagerOpen] = useState<boolean>(false);
  const [bindingRevision, setBindingRevision] = useState<number>(0);

  // Lắng nghe thay đổi từ Quản Lý Khớp Ảnh & Sơ Đồ hoặc Kho Sơ Đồ Tự Thiết Kế
  useEffect(() => {
    const onBindingsUpdated = () => setBindingRevision((r) => r + 1);
    window.addEventListener(ASSET_BINDINGS_EVENT, onBindingsUpdated);
    window.addEventListener(CUSTOM_FORMATIONS_CHANGED_EVENT, onBindingsUpdated);
    return () => {
      window.removeEventListener(ASSET_BINDINGS_EVENT, onBindingsUpdated);
      window.removeEventListener(CUSTOM_FORMATIONS_CHANGED_EVENT, onBindingsUpdated);
    };
  }, []);

  // Tự động cấp ảnh còn thiếu (đặc biệt ảnh Vận dụng như "vận dụng đầu cổ" hoặc ảnh vừa ghim khóa) ngay khi mở Tab 5
  useEffect(() => {
    if (!images || images.length === 0) return;

    setLessonRows((prevRows) => {
      if (!prevRows || prevRows.length === 0) return prevRows;

      const warmupRow = prevRows.find((r) => r.content?.includes('1.3'));
      const practiceRow = prevRows.find(
        (r) =>
          r.content?.includes('3.5') ||
          (r.content?.includes('3.4') && r.content.toLowerCase().includes('trò chơi'))
      );
      const warmupGameHint = warmupRow ? extractGameNameFromRowText(warmupRow.content || '') : '';
      const practiceGameHint = practiceRow ? extractGameNameFromRowText(practiceRow.content || '') : '';

      const slotAssets = resolveLessonSlotAssets(
        grade,
        title,
        topic,
        images,
        warmupGameHint || undefined,
        practiceGameHint || undefined
      );

      let changed = false;
      const isAssessment =
        (title || '').toLowerCase().includes('kiểm tra') ||
        (title || '').toLowerCase().includes('đánh giá');

      const nextRows = prevRows.map((row, idx) => {
        if (row.userEditedMedia || row.userClearedContentImages) return row;

        const hasMedia =
          Boolean(row.contentImgUrl) ||
          Boolean(row.contentImages && row.contentImages.length > 0) ||
          hasInlineMedia(row.content);
        if (hasMedia && bindingRevision === 0) return row;

        const c = (row.content || '').toLowerCase();
        const isPureNhanLop =
          (c.includes('1.1.') || c.includes('nhận lớp')) &&
          !c.includes('1.2.') &&
          !c.includes('1.3.');
        if (isPureNhanLop) return row;

        const isWarmupGame =
          c.includes('1.3') || (c.includes('trò chơi') && c.includes('khởi động'));
        const isKhoiDong =
          !isWarmupGame &&
          (c.includes('1.2.') || (c.includes('khởi động') && !c.includes('1.1.')));
        const isMovement =
          c.includes('2.1') || c.includes('khám phá') || c.includes('kỹ thuật mới');
        const isPracticeGame =
          c.includes('3.5') ||
          (c.includes('3.4') && c.includes('trò chơi')) ||
          (c.includes('trò chơi') && c.includes('vận động'));
        const isPracticeSub =
          !isPracticeGame &&
          (c.includes('3.1.') || c.includes('3.2.'));
        const hasVanDungText =
          c.includes('4.2') || c.includes('câu hỏi vận dụng') || /vận dụng\s*:/.test(c);
        const isPureCooldown =
          (c.includes('4.1') || c.includes('hồi tĩnh')) && !hasVanDungText;
        const isVanDung = !isPureCooldown && hasVanDungText;

        const attachSingle = (url: string, imgTitle: string, idPrefix: string) => {
          if (row.contentImgUrl === url && row.contentImages?.length === 1) return row;
          changed = true;
          return {
            ...row,
            contentImgUrl: url,
            contentImgTitle: imgTitle,
            contentImages: [{ id: `${idPrefix}_${idx}`, url, title: imgTitle }]
          };
        };

        if (isKhoiDong && slotAssets.khoiDongImg?.url && (!hasMedia || bindingRevision > 0)) {
          return attachSingle(slotAssets.khoiDongImg.url, slotAssets.khoiDongImg.title, 'live_kd');
        }
        if (isWarmupGame && slotAssets.warmupGameImg?.url && (!hasMedia || bindingRevision > 0)) {
          return attachSingle(slotAssets.warmupGameImg.url, slotAssets.warmupGameImg.title, 'live_wg');
        }
        if (isMovement && !isAssessment && slotAssets.movementDetails?.imgUrl && (!hasMedia || bindingRevision > 0)) {
          const mov = slotAssets.movementDetails;
          const imgs =
            mov.allImages && mov.allImages.length > 0
              ? mov.allImages
              : [{ id: `live_mv_${idx}`, url: mov.imgUrl, title: mov.imgTitle }];
          if (row.contentImgUrl === mov.imgUrl && row.contentImages?.length === imgs.length) {
            return row;
          }
          changed = true;
          return {
            ...row,
            contentImgUrl: mov.imgUrl,
            contentImgTitle: mov.imgTitle,
            contentImages: imgs
          };
        }
        if (isPracticeSub && (!hasMedia || bindingRevision > 0)) {
          const ltImg = c.includes('3.1.')
            ? slotAssets.luyenTapBySlot.dongLoat
            : slotAssets.luyenTapBySlot.toNhom || slotAssets.luyenTapImg;
          if (ltImg?.url) {
            return attachSingle(ltImg.url, ltImg.title, 'live_lt');
          }
        }
        if (isPracticeGame && slotAssets.practiceGameImg?.url && (!hasMedia || bindingRevision > 0)) {
          return attachSingle(slotAssets.practiceGameImg.url, slotAssets.practiceGameImg.title, 'live_pg');
        }
        if (isVanDung && slotAssets.vanDungImg?.url && (!hasMedia || bindingRevision > 0)) {
          return attachSingle(slotAssets.vanDungImg.url, slotAssets.vanDungImg.title, 'live_vd');
        }

        return row;
      });

      if (bindingRevision > 0) {
        const withUpdatedFormations = applyGradeDistinctFormationsToRows(nextRows, grade, false, {
          week,
          lessonTitle: title,
          topic
        });
        return withUpdatedFormations;
      }

      return changed ? nextRows : prevRows;
    });
  }, [images, grade, week, title, topic, bindingRevision]);

  // Advanced inline & column attachment pickers
  const [targetInlinePicker, setTargetInlinePicker] = useState<{
    rowIndex: number;
    col: 'content' | 'gv' | 'hs';
    type: 'image' | 'formation';
    cursorStart: number;
    cursorEnd: number;
  } | null>(null);

  const [targetColAttachment, setTargetColAttachment] = useState<{
    rowIndex: number;
    col: 'content' | 'gv' | 'hs';
    type: 'image' | 'formation';
    initialCategory?: 'all' | ImageClassificationCategory;
    initialSearchQuery?: string;
    suggestedKeywords?: string[];
    gameName?: string;
  } | null>(null);

  const mapSubFolderToPickerCategory = (subFolder?: string): ImageClassificationCategory => {
    switch (subFolder) {
      case 'khoiDong':
        return 'khoi_dong';
      case 'troChoiKhoiDong':
        return 'tro_choi_kd';
      case 'luyenTap':
        return 'luyen_tap';
      case 'troChoi':
        return 'tro_choi_vd';
      case 'vanDung':
        return 'van_dung';
      default:
        return 'dong_tac';
    }
  };

  // Dynamically build 1-click syllabus presets for current week (and adjacent weeks) directly from the official 35-week PPCT plan
  const relevantPresets = useMemo(() => {
    const targetWeeks = Array.from(
      new Set([Math.max(1, week - 1), week, Math.min(35, week + 1)])
    ).sort((a, b) => a - b);

    const ppctPresets = targetWeeks.flatMap((w) =>
      getPpctWeekItems(grade as GradeLevel, w).map((item) => ({
        week: item.week,
        grade: item.grade,
        lessonNum: item.period,
        topic: item.topic,
        title: item.lessonTitle,
        movementNames: [item.lessonTitle],
        suggestedGame: ''
      }))
    );

    if (ppctPresets.length > 0) return ppctPresets;
    return nextWeeksSyllabusPresets.filter((p) => p.grade === grade);
  }, [grade, week]);

  const handleSelectPresetLesson = (preset: typeof nextWeeksSyllabusPresets[0]) => {
    if (onChangeLessonContext) {
      onChangeLessonContext(preset.week, preset.grade, preset.lessonNum);
    } else {
      setWeek(preset.week);
      setGrade(preset.grade);
      setLessonNum(preset.lessonNum);
    }
    setTopic(preset.topic);
    setTitle(preset.title);

    // Automatically generate using Master Template
    const match = generateNextWeekPlan(
      preset.grade,
      preset.week,
      preset.lessonNum,
      preset.topic,
      preset.title,
      currentMasterPlan,
      images
    );

    const rowsWithOfficialInteg = enforceStrict3ColumnSeparation(
      ensureWeeklyFitnessRowInRows(
        applyOfficialIntegrationsToLessonRows(
          match.newRows,
          preset.grade,
          preset.week,
          preset.lessonNum,
          preset.title
        ),
        preset.grade,
        preset.title,
        preset.topic,
        preset.week,
        preset.lessonNum
      ),
      preset.grade,
      preset.title
    );

    setLessonRows(rowsWithOfficialInteg);
    setLastAutoMatch(match);
    persistGeneratedSnapshot(
      preset.grade,
      preset.week,
      preset.lessonNum,
      preset.topic,
      preset.title,
      rowsWithOfficialInteg,
      'generated'
    );

    showToast(
      `✨ Đã sinh & tự lưu vào Thư viện giáo án Tuần ${preset.week} - Tiết ${preset.lessonNum} (Khối ${preset.grade})!`
    );
  };

  // Run the Auto-Match & Generation Engine
  const handleAutoGenerateFromMaster = () => {
    const match = generateNextWeekPlan(
      grade,
      week,
      lessonNum,
      topic,
      title,
      currentMasterPlan,
      images
    );

    const rowsWithOfficialInteg = enforceStrict3ColumnSeparation(
      ensureWeeklyFitnessRowInRows(
        applyOfficialIntegrationsToLessonRows(
          match.newRows,
          grade,
          week,
          lessonNum,
          title
        ),
        grade,
        title,
        topic,
        week,
        lessonNum
      ),
      grade,
      title
    );

    setLessonRows(rowsWithOfficialInteg);
    setLastAutoMatch(match);
    persistGeneratedSnapshot(grade, week, lessonNum, topic, title, rowsWithOfficialInteg, 'generated');

    showToast(
      `⚡ Đã sinh & tự lưu vào Thư viện (Tuần ${week} · Khối ${grade}): Nhận diện ${match.detectedMovements.length} động tác, tự gắn ${match.matchedImages.length} ảnh kỹ thuật và ${match.matchedFormations.length} sơ đồ!`
    );
  };

  // 1-Click: Auto-scan teacher's library and attach to all rows
  const handleAutoScanLibraryAndAttach = () => {
    if (isGuest && onRequireAuth) {
      onRequireAuth('Quét Thư viện & tự động gắn ảnh kỹ thuật');
      return;
    }
    const result = autoScanLibraryAndAttachToRows(lessonRows, images, grade, title, topic, week);
    const cleaned = enforceStrict3ColumnSeparation(result.updatedRows, grade, title, topic);
    setLessonRows(cleaned);
    persistGeneratedSnapshot(grade, week, lessonNum, topic, title, cleaned, 'edited');
    showToast(
      `⚡ Đã quét thư viện (${images.length} ảnh) & sơ đồ tự thiết kế: Tự động gắn ${result.attachedCount} ảnh kỹ thuật & sơ đồ đội hình Tuần ${week}!`
    );
  };

  // 1-Click: Split activities into separate 1:1 horizontally aligned rows
  const handleSplitAndBalanceRows = () => {
    if (isGuest && onRequireAuth) {
      onRequireAuth('Tách 3.1, 3.2, 3.3 & cân bằng cấu trúc 11 hoạt động');
      return;
    }
    const balanced = createBalancedGranularLessonRows(grade, title, images, undefined, undefined, week, lessonNum, topic);
    setLessonRows(balanced);
    persistGeneratedSnapshot(grade, week, lessonNum, topic, title, balanced, 'generated');
    showToast(
      `✨ Đã chuẩn hóa bảng ${balanced.length} hoạt động & tự động lưu vào Thư viện Tuần ${week}!`
    );
  };

  // 1-Click: Rà soát & Chuẩn hóa sư phạm (Loại bỏ ảnh chèn sai, khớp đúng tranh kỹ thuật và sơ đồ SGK)
  const handleAuditAndFixPedagogicalRules = () => {
    if (isGuest && onRequireAuth) {
      onRequireAuth('Rà soát & chuẩn hóa sư phạm giáo án');
      return;
    }
    const result = autoScanLibraryAndAttachToRows(lessonRows, images, grade, title, topic, week);
    const rowsWithInteg =
      week >= 1 && week <= 35
        ? applyOfficialIntegrationsToLessonRows(result.updatedRows, grade, week, lessonNum, title)
        : result.updatedRows;
    const finalRows = enforceStrict3ColumnSeparation(
      ensureWeeklyFitnessRowInRows(rowsWithInteg, grade, title, topic, week, lessonNum),
      grade,
      title,
      topic
    );
    setLessonRows(finalRows);
    persistGeneratedSnapshot(grade, week, lessonNum, topic, title, finalRows, 'edited');
    showToast(
      `🛡️ Đã rà soát, chuẩn hóa sư phạm và tự động lưu vào Thư viện Tuần ${week}!`
    );
  };

  // Official integration address & exact table placements matched automatically for (grade, week, lessonNum, title)
  const officialIntegration = useMemo(
    () => getIntegrationAddressForLesson(grade, week, lessonNum, title),
    [grade, week, lessonNum, title]
  );

  const officialActivityPlacements = useMemo(
    () => getLessonActivityIntegrationPlacements(grade, week, lessonNum, title),
    [grade, week, lessonNum, title]
  );

  // 1-Click: Automatically inject all weekly/lesson/grade integration placements into their exact matching rows & columns (Nội dung / GV / HS)
  const handleInsertOfficialIntegrationToLesson = () => {
    if (isGuest && onRequireAuth) {
      onRequireAuth('Tự động chèn địa chỉ tích hợp chuẩn vào bảng hoạt động dạy học');
      return;
    }
    if (!lessonRows || lessonRows.length === 0) return;

    const updated = applyOfficialIntegrationsToLessonRows(lessonRows, grade, week, lessonNum, title);
    setLessonRows(updated);
    persistGeneratedSnapshot(grade, week, lessonNum, topic, title, updated, 'edited');

    const uniqueSlots = Array.from(new Set(officialActivityPlacements.map((p) => p.slotShortLabel))).join(', ');
    showToast(
      `✅ Đã chèn nội dung tích hợp (${officialIntegration.headerLabel}) vào đúng các hoạt động: ${uniqueSlots} và tự động lưu!`
    );
  };

  // Gemini AI Custom Adaptation
  const handleAiRefine = async () => {
    if (isGuest && onRequireAuth) {
      onRequireAuth('Tinh chỉnh giáo án bằng Gemini AI');
      return;
    }
    setIsAiGenerating(true);
    showToast('Gemini AI đang hiệu chỉnh kịch bản theo yêu cầu chuẩn GDPT 2018...');

    try {
      const res = await fetch('/api/ai/generate-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          grade,
          week,
          lessonNum,
          topic,
          title,
          sgvContext: matchedSgvLesson || undefined
        }),
      });

      const data = await res.json();
      if (data.success && data.plan && data.plan.rows) {
        // Merge AI text with current images & formation diagrams
        const mergedRows = data.plan.rows.map((row: LessonRow, idx: number) => {
          const origRow = lessonRows[idx];
          return {
            ...row,
            contentImgUrl: origRow?.contentImgUrl || row.contentImgUrl,
            contentImgTitle: origRow?.contentImgTitle || row.contentImgTitle,
            hsImgUrl: origRow?.hsImgUrl || row.hsImgUrl,
            hsImgTitle: origRow?.hsImgTitle || row.hsImgTitle,
          };
        });

        const standardizedAiRows = enforceStrict3ColumnSeparation(mergedRows, grade, title);
        setLessonRows(standardizedAiRows);
        persistGeneratedSnapshot(grade, week, lessonNum, topic, title, standardizedAiRows, 'generated');
        showToast('✨ Gemini AI đã tinh chỉnh & tự lưu giáo án vào Thư viện!');
      } else {
        throw new Error(data.error || 'Lỗi xử lý AI');
      }
    } catch (err: any) {
      console.warn('AI generate fallback:', err);
      // Fallback: run local auto generator
      handleAutoGenerateFromMaster();
    } finally {
      setIsAiGenerating(false);
    }
  };

  // Row update handlers
  const handleUpdateRow = (idx: number, field: keyof LessonRow, val: string) => {
    if (isGuest && onRequireAuth) {
      onRequireAuth('Chỉnh sửa nội dung giáo án');
      return;
    }
    setLessonRows((prev) => {
      const updated = [...prev];
      updated[idx] = { ...updated[idx], [field]: val };
      return updated;
    });
  };

  const handleAddRow = () => {
    if (isGuest && onRequireAuth) {
      onRequireAuth('Thêm dòng hoạt động mới vào giáo án');
      return;
    }
    setLessonRows((prev) => [
      ...prev,
      {
        content: 'Hoạt động bổ sung',
        lvd: "3 - 5'",
        gv: '- GV chỉ dẫn.',
        hs: '- HS thực hiện.',
      },
    ]);
    showToast('Đã thêm 1 dòng hoạt động mới!');
  };

  const handleDeleteRow = (idx: number) => {
    if (isGuest && onRequireAuth) {
      onRequireAuth('Xóa dòng hoạt động trong giáo án');
      return;
    }
    if (lessonRows.length <= 1) return;
    setLessonRows((prev) => prev.filter((_, i) => i !== idx));
    showToast('Đã xóa dòng hoạt động.');
  };

  const handleMoveRow = (idx: number, dir: 'up' | 'down') => {
    if (isGuest && onRequireAuth) {
      onRequireAuth('Sắp xếp lại các dòng hoạt động');
      return;
    }
    const target = dir === 'up' ? idx - 1 : idx + 1;
    if (target < 0 || target >= lessonRows.length) return;
    setLessonRows((prev) => {
      const updated = [...prev];
      const temp = updated[idx];
      updated[idx] = updated[target];
      updated[target] = temp;
      return updated;
    });
  };

  // Formation and image selectors
  const handleSelectFormation = (rowIdx: number, formation: FormationDiagram) => {
    setLessonRows((prev) => {
      const updated = [...prev];
      if (updated[rowIdx]) {
        const currentDiags: DiagramAttachment[] =
          updated[rowIdx].hsImages && updated[rowIdx].hsImages!.length > 0
            ? [...updated[rowIdx].hsImages!]
            : updated[rowIdx].hsImgUrl
            ? [{ id: `diag_init`, url: updated[rowIdx].hsImgUrl!, title: updated[rowIdx].hsImgTitle || 'Sơ đồ' }]
            : [];

        currentDiags.push({
          id: `diag_${Date.now()}`,
          url: formation.svgDataUrl,
          title: formation.name,
          userPinned: true
        });

        updated[rowIdx] = {
          ...updated[rowIdx],
          hsImgUrl: currentDiags[0]?.url,
          hsImgTitle: currentDiags[0]?.title,
          hsImages: currentDiags,
          userEditedMedia: true,
          userClearedHsImages: false
        };
      }
      return updated;
    });
    showToast(`Đã gắn "${formation.name}" vào Cột 4 dòng ${rowIdx + 1}!`);
  };

  const handleRemoveFormationDiagram = (rowIdx: number, diagIdx: number) => {
    setLessonRows((prev) => {
      const updated = [...prev];
      const targetRow = updated[rowIdx];
      if (!targetRow) return prev;

      const currentDiags: DiagramAttachment[] =
        targetRow.hsImages && targetRow.hsImages.length > 0
          ? [...targetRow.hsImages]
          : targetRow.hsImgUrl
          ? [{ id: 'diag_init', url: targetRow.hsImgUrl, title: targetRow.hsImgTitle || 'Sơ đồ' }]
          : [];

      const nextDiags = currentDiags.filter((_, i) => i !== diagIdx);
      updated[rowIdx] = {
        ...targetRow,
        hsImages: nextDiags,
        hsImgUrl: nextDiags[0]?.url || undefined,
        hsImgTitle: nextDiags[0]?.title || undefined,
        userEditedMedia: true,
        userClearedHsImages: nextDiags.length === 0
      };
      return updated;
    });
    showToast('Đã xóa sơ đồ khỏi dòng hoạt động.');
  };

  const handleSelectMovementImage = (rowIdx: number, imgUrl: string, imgTitle: string) => {
    setLessonRows((prev) => {
      const updated = [...prev];
      if (updated[rowIdx]) {
        const nextAttachment: DiagramAttachment = {
          id: `cimg_${Date.now()}`,
          url: imgUrl,
          title: imgTitle,
          userPinned: true
        };
        updated[rowIdx] = {
          ...updated[rowIdx],
          contentImgUrl: imgUrl,
          contentImgTitle: imgTitle,
          contentImages: [nextAttachment],
          userEditedMedia: true,
          userClearedContentImages: false
        };
      }
      return updated;
    });
    showToast(`Đã gắn ảnh kỹ thuật "${imgTitle}" vào Cột 1 dòng ${rowIdx + 1}!`);
  };

  const handleAddRowBelow = (idx: number) => {
    setLessonRows((prev) => {
      const updated = [...prev];
      updated.splice(idx + 1, 0, {
        content: 'Hoạt động bổ sung...',
        lvd: '2 - 3 phút',
        gv: '- Giáo viên hướng dẫn và thị phạm.',
        hs: '- Học sinh tích cực tập luyện theo hiệu lệnh.',
      });
      return updated;
    });
    showToast(`Đã chèn 1 dòng mới bên dưới dòng ${idx + 1}!`);
  };

  const handleRemoveInlineTag = (rowIndex: number, col: 'content' | 'gv' | 'hs', rawTag: string) => {
    setLessonRows((prev) => {
      const updated = [...prev];
      const currentText = updated[rowIndex]?.[col] || '';
      updated[rowIndex] = {
        ...updated[rowIndex],
        [col]: currentText.replace(rawTag, '').trim()
      };
      return updated;
    });
  };

  const onConfirmImageSelection = (rowIndex: number, imgUrl: string, imgTitle: string) => {
    if (targetInlinePicker && targetInlinePicker.type === 'image') {
      const { col, cursorStart, cursorEnd } = targetInlinePicker;
      const rIdx = targetInlinePicker.rowIndex;
      setLessonRows((prev) => {
        const updated = [...prev];
        const row = updated[rIdx];
        if (row) {
          const text = row[col] || '';
          const before = text.slice(0, cursorStart);
          const after = text.slice(cursorEnd);
          const cleanTitle = imgTitle.trim();
          registerInlineImage(cleanTitle, imgUrl);
          const tag = `[HÌNH: ${cleanTitle}]`;
          const newText = `${before}${before.length > 0 && !before.endsWith(' ') && !before.endsWith('\n') ? ' ' : ''}${tag}${after.length > 0 && !after.startsWith(' ') && !after.startsWith('\n') ? ' ' : ''}${after}`;
          updated[rIdx] = {
            ...row,
            [col]: newText
          };
        }
        return updated;
      });
      setTargetInlinePicker(null);
      showToast(`Đã chèn ảnh "[HÌNH: ${imgTitle}]" vào văn bản Cột ${col === 'content' ? '1' : col === 'gv' ? '3' : '4'}!`);
      return;
    }

    if (targetColAttachment && targetColAttachment.type === 'image') {
      const { col } = targetColAttachment;
      const rIdx = targetColAttachment.rowIndex;
      setLessonRows((prev) => {
        const updated = [...prev];
        const row = updated[rIdx];
        if (row) {
          if (col === 'content') {
            const list: DiagramAttachment[] = row.contentImages && row.contentImages.length > 0
              ? [...row.contentImages]
              : row.contentImgUrl
              ? [{ id: 'init', url: row.contentImgUrl, title: row.contentImgTitle || 'Ảnh' }]
              : [];
            list.push({ id: `cimg_${Date.now()}`, url: imgUrl, title: imgTitle, userPinned: true });
            updated[rIdx] = {
              ...row,
              contentImgUrl: list[0]?.url,
              contentImgTitle: list[0]?.title,
              contentImages: list,
              userEditedMedia: true,
              userClearedContentImages: false
            };
          } else if (col === 'gv') {
            const list: DiagramAttachment[] = row.gvImages && row.gvImages.length > 0
              ? [...row.gvImages]
              : row.gvImgUrl
              ? [{ id: 'init', url: row.gvImgUrl, title: row.gvImgTitle || 'Ảnh GV' }]
              : [];
            list.push({ id: `gvimg_${Date.now()}`, url: imgUrl, title: imgTitle, userPinned: true });
            updated[rIdx] = {
              ...row,
              gvImgUrl: list[0]?.url,
              gvImgTitle: list[0]?.title,
              gvImages: list,
              userEditedMedia: true
            };
          } else {
            const list: DiagramAttachment[] = row.hsImages && row.hsImages.length > 0
              ? [...row.hsImages]
              : row.hsImgUrl
              ? [{ id: 'init', url: row.hsImgUrl, title: row.hsImgTitle || 'Ảnh HS' }]
              : [];
            list.push({ id: `hsimg_${Date.now()}`, url: imgUrl, title: imgTitle, userPinned: true });
            updated[rIdx] = {
              ...row,
              hsImgUrl: list[0]?.url,
              hsImgTitle: list[0]?.title,
              hsImages: list,
              userEditedMedia: true,
              userClearedHsImages: false
            };
          }
        }
        return updated;
      });
      // Tự động ghi nhớ ghim khóa cho bài & mục này để các lần sinh giáo án / xuất Word sau khớp 100%
      if (col === 'content' && sgkInfo.lesson) {
        const targetRowText = (lessonRows[rIdx]?.content || '').toLowerCase();
        let inferredSlot: SubFolderType | null = null;
        if (targetRowText.includes('4.2') || targetRowText.includes('câu hỏi vận dụng') || /vận dụng\s*:/.test(targetRowText)) {
          inferredSlot = 'vanDung';
        } else if (targetRowText.includes('2.1') || targetRowText.includes('kỹ thuật mới') || targetRowText.includes('khám phá')) {
          inferredSlot = 'kyThuat';
        } else if (targetRowText.includes('1.3') || (targetRowText.includes('trò chơi') && targetRowText.includes('khởi động'))) {
          inferredSlot = 'troChoiKhoiDong';
        } else if (targetRowText.includes('1.2.') || (targetRowText.includes('khởi động') && !targetRowText.includes('1.1.'))) {
          inferredSlot = 'khoiDong';
        } else if (targetRowText.includes('3.5') || (targetRowText.includes('3.4') && targetRowText.includes('trò chơi'))) {
          inferredSlot = 'troChoi';
        } else if (targetRowText.includes('3.1.') || targetRowText.includes('3.2.')) {
          inferredSlot = 'luyenTap';
        }
        if (inferredSlot) {
          const matchedImgObj = images.find((im) => im.imgUrl === imgUrl || im.title === imgTitle);
          saveLessonSlotBinding({
            grade,
            lessonId: sgkInfo.lesson.id,
            lessonName: sgkInfo.lesson.lessonName,
            slot: inferredSlot,
            imageId: matchedImgObj?.id || `pin_${Date.now()}`,
            imageUrl: imgUrl,
            imageTitle: imgTitle,
            keywords: matchedImgObj?.matchKeywords || [imgTitle]
          });
        }
      }
      setTargetColAttachment(null);
      showToast(`📌 Đã gắn & ghi nhớ tự động ảnh vào Cột ${col === 'content' ? '1' : col === 'gv' ? '3' : '4'} dòng ${rIdx + 1}!`);
      return;
    }

    handleSelectMovementImage(rowIndex, imgUrl, imgTitle);
    setTargetRowForImage(null);
  };

  const onConfirmFormationSelection = (rowIndex: number, formation: FormationDiagram) => {
    if (targetInlinePicker && targetInlinePicker.type === 'formation') {
      const { col, cursorStart, cursorEnd } = targetInlinePicker;
      const rIdx = targetInlinePicker.rowIndex;
      setLessonRows((prev) => {
        const updated = [...prev];
        const row = updated[rIdx];
        if (row) {
          const text = row[col] || '';
          const before = text.slice(0, cursorStart);
          const after = text.slice(cursorEnd);
          const cleanTitle = formation.name.trim();
          registerInlineImage(cleanTitle, formation.svgDataUrl);
          const tag = `[SƠ ĐỒ: ${cleanTitle}]`;
          const newText = `${before}${before.length > 0 && !before.endsWith(' ') && !before.endsWith('\n') ? ' ' : ''}${tag}${after.length > 0 && !after.startsWith(' ') && !after.startsWith('\n') ? ' ' : ''}${after}`;
          updated[rIdx] = {
            ...row,
            [col]: newText
          };
        }
        return updated;
      });
      setTargetInlinePicker(null);
      showToast(`Đã chèn "[SƠ ĐỒ: ${formation.name}]" vào vị trí con trỏ!`);
      return;
    }

    if (targetColAttachment && targetColAttachment.type === 'formation') {
      const { col } = targetColAttachment;
      const rIdx = targetColAttachment.rowIndex;
      setLessonRows((prev) => {
        const updated = [...prev];
        const row = updated[rIdx];
        if (row) {
          if (col === 'content') {
            const list: DiagramAttachment[] = row.contentImages && row.contentImages.length > 0
              ? [...row.contentImages]
              : row.contentImgUrl
              ? [{ id: 'init', url: row.contentImgUrl, title: row.contentImgTitle || 'Sơ đồ' }]
              : [];
            list.push({ id: `cform_${Date.now()}`, url: formation.svgDataUrl, title: formation.name, userPinned: true });
            updated[rIdx] = {
              ...row,
              contentImgUrl: list[0]?.url,
              contentImgTitle: list[0]?.title,
              contentImages: list,
              userEditedMedia: true,
              userClearedContentImages: false
            };
          } else if (col === 'gv') {
            const list: DiagramAttachment[] = row.gvImages && row.gvImages.length > 0
              ? [...row.gvImages]
              : row.gvImgUrl
              ? [{ id: 'init', url: row.gvImgUrl, title: row.gvImgTitle || 'Sơ đồ GV' }]
              : [];
            list.push({ id: `gvform_${Date.now()}`, url: formation.svgDataUrl, title: formation.name, userPinned: true });
            updated[rIdx] = {
              ...row,
              gvImgUrl: list[0]?.url,
              gvImgTitle: list[0]?.title,
              gvImages: list,
              userEditedMedia: true
            };
          } else {
            const list: DiagramAttachment[] = row.hsImages && row.hsImages.length > 0
              ? [...row.hsImages]
              : row.hsImgUrl
              ? [{ id: 'diag_init', url: row.hsImgUrl, title: row.hsImgTitle || 'Sơ đồ' }]
              : [];
            list.push({ id: `diag_${Date.now()}`, url: formation.svgDataUrl, title: formation.name, userPinned: true });
            updated[rIdx] = {
              ...row,
              hsImgUrl: list[0]?.url,
              hsImgTitle: list[0]?.title,
              hsImages: list,
              userEditedMedia: true,
              userClearedHsImages: false
            };
          }
        }
        return updated;
      });
      setTargetColAttachment(null);
      return;
    }

    handleSelectFormation(rowIndex, formation);
    setTargetRowForFormation(null);
  };

  return (
    <div ref={topAnchorRef} className="space-y-4 sm:space-y-6 scroll-mt-24">
      <Tab5FloatingNavigator
        isOpen={isNavPanelOpen}
        activeTab={navPanelTab}
        onChangeTab={setNavPanelTab}
        onToggleOpen={toggleNavPanel}
        onClose={() => setNavPanelOpen(false)}
        week={week}
        grade={grade}
        lessonNum={lessonNum}
        lessonRows={lessonRows}
        isEditMode={effectiveEditMode}
        isGuest={isGuest}
        justSavedFeedback={justSavedFeedback}
        isAiGenerating={isAiGenerating}
        sgkPage={sgkInfo.page}
        versionsCount={versionsForCurrent.length}
        auditScore={auditReport.score}
        auditIs100Percent={auditReport.is100PercentCompliant}
        onToggleEditMode={handleToggleEditMode}
        onQuickSave={handleQuickSaveTab5}
        onSwitchToExport={onSwitchToExport}
        onAddRow={handleAddRow}
        onJumpToActivity={handleJumpToActivity}
        onJumpToTop={handleJumpToTop}
        onJumpToBottom={handleJumpToBottom}
        onAutoGenerateFromMaster={handleAutoGenerateFromMaster}
        onSplitAndBalanceRows={handleSplitAndBalanceRows}
        onAutoScanLibraryAndAttach={handleAutoScanLibraryAndAttach}
        onAiRefine={handleAiRefine}
        onAuditAndFixPedagogicalRules={handleAuditAndFixPedagogicalRules}
        onAutoNormalize100Percent={() => {
          if (isGuest && onRequireAuth) {
            onRequireAuth('Tự động chuẩn hóa khớp 100% SGK & PPCT');
            return;
          }
          const match = generateNextWeekPlan(
            grade,
            week,
            lessonNum,
            topic,
            auditReport.expectedTitle || title,
            currentMasterPlan,
            images
          );
          setTitle(auditReport.expectedTitle || title);
          setLessonRows(match.newRows);
          setLastAutoMatch(match);
          showToast('🛡️ ĐÃ TỰ ĐỘNG CHUẨN HÓA KHỚP 100% SGK VÀ PHÂN PHỐI CHƯƠNG TRÌNH!');
        }}
        onInsertOfficialIntegration={handleInsertOfficialIntegrationToLesson}
        onNavigateToScan={
          onNavigateToScan
            ? () => onNavigateToScan(grade as GradeLevel, sgkInfo.page)
            : undefined
        }
        onOpenSgvModal={() => setIsSgvModalOpen(true)}
        onOpenBindingManager={() => setIsBindingManagerOpen(true)}
        onOpenWeeklyLibrary={onOpenWeeklyLibrary}
        onOpenImport={onOpenImport}
        onSwitchToMasterTemplate={onSwitchToMasterTemplate}
        onSaveNewVersion={
          onSaveOfficialVersion
            ? () => {
                if (isGuest && onRequireAuth) {
                  onRequireAuth('Lưu phiên bản chính thức lên tài khoản');
                  return;
                }
                onSaveOfficialVersion(
                  currentPlanSnapshot,
                  undefined,
                  false,
                  {
                    ...currentPlanSnapshot,
                    rows: createBalancedGranularLessonRows(grade, title, images, undefined, undefined, week, lessonNum)
                  },
                  true
                );
              }
            : undefined
        }
        onOpenVersionModal={() => {
          if (isGuest && onRequireAuth) {
            onRequireAuth('Xem Lịch sử chỉnh sửa & Khôi phục phiên bản');
            return;
          }
          setIsVersionModalOpen(true);
        }}
      />

      {/* Compact Top Summary & Quick Tools Strip (Replaces Tall Button Walls) */}
      <div className="bg-white px-4 py-3 rounded-2xl border border-slate-200/90 shadow-2xs flex flex-wrap items-center justify-between gap-2.5">
        <div className="min-w-0 flex items-center gap-2.5 flex-wrap">
          <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4 text-amber-200" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-xs sm:text-sm font-extrabold text-slate-900">
                {isEn
                  ? `Lesson Planner · Week ${week} · Grade ${grade} · Period ${lessonNum}`
                  : `Sinh Giáo Án · Tuần ${week} · Khối ${grade} · Tiết ${lessonNum}`}
              </h2>
              <span
                className={`text-[11px] font-bold tabular-nums ${
                  auditReport.is100PercentCompliant ? 'text-emerald-700' : 'text-amber-700'
                }`}
              >
                {auditReport.is100PercentCompliant
                  ? bi('· ✓ 100% SGK', '· ✓ 100% Aligned')
                  : bi(`· Cần rà soát (${auditReport.score}%)`, `· Review (${auditReport.score}%)`)}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 truncate max-w-xl">
              {preferredVersion
                ? isEn
                  ? `Version #${preferredVersion.versionNumber} · Saved & synced to Preview/Export`
                  : `Phiên bản #${preferredVersion.versionNumber} · ${formatRelativeTimeVi(preferredVersion.updatedAt)}`
                : bi(
                    'Tự động lưu nháp & đồng bộ sang Tab 6',
                    'Auto-saves drafts & syncs directly to Tab 6 (Preview & Print)'
                  )}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 w-full sm:w-[300px] shrink-0">
          <button
            type="button"
            onClick={() => openFloatingMenuTab('tools')}
            className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer whitespace-nowrap"
          >
            <Wrench className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{bi('Công cụ Sinh GA', 'Planner Tools')}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsOverviewExpanded((v) => !v)}
            aria-expanded={isOverviewExpanded}
            className="w-full min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center justify-center gap-1 transition cursor-pointer whitespace-nowrap"
            title={bi(
              'Ẩn/Hiện chi tiết kiểm tra 5 tiêu chí SGK & Lịch sử phiên bản',
              'Show or hide curriculum compliance details and template shortcuts'
            )}
          >
            <span className="truncate">{isOverviewExpanded ? bi('Thu gọn', 'Hide') : bi('Chi tiết', 'Details')}</span>
            {isOverviewExpanded ? <ChevronUp className="w-3.5 h-3.5 shrink-0" /> : <ChevronDown className="w-3.5 h-3.5 shrink-0" />}
          </button>
        </div>
      </div>

      {isEn && (
        <div className="no-print rounded-xl bg-blue-50/70 border border-blue-200/80 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-700">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-extrabold text-blue-900">4-Phase PE Structure:</span>
            <span>I. Warm-up</span>
            <span className="text-slate-300">·</span>
            <span>II. Skill Exploration</span>
            <span className="text-slate-300">·</span>
            <span>III. Practice &amp; Active Games</span>
            <span className="text-slate-300">·</span>
            <span>IV. Cool-down &amp; Reflection</span>
          </div>
          <button
            type="button"
            onClick={onSwitchToExport}
            className="min-h-[36px] px-3 py-1.5 rounded-lg bg-white hover:bg-blue-100 text-blue-800 border border-blue-200 font-bold text-xs cursor-pointer whitespace-nowrap"
          >
            Open A4 Preview &amp; Export →
          </button>
        </div>
      )}

      {/* Collapsible Master Template Source Banner */}
      {isOverviewExpanded && (
      <div className="bg-gradient-to-r from-slate-900 via-blue-950 to-indigo-950 text-white p-4 sm:p-5 rounded-2xl shadow-sm space-y-3.5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="bg-emerald-500 text-white text-[11px] font-bold px-2.5 py-0.5 rounded-md flex items-center gap-1 shadow-2xs shrink-0">
              <ShieldCheck className="w-3.5 h-3.5" />
              {bi('Mẫu Mặc Định Đang Kích Hoạt', 'Standard PE Framework Active')}
            </span>
          </div>
          <h2 className="text-sm sm:text-base font-bold mt-1.5 text-white flex items-start sm:items-center gap-2 leading-snug">
            <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-amber-300 shrink-0 mt-0.5 sm:mt-0" />
            <span>{bi('Sinh Giáo Án Tuần Kế Tiếp', 'Generate Next Week PE Lesson Plan')}</span>
          </h2>
          <p className="text-blue-100 text-xs mt-1 max-w-3xl leading-relaxed">
            {bi(
              'Giữ nguyên 100% khung sườn quy chuẩn, mục tiêu năng lực số (3.1TC1a/1.1TC1a), ATGT, cấu trúc 4 cột và chữ ký BGH. Chỉ cập nhật tên bài và tự động điền ảnh động tác & sơ đồ đội hình.',
              'Preserves the complete 4-column lesson layout, learning objectives, safety notes, and approval block while automatically attaching movement visuals and tactical formation diagrams.'
            )}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {onOpenWeeklyLibrary && (
            <button
              type="button"
              onClick={onOpenWeeklyLibrary}
              className="w-full min-h-[40px] bg-white/15 hover:bg-white/25 text-white border border-white/20 px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer"
              title={bi(
                'Mở Thư viện Giáo án Tuần: xem các tuần đã tự động lưu, sửa lại hoặc tải trực tiếp',
                'Open Weekly Lesson Library to browse or reload saved weeks'
              )}
            >
              <FolderArchive className="w-4 h-4 text-sky-300 shrink-0" />
              <span className="truncate">{bi('Thư Viện Giáo Án Tuần', 'Weekly Library')}</span>
            </button>
          )}
          {onOpenImport && (
            <button
              type="button"
              onClick={onOpenImport}
              className="w-full min-h-[40px] bg-emerald-500 hover:bg-emerald-400 text-slate-950 px-3.5 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition shadow-xs cursor-pointer"
            >
              <Sparkles className="w-4 h-4 shrink-0" />
              <span className="truncate">{bi('Nạp & Phân Tích Mẫu Mới', 'Import Custom Template')}</span>
              {isGuest && <Lock className="w-3 h-3 shrink-0" />}
            </button>
          )}
          <button
            type="button"
            onClick={onSwitchToMasterTemplate}
            className="w-full min-h-[40px] bg-white/10 hover:bg-white/20 text-white border border-white/20 px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer"
          >
            <FileCheck className="w-4 h-4 text-emerald-300 shrink-0" />
            <span className="truncate">{bi('Sửa Trực Tiếp Giáo Án Mẫu', 'Edit Master Template')}</span>
            {isGuest && <Lock className="w-3 h-3 text-amber-300 shrink-0" />}
          </button>
        </div>
      </div>
      )}

      {/* Custom User Templates Quick Bar */}
      {userCustomTemplates.length > 0 && (
        <div className="bg-white rounded-2xl border border-indigo-200 px-4 py-3 flex flex-wrap items-center justify-between gap-2.5 shadow-2xs">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-bold text-indigo-900 flex items-center gap-1.5 shrink-0">
              <Sparkles className="w-4 h-4 text-indigo-600" />
              Mẫu giáo án mới từ người dùng:
            </span>
            {userCustomTemplates.map((tpl) => {
              const isAct = tpl.id === activeCustomTemplateId;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => {
                    if (isGuest && onRequireAuth) {
                      onRequireAuth('Sử dụng mẫu giáo án mới từ người dùng');
                      return;
                    }
                    onApplyCustomTemplate?.(tpl);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition flex items-center gap-1.5 ${
                    isAct
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-indigo-400 hover:bg-indigo-50'
                  }`}
                >
                  <span>{tpl.name}</span>
                  <span className={`text-[10px] px-1.5 py-0.2 rounded ${isAct ? 'bg-white/20 text-white' : 'bg-white text-slate-500 border border-slate-200'}`}>
                    K{tpl.grade}·T{tpl.week} ({tpl.rows.length} dòng)
                  </span>
                  {isGuest && <Lock className="w-3 h-3 text-amber-500" />}
                </button>
              );
            })}
          </div>
          {onOpenImport && (
            <button
              type="button"
              onClick={() => {
                if (isGuest && onRequireAuth) {
                  onRequireAuth('Nạp thêm mẫu giáo án mới');
                  return;
                }
                onOpenImport();
              }}
              className="text-xs font-semibold text-indigo-700 hover:text-indigo-900 underline shrink-0 inline-flex items-center gap-1"
            >
              {isGuest && <Lock className="w-3 h-3 text-amber-500" />}
              <span>+ Nạp mẫu khác</span>
            </button>
          )}
        </div>
      )}

      {/* Week & Lesson Setup Card */}
      <div className="bg-white p-3.5 sm:p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <h3 className="font-bold text-slate-800 text-xs uppercase tracking-wide flex items-center gap-2 min-w-0">
            <Calendar className="w-4 h-4 text-blue-600 shrink-0" />
            <span className="truncate tabular-nums">
              {singleGradeFocus
                ? `Khối ${grade} · Tuần ${week} · PPCT Tiết ${currentWeekPpct.periods[0]}–${currentWeekPpct.periods[1]}`
                : workScopeMode === 'batch'
                  ? `Tuần ${week} · PPCT Tiết ${currentWeekPpct.periods[0]}–${currentWeekPpct.periods[1]} · Đồng loạt ${formatBatchGradesShort(activeBatchGrades)}`
                  : `Thông Tin Tiết Dạy (Tuần ${week} · Khối ${grade} · Tiết PPCT ${lessonNum})`}
            </span>
          </h3>

          {/* 3 Equal-Height Aligned Controls (No bumpy edges) */}
          <div className="grid grid-cols-3 gap-1.5 w-full sm:w-[440px] shrink-0">
            <button
              type="button"
              onClick={() => setWorkScopeMode('batch')}
              className={`w-full min-h-[38px] px-2.5 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer flex items-center justify-center ${
                workScopeMode === 'batch'
                  ? 'bg-blue-600 text-white border-blue-600 shadow-2xs'
                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <span className="truncate">
                {singleGradeFocus ? `2 tiết Khối ${grade}` : `Đồng loạt (${activeBatchGrades.length}K)`}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setWorkScopeMode('single')}
              className={`w-full min-h-[38px] px-2.5 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer flex items-center justify-center ${
                workScopeMode === 'single'
                  ? 'bg-blue-600 text-white border-blue-600 shadow-2xs'
                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <span className="truncate">Bảng 4 cột (T.{lessonNum})</span>
            </button>

            <button
              type="button"
              onClick={() => setIsLessonMetaOpen((v) => !v)}
              className="w-full min-h-[38px] px-2.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-bold flex items-center justify-center gap-1 cursor-pointer transition"
            >
              <span className="truncate">{isLessonMetaOpen ? 'Thu gọn' : 'Mở rộng'}</span>
              {isLessonMetaOpen ? <ChevronUp className="w-3.5 h-3.5 shrink-0" /> : <ChevronDown className="w-3.5 h-3.5 shrink-0" />}
            </button>
          </div>
        </div>

        {isLessonMetaOpen && (
          <>

        {/* Inputs: Perfectly Level Row (items-end + uniform min-h labels + uniform h-[42px] fields) */}
        <div className={`grid grid-cols-1 ${singleGradeFocus ? 'sm:grid-cols-3' : 'sm:grid-cols-2 lg:grid-cols-4'} gap-3 items-end`}>
          {/* Tuần */}
          <div>
            <div className="min-h-[26px] flex items-center justify-between gap-1 mb-1">
              <label className="text-[11px] font-semibold text-slate-600 truncate">
                Tuần học (PPCT):
              </label>
            </div>
            <select
              value={week}
              onChange={(e) => {
                const nw = parseInt(e.target.value, 10);
                const nl = resolvePpctPeriodForWeek(safeGrade, nw, lessonNum);
                if (onChangeLessonContext) {
                  onChangeLessonContext(nw, safeGrade, nl);
                } else {
                  setWeek(nw);
                  setLessonNum(nl);
                }
              }}
              className="w-full h-[42px] bg-slate-50 border border-slate-300 rounded-xl px-3 text-xs font-bold text-slate-800 focus:border-blue-500 focus:outline-none tabular-nums"
            >
              {Array.from({ length: 35 }, (_, i) => i + 1).map((w) => (
                <option key={w} value={w}>
                  Tuần {w} (Tiết {(w - 1) * 2 + 1}–{(w - 1) * 2 + 2})
                </option>
              ))}
            </select>
          </div>

          {/* Khối lớp (Chỉ hiện khi đang ở chế độ Gộp nhiều khối — đã có thanh chọn Khối ở trên) */}
          {!singleGradeFocus && (
            <div>
              <div className="min-h-[26px] flex items-center justify-between gap-1 mb-1">
                <label className="text-[11px] font-semibold text-slate-600 truncate">
                  Khối đang mở bảng:
                </label>
              </div>
              <select
                value={grade}
                onChange={(e) => {
                  const ng = parseInt(e.target.value, 10) as GradeLevel;
                  const nl = resolvePpctPeriodForWeek(ng, week, lessonNum);
                  if (onChangeLessonContext) onChangeLessonContext(week, ng, nl);
                  else {
                    setGrade(ng);
                    setLessonNum(nl);
                  }
                }}
                className="w-full h-[42px] bg-slate-50 border border-slate-300 rounded-xl px-3 text-xs font-bold text-slate-800 focus:border-blue-500 focus:outline-none"
              >
                <option value={1}>Khối 1 (Tiết {currentWeekPpct.periods[0]}–{currentWeekPpct.periods[1]})</option>
                <option value={2}>Khối 2 (Tiết {currentWeekPpct.periods[0]}–{currentWeekPpct.periods[1]})</option>
                <option value={3}>Khối 3 (Tiết {currentWeekPpct.periods[0]}–{currentWeekPpct.periods[1]})</option>
                <option value={4}>Khối 4 (Tiết {currentWeekPpct.periods[0]}–{currentWeekPpct.periods[1]})</option>
                <option value={5}>Khối 5 (Tiết {currentWeekPpct.periods[0]}–{currentWeekPpct.periods[1]})</option>
              </select>
            </div>
          )}

          {/* Tiết PPCT with instant 2-period chips */}
          <div>
            <div className="min-h-[26px] flex items-center justify-between gap-1 mb-1">
              <label className="text-[11px] font-semibold text-slate-600 truncate">
                Tiết PPCT:
              </label>
              <div className="inline-flex items-center gap-1 shrink-0">
                {currentWeekPpct.periods.map((pVal, idx) => (
                  <button
                    key={pVal}
                    type="button"
                    onClick={() => {
                      if (onChangeLessonContext) onChangeLessonContext(week, safeGrade, pVal);
                      else setLessonNum(pVal);
                    }}
                    className={`px-2 py-0.5 rounded-md text-[10px] font-bold tabular-nums transition cursor-pointer ${
                      lessonNum === pVal
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-blue-50 hover:text-blue-700'
                    }`}
                    title={`Chuyển sang Tiết ${idx + 1} của Tuần ${week} (PPCT Tiết ${pVal})`}
                  >
                    T.{pVal}
                  </button>
                ))}
              </div>
            </div>
            <input
              type="number"
              min={1}
              max={70}
              value={lessonNum}
              onChange={(e) => {
                const raw = parseInt(e.target.value, 10);
                if (Number.isNaN(raw)) return;
                const nl = Math.min(70, Math.max(1, raw));
                const syncedWeek = resolveWeekForPpctPeriod(nl);
                if (onChangeLessonContext) onChangeLessonContext(syncedWeek, safeGrade, nl);
                else {
                  setWeek(syncedWeek);
                  setLessonNum(nl);
                }
              }}
              className="w-full h-[42px] bg-slate-50 border border-slate-300 rounded-xl px-3 text-xs font-bold text-slate-800 focus:border-blue-500 focus:outline-none tabular-nums"
            />
          </div>

          {/* Chủ đề */}
          <div data-case-field>
            <div className="min-h-[26px] flex items-center justify-between gap-2 mb-1">
              <label className="text-[11px] font-semibold text-slate-600 truncate">
                Chủ đề:
              </label>
              <TextCaseButtons />
            </div>
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="w-full h-[42px] bg-slate-50 border border-slate-300 rounded-xl px-3 text-xs font-semibold text-slate-800 focus:border-blue-500 focus:outline-none"
            />
          </div>
        </div>

        {/* Tên bài học */}
        <div data-case-field>
          <div className="min-h-[26px] flex items-center justify-between gap-2 mb-1">
            <label className="text-[11px] font-semibold text-slate-600 truncate">
              Tên Bài Dạy Mới (Chứa các động tác cần học):
            </label>
            <TextCaseButtons />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ví dụ: Bài 2: ĐỘNG TÁC CHÂN, ĐỘNG TÁC LƯỜN (BỤNG) (Tiết 1)"
              className="sm:col-span-7 w-full h-[42px] bg-slate-50 border border-slate-300 rounded-xl px-3 text-xs font-bold text-blue-900 focus:border-blue-500 focus:outline-none"
            />

            <div className="sm:col-span-5 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleAutoGenerateFromMaster}
                className="w-full h-[42px] bg-blue-600 hover:bg-blue-700 text-white px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm transition whitespace-nowrap cursor-pointer"
                title="Tự động bóc tách tên động tác, tìm ảnh SGK và sơ đồ đội hình"
              >
                <Wand2 className="w-4 h-4 text-amber-300 shrink-0" />
                <span className="truncate">Sinh Giáo Án Chuẩn</span>
              </button>

              <button
                type="button"
                onClick={() => openFloatingMenuTab('tools')}
                className="w-full h-[42px] bg-slate-100 hover:bg-blue-50 text-slate-800 hover:text-blue-800 border border-slate-300 px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition whitespace-nowrap cursor-pointer"
                title="Mở menu Công cụ SGK, SGV, Tách ô, Quét ảnh & Gemini AI"
              >
                <Wrench className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                <span className="truncate">Công cụ &amp; SGK</span>
              </button>
            </div>
          </div>

          <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setIsCurriculumExtraOpen((v) => !v)}
              className="text-[11px] font-bold text-blue-700 hover:text-blue-900 flex items-center gap-1 cursor-pointer"
            >
              <span>{isCurriculumExtraOpen ? 'Ẩn gợi ý SGK, Tích hợp & PPCT' : 'Xem gợi ý SGK, Tích hợp & PPCT 35 tuần'}</span>
              {isCurriculumExtraOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
            {sgkInfo.lesson && (
              <span className="text-[11px] text-slate-500 tabular-nums truncate">
                SGK Tr.{sgkInfo.page}–{sgkInfo.lesson.endPage}
              </span>
            )}
          </div>
        </div>

        {isCurriculumExtraOpen && (
          <>
          {/* Pedagogical Rule Guidance & Textbook Page Info */}
          <div className="flex items-center gap-2 mt-2 flex-wrap">
            {(() => {
              const movs = extractMovementNamesFromTitle(title);
              const isP2 =
                (title.toLowerCase().includes('tiết 2') ||
                  title.toLowerCase().includes('tiet 2') ||
                  title.toLowerCase().includes('(tiết 2)') ||
                  lessonNum % 2 === 0) &&
                !title.toLowerCase().includes('tiết 1') &&
                !title.toLowerCase().includes('tiết 21') &&
                !title.toLowerCase().includes('tiết 19') &&
                !title.toLowerCase().includes('tiết 17') &&
                !title.toLowerCase().includes('tiết 15');
              const part = partitionLessonMovements(movs, isP2);
              return (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-blue-50 border border-blue-200 text-blue-900 text-[11px] font-semibold">
                  <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                  🎯 <strong>Quy tắc sư phạm GDPT 2018 ({movs.length} động tác):</strong> {part.summaryExplanation} {part.reviewMovements.length > 0 ? `(Bao gồm phần ôn ${part.reviewMovements.join(' & ')} ở Tiết 1)` : ''}
                </span>
              );
            })()}
            {sgkInfo.lesson && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 text-[11px] font-medium">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                Trang SGK chuẩn: <strong>Trang {sgkInfo.page} - {sgkInfo.lesson.endPage}</strong> ({sgkInfo.movements.join(', ')})
              </span>
            )}
            {matchedSgvLesson ? (
              <button
                type="button"
                onClick={() => setIsSgvModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-teal-50 hover:bg-teal-100 border border-teal-300 text-teal-900 text-[11px] font-bold transition"
                title="Bấm để xem chi tiết hướng dẫn SGV & áp dụng nguyên văn kỹ thuật + trò chơi"
              >
                <BookOpen className="w-3.5 h-3.5 text-teal-600" />
                <span>
                  Bám chuẩn SGV Lớp {matchedSgvLesson.grade} ({matchedSgvLesson.sgvPages}): {matchedSgvLesson.practiceGame?.name ? `TC "${matchedSgvLesson.practiceGame.name}"` : matchedSgvLesson.title}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setIsSgvModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 text-[11px] font-semibold transition"
                title="Tải PDF Sách Giáo Viên Lớp này để hệ thống tự trích xuất nguyên văn"
              >
                <BookOpen className="w-3.5 h-3.5 text-amber-600" />
                <span>Chưa có SGV Lớp {grade} — Bấm để tải PDF SGV trích xuất</span>
              </button>
            )}
          </div>

          {/* Official Integration Address Auto-Matched Card (SGK Kết nối tri thức L1–L5) */}
          <div className="mt-3 p-3 rounded-xl bg-indigo-50/70 border border-indigo-200/90 space-y-2">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-indigo-900 uppercase tracking-tight">
                  <Compass className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                  Địa chỉ tích hợp tự động (Khối {grade} · Tuần {officialIntegration.weekStart}
                  {officialIntegration.weekEnd > officialIntegration.weekStart ? `–${officialIntegration.weekEnd}` : ''} · Tiết{' '}
                  {officialIntegration.periodStart}–{officialIntegration.periodEnd})
                </span>
                {officialIntegration.domains.map((dom) => {
                  const meta = INTEGRATION_DOMAIN_META[dom];
                  return (
                    <span
                      key={dom}
                      className={`inline-flex items-center px-1.5 py-0.5 rounded border text-[10px] font-bold ${meta.badgeClass}`}
                    >
                      {meta.shortLabel}
                    </span>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={handleInsertOfficialIntegrationToLesson}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold shadow-xs transition shrink-0"
                title="Tự động phân bổ và chèn nội dung tích hợp chuẩn + Mạch Kiến thức chung vào đúng vị trí các dòng & cột (Nội dung, GV, HS) trong bảng hoạt động dạy học"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>Tự động chèn đúng vị trí vào bảng (III)</span>
              </button>
            </div>
            <p className="text-xs text-slate-800 leading-relaxed">
              <strong className="text-indigo-950">{officialIntegration.headerLabel}:</strong>{' '}
              {officialIntegration.content}
            </p>
            <div className="bg-white/80 rounded-lg border border-indigo-100 p-2 space-y-1">
              <p className="text-[10.5px] font-bold text-indigo-900 uppercase tracking-wide">
                Vị trí tự động chèn vào bảng Hoạt động dạy học (theo hướng dẫn Phụ lục 1):
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5">
                {officialActivityPlacements.map((pl) => (
                  <div
                    key={pl.id}
                    className={`flex items-start gap-1.5 text-[11px] rounded-md px-2 py-1 border ${
                      pl.isGeneralKnowledgeThread
                        ? 'bg-slate-50/90 border-slate-200 text-slate-700'
                        : 'bg-indigo-50/70 border-indigo-200/80 text-slate-800'
                    }`}
                  >
                    <span
                      className={`shrink-0 font-bold px-1.5 py-0.5 rounded text-[10px] ${
                        pl.isGeneralKnowledgeThread
                          ? 'bg-slate-200 text-slate-700'
                          : 'bg-indigo-600 text-white'
                      }`}
                    >
                      {pl.slotShortLabel}
                    </span>
                    <span className="leading-snug">
                      <strong className="text-slate-900">{pl.domainLabel}:</strong> {pl.rawText}
                    </span>
                  </div>
                ))}
              </div>
            </div>
            <p className="text-[11px] text-slate-500 leading-snug">
              <span className="font-semibold text-slate-600">Đối chiếu chương trình:</span> {officialIntegration.lessonRef} (tối đa 2 nội dung tích hợp chính; vệ sinh &amp; an toàn sân tập tích hợp gọn trong Mở đầu &amp; cuối Vận dụng).
            </p>
          </div>

        {/* Quick Syllabus Presets for current grade & week from official 35-week PPCT */}
        {relevantPresets.length > 0 && (
          <div className="pt-2 border-t border-slate-100">
            <p className="text-[11px] text-slate-500 font-medium mb-2">
              💡 Chọn nhanh bài học theo Kế hoạch dạy học tích hợp 35 tuần (Khối {grade} · quanh Tuần {week}):
            </p>
            <div className="flex flex-wrap gap-2">
              {relevantPresets.map((preset, idx) => (
                <button
                  key={`${preset.week}_${preset.lessonNum}_${idx}`}
                  onClick={() => handleSelectPresetLesson(preset)}
                  className={`border text-[11px] font-semibold px-3 py-1.5 rounded-lg transition text-left flex items-center gap-1.5 ${
                    preset.week === week && preset.lessonNum === lessonNum
                      ? 'bg-blue-50 border-blue-400 text-blue-800 shadow-2xs'
                      : 'bg-slate-100 hover:bg-blue-50 hover:text-blue-700 hover:border-blue-300 border-slate-200 text-slate-700'
                  }`}
                >
                  <span className="bg-white text-slate-800 font-bold px-1.5 py-0.5 rounded text-[10px] border border-slate-200">
                    T{preset.week} · Tiết {preset.lessonNum}
                  </span>
                  <span>{preset.title}</span>
                  <ChevronRight className="w-3 h-3 text-slate-400 shrink-0" />
                </button>
              ))}
            </div>
          </div>
        )}
          </>
        )}
        </>
        )}
      </div>

      {/* Batch 3-Grade / 5-Grade Multi-Grade Selector & Batch Editor Panel */}
      {workScopeMode === 'batch' && resolveWeekPlansForBatch && (
        <BatchMultiGradeEditorPanel
          week={week}
          selectedGrades={activeBatchGrades}
          onChangeSelectedGrades={handleUpdateBatchGrades}
          weekPlans={batchWeekPlans}
          onUpdateSinglePlanTitleTopic={handleBatchUpdateSingleTitleTopic}
          onApplyBatchSectionEdit={handleBatchApplySectionEdit}
          onApplyBatchMetaEdit={handleBatchApplyMetaEdit}
          onApplyBatchFindReplace={handleBatchApplyFindReplace}
          onBatchGenerateSelectedGrades={handleBatchGenerateSelectedGrades}
          onBatchSyncPpctSelectedGrades={handleBatchSyncPpctSelectedGrades}
          onSaveBatchAndOpenExport={onSwitchToExport}
          onInspectSinglePlan={(targetG, targetP) => {
            if (onChangeLessonContext) {
              onChangeLessonContext(week, targetG, targetP);
            } else {
              setGrade(targetG);
              setLessonNum(targetP);
            }
            setWorkScopeMode('single');
          }}
          isGuest={isGuest}
          onRequireAuth={onRequireAuth}
          singleGradeFocus={singleGradeFocus}
          onEnableMultiGradeMode={onEnableMultiGradeMode}
        />
      )}

      {/* Collapsible 100% SGK & PPCT Compliance Audit Bar + Version History */}
      {isOverviewExpanded && (
      <>
      <div className={`p-4 rounded-2xl border-2 transition-all shadow-xs ${
        auditReport.is100PercentCompliant
          ? 'bg-emerald-50/90 border-emerald-400 text-emerald-950'
          : 'bg-amber-50/90 border-amber-300 text-amber-950'
      }`}>
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
          <div className="flex items-start md:items-center gap-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-sm ${
              auditReport.is100PercentCompliant ? 'bg-emerald-600 text-white' : 'bg-amber-600 text-white'
            }`}>
              {auditReport.is100PercentCompliant ? (
                <CheckCircle2 className="w-6 h-6" />
              ) : (
                <ShieldCheck className="w-6 h-6" />
              )}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-extrabold text-sm tracking-tight">
                  {auditReport.is100PercentCompliant
                    ? 'ĐÃ KHỚP 100% VỚI SGK VÀ PHÂN PHỐI CHƯƠNG TRÌNH (BỘ GD&ĐT)'
                    : `CẦN RÀ SOÁT ĐỂ KHỚP 100% VỚI SGK & PPCT (${auditReport.score}%)`}
                </span>
                <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                  auditReport.is100PercentCompliant
                    ? 'bg-emerald-600 text-white'
                    : 'bg-amber-600 text-white animate-pulse'
                }`}>
                  {auditReport.is100PercentCompliant ? '✓ 100% CHUẨN ĐỒNG BỘ' : '⚠️ CẦN CHUẨN HÓA'}
                </span>
              </div>
              <p className="text-[11.5px] mt-0.5 font-medium opacity-90">
                Tuần {week} • Tiết {lessonNum} • Khối {grade}: {auditReport.is100PercentCompliant
                  ? `Động tác "${auditReport.expectedMovement}" khớp 100% từ tên bài học, tranh kỹ thuật SGK, 4 bước luyện tập đến bài tập vận dụng thực tế.`
                  : `Phát hiện nội dung hoặc tranh ảnh chưa đồng bộ với phân phối chương trình của Tuần ${week} (Yêu cầu: "${auditReport.expectedMovement}").`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end md:self-auto shrink-0">
            {!auditReport.is100PercentCompliant && (
              <button
                type="button"
                onClick={() => {
                  if (isGuest && onRequireAuth) {
                    onRequireAuth('Tự động chuẩn hóa khớp 100% SGK & PPCT');
                    return;
                  }
                  const match = generateNextWeekPlan(
                    grade,
                    week,
                    lessonNum,
                    topic,
                    auditReport.expectedTitle || title,
                    currentMasterPlan,
                    images
                  );
                  setTitle(auditReport.expectedTitle || title);
                  setLessonRows(match.newRows);
                  setLastAutoMatch(match);
                  showToast('🛡️ ĐÃ TỰ ĐỘNG CHUẨN HÓA KHỚP 100% SGK VÀ PHÂN PHỐI CHƯƠNG TRÌNH!');
                }}
                className="px-3.5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition shadow-sm animate-pulse"
              >
                <Sparkles className="w-4 h-4 text-amber-200" />
                <span>🛡️ Tự động Chuẩn hóa Khớp 100% Ngay</span>
                {isGuest && <Lock className="w-3 h-3 text-amber-200" />}
              </button>
            )}

            <button
              type="button"
              onClick={handleSplitAndBalanceRows}
              className="px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 rounded-xl text-xs font-bold flex items-center gap-1.5 transition shadow-2xs"
              title="Đồng bộ lại cấu trúc 11 hoạt động tương xứng 1:1 theo chiều ngang"
            >
              <RefreshCw className="w-3.5 h-3.5 text-blue-600" />
              <span>Đồng bộ 1:1</span>
              {isGuest && <Lock className="w-3 h-3 text-amber-500" />}
            </button>
          </div>
        </div>

        {/* 5-Dimension Checkmark Badges */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-2 mt-3 pt-3 border-t border-slate-200/60">
          {auditReport.checks.map((c) => (
            <div
              key={c.id}
              className={`p-2 rounded-xl border text-xs transition ${
                c.passed
                  ? 'bg-white/85 border-emerald-300 text-emerald-900'
                  : 'bg-white/90 border-red-300 text-red-900 shadow-2xs'
              }`}
            >
              <div className="flex items-center gap-1.5 font-bold text-[11px]">
                {c.passed ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                ) : (
                  <span className="w-3.5 h-3.5 rounded-full bg-red-600 text-white text-[9px] flex items-center justify-center font-bold shrink-0">✕</span>
                )}
                <span className="truncate">{c.title}</span>
              </div>
              <div className="text-[10px] mt-1 font-semibold truncate" title={c.currentValue}>
                {c.passed ? `✓ ${c.currentValue}` : `Cần: ${c.expectedValue}`}
              </div>
              <p className="text-[9.5px] text-slate-500 mt-0.5 leading-tight truncate" title={c.description}>
                {c.description}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Version History & Auto-Draft Status Strip */}
      <div className="bg-white rounded-xl border border-slate-200 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-xs font-bold text-slate-900 flex items-center gap-2 flex-wrap tabular-nums">
            <History className="w-4 h-4 text-blue-600 shrink-0" />
            {preferredVersion ? (
              <span>
                Đang hiển thị: Phiên bản #{preferredVersion.versionNumber}
                {preferredVersion.isStarredBest || preferredVersion.status === 'best'
                  ? ' · Hoàn hảo nhất'
                  : preferredVersion.status === 'draft'
                  ? ' · Bản nháp đang sửa dở'
                  : ' · Đã lưu chính thức'}
              </span>
            ) : (
              <span>Chưa có lịch sử chỉnh sửa · Tự động lưu bản nháp khi Thầy/Cô gõ sửa</span>
            )}
            {preferredVersion && (
              <span className="text-slate-500 font-normal">
                · Cập nhật {formatRelativeTimeVi(preferredVersion.updatedAt)}
              </span>
            )}
          </div>
          {preferredVersion?.changeSummary && preferredVersion.changeSummary.length > 0 && (
            <p className="text-[11px] text-slate-600 mt-0.5 truncate max-w-2xl">
              Thay đổi gần nhất: {preferredVersion.changeSummary.slice(0, 3).join(' · ')}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2 flex-wrap shrink-0">
          {unfinishedDraft && preferredVersion?.versionId !== unfinishedDraft.versionId && onLoadPlanVersion && (
            <button
              type="button"
              onClick={() => {
                if (isGuest && onRequireAuth) {
                  onRequireAuth('Khôi phục bản nháp & quản lý phiên bản');
                  return;
                }
                onLoadPlanVersion(activePlanKey, unfinishedDraft.versionId);
              }}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-50 text-blue-800 border border-blue-300 hover:bg-blue-100 whitespace-nowrap shrink-0 transition"
            >
              Tiếp tục bản nháp dở (v{unfinishedDraft.versionNumber})
            </button>
          )}

          {bestVersion && preferredVersion?.versionId !== bestVersion.versionId && onLoadPlanVersion && (
            <button
              type="button"
              onClick={() => {
                if (isGuest && onRequireAuth) {
                  onRequireAuth('Tải phiên bản hoàn hảo nhất');
                  return;
                }
                onLoadPlanVersion(activePlanKey, bestVersion.versionId);
              }}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-300 hover:bg-amber-100 flex items-center gap-1 whitespace-nowrap shrink-0 transition"
            >
              <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
              <span>Tải bản hoàn hảo nhất</span>
            </button>
          )}

          {onSaveOfficialVersion && (
            <button
              type="button"
              onClick={() => {
                if (isGuest && onRequireAuth) {
                  onRequireAuth('Lưu phiên bản chính thức lên tài khoản');
                  return;
                }
                onSaveOfficialVersion(
                  currentPlanSnapshot,
                  undefined,
                  false,
                  {
                    ...currentPlanSnapshot,
                    rows: createBalancedGranularLessonRows(grade, title, images, undefined, undefined, week, lessonNum)
                  },
                  true
                );
              }}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white flex items-center gap-1.5 whitespace-nowrap shrink-0 transition"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Lưu phiên bản mới</span>
              {isGuest && <Lock className="w-3 h-3 text-amber-200" />}
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              if (isGuest && onRequireAuth) {
                onRequireAuth('Xem Lịch sử chỉnh sửa & Khôi phục phiên bản');
                return;
              }
              setIsVersionModalOpen(true);
            }}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white flex items-center gap-1.5 whitespace-nowrap shrink-0 transition tabular-nums"
          >
            <History className="w-3.5 h-3.5" />
            <span>Lịch sử sửa &amp; Phiên bản ({versionsForCurrent.length})</span>
            {isGuest && <Lock className="w-3 h-3 text-amber-300" />}
          </button>
        </div>
      </div>
      </>
      )}

      {/* 4-Column Table Direct Editor */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-wrap justify-between items-center gap-3">
          <div>
            <h3 className="font-bold text-slate-900 text-xs flex items-center gap-2">
              {effectiveEditMode
                ? 'Bảng Tiến Trình Giảng Dạy Đã Sinh (Chỉnh Sửa Trực Tiếp Toàn Diện)'
                : 'Bảng Tiến Trình Giảng Dạy Đã Sinh (Chế Độ Xem Trước)'}
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {isGuest
                ? 'Đang ở Chế độ Khách (Xem trước). Đăng nhập để bật Chế độ sửa, chèn ảnh/sơ đồ và lưu phiên bản chính thức.'
                : 'Hỗ trợ gõ sửa trực tiếp, chèn ảnh SGK và sơ đồ đội hình vào bất kỳ vị trí nào trong các cột và từng dòng văn bản'}
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={handleToggleEditMode}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition whitespace-nowrap cursor-pointer ${
                effectiveEditMode
                  ? 'bg-blue-600 text-white shadow-2xs'
                  : 'bg-slate-200 hover:bg-slate-300 text-slate-800'
              }`}
            >
              <Edit3 className="w-3.5 h-3.5 shrink-0" />
              <span>{effectiveEditMode ? 'Đang Bật Sửa' : 'Bật Sửa'}</span>
              {isGuest && <Lock className="w-3 h-3 text-amber-600 shrink-0" />}
            </button>

            <button
              type="button"
              onClick={onSwitchToExport}
              className="bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-1.5 rounded-xl text-xs font-bold shadow-2xs transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5 shrink-0" />
              <span>Xem &amp; In</span>
            </button>

            <button
              type="button"
              onClick={toggleNavPanel}
              aria-expanded={isNavPanelOpen}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap ${
                isNavPanelOpen
                  ? 'bg-indigo-600 text-white border-indigo-700 shadow-2xs'
                  : 'bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border-indigo-300'
              }`}
              title={
                isNavPanelOpen
                  ? 'Ẩn menu Truy cập nhanh & Công cụ bên phải'
                  : 'Hiện menu Truy cập nhanh Hoạt động & Công cụ (không cần cuộn)'
              }
            >
              <ListOrdered className="w-3.5 h-3.5 shrink-0" />
              <span>{isNavPanelOpen ? 'Ẩn Menu' : 'Mục lục & Công cụ'}</span>
            </button>
          </div>
        </div>

        {/* Mobile Stacked Activity Cards (< md) — Full-width & Easy to Read/Edit */}
        <div className="md:hidden divide-y divide-slate-200 bg-slate-50/40">
          {lessonRows.map((row, idx) => {
            const contentImgs: DiagramAttachment[] = (
              row.contentImages && row.contentImages.length > 0
                ? row.contentImages
                : row.contentImgUrl
                ? [{ id: `mc_init_${idx}`, url: row.contentImgUrl, title: row.contentImgTitle || 'Ảnh động tác' }]
                : []
            ).filter((im) => Boolean(im?.url && im.url.trim()));

            const gvImgs: DiagramAttachment[] = (
              row.gvImages && row.gvImages.length > 0
                ? row.gvImages
                : row.gvImgUrl
                ? [{ id: `mgv_init_${idx}`, url: row.gvImgUrl, title: row.gvImgTitle || 'Ảnh GV' }]
                : []
            ).filter((im) => Boolean(im?.url && im.url.trim()));

            const hsImgs: DiagramAttachment[] = (
              row.hsImages && row.hsImages.length > 0
                ? row.hsImages
                : row.hsImgUrl
                ? [{ id: `mhs_init_${idx}`, url: row.hsImgUrl, title: row.hsImgTitle || 'Sơ đồ đội hình' }]
                : []
            ).filter((im) => Boolean(im?.url && im.url.trim()));

            return (
              <article
                key={`m_row_${idx}`}
                data-tab5-activity-idx={idx}
                className={`p-3.5 bg-white space-y-3 scroll-mt-[76px] transition-all duration-300 ${
                  highlightedRowIdx === idx ? 'ring-2 ring-indigo-500 ring-inset bg-indigo-50/40' : ''
                }`}
              >
                {/* Card Header: STT + LVĐ + Mobile Row Actions */}
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-blue-600 text-white text-xs font-bold shrink-0 tabular-nums">
                      {idx + 1}
                    </span>
                    <span className="text-xs font-bold text-slate-900 truncate">
                      Hoạt động {idx + 1}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {!effectiveEditMode && row.lvd && (
                      <span className="text-[11px] font-bold text-blue-800 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-md whitespace-nowrap tabular-nums">
                        LVĐ: {row.lvd.replace(/\n/g, ' · ')}
                      </span>
                    )}
                    {effectiveEditMode && (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleAddRowBelow(idx)}
                          className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200"
                          title="Thêm dòng bên dưới"
                        >
                          <PlusCircle className="w-4 h-4" />
                        </button>
                        {idx > 0 && (
                          <button
                            type="button"
                            onClick={() => handleMoveRow(idx, 'up')}
                            className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg bg-slate-100 text-slate-600"
                            title="Chuyển lên"
                          >
                            <MoveUp className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {idx < lessonRows.length - 1 && (
                          <button
                            type="button"
                            onClick={() => handleMoveRow(idx, 'down')}
                            className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg bg-slate-100 text-slate-600"
                            title="Chuyển xuống"
                          >
                            <MoveDown className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDeleteRow(idx)}
                          className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg bg-red-50 text-red-600 border border-red-200"
                          title="Xóa dòng"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Cột 1: Nội dung / Kỹ thuật / Ảnh */}
                <div className="space-y-2" data-case-field>
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-[11px] font-bold text-blue-700">
                      1. Nội dung / Kỹ thuật &amp; Ảnh minh họa
                    </span>
                    {effectiveEditMode && (
                      <div className="flex items-center gap-1 flex-wrap">
                        <TextCaseButtons />
                        <button
                          type="button"
                          onClick={() =>
                            setTargetColAttachment({ rowIndex: idx, col: 'content', type: 'image' })
                          }
                          className="px-2 py-1 rounded-lg bg-blue-600 text-white text-[11px] font-semibold flex items-center gap-1"
                        >
                          <ImageIcon className="w-3 h-3" /> Ảnh
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setTargetColAttachment({ rowIndex: idx, col: 'content', type: 'formation' })
                          }
                          className="px-2 py-1 rounded-lg bg-indigo-600 text-white text-[11px] font-semibold flex items-center gap-1"
                        >
                          <Compass className="w-3 h-3" /> Sơ đồ
                        </button>
                      </div>
                    )}
                  </div>

                  {effectiveEditMode ? (
                    <div className="space-y-2">
                      <textarea
                        rows={4}
                        value={sanitizeInlineImageTagsInText(row.content)}
                        onChange={(e) => handleUpdateRow(idx, 'content', e.target.value)}
                        className="w-full p-2.5 text-[13px] leading-relaxed rounded-xl border border-slate-300 font-semibold text-slate-900 focus:border-blue-500 focus:outline-none"
                        placeholder="Nhập nội dung hoạt động..."
                      />
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">
                          Lượng vận động (LVĐ):
                        </label>
                        <LvdDualInput
                          value={row.lvd}
                          onChange={(nextVal) => handleUpdateRow(idx, 'lvd', nextVal)}
                          layout="row"
                          variant="slate"
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-1.5 text-[13px] font-semibold text-slate-900 leading-relaxed">
                      {splitColumn1ContentForMedia(row.content, contentImgs).map((seg, sIdx) =>
                        seg.type === 'text' ? (
                          <RichTextWithImages
                            key={`gm_txt_${sIdx}`}
                            text={seg.text}
                            imageHeight={120}
                            showCaptions={true}
                            isEditMode={false}
                          />
                        ) : (
                          <div
                            key={`gm_img_${sIdx}`}
                            className={`grid ${seg.images.length > 1 ? 'grid-cols-2' : 'grid-cols-1'} gap-2 py-1`}
                          >
                            {seg.images.map((cImg, cIdx) => (
                              <div key={cImg.id || cIdx} className="p-2 bg-slate-50 rounded-xl border border-slate-200 relative text-center">
                                <img
                                  src={cImg.url}
                                  alt={cImg.title}
                                  className="max-h-44 w-auto mx-auto object-contain rounded bg-white"
                                />
                                <p className="text-[11px] text-slate-600 font-medium mt-1.5 leading-snug">
                                  {cImg.title}
                                </p>
                              </div>
                            ))}
                          </div>
                        )
                      )}
                    </div>
                  )}

                  {effectiveEditMode && contentImgs.length > 0 ? (
                    <div className={`grid ${contentImgs.length > 1 ? 'grid-cols-2' : 'grid-cols-1'} gap-2`}>
                      {contentImgs.map((cImg, cIdx) => (
                        <div key={cImg.id || cIdx} className="p-2 bg-slate-50 rounded-xl border border-slate-200 relative text-center">
                          <img
                            src={cImg.url}
                            alt={cImg.title}
                            className="max-h-44 w-auto mx-auto object-contain rounded bg-white"
                          />
                          <p className="text-[11px] text-slate-600 font-medium mt-1.5 leading-snug">
                            {cImg.title}
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              setLessonRows((prev) => {
                                const updated = [...prev];
                                const curRow = updated[idx];
                                if (!curRow) return prev;
                                const cur: DiagramAttachment[] =
                                  curRow.contentImages && curRow.contentImages.length > 0
                                    ? curRow.contentImages
                                    : curRow.contentImgUrl
                                    ? [{ id: 'init', url: curRow.contentImgUrl, title: curRow.contentImgTitle || 'Ảnh' }]
                                    : [];
                                const next = cur.filter((_, i) => i !== cIdx);
                                updated[idx] = {
                                  ...curRow,
                                  contentImages: next,
                                  contentImgUrl: next[0]?.url || undefined,
                                  contentImgTitle: next[0]?.title || undefined,
                                  userEditedMedia: true,
                                  userClearedContentImages: next.length === 0
                                };
                                return updated;
                              });
                            }}
                            className="absolute top-1.5 right-1.5 bg-red-600 text-white p-1.5 rounded-lg shadow"
                            title="Xóa ảnh"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : contentImgs.length === 0 && !hasInlineMedia(row.content) && (() => {
                    const mMissing = resolveSlotMissingImageNotice(grade, row.content, title, topic);
                    if (!mMissing) return null;
                    const pickerCat = mapSubFolderToPickerCategory(mMissing.subFolder);
                    const extractedGame =
                      mMissing.subFolder === 'troChoiKhoiDong' || mMissing.subFolder === 'troChoi'
                        ? extractGameNameFromRowText(row.content)
                        : '';
                    return (
                      <div className="p-2.5 bg-amber-50 border border-dashed border-amber-300 rounded-xl text-[11px] leading-snug text-amber-950 flex items-start gap-2">
                        <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                        <div className="flex-1 space-y-1.5">
                          <div>
                            <p className="font-bold text-amber-900">Chưa xác định được ảnh phù hợp — Cần tìm trong Thư viện</p>
                            <p className="text-amber-800 mt-0.5">{mMissing.message}</p>
                          </div>
                          {mMissing.suggestedKeywords && mMissing.suggestedKeywords.length > 0 && (
                            <div className="flex flex-wrap gap-1">
                              {mMissing.suggestedKeywords.slice(0, 3).map((kw) => (
                                <button
                                  key={kw}
                                  type="button"
                                  onClick={() => {
                                    if (isGuest && onRequireAuth) {
                                      onRequireAuth('Tìm & chọn ảnh trong Thư viện');
                                      return;
                                    }
                                    setTargetColAttachment({
                                      rowIndex: idx,
                                      col: 'content',
                                      type: 'image',
                                      initialCategory: pickerCat,
                                      initialSearchQuery: kw,
                                      suggestedKeywords: mMissing.suggestedKeywords,
                                      gameName: extractedGame || undefined
                                    });
                                  }}
                                  className="px-2 py-0.5 bg-white border border-amber-300 hover:bg-amber-100 text-amber-900 rounded-md font-semibold text-[10.5px] transition"
                                >
                                  Tìm: {kw}
                                </button>
                              ))}
                            </div>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              if (isGuest && onRequireAuth) {
                                onRequireAuth('Tìm & chọn ảnh trong Thư viện');
                                return;
                              }
                              setTargetColAttachment({
                                rowIndex: idx,
                                col: 'content',
                                type: 'image',
                                initialCategory: pickerCat,
                                initialSearchQuery: mMissing.suggestedKeywords?.[0] || '',
                                suggestedKeywords: mMissing.suggestedKeywords,
                                gameName: extractedGame || undefined
                              });
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 bg-white border border-amber-300 hover:bg-amber-100 text-amber-900 rounded-lg font-bold text-[11px] transition"
                          >
                            <ImageIcon className="w-3.5 h-3.5" />
                            <span>Tìm &amp; gán ảnh theo từ khóa</span>
                            {isGuest && <Lock className="w-3 h-3 text-amber-600" />}
                          </button>
                        </div>
                      </div>
                    );
                  })()}
                </div>

                {/* Cột 3: Hoạt động Giáo viên */}
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2" data-case-field>
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-[11px] font-bold text-emerald-800">
                      2. Hoạt động của Giáo viên
                    </span>
                    {effectiveEditMode && (
                      <div className="flex items-center gap-1 flex-wrap">
                        <TextCaseButtons />
                        <button
                          type="button"
                          onClick={() =>
                            setTargetColAttachment({ rowIndex: idx, col: 'gv', type: 'image' })
                          }
                          className="px-2 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-semibold flex items-center gap-1"
                        >
                          <ImageIcon className="w-3 h-3" /> Chèn ảnh
                        </button>
                      </div>
                    )}
                  </div>
                  {effectiveEditMode ? (
                    <textarea
                      rows={5}
                      value={sanitizeInlineImageTagsInText(row.gv)}
                      onChange={(e) => handleUpdateRow(idx, 'gv', e.target.value)}
                      className="w-full p-2.5 text-[13px] leading-relaxed rounded-xl border border-slate-300 bg-white text-slate-800 focus:border-blue-500 focus:outline-none"
                      placeholder="Nhập hoạt động của giáo viên..."
                    />
                  ) : (
                    <div className="text-[13px] leading-relaxed text-slate-800">
                      <RichTextWithImages
                        text={row.gv}
                        imageHeight={100}
                        showCaptions={true}
                        isEditMode={false}
                      />
                    </div>
                  )}
                  {gvImgs.length > 0 && (
                    <div className="grid grid-cols-1 gap-2">
                      {gvImgs.map((gImg, gIdx) => (
                        <div key={gImg.id || gIdx} className="p-2 bg-white rounded-xl border border-slate-200 relative text-center">
                          <img src={gImg.url} alt={gImg.title} className="max-h-36 w-auto mx-auto object-contain rounded" />
                          <p className="text-[11px] text-slate-600 mt-1">{gImg.title}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Cột 4: Hoạt động Học sinh & Sơ đồ */}
                <div className="p-3 rounded-xl bg-blue-50/40 border border-blue-200/70 space-y-2" data-case-field>
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-[11px] font-bold text-indigo-800">
                      3. Hoạt động của Học sinh &amp; Sơ đồ đội hình
                    </span>
                    {effectiveEditMode && (
                      <div className="flex items-center gap-1 flex-wrap">
                        <TextCaseButtons />
                        <button
                          type="button"
                          onClick={() =>
                            setTargetColAttachment({ rowIndex: idx, col: 'hs', type: 'formation' })
                          }
                          className="px-2 py-1 rounded-lg bg-blue-600 text-white text-[11px] font-semibold flex items-center gap-1"
                        >
                          <Users className="w-3 h-3" /> Kho sơ đồ
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setStudioInitialDiagram(
                              hsImgs[0]
                                ? {
                                    id: `dh_row_${idx}`,
                                    name: hsImgs[0].title || `Sơ đồ dòng ${idx + 1}`,
                                    code: 'DH_CUSTOM',
                                    phase: 'dong_loat',
                                    description: row.hs,
                                    svgDataUrl: hsImgs[0].url
                                  }
                                : null
                            );
                            setTargetRowForStudio(idx);
                          }}
                          className="px-2 py-1 rounded-lg bg-purple-600 text-white text-[11px] font-semibold flex items-center gap-1"
                        >
                          <Palette className="w-3 h-3" /> Studio
                        </button>
                      </div>
                    )}
                  </div>

                  {effectiveEditMode ? (
                    <textarea
                      rows={4}
                      value={sanitizeInlineImageTagsInText(row.hs)}
                      onChange={(e) => handleUpdateRow(idx, 'hs', e.target.value)}
                      className="w-full p-2.5 text-[13px] leading-relaxed rounded-xl border border-slate-300 bg-white text-slate-800 focus:border-blue-500 focus:outline-none"
                      placeholder="Nhập hoạt động của học sinh..."
                    />
                  ) : (
                    <div className="text-[13px] leading-relaxed text-slate-800">
                      <RichTextWithImages
                        text={row.hs}
                        imageHeight={110}
                        showCaptions={true}
                        isEditMode={false}
                      />
                    </div>
                  )}

                  {hsImgs.length > 0 && (
                    <div className="grid grid-cols-1 gap-2">
                      {hsImgs.map((diag, diagIdx) => (
                        <div key={diag.id || diagIdx} className="p-2 bg-white rounded-xl border border-slate-200 relative text-center">
                          <img
                            src={diag.url}
                            alt={diag.title || 'Sơ đồ đội hình'}
                            className="max-h-44 w-auto mx-auto object-contain rounded"
                          />
                          {diag.title && (
                            <p className="text-[11px] text-slate-700 font-medium mt-1.5 leading-snug">
                              {diag.title}
                            </p>
                          )}
                          {effectiveEditMode && (
                            <button
                              type="button"
                              onClick={() => handleRemoveFormationDiagram(idx, diagIdx)}
                              className="absolute top-1.5 right-1.5 bg-red-600 text-white p-1.5 rounded-lg shadow"
                              title="Xóa sơ đồ"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>

        {/* Desktop & Tablet 4-Column Table (>= md) */}
        <div className="hidden md:block overflow-x-auto">
          <ColumnWidthToolbar
            tableKey="lessonPlan"
            widths={lessonCols.widths}
            isCustomized={lessonCols.isCustomized}
            onReset={lessonCols.resetWidths}
            className="mx-3 mt-2 mb-1.5"
          />
          <table className="w-full table-fixed min-w-[820px] text-left text-xs border-collapse">
            <colgroup>
              <col style={{ width: '44px' }} />
              {lessonCols.widths.map((w, idx) => (
                <col key={idx} style={{ width: `calc((100% - 44px) * ${w / 100})` }} />
              ))}
            </colgroup>
            <thead className="bg-slate-100 text-slate-700 uppercase font-bold border-b border-slate-200">
              <tr>
                <th className="p-3 text-center text-slate-400 select-none">STT</th>
                <th className="relative p-3 select-none">
                  Cột 1: Nội Dung / Kỹ Thuật / Ảnh
                  <ColumnResizeHandle
                    colIndex={0}
                    widths={lessonCols.widths}
                    activeDividerIndex={lessonCols.activeDividerIndex}
                    onStartResize={lessonCols.startResize}
                    onReset={lessonCols.resetWidths}
                    variant="header"
                    fixedOffsetPx={44}
                  />
                </th>
                <th className="relative p-3 text-center select-none">
                  Cột 2: LVĐ
                  <ColumnResizeHandle
                    colIndex={1}
                    widths={lessonCols.widths}
                    activeDividerIndex={lessonCols.activeDividerIndex}
                    onStartResize={lessonCols.startResize}
                    onReset={lessonCols.resetWidths}
                    variant="header"
                    fixedOffsetPx={44}
                  />
                </th>
                <th className="relative p-3 select-none">
                  Cột 3: Hoạt Động Giáo Viên
                  <ColumnResizeHandle
                    colIndex={2}
                    widths={lessonCols.widths}
                    activeDividerIndex={lessonCols.activeDividerIndex}
                    onStartResize={lessonCols.startResize}
                    onReset={lessonCols.resetWidths}
                    variant="header"
                    fixedOffsetPx={44}
                  />
                </th>
                <th className="p-3 select-none">Cột 4: Hoạt Động Học Sinh &amp; Sơ Đồ</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-200 text-slate-700">
              {lessonRows.map((row, idx) => {
                // Gather all attachments for Column 1
                const contentImgs: DiagramAttachment[] = row.contentImages && row.contentImages.length > 0
                  ? row.contentImages
                  : row.contentImgUrl
                  ? [{ id: `c_init_${idx}`, url: row.contentImgUrl, title: row.contentImgTitle || 'Ảnh động tác' }]
                  : [];

                // Gather all attachments for Column 3 (GV)
                const gvImgs: DiagramAttachment[] = row.gvImages && row.gvImages.length > 0
                  ? row.gvImages
                  : row.gvImgUrl
                  ? [{ id: `gv_init_${idx}`, url: row.gvImgUrl, title: row.gvImgTitle || 'Ảnh GV' }]
                  : [];

                // Gather all attachments for Column 4 (HS)
                const hsImgs: DiagramAttachment[] = row.hsImages && row.hsImages.length > 0
                  ? row.hsImages
                  : row.hsImgUrl
                  ? [{ id: `hs_init_${idx}`, url: row.hsImgUrl, title: row.hsImgTitle || 'Sơ đồ' }]
                  : [];

                return (
                  <tr
                    key={idx}
                    data-tab5-activity-idx={idx}
                    className={`scroll-mt-[88px] transition-colors duration-300 ${
                      highlightedRowIdx === idx ? 'bg-indigo-50/70 ring-2 ring-indigo-500 ring-inset' : 'hover:bg-slate-50/70'
                    }`}
                  >
                    {/* STT */}
                    <td className="p-2.5 text-center font-bold text-slate-400 align-top">
                      {idx + 1}
                    </td>

                    {/* Cột 1: Nội dung / Kỹ thuật / Ảnh */}
                    <td className="relative p-2.5 align-top space-y-2 break-words border-r border-slate-200/80">
                      <ColumnResizeHandle
                        colIndex={0}
                        widths={lessonCols.widths}
                        activeDividerIndex={lessonCols.activeDividerIndex}
                        onStartResize={lessonCols.startResize}
                        onReset={lessonCols.resetWidths}
                        variant="cell"
                        fixedOffsetPx={44}
                      />
                      {effectiveEditMode ? (
                        <>
                          {/* Row management toolbar — Clean stacked rows so controls NEVER overflow onto Column 2 */}
                          <div className="space-y-1.5 bg-blue-50/90 border border-blue-200 p-1.5 rounded-lg text-[10.5px] overflow-hidden">
                            <div className="flex items-center justify-between gap-1">
                              <span className="px-1.5 py-0.5 bg-blue-700 text-white font-bold rounded text-[10px] shrink-0">
                                Dòng {idx + 1}
                              </span>
                              <div className="flex items-center gap-0.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => handleAddRowBelow(idx)}
                                  className="p-1 text-emerald-700 hover:bg-emerald-100 rounded transition cursor-pointer"
                                  title="Thêm 1 dòng mới bên dưới dòng này"
                                >
                                  <PlusCircle className="w-3.5 h-3.5" />
                                </button>
                                {idx > 0 && (
                                  <button
                                    type="button"
                                    onClick={() => handleMoveRow(idx, 'up')}
                                    className="p-1 text-slate-600 hover:bg-slate-200 rounded transition cursor-pointer"
                                    title="Chuyển dòng lên"
                                  >
                                    <MoveUp className="w-3 h-3" />
                                  </button>
                                )}
                                {idx < lessonRows.length - 1 && (
                                  <button
                                    type="button"
                                    onClick={() => handleMoveRow(idx, 'down')}
                                    className="p-1 text-slate-600 hover:bg-slate-200 rounded transition cursor-pointer"
                                    title="Chuyển dòng xuống"
                                  >
                                    <MoveDown className="w-3 h-3" />
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => handleDeleteRow(idx)}
                                  className="p-1 text-red-600 hover:bg-red-100 rounded transition cursor-pointer"
                                  title="Xóa dòng hoạt động này"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>
                            </div>

                            <div className="flex justify-end">
                              <TextCaseButtons />
                            </div>

                            {/* Equal-width 2-Column Insert Actions */}
                            <div className="grid grid-cols-2 gap-1">
                              <button
                                type="button"
                                onClick={(e) => {
                                  const textarea = e.currentTarget.closest('td')?.querySelector('textarea');
                                  const start = textarea?.selectionStart ?? (row.content?.length || 0);
                                  const end = textarea?.selectionEnd ?? start;
                                  setTargetInlinePicker({
                                    rowIndex: idx,
                                    col: 'content',
                                    type: 'image',
                                    cursorStart: start,
                                    cursorEnd: end
                                  });
                                }}
                                className="w-full min-h-[28px] px-1.5 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-md font-bold flex items-center justify-center gap-1 transition shadow-2xs text-[10px] cursor-pointer"
                                title="Chèn ảnh vào vị trí con trỏ hoặc dòng chữ đang chọn"
                              >
                                <ImageIcon className="w-3 h-3 text-amber-300 shrink-0" />
                                <span className="truncate">Chèn ảnh</span>
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  const textarea = e.currentTarget.closest('td')?.querySelector('textarea');
                                  const start = textarea?.selectionStart ?? (row.content?.length || 0);
                                  const end = textarea?.selectionEnd ?? start;
                                  setTargetInlinePicker({
                                    rowIndex: idx,
                                    col: 'content',
                                    type: 'formation',
                                    cursorStart: start,
                                    cursorEnd: end
                                  });
                                }}
                                className="w-full min-h-[28px] px-1.5 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-md font-bold flex items-center justify-center gap-1 transition shadow-2xs text-[10px] cursor-pointer"
                                title="Chèn sơ đồ đội hình vào vị trí con trỏ"
                              >
                                <Compass className="w-3 h-3 text-amber-300 shrink-0" />
                                <span className="truncate">Chèn sơ đồ</span>
                              </button>
                            </div>
                          </div>

                          <textarea
                            rows={4}
                            value={sanitizeInlineImageTagsInText(row.content)}
                            onChange={(e) => handleUpdateRow(idx, 'content', e.target.value)}
                            className="w-full p-2 text-xs rounded-lg border border-slate-300 font-semibold text-slate-900 focus:border-blue-500 focus:outline-none"
                            placeholder="Nhập nội dung hoạt động... (Có thể bấm 'Chèn ảnh' hoặc 'Chèn sơ đồ' để chèn trực tiếp tại con trỏ)"
                          />

                          {/* Live preview if inline tags exist in Column 1 */}
                          {row.content && hasInlineMedia(row.content) && (
                            <div className="p-2 bg-slate-50 rounded-lg border border-slate-200 text-xs">
                              <p className="text-[10px] font-bold text-slate-500 uppercase mb-1">
                                👁️ Xem trước nội dung kèm hình ảnh:
                              </p>
                              <RichTextWithImages
                                text={row.content}
                                imageHeight={80}
                                showCaptions={true}
                                isEditMode={true}
                                onRemoveImage={(rawTag) => handleRemoveInlineTag(idx, 'content', rawTag)}
                              />
                            </div>
                          )}
                        </>
                      ) : (
                        (() => {
                          const rLower = (row.content || '').toLowerCase();
                          const inferredFolder: 'khoiDong' | 'troChoiKhoiDong' | 'kyThuat' | 'luyenTap' | 'troChoi' | 'vanDung' =
                            rLower.includes('1.3') || (rLower.includes('trò chơi') && rLower.includes('khởi động'))
                              ? 'troChoiKhoiDong'
                              : rLower.includes('1.2') || (rLower.includes('khởi động') && !rLower.includes('1.1'))
                              ? 'khoiDong'
                              : rLower.includes('3.5') || rLower.includes('trò chơi vận động')
                              ? 'troChoi'
                              : rLower.includes('3.1') || rLower.includes('3.2') || rLower.includes('3.3') || rLower.includes('3.4') || rLower.includes('luyện tập')
                              ? 'luyenTap'
                              : rLower.includes('4.2') || rLower.includes('vận dụng')
                              ? 'vanDung'
                              : 'kyThuat';
                          const validImgs = contentImgs.filter((cImg) => Boolean(cImg?.url && cImg.url.trim()));
                          return (
                            <div className="space-y-1.5 text-xs font-semibold text-slate-900 leading-relaxed">
                              {splitColumn1ContentForMedia(row.content, validImgs).map((seg, sIdx) =>
                                seg.type === 'text' ? (
                                  <RichTextWithImages
                                    key={`gd_txt_${sIdx}`}
                                    text={seg.text}
                                    imageHeight={80}
                                    showCaptions={true}
                                    isEditMode={false}
                                  />
                                ) : (
                                  <div
                                    key={`gd_img_${sIdx}`}
                                    className={`grid ${seg.images.length > 1 ? 'grid-cols-2' : 'grid-cols-1'} gap-1.5 py-1`}
                                  >
                                    {seg.images.map((cImg, cIdx) => (
                                      <div key={cImg.id || cIdx} className="p-1.5 bg-slate-50 rounded-xl border border-slate-200 relative group group/imgtip text-center">
                                        <img
                                          src={cImg.url}
                                          alt={cImg.title}
                                          className="max-h-32 w-auto mx-auto object-contain rounded bg-white"
                                        />
                                        <p className="text-[10px] text-slate-600 font-medium text-center mt-1 truncate" title={cImg.title}>
                                          {cImg.title}
                                        </p>
                                        <ImageProvenanceTooltip
                                          image={{
                                            title: cImg.title || row.contentImgTitle,
                                            grade: String(grade),
                                            lessonTitle: title,
                                            folder: inferredFolder,
                                            imgUrl: cImg.url
                                          }}
                                          position="bottom"
                                        />
                                      </div>
                                    ))}
                                  </div>
                                )
                              )}
                            </div>
                          );
                        })()
                      )}

                      {/* Column 1 Image Gallery (Edit Mode Only — View Mode renders images immediately under headings above) */}
                      {effectiveEditMode && contentImgs.length > 0 && (() => {
                        const rLower = (row.content || '').toLowerCase();
                        const inferredFolder: 'khoiDong' | 'troChoiKhoiDong' | 'kyThuat' | 'luyenTap' | 'troChoi' | 'vanDung' =
                          rLower.includes('1.3') || (rLower.includes('trò chơi') && rLower.includes('khởi động'))
                            ? 'troChoiKhoiDong'
                            : rLower.includes('1.2') || (rLower.includes('khởi động') && !rLower.includes('1.1'))
                            ? 'khoiDong'
                            : rLower.includes('3.5') || rLower.includes('trò chơi vận động')
                            ? 'troChoi'
                            : rLower.includes('3.1') || rLower.includes('3.2') || rLower.includes('3.3') || rLower.includes('3.4') || rLower.includes('luyện tập')
                            ? 'luyenTap'
                            : rLower.includes('4.2') || rLower.includes('vận dụng')
                            ? 'vanDung'
                            : 'kyThuat';
                        return (
                        <div className="space-y-1.5">
                          <div className={`grid ${contentImgs.length > 1 ? 'grid-cols-2' : 'grid-cols-1'} gap-1.5`}>
                            {contentImgs.filter((cImg) => Boolean(cImg?.url && cImg.url.trim())).map((cImg, cIdx) => (
                              <div key={cImg.id || cIdx} className="p-1.5 bg-slate-50 rounded-xl border border-slate-200 relative group group/imgtip text-center">
                                <img
                                  src={cImg.url}
                                  alt={cImg.title}
                                  onClick={() =>
                                    handleOpenStudioFromColumn1Image(
                                      idx,
                                      cImg.url,
                                      cImg.title || row.contentImgTitle,
                                      inferredFolder,
                                      row.content
                                    )
                                  }
                                  className="max-h-32 w-auto mx-auto object-contain rounded bg-white cursor-pointer hover:ring-2 hover:ring-emerald-400 transition"
                                  title="Nhấp vào ảnh để AI phân tích & tạo sơ đồ đội hình chuẩn sân trường cho Cột 4"
                                />
                                <p className="text-[10px] text-slate-600 font-medium text-center mt-1 truncate" title={cImg.title}>
                                  {cImg.title}
                                </p>
                                <ImageProvenanceTooltip
                                  image={{
                                    title: cImg.title || row.contentImgTitle,
                                    grade: String(grade),
                                    lessonTitle: title,
                                    folder: inferredFolder,
                                    imgUrl: cImg.url
                                  }}
                                  position="bottom"
                                />
                                <div className="absolute top-1 left-1 opacity-0 group-hover:opacity-100 transition flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleOpenStudioFromColumn1Image(
                                        idx,
                                        cImg.url,
                                        cImg.title || row.contentImgTitle,
                                        inferredFolder,
                                        row.content
                                      );
                                    }}
                                    className="bg-emerald-600/95 hover:bg-emerald-700 text-white px-1.5 py-0.5 rounded text-[9.5px] font-bold flex items-center gap-0.5 shadow cursor-pointer"
                                    title="Phân tích ảnh này & dựng sơ đồ đội hình chuẩn thực tế cho Cột 4"
                                  >
                                    <Compass className="w-3 h-3" /> Tạo sơ đồ
                                  </button>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      downloadSvgAsPng(cImg.url, `anh_cot1_dong_${idx + 1}.png`);
                                    }}
                                    className="bg-slate-900/85 hover:bg-slate-900 text-white px-1.5 py-0.5 rounded text-[9.5px] font-bold flex items-center gap-0.5 shadow"
                                    title="Tải ảnh PNG xuống máy"
                                  >
                                    <Download className="w-3 h-3 text-emerald-400" /> PNG
                                  </button>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setLessonRows((prev) => {
                                      const updated = [...prev];
                                      const curRow = updated[idx];
                                      if (!curRow) return prev;
                                      const cur: DiagramAttachment[] =
                                        curRow.contentImages && curRow.contentImages.length > 0
                                          ? curRow.contentImages
                                          : curRow.contentImgUrl
                                          ? [{ id: 'init', url: curRow.contentImgUrl, title: curRow.contentImgTitle || 'Ảnh' }]
                                          : [];
                                      const next = cur.filter((_, i) => i !== cIdx);
                                      updated[idx] = {
                                        ...curRow,
                                        contentImages: next,
                                        contentImgUrl: next[0]?.url || undefined,
                                        contentImgTitle: next[0]?.title || undefined,
                                        userEditedMedia: true,
                                        userClearedContentImages: next.length === 0
                                      };
                                      return updated;
                                    });
                                  }}
                                  className="absolute top-1 right-1 bg-red-600 text-white p-1 rounded opacity-0 group-hover:opacity-100 transition shadow"
                                  title="Xóa ảnh"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                        );
                      })()}

                      {/* Misplaced attachment warning OR Missing-image guidance */}
                      {!row.userEditedMedia &&
                        contentImgs.some(
                          (im) =>
                            !im.userPinned &&
                            isInvalidColumn1AttachmentForRow(row.content, im.url, im.title, grade, title)
                        ) && (
                        <div className="p-2 bg-red-50 border border-red-300 rounded-lg text-[10.5px] leading-snug text-red-900 flex items-start gap-1.5">
                          <AlertCircle className="w-3.5 h-3.5 text-red-600 shrink-0 mt-0.5" />
                          <div className="flex-1">
                            <p className="font-bold">Cảnh báo: Hình đang gắn chưa khớp khối lớp hoặc mục này</p>
                            <p className="mt-0.5">
                              Ảnh động tác phải đúng Khối {grade} (không dùng ảnh khối khác hoặc hình vẽ SVG thay thế). Chỉ trò chơi cùng tên giữa các khối lớp mới được dùng chung.
                            </p>
                          </div>
                        </div>
                      )}

                      {contentImgs.length === 0 && !hasInlineMedia(row.content) && (() => {
                        const missingNotice = resolveSlotMissingImageNotice(grade, row.content, title, topic);
                        if (!missingNotice) return null;
                        const pickerCat = mapSubFolderToPickerCategory(missingNotice.subFolder);
                        const extractedGame =
                          missingNotice.subFolder === 'troChoiKhoiDong' || missingNotice.subFolder === 'troChoi'
                            ? extractGameNameFromRowText(row.content)
                            : '';
                        return (
                          <div className="p-2 bg-amber-50 border border-dashed border-amber-300 rounded-lg text-[10.5px] leading-snug text-amber-950 flex items-start gap-1.5">
                            <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                            <div className="flex-1 space-y-1.5">
                              <div>
                                <p className="font-bold text-amber-900">Chưa xác định được ảnh phù hợp — Cần tìm trong Thư viện</p>
                                <p className="text-amber-800 mt-0.5">{missingNotice.message}</p>
                              </div>
                              {missingNotice.suggestedKeywords && missingNotice.suggestedKeywords.length > 0 && (
                                <div className="flex flex-wrap gap-1">
                                  {missingNotice.suggestedKeywords.slice(0, 3).map((kw) => (
                                    <button
                                      key={kw}
                                      type="button"
                                      onClick={() => {
                                        if (isGuest && onRequireAuth) {
                                          onRequireAuth('Tìm & chọn ảnh trong Thư viện');
                                          return;
                                        }
                                        setTargetColAttachment({
                                          rowIndex: idx,
                                          col: 'content',
                                          type: 'image',
                                          initialCategory: pickerCat,
                                          initialSearchQuery: kw,
                                          suggestedKeywords: missingNotice.suggestedKeywords,
                                          gameName: extractedGame || undefined
                                        });
                                      }}
                                      className="px-1.5 py-0.5 bg-white border border-amber-300 hover:bg-amber-100 text-amber-900 rounded font-semibold text-[9.5px] transition"
                                      title={`Tìm ảnh theo từ khóa "${kw}"`}
                                    >
                                      Tìm: {kw}
                                    </button>
                                  ))}
                                </div>
                              )}
                              <div className="flex flex-wrap gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (isGuest && onRequireAuth) {
                                      onRequireAuth('Tìm & chọn ảnh trong Thư viện');
                                      return;
                                    }
                                    setTargetColAttachment({
                                      rowIndex: idx,
                                      col: 'content',
                                      type: 'image',
                                      initialCategory: pickerCat,
                                      initialSearchQuery: missingNotice.suggestedKeywords?.[0] || '',
                                      suggestedKeywords: missingNotice.suggestedKeywords,
                                      gameName: extractedGame || undefined
                                    });
                                  }}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 bg-white border border-amber-300 hover:bg-amber-100 text-amber-900 rounded font-bold text-[10px] transition"
                                >
                                  <ImageIcon className="w-3 h-3" />
                                  <span>Tìm &amp; gán ảnh theo từ khóa</span>
                                  {isGuest && <Lock className="w-3 h-3 text-amber-600" />}
                                </button>
                                {onNavigateToScan && missingNotice.suggestedPage && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (isGuest && onRequireAuth) {
                                        onRequireAuth('Mở Tab 1 quét & bóc tách ảnh từ SGK');
                                        return;
                                      }
                                      onNavigateToScan(grade as GradeLevel, missingNotice.suggestedPage);
                                    }}
                                    className="inline-flex items-center gap-1 px-2 py-0.5 bg-white border border-amber-300 hover:bg-amber-100 text-amber-900 rounded font-bold text-[10px] transition"
                                  >
                                    <BookOpen className="w-3 h-3" />
                                    <span>Trích xuất SGK Lớp {grade} (Tr.{missingNotice.suggestedPage})</span>
                                    {isGuest && <Lock className="w-3 h-3 text-amber-600" />}
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })()}

                      {/* Add column-level image to Column 1 */}
                      {effectiveEditMode && (
                        <button
                          type="button"
                          onClick={() => {
                            setTargetColAttachment({
                              rowIndex: idx,
                              col: 'content',
                              type: 'image'
                            });
                          }}
                          className="w-full bg-blue-50/70 hover:bg-blue-100 text-blue-800 border border-dashed border-blue-300 py-1 px-2 rounded-md text-[10.5px] font-semibold flex items-center justify-center gap-1 transition"
                        >
                          <ImageIcon className="w-3 h-3 text-blue-600" />
                          {contentImgs.length > 0 ? '+ Đính kèm thêm ảnh kỹ thuật vào Cột 1' : '+ Gắn ảnh kỹ thuật SGK (Cột 1)'}
                        </button>
                      )}
                    </td>

                    {/* Cột 2: LVĐ */}
                    <td className="relative p-2.5 text-center align-top font-semibold text-slate-800 break-words border-r border-slate-200/80">
                      <ColumnResizeHandle
                        colIndex={1}
                        widths={lessonCols.widths}
                        activeDividerIndex={lessonCols.activeDividerIndex}
                        onStartResize={lessonCols.startResize}
                        onReset={lessonCols.resetWidths}
                        variant="cell"
                        fixedOffsetPx={44}
                      />
                      {effectiveEditMode ? (
                        <LvdDualInput
                          value={row.lvd}
                          onChange={(nextVal) => handleUpdateRow(idx, 'lvd', nextVal)}
                          layout="stacked"
                          variant="slate"
                        />
                      ) : (
                        <div className="whitespace-pre-line py-1 text-xs font-bold text-slate-800">
                          {(row.lvd || '').trim()}
                        </div>
                      )}
                    </td>

                    {/* Cột 3: Hoạt Động Giáo Viên */}
                    <td className="relative p-2.5 align-top leading-relaxed text-slate-800 space-y-2 break-words border-r border-slate-200/80">
                      <ColumnResizeHandle
                        colIndex={2}
                        widths={lessonCols.widths}
                        activeDividerIndex={lessonCols.activeDividerIndex}
                        onStartResize={lessonCols.startResize}
                        onReset={lessonCols.resetWidths}
                        variant="cell"
                        fixedOffsetPx={44}
                      />
                      {effectiveEditMode ? (
                        <>
                          <div className="space-y-1.5 bg-emerald-50/80 border border-emerald-200 p-1.5 rounded-lg text-[10.5px] overflow-hidden">
                            <div className="flex items-center justify-between gap-1 flex-wrap">
                              <span className="font-bold text-emerald-800 text-[10px] truncate">Cột 3: Kịch Bản GV</span>
                              <TextCaseButtons />
                            </div>
                            <div className="grid grid-cols-2 gap-1">
                              <button
                                type="button"
                                onClick={(e) => {
                                  const textarea = e.currentTarget.closest('td')?.querySelector('textarea');
                                  const start = textarea?.selectionStart ?? (row.gv?.length || 0);
                                  const end = textarea?.selectionEnd ?? start;
                                  setTargetInlinePicker({
                                    rowIndex: idx,
                                    col: 'gv',
                                    type: 'image',
                                    cursorStart: start,
                                    cursorEnd: end
                                  });
                                }}
                                className="w-full min-h-[28px] px-1.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md font-bold flex items-center justify-center gap-1 transition text-[10px] cursor-pointer"
                                title="Chèn ảnh vào vị trí con trỏ trong Hoạt động GV"
                              >
                                <ImageIcon className="w-3 h-3 text-amber-300 shrink-0" />
                                <span className="truncate">Chèn ảnh</span>
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  const textarea = e.currentTarget.closest('td')?.querySelector('textarea');
                                  const start = textarea?.selectionStart ?? (row.gv?.length || 0);
                                  const end = textarea?.selectionEnd ?? start;
                                  setTargetInlinePicker({
                                    rowIndex: idx,
                                    col: 'gv',
                                    type: 'formation',
                                    cursorStart: start,
                                    cursorEnd: end
                                  });
                                }}
                                className="w-full min-h-[28px] px-1.5 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-md font-bold flex items-center justify-center gap-1 transition text-[10px] cursor-pointer"
                                title="Chèn sơ đồ vị trí GV vào dòng này"
                              >
                                <Compass className="w-3 h-3 text-amber-300 shrink-0" />
                                <span className="truncate">Chèn sơ đồ</span>
                              </button>
                            </div>
                          </div>

                          <textarea
                            rows={7}
                            value={sanitizeInlineImageTagsInText(row.gv)}
                            onChange={(e) => handleUpdateRow(idx, 'gv', e.target.value)}
                            className="w-full p-2 text-xs rounded-lg border border-slate-300 focus:border-blue-500 focus:outline-none"
                            placeholder="Nhập kịch bản hoạt động của giáo viên..."
                          />

                          {/* Live preview if inline tags exist in Column 3 */}
                          {row.gv && hasInlineMedia(row.gv) && (
                            <div className="p-2 bg-slate-50 rounded-lg border border-slate-200 text-xs">
                              <RichTextWithImages
                                text={row.gv}
                                imageHeight={70}
                                showCaptions={true}
                                isEditMode={true}
                                onRemoveImage={(rawTag) => handleRemoveInlineTag(idx, 'gv', rawTag)}
                              />
                            </div>
                          )}
                        </>
                      ) : (
                        <div className="text-xs leading-relaxed text-slate-800">
                          <RichTextWithImages
                            text={row.gv}
                            imageHeight={70}
                            showCaptions={true}
                            isEditMode={false}
                          />
                        </div>
                      )}

                      {/* Column 3 Image Gallery */}
                      {gvImgs.length > 0 && (
                        <div className="space-y-1.5">
                          <div className={`grid ${gvImgs.length > 1 ? 'grid-cols-2' : 'grid-cols-1'} gap-1.5`}>
                            {gvImgs.filter((gImg) => Boolean(gImg?.url && gImg.url.trim())).map((gImg, gIdx) => (
                              <div key={gImg.id || gIdx} className="p-1 bg-slate-50 rounded-lg border border-slate-200 relative group text-center">
                                <img
                                  src={gImg.url}
                                  alt={gImg.title}
                                  className="max-h-24 w-auto mx-auto object-contain rounded bg-white"
                                />
                                <p className="text-[9.5px] text-slate-600 font-medium text-center mt-0.5 truncate">
                                  {gImg.title}
                                </p>
                                {effectiveEditMode && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setLessonRows((prev) => {
                                        const updated = [...prev];
                                        const curRow = updated[idx];
                                        if (!curRow) return prev;
                                        const cur: DiagramAttachment[] =
                                          curRow.gvImages && curRow.gvImages.length > 0
                                            ? curRow.gvImages
                                            : curRow.gvImgUrl
                                            ? [{ id: 'gv_init', url: curRow.gvImgUrl, title: curRow.gvImgTitle || 'Ảnh GV' }]
                                            : [];
                                        const next = cur.filter((_, i) => i !== gIdx);
                                        updated[idx] = {
                                          ...curRow,
                                          gvImages: next,
                                          gvImgUrl: next[0]?.url || undefined,
                                          gvImgTitle: next[0]?.title || undefined,
                                          userEditedMedia: true
                                        };
                                        return updated;
                                      });
                                    }}
                                    className="absolute top-1 right-1 bg-red-600 text-white p-0.5 rounded opacity-0 group-hover:opacity-100 transition shadow"
                                    title="Xóa ảnh"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </td>

                    {/* Cột 4: Hoạt Động Học Sinh & Sơ Đồ Đội Hình */}
                    <td className="p-2.5 align-top leading-relaxed text-slate-800 space-y-2 break-words">
                      {effectiveEditMode ? (
                        <>
                          <div className="space-y-1.5 bg-purple-50/80 border border-purple-200 p-1.5 rounded-lg text-[10.5px] overflow-hidden">
                            <div className="flex items-center justify-between gap-1 flex-wrap">
                              <span className="font-bold text-purple-800 text-[10px] truncate">Cột 4: Hoạt Động HS</span>
                              <TextCaseButtons />
                            </div>
                            <div className="grid grid-cols-2 gap-1">
                              <button
                                type="button"
                                onClick={(e) => {
                                  const textarea = e.currentTarget.closest('td')?.querySelector('textarea');
                                  const start = textarea?.selectionStart ?? (row.hs?.length || 0);
                                  const end = textarea?.selectionEnd ?? start;
                                  setTargetInlinePicker({
                                    rowIndex: idx,
                                    col: 'hs',
                                    type: 'image',
                                    cursorStart: start,
                                    cursorEnd: end
                                  });
                                }}
                                className="w-full min-h-[28px] px-1.5 py-1 bg-purple-600 hover:bg-purple-700 text-white rounded-md font-bold flex items-center justify-center gap-1 transition text-[10px] cursor-pointer"
                                title="Chèn ảnh vào vị trí con trỏ trong Hoạt động HS"
                              >
                                <ImageIcon className="w-3 h-3 text-amber-300 shrink-0" />
                                <span className="truncate">Chèn ảnh</span>
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  const textarea = e.currentTarget.closest('td')?.querySelector('textarea');
                                  const start = textarea?.selectionStart ?? (row.hs?.length || 0);
                                  const end = textarea?.selectionEnd ?? start;
                                  setTargetInlinePicker({
                                    rowIndex: idx,
                                    col: 'hs',
                                    type: 'formation',
                                    cursorStart: start,
                                    cursorEnd: end
                                  });
                                }}
                                className="w-full min-h-[28px] px-1.5 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-md font-bold flex items-center justify-center gap-1 transition text-[10px] cursor-pointer"
                                title="Chèn sơ đồ đội hình vào vị trí con trỏ trong Hoạt động HS"
                              >
                                <Compass className="w-3 h-3 text-amber-300 shrink-0" />
                                <span className="truncate">Chèn sơ đồ</span>
                              </button>
                            </div>
                          </div>

                          <textarea
                            rows={4}
                            value={sanitizeInlineImageTagsInText(row.hs)}
                            onChange={(e) => handleUpdateRow(idx, 'hs', e.target.value)}
                            className="w-full p-2 text-xs rounded-lg border border-slate-300 focus:border-blue-500 focus:outline-none"
                            placeholder="Nhập hoạt động của học sinh..."
                          />

                          {/* Live preview if inline tags exist in Column 4 */}
                          {row.hs && hasInlineMedia(row.hs) && (
                            <div className="p-2 bg-slate-50 rounded-lg border border-slate-200 text-xs">
                              <RichTextWithImages
                                text={row.hs}
                                imageHeight={80}
                                showCaptions={true}
                                isEditMode={true}
                                onRemoveImage={(rawTag) => handleRemoveInlineTag(idx, 'hs', rawTag)}
                              />
                            </div>
                          )}
                        </>
                      ) : (
                        <div className="text-xs leading-relaxed text-slate-800">
                          <RichTextWithImages
                            text={row.hs}
                            imageHeight={80}
                            showCaptions={true}
                            isEditMode={false}
                          />
                        </div>
                      )}

                      {/* Multi-Diagram in Column 4 */}
                      <div className="space-y-2">
                        {/* Buttons to attach from Library & Open Studio */}
                        {effectiveEditMode && (
                          <div className="grid grid-cols-2 gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setTargetColAttachment({
                                  rowIndex: idx,
                                  col: 'hs',
                                  type: 'formation'
                                });
                              }}
                              className="bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-300 py-1 px-2 rounded-md text-[10.5px] font-semibold flex items-center justify-center gap-1 transition"
                            >
                              <Users className="w-3 h-3 text-blue-600" />
                              {hsImgs.length > 0 ? '+ Thêm từ Kho Sơ Đồ' : '+ Kho sơ đồ'}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setStudioInitialDiagram(
                                  hsImgs[0]
                                    ? {
                                        id: `dh_row_${idx}`,
                                        name: hsImgs[0].title || `Sơ đồ dòng ${idx + 1}`,
                                        code: 'DH_CUSTOM',
                                        phase: 'dong_loat',
                                        description: row.hs,
                                        svgDataUrl: hsImgs[0].url
                                      }
                                    : null
                                );
                                setTargetRowForStudio(idx);
                              }}
                              className="bg-purple-50 hover:bg-purple-100 text-purple-800 border border-purple-300 py-1 px-2 rounded-md text-[10.5px] font-semibold flex items-center justify-center gap-1 transition shadow-2xs"
                            >
                              <Palette className="w-3 h-3 text-purple-600" />
                              🎨 Studio tự vẽ
                            </button>
                          </div>
                        )}

                        {/* Formation Diagram Preview in Column 4 */}
                        {hsImgs.length > 0 ? (
                          <div className="space-y-2">
                            <div className={`grid ${hsImgs.length > 1 ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'} gap-1.5`}>
                              {hsImgs.filter((diag) => Boolean(diag?.url && diag.url.trim())).map((diag, diagIdx) => (
                                <div
                                  key={diag.id || diagIdx}
                                  className="p-1.5 bg-slate-50 rounded-xl border border-slate-200 relative group text-center"
                                >
                                  <img
                                    src={diag.url}
                                    alt={diag.title || 'Sơ đồ đội hình'}
                                    className="max-h-32 w-auto mx-auto object-contain rounded bg-white"
                                  />
                                  {diag.title && (
                                    <p className="text-[10px] text-slate-700 font-medium text-center mt-1 truncate" title={diag.title}>
                                      {diag.title}
                                    </p>
                                  )}
                                  {effectiveEditMode && (
                                    <>
                                      <div className="absolute top-1 left-1 opacity-0 group-hover:opacity-100 transition flex items-center gap-1">
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setStudioInitialDiagram({
                                              id: diag.id || `dh_row_${idx}_${diagIdx}`,
                                              name: diag.title || `Sơ đồ ${diagIdx + 1}`,
                                              code: 'DH_CUSTOM',
                                              phase: 'dong_loat',
                                              description: row.hs,
                                              svgDataUrl: diag.url
                                            });
                                            setTargetRowForStudio(idx);
                                          }}
                                          className="bg-blue-600 hover:bg-blue-700 text-white px-1.5 py-0.5 rounded text-[9.5px] font-bold flex items-center gap-0.5 shadow"
                                          title="Chỉnh sửa sơ đồ này trong Studio"
                                        >
                                          <Edit3 className="w-3 h-3 text-white" /> Sửa
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => downloadSvgAsPng(diag.url, `so_do_dong_${idx + 1}_${diagIdx + 1}.png`)}
                                          className="bg-slate-900/85 hover:bg-slate-900 text-white px-1.5 py-0.5 rounded text-[9.5px] font-bold flex items-center gap-0.5 shadow"
                                          title="Tải sơ đồ PNG xuống máy"
                                        >
                                          <Download className="w-3 h-3 text-emerald-400" /> PNG
                                        </button>
                                      </div>
                                      <button
                                        type="button"
                                        onClick={() => handleRemoveFormationDiagram(idx, diagIdx)}
                                        className="absolute top-1 right-1 bg-red-600 hover:bg-red-700 text-white p-1 rounded opacity-0 group-hover:opacity-100 transition shadow"
                                        title="Xóa sơ đồ này"
                                      >
                                        <Trash2 className="w-3 h-3" />
                                      </button>
                                    </>
                                  )}
                                </div>
                              ))}
                            </div>

                            {effectiveEditMode && (
                              <button
                                type="button"
                                onClick={() => {
                                  setTargetColAttachment({
                                    rowIndex: idx,
                                    col: 'hs',
                                    type: 'formation'
                                  });
                                }}
                                className="w-full py-1 px-2 bg-blue-50 border border-blue-200 hover:bg-blue-100 text-blue-700 rounded text-[10.5px] font-bold flex items-center justify-center gap-1 transition"
                                title="Chèn thêm sơ đồ tập đồng loạt, tổ nhóm, cặp đôi hoặc cá nhân vào dòng này"
                              >
                                <PlusCircle className="w-3.5 h-3.5 text-blue-600" />
                                <span>+ Thêm Sơ Đồ Khác (Đồng loạt / Tổ / Cặp / Cá nhân)</span>
                              </button>
                            )}
                          </div>
                        ) : effectiveEditMode ? (
                          <div className="p-2 bg-blue-50/90 border border-dashed border-blue-300 rounded-xl text-center space-y-1">
                            <p className="text-[10px] text-blue-900 font-medium">
                              ⚠️ Chưa gắn sơ đồ đội hình cho hoạt động này
                            </p>
                            <button
                              type="button"
                              onClick={() => {
                                setTargetColAttachment({
                                  rowIndex: idx,
                                  col: 'hs',
                                  type: 'formation'
                                });
                              }}
                              className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-1 px-2.5 rounded-lg text-[10px] inline-flex items-center gap-1 shadow-2xs transition"
                            >
                              <Users className="w-3 h-3" /> Chọn sơ đồ đội hình
                            </button>
                          </div>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Bottom bar */}
        <div
          ref={bottomAnchorRef}
          className="p-4 bg-slate-50 border-t border-slate-200 flex flex-wrap justify-between items-center gap-3 text-xs scroll-mt-24"
        >
          <span className="text-slate-500">
            Mọi chỉnh sửa tại Tab 5 sẽ tự động lưu nháp &amp; đồng bộ làm bản cuối khi chuyển sang Tab 6 (Xem Trước &amp; In).
          </span>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full sm:w-[460px] shrink-0">
            <button
              type="button"
              onClick={handleQuickSaveTab5}
              className={`w-full min-h-[42px] px-4 py-2 rounded-xl font-bold flex items-center justify-center gap-2 shadow-sm transition cursor-pointer ${
                justSavedFeedback
                  ? 'bg-emerald-600 text-white'
                  : 'bg-indigo-600 hover:bg-indigo-700 text-white'
              }`}
            >
              {justSavedFeedback ? (
                <>
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span className="truncate">Đã Lưu Thành Công</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 shrink-0" />
                  <span className="truncate">Lưu &amp; Đồng Bộ Tab 6</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onSwitchToExport}
              className="w-full min-h-[42px] bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl font-bold flex items-center justify-center gap-2 shadow-sm transition cursor-pointer"
            >
              <Eye className="w-4 h-4 shrink-0" />
              <span className="truncate">Xem Trước &amp; In Giáo Án</span>
            </button>
          </div>
        </div>
      </div>

      <Suspense fallback={null}>
        {/* Select Formation Modal (Dùng cho cả inline con trỏ và đính kèm cột) */}
        {(targetRowForFormation !== null || targetColAttachment?.type === 'formation' || targetInlinePicker?.type === 'formation') && (
          <SelectFormationModal
            isOpen={true}
            onClose={() => {
              setTargetRowForFormation(null);
              setTargetColAttachment(null);
              setTargetInlinePicker(null);
            }}
            targetRowIndex={targetRowForFormation ?? targetColAttachment?.rowIndex ?? targetInlinePicker?.rowIndex ?? 0}
            grade={grade}
            week={week}
            lessonTitle={title}
            lessonTopic={topic}
            rowContent={
              lessonRows[
                targetRowForFormation ?? targetColAttachment?.rowIndex ?? targetInlinePicker?.rowIndex ?? 0
              ]?.content || ''
            }
            libraryImages={images}
            onSelectFormation={onConfirmFormationSelection}
          />
        )}

        {/* Select Movement Image Modal (Dùng cho cả inline con trỏ và đính kèm cột) */}
        {(targetRowForImage !== null || targetColAttachment?.type === 'image' || targetInlinePicker?.type === 'image') && (
          <SelectMovementImageModal
            isOpen={true}
            onClose={() => {
              setTargetRowForImage(null);
              setTargetColAttachment(null);
              setTargetInlinePicker(null);
            }}
            targetRowIndex={targetRowForImage ?? targetColAttachment?.rowIndex ?? targetInlinePicker?.rowIndex ?? 0}
            userImages={images}
            grade={grade}
            lessonTitle={title}
            lessonTopic={topic}
            initialCategory={targetColAttachment?.initialCategory || 'all'}
            initialSearchQuery={targetColAttachment?.initialSearchQuery || ''}
            suggestedKeywords={targetColAttachment?.suggestedKeywords || []}
            gameName={targetColAttachment?.gameName}
            onSelectImage={onConfirmImageSelection}
          />
        )}

        {/* Formation Studio Modal */}
        {targetRowForStudio !== null && (
          <FormationStudioModal
            isOpen={true}
            onClose={() => {
              setTargetRowForStudio(null);
              setStudioReferenceImage(null);
              setStudioRowContext('');
              setStudioAutoAnalyze(false);
            }}
            targetRowIndex={targetRowForStudio}
            initialFormation={studioInitialDiagram}
            libraryImages={images}
            grade={grade}
            initialReferenceImage={studioReferenceImage}
            openReferencePanelInitially={Boolean(studioReferenceImage)}
            autoAnalyzeReferenceOnOpen={studioAutoAnalyze}
            initialRowContext={studioRowContext}
            initialLessonTitle={title}
            onApplyFormationToRow={(rowIdx, customFormation) => {
              if (studioAutoAnalyze) {
                setLessonRows((prev) => {
                  const updated = [...prev];
                  if (updated[rowIdx]) {
                    const nextAtt: DiagramAttachment = {
                      id: `diag_ai_img_${Date.now()}`,
                      url: customFormation.svgDataUrl,
                      title: customFormation.name,
                      userPinned: true
                    };
                    updated[rowIdx] = {
                      ...updated[rowIdx],
                      hsImgUrl: nextAtt.url,
                      hsImgTitle: nextAtt.title,
                      hsImages: [nextAtt],
                      userEditedMedia: true,
                      userClearedHsImages: false
                    };
                  }
                  return updated;
                });
              } else {
                handleSelectFormation(rowIdx, customFormation);
              }
              saveCustomFormationToStorage(customFormation);
              setTargetRowForStudio(null);
              setStudioReferenceImage(null);
              setStudioRowContext('');
              setStudioAutoAnalyze(false);
              showToast(`✨ Đã cập nhật sơ đồ "${customFormation.name}" vào Cột 4 dòng số ${rowIdx + 1}!`);
            }}
            onSaveToLibrary={(customFormation) => {
              saveCustomFormationToStorage(customFormation);
              showToast(`💾 Đã lưu sơ đồ "${customFormation.name}" vào thư viện đội hình!`);
            }}
          />
        )}

        {/* Version History & Draft Resume Modal */}
        {isVersionModalOpen && planVersionStore && onSaveOfficialVersion && onLoadPlanVersion && onToggleBestVersion && onDeletePlanVersion && (
          <PlanVersionHistoryModal
            isOpen={isVersionModalOpen}
            onClose={() => setIsVersionModalOpen(false)}
            store={planVersionStore}
            initialTargetKey={activePlanKey}
            targets={[
              {
                week,
                grade: grade as GradeLevel,
                lessonNum,
                title,
                currentPlan: currentPlanSnapshot,
                defaultBaselinePlan: {
                  ...currentPlanSnapshot,
                  rows: createBalancedGranularLessonRows(grade, title, images, undefined, undefined, week, lessonNum)
                }
              }
            ]}
            onSaveNewVersion={(plan, customLabel, markAsBest, baseline, forceNew) =>
              onSaveOfficialVersion(plan, customLabel, markAsBest, baseline, forceNew ?? true)
            }
            onLoadVersion={onLoadPlanVersion}
            onToggleBest={onToggleBestVersion}
            onDeleteVersion={onDeletePlanVersion}
            onPruneOldVersions={onPruneOldVersions}
            onResetToDefaultBaseline={(target) => {
              if (target.defaultBaselinePlan) {
                setLessonRows(JSON.parse(JSON.stringify(target.defaultBaselinePlan.rows)));
                showToast('Đã khôi phục nội dung về bản chuẩn gốc (lịch sử các bản đã sửa vẫn được giữ nguyên).');
              }
            }}
          />
        )}

        {/* Asset Binding Manager Modal */}
        {isBindingManagerOpen && (
          <AssetBindingManagerModal
            isOpen={isBindingManagerOpen}
            onClose={() => setIsBindingManagerOpen(false)}
            images={images}
            initialGrade={grade as GradeLevel}
            showToast={showToast}
          />
        )}

        {/* Sách Giáo Viên (SGV) Guide & PDF Extractor Modal */}
        {isSgvModalOpen && (
          <SgvGuideModal
            isOpen={isSgvModalOpen}
            onClose={() => setIsSgvModalOpen(false)}
            activeGrade={grade}
            activeWeek={week}
            activeLessonNum={lessonNum}
            activeTitle={title}
            activeTopic={topic}
            images={images}
            onApplySgvLesson={handleApplySgvLessonToCurrent}
            onInsertSgvSection={(payload: SgvInsertPayload) => {
              setLessonRows((prev) => insertSgvSectionIntoRows(prev, payload));
              showToast(
                `✓ Đã chèn ${payload.targetLabel} (${payload.lesson.title}) vào Giáo án Lớp ${grade} · Tuần ${week}!`
              );
            }}
          />
        )}
      </Suspense>
    </div>
  );
});
TabGenerator.displayName = 'TabGenerator';
