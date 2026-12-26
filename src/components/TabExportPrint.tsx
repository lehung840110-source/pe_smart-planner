import React, { useState, useEffect, useRef, useMemo, useDeferredValue, lazy, Suspense } from 'react';
import {
  Printer,
  FileDown,
  ShieldCheck,
  CheckCircle2,
  Edit3,
  Save,
  BookOpen,
  Calendar,
  Layers,
  Sparkles,
  AlertCircle,
  Image as ImageIcon,
  PlusCircle,
  X,
  Compass,
  FolderOpen,
  Sliders,
  Type,
  School,
  Check,
  Download,
  Upload,
  FileSpreadsheet,
  FileText,
  Trash2,
  RotateCcw,
  HardDrive,
  Activity,
  Users,
  History,
  Star,
  Clock,
  FileEdit,
  Lock,
  Gamepad2,
  FlaskConical,
  FolderArchive,
  ChevronDown,
  ChevronUp,
  Wrench,
  MonitorPlay,
  ArrowUpDown,
  Scissors,
  Undo2,
  Redo2,
  Copy,
  Clipboard,
  MessageSquareHeart
} from 'lucide-react';
import { Tab6WelcomeSurveyModal } from './Tab6WelcomeSurveyModal';
import { shouldAutoShowTab6WelcomeSurvey } from '../services/teacherSurveyService';
import { buildClassroomSlideDeck, ClassroomSlideDeck } from '../data/interactiveSlideBuilder';
import { InteractiveSlideStudioModal } from './InteractiveSlideStudioModal';
import type { SemesterExportScope } from './SemesterBundleExportModal';
import { RightFloatingToolsPanel } from './RightFloatingToolsPanel';
import {
  InternationalStandardViBlock,
  InternationalStandardViToggle,
  LessonDualStandardScoreBar,
  useIntlStandardViEnabled
} from './InternationalStandardViSection';
import {
  cleanAuditExcerpt,
  downloadStandaloneAppendixWordVi,
  extractMinutesTotalLabel
} from '../utils/internationalPeStandardsVi';
import { SgvLessonUnit, findOfficialSgvLesson } from '../data/sgvOfficialData';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import {
  ADMIN_OWNER_EMAIL,
  canDownloadScopeByPlan,
  canDownloadWeeklyPlan,
  getWeekQuotaStatus
} from '../utils/subscriptionPlans';
import { useAppConfig } from '../contexts/AppConfigContext';
import { LessonRow, SchoolSettings, SgkImageItem, WeeklyMasterScheduleRow, DiagramAttachment, PpctItem, UserCustomTemplate, GradeLevel, CustomLayoutBlueprint } from '../types/gdtc';
const SemesterBundleExportModal = lazy(() =>
  import('./SemesterBundleExportModal').then((m) => ({ default: m.SemesterBundleExportModal }))
);
const SgvGuideModal = lazy(() =>
  import('./SgvGuideModal').then((m) => ({ default: m.SgvGuideModal }))
);
import {
  COLUMN_MODE_SPECS,
  extractRowAttachments,
  normalizeBlueprintWidths,
  projectRowForBlueprint
} from '../utils/customLayoutBlueprint';
import { customTemplateToMasterPlan } from '../utils/documentParser';
import { TextCaseButtons } from './TextCaseToolbar';
import {
  RichTextWithImages,
  insertImageAtCursor,
  insertFormationDiagramAtCursor,
  removeInlineImageFromText,
  sanitizeInlineImageTagsInText,
  hasInlineMedia
} from '../utils/inlineImageHelper';
import { MasterPlanItem, masterPlansTuan8, normalizeMasterPlan } from '../data/masterTemplateTuan8';
import { masterPlansTuan9 } from '../data/masterTemplateTuan9';
import {
  standardFormationDiagrams,
  FormationDiagram,
  GRADE_FORMATION_STYLE_OPTIONS,
  getGradeFormationStyles,
  saveGradeFormationStyles,
  GradeFormationStyleMap,
  GradeFormationStyleKey
} from '../data/formationDiagrams';
import { ASSET_BINDINGS_EVENT } from '../utils/assetBindingRegistry';
import { standardMovementsLibrary } from '../data/movementLibrary';
import { exportWordDocument, exportCleanWordDocxFromData } from '../utils/exportUtils';
import {
  SCHEDULE_COL_KEYS,
  SCHEDULE_COL_LABELS,
  SCHEDULE_COL_COUNT,
  DEFAULT_AUTO_MERGE_COLUMNS,
  DEFAULT_SCHEDULE_COLUMNS,
  ScheduleColumnDef,
  ScheduleMergeRegion,
  ScheduleCellStyle,
  ScheduleCellStyleMap,
  AutoMergeColumnOptions,
  ScheduleRenderedCell,
  loadSavedScheduleColumns,
  hydrateScheduleColumnsFromDB,
  saveScheduleColumns,
  hasCustomScheduleColumns,
  loadSavedScheduleMerges,
  hasSavedScheduleMerges,
  hydrateScheduleMergesFromDB,
  saveScheduleMerges,
  getScheduleCellStyleKey,
  loadSavedScheduleCellStyles,
  hydrateScheduleCellStylesFromDB,
  saveScheduleCellStyles,
  buildAutoSameGradeLessonMerges,
  buildDefaultSessionScheduleMerges,
  groupScheduleRowsByGradeAndLesson,
  buildScheduleMergeGrid,
  mergeScheduleRange,
  unmergeScheduleAtCell,
  unmergeScheduleInRange,
  getRowCellRawText,
  setRowCellRawText,
  insertScheduleColumn,
  deleteScheduleColumn,
  moveScheduleRowBlock,
  loadGlobalScheduleMergeTemplate,
  hydrateGlobalScheduleMergeTemplateFromDB,
  applyGlobalRowOrderToWeekRows,
  normalizeScheduleRowsForWeek,
  markScheduleRowOrderEdited,
  resolveScheduleMergesForWeek,
  setCurrentWeekMergePatternAsDefaultForAllWeeks
} from '../utils/weeklyScheduleMerge';
import { EditorContextMenu, EditorContextMenuState } from './EditorContextMenu';
import { TextCaseMode, transformVietnameseTextCase } from '../utils/textCaseHelper';
import {
  buildMasterPlanIntegrationsFromAddress,
  applyOfficialIntegrationsToLessonRows,
  hasActivityIntegrationMarkers,
  hasExplicitOfficialIntegration,
  hasStaleFallbackIntegrationMarkers,
  getLessonActivityIntegrationPlacements,
  INTEGRATION_DOMAIN_META,
  IntegrationDomainTag
} from '../data/integrationAddressesData';
import {
  getWeekDateInfo,
  getResolvedDatesForWeek,
  getGradePpctInfo,
  getWeeklyIntegrationThemes,
  WeeklyIntegrationThemes,
  defaultWeek9Schedule,
  getDefaultWeeklySchedule,
  parseUploadedWeeklyPlanTable,
  stripLocationFromApprovalDate
} from '../utils/academicCalendar';
import type { ImageClassificationCategory } from './ClassifiedImagePickerModal';
const SelectFormationModal = lazy(() =>
  import('./SelectFormationModal').then((m) => ({ default: m.SelectFormationModal }))
);
const FormationStudioModal = lazy(() =>
  import('./FormationStudioModal').then((m) => ({ default: m.FormationStudioModal }))
);
const ClassifiedImagePickerModal = lazy(() =>
  import('./ClassifiedImagePickerModal').then((m) => ({ default: m.ClassifiedImagePickerModal }))
);
const PpctManagerModal = lazy(() =>
  import('./PpctManagerModal').then((m) => ({ default: m.PpctManagerModal }))
);
import { ImageProvenanceTooltip } from './ImageProvenanceTooltip';
import { useResizableTableColumns } from '../utils/tableColumnWidths';
import { ColumnResizeHandle, ColumnWidthToolbar } from './ResizableColumnControls';
import { LvdDualInput } from './LvdDualInput';
import { splitColumn1ContentForMedia } from '../utils/column1MediaLayout';
import { isCalisthenicsMovementLesson, extractContextSearchKeywords } from '../utils/keywordImageMatcher';
import { getStoredPpctData, saveStoredPpctData, getPpctPeriodItem } from '../data/defaultPpctData';
import { extractIntegrationFromPlan } from '../utils/ppctParser';
import { setAppStateDB, getAppStateDB, safeLocalStorageSet } from '../utils/db';
import {
  createBalanced7LessonRows,
  createBalancedGranularLessonRows,
  splitAndAlignRows1to1,
  resolveAccurateMovement,
  resolveAccurateGameImage,
  resolveLessonSlotAssets,
  sanitizeVanDungRow,
  sanitizePlanRowsVanDung,
  sanitizeRowColumn1Media,
  compactOverlongKnowledgeRow,
  isInvalidColumn1AttachmentForRow,
  applyGradeDistinctFormationsToRows,
  extractGameNameFromRowText,
  findMatchingGameSlotsAcrossPlans,
  applyGameImageToMatchingPlans,
  autoSyncSharedGameImagesAcrossPlans,
  normalizeGameNameForMatch,
  normalizeLessonRowsForCompactStandard,
  stripFabricatedGameRows,
  applySgvOfficialLessonToRows,
  insertSgvSectionIntoRows,
  ensureWeeklyFitnessRowInRows,
  isFitnessRowContent
} from '../utils/planAutoMatcher';
import { enforceStrict3ColumnSeparation } from '../utils/columnSeparationSanitizer';
import { buildLessonStrategy6C } from '../utils/movementCompetencyAnalyzer';
import { SgvInsertPayload } from '../utils/sgvSearchAndUsage';
import {
  cleanLessonTitleForHeader,
  cleanTopicForDisplay,
  auditCurriculumSync,
  autoSyncCurriculumAndPlans,
  AUTHORITATIVE_CURRICULUM_RULES,
  getCurriculumRule,
  AuditReport
} from '../utils/curriculumAuditSync';
const PlanVersionHistoryModal = lazy(() =>
  import('./PlanVersionHistoryModal').then((m) => ({ default: m.PlanVersionHistoryModal }))
);
import {
  LessonPlanVersion,
  PlanVersionStore,
  formatRelativeTimeVi,
  getBestVersionForPlan,
  getPlanVersionKey,
  getPreferredVersionForPlan,
  getVersionsForPlan
} from '../utils/planVersionHistory';
import {
  buildBaselinePlanForSlot as buildBaselinePlanForSlotShared,
  resolveWeekSlotPlan as resolveWeekSlotPlanShared,
  resolveWeekPlansForGrade as resolveWeekPlansForGradeShared
} from '../utils/weekPlanResolver';
import {
  applyBatchFindReplaceToPlans,
  applyBatchMetaEditToPlans,
  applyBatchSectionEditToPlans,
  BATCH_GRADE_PRESETS,
  BatchFindReplacePayload,
  BatchMetaEditPayload,
  BatchSectionEditPayload,
  formatBatchGradesShort,
  isSameGradeSet,
  normalizeBatchGrades,
  resolvePpctPeriodForWeek
} from '../utils/batchGradeUtils';
import { BatchMultiGradeEditorPanel } from './BatchMultiGradeEditorPanel';

interface TabExportPrintProps {
  week: number;
  grade: number;
  lessonNum: number;
  topic: string;
  title: string;
  lessonRows: LessonRow[];
  schoolSettings: SchoolSettings;
  onUpdateSchoolSettings?: (newSettings: SchoolSettings) => void;
  currentMasterPlan?: MasterPlanItem;
  allMasterPlans?: Record<string, MasterPlanItem>;
  onUpdateMasterPlanItem?: (key: string, plan: MasterPlanItem) => void;
  planVersionStore?: PlanVersionStore;
  versionRefreshNonce?: number;
  onAutoSaveDraftPlans?: (plans: MasterPlanItem[]) => void;
  onSaveOfficialVersion?: (
    plan: MasterPlanItem,
    customLabel?: string,
    markAsBest?: boolean,
    baselinePlan?: MasterPlanItem | null,
    forceNewVersion?: boolean
  ) => LessonPlanVersion | void;
  onSaveMultipleOfficialVersions?: (plans: MasterPlanItem[]) => void;
  onLoadPlanVersion?: (planKey: string, versionId: string) => void;
  onToggleBestVersion?: (planKey: string, versionId: string) => void;
  onDeletePlanVersion?: (planKey: string, versionId: string) => void;
  onPruneOldVersions?: (targetPlanKey?: string, keepCount?: number) => void;
  onActiveWeekChange?: (w: number) => void;
  selectedBatchGrades?: GradeLevel[];
  onChangeBatchGrades?: (grades: GradeLevel[]) => void;
  singleGradeFocus?: boolean;
  onToggleMultiGradeMode?: () => void;
  userCustomTemplates?: UserCustomTemplate[];
  activeCustomTemplateId?: string | null;
  onSelectCustomTemplate?: (id: string | null) => void;
  onUpdateUserCustomTemplate?: (tpl: UserCustomTemplate) => void;
  onOpenImportModal?: () => void;
  images?: SgkImageItem[];
  showToast: (msg: string) => void;
  onUpdateMasterPlan?: (updated: MasterPlanItem) => void;
  onNavigateToLibrary?: () => void;
  onOpenGoogleDrive?: (bundle?: {
    week: number;
    title: string;
    plans: MasterPlanItem[];
    scheduleRows?: WeeklyMasterScheduleRow[];
    includeSchedule: boolean;
    settings: SchoolSettings;
    approvalDate?: string;
    dateRange?: string;
  }) => void;
  onNavigateToGenerator?: () => void;
  isGuest?: boolean;
  onRequireAuth?: (feature: string) => void;
  activeLayoutBlueprint?: CustomLayoutBlueprint | null;
  onClearActiveLayoutBlueprint?: () => void;
  onNavigateToTemplateLab?: () => void;
  onOpenWeeklyLibrary?: () => void;
  onOpenOerPlatformSearch?: () => void;
  onOpenRelaxLounge?: (tab?: 'audio' | 'video' | 'break') => void;
  semesterBundleTrigger?: { grade: GradeLevel; scope: SemesterExportScope; nonce: number } | null;
}

export const TabExportPrint: React.FC<TabExportPrintProps> = React.memo(({
  week: initialWeek,
  grade: initialGrade,
  lessonNum: initialLessonNum,
  topic: initialTopic,
  title: initialTitle,
  lessonRows,
  schoolSettings,
  onUpdateSchoolSettings,
  currentMasterPlan,
  allMasterPlans,
  onUpdateMasterPlanItem,
  planVersionStore = { versionsByPlanKey: {}, activeVersionIdByPlanKey: {} },
  versionRefreshNonce = 0,
  onAutoSaveDraftPlans,
  onSaveOfficialVersion,
  onSaveMultipleOfficialVersions,
  onLoadPlanVersion,
  onToggleBestVersion,
  onDeletePlanVersion,
  onPruneOldVersions,
  onActiveWeekChange,
  selectedBatchGrades: propBatchGrades,
  onChangeBatchGrades,
  singleGradeFocus = false,
  onToggleMultiGradeMode,
  userCustomTemplates = [],
  activeCustomTemplateId = null,
  onSelectCustomTemplate,
  onUpdateUserCustomTemplate,
  onOpenImportModal,
  images = [],
  showToast,
  onUpdateMasterPlan,
  onNavigateToLibrary,
  onOpenGoogleDrive,
  onNavigateToGenerator,
  isGuest = false,
  onRequireAuth,
  activeLayoutBlueprint = null,
  onClearActiveLayoutBlueprint,
  onNavigateToTemplateLab,
  onOpenWeeklyLibrary,
  onOpenOerPlatformSearch,
  semesterBundleTrigger = null
}) => {
  const { user: authUser, consumeWeekDownload, recordDownloadActivity } = useAuth();
  const { isEn, bi } = useLanguage();
  const { appConfig } = useAppConfig();

  // 1. Dynamic Week Selection (Weeks 1 to 35)
  const [selectedWeek, setSelectedWeek] = useState<number>(() => {
    return initialWeek || currentMasterPlan?.week || 9;
  });

  // Unlock respects Admin-configured Free Experience flags (current week / 4 consecutive weeks / all weeks) AND activated plan tier
  const weekQuota = getWeekQuotaStatus(authUser, selectedWeek);
  const isPaidDownloadUnlocked = canDownloadWeeklyPlan(authUser, selectedWeek, appConfig);
  const isSemesterDownloadUnlocked = canDownloadScopeByPlan(authUser, 'hk1', undefined, appConfig);
  const isConsecutiveWeeksFreeUnlocked = canDownloadScopeByPlan(authUser, 'weeks_4', selectedWeek, appConfig);

  // Always sync selectedWeek if teacher switches to Tab 6 from a different week in Tab 5
  useEffect(() => {
    if (initialWeek && initialWeek !== selectedWeek) {
      setSelectedWeek(initialWeek);
    }
  }, [initialWeek]);

  // Welcome greeting & 5-question quick feedback modal when entering Tab 6
  const [isWelcomeSurveyOpen, setIsWelcomeSurveyOpen] = useState<boolean>(false);
  useEffect(() => {
    if (!shouldAutoShowTab6WelcomeSurvey(authUser?.email)) return;
    const timer = window.setTimeout(() => {
      setIsWelcomeSurveyOpen(true);
    }, 700);
    return () => window.clearTimeout(timer);
  }, [authUser?.email]);

  // Mouse-draggable column widths (auto-persisted & synced with Tab 5, A4 Print & Word export)
  const scheduleCols = useResizableTableColumns('weeklySchedule');
  const lessonCols = useResizableTableColumns('lessonPlan');

  // Right floating + draggable tools panel (hidden by default; auto-tucked on right edge) & collapsible view/grade strip
  const [isRightToolsOpen, setIsRightToolsOpen] = useState<boolean>(false);
  const [interactiveSlideDeck, setInteractiveSlideDeck] = useState<ClassroomSlideDeck | null>(null);

  const setRightToolsOpen = (next: boolean) => {
    setIsRightToolsOpen(next);
  };

  const toggleRightTools = () => setRightToolsOpen(!isRightToolsOpen);

  const [isTopStripCollapsed, setIsTopStripCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('gdtc_tab6_top_strip_collapsed') === 'true';
    } catch {
      return false;
    }
  });

  const toggleTopStrip = () => {
    setIsTopStripCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('gdtc_tab6_top_strip_collapsed', String(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  // Calculate dynamic dates for current week (checks saved gdtc_dates_w{week} first)
  const [customDateRange, setCustomDateRange] = useState<string>(
    () => getResolvedDatesForWeek(selectedWeek).dateRange
  );
  const [customApprovalDate, setCustomApprovalDate] = useState<string>(
    () => getResolvedDatesForWeek(selectedWeek).approvalDate
  );

  // 2. Official 7-Column Master Timetable Schedule for Page 1 with local persistence
  const [weeklyScheduleRows, setWeeklyScheduleRows] = useState<WeeklyMasterScheduleRow[]>(() => {
    const w = initialWeek || currentMasterPlan?.week || 9;
    const expectedP1 = (w - 1) * 2 + 1;
    const expectedP2 = (w - 1) * 2 + 2;
    try {
      const saved = localStorage.getItem(`gdtc_schedule_w${w}`);
      if (saved) {
        const parsed = JSON.parse(saved);
        const hasValidPpctForWeek =
          Array.isArray(parsed) &&
          parsed.length > 0 &&
          parsed.every(
            (r: WeeklyMasterScheduleRow) =>
              Number(r.ppct) === expectedP1 || Number(r.ppct) === expectedP2
          );
        if (hasValidPpctForWeek) {
          const sanitized = parsed.map((r: WeeklyMasterScheduleRow) => {
            if (r.grade === 5 && r.lessonTitle?.toLowerCase().includes('thăng bằng')) {
              return {
                ...r,
                lessonTitle: r.lessonTitle.replace(/động tác thăng bằng,\s*/gi, '').replace(/thăng bằng,\s*/gi, '')
              };
            }
            return r;
          });
          return normalizeScheduleRowsForWeek(w, sanitized, loadGlobalScheduleMergeTemplate());
        }
      }
    } catch (e) {
      console.error(e);
    }
    const fallbackRows = w === 9 ? defaultWeek9Schedule : getDefaultWeeklySchedule(w);
    return normalizeScheduleRowsForWeek(w, fallbackRows, loadGlobalScheduleMergeTemplate());
  });

  // 2b. Weekly Schedule Cell/Row/Column Merge Regions (defaults to session-aware merged pattern across all 35 weeks & synced to Word/DOCX/Print)
  const [scheduleMerges, setScheduleMerges] = useState<ScheduleMergeRegion[]>(() => {
    const w = initialWeek || currentMasterPlan?.week || 9;
    return resolveScheduleMergesForWeek(w, weeklyScheduleRows, loadSavedScheduleColumns(w));
  });
  const [isScheduleMergeMode, setIsScheduleMergeMode] = useState<boolean>(false);
  const [mergeSelection, setMergeSelection] = useState<{
    startRow: number;
    startCol: number;
    endRow: number;
    endCol: number;
  } | null>(null);
  const [isDraggingMerge, setIsDraggingMerge] = useState<boolean>(false);
  const [autoMergeCols, setAutoMergeCols] = useState<Required<AutoMergeColumnOptions>>({
    ...DEFAULT_AUTO_MERGE_COLUMNS
  });
  const [showAutoMergeOptions, setShowAutoMergeOptions] = useState<boolean>(false);
  const [scheduleCellStyles, setScheduleCellStyles] = useState<ScheduleCellStyleMap>(() => {
    const w = initialWeek || currentMasterPlan?.week || 9;
    return loadSavedScheduleCellStyles(w);
  });
  const [scheduleColumns, setScheduleColumns] = useState<ScheduleColumnDef[]>(() => {
    const w = initialWeek || currentMasterPlan?.week || 9;
    return loadSavedScheduleColumns(w);
  });
  const [scheduleUndoStack, setScheduleUndoStack] = useState<
    Array<{
      rows: WeeklyMasterScheduleRow[];
      merges: ScheduleMergeRegion[];
      cellStyles: ScheduleCellStyleMap;
      columns: ScheduleColumnDef[];
    }>
  >([]);
  const [scheduleRedoStack, setScheduleRedoStack] = useState<
    Array<{
      rows: WeeklyMasterScheduleRow[];
      merges: ScheduleMergeRegion[];
      cellStyles: ScheduleCellStyleMap;
      columns: ScheduleColumnDef[];
    }>
  >([]);
  const [copiedScheduleCells, setCopiedScheduleCells] = useState<{
    rows: string[][];
    rowCount: number;
    colCount: number;
  } | null>(null);
  const lastScheduleTextSnapRef = useRef<number>(0);
  const [editorContextMenu, setEditorContextMenu] = useState<EditorContextMenuState>(null);

  // Upload Weekly Plan Modal State
  const [isUploadPlanModalOpen, setIsUploadPlanModalOpen] = useState<boolean>(false);
  const [pasteTableText, setPasteTableText] = useState<string>('');
  const [isParsingFile, setIsParsingFile] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // PPCT Manager Modal State
  const [isPpctManagerOpen, setIsPpctManagerOpen] = useState<boolean>(false);
  const [ppctList, setPpctList] = useState<PpctItem[]>(() => getStoredPpctData());
  const [customWeeklyThemes, setCustomWeeklyThemes] = useState<WeeklyIntegrationThemes | null>(() => {
    const w = initialWeek || currentMasterPlan?.week || 9;
    try {
      const saved = localStorage.getItem(`gdtc_themes_w${w}`);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error(e);
    }
    return null;
  });

  // Formation Diagram Picker State (supports inline at cursor and column attachments)
  const [isFormationPickerOpen, setIsFormationPickerOpen] = useState<boolean>(false);
  const [isGradeFormationStyleOpen, setIsGradeFormationStyleOpen] = useState<boolean>(false);
  const [gradeFormationStyles, setGradeFormationStyles] = useState<GradeFormationStyleMap>(() =>
    getGradeFormationStyles()
  );
  const [formationTarget, setFormationTarget] = useState<{
    planId: string;
    rowIndex: number;
    col?: 'content' | 'gv' | 'hs' | 'inline_content' | 'inline_gv' | 'inline_hs';
    cursorStart?: number;
    cursorEnd?: number;
  } | null>(null);

  // 1-Click Column 1 Image -> AI Analyze & Generate Practical Schoolyard Formation Diagram
  const [imageToFormationTarget, setImageToFormationTarget] = useState<{
    planId: string;
    rowIndex: number;
    image: SgkImageItem;
    rowContent: string;
    lessonTitle: string;
    grade: number;
  } | null>(null);

  const handleAnalyzeColumn1ImageForFormation = (
    plan: MasterPlanItem,
    rowIndex: number,
    imgUrl: string,
    imgTitle: string | undefined,
    folder: SgkImageItem['folder'],
    rowContent: string
  ) => {
    if (!imgUrl) return;
    const cleanTitle = (imgTitle || plan.title || 'Động tác tập luyện').trim();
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
    const refImg: SgkImageItem = {
      id: `col1_ref_${plan.id}_${rowIndex}_${Date.now()}`,
      title: cleanTitle,
      caption: rowContent.replace(/\s+/g, ' ').trim().slice(0, 140),
      grade: String(plan.grade),
      lessonTitle: plan.title,
      folder,
      category: mappedCategory,
      imgUrl,
      createdAt: Date.now()
    };
    setImageToFormationTarget({
      planId: plan.id,
      rowIndex,
      image: refImg,
      rowContent,
      lessonTitle: plan.title,
      grade: plan.grade
    });
  };

  const handleApplyAnalyzedFormationToHs = (
    planId: string,
    rowIndex: number,
    diag: FormationDiagram
  ) => {
    const newPlans = getEditablePlansList().map((p) => {
      if (p.id !== planId) return p;
      const newRows = [...p.rows];
      const targetRow = newRows[rowIndex];
      if (!targetRow) return p;
      const nextAttachment: DiagramAttachment = {
        id: `diag_ai_img_${Date.now()}`,
        url: diag.svgDataUrl,
        title: diag.name,
        userPinned: true
      };
      newRows[rowIndex] = {
        ...targetRow,
        hsImgUrl: nextAttachment.url,
        hsImgTitle: nextAttachment.title,
        hsImages: [nextAttachment],
        userEditedMedia: true,
        userClearedHsImages: false
      };
      return { ...p, rows: newRows };
    });
    recordHistory(newPlans);
    showToast(`✨ Đã cập nhật sơ đồ "${diag.name}" vào Cột 4 từ ảnh Cột Nội dung!`);
  };

  const handleOpenInlineFormationPicker = (
    planId: string,
    rowIndex: number,
    col: 'inline_content' | 'inline_gv' | 'inline_hs',
    cursorStart: number,
    cursorEnd: number
  ) => {
    setFormationTarget({
      planId,
      rowIndex,
      col,
      cursorStart,
      cursorEnd
    });
    setIsFormationPickerOpen(true);
  };

  const handleOpenFormationPicker = (
    planId: string,
    rowIndex: number,
    col?: 'content' | 'gv' | 'hs'
  ) => {
    setFormationTarget({
      planId,
      rowIndex,
      col: col || 'hs'
    });
    setIsFormationPickerOpen(true);
  };

  // Pending Auto-Draft Refs & Version Modal State
  const autoDraftTimerRef = useRef<number | null>(null);
  const pendingDraftPlansRef = useRef<MasterPlanItem[] | null>(null);
  const latestPlansRef = useRef<MasterPlanItem[]>([]);
  const onAutoSaveDraftPlansRef = useRef(onAutoSaveDraftPlans);
  onAutoSaveDraftPlansRef.current = onAutoSaveDraftPlans;
  const lastAppliedWeekRef = useRef<number | null>(null);
  const [isVersionModalOpen, setIsVersionModalOpen] = useState<boolean>(false);
  const [versionModalInitialKey, setVersionModalInitialKey] = useState<string>('');
  const [autoDraftStatus, setAutoDraftStatus] = useState<'idle' | 'saving' | 'saved'>('idle');

  const flushPendingDraft = () => {
    if (autoDraftTimerRef.current !== null) {
      window.clearTimeout(autoDraftTimerRef.current);
      autoDraftTimerRef.current = null;
    }
    if (isGuest) {
      pendingDraftPlansRef.current = null;
      return;
    }
    if (pendingDraftPlansRef.current && onAutoSaveDraftPlansRef.current) {
      const toSave = pendingDraftPlansRef.current;
      pendingDraftPlansRef.current = null;
      onAutoSaveDraftPlansRef.current(toSave);
      setAutoDraftStatus('saved');
    }
  };

  useEffect(() => {
    const handleBeforeUnload = () => {
      flushPendingDraft();
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      flushPendingDraft();
    };
  }, []);

  // Sync with prop when parent changes week (e.g. clicking 'TUẦN HIỆN HÀNH')
  useEffect(() => {
    if (initialWeek && initialWeek !== selectedWeek) {
      flushPendingDraft();
      setSelectedWeek(initialWeek);
    }
  }, [initialWeek]);

  // View mode
  const [viewMode, setViewMode] = useState<'all_grades' | 'grade_1' | 'grade_2' | 'grade_3' | 'grade_4' | 'grade_5' | 'single' | 'custom_template'>('all_grades');

  // Multi-grade checkboxes for merging selected grades into the weekly lesson plan bundle (synced with Tab 5)
  const [selectedBundleGrades, setSelectedBundleGrades] = useState<GradeLevel[]>(() => {
    if (propBatchGrades && propBatchGrades.length > 0) {
      return normalizeBatchGrades(propBatchGrades);
    }
    try {
      const saved = localStorage.getItem('gdtc_preview_bundle_grades_v2');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const valid = parsed
            .map((n) => Number(n))
            .filter((n): n is GradeLevel => [1, 2, 3, 4, 5].includes(n))
            .sort((a, b) => a - b);
          if (valid.length > 0) return Array.from(new Set(valid));
        }
      }
    } catch {}
    return [1, 3, 5];
  });
  const [includeScheduleInBundle, setIncludeScheduleInBundle] = useState<boolean>(true);
  const [isBatchEditorOpen, setIsBatchEditorOpen] = useState<boolean>(false);

  // Keep Tab 6 bundle grades synced whenever Tab 5 or Global Bar updates shared batch grades
  useEffect(() => {
    if (propBatchGrades && propBatchGrades.length > 0 && !isSameGradeSet(propBatchGrades, selectedBundleGrades)) {
      setSelectedBundleGrades(normalizeBatchGrades(propBatchGrades));
    }
  }, [propBatchGrades]);

  // In single-grade focus mode, ensure viewMode doesn't remain stuck on another grade's individual tab
  useEffect(() => {
    if (singleGradeFocus && viewMode.startsWith('grade_')) {
      setViewMode('all_grades');
    }
  }, [singleGradeFocus, viewMode]);

  useEffect(() => {
    try {
      localStorage.setItem('gdtc_preview_bundle_grades_v2', JSON.stringify(selectedBundleGrades));
    } catch {}
  }, [selectedBundleGrades]);

  const toggleBundleGrade = (gradeToToggle: GradeLevel) => {
    setViewMode('all_grades');
    setSelectedBundleGrades((prev) => {
      if (prev.includes(gradeToToggle)) {
        if (prev.length <= 1) {
          showToast('Cần giữ chọn ít nhất 1 khối lớp để hiển thị giáo án tuần.');
          return prev;
        }
        const next = prev.filter((g) => g !== gradeToToggle);
        onChangeBatchGrades?.(next);
        return next;
      }
      const next = [...prev, gradeToToggle].sort((a, b) => a - b);
      onChangeBatchGrades?.(next);
      return next;
    });
  };

  const applyBundleGradePreset = (grades: GradeLevel[]) => {
    const normalized = normalizeBatchGrades(grades);
    setViewMode('all_grades');
    setSelectedBundleGrades(normalized);
    onChangeBatchGrades?.(normalized);
  };

  const activeUserCustomTemplate = useMemo(
    () =>
      userCustomTemplates.find((t) => t.id === activeCustomTemplateId) ||
      userCustomTemplates[0] ||
      null,
    [userCustomTemplates, activeCustomTemplateId]
  );

  const [customPlanState, setCustomPlanState] = useState<MasterPlanItem | null>(() =>
    activeUserCustomTemplate ? customTemplateToMasterPlan(activeUserCustomTemplate) : null
  );

  useEffect(() => {
    if (activeUserCustomTemplate) {
      setCustomPlanState(customTemplateToMasterPlan(activeUserCustomTemplate));
    } else {
      setCustomPlanState(null);
      if (viewMode === 'custom_template') {
        setViewMode('all_grades');
      }
    }
  }, [activeUserCustomTemplate?.id, activeUserCustomTemplate?.updatedAt]);

  // Selected plan key for single mode (always snapped to selectedWeek's PPCT period)
  const [selectedPlanKey, setSelectedPlanKey] = useState<string>(() => {
    const g = ([1, 2, 3, 4, 5].includes(Number(currentMasterPlan?.grade))
      ? Number(currentMasterPlan?.grade)
      : 1) as GradeLevel;
    const p = resolvePpctPeriodForWeek(g, selectedWeek, currentMasterPlan?.lessonNum);
    return `k${g}_t${p}`;
  });

  // Edit Mode toggle
  const [isEditMode, setIsEditMode] = useState<boolean>(false);
  const [isHeaderEditorOpen, setIsHeaderEditorOpen] = useState<boolean>(false);
  const [isIntlStandardVi, setIsIntlStandardVi] = useIntlStandardViEnabled();

  useEffect(() => {
    if (isGuest) {
      setIsEditMode(false);
      setIsHeaderEditorOpen(false);
      if (viewMode === 'custom_template') {
        setViewMode('all_grades');
      }
    }
  }, [isGuest]);

  // Undo History Stack
  const [historyStack, setHistoryStack] = useState<MasterPlanItem[][]>([]);

  // Typography & Styling controls
  const [fontFamily, setFontFamily] = useState<'Times New Roman' | 'Arial' | 'Roboto' | 'Calibri'>('Times New Roman');
  const [fontSize, setFontSize] = useState<'11pt' | '12pt' | '13pt' | '14pt'>('12pt');
  const [imageHeight, setImageHeight] = useState<number>(120); // Chuẩn 120px tương ứng ảnh lớn sắc nét (~154x95pt Cột 1, ~134x89pt Cột 4) theo bản mẫu PDF thầy đã căn chỉnh
  const [showImageCaptions, setShowImageCaptions] = useState<boolean>(false); // Mặc định tắt ghi chú dưới hình theo chuẩn giáo án GDTC tiểu học
  const [isExportingWord, setIsExportingWord] = useState(false);
  const [isSgvModalOpen, setIsSgvModalOpen] = useState(false);

  // Local editable administrative settings (never overwrite empty strings with hardcoded names)
  const [localSettings, setLocalSettings] = useState<SchoolSettings>({
    ...schoolSettings,
    approverPrincipal: schoolSettings.approverPrincipal ?? '',
    approverHead: schoolSettings.approverHead ?? ''
  });

  useEffect(() => {
    setLocalSettings({
      ...schoolSettings,
      approverPrincipal: schoolSettings.approverPrincipal ?? '',
      approverHead: schoolSettings.approverHead ?? ''
    });
  }, [schoolSettings]);

  const updateEditableSchoolSettings = (patch: Partial<SchoolSettings>) => {
    setLocalSettings((prev) => {
      const next: SchoolSettings = { ...prev, ...patch };
      onUpdateSchoolSettings?.(next);
      return next;
    });
  };

  // Weekly integration theme (supports dynamic extraction from uploaded weekly plan)
  const weeklyThemes: WeeklyIntegrationThemes =
    customWeeklyThemes && customWeeklyThemes.week === selectedWeek
      ? customWeeklyThemes
    : getWeeklyIntegrationThemes(selectedWeek);

  // Multi-grade PPCT (Khối 1 - 5)
  const ppctG1 = getGradePpctInfo(1, selectedWeek);
  const ppctG2 = getGradePpctInfo(2, selectedWeek);
  const ppctG3 = getGradePpctInfo(3, selectedWeek);
  const ppctG4 = getGradePpctInfo(4, selectedWeek);
  const ppctG5 = getGradePpctInfo(5, selectedWeek);

  // Initialize all plans for the selected week
  const [plansByGrade, setPlansByGrade] = useState<MasterPlanItem[]>([]);
  latestPlansRef.current = plansByGrade;

  // Schedule auto-draft save whenever plans are modified in Tab 6
  const scheduleAutoDraftSave = (newPlans: MasterPlanItem[]) => {
    if (isGuest) return;
    latestPlansRef.current = newPlans;
    pendingDraftPlansRef.current = newPlans;
    setAutoDraftStatus('saving');
    if (autoDraftTimerRef.current !== null) {
      window.clearTimeout(autoDraftTimerRef.current);
    }
    autoDraftTimerRef.current = window.setTimeout(() => {
      autoDraftTimerRef.current = null;
      if (pendingDraftPlansRef.current && onAutoSaveDraftPlansRef.current) {
        const toSave = pendingDraftPlansRef.current;
        pendingDraftPlansRef.current = null;
        onAutoSaveDraftPlansRef.current(toSave);
        setAutoDraftStatus('saved');
      }
    }, 450);
  };

  // Push snapshot to history before modifications and auto-save draft
  const recordHistory = (newPlans: MasterPlanItem[]) => {
    if (
      viewMode === 'custom_template' &&
      customPlanState &&
      newPlans.length === 1 &&
      newPlans[0].id === customPlanState.id
    ) {
      const updatedCustom = normalizeMasterPlan(newPlans[0]);
      setCustomPlanState(updatedCustom);
      if (activeUserCustomTemplate && onUpdateUserCustomTemplate) {
        onUpdateUserCustomTemplate({
          ...activeUserCustomTemplate,
          title: updatedCustom.title,
          topic: updatedCustom.topic,
          grade: (updatedCustom.grade || 1) as GradeLevel,
          week: updatedCustom.week,
          lessonNum: updatedCustom.lessonNum,
          rows: updatedCustom.rows,
          specialCompetencies: {
            healthCare: updatedCustom.specialCompetencies?.healthCare || '',
            basicMovement: updatedCustom.specialCompetencies?.basicMovement || '',
            sportsCompetency: updatedCustom.specialCompetencies?.sportsCompetency || '',
            disabledStudents: updatedCustom.specialCompetencies?.disabledStudents || ''
          },
          generalCompetencies: {
            autonomy: updatedCustom.generalCompetencies?.autonomy || '',
            collaboration: updatedCustom.generalCompetencies?.collaboration || '',
            problemSolving: updatedCustom.generalCompetencies?.problemSolving || '',
            disabledStudents: updatedCustom.generalCompetencies?.disabledStudents || ''
          },
          qualities: {
            diligence: updatedCustom.qualities?.diligence || '',
            honesty: updatedCustom.qualities?.honesty || '',
            responsibility: updatedCustom.qualities?.responsibility || '',
            disabledStudents: updatedCustom.qualities?.disabledStudents || ''
          },
          locationEquipment: updatedCustom.locationEquipment,
          integrations: updatedCustom.integrations,
          updatedAt: Date.now()
        });
      }
      setAutoDraftStatus('saved');
      return;
    }
    setHistoryStack((prev) => [...prev.slice(-15), plansByGrade]);
    setPlansByGrade(newPlans);
    scheduleAutoDraftSave(newPlans);
  };

  const getEditablePlansList = (): MasterPlanItem[] =>
    viewMode === 'custom_template' && customPlanState ? [customPlanState] : plansByGrade;

  const handleUndo = () => {
    if (historyStack.length === 0) return;
    const previous = historyStack[historyStack.length - 1];
    setHistoryStack((prev) => prev.slice(0, prev.length - 1));
    setPlansByGrade(previous);
    scheduleAutoDraftSave(previous);
    showToast('Đã hoàn tác thao tác vừa rồi!');
  };

  // 1-Click: Split 3.1, 3.2, 3.3, 3.4 into dedicated rows and balance column heights with 100-120 words for GV
  const handleSplitAndBalanceAllPlans = () => {
    if (isGuest && onRequireAuth) {
      onRequireAuth('Tách 3.1, 3.2, 3.3 & cân bằng các ô giáo án');
      return;
    }
    const updatedPlans = plansByGrade.map((p) => {
      const rule = getCurriculumRule(p.grade as GradeLevel, p.lessonNum, selectedWeek);
      const balancedRows = createBalanced7LessonRows(
        p.grade as GradeLevel,
        p.title,
        images,
        rule.warmupGame,
        rule.practiceGame
      );
      return {
        ...p,
        rows: balancedRows
      };
    });
    recordHistory(updatedPlans);
    showToast('✨ Đã tách 3.1, 3.2, 3.3, 3.4 thành từng ô riêng, cân bằng Cột GV 100-120 từ và chuẩn khớp ảnh kỹ thuật 100%!');
  };

  // Audit Modal State & Authoritative Curriculum Check
  const [isAuditModalOpen, setIsAuditModalOpen] = useState<boolean>(false);

  // Compute curriculum audit across all grades (deferred so typing & taps never block the main thread)
  const deferredPlansForAudit = useDeferredValue(plansByGrade);
  const deferredScheduleForAudit = useDeferredValue(weeklyScheduleRows);
  const auditReport: AuditReport = useMemo(() => {
    return auditCurriculumSync(deferredPlansForAudit, deferredScheduleForAudit, selectedWeek);
  }, [deferredPlansForAudit, deferredScheduleForAudit, selectedWeek]);

  // 1-Click: Automatically synchronize curriculum, lesson titles, movements, games, and disabled students accommodations
  const handleAutoSyncAllCurriculum = () => {
    if (isGuest && onRequireAuth) {
      onRequireAuth('Đồng bộ 100% chuẩn SGK cả 5 khối');
      return;
    }
    const result = autoSyncCurriculumAndPlans(plansByGrade, weeklyScheduleRows, selectedWeek, images);
    setWeeklyScheduleRows(result.updatedScheduleRows);
    recordHistory(result.updatedPlans);
    showToast('✨ Đã đồng bộ 100% Tên bài TKB & Giáo án, Động tác Cột 1, Trò chơi và Năng lực giảm tải cho HS khuyết tật chuẩn SGK!');
  };

  // Apply parsed weekly plan & extract cross-curricular integrations to all 3 grade plans
  const applyParsedWeeklySchedule = (
    rows: WeeklyMasterScheduleRow[],
    parsedWeek?: number,
    parsedDateRange?: string,
    rawTextOrHtml: string = ''
  ) => {
    const targetWeek = parsedWeek || selectedWeek;
    if (parsedWeek) {
      setSelectedWeek(parsedWeek);
      onActiveWeekChange?.(parsedWeek);
    }
    if (parsedDateRange) setCustomDateRange(parsedDateRange);
    setWeeklyScheduleRows(rows);

    // 1. Persist schedule rows and dates to IndexedDB & quota-safe localStorage
    setAppStateDB(`gdtc_schedule_w${targetWeek}`, rows);
    safeLocalStorageSet(`gdtc_schedule_w${targetWeek}`, JSON.stringify(rows));
    if (parsedDateRange) {
      safeLocalStorageSet(
        `gdtc_dates_w${targetWeek}`,
        JSON.stringify({ dateRange: parsedDateRange, approvalDate: customApprovalDate })
      );
    }

    // 2. Extract integration themes (QPAN, Môi trường, Năng lực số 3.1TC1a/4.1TC1a/6.1TC2a)
    const extracted = extractIntegrationFromPlan(rawTextOrHtml, targetWeek, rows);
    const baseTheme = getWeeklyIntegrationThemes(targetWeek);
    const mergedTheme: WeeklyIntegrationThemes = {
      ...baseTheme,
      ...extracted,
      week: targetWeek
    };
    setCustomWeeklyThemes(mergedTheme);
    setAppStateDB(`gdtc_themes_w${targetWeek}`, mergedTheme);
    safeLocalStorageSet(`gdtc_themes_w${targetWeek}`, JSON.stringify(mergedTheme));

    // 3. Propagate specific integration themes and titles into plansByGrade for all grades
    if (targetWeek === selectedWeek && plansByGrade.length > 0) {
      const updated = plansByGrade.map((plan) => {
        const matchingRow = rows.find((r) => r.grade === plan.grade && r.ppct === plan.lessonNum);
        const nextTitle = matchingRow?.lessonTitle || plan.title;
        const officialInteg = buildMasterPlanIntegrationsFromAddress(plan.grade, targetWeek, plan.lessonNum, nextTitle);
        const existingInteg = {
          ...officialInteg,
          ...(plan.integrations || {})
        };

        const rowIntegText = matchingRow?.integrationNotes || '';
        const cleanRowInteg = rowIntegText.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

        let nextAddressLabel = officialInteg.addressLabel;
        let nextAddressContent = officialInteg.addressContent;

        if (cleanRowInteg) {
          const splitMatch = cleanRowInteg.replace(/^[-•+]\s*/, '').match(/^([^:]{2,70}):\s*(.+)$/);
          if (splitMatch) {
            nextAddressLabel = splitMatch[1].trim();
            nextAddressContent = splitMatch[2].trim();
          } else {
            nextAddressContent = cleanRowInteg;
          }
        }

        const codeMatch =
          cleanRowInteg.match(/(?:mã\s*)?([1-6]\.\d+(?:TC\w+)?(?:\s*\/\s*[1-6]\.\d+(?:TC\w+)?)?)/i) ||
          mergedTheme.digitalTheme?.match(/[1-6]\.\d+(?:TC\w+)?/i);
        const code = codeMatch
          ? (codeMatch[1] || codeMatch[0]).toUpperCase().startsWith('MÃ')
            ? codeMatch[1] || codeMatch[0]
            : `Mã ${codeMatch[1] || codeMatch[0]}`
          : officialInteg.digitalSkill;

        let digitalDesc = officialInteg.digitalDescription;
        if (/học liệu|ai|thiết bị số|phần mềm|quan sát|video|nls|năng lực số/i.test(cleanRowInteg)) {
          digitalDesc = nextAddressContent;
        }

        let envDesc = officialInteg.environmentalEducation;
        if (/môi trường|sân tập|xanh|sạch|đẹp|rác|bvmt/i.test(cleanRowInteg)) {
          envDesc = nextAddressContent;
        }

        let lifeSkillsDesc = officialInteg.lifeSkills;
        if (/qpan|quốc phòng|kỷ luật|tác phong|kns|kỹ năng sống|quyền trẻ em|an toàn giao thông|atgt/i.test(cleanRowInteg)) {
          lifeSkillsDesc = nextAddressContent;
        }

        const updatedPlan: MasterPlanItem = {
          ...plan,
          title: nextTitle,
          dateRange: parsedDateRange || customDateRange || plan.dateRange,
          rows: applyOfficialIntegrationsToLessonRows(plan.rows, plan.grade, targetWeek, plan.lessonNum, nextTitle),
          integrations: {
            ...existingInteg,
            addressLabel: nextAddressLabel,
            addressContent: nextAddressContent,
            domains: officialInteg.domains,
            digitalSkill: code,
            digitalDescription: digitalDesc,
            qpan: officialInteg.qpan,
            childRights: officialInteg.childRights,
            trafficSafety: officialInteg.trafficSafety,
            lifeSkills: lifeSkillsDesc,
            environmentalEducation: envDesc
          }
        };

        if (onUpdateMasterPlanItem) {
          onUpdateMasterPlanItem(`k${plan.grade}_t${plan.lessonNum}`, updatedPlan);
          onUpdateMasterPlanItem(`k${plan.grade}_t${plan.lessonNum}_w${targetWeek}`, updatedPlan);
        }

        return updatedPlan;
      });

      recordHistory(updated);
    }

    setIsUploadPlanModalOpen(false);
    setPasteTableText('');
    showToast(
      `✅ Đã nạp ${rows.length} tiết giảng dạy Tuần ${targetWeek} và tự động trích xuất nội dung tích hợp (QPAN, Năng lực số, Môi trường) vào toàn bộ giáo án 5 khối!`
    );
  };

  // Upload Word (.docx) or Text file of weekly timetable
  const handleUploadWeeklyFile = async (file: File) => {
    setIsParsingFile(true);
    try {
      const fileName = file.name.toLowerCase();
      let content = '';

      if (fileName.endsWith('.docx')) {
        const arrayBuffer = await file.arrayBuffer();
        const mammothMod: any = await import('mammoth');
        const mammoth = mammothMod.default || mammothMod;
        const result = await mammoth.convertToHtml({ arrayBuffer });
        content = result.value;
      } else {
        content = await file.text();
      }

      const parsed = parseUploadedWeeklyPlanTable(content);
      if (parsed.rows && parsed.rows.length > 0) {
        applyParsedWeeklySchedule(parsed.rows, parsed.week, parsed.dateRange, content);
      } else {
        showToast('⚠️ Không tìm thấy bảng thời khóa biểu trong file. Vui lòng dán trực tiếp bảng từ Word/Excel.');
      }
    } catch (err: any) {
      console.error(err);
      showToast('Lỗi đọc file: ' + (err.message || 'Chưa nhận diện được bảng'));
    } finally {
      setIsParsingFile(false);
    }
  };

  // Sync schedule with official PPCT
  const handleSyncScheduleWithPpct = (syncedRows: WeeklyMasterScheduleRow[]) => {
    setWeeklyScheduleRows(syncedRows);
    const updated = plansByGrade.map((p) => {
      const match = syncedRows.find((r) => r.grade === p.grade && r.ppct === p.lessonNum);
      if (match) {
        return {
          ...p,
          title: match.lessonTitle,
          rows: buildOfficialLessonRows(p.grade as GradeLevel, p.lessonNum, p.topic, match.lessonTitle)
        };
      }
      return p;
    });
    recordHistory(updated);
  };


  // Builds compact 7-8 row lesson plans calibrated for ~27-28 A4 pages across a 6-lesson weekly bundle
  const buildOfficialLessonRows = (
    gradeVal: GradeLevel,
    pNum: number,
    _topicName: string,
    titleName: string,
    warmupGame?: string,
    practiceGame?: string,
    weekVal?: number
  ): LessonRow[] => {
    return createBalanced7LessonRows(gradeVal, titleName, images, warmupGame, practiceGame, weekVal, pNum);
  };

  // Build factory/SGK baseline plan for a specific (grade, lessonNum, week) slot (shared resolver)
  const buildBaselinePlanForSlot = (
    g: GradeLevel,
    pNum: number,
    fallbackKey: string,
    overrides?: {
      week?: number;
      scheduleRows?: WeeklyMasterScheduleRow[];
      dateRange?: string;
      approvalDate?: string;
      themes?: WeeklyIntegrationThemes | null;
    }
  ): MasterPlanItem => {
    return buildBaselinePlanForSlotShared(g, pNum, fallbackKey, {
      week: overrides?.week ?? selectedWeek,
      planVersionStore,
      allMasterPlans,
      images,
      schoolSettings: localSettings,
      ppctList,
      scheduleRows: overrides?.scheduleRows ?? weeklyScheduleRows,
      dateRange: overrides?.dateRange ?? customDateRange,
      approvalDate: overrides?.approvalDate ?? customApprovalDate,
      themes: overrides?.themes !== undefined ? overrides.themes : customWeeklyThemes
    });
  };

  // Resolve a grade's master plan: ALWAYS prioritize the user's last edited / active version in planVersionStore!
  const resolvePlan = (
    g: GradeLevel,
    pNum: number,
    fallbackKey: string,
    overrides?: {
      week?: number;
      scheduleRows?: WeeklyMasterScheduleRow[];
      dateRange?: string;
      approvalDate?: string;
      themes?: WeeklyIntegrationThemes | null;
    }
  ): MasterPlanItem => {
    return resolveWeekSlotPlanShared(g, pNum, fallbackKey, {
      week: overrides?.week ?? selectedWeek,
      planVersionStore,
      allMasterPlans,
      images,
      schoolSettings: localSettings,
      ppctList,
      scheduleRows: overrides?.scheduleRows ?? weeklyScheduleRows,
      dateRange: overrides?.dateRange ?? customDateRange,
      approvalDate: overrides?.approvalDate ?? customApprovalDate,
      themes: overrides?.themes !== undefined ? overrides.themes : customWeeklyThemes
    });
  };

  // Load week schedule/dates/themes & build plans when selectedWeek or versionRefreshNonce changes
  // IMPORTANT: Never depends on currentMasterPlan/lessonRows/weeklyScheduleRows so saving in Tab 6 NEVER resets edits!
  useEffect(() => {
    let cancelled = false;
    const weekChanged = lastAppliedWeekRef.current !== selectedWeek;
    lastAppliedWeekRef.current = selectedWeek;

    let resolvedDateRange = customDateRange;
    let resolvedApprovalDate = customApprovalDate;
    let resolvedSchedule = weeklyScheduleRows;
    let resolvedThemes = customWeeklyThemes;

    if (weekChanged) {
      const savedDates = localStorage.getItem(`gdtc_dates_w${selectedWeek}`);
      if (savedDates) {
        try {
          const parsed = JSON.parse(savedDates);
          if (parsed.dateRange) resolvedDateRange = parsed.dateRange;
          if (parsed.approvalDate) resolvedApprovalDate = stripLocationFromApprovalDate(parsed.approvalDate);
        } catch (e) {
          console.error(e);
        }
      } else {
        const updated = getWeekDateInfo(selectedWeek);
        if (selectedWeek === 9) {
          resolvedDateRange = 'Từ ngày 02-06 tháng 11 năm 2026';
          resolvedApprovalDate = 'Ngày 06 tháng 11 năm 2026';
        } else {
          resolvedDateRange = updated.dateRangeText;
          resolvedApprovalDate = updated.approvalDateText;
        }
      }
      setCustomDateRange(resolvedDateRange);
      setCustomApprovalDate(stripLocationFromApprovalDate(resolvedApprovalDate));

      const activeGlobalTpl = loadGlobalScheduleMergeTemplate();
      try {
        const expectedP1 = (selectedWeek - 1) * 2 + 1;
        const expectedP2 = (selectedWeek - 1) * 2 + 2;
        const savedSchedule = localStorage.getItem(`gdtc_schedule_w${selectedWeek}`);
        if (savedSchedule) {
          const parsed = JSON.parse(savedSchedule);
          const hasValidPpctForWeek =
            Array.isArray(parsed) &&
            parsed.length > 0 &&
            parsed.every(
              (r: WeeklyMasterScheduleRow) =>
                Number(r.ppct) === expectedP1 || Number(r.ppct) === expectedP2
            );
          if (hasValidPpctForWeek) {
            const sanitized = parsed.map((r: WeeklyMasterScheduleRow) => {
              if (r.grade === 5 && r.lessonTitle?.toLowerCase().includes('thăng bằng')) {
                return {
                  ...r,
                  lessonTitle: r.lessonTitle.replace(/động tác thăng bằng,\s*/gi, '').replace(/thăng bằng,\s*/gi, '')
                };
              }
              return r;
            });
            resolvedSchedule = normalizeScheduleRowsForWeek(selectedWeek, sanitized, activeGlobalTpl);
          } else {
            resolvedSchedule = normalizeScheduleRowsForWeek(
              selectedWeek,
              selectedWeek === 9 ? defaultWeek9Schedule : getDefaultWeeklySchedule(selectedWeek),
              activeGlobalTpl
            );
          }
        } else {
          resolvedSchedule = normalizeScheduleRowsForWeek(
            selectedWeek,
            selectedWeek === 9 ? defaultWeek9Schedule : getDefaultWeeklySchedule(selectedWeek),
            activeGlobalTpl
          );
        }
      } catch (e) {
        resolvedSchedule = normalizeScheduleRowsForWeek(
          selectedWeek,
          selectedWeek === 9 ? defaultWeek9Schedule : getDefaultWeeklySchedule(selectedWeek),
          activeGlobalTpl
        );
      }
      const resolvedCols = loadSavedScheduleColumns(selectedWeek);
      setWeeklyScheduleRows(resolvedSchedule);
      setScheduleColumns(resolvedCols);
      setScheduleMerges(resolveScheduleMergesForWeek(selectedWeek, resolvedSchedule, resolvedCols));
      setScheduleCellStyles(loadSavedScheduleCellStyles(selectedWeek));
      setScheduleUndoStack([]);
      setScheduleRedoStack([]);
      setMergeSelection(null);
      setEditorContextMenu(null);
      const targetWeekForHydration = selectedWeek;
      const scheduleRowIdSet = new Set(resolvedSchedule.map((r) => r.id));
      hydrateScheduleMergesFromDB(targetWeekForHydration)
        .then((dbMerges) => {
          if (cancelled) return;
          if (dbMerges !== null) {
            const validDbMerges =
              dbMerges.length === 0
                ? []
                : dbMerges.filter((m) => m.rowIds.some((id) => scheduleRowIdSet.has(id)));
            if (dbMerges.length === 0 || validDbMerges.length > 0) {
              setScheduleMerges(validDbMerges);
              return;
            }
          }
          if (!hasSavedScheduleMerges(targetWeekForHydration)) {
            hydrateGlobalScheduleMergeTemplateFromDB()
              .then((dbTpl) => {
                if (cancelled || !dbTpl) return;
                const reordered = normalizeScheduleRowsForWeek(
                  targetWeekForHydration,
                  resolvedSchedule,
                  dbTpl
                );
                setWeeklyScheduleRows(reordered);
                setScheduleMerges(
                  resolveScheduleMergesForWeek(targetWeekForHydration, reordered, resolvedCols)
                );
              })
              .catch(() => {});
          }
        })
        .catch(() => {});
      hydrateScheduleCellStylesFromDB(targetWeekForHydration)
        .then((dbStyles) => {
          if (cancelled) return;
          if (Object.keys(dbStyles).length > 0) {
            setScheduleCellStyles((prev) => (Object.keys(prev).length === 0 ? dbStyles : prev));
          }
        })
        .catch(() => {});
      hydrateScheduleColumnsFromDB(targetWeekForHydration)
        .then((dbCols) => {
          if (cancelled) return;
          if (hasCustomScheduleColumns(dbCols)) {
            setScheduleColumns((prev) => (!hasCustomScheduleColumns(prev) ? dbCols : prev));
          }
        })
        .catch(() => {});

      try {
        const savedThemes = localStorage.getItem(`gdtc_themes_w${selectedWeek}`);
        resolvedThemes = savedThemes ? JSON.parse(savedThemes) : null;
      } catch (e) {
        resolvedThemes = null;
      }
      setCustomWeeklyThemes(resolvedThemes);

      // Auto-jump selectedPlanKey (used in Xem Tiết Lẻ) to the new week's exact PPCT period!
      setSelectedPlanKey((prevKey) => {
        const m = prevKey.match(/^k([1-5])_t(\d+)$/);
        const gNum = (m ? Number(m[1]) : selectedBundleGrades[0] || 1) as GradeLevel;
        const prevP = m ? Number(m[2]) : undefined;
        const nextP = resolvePpctPeriodForWeek(gNum, selectedWeek, prevP);
        return `k${gNum}_t${nextP}`;
      });
    }

    const overrides = {
      week: selectedWeek,
      scheduleRows: resolvedSchedule,
      dateRange: resolvedDateRange,
      approvalDate: resolvedApprovalDate,
      themes: resolvedThemes
    };

    const list: MasterPlanItem[] = [
      resolvePlan(1, ppctG1.periods[0], 'k1_t15', overrides),
      resolvePlan(1, ppctG1.periods[1], 'k1_t16', overrides),
      resolvePlan(2, ppctG2.periods[0], 'k2_t15', overrides),
      resolvePlan(2, ppctG2.periods[1], 'k2_t16', overrides),
      resolvePlan(3, ppctG3.periods[0], 'k3_t15', overrides),
      resolvePlan(3, ppctG3.periods[1], 'k3_t16', overrides),
      resolvePlan(4, ppctG4.periods[0], 'k4_t15', overrides),
      resolvePlan(4, ppctG4.periods[1], 'k4_t16', overrides),
      resolvePlan(5, ppctG5.periods[0], 'k5_t15', overrides),
      resolvePlan(5, ppctG5.periods[1], 'k5_t16', overrides),
    ];

    setPlansByGrade(list);
    latestPlansRef.current = list;
    return () => {
      cancelled = true;
    };
  }, [selectedWeek, versionRefreshNonce]);

  const [bindingRevision, setBindingRevision] = useState(0);
  useEffect(() => {
    const onBindingsChanged = () => setBindingRevision((r) => r + 1);
    window.addEventListener(ASSET_BINDINGS_EVENT, onBindingsChanged);
    return () => window.removeEventListener(ASSET_BINDINGS_EVENT, onBindingsChanged);
  }, []);

  // Non-destructive auto-hydration whenever the image library finishes loading from IndexedDB (e.g. 50 -> 273+ images)
  // or when new photos/bindings are updated: fills empty Column 1 slots & clears cross-domain leaks without touching user edits.
  useEffect(() => {
    if (!images || images.length === 0) return;

    setPlansByGrade((prevPlans) => {
      if (!prevPlans || prevPlans.length === 0) return prevPlans;
      let anyPlanChanged = false;

      const updatedPlans = prevPlans.map((plan) => {
        // NEVER overwrite or re-inject images into plans that already have a teacher-edited/saved version in planVersionStore
        const existingUserVer = getPreferredVersionForPlan(
          planVersionStore,
          plan.week,
          plan.grade,
          plan.lessonNum
        );
        if (
          existingUserVer &&
          (existingUserVer.sourceTab === 'tab-generator' ||
            existingUserVer.sourceTab === 'tab-export' ||
            existingUserVer.status !== 'draft')
        ) {
          return plan;
        }

        const g = plan.grade;
        const titleStr = plan.title || '';
        const topicStr = plan.topic || '';
        const isAssessmentPlan =
          titleStr.toLowerCase().includes('kiểm tra') ||
          titleStr.toLowerCase().includes('đánh giá');

        const warmupRow = plan.rows.find((r) => r.content?.includes('1.3'));
        const practiceRow = plan.rows.find(
          (r) =>
            r.content?.includes('3.5') ||
            (r.content?.includes('3.4') && r.content.toLowerCase().includes('trò chơi'))
        );
        const warmupGameHint = warmupRow ? extractGameNameFromRowText(warmupRow.content || '') : '';
        const practiceGameHint = practiceRow ? extractGameNameFromRowText(practiceRow.content || '') : '';

        const slotAssets = resolveLessonSlotAssets(
          g,
          titleStr,
          topicStr,
          images,
          warmupGameHint || undefined,
          practiceGameHint || undefined
        );
        const strippedRows = stripFabricatedGameRows(plan.rows);
        const isGranular = strippedRows.length >= 9;
        let planChanged = strippedRows.length !== plan.rows.length;

        const nextRows = strippedRows.map((origRow, rIdx) => {
          // Strictly skip rows the teacher has manually edited or cleared
          if (origRow.userEditedMedia || origRow.userClearedContentImages) {
            return origRow;
          }
          const cleaned = sanitizeRowColumn1Media(origRow, g, titleStr);
          if (
            cleaned.contentImgUrl !== origRow.contentImgUrl ||
            (cleaned.contentImages?.length || 0) !== (origRow.contentImages?.length || 0)
          ) {
            planChanged = true;
          }

          const alreadyHasMedia =
            Boolean(cleaned.contentImgUrl) ||
            Boolean(cleaned.contentImages && cleaned.contentImages.length > 0) ||
            hasInlineMedia(cleaned.content);
          if (alreadyHasMedia) return cleaned;

          const rLower = (cleaned.content || '').toLowerCase();
          const isPureNhanLop =
            (rLower.includes('1.1.') || rLower.includes('nhận lớp')) &&
            !rLower.includes('1.2.') &&
            !rLower.includes('1.3.');
          if (isPureNhanLop) return cleaned;

          const isFitnessRow = isFitnessRowContent(rLower);
          if (isFitnessRow) return cleaned;
          const isCompete34 =
            !isFitnessRow &&
            !cleaned.content.includes('3.5') &&
            !rLower.includes('trò chơi') &&
            (cleaned.content.includes('3.4.') || rLower.includes('thi đua') || rLower.includes('trình diễn'));
          const isWarmupGame =
            !isFitnessRow &&
            (cleaned.content.includes('1.3') ||
              (rLower.includes('trò chơi') && rLower.includes('khởi động')));
          const isKhoiDongChung =
            !isFitnessRow &&
            !isWarmupGame &&
            (cleaned.content.includes('1.2.') || (rLower.includes('khởi động') && !cleaned.content.includes('1.1.')));
          const isMovement =
            !isFitnessRow &&
            (cleaned.content.includes('2.1') ||
              rLower.includes('khám phá') ||
              rLower.includes('kỹ thuật mới') ||
              (!isGranular && rIdx === 1));
          const isPracticeGame =
            !isFitnessRow &&
            !isCompete34 &&
            (cleaned.content.includes('3.5') ||
              (cleaned.content.includes('3.4') && rLower.includes('trò chơi')) ||
              (rLower.includes('trò chơi') && rLower.includes('vận động')));
          const isPracticeSubRow =
            !isFitnessRow &&
            !isPracticeGame &&
            (cleaned.content.includes('3.1.') ||
              cleaned.content.includes('3.2.') ||
              cleaned.content.includes('3.3.') ||
              cleaned.content.includes('3.4.'));
          const isPureCooldown =
            (cleaned.content.includes('4.1') || rLower.includes('hồi tĩnh')) &&
            !cleaned.content.includes('4.2');
          const isPureDismissal =
            (cleaned.content.includes('4.3') || rLower.includes('nhận xét') || rLower.includes('xuống lớp')) &&
            !cleaned.content.includes('4.2');
          const isVanDung =
            !isPureCooldown &&
            !isPureDismissal &&
            (cleaned.content.includes('4.2') || /vận dụng\s*:/.test(rLower));

          if (isKhoiDongChung && slotAssets.khoiDongImg?.url) {
            planChanged = true;
            return {
              ...cleaned,
              contentImgUrl: slotAssets.khoiDongImg.url,
              contentImgTitle: slotAssets.khoiDongImg.title,
              contentImages: [{ id: `auto_kdc_${rIdx}`, url: slotAssets.khoiDongImg.url, title: slotAssets.khoiDongImg.title }]
            };
          }
          if (isWarmupGame && slotAssets.warmupGameImg?.url) {
            planChanged = true;
            return {
              ...cleaned,
              contentImgUrl: slotAssets.warmupGameImg.url,
              contentImgTitle: slotAssets.warmupGameImg.title,
              contentImages: [{ id: `auto_wg_${rIdx}`, url: slotAssets.warmupGameImg.url, title: slotAssets.warmupGameImg.title }]
            };
          }
          if (isMovement && !isAssessmentPlan && slotAssets.movementDetails?.imgUrl) {
            planChanged = true;
            const mov = slotAssets.movementDetails;
            return {
              ...cleaned,
              contentImgUrl: mov.imgUrl,
              contentImgTitle: mov.imgTitle,
              contentImages:
                mov.allImages && mov.allImages.length > 0
                  ? mov.allImages
                  : [{ id: `auto_mv_${rIdx}`, url: mov.imgUrl, title: mov.imgTitle }]
            };
          }
          if (isPracticeSubRow) {
            if (cleaned.content.includes('3.3.') || rLower.includes('cặp đôi')) {
              return cleaned;
            }
            const isThiDuaRow = rLower.includes('thi đua') || rLower.includes('trình diễn');
            const targetLtImg = cleaned.content.includes('3.1.')
              ? slotAssets.luyenTapBySlot.dongLoat || (!isGranular ? slotAssets.luyenTapImg : null)
              : cleaned.content.includes('3.2.')
              ? slotAssets.luyenTapBySlot.toNhom || slotAssets.luyenTapImg
              : cleaned.content.includes('3.4.') && !isThiDuaRow
              ? slotAssets.luyenTapBySlot.caNhan
              : null;
            if (targetLtImg?.url) {
              planChanged = true;
              return {
                ...cleaned,
                contentImgUrl: targetLtImg.url,
                contentImgTitle: targetLtImg.title,
                contentImages: [{ id: `auto_lt_${rIdx}`, url: targetLtImg.url, title: targetLtImg.title }]
              };
            }
          }
          if (isPracticeGame && slotAssets.practiceGameImg?.url) {
            planChanged = true;
            return {
              ...cleaned,
              contentImgUrl: slotAssets.practiceGameImg.url,
              contentImgTitle: slotAssets.practiceGameImg.title,
              contentImages: [{ id: `auto_pg_${rIdx}`, url: slotAssets.practiceGameImg.url, title: slotAssets.practiceGameImg.title }]
            };
          }
          if (isVanDung && slotAssets.vanDungImg?.url) {
            planChanged = true;
            return {
              ...cleaned,
              contentImgUrl: slotAssets.vanDungImg.url,
              contentImgTitle: slotAssets.vanDungImg.title,
              contentImages: [{ id: `auto_vd_${rIdx}`, url: slotAssets.vanDungImg.url, title: slotAssets.vanDungImg.title }]
            };
          }

          return cleaned;
        });

        if (planChanged) {
          anyPlanChanged = true;
          return { ...plan, rows: nextRows };
        }
        return plan;
      });

      if (!anyPlanChanged) return prevPlans;
      latestPlansRef.current = updatedPlans;
      return updatedPlans;
    });
  }, [images, bindingRevision]);

  // Editable row handler
  const handlePlanRowChange = (planId: string, rowIndex: number, field: keyof LessonRow, value: any) => {
    const newPlans = getEditablePlansList().map((p) => {
      if (p.id !== planId) return p;
      const newRows = [...p.rows];
      const sanitizedVal = typeof value === 'string' ? sanitizeInlineImageTagsInText(value) : value;
      newRows[rowIndex] = { ...newRows[rowIndex], [field]: sanitizedVal };
      return { ...p, rows: newRows };
    });
    recordHistory(newPlans);
  };

  // Editable section handler (Yêu cầu cần đạt, Chiến lược 6C, Địa điểm...)
  const handlePlanSectionChange = (
    planId: string,
    section: 'specialCompetencies' | 'generalCompetencies' | 'qualities' | 'integrations' | 'strategy6C' | 'locationEquipment',
    subField: string,
    value: string
  ) => {
    const newPlans = getEditablePlansList().map((p) => {
      if (p.id !== planId) return p;
      const baseSection =
        section === 'strategy6C' && !p.strategy6C
          ? buildLessonStrategy6C({
              grade: p.grade,
              week: p.week,
              lessonNum: p.lessonNum,
              title: p.title,
              topic: p.topic,
              rows: p.rows
            })
          : (p[section] as any);
      return {
        ...p,
        [section]: {
          ...baseSection,
          [subField]: value
        }
      };
    });
    recordHistory(newPlans);
  };

  // 1-Click reset plan integration section & auto-place into Table III activity rows from the official Grade/Week/Lesson table
  const handleResetPlanIntegrationToOfficial = (planId: string, alsoInjectIntoTable = true) => {
    let placedSlotsLabel = '';
    const newPlans = getEditablePlansList().map((p) => {
      if (p.id !== planId) return p;
      const official = buildMasterPlanIntegrationsFromAddress(p.grade, p.week, p.lessonNum, p.title);
      const placements = getLessonActivityIntegrationPlacements(p.grade, p.week, p.lessonNum, p.title);
      placedSlotsLabel = Array.from(new Set(placements.map((item) => item.slotShortLabel))).join(', ');
      return {
        ...p,
        rows: alsoInjectIntoTable
          ? applyOfficialIntegrationsToLessonRows(p.rows, p.grade, p.week, p.lessonNum, p.title)
          : p.rows,
        integrations: {
          addressLabel: official.addressLabel,
          addressContent: official.addressContent,
          domains: official.domains,
          digitalSkill: official.digitalSkill,
          digitalDescription: official.digitalDescription,
          qpan: official.qpan,
          childRights: official.childRights,
          trafficSafety: official.trafficSafety,
          lifeSkills: official.lifeSkills,
          environmentalEducation: official.environmentalEducation
        }
      };
    });
    recordHistory(newPlans);
    showToast(
      alsoInjectIntoTable
        ? `✅ Đã nạp địa chỉ tích hợp chuẩn và tự động chèn vào đúng các hoạt động (${placedSlotsLabel}) của bảng III!`
        : '✅ Đã nạp lại địa chỉ tích hợp chuẩn theo đúng Khối / Tuần / Bài học!'
    );
  };

  // Synchronize weekly date range across Page 1 header, all 5 grades, and local persistence
  const syncWeeklyDateRange = (nextDateRange: string) => {
    setCustomDateRange(nextDateRange);
    safeLocalStorageSet(
      `gdtc_dates_w${selectedWeek}`,
      JSON.stringify({
        dateRange: nextDateRange,
        approvalDate: customApprovalDate
      })
    );
    const currentList = getEditablePlansList();
    if (currentList.length > 0) {
      const synced = currentList.map((p) => ({
        ...p,
        dateRange: nextDateRange
      }));
      recordHistory(synced);
    }
  };

  const syncWeeklyApprovalDate = (nextApprovalDate: string) => {
    setCustomApprovalDate(nextApprovalDate);
    const cleanApproval = stripLocationFromApprovalDate(nextApprovalDate);
    safeLocalStorageSet(
      `gdtc_dates_w${selectedWeek}`,
      JSON.stringify({
        dateRange: customDateRange,
        approvalDate: cleanApproval
      })
    );
    const currentList = getEditablePlansList();
    if (currentList.length > 0) {
      const synced = currentList.map((p) => ({
        ...p,
        signatures: {
          ...p.signatures,
          locationDate: cleanApproval || p.signatures?.locationDate || ''
        }
      }));
      recordHistory(synced);
    }
  };

  // Editable metadata handler
  const handlePlanMetaChange = (planId: string, field: 'topic' | 'title' | 'dateRange' | 'postLessonAdjustment', value: string) => {
    if (field === 'dateRange') {
      syncWeeklyDateRange(value);
      return;
    }
    const newPlans = getEditablePlansList().map((p) => {
      if (p.id !== planId) return p;
      return { ...p, [field]: value };
    });
    recordHistory(newPlans);
  };

  // Persist helpers for Weekly Schedule Table
  const persistScheduleRows = (rows: WeeklyMasterScheduleRow[]) => {
    safeLocalStorageSet(`gdtc_schedule_w${selectedWeek}`, JSON.stringify(rows));
    markScheduleRowOrderEdited(selectedWeek);
    setAppStateDB(`gdtc_schedule_w${selectedWeek}`, rows).catch(() => {});
  };

  // Persist schedule merge updates per week
  const updateScheduleMerges = (next: ScheduleMergeRegion[]) => {
    setScheduleMerges(next);
    saveScheduleMerges(selectedWeek, next);
  };

  // Persist schedule dynamic column schema per week
  const updateScheduleColumns = (next: ScheduleColumnDef[]) => {
    setScheduleColumns(next);
    saveScheduleColumns(selectedWeek, next);
  };

  // Persist per-cell formatting overrides per week
  const updateScheduleCellStyles = (next: ScheduleCellStyleMap) => {
    setScheduleCellStyles(next);
    saveScheduleCellStyles(selectedWeek, next);
  };

  // Atomic Undo / Redo snapshot management for Weekly Schedule Table (rows + merges + cellStyles + columns)
  const createScheduleSnapshot = () => ({
    rows: weeklyScheduleRows.map((r) => ({
      ...r,
      ...(r.extraCells ? { extraCells: { ...r.extraCells } } : {})
    })),
    merges: scheduleMerges.map((m) => ({ ...m, rowIds: [...m.rowIds] })),
    cellStyles: Object.fromEntries(
      Object.entries(scheduleCellStyles).map(([k, v]) => [k, { ...v }])
    ) as ScheduleCellStyleMap,
    columns: scheduleColumns.map((c) => ({ ...c }))
  });

  const pushScheduleSnapshot = () => {
    const snap = createScheduleSnapshot();
    setScheduleUndoStack((prev) => [...prev.slice(-39), snap]);
    setScheduleRedoStack([]);
  };

  const pushDebouncedScheduleTextSnapshot = () => {
    const now = Date.now();
    if (now - lastScheduleTextSnapRef.current > 1200) {
      pushScheduleSnapshot();
      lastScheduleTextSnapRef.current = now;
    }
  };

  const applyScheduleSnapshot = (snap: {
    rows: WeeklyMasterScheduleRow[];
    merges: ScheduleMergeRegion[];
    cellStyles: ScheduleCellStyleMap;
    columns: ScheduleColumnDef[];
  }) => {
    setWeeklyScheduleRows(snap.rows);
    persistScheduleRows(snap.rows);
    updateScheduleMerges(snap.merges);
    updateScheduleCellStyles(snap.cellStyles);
    updateScheduleColumns(snap.columns);
    setMergeSelection(null);
    setEditorContextMenu(null);
  };

  const handleUndoSchedule = () => {
    if (scheduleUndoStack.length === 0) return;
    const prevSnap = scheduleUndoStack[scheduleUndoStack.length - 1];
    const currentSnap = createScheduleSnapshot();
    setScheduleUndoStack((stack) => stack.slice(0, -1));
    setScheduleRedoStack((stack) => [...stack.slice(-39), currentSnap]);
    applyScheduleSnapshot(prevSnap);
    showToast('↩️ Đã hoàn tác thao tác bảng kế hoạch tuần (Undo).');
  };

  const handleRedoSchedule = () => {
    if (scheduleRedoStack.length === 0) return;
    const nextSnap = scheduleRedoStack[scheduleRedoStack.length - 1];
    const currentSnap = createScheduleSnapshot();
    setScheduleRedoStack((stack) => stack.slice(0, -1));
    setScheduleUndoStack((stack) => [...stack.slice(-39), currentSnap]);
    applyScheduleSnapshot(nextSnap);
    showToast('↪️ Đã làm lại thao tác bảng kế hoạch tuần (Redo).');
  };

  // Global mouseup listener to end drag-selection smoothly
  useEffect(() => {
    if (!isDraggingMerge) return;
    const handleMouseUp = () => setIsDraggingMerge(false);
    window.addEventListener('mouseup', handleMouseUp);
    return () => window.removeEventListener('mouseup', handleMouseUp);
  }, [isDraggingMerge]);

  // Smart Move: moves a single row OR selected multi-row block up/down, jumping cleanly over neighboring merged blocks without breaking them!
  const handleMoveScheduleRow = (rowId: string, direction: -1 | 1) => {
    const bounds = getNormalizedSelectionBounds();
    let targetRowIds: string[] = [rowId];
    let keepFullColSpan: { startCol: number; endCol: number } | null = null;

    if (bounds) {
      const selectedVisRows = filteredWeeklyScheduleRows.slice(bounds.minR, bounds.maxR + 1);
      if (selectedVisRows.some((r) => r.id === rowId)) {
        targetRowIds = selectedVisRows.map((r) => r.id);
        keepFullColSpan = { startCol: bounds.minC, endCol: bounds.maxC };
      }
    }

    const masterIndices = targetRowIds
      .map((id) => weeklyScheduleRows.findIndex((r) => r.id === id))
      .filter((i) => i >= 0)
      .sort((a, b) => a - b);

    if (masterIndices.length === 0) return;
    const startIdx = masterIndices[0];
    const endIdx = masterIndices[masterIndices.length - 1];

    const moved = moveScheduleRowBlock(
      weeklyScheduleRows,
      scheduleMerges,
      startIdx,
      endIdx,
      direction
    );
    if (!moved) {
      showToast(direction === -1 ? 'Dòng đang ở vị trí trên cùng.' : 'Dòng đang ở vị trí dưới cùng.');
      return;
    }

    pushScheduleSnapshot();
    setWeeklyScheduleRows(moved.rows);
    persistScheduleRows(moved.rows);

    // Keep visual selection tracking the moved row(s) cleanly
    const nextVisibleRows =
      selectedBundleGrades.length === 5
        ? moved.rows
        : moved.rows.filter((r) => selectedBundleGrades.includes(r.grade));
    const movedSet = new Set(targetRowIds);
    const visIndices: number[] = [];
    nextVisibleRows.forEach((r, idx) => {
      if (movedSet.has(r.id)) visIndices.push(idx);
    });
    if (visIndices.length > 0) {
      const colStart = keepFullColSpan ? keepFullColSpan.startCol : 0;
      const colEnd = keepFullColSpan ? keepFullColSpan.endCol : Math.max(0, scheduleColumns.length - 1);
      setMergeSelection({
        startRow: visIndices[0],
        startCol: colStart,
        endRow: visIndices[visIndices.length - 1],
        endCol: colEnd
      });
    }

    if (moved.jumpedBlockSize > 1) {
      showToast(
        direction === -1
          ? `⬆️ Đã chuyển lên vượt qua khối gộp ${moved.jumpedBlockSize} dòng mà không làm vỡ ô gộp!`
          : `⬇️ Đã chuyển xuống vượt qua khối gộp ${moved.jumpedBlockSize} dòng mà không làm vỡ ô gộp!`
      );
    } else {
      showToast(direction === -1 ? '⬆️ Đã di chuyển dòng lên trên.' : '⬇️ Đã di chuyển dòng xuống dưới.');
    }
  };

  const handleMoveSelectedScheduleRows = (direction: -1 | 1) => {
    const bounds = getNormalizedSelectionBounds();
    if (!bounds) return;
    const anchorRow = filteredWeeklyScheduleRows[bounds.minR];
    if (!anchorRow) return;
    handleMoveScheduleRow(anchorRow.id, direction);
  };

  const handleSelectEntireScheduleRow = (rIdx: number) => {
    if (rIdx < 0 || rIdx >= filteredWeeklyScheduleRows.length) return;
    setMergeSelection({
      startRow: rIdx,
      startCol: 0,
      endRow: rIdx,
      endCol: Math.max(0, scheduleColumns.length - 1)
    });
    const row = filteredWeeklyScheduleRows[rIdx];
    showToast(`✅ Đã chọn cả hàng "${row?.dayOfWeek || ''} · ${row?.className || `Dòng ${rIdx + 1}`}" (có thể đưa lên/xuống hoặc sao chép).`);
  };

  const handleCopyScheduleSelection = () => {
    const bounds = getNormalizedSelectionBounds();
    const targetBounds =
      bounds ||
      (editorContextMenu?.kind === 'schedule_table'
        ? {
            minR: editorContextMenu.rowIndex,
            maxR: editorContextMenu.rowIndex,
            minC: editorContextMenu.colIndex,
            maxC: editorContextMenu.colIndex,
            rowCount: 1,
            colCount: 1
          }
        : null);
    if (!targetBounds) return;

    const matrix: string[][] = [];
    for (let r = targetBounds.minR; r <= targetBounds.maxR; r++) {
      const row = filteredWeeklyScheduleRows[r];
      if (!row) continue;
      const line: string[] = [];
      for (let c = targetBounds.minC; c <= targetBounds.maxC; c++) {
        const cell = scheduleMergeGrid[r]?.[c];
        if (cell && !cell.hidden && cell.colSpan > 1 && cell.region && cell.region.mergedText !== undefined) {
          line.push(cell.region.mergedText);
        } else {
          line.push(getRowCellRawText(row, c, scheduleColumns));
        }
      }
      matrix.push(line);
    }
    if (matrix.length === 0) return;

    const rowCount = matrix.length;
    const colCount = matrix[0]?.length || 1;
    setCopiedScheduleCells({ rows: matrix, rowCount, colCount });

    const tsv = matrix
      .map((line) => line.map((v) => v.replace(/\r?\n/g, ' ')).join('\t'))
      .join('\n');
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(tsv).catch(() => {});
    }
    showToast(`📋 Đã sao chép ${rowCount} dòng × ${colCount} cột (dùng Ctrl+V hoặc Chuột phải → Dán).`);
  };

  const handlePasteScheduleAtSelection = async () => {
    const bounds = getNormalizedSelectionBounds();
    const targetBounds =
      bounds ||
      (editorContextMenu?.kind === 'schedule_table'
        ? {
            minR: editorContextMenu.rowIndex,
            maxR: editorContextMenu.rowIndex,
            minC: editorContextMenu.colIndex,
            maxC: editorContextMenu.colIndex
          }
        : null);
    if (!targetBounds) return;

    let matrix = copiedScheduleCells?.rows || null;
    if (!matrix && typeof navigator !== 'undefined' && navigator.clipboard?.readText) {
      try {
        const clipText = await navigator.clipboard.readText();
        if (clipText && clipText.trim()) {
          matrix = clipText
            .replace(/\r\n/g, '\n')
            .split('\n')
            .filter((line, idx, arr) => !(idx === arr.length - 1 && line === ''))
            .map((line) => line.split('\t'));
        }
      } catch {
        // Clipboard read blocked by browser permission -> fallback to internal buffer
      }
    }

    if (!matrix || matrix.length === 0) {
      showToast('Chưa có nội dung đã sao chép. Hãy chọn ô hoặc hàng rồi bấm Sao chép (Ctrl+C) trước.');
      return;
    }

    pushScheduleSnapshot();
    const rowUpdateMap = new Map<string, WeeklyMasterScheduleRow>();
    const maxCols = scheduleColumns.length;

    // If pasting a single cell into a multi-cell selection, fill every cell in the selection!
    const isSingleSource = matrix.length === 1 && matrix[0].length === 1;
    const pasteRows = isSingleSource
      ? Math.max(1, targetBounds.maxR - targetBounds.minR + 1)
      : matrix.length;
    const pasteCols = isSingleSource
      ? Math.max(1, targetBounds.maxC - targetBounds.minC + 1)
      : matrix[0].length;

    for (let dr = 0; dr < pasteRows; dr++) {
      const destRow = filteredWeeklyScheduleRows[targetBounds.minR + dr];
      if (!destRow) break;
      let working = rowUpdateMap.get(destRow.id) || destRow;
      for (let dc = 0; dc < pasteCols; dc++) {
        const destCol = targetBounds.minC + dc;
        if (destCol >= maxCols) break;
        const val = isSingleSource ? matrix[0][0] : (matrix[dr]?.[dc] ?? '');
        working = setRowCellRawText(working, destCol, val, scheduleColumns);
      }
      rowUpdateMap.set(destRow.id, working);
    }

    if (rowUpdateMap.size === 0) return;

    const updatedRows = weeklyScheduleRows.map((r) => rowUpdateMap.get(r.id) || r);
    setWeeklyScheduleRows(updatedRows);
    persistScheduleRows(updatedRows);
    showToast(`📋 Đã dán nội dung vào ${rowUpdateMap.size} dòng (bấm Ctrl+Z nếu muốn hoàn tác).`);
  };

  const handleInsertScheduleColumn = (insertAtIndex: number, label?: string) => {
    const res = insertScheduleColumn(
      scheduleColumns,
      scheduleMerges,
      scheduleCellStyles,
      insertAtIndex,
      label
    );
    if (!res) {
      showToast('Bảng kế hoạch tuần hỗ trợ tối đa 14 cột để đảm bảo vừa khổ giấy A4.');
      return;
    }
    pushScheduleSnapshot();
    updateScheduleColumns(res.columns);
    updateScheduleMerges(res.merges);
    updateScheduleCellStyles(res.styles);
    setMergeSelection(null);
    if (!isEditMode) setIsEditMode(true);
    showToast(`➕ Đã chèn cột mới "${res.newCol.label}" (đồng bộ In A4 & Xuất Word/DOCX).`);
  };

  const handleDeleteScheduleColumn = (colIndex: number) => {
    const target = scheduleColumns[colIndex];
    if (!target || target.isBuiltIn) {
      showToast('7 cột chuẩn kế hoạch tuần được bảo vệ cố định; chỉ có thể xóa các cột tự thêm.');
      return;
    }
    const res = deleteScheduleColumn(scheduleColumns, scheduleMerges, scheduleCellStyles, colIndex);
    if (!res) return;
    pushScheduleSnapshot();
    updateScheduleColumns(res.columns);
    updateScheduleMerges(res.merges);
    updateScheduleCellStyles(res.styles);
    setMergeSelection(null);
    showToast(`🗑️ Đã xóa cột "${target.label}".`);
  };

  const handleRenameScheduleColumn = (colIndex: number, nextLabel: string) => {
    pushDebouncedScheduleTextSnapshot();
    const nextCols = scheduleColumns.map((c, idx) =>
      idx === colIndex ? { ...c, label: nextLabel } : c
    );
    updateScheduleColumns(nextCols);
  };

  const handleDuplicateScheduleRow = (rowId: string) => {
    pushScheduleSnapshot();
    setWeeklyScheduleRows((prev) => {
      const idx = prev.findIndex((r) => r.id === rowId);
      if (idx < 0) return prev;
      const src = prev[idx];
      const clone: WeeklyMasterScheduleRow = {
        ...src,
        ...(src.extraCells ? { extraCells: { ...src.extraCells } } : {}),
        id: `row_${selectedWeek}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        period: Math.min(8, (Number(src.period) || 1) + 1)
      };
      const copy = [...prev];
      copy.splice(idx + 1, 0, clone);
      persistScheduleRows(copy);
      return copy;
    });
    showToast('➕ Đã thêm 1 dòng tiết mới ngay phía dưới (cùng khối & bài học).');
  };

  const handleDeleteScheduleRow = (rowId: string) => {
    if (weeklyScheduleRows.length <= 1) {
      showToast('Bảng kế hoạch tuần cần giữ tối thiểu 1 dòng.');
      return;
    }
    pushScheduleSnapshot();
    setWeeklyScheduleRows((prev) => {
      const copy = prev.filter((r) => r.id !== rowId);
      persistScheduleRows(copy);
      return copy;
    });
    const prunedMerges = scheduleMerges
      .map((m) => ({
        ...m,
        rowIds: m.rowIds.filter((id) => id !== rowId),
        startRowId: m.rowIds.find((id) => id !== rowId) || m.startRowId
      }))
      .filter((m) => m.rowIds.length > 1 || (m.rowIds.length === 1 && m.colSpan > 1));
    updateScheduleMerges(prunedMerges);
    setMergeSelection(null);
    showToast('🗑️ Đã xóa dòng khỏi bảng kế hoạch tuần (bấm Ctrl+Z để khôi phục nếu cần).');
  };

  // Sync edits on merged or single cells across BOTH built-in and custom columns
  const handleMergedScheduleCellChange = (
    cell: ScheduleRenderedCell,
    row: WeeklyMasterScheduleRow,
    colIndex: number,
    value: string | number
  ) => {
    pushDebouncedScheduleTextSnapshot();
    if (cell.colSpan > 1 && cell.region) {
      const regionId = cell.region.id;
      const nextMerges = scheduleMerges.map((m) =>
        m.id === regionId ? { ...m, mergedText: String(value ?? '') } : m
      );
      updateScheduleMerges(nextMerges);
      return;
    }
    if (cell.rowSpan > 1 && cell.region) {
      const coveredSet = new Set(cell.region.rowIds);
      setWeeklyScheduleRows((prev) => {
        const updated = prev.map((r) =>
          coveredSet.has(r.id) ? setRowCellRawText(r, colIndex, String(value ?? ''), scheduleColumns) : r
        );
        persistScheduleRows(updated);
        return updated;
      });
      return;
    }
    setWeeklyScheduleRows((prev) => {
      const updated = prev.map((r) =>
        r.id === row.id ? setRowCellRawText(r, colIndex, String(value ?? ''), scheduleColumns) : r
      );
      persistScheduleRows(updated);
      return updated;
    });
  };

  // 1-click Auto-Merge consecutive rows of the SAME GRADE teaching the SAME LESSON per session (Thứ – Buổi)
  const handleAutoMergeSameGradeLesson = () => {
    const autoRegions = buildDefaultSessionScheduleMerges(
      filteredWeeklyScheduleRows,
      autoMergeCols,
      scheduleColumns
    );
    if (autoRegions.length === 0) {
      showToast(
        'Chưa thấy các dòng liền kề cùng khối & chung bài học. Hãy bấm "Xếp nhóm khối & Gộp" để gom các lớp cùng khối lại gần nhau trước!'
      );
      return;
    }
    pushScheduleSnapshot();
    updateScheduleMerges(autoRegions);
    setMergeSelection(null);
    showToast(
      `✨ Đã tự động gộp ${autoRegions.length} vùng ô chuẩn theo buổi & khối lớp (đồng bộ khi In A4 & Xuất Word/DOCX)!`
    );
  };

  // Save current week's exact row order + merge layout as the global default template for ALL remaining weeks (Tuần 1–35)
  const handleApplyMergePatternToAllWeeks = () => {
    setCurrentWeekMergePatternAsDefaultForAllWeeks(
      selectedWeek,
      weeklyScheduleRows,
      scheduleMerges
    );
    showToast(
      `⭐ Đã đặt mẫu gộp & thứ tự dòng của Tuần ${selectedWeek} làm mặc định cho tất cả các tuần còn lại (Tuần 1–35) — tự động áp dụng khi mở tuần mới, In A4 & Xuất Word/DOCX!`
    );
  };

  // 1-click Group rows by Grade + Lesson consecutively, then Auto-Merge
  const handleGroupByGradeAndAutoMerge = () => {
    pushScheduleSnapshot();
    const grouped = groupScheduleRowsByGradeAndLesson(weeklyScheduleRows);
    setWeeklyScheduleRows(grouped);
    persistScheduleRows(grouped);

    const visibleGrouped =
      selectedBundleGrades.length === 5
        ? grouped
        : grouped.filter((r) => selectedBundleGrades.includes(r.grade));
    const autoRegions = buildAutoSameGradeLessonMerges(
      visibleGrouped,
      autoMergeCols,
      scheduleColumns
    );
    updateScheduleMerges(autoRegions);
    setMergeSelection(null);
    showToast(
      `✨ Đã gom nhóm các lớp cùng khối – chung bài học liền kề và tự động gộp ${autoRegions.length} vùng ô!`
    );
  };

  // Interactive cell selection (supports left-click drag/2-tap in Merge Mode OR Shift+Click anytime; ignores right-click so context menu preserves selection!)
  const handleScheduleCellMouseDown = (
    rIdx: number,
    cIdx: number,
    cell: ScheduleRenderedCell,
    e: React.MouseEvent
  ) => {
    // Only handle primary left mouse button (preserve multi-cell selection on right-click!)
    if (e.button !== 0) return;

    const canSelectHere = isScheduleMergeMode || e.shiftKey;
    if (!canSelectHere) return;

    // Allow clicking inside an input/textarea if in edit mode (unless holding Shift to extend cell selection)
    const tag = (e.target as HTMLElement)?.tagName;
    if (!e.shiftKey && (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'BUTTON')) return;

    const cellEndR = rIdx + cell.rowSpan - 1;
    const cellEndC = cIdx + cell.colSpan - 1;

    if (e.shiftKey && mergeSelection) {
      e.preventDefault();
      setMergeSelection({
        startRow: Math.min(mergeSelection.startRow, rIdx),
        startCol: Math.min(mergeSelection.startCol, cIdx),
        endRow: Math.max(mergeSelection.endRow, cellEndR),
        endCol: Math.max(mergeSelection.endCol, cellEndC)
      });
      return;
    }

    // 2-tap range selection: if currently a single cell is selected and user taps another cell, expand to rectangle
    if (
      mergeSelection &&
      mergeSelection.startRow === mergeSelection.endRow &&
      mergeSelection.startCol === mergeSelection.endCol &&
      (mergeSelection.startRow !== rIdx || mergeSelection.startCol !== cIdx)
    ) {
      setMergeSelection({
        startRow: Math.min(mergeSelection.startRow, rIdx),
        startCol: Math.min(mergeSelection.startCol, cIdx),
        endRow: Math.max(mergeSelection.endRow, cellEndR),
        endCol: Math.max(mergeSelection.endCol, cellEndC)
      });
      return;
    }

    setMergeSelection({
      startRow: rIdx,
      startCol: cIdx,
      endRow: cellEndR,
      endCol: cellEndC
    });
    setIsDraggingMerge(true);
  };

  const handleScheduleCellMouseEnter = (rIdx: number, cIdx: number, cell: ScheduleRenderedCell) => {
    if (!isScheduleMergeMode || !isDraggingMerge) return;
    const cellEndR = rIdx + cell.rowSpan - 1;
    const cellEndC = cIdx + cell.colSpan - 1;
    setMergeSelection((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        endRow: rIdx >= prev.startRow ? cellEndR : rIdx,
        endCol: cIdx >= prev.startCol ? cellEndC : cIdx
      };
    });
  };

  const getNormalizedSelectionBounds = () => {
    if (!mergeSelection) return null;
    const minR = Math.min(mergeSelection.startRow, mergeSelection.endRow);
    const maxR = Math.max(mergeSelection.startRow, mergeSelection.endRow);
    const minC = Math.min(mergeSelection.startCol, mergeSelection.endCol);
    const maxC = Math.max(mergeSelection.startCol, mergeSelection.endCol);
    return {
      minR,
      maxR,
      minC,
      maxC,
      rowCount: maxR - minR + 1,
      colCount: maxC - minC + 1
    };
  };

  const handleMergeSelectedCells = () => {
    const bounds = getNormalizedSelectionBounds();
    if (!bounds || (bounds.rowCount === 1 && bounds.colCount === 1)) {
      showToast('Hãy chọn ít nhất 2 ô liền kề (theo dòng, theo cột hoặc cả khối) để gộp.');
      return;
    }
    pushScheduleSnapshot();
    const next = mergeScheduleRange(
      filteredWeeklyScheduleRows,
      scheduleMerges,
      bounds.minR,
      bounds.minC,
      bounds.maxR,
      bounds.maxC,
      scheduleColumns
    );
    updateScheduleMerges(next);
    setMergeSelection(null);
    const colStartLabel = scheduleColumns[bounds.minC]?.label || SCHEDULE_COL_LABELS[bounds.minC] || '';
    const colEndLabel = scheduleColumns[bounds.maxC]?.label || SCHEDULE_COL_LABELS[bounds.maxC] || '';
    showToast(
      `✅ Đã gộp vùng ${bounds.rowCount} dòng × ${bounds.colCount} cột (${colStartLabel}${bounds.colCount > 1 ? ` → ${colEndLabel}` : ''}).`
    );
  };

  const handleUnmergeSelectedCells = () => {
    const bounds = getNormalizedSelectionBounds();
    if (!bounds) {
      showToast('Hãy chạm chọn ô đã gộp cần tách.');
      return;
    }
    const next = unmergeScheduleInRange(
      filteredWeeklyScheduleRows,
      scheduleMerges,
      bounds.minR,
      bounds.minC,
      bounds.maxR,
      bounds.maxC,
      scheduleColumns.length
    );
    if (next.length === scheduleMerges.length) {
      showToast('Vùng đang chọn chưa có ô nào được gộp.');
      return;
    }
    pushScheduleSnapshot();
    updateScheduleMerges(next);
    setMergeSelection(null);
    showToast('✂️ Đã tách các ô gộp trong vùng đã chọn.');
  };

  const handleUnmergeAllScheduleCells = () => {
    if (scheduleMerges.length === 0) return;
    pushScheduleSnapshot();
    updateScheduleMerges([]);
    setMergeSelection(null);
    showToast('🔄 Đã tách toàn bộ các ô gộp về dạng bảng gốc.');
  };

  const handleInsertScheduleRowAt = (rowId: string, position: 'above' | 'below') => {
    pushScheduleSnapshot();
    setWeeklyScheduleRows((prev) => {
      const idx = prev.findIndex((r) => r.id === rowId);
      if (idx < 0) return prev;
      const src = prev[idx];
      const clone: WeeklyMasterScheduleRow = {
        ...src,
        ...(src.extraCells ? { extraCells: { ...src.extraCells } } : {}),
        id: `row_${selectedWeek}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        period: position === 'below' ? Math.min(8, (Number(src.period) || 1) + 1) : Math.max(1, (Number(src.period) || 1) - 1)
      };
      const copy = [...prev];
      copy.splice(position === 'above' ? idx : idx + 1, 0, clone);
      persistScheduleRows(copy);
      return copy;
    });
    showToast(position === 'above' ? '➕ Đã chèn 1 dòng mới phía trên.' : '➕ Đã chèn 1 dòng mới phía dưới.');
  };

  const handleQuickMergeDown = (rIdx: number, cIdx: number) => {
    const cell = scheduleMergeGrid[rIdx]?.[cIdx];
    if (!cell) return;
    const nextRowIdx = rIdx + cell.rowSpan;
    if (nextRowIdx >= filteredWeeklyScheduleRows.length) return;
    const belowCell = scheduleMergeGrid[nextRowIdx]?.[cIdx];
    const targetEndR = belowCell && !belowCell.hidden ? nextRowIdx + belowCell.rowSpan - 1 : nextRowIdx;
    const targetEndC = cIdx + cell.colSpan - 1;
    pushScheduleSnapshot();
    const next = mergeScheduleRange(
      filteredWeeklyScheduleRows,
      scheduleMerges,
      rIdx,
      cIdx,
      targetEndR,
      targetEndC,
      scheduleColumns
    );
    updateScheduleMerges(next);
    setMergeSelection(null);
    showToast(`✅ Đã gộp ô "${scheduleColumns[cIdx]?.label || SCHEDULE_COL_LABELS[cIdx] || ''}" xuống dòng phía dưới.`);
  };

  const handleQuickMergeRight = (rIdx: number, cIdx: number) => {
    const cell = scheduleMergeGrid[rIdx]?.[cIdx];
    if (!cell) return;
    const nextColIdx = cIdx + cell.colSpan;
    if (nextColIdx >= scheduleColumns.length) return;
    const rightCell = scheduleMergeGrid[rIdx]?.[nextColIdx];
    const targetEndC = rightCell && !rightCell.hidden ? nextColIdx + rightCell.colSpan - 1 : nextColIdx;
    const targetEndR = rIdx + cell.rowSpan - 1;
    pushScheduleSnapshot();
    const next = mergeScheduleRange(
      filteredWeeklyScheduleRows,
      scheduleMerges,
      rIdx,
      cIdx,
      targetEndR,
      targetEndC,
      scheduleColumns
    );
    updateScheduleMerges(next);
    setMergeSelection(null);
    showToast(
      `✅ Đã gộp ngang cột "${scheduleColumns[cIdx]?.label || ''}" → "${scheduleColumns[targetEndC]?.label || ''}".`
    );
  };

  const handleApplyCellStyleToSelection = (patch: Partial<ScheduleCellStyle>) => {
    const bounds = getNormalizedSelectionBounds();
    const targetBounds =
      bounds ||
      (editorContextMenu?.kind === 'schedule_table'
        ? {
            minR: editorContextMenu.rowIndex,
            maxR: editorContextMenu.rowIndex,
            minC: editorContextMenu.colIndex,
            maxC: editorContextMenu.colIndex
          }
        : null);
    if (!targetBounds) return;

    pushScheduleSnapshot();
    const next: ScheduleCellStyleMap = { ...scheduleCellStyles };
    for (let r = targetBounds.minR; r <= targetBounds.maxR; r++) {
      const row = filteredWeeklyScheduleRows[r];
      if (!row) continue;
      for (let c = targetBounds.minC; c <= targetBounds.maxC; c++) {
        const key = getScheduleCellStyleKey(row.id, c);
        const mergedStyle: ScheduleCellStyle = { ...(next[key] || {}), ...patch };
        if (patch.bgColor === undefined && 'bgColor' in patch) {
          delete mergedStyle.bgColor;
        }
        next[key] = mergedStyle;
      }
    }
    updateScheduleCellStyles(next);
    // Keep context menu active toggles visually in sync while menu stays open!
    setEditorContextMenu((prev) => {
      if (!prev || prev.kind !== 'schedule_table') return prev;
      const updatedStyle: ScheduleCellStyle = { ...prev.currentStyle, ...patch };
      if (patch.bgColor === undefined && 'bgColor' in patch) {
        delete updatedStyle.bgColor;
      }
      return { ...prev, currentStyle: updatedStyle };
    });
  };

  const handleClearCellStyleOnSelection = () => {
    const bounds = getNormalizedSelectionBounds();
    const targetBounds =
      bounds ||
      (editorContextMenu?.kind === 'schedule_table'
        ? {
            minR: editorContextMenu.rowIndex,
            maxR: editorContextMenu.rowIndex,
            minC: editorContextMenu.colIndex,
            maxC: editorContextMenu.colIndex
          }
        : null);
    if (!targetBounds) return;

    pushScheduleSnapshot();
    const next: ScheduleCellStyleMap = { ...scheduleCellStyles };
    for (let r = targetBounds.minR; r <= targetBounds.maxR; r++) {
      const row = filteredWeeklyScheduleRows[r];
      if (!row) continue;
      for (let c = targetBounds.minC; c <= targetBounds.maxC; c++) {
        delete next[getScheduleCellStyleKey(row.id, c)];
      }
    }
    updateScheduleCellStyles(next);
    showToast('🧹 Đã đưa định dạng ô về mặc định.');
  };

  const handleApplyScheduleTextCase = (mode: TextCaseMode) => {
    const bounds = getNormalizedSelectionBounds();
    const targetBounds =
      bounds ||
      (editorContextMenu?.kind === 'schedule_table'
        ? {
            minR: editorContextMenu.rowIndex,
            maxR: editorContextMenu.rowIndex,
            minC: editorContextMenu.colIndex,
            maxC: editorContextMenu.colIndex
          }
        : null);
    if (!targetBounds) return;

    const touchedRowIds = new Set<string>();
    const touchedCols = new Set<number>();
    for (let r = targetBounds.minR; r <= targetBounds.maxR; r++) {
      const row = filteredWeeklyScheduleRows[r];
      if (row) touchedRowIds.add(row.id);
    }
    for (let c = targetBounds.minC; c <= targetBounds.maxC; c++) {
      const col = scheduleColumns[c];
      // Skip numeric-only columns (Tiết, PPCT)
      if (col?.builtInKey !== 'period' && col?.builtInKey !== 'ppct') {
        touchedCols.add(c);
      }
    }

    pushScheduleSnapshot();
    if (touchedCols.size > 0) {
      setWeeklyScheduleRows((prev) => {
        const updated = prev.map((row) => {
          if (!touchedRowIds.has(row.id)) return row;
          let working = row;
          touchedCols.forEach((c) => {
            const currentVal = getRowCellRawText(working, c, scheduleColumns);
            if (currentVal) {
              working = setRowCellRawText(
                working,
                c,
                transformVietnameseTextCase(currentVal, mode),
                scheduleColumns
              );
            }
          });
          return working;
        });
        persistScheduleRows(updated);
        return updated;
      });
    }

    // Also update any horizontal mergedText intersecting the selection
    const nextMerges = scheduleMerges.map((reg) => {
      if (reg.colSpan <= 1 || typeof reg.mergedText !== 'string') return reg;
      const rowHit = reg.rowIds.some((id) => touchedRowIds.has(id));
      const regEndC = reg.startCol + reg.colSpan - 1;
      const colHit = !(regEndC < targetBounds.minC || reg.startCol > targetBounds.maxC);
      if (rowHit && colHit) {
        return { ...reg, mergedText: transformVietnameseTextCase(reg.mergedText, mode) };
      }
      return reg;
    });
    updateScheduleMerges(nextMerges);
  };

  // Keyboard shortcuts for Weekly Schedule Table (Ctrl+Z Undo, Ctrl+Y/Ctrl+Shift+Z Redo, Ctrl+C Copy, Ctrl+V Paste)
  const scheduleShortcutRef = useRef({
    canUndo: false,
    canRedo: false,
    hasSelection: false,
    hasCopied: false,
    undo: () => {},
    redo: () => {},
    copy: () => {},
    paste: () => {}
  });
  scheduleShortcutRef.current = {
    canUndo: scheduleUndoStack.length > 0,
    canRedo: scheduleRedoStack.length > 0,
    hasSelection: Boolean(mergeSelection),
    hasCopied: Boolean(copiedScheduleCells),
    undo: handleUndoSchedule,
    redo: handleRedoSchedule,
    copy: handleCopyScheduleSelection,
    paste: () => {
      void handlePasteScheduleAtSelection();
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
      const active = document.activeElement as HTMLElement | null;
      const isTypingField = Boolean(
        active &&
          (active.tagName === 'INPUT' ||
            active.tagName === 'TEXTAREA' ||
            active.isContentEditable)
      );
      if (isTypingField) return;

      const key = e.key.toLowerCase();
      const s = scheduleShortcutRef.current;
      if (key === 'z' && !e.shiftKey && s.canUndo) {
        e.preventDefault();
        s.undo();
      } else if ((key === 'y' || (key === 'z' && e.shiftKey)) && s.canRedo) {
        e.preventDefault();
        s.redo();
      } else if (key === 'c' && s.hasSelection) {
        e.preventDefault();
        s.copy();
      } else if (key === 'v' && s.hasSelection) {
        e.preventDefault();
        s.paste();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Word-style Right-Click Context Menu handler for ANY cell in the Weekly Schedule Table
  const handleScheduleCellContextMenu = (
    rIdx: number,
    cIdx: number,
    cell: ScheduleRenderedCell,
    row: WeeklyMasterScheduleRow,
    e: React.MouseEvent<HTMLTableCellElement>
  ) => {
    e.preventDefault();
    e.stopPropagation();

    const cellEndR = rIdx + cell.rowSpan - 1;
    const cellEndC = cIdx + cell.colSpan - 1;
    const existingBounds = getNormalizedSelectionBounds();

    const isInsideExistingSelection = Boolean(
      existingBounds &&
        !(
          cellEndR < existingBounds.minR ||
          rIdx > existingBounds.maxR ||
          cellEndC < existingBounds.minC ||
          cIdx > existingBounds.maxC
        )
    );

    const activeBounds = isInsideExistingSelection && existingBounds
      ? existingBounds
      : {
          minR: rIdx,
          maxR: cellEndR,
          minC: cIdx,
          maxC: cellEndC,
          rowCount: cell.rowSpan,
          colCount: cell.colSpan
        };

    if (!isInsideExistingSelection) {
      setMergeSelection({
        startRow: rIdx,
        startCol: cIdx,
        endRow: cellEndR,
        endCol: cellEndC
      });
    }

    const rowIdSet = new Set(
      filteredWeeklyScheduleRows.slice(activeBounds.minR, activeBounds.maxR + 1).map((r) => r.id)
    );
    const hasMergedInSelection = scheduleMerges.some((reg) => {
      if (!reg.rowIds.some((id) => rowIdSet.has(id))) return false;
      const regEndC = reg.startCol + reg.colSpan - 1;
      return !(regEndC < activeBounds.minC || reg.startCol > activeBounds.maxC);
    });

    const targetEl = e.target as HTMLElement | null;
    const editableEl =
      targetEl instanceof HTMLTextAreaElement ||
      (targetEl instanceof HTMLInputElement && (targetEl.type === 'text' || !targetEl.type))
        ? targetEl
        : null;

    const currentStyle = scheduleCellStyles[getScheduleCellStyleKey(row.id, cIdx)] || {};
    const selectionCellCount = activeBounds.rowCount * activeBounds.colCount;
    const canMergeSelection =
      (activeBounds.rowCount > 1 || activeBounds.colCount > 1) &&
      !(
        activeBounds.minR === rIdx &&
        activeBounds.maxR === cellEndR &&
        activeBounds.minC === cIdx &&
        activeBounds.maxC === cellEndC &&
        (cell.rowSpan > 1 || cell.colSpan > 1)
      );

    const activeCol = scheduleColumns[cIdx];
    const startColLabel = scheduleColumns[activeBounds.minC]?.label || SCHEDULE_COL_LABELS[activeBounds.minC] || '';
    const selectionLabel =
      activeBounds.rowCount > 1 || activeBounds.colCount > 1
        ? `${activeBounds.rowCount}×${activeBounds.colCount} · ${startColLabel}`
        : `${activeCol?.label || SCHEDULE_COL_LABELS[cIdx] || ''} · Dòng ${rIdx + 1}`;

    setEditorContextMenu({
      kind: 'schedule_table',
      x: e.clientX,
      y: e.clientY,
      rowIndex: rIdx,
      colIndex: cIdx,
      rowId: row.id,
      selectionLabel,
      selectionCellCount,
      selectedRowCount: activeBounds.rowCount,
      canMergeSelection,
      canMergeDown: rIdx + cell.rowSpan < filteredWeeklyScheduleRows.length,
      canMergeRight: cIdx + cell.colSpan < scheduleColumns.length,
      hasMergedInSelection,
      totalActiveMerges: activeMergedCount,
      isEditMode,
      canMoveUp: activeBounds.minR > 0,
      canMoveDown: activeBounds.maxR < filteredWeeklyScheduleRows.length - 1,
      canUndo: scheduleUndoStack.length > 0,
      canRedo: scheduleRedoStack.length > 0,
      hasCopiedCells: Boolean(copiedScheduleCells),
      isCustomColumn: Boolean(activeCol && !activeCol.isBuiltIn),
      canInsertColumn: scheduleColumns.length < 14,
      columnLabel: activeCol?.label || SCHEDULE_COL_LABELS[cIdx] || 'Cột',
      currentStyle,
      editableEl
    });
  };

  // Right-Click Text Formatting Menu for ANY editable <textarea> or <input type="text"> in the Lesson Plan pages
  const handleRootEditableContextMenu = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement | null;
    if (!target) return;
    // Schedule table cells handle their own richer table + text menu
    if (target.closest('[data-schedule-table="true"]')) return;

    const isEditable =
      (target instanceof HTMLTextAreaElement && !target.readOnly && !target.disabled) ||
      (target instanceof HTMLInputElement &&
        (target.type === 'text' || target.type === 'search' || !target.type) &&
        !target.readOnly &&
        !target.disabled);

    if (!isEditable) return;

    e.preventDefault();
    const el = target as HTMLTextAreaElement | HTMLInputElement;
    const start = el.selectionStart ?? 0;
    const end = el.selectionEnd ?? 0;
    const selectedLength = Math.max(0, end - start);

    setEditorContextMenu({
      kind: 'text_editor',
      x: e.clientX,
      y: e.clientY,
      editableEl: el,
      hasSelection: selectedLength > 0,
      selectedLength
    });
  };

  // Multi-diagram: Add diagram to a row (supports inline at cursor or column attachment)
  const handleAddDiagramToRow = (
    planId: string,
    rowIndex: number,
    diag: FormationDiagram,
    targetCol?: 'content' | 'gv' | 'hs' | 'inline_content' | 'inline_gv' | 'inline_hs',
    cursorStart?: number,
    cursorEnd?: number
  ) => {
    const newPlans = getEditablePlansList().map((p) => {
      if (p.id !== planId) return p;
      const newRows = [...p.rows];
      const targetRow = newRows[rowIndex];

      if (targetCol === 'inline_content') {
        const oldText = targetRow.content || '';
        const start = cursorStart ?? oldText.length;
        const end = cursorEnd ?? start;
        newRows[rowIndex] = {
          ...targetRow,
          content: insertFormationDiagramAtCursor(oldText, start, end, diag.name, diag.svgDataUrl)
        };
      } else if (targetCol === 'inline_gv') {
        const oldText = targetRow.gv || '';
        const start = cursorStart ?? oldText.length;
        const end = cursorEnd ?? start;
        newRows[rowIndex] = {
          ...targetRow,
          gv: insertFormationDiagramAtCursor(oldText, start, end, diag.name, diag.svgDataUrl)
        };
      } else if (targetCol === 'inline_hs') {
        const oldText = targetRow.hs || '';
        const start = cursorStart ?? oldText.length;
        const end = cursorEnd ?? start;
        newRows[rowIndex] = {
          ...targetRow,
          hs: insertFormationDiagramAtCursor(oldText, start, end, diag.name, diag.svgDataUrl)
        };
      } else if (targetCol === 'content') {
        const currentContentImages: DiagramAttachment[] = targetRow.contentImages && targetRow.contentImages.length > 0
          ? [...targetRow.contentImages]
          : targetRow.contentImgUrl
          ? [{ id: 'content_diag_init', url: targetRow.contentImgUrl, title: targetRow.contentImgTitle || 'Ảnh minh họa' }]
          : [];

        currentContentImages.push({
          id: `diag_${Date.now()}`,
          url: diag.svgDataUrl,
          title: diag.name,
          userPinned: true
        });

        newRows[rowIndex] = {
          ...targetRow,
          contentImgUrl: currentContentImages[0]?.url,
          contentImgTitle: currentContentImages[0]?.title,
          contentImages: currentContentImages,
          userEditedMedia: true,
          userClearedContentImages: false
        };
      } else if (targetCol === 'gv') {
        const currentGvImages: DiagramAttachment[] = targetRow.gvImages && targetRow.gvImages.length > 0
          ? [...targetRow.gvImages]
          : targetRow.gvImgUrl
          ? [{ id: 'gv_diag_init', url: targetRow.gvImgUrl, title: targetRow.gvImgTitle || 'Hình minh họa GV' }]
          : [];

        currentGvImages.push({
          id: `diag_${Date.now()}`,
          url: diag.svgDataUrl,
          title: diag.name,
          userPinned: true
        });

        newRows[rowIndex] = {
          ...targetRow,
          gvImgUrl: currentGvImages[0]?.url,
          gvImgTitle: currentGvImages[0]?.title,
          gvImages: currentGvImages,
          userEditedMedia: true
        };
      } else {
        // Default to Column 4 (hsImages)
        const currentDiagrams: DiagramAttachment[] = targetRow.hsImages && targetRow.hsImages.length > 0
          ? [...targetRow.hsImages]
          : targetRow.hsImgUrl
          ? [{ id: 'diag_init', url: targetRow.hsImgUrl, title: targetRow.hsImgTitle || 'Sơ đồ đội hình' }]
          : [];

        currentDiagrams.push({
          id: `diag_${Date.now()}`,
          url: diag.svgDataUrl,
          title: diag.name,
          userPinned: true
        });

        newRows[rowIndex] = {
          ...targetRow,
          hsImgUrl: currentDiagrams[0]?.url,
          hsImgTitle: currentDiagrams[0]?.title,
          hsImages: currentDiagrams,
          userEditedMedia: true,
          userClearedHsImages: false
        };
      }

      return { ...p, rows: newRows };
    });

    recordHistory(newPlans);
    const colLabel = targetCol === 'inline_content' ? 'dòng Cột 1 (Nội dung)' :
                     targetCol === 'inline_gv' ? 'dòng Cột 3 (GV)' :
                     targetCol === 'inline_hs' ? 'dòng Cột 4 (HS)' :
                     targetCol === 'content' ? 'Cột 1' :
                     targetCol === 'gv' ? 'Cột 3' : 'Cột 4';
    showToast(`✨ Đã chèn sơ đồ "${diag.name}" vào ${colLabel}!`);
  };

  // Multi-diagram: Remove a diagram from a row
  const handleRemoveDiagram = (planId: string, rowIndex: number, diagramIndex: number) => {
    const newPlans = getEditablePlansList().map((p) => {
      if (p.id !== planId) return p;
      const newRows = [...p.rows];
      const targetRow = newRows[rowIndex];

      let currentDiagrams: DiagramAttachment[] = targetRow.hsImages && targetRow.hsImages.length > 0
        ? [...targetRow.hsImages]
        : targetRow.hsImgUrl
        ? [{ id: 'diag_init', url: targetRow.hsImgUrl, title: targetRow.hsImgTitle || 'Sơ đồ đội hình' }]
        : [];

      currentDiagrams = currentDiagrams.filter((_, idx) => idx !== diagramIndex);

      newRows[rowIndex] = {
        ...targetRow,
        hsImgUrl: currentDiagrams[0]?.url || undefined,
        hsImgTitle: currentDiagrams[0]?.title || undefined,
        hsImages: currentDiagrams,
        userEditedMedia: true,
        userClearedHsImages: currentDiagrams.length === 0
      };

      return { ...p, rows: newRows };
    });

    recordHistory(newPlans);
    showToast('Đã xóa sơ đồ khỏi cột hoạt động!');
  };

  // Normalize a plan's rows into 1:1 granular horizontally aligned rows
  const handleNormalizePlanRows1to1 = (planId: string) => {
    if (isGuest && onRequireAuth) {
      onRequireAuth('Tách & chuẩn hóa bảng hoạt động 1:1');
      return;
    }
    const targetPlan = getEditablePlansList().find((p) => p.id === planId);
    if (!targetPlan) return;

    const rule = getCurriculumRule(targetPlan.grade as GradeLevel, targetPlan.lessonNum, selectedWeek);

    const updatedRows = splitAndAlignRows1to1(
      targetPlan.rows,
      targetPlan.grade,
      targetPlan.title,
      images,
      rule.warmupGame,
      rule.practiceGame
    );

    const newPlans = getEditablePlansList().map((p) => (p.id === planId ? { ...p, rows: updatedRows } : p));
    recordHistory(newPlans);
    showToast(`✨ Đã chuẩn hóa bảng Khối ${targetPlan.grade} thành ${updatedRows.length} hoạt động tương xứng 1:1 theo chiều ngang!`);
  };

  // Add a new activity row to a plan
  const handleAddActivityRow = (planId: string, insertAtIndex?: number) => {
    const newPlans = getEditablePlansList().map((p) => {
      if (p.id !== planId) return p;
      const newRows = [...p.rows];
      const newRow: LessonRow = {
        content: '* Hoạt động mới:\n- Nội dung chi tiết hoạt động...',
        lvd: '3 - 5 phút',
        gv: '- GV hướng dẫn, quan sát, uốn nắn tư thế cho học sinh...',
        hs: '- Học sinh tập trung lắng nghe và tích cực thực hiện...',
        hsImgUrl: standardFormationDiagrams[3].svgDataUrl,
        hsImgTitle: 'Đội hình tập luyện'
      };
      if (insertAtIndex !== undefined && insertAtIndex >= 0 && insertAtIndex < newRows.length) {
        newRows.splice(insertAtIndex + 1, 0, newRow);
      } else {
        newRows.push(newRow);
      }
      return { ...p, rows: newRows };
    });
    recordHistory(newPlans);
    showToast('✨ Đã thêm 1 dòng hoạt động mới vào bảng!');
  };

  // Delete an activity row from a plan
  const handleDeleteActivityRow = (planId: string, rowIndex: number) => {
    const newPlans = getEditablePlansList().map((p) => {
      if (p.id !== planId) return p;
      if (p.rows.length <= 1) {
        showToast('⚠️ Kế hoạch bài dạy phải có ít nhất 1 dòng hoạt động!');
        return p;
      }
      const newRows = p.rows.filter((_, idx) => idx !== rowIndex);
      return { ...p, rows: newRows };
    });
    recordHistory(newPlans);
    showToast('🗑️ Đã xóa dòng hoạt động!');
  };

  // Move an activity row up or down
  const handleMoveActivityRow = (planId: string, rowIndex: number, direction: 'up' | 'down') => {
    const newPlans = getEditablePlansList().map((p) => {
      if (p.id !== planId) return p;
      const targetIndex = direction === 'up' ? rowIndex - 1 : rowIndex + 1;
      if (targetIndex < 0 || targetIndex >= p.rows.length) return p;

      const newRows = [...p.rows];
      const temp = newRows[rowIndex];
      newRows[rowIndex] = newRows[targetIndex];
      newRows[targetIndex] = temp;
      return { ...p, rows: newRows };
    });
    recordHistory(newPlans);
  };

  // Inline & Cell Image Picker Modal State (supports any column: content, gv, hs and cursor line)
  const [pickerOpen, setPickerOpen] = useState<boolean>(false);
  const [pickerTarget, setPickerTarget] = useState<{
    planId: string;
    rowIndex: number;
    col: 'content' | 'gv' | 'hs' | 'inline_content' | 'inline_gv' | 'inline_hs';
    cursorStart?: number;
    cursorEnd?: number;
    searchQuery: string;
    grade?: number;
    lessonTitle?: string;
    lessonTopic?: string;
    rowName?: string;
    category?: ImageClassificationCategory;
    gameName?: string;
    suggestedKeywords?: string[];
  } | null>(null);

  const detectRowSlotMeta = (
    rowContent: string | undefined,
    rowIndex: number,
    col: string,
    defaultMovementName: string = 'động tác'
  ): { rowName: string; category: ImageClassificationCategory; defaultQuery: string; addBtnLabel: string } => {
    const c = (rowContent || '').toLowerCase();
    if (c.includes('1.3.') || (c.includes('trò chơi') && c.includes('khởi động'))) {
      return {
        rowName: '1.3. Trò chơi bổ trợ khởi động',
        category: 'tro_choi_kd',
        defaultQuery: 'trò chơi khởi động',
        addBtnLabel: '+ Gắn ảnh TC khởi động'
      };
    }
    if (c.includes('1.2.') || (c.includes('khởi động chung') && !c.includes('1.3.'))) {
      return {
        rowName: '1.2. Khởi động chung & chuyên môn',
        category: 'khoi_dong',
        defaultQuery: 'khởi động',
        addBtnLabel: '+ Gắn ảnh khởi động'
      };
    }
    if (c.includes('1.1.') || c.includes('nhận lớp')) {
      return {
        rowName: '1.1. Nhận lớp & Mở đầu',
        category: 'khoi_dong',
        defaultQuery: 'khởi động',
        addBtnLabel: '+ Gắn ảnh mở đầu'
      };
    }
    if (c.includes('2.1.') || c.includes('khám phá') || c.includes('kiến thức mới')) {
      return {
        rowName: '2.1. Khám phá & Làm quen động tác',
        category: 'dong_tac',
        defaultQuery: defaultMovementName,
        addBtnLabel: '+ Gắn ảnh động tác'
      };
    }
    if (c.includes('phát triển thể lực') || (c.includes('3.5.') && c.includes('thể lực'))) {
      return {
        rowName: '3.5. Bài tập phát triển thể lực',
        category: 'luyen_tap',
        defaultQuery: 'phát triển thể lực',
        addBtnLabel: '+ Gắn ảnh thể lực'
      };
    }
    if (c.includes('3.5.') || (c.includes('trò chơi') && c.includes('vận động'))) {
      return {
        rowName: '3.4. Trò chơi vận động',
        category: 'tro_choi_vd',
        defaultQuery: 'trò chơi vận động',
        addBtnLabel: '+ Gắn ảnh trò chơi'
      };
    }
    if ((c.includes('4.1.') || c.includes('4.1:') || c.includes('hồi tĩnh')) && !c.includes('4.2.')) {
      return {
        rowName: '4.1. Hồi tĩnh & Thả lỏng',
        category: 'van_dung',
        defaultQuery: 'hồi tĩnh',
        addBtnLabel: '+ Gắn ảnh hồi tĩnh'
      };
    }
    if (c.includes('4.2.') || c.includes('4.3.') || /vận dụng\s*:/.test(c)) {
      return {
        rowName: '4.2. Vận dụng thực tế SGK',
        category: 'van_dung',
        defaultQuery: 'vận dụng',
        addBtnLabel: '+ Gắn ảnh vận dụng'
      };
    }
    if (c.includes('3.1.') || c.includes('3.2.') || c.includes('3.3.') || c.includes('3.4.') || c.includes('luyện tập')) {
      return {
        rowName: '3. Hoạt động Luyện tập',
        category: 'luyen_tap',
        defaultQuery: 'luyện tập',
        addBtnLabel: '+ Gắn ảnh luyện tập'
      };
    }

    // Legacy 7-row index fallback when section headers are custom
    if (rowIndex === 0) {
      return {
        rowName: '1. Mở đầu & Khởi động',
        category: 'tro_choi_kd',
        defaultQuery: 'khởi động',
        addBtnLabel: '+ Gắn ảnh khởi động'
      };
    }
    if (rowIndex === 1) {
      return {
        rowName: '2. Khám phá & Làm quen động tác',
        category: 'dong_tac',
        defaultQuery: defaultMovementName,
        addBtnLabel: '+ Gắn ảnh động tác'
      };
    }
    if (rowIndex === 5) {
      return {
        rowName: '3.4 Trò chơi vận động',
        category: 'tro_choi_vd',
        defaultQuery: 'trò chơi',
        addBtnLabel: '+ Gắn ảnh trò chơi'
      };
    }
    if (rowIndex === 6) {
      return {
        rowName: '4. Vận dụng',
        category: 'van_dung',
        defaultQuery: 'vận dụng',
        addBtnLabel: '+ Gắn ảnh vận dụng'
      };
    }
    return {
      rowName: '3. Luyện tập',
      category: col.includes('hs') ? 'luyen_tap' : 'dong_tac',
      defaultQuery: defaultMovementName,
      addBtnLabel: '+ Gắn ảnh Cột 1'
    };
  };

  const handleOpenPicker = (
    planId: string,
    rowIndex: number,
    col: 'content' | 'gv' | 'hs',
    query: string,
    forcedCategory?: ImageClassificationCategory,
    customKeywords?: string[]
  ) => {
    const targetPlan = getEditablePlansList().find((p) => p.id === planId);
    const targetRow = targetPlan?.rows?.[rowIndex];
    const detected = detectRowSlotMeta(targetRow?.content, rowIndex, col, query);
    const resolvedCategory = forcedCategory || detected.category;
    const detectedGameName =
      resolvedCategory === 'tro_choi_kd' || resolvedCategory === 'tro_choi_vd'
        ? extractGameNameFromRowText(targetRow?.content || '')
        : '';
    const contextKeywords =
      customKeywords && customKeywords.length > 0
        ? customKeywords
        : extractContextSearchKeywords(
            targetPlan?.title || '',
            targetPlan?.topic || '',
            targetRow?.content || ''
          );

    setPickerTarget({
      planId,
      rowIndex,
      col,
      searchQuery: detectedGameName || query || contextKeywords[0] || detected.defaultQuery,
      grade: targetPlan?.grade,
      lessonTitle: targetPlan?.title,
      lessonTopic: targetPlan?.topic,
      rowName: `${detected.rowName} - ${col === 'content' ? 'Cột 1 (Nội dung)' : col === 'gv' ? 'Cột 3 (GV)' : 'Cột 4 (HS)'}`,
      category: resolvedCategory,
      gameName: detectedGameName || undefined,
      suggestedKeywords: contextKeywords
    });
    setPickerOpen(true);
  };

  const handleOpenInlinePicker = (
    planId: string,
    rowIndex: number,
    col: 'inline_content' | 'inline_gv' | 'inline_hs',
    cursorStart: number,
    cursorEnd: number,
    query: string
  ) => {
    const targetPlan = getEditablePlansList().find((p) => p.id === planId);
    const targetRow = targetPlan?.rows?.[rowIndex];
    const colName = col === 'inline_content' ? 'Cột 1 (Nội dung)' : col === 'inline_gv' ? 'Cột 3 (GV)' : 'Cột 4 (HS)';
    const detected = detectRowSlotMeta(targetRow?.content, rowIndex, col, query);
    const detectedGameName =
      detected.category === 'tro_choi_kd' || detected.category === 'tro_choi_vd'
        ? extractGameNameFromRowText(targetRow?.content || '')
        : '';
    const contextKeywords = extractContextSearchKeywords(
      targetPlan?.title || '',
      targetPlan?.topic || '',
      targetRow?.content || ''
    );

    setPickerTarget({
      planId,
      rowIndex,
      col,
      cursorStart,
      cursorEnd,
      searchQuery: detectedGameName || query || contextKeywords[0] || detected.defaultQuery,
      grade: targetPlan?.grade,
      lessonTitle: targetPlan?.title,
      lessonTopic: targetPlan?.topic,
      rowName: `Chèn ảnh vào dòng văn bản - ${colName} (${detected.rowName})`,
      category: detected.category,
      gameName: detectedGameName || undefined,
      suggestedKeywords: contextKeywords
    });
    setPickerOpen(true);
  };

  const handleAttachImage = (imgUrl: string, imgTitle: string) => {
    if (!pickerTarget) return;
    const { planId, rowIndex, col, cursorStart, cursorEnd } = pickerTarget;

    const newPlans = getEditablePlansList().map((p) => {
      if (p.id !== planId) return p;
      const newRows = [...p.rows];

      if (col === 'inline_content') {
        const oldText = newRows[rowIndex].content || '';
        const start = cursorStart ?? oldText.length;
        const end = cursorEnd ?? start;
        newRows[rowIndex] = {
          ...newRows[rowIndex],
          content: insertImageAtCursor(oldText, start, end, imgTitle, imgUrl)
        };
      } else if (col === 'inline_gv') {
        const oldText = newRows[rowIndex].gv || '';
        const start = cursorStart ?? oldText.length;
        const end = cursorEnd ?? start;
        newRows[rowIndex] = {
          ...newRows[rowIndex],
          gv: insertImageAtCursor(oldText, start, end, imgTitle, imgUrl)
        };
      } else if (col === 'inline_hs') {
        const oldText = newRows[rowIndex].hs || '';
        const start = cursorStart ?? oldText.length;
        const end = cursorEnd ?? start;
        newRows[rowIndex] = {
          ...newRows[rowIndex],
          hs: insertImageAtCursor(oldText, start, end, imgTitle, imgUrl)
        };
      } else if (col === 'content') {
        const currentContentImages: DiagramAttachment[] = newRows[rowIndex].contentImages && newRows[rowIndex].contentImages!.length > 0
          ? [...newRows[rowIndex].contentImages!]
          : newRows[rowIndex].contentImgUrl
          ? [{ id: 'content_img_1', url: newRows[rowIndex].contentImgUrl!, title: newRows[rowIndex].contentImgTitle || 'Ảnh động tác' }]
          : [];

        currentContentImages.push({
          id: `content_img_${Date.now()}`,
          url: imgUrl,
          title: imgTitle,
          userPinned: true
        });

        newRows[rowIndex] = {
          ...newRows[rowIndex],
          contentImgUrl: currentContentImages[0]?.url,
          contentImgTitle: currentContentImages[0]?.title,
          contentImages: currentContentImages,
          userEditedMedia: true,
          userClearedContentImages: false
        };
      } else if (col === 'gv') {
        const currentGvImages: DiagramAttachment[] = newRows[rowIndex].gvImages && newRows[rowIndex].gvImages!.length > 0
          ? [...newRows[rowIndex].gvImages!]
          : newRows[rowIndex].gvImgUrl
          ? [{ id: 'gv_img_1', url: newRows[rowIndex].gvImgUrl!, title: newRows[rowIndex].gvImgTitle || 'Hình minh họa GV' }]
          : [];

        currentGvImages.push({
          id: `gv_img_${Date.now()}`,
          url: imgUrl,
          title: imgTitle,
          userPinned: true
        });

        newRows[rowIndex] = {
          ...newRows[rowIndex],
          gvImgUrl: currentGvImages[0]?.url,
          gvImgTitle: currentGvImages[0]?.title,
          gvImages: currentGvImages,
          userEditedMedia: true
        };
      } else {
        const currentDiagrams: DiagramAttachment[] = newRows[rowIndex].hsImages && newRows[rowIndex].hsImages!.length > 0
          ? [...newRows[rowIndex].hsImages!]
          : newRows[rowIndex].hsImgUrl
          ? [{ id: 'diag_1', url: newRows[rowIndex].hsImgUrl!, title: newRows[rowIndex].hsImgTitle || 'Sơ đồ đội hình' }]
          : [];

        currentDiagrams.push({
          id: `diag_${Date.now()}`,
          url: imgUrl,
          title: imgTitle,
          userPinned: true
        });

        newRows[rowIndex] = {
          ...newRows[rowIndex],
          hsImgUrl: currentDiagrams[0]?.url,
          hsImgTitle: currentDiagrams[0]?.title,
          hsImages: currentDiagrams,
          userEditedMedia: true,
          userClearedHsImages: false
        };
      }
      return { ...p, rows: newRows };
    });

    recordHistory(newPlans);
    setPickerOpen(false);
    setPickerTarget(null);
    showToast(`Đã chèn hình ảnh: "${imgTitle}" vào bảng giáo án!`);
  };

  const handleAttachImageForMatchingGrades = (
    imgUrl: string,
    imgTitle: string,
    matchedGameName: string
  ) => {
    if (!pickerTarget) return;
    const { planId, rowIndex, col, cursorStart, cursorEnd, category } = pickerTarget;

    // 1. Apply to the clicked target cell first
    const basePlans = getEditablePlansList().map((p) => {
      if (p.id !== planId) return p;
      const newRows = [...p.rows];
      if (col === 'inline_content') {
        const oldText = newRows[rowIndex].content || '';
        const start = cursorStart ?? oldText.length;
        const end = cursorEnd ?? start;
        newRows[rowIndex] = {
          ...newRows[rowIndex],
          content: insertImageAtCursor(oldText, start, end, imgTitle, imgUrl)
        };
      } else if (col === 'inline_gv') {
        const oldText = newRows[rowIndex].gv || '';
        const start = cursorStart ?? oldText.length;
        const end = cursorEnd ?? start;
        newRows[rowIndex] = {
          ...newRows[rowIndex],
          gv: insertImageAtCursor(oldText, start, end, imgTitle, imgUrl)
        };
      } else if (col === 'inline_hs') {
        const oldText = newRows[rowIndex].hs || '';
        const start = cursorStart ?? oldText.length;
        const end = cursorEnd ?? start;
        newRows[rowIndex] = {
          ...newRows[rowIndex],
          hs: insertImageAtCursor(oldText, start, end, imgTitle, imgUrl)
        };
      } else if (col === 'content') {
        const currentContentImages: DiagramAttachment[] =
          newRows[rowIndex].contentImages && newRows[rowIndex].contentImages!.length > 0
            ? [...newRows[rowIndex].contentImages!]
            : newRows[rowIndex].contentImgUrl
            ? [{ id: 'content_img_1', url: newRows[rowIndex].contentImgUrl!, title: newRows[rowIndex].contentImgTitle || 'Ảnh trò chơi' }]
            : [];
        if (!currentContentImages.some((it) => it.url === imgUrl)) {
          currentContentImages.push({
            id: `content_img_${Date.now()}`,
            url: imgUrl,
            title: imgTitle,
            userPinned: true
          });
        }
        newRows[rowIndex] = {
          ...newRows[rowIndex],
          contentImgUrl: currentContentImages[0]?.url,
          contentImgTitle: currentContentImages[0]?.title,
          contentImages: currentContentImages,
          userEditedMedia: true,
          userClearedContentImages: false
        };
      } else if (col === 'gv') {
        const currentGvImages: DiagramAttachment[] =
          newRows[rowIndex].gvImages && newRows[rowIndex].gvImages!.length > 0
            ? [...newRows[rowIndex].gvImages!]
            : newRows[rowIndex].gvImgUrl
            ? [{ id: 'gv_img_1', url: newRows[rowIndex].gvImgUrl!, title: newRows[rowIndex].gvImgTitle || 'Hình minh họa GV' }]
            : [];
        if (!currentGvImages.some((it) => it.url === imgUrl)) {
          currentGvImages.push({
            id: `gv_img_${Date.now()}`,
            url: imgUrl,
            title: imgTitle,
            userPinned: true
          });
        }
        newRows[rowIndex] = {
          ...newRows[rowIndex],
          gvImgUrl: currentGvImages[0]?.url,
          gvImgTitle: currentGvImages[0]?.title,
          gvImages: currentGvImages,
          userEditedMedia: true
        };
      } else {
        const currentDiagrams: DiagramAttachment[] =
          newRows[rowIndex].hsImages && newRows[rowIndex].hsImages!.length > 0
            ? [...newRows[rowIndex].hsImages!]
            : newRows[rowIndex].hsImgUrl
            ? [{ id: 'diag_1', url: newRows[rowIndex].hsImgUrl!, title: newRows[rowIndex].hsImgTitle || 'Ảnh trò chơi' }]
            : [];
        if (!currentDiagrams.some((it) => it.url === imgUrl)) {
          currentDiagrams.push({
            id: `diag_${Date.now()}`,
            url: imgUrl,
            title: imgTitle,
            userPinned: true
          });
        }
        newRows[rowIndex] = {
          ...newRows[rowIndex],
          hsImgUrl: currentDiagrams[0]?.url,
          hsImgTitle: currentDiagrams[0]?.title,
          hsImages: currentDiagrams,
          userEditedMedia: true,
          userClearedHsImages: false
        };
      }
      return { ...p, rows: newRows };
    });

    // 2. Automatically propagate the same game image to every OTHER plan/grade using the same game name
    const canonicalGame = normalizeGameNameForMatch(matchedGameName || imgTitle);
    const slotHint: 'tro_choi_kd' | 'tro_choi_vd' | 'any' =
      category === 'tro_choi_kd' || category === 'tro_choi_vd' ? category : 'any';

    const { updatedPlans, matchedTargets } = applyGameImageToMatchingPlans(
      basePlans,
      imgUrl,
      imgTitle,
      canonicalGame,
      {
        slotHint,
        excludePlanRow: { planId, rowIndex }
      }
    );

    recordHistory(updatedPlans);
    setPickerOpen(false);
    setPickerTarget(null);

    if (matchedTargets.length > 0) {
      const targetGradeSet = new Set<number>(matchedTargets.map((t) => t.grade));
      if (pickerTarget.grade) targetGradeSet.add(pickerTarget.grade);
      const gradesLabel = Array.from(targetGradeSet)
        .sort((a, b) => a - b)
        .map((g) => `Khối ${g}`)
        .join(', ');
      showToast(
        `🎮 Đã chèn ảnh "${canonicalGame || imgTitle}" tự động cho ${matchedTargets.length + 1} mục trò chơi cùng tên (${gradesLabel})!`
      );
    } else {
      showToast(`Đã chèn hình ảnh: "${imgTitle}" vào bảng giáo án!`);
    }
  };

  const handleAutoSyncSharedGameImages = () => {
    if (isGuest && onRequireAuth) {
      onRequireAuth('Tự động ghép ảnh trò chơi dùng chung đa khối');
      return;
    }
    const editable = getEditablePlansList();
    const { updatedPlans, insertedCount, details } = autoSyncSharedGameImagesAcrossPlans(editable, images);
    if (insertedCount === 0) {
      showToast('✨ Tất cả mục trò chơi cùng tên trên các khối đã có đủ ảnh khớp từ thư viện!');
      return;
    }
    recordHistory(updatedPlans);
    const gradesUpdated = Array.from(new Set(details.map((d) => d.grade)))
      .sort((a, b) => a - b)
      .map((g) => `Khối ${g}`)
      .join(', ');
    showToast(
      `🎮 Đã tự động tìm & chèn ${insertedCount} ảnh trò chơi cùng tên dùng chung vào ${gradesUpdated}!`
    );
  };

  const handleRemoveInlineImage = (planId: string, rowIndex: number, field: 'content' | 'gv' | 'hs', rawTag: string) => {
    const newPlans = getEditablePlansList().map((p) => {
      if (p.id !== planId) return p;
      const newRows = [...p.rows];
      const oldVal = newRows[rowIndex][field] || '';
      newRows[rowIndex] = {
        ...newRows[rowIndex],
        [field]: removeInlineImageFromText(oldVal, rawTag)
      };
      return { ...p, rows: newRows };
    });
    recordHistory(newPlans);
    showToast('Đã xóa hình ảnh khỏi dòng văn bản!');
  };

  const handleRemoveContentImage = (planId: string, rowIndex: number, imgIdx: number) => {
    const newPlans = getEditablePlansList().map((p) => {
      if (p.id !== planId) return p;
      const newRows = [...p.rows];
      const currentImages = (newRows[rowIndex].contentImages && newRows[rowIndex].contentImages!.length > 0)
        ? [...newRows[rowIndex].contentImages!]
        : newRows[rowIndex].contentImgUrl
        ? [{ id: 'c_init', url: newRows[rowIndex].contentImgUrl!, title: newRows[rowIndex].contentImgTitle || 'Ảnh động tác' }]
        : [];

      currentImages.splice(imgIdx, 1);
      newRows[rowIndex] = {
        ...newRows[rowIndex],
        contentImgUrl: currentImages[0]?.url || undefined,
        contentImgTitle: currentImages[0]?.title || undefined,
        contentImages: currentImages,
        userEditedMedia: true,
        userClearedContentImages: currentImages.length === 0
      };
      return { ...p, rows: newRows };
    });
    recordHistory(newPlans);
    showToast('Đã xóa hình ảnh khỏi Cột 1!');
  };

  const handleRemoveGvImage = (planId: string, rowIndex: number, imgIdx: number) => {
    const newPlans = getEditablePlansList().map((p) => {
      if (p.id !== planId) return p;
      const newRows = [...p.rows];
      const currentImages = (newRows[rowIndex].gvImages && newRows[rowIndex].gvImages!.length > 0)
        ? [...newRows[rowIndex].gvImages!]
        : newRows[rowIndex].gvImgUrl
        ? [{ id: 'gv_init', url: newRows[rowIndex].gvImgUrl!, title: newRows[rowIndex].gvImgTitle || 'Hình minh họa GV' }]
        : [];

      currentImages.splice(imgIdx, 1);
      newRows[rowIndex] = {
        ...newRows[rowIndex],
        gvImgUrl: currentImages[0]?.url || undefined,
        gvImgTitle: currentImages[0]?.title || undefined,
        gvImages: currentImages,
        userEditedMedia: true
      };
      return { ...p, rows: newRows };
    });
    recordHistory(newPlans);
    showToast('Đã xóa hình ảnh khỏi Cột 3 (GV)!');
  };

  // Save current week plans officially to Version History, IndexedDB, and update parent WITHOUT resetting edits
  const handleSaveWeekPlans = async () => {
    if (isGuest && onRequireAuth) {
      onRequireAuth('Lưu bộ giáo án chính thức vào Lịch sử & Cơ sở dữ liệu');
      return;
    }
    flushPendingDraft();

    if (viewMode === 'custom_template' && customPlanState) {
      if (activeUserCustomTemplate && onUpdateUserCustomTemplate) {
        onUpdateUserCustomTemplate({
          ...activeUserCustomTemplate,
          title: customPlanState.title,
          topic: customPlanState.topic,
          grade: customPlanState.grade,
          week: customPlanState.week,
          lessonNum: customPlanState.lessonNum,
          rows: customPlanState.rows,
          updatedAt: Date.now()
        });
      }
      if (onSaveOfficialVersion) {
        onSaveOfficialVersion(customPlanState, undefined, false, null, true);
      }
      setAutoDraftStatus('saved');
      setIsEditMode(false);
      showToast(`💾 Đã lưu chính thức Mẫu mới "${activeUserCustomTemplate?.name || customPlanState.title}"!`);
      return;
    }

    const rawPlansToCommit = latestPlansRef.current.length > 0 ? latestPlansRef.current : plansByGrade;
    const cleanApprovalForCommit = stripLocationFromApprovalDate(customApprovalDate);
    const plansToCommit = rawPlansToCommit.map((plan) => ({
      ...plan,
      dateRange: customDateRange || plan.dateRange,
      signatures: {
        ...plan.signatures,
        locationDate: cleanApprovalForCommit || plan.signatures?.locationDate || ''
      }
    }));

    // 1. Commit official versions across all plans for the week (parent App.tsx owns planVersionStore + gdtc_all_master_plans persistence)
    if (onSaveMultipleOfficialVersions && plansToCommit.length > 0) {
      onSaveMultipleOfficialVersions(plansToCommit);
    } else {
      plansToCommit.forEach((plan) => {
        const key = `k${plan.grade}_t${plan.lessonNum}`;
        if (onUpdateMasterPlanItem) {
          onUpdateMasterPlanItem(key, plan);
        }
      });
    }

    // 2. Persist week settings & schedule to IndexedDB
    try {
      await setAppStateDB('weekly_schedule_rows', weeklyScheduleRows);
      await setAppStateDB(`gdtc_schedule_w${selectedWeek}`, weeklyScheduleRows);
      safeLocalStorageSet(`gdtc_schedule_w${selectedWeek}`, JSON.stringify(weeklyScheduleRows));
      saveScheduleMerges(selectedWeek, scheduleMerges);
      saveScheduleCellStyles(selectedWeek, scheduleCellStyles);
      saveScheduleColumns(selectedWeek, scheduleColumns);
      await setAppStateDB('school_settings', localSettings);
      await setAppStateDB('active_week', selectedWeek);
      await setAppStateDB('active_lesson_num', resolvePpctPeriodForWeek((initialGrade || 1) as GradeLevel, selectedWeek, initialLessonNum));
      await setAppStateDB('custom_date_range', customDateRange);
      await setAppStateDB('custom_approval_date', customApprovalDate);
      safeLocalStorageSet(`gdtc_dates_w${selectedWeek}`, JSON.stringify({
        dateRange: customDateRange,
        approvalDate: customApprovalDate
      }));

      if (onUpdateSchoolSettings) {
        onUpdateSchoolSettings(localSettings);
      }

      setAutoDraftStatus('saved');
      setIsEditMode(false);
      showToast(`💾 Đã lưu chính thức bộ giáo án 5 khối (${plansToCommit.length} tiết) Tuần ${selectedWeek} vào lịch sử phiên bản & cơ sở dữ liệu!`);
    } catch (e) {
      console.error(e);
      showToast('Đã lưu dữ liệu vào phiên làm việc hiện tại!');
    }
  };

  const openDownloadUnlockModal = (featureLabel: string, preferredScope: SemesterExportScope = 'week_1') => {
    const activeGradeFromView: GradeLevel =
      viewMode === 'grade_1'
        ? 1
        : viewMode === 'grade_2'
        ? 2
        : viewMode === 'grade_3'
        ? 3
        : viewMode === 'grade_4'
        ? 4
        : viewMode === 'grade_5'
        ? 5
        : safeInitialGrade;
    setSemesterBundleGrade(activeGradeFromView);
    setSemesterBundleScope(preferredScope);
    setIsSemesterBundleOpen(true);
    showToast(
      `🔒 ${featureLabel} đang khóa cho tài khoản Miễn phí. Vui lòng thanh toán, gửi ảnh chuyển khoản thành công về ${ADMIN_OWNER_EMAIL} và nhập Mã Kích Hoạt để mở khóa!`
    );
  };

  // Print & Word Export Handlers
  const handlePrint = async () => {
    const isFreeExperienceDownload =
      appConfig.allowFreeAllWeeksDownload ||
      appConfig.allowFreeCurrentWeekDownload ||
      appConfig.allowFreeConsecutiveWeeksDownload;
    if ((!authUser || (isGuest && !isFreeExperienceDownload)) && onRequireAuth) {
      onRequireAuth('Lưu PDF / In giáo án A4');
      return;
    }
    if (!isPaidDownloadUnlocked) {
      if (weekQuota.isLimitedToSingleWeek && weekQuota.unlockedWeeks.length > 0 && !weekQuota.unlockedWeeks.includes(selectedWeek)) {
        showToast(
          `🔒 Gói 1 Tuần chỉ cho phép tải 1 tuần duy nhất (đã dùng cho Tuần ${weekQuota.unlockedWeeks.join(', ')}). Vui lòng mua thêm mã hoặc nâng cấp gói để tải Tuần ${selectedWeek}!`
        );
      }
      openDownloadUnlockModal('Lưu PDF / In A4', 'week_1');
      return;
    }
    const quotaRes = isFreeExperienceDownload
      ? { allowed: true as const, newlyLockedWeek: undefined as number | undefined }
      : await consumeWeekDownload(selectedWeek);
    if (!quotaRes.allowed) {
      showToast(`🔒 ${quotaRes.error || 'Gói 1 Tuần đã hết lượt tải tuần này.'}`);
      openDownloadUnlockModal('Lưu PDF / In A4', 'week_1');
      return;
    }
    if (quotaRes.newlyLockedWeek) {
      showToast(
        `✅ Đã mở khóa tải Tuần ${quotaRes.newlyLockedWeek} cho gói 1 Tuần (tải lại Tuần ${quotaRes.newlyLockedWeek} không giới hạn; các tuần khác tự động khóa).`
      );
    } else {
      showToast("💡 Mẹo lưu PDF: Khi hộp thoại in mở ra, tại mục 'Máy in đích' (Destination) chọn 'Lưu dưới dạng PDF' (Save as PDF) để tải file PDF trọn vẹn!");
    }
    const printGradeLabel =
      viewMode === 'all_grades'
        ? bundleGradesFullLabel
        : viewMode === 'grade_1'
        ? 'Khối 1'
        : viewMode === 'grade_2'
        ? 'Khối 2'
        : viewMode === 'grade_3'
        ? 'Khối 3'
        : viewMode === 'grade_4'
        ? 'Khối 4'
        : viewMode === 'grade_5'
        ? 'Khối 5'
        : viewMode === 'custom_template'
        ? 'Mẫu cá nhân'
        : 'Tiết lẻ';
    void recordDownloadActivity({
      week: selectedWeek,
      gradeLabel: printGradeLabel,
      title: `In / Lưu PDF A4 Tuần ${selectedWeek} (${printGradeLabel})`,
      source: 'tab6_print_pdf',
      action: 'downloaded_pdf'
    });
    setTimeout(() => {
      window.print();
    }, 400);
  };

  const isAllFiveBundleSelected = selectedBundleGrades.length === 5;
  const bundleGradesShortLabel = isAllFiveBundleSelected
    ? 'Cả 5 Khối'
    : selectedBundleGrades.map((g) => `K${g}`).join(', ');
  const bundleGradesFullLabel = isAllFiveBundleSelected
    ? 'Khối 1–5'
    : selectedBundleGrades.map((g) => `Khối ${g}`).join(', ');
  const bundleFileTag = isAllFiveBundleSelected
    ? 'Ca_5_Khoi_1_den_5'
    : `Ghep_${selectedBundleGrades.map((g) => `K${g}`).join('_')}`;

  const filteredWeeklyScheduleRows = useMemo(() => {
    if (selectedBundleGrades.length === 5) return weeklyScheduleRows;
    return weeklyScheduleRows.filter((row) => selectedBundleGrades.includes(row.grade));
  }, [weeklyScheduleRows, selectedBundleGrades]);

  const scheduleMergeGrid = useMemo(
    () => buildScheduleMergeGrid(filteredWeeklyScheduleRows, scheduleMerges, scheduleColumns.length),
    [filteredWeeklyScheduleRows, scheduleMerges, scheduleColumns.length]
  );

  const isCustomScheduleCols = useMemo(
    () => hasCustomScheduleColumns(scheduleColumns),
    [scheduleColumns]
  );

  const effectiveScheduleWidths = useMemo(
    () => (isCustomScheduleCols ? scheduleColumns.map((c) => c.widthPct) : scheduleCols.widths),
    [isCustomScheduleCols, scheduleColumns, scheduleCols.widths]
  );

  const activeMergedCount = useMemo(() => {
    let count = 0;
    for (const rowCells of scheduleMergeGrid) {
      for (const c of rowCells) {
        if (!c.hidden && (c.rowSpan > 1 || c.colSpan > 1)) count++;
      }
    }
    return count;
  }, [scheduleMergeGrid]);

  const [isSemesterBundleOpen, setIsSemesterBundleOpen] = useState(false);
  const safeInitialGrade: GradeLevel = (initialGrade >= 1 && initialGrade <= 5 ? initialGrade : 1) as GradeLevel;
  const [semesterBundleGrade, setSemesterBundleGrade] = useState<GradeLevel>(safeInitialGrade);
  const [semesterBundleScope, setSemesterBundleScope] = useState<SemesterExportScope>('hk1');

  useEffect(() => {
    if (semesterBundleTrigger && semesterBundleTrigger.nonce > 0) {
      setSemesterBundleGrade(semesterBundleTrigger.grade);
      setSemesterBundleScope(semesterBundleTrigger.scope);
      setIsSemesterBundleOpen(true);
    }
  }, [semesterBundleTrigger]);

  // Resolve all plans for a given (week, grade) across Weeks 1–35 for Semester / Full-Year Bundle Export
  const resolveWeekPlansForGrade = (targetW: number, targetGrade: GradeLevel) => {
    return resolveWeekPlansForGradeShared(targetW, targetGrade, {
      planVersionStore,
      allMasterPlans,
      images,
      schoolSettings: localSettings,
      ppctList,
      ...(targetW === selectedWeek
        ? {
            scheduleRows: weeklyScheduleRows,
            dateRange: customDateRange,
            approvalDate: customApprovalDate,
            themes: customWeeklyThemes
          }
        : {})
    });
  };

  const handleExportWord = async (forceJoint = false, format: 'doc' | 'docx' = 'doc') => {
    const isFreeCurrentWeekOpen =
      appConfig.allowFreeAllWeeksDownload ||
      appConfig.allowFreeCurrentWeekDownload ||
      appConfig.allowFreeConsecutiveWeeksDownload;
    if ((!authUser || (isGuest && !isFreeCurrentWeekOpen)) && onRequireAuth) {
      onRequireAuth(`Xuất & tải về file Word (.${format.toUpperCase()})`);
      return;
    }
    if (!isPaidDownloadUnlocked) {
      if (weekQuota.isLimitedToSingleWeek && weekQuota.unlockedWeeks.length > 0 && !weekQuota.unlockedWeeks.includes(selectedWeek)) {
        showToast(
          `🔒 Gói 1 Tuần chỉ cho phép tải 1 tuần duy nhất (đã dùng cho Tuần ${weekQuota.unlockedWeeks.join(', ')}). Vui lòng mua thêm mã hoặc nâng cấp gói để tải Tuần ${selectedWeek}!`
        );
      }
      openDownloadUnlockModal(
        `Tải file Word (.${format.toUpperCase()})`,
        forceJoint ? (selectedWeek <= 18 ? 'hk1' : 'hk2') : 'week_1'
      );
      return;
    }
    const quotaRes = isFreeCurrentWeekOpen
      ? { allowed: true as const, newlyLockedWeek: undefined as number | undefined }
      : await consumeWeekDownload(selectedWeek);
    if (!quotaRes.allowed) {
      showToast(`🔒 ${quotaRes.error || 'Gói 1 Tuần đã hết lượt tải tuần này.'}`);
      openDownloadUnlockModal(`Tải file Word (.${format.toUpperCase()})`, 'week_1');
      return;
    }
    setIsExportingWord(true);
    showToast(
      quotaRes.newlyLockedWeek
        ? `✅ Đã xác nhận tải Tuần ${quotaRes.newlyLockedWeek} (gói 1 Tuần). Đang tạo file Word (.${format.toUpperCase()})...`
        : `⏳ Đang nhúng hình ảnh PNG chuẩn và tạo file Word (.${format.toUpperCase()}) in trực tiếp...`
    );
    try {
      const isCustomView = !forceJoint && viewMode === 'custom_template' && customPlanState !== null;
      const isBundleView = forceJoint || viewMode === 'all_grades';
      const plansToExport = forceJoint
        ? plansByGrade
        : isCustomView
        ? [customPlanState!]
        : viewMode === 'all_grades'
        ? plansByGrade.filter((p) => selectedBundleGrades.includes(p.grade as GradeLevel))
        : plansByGrade.filter((p) => {
            if (viewMode === 'grade_1') return p.grade === 1;
            if (viewMode === 'grade_2') return p.grade === 2;
            if (viewMode === 'grade_3') return p.grade === 3;
            if (viewMode === 'grade_4') return p.grade === 4;
            if (viewMode === 'grade_5') return p.grade === 5;
            if (viewMode === 'single') return `k${p.grade}_t${p.lessonNum}` === selectedPlanKey;
            return true;
          });

      const singleGradeLabel = isCustomView
        ? 'Mau_Nguoi_Dung'
        : viewMode === 'grade_1'
        ? 'Khoi_1'
        : viewMode === 'grade_2'
        ? 'Khoi_2'
        : viewMode === 'grade_3'
        ? 'Khoi_3'
        : viewMode === 'grade_4'
        ? 'Khoi_4'
        : viewMode === 'grade_5'
        ? 'Khoi_5'
        : 'Tiet_Le';

      const filename = forceJoint
        ? `KHDH_GDTC_Tuan_${selectedWeek}_Ca_5_Khoi_1_den_5.${format}`
        : viewMode === 'all_grades'
        ? `KHDH_GDTC_Tuan_${selectedWeek}_${bundleFileTag}.${format}`
        : `KHDH_GDTC_Tuan_${selectedWeek}_${singleGradeLabel}.${format}`;

      const includeSchedule = forceJoint
        ? true
        : isBundleView
        ? includeScheduleInBundle
        : false;
      const exportScheduleRows = forceJoint
        ? weeklyScheduleRows
        : includeSchedule
        ? filteredWeeklyScheduleRows
        : undefined;

      await exportCleanWordDocxFromData({
        plans: plansToExport,
        scheduleRows: exportScheduleRows,
        settings: localSettings,
        week: selectedWeek,
        includeSchedule,
        weeklyThemes,
        filename,
        format,
        approvalDate: customApprovalDate,
        dateRange: customDateRange,
        imageMaxHeightPt: Math.max(82, Math.min(130, Math.round(imageHeight * 0.88))),
        lessonPlanColWidths: lessonCols.widths,
        scheduleColWidths: effectiveScheduleWidths,
        scheduleColumns,
        scheduleMerges,
        scheduleCellStyles,
        layoutBlueprint: activeLayoutBlueprint || null
      });

      const exportGradeLabel = forceJoint
        ? 'Khối 1–5'
        : viewMode === 'all_grades'
        ? bundleGradesFullLabel
        : isCustomView
        ? 'Mẫu cá nhân'
        : viewMode === 'grade_1'
        ? 'Khối 1'
        : viewMode === 'grade_2'
        ? 'Khối 2'
        : viewMode === 'grade_3'
        ? 'Khối 3'
        : viewMode === 'grade_4'
        ? 'Khối 4'
        : viewMode === 'grade_5'
        ? 'Khối 5'
        : plansToExport[0]
        ? `Khối ${plansToExport[0].grade}`
        : 'Khối 1';

      void recordDownloadActivity({
        week: selectedWeek,
        gradeLabel: exportGradeLabel,
        title: filename,
        source: forceJoint ? 'tab6_word_joint' : 'tab6_word',
        action: 'downloaded_word'
      });

      showToast(`✅ Đã xuất file Word (.${format.toUpperCase()}): "${filename}"! Hình ảnh hiển thị 100%, sẵn sàng in trực tiếp.`);
    } catch (e) {
      console.error('Word export error:', e);
      const fallbackFilename = `Giao_An_GDTC_Tuan_${selectedWeek}.doc`;
      exportWordDocument('print-document', fallbackFilename);
      void recordDownloadActivity({
        week: selectedWeek,
        gradeLabel: viewMode === 'all_grades' ? bundleGradesFullLabel : 'Khối 1–5',
        title: fallbackFilename,
        source: 'tab6_word_fallback',
        action: 'downloaded_word'
      });
      showToast('Đã tải file Word dự phòng!');
    } finally {
      setIsExportingWord(false);
    }
  };

  // Helper to extract movement name for picker
  const extractRowMovementName = (row: LessonRow): string => {
    const lines = row.content.split('\n');
    for (const l of lines) {
      if (l.toLowerCase().includes('động tác') || l.toLowerCase().includes('học') || l.toLowerCase().includes('trò chơi')) {
        return l.replace(/^[*+\-–]\s*/, '').trim();
      }
    }
    return 'động tác thể dục';
  };

  // Filter plans to display based on viewMode and ticked multi-grade checkboxes
  const displayedPlans =
    viewMode === 'custom_template' && customPlanState
      ? [customPlanState]
      : plansByGrade.filter((p) => {
          if (viewMode === 'all_grades') return selectedBundleGrades.includes(p.grade as GradeLevel);
          if (viewMode === 'grade_1') return p.grade === 1;
          if (viewMode === 'grade_2') return p.grade === 2;
          if (viewMode === 'grade_3') return p.grade === 3;
          if (viewMode === 'grade_4') return p.grade === 4;
          if (viewMode === 'grade_5') return p.grade === 5;
          if (viewMode === 'single') return `k${p.grade}_t${p.lessonNum}` === selectedPlanKey;
          return true;
        });

  const handleSyncSgvAllGrades = () => {
    let syncedSgvCount = 0;
    let syncedFitnessOnlyCount = 0;
    const syncedGradeSet = new Set<number>();
    const updated = plansByGrade.map((p) => {
      const sgvUnit = findOfficialSgvLesson(p.grade, p.title, p.topic);
      if (sgvUnit) {
        syncedSgvCount += 1;
        syncedGradeSet.add(p.grade);
        return {
          ...p,
          rows: applySgvOfficialLessonToRows(
            sgvUnit,
            p.grade,
            p.title || sgvUnit.title,
            images,
            p.week || selectedWeek,
            p.lessonNum
          )
        };
      }
      syncedFitnessOnlyCount += 1;
      return {
        ...p,
        rows: ensureWeeklyFitnessRowInRows(
          p.rows,
          p.grade,
          p.title,
          p.topic,
          p.week || selectedWeek,
          p.lessonNum
        )
      };
    });

    recordHistory(updated);
    const gradesList = Array.from(syncedGradeSet)
      .sort((a, b) => a - b)
      .map((g) => `K${g}`)
      .join(', ');
    const extraFitnessNote =
      syncedFitnessOnlyCount > 0
        ? ` + bổ sung Phát triển thể lực (3.5) chia theo tiết cho ${syncedFitnessOnlyCount} giáo án còn lại`
        : '';
    showToast(
      syncedSgvCount > 0
        ? `✓ Đã đồng bộ SGV chia theo tiết PPCT cho ${syncedSgvCount} giáo án (${gradesList})${extraFitnessNote} Tuần ${selectedWeek}!`
        : `✓ Đã bổ sung & chia theo tiết PPCT mục Phát triển thể lực (3.5) cho ${syncedFitnessOnlyCount} giáo án Tuần ${selectedWeek}!`
    );
  };

  const totalVersionsCount = plansByGrade.reduce(
    (sum, p) => sum + getVersionsForPlan(planVersionStore, p.week, p.grade, p.lessonNum).length,
    0
  );

  return (
    <div
      className="space-y-6"
      data-custom-context-menu="true"
      onContextMenu={handleRootEditableContextMenu}
    >
      {/* RIGHT FLOATING & DRAGGABLE TOOLS PANEL (1-Click Show/Hide from Anywhere) */}
      <RightFloatingToolsPanel
        isOpen={isRightToolsOpen}
        onToggleOpen={toggleRightTools}
        onClose={() => setRightToolsOpen(false)}
        selectedWeek={selectedWeek}
        isEditMode={isEditMode}
        onToggleEditMode={() => {
          if (isGuest && onRequireAuth) {
            onRequireAuth('Chỉnh sửa trực tiếp giáo án 5 khối');
            return;
          }
          setIsEditMode(!isEditMode);
        }}
        canUndo={historyStack.length > 0}
        onUndo={handleUndo}
        onSaveWeekPlans={handleSaveWeekPlans}
        viewMode={viewMode}
        bundleGradesShortLabel={bundleGradesShortLabel}
        isExportingWord={isExportingWord}
        isPaidDownloadUnlocked={isPaidDownloadUnlocked}
        isSemesterDownloadUnlocked={isSemesterDownloadUnlocked || isConsecutiveWeeksFreeUnlocked}
        isGuest={isGuest}
        auditOverallScore={auditReport.overallScore}
        auditAllPassed={auditReport.allPassed}
        versionsCount={totalVersionsCount}
        isAllFiveBundleSelected={isAllFiveBundleSelected}
        activeLayoutBlueprintName={activeLayoutBlueprint?.name || null}
        onExportWord={handleExportWord}
        onPrint={handlePrint}
        onSplitAndBalance={handleSplitAndBalanceAllPlans}
        onAutoSyncSharedGameImages={handleAutoSyncSharedGameImages}
        onNavigateToGenerator={onNavigateToGenerator}
        onOpenVersionModal={() => {
          if (isGuest && onRequireAuth) {
            onRequireAuth('Xem Lịch sử chỉnh sửa & Khôi phục phiên bản');
            return;
          }
          const firstPlan = displayedPlans[0] || plansByGrade[0];
          if (firstPlan) {
            setVersionModalInitialKey(getPlanVersionKey(firstPlan.week, firstPlan.grade, firstPlan.lessonNum));
          }
          setIsVersionModalOpen(true);
        }}
        onOpenUploadPlanModal={() => {
          if (isGuest && onRequireAuth) {
            onRequireAuth('Nạp file Kế hoạch tuần & Tự động tích hợp');
            return;
          }
          setIsUploadPlanModalOpen(true);
        }}
        onOpenPpctManager={() => {
          if (isGuest && onRequireAuth) {
            onRequireAuth('Quản lý & đối chiếu Phân phối chương trình (PPCT) 5 khối');
            return;
          }
          setIsPpctManagerOpen(true);
        }}
        onOpenAuditModal={() => setIsAuditModalOpen(true)}
        onOpenSgvModal={() => setIsSgvModalOpen(true)}
        onSyncSgv={handleSyncSgvAllGrades}
        onOpenGradeFormationStyle={() => {
          if (isGuest && onRequireAuth) {
            onRequireAuth('Đổi kiểu sơ đồ đội hình riêng cho Khối 1–5');
            return;
          }
          setGradeFormationStyles(getGradeFormationStyles());
          setIsGradeFormationStyleOpen(true);
        }}
        isHeaderEditorOpen={isHeaderEditorOpen}
        onToggleHeaderEditor={() => {
          if (isGuest && onRequireAuth) {
            onRequireAuth('Chỉnh sửa Header trường & Khối ký duyệt BGH');
            return;
          }
          setIsHeaderEditorOpen(!isHeaderEditorOpen);
        }}
        onNavigateToTemplateLab={onNavigateToTemplateLab}
        onClearActiveLayoutBlueprint={onClearActiveLayoutBlueprint}
        onOpenSemesterBundle={() => {
          const isFreeBundleOpen =
            appConfig.allowFreeAllWeeksDownload ||
            appConfig.allowFreeConsecutiveWeeksDownload ||
            appConfig.allowFreeCurrentWeekDownload;
          if ((!authUser || (isGuest && !isFreeBundleOpen)) && onRequireAuth) {
            onRequireAuth('Tải trọn bộ giáo án theo từng khối, Học kỳ I / Học kỳ II & Giáo án tích hợp năm học');
            return;
          }
          const activeGradeFromView: GradeLevel =
            viewMode === 'grade_1'
              ? 1
              : viewMode === 'grade_2'
              ? 2
              : viewMode === 'grade_3'
              ? 3
              : viewMode === 'grade_4'
              ? 4
              : viewMode === 'grade_5'
              ? 5
              : safeInitialGrade;
          setSemesterBundleGrade(activeGradeFromView);
          const defaultScope: SemesterExportScope = isSemesterDownloadUnlocked
            ? selectedWeek <= 18
              ? 'hk1'
              : 'hk2'
            : appConfig.allowFreeConsecutiveWeeksDownload
            ? 'weeks_4'
            : appConfig.allowFreeCurrentWeekDownload
            ? 'week_1'
            : selectedWeek <= 18
            ? 'hk1'
            : 'hk2';
          setSemesterBundleScope(defaultScope);
          setIsSemesterBundleOpen(true);
        }}
        onOpenGoogleDrive={
          onOpenGoogleDrive
            ? () => {
                if (isGuest && onRequireAuth) {
                  onRequireAuth('Lưu & xem giáo án trên Google Docs / Google Drive');
                  return;
                }
                const includeSched = viewMode === 'all_grades' && includeScheduleInBundle;
                onOpenGoogleDrive({
                  week: selectedWeek,
                  title:
                    viewMode === 'all_grades'
                      ? `Bộ giáo án Tuần ${selectedWeek} (${bundleGradesFullLabel} · ${displayedPlans.length} tiết)`
                      : displayedPlans[0]?.title || `Giáo án Tuần ${selectedWeek}`,
                  plans: displayedPlans,
                  scheduleRows: includeSched ? filteredWeeklyScheduleRows : undefined,
                  includeSchedule: includeSched,
                  settings: localSettings,
                  approvalDate: customApprovalDate,
                  dateRange: customDateRange
                });
              }
            : undefined
        }
        onOpenWeeklyLibrary={onOpenWeeklyLibrary}
        onOpenOerPlatformSearch={onOpenOerPlatformSearch}
        fontFamily={fontFamily}
        onChangeFontFamily={setFontFamily}
        fontSize={fontSize}
        onChangeFontSize={setFontSize}
        imageHeight={imageHeight}
        onChangeImageHeight={setImageHeight}
        showImageCaptions={showImageCaptions}
        onChangeShowImageCaptions={setShowImageCaptions}
      />

      {/* 1. COMPACT TOP CONTROL BAR + EQUAL-WIDTH ACTION GRIDS */}
      <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200/90 shadow-2xs space-y-3 no-print">
        {/* Row 1: Single-line Primary Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          {/* Left: Week Selector + Compact Status */}
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5">
              <Calendar className="w-4 h-4 text-blue-600 shrink-0" />
              <select
                value={selectedWeek}
                onChange={(e) => {
                  flushPendingDraft();
                  const nextW = parseInt(e.target.value, 10);
                  setSelectedWeek(nextW);
                  onActiveWeekChange?.(nextW);
                }}
                aria-label={bi('Chọn tuần học', 'Select school week')}
                className="bg-transparent text-xs font-extrabold text-slate-900 focus:outline-none cursor-pointer"
              >
                {Array.from({ length: 35 }, (_, i) => i + 1).map((w) => (
                  <option key={w} value={w}>
                    {isEn
                      ? `Week ${w} (${w <= 18 ? 'Term 1' : 'Term 2'})`
                      : `Tuần ${w} (${w <= 18 ? 'HK I' : 'HK II'})`}
                  </option>
                ))}
              </select>
            </div>

            <div className="hidden sm:flex items-center gap-1.5 text-xs min-w-0">
              <span className="font-bold text-slate-800 truncate">
                {bi('Xem Trước & In CV 5512', 'A4 Preview & Export')}
              </span>
              <span className="inline-flex items-center gap-1 text-[10.5px] font-bold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0 tabular-nums">
                <ShieldCheck className="w-3 h-3 text-emerald-600" />
                {auditReport.overallScore}% {bi('SGK', 'OK')}
              </span>
              {autoDraftStatus === 'saving' && (
                <span className="text-[11px] text-blue-600 font-semibold whitespace-nowrap">
                  · {bi('Đang lưu nháp...', 'Saving...')}
                </span>
              )}
              {autoDraftStatus === 'saved' && (
                <span className="text-[11px] text-emerald-700 font-semibold whitespace-nowrap">
                  · {bi('Đã lưu nháp', 'Saved')}
                </span>
              )}
            </div>

            {weekQuota.isLimitedToSingleWeek && (
              <span
                className={`inline-flex items-center gap-1 text-[10.5px] font-bold px-2 py-0.5 rounded-md border ${
                  weekQuota.unlockedWeeks.includes(selectedWeek)
                    ? 'bg-blue-50 text-blue-700 border-blue-200'
                    : weekQuota.remainingSlots > 0
                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                    : 'bg-rose-50 text-rose-700 border-rose-200'
                }`}
              >
                {weekQuota.unlockedWeeks.includes(selectedWeek)
                  ? bi(`Đã mở Tuần ${selectedWeek}`, `Week ${selectedWeek} Unlocked`)
                  : weekQuota.remainingSlots > 0
                  ? bi(`Còn ${weekQuota.remainingSlots} lượt tải`, `${weekQuota.remainingSlots} exports left`)
                  : bi(`Khóa tải (mở T.${weekQuota.unlockedWeeks.join(', ')})`, `Export locked (W${weekQuota.unlockedWeeks.join(', ')})`)}
              </span>
            )}

            {activeLayoutBlueprint && (
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-indigo-50 border border-indigo-200 text-[10.5px] text-indigo-900">
                <FlaskConical className="w-3 h-3 text-indigo-600 shrink-0" />
                <span className="truncate max-w-[140px]">
                  <b>{activeLayoutBlueprint.name}</b> ({COLUMN_MODE_SPECS[activeLayoutBlueprint.columnMode].shortLabel})
                </span>
              </span>
            )}
          </div>

          {/* Right: Quick Feedback, Undo, Optional Intl Standard & Strip Collapse */}
          <div className="flex flex-wrap items-center gap-2">
            {isEditMode && (
              <button
                type="button"
                onClick={handleUndo}
                disabled={historyStack.length === 0}
                className="min-h-[36px] px-3 py-1.5 bg-white hover:bg-slate-100 disabled:opacity-40 text-slate-700 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition border border-slate-200 cursor-pointer"
                title={bi('Hoàn tác thao tác chỉnh sửa vừa rồi', 'Undo last edit')}
              >
                <RotateCcw className="w-3.5 h-3.5 text-slate-600 shrink-0" />
                <span>{bi('Hoàn Tác', 'Undo')}</span>
              </button>
            )}

            {!isEn && (
              <InternationalStandardViToggle
                enabled={isIntlStandardVi}
                onToggle={setIsIntlStandardVi}
                onDownloadStandalone={() => {
                  const lessonsMeta = displayedPlans.map((p) => ({
                    level: 'primary' as const,
                    grade: Number(p.grade) || 1,
                    week: p.week,
                    period: p.lessonNum,
                    topic: p.topic || '',
                    lessonTitle: p.title || '',
                    equipment: [p.locationEquipment?.teacherTools, p.locationEquipment?.studentTools]
                      .filter(Boolean)
                      .join('; ')
                  }));
                  downloadStandaloneAppendixWordVi(lessonsMeta, {
                    schoolName: localSettings.schoolName,
                    departmentName: localSettings.departmentName,
                    teacherName: localSettings.teacherName,
                    schoolYear: localSettings.schoolYear,
                    dateRange: displayedPlans[0]?.dateRange
                  });
                }}
                standaloneLabel={displayedPlans.length > 1 ? `Phụ lục riêng (${displayedPlans.length} tiết)` : 'Phụ lục riêng'}
                compact
              />
            )}

            <button
              type="button"
              onClick={() => setIsWelcomeSurveyOpen(true)}
              className="min-h-[36px] px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition border border-emerald-200 cursor-pointer"
              title="Mở thông báo chào mừng & khảo sát góp ý nhanh PeSmartPlan 2.0"
            >
              <MessageSquareHeart className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>{bi('Góp ý nhanh', 'Feedback')}</span>
            </button>

            <button
              type="button"
              onClick={toggleTopStrip}
              aria-expanded={!isTopStripCollapsed}
              title={
                isTopStripCollapsed
                  ? bi(
                      singleGradeFocus ? 'Hiện tùy chọn xem & lịch tuần' : 'Hiện thanh chọn Khối 1–5 & Chế độ xem',
                      singleGradeFocus ? 'Show view & schedule options' : 'Show Grade 1–5 selector strip'
                    )
                  : bi('Thu gọn thanh tùy chọn cho gọn màn hình', 'Collapse options strip')
              }
              className="min-h-[36px] px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold flex items-center justify-center gap-1 transition cursor-pointer shrink-0"
            >
              <span>
                {isTopStripCollapsed
                  ? bi(singleGradeFocus ? 'Tùy chọn xem' : 'Chọn khối', singleGradeFocus ? 'View' : 'Grades')
                  : bi('Thu gọn', 'Hide')}
              </span>
              {isTopStripCollapsed ? <ChevronDown className="w-3.5 h-3.5 shrink-0" /> : <ChevronUp className="w-3.5 h-3.5 shrink-0" />}
            </button>
          </div>
        </div>

        {/* Action Group 1: Biên tập & Lưu trữ (4 Equal-Width Flush Columns) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={() => {
              if (isGuest && onRequireAuth) {
                onRequireAuth('Sửa đồng loạt 3 khối / 5 khối');
                return;
              }
              setViewMode('all_grades');
              setIsBatchEditorOpen((v) => !v);
            }}
            className={`w-full min-h-[40px] px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
              isBatchEditorOpen
                ? 'bg-slate-900 text-white shadow-2xs'
                : 'bg-white hover:bg-slate-50 text-slate-700 border border-slate-200'
            }`}
            title={bi(
              `Mở bảng Sửa đồng loạt cho ${formatBatchGradesShort(selectedBundleGrades)} không cần chọn riêng từng khối`,
              `Batch edit ${selectedBundleGrades.length} grades together`
            )}
          >
            <Layers className="w-3.5 h-3.5 text-blue-600 shrink-0" />
            <span className="truncate">
              {isEn
                ? singleGradeFocus
                  ? `Quick Edit G${safeInitialGrade}`
                  : `Batch (${selectedBundleGrades.length})`
                : singleGradeFocus
                ? `Sửa Nhanh Khối ${safeInitialGrade}`
                : `Sửa Đồng Loạt (${selectedBundleGrades.length}K)`}
            </span>
            {isGuest && <Lock className="w-3 h-3 text-amber-500 shrink-0" />}
          </button>

          <button
            type="button"
            onClick={() => {
              if (isGuest && onRequireAuth) {
                onRequireAuth('Chỉnh sửa trực tiếp giáo án 5 khối');
                return;
              }
              setIsEditMode(!isEditMode);
            }}
            className={`w-full min-h-[40px] px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
              isEditMode
                ? 'bg-amber-500 hover:bg-amber-600 text-white shadow-2xs'
                : 'bg-white hover:bg-slate-50 text-slate-700 border border-slate-200'
            }`}
            title={bi(
              'Bật/Tắt chế độ chỉnh sửa trực tiếp toàn bộ bảng 4 cột',
              'Toggle inline editing directly on the A4 lesson table'
            )}
          >
            {isEditMode ? (
              <>
                <Check className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{bi('Đang Sửa Trực Tiếp', 'Editing Live')}</span>
              </>
            ) : (
              <>
                <Edit3 className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                <span className="truncate">{bi('Sửa Trực Tiếp', 'Direct Edit')}</span>
                {isGuest && <Lock className="w-3 h-3 text-amber-500 shrink-0" />}
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleSaveWeekPlans}
            className="w-full min-h-[40px] bg-white hover:bg-emerald-50 text-emerald-800 border border-emerald-200 px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
            title={bi(
              'Lưu toàn bộ chỉnh sửa vào lịch sử phiên bản & cơ sở dữ liệu vĩnh viễn',
              'Save all edits to version history and cloud workspace'
            )}
          >
            <Save className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span className="truncate">
              {viewMode === 'custom_template'
                ? bi('Lưu Mẫu', 'Save Template')
                : isEn
                  ? `Save Week ${selectedWeek}`
                  : `Lưu Tuần ${selectedWeek}`}
            </span>
            {isGuest && <Lock className="w-3 h-3 text-amber-500 shrink-0" />}
          </button>

          <button
            type="button"
            onClick={toggleRightTools}
            aria-expanded={isRightToolsOpen}
            className={`w-full min-h-[40px] px-3 py-2 rounded-xl text-xs font-bold border flex items-center justify-center gap-1.5 transition cursor-pointer ${
              isRightToolsOpen
                ? 'bg-blue-50 text-blue-800 border-blue-300'
                : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200'
            }`}
            title={
              isRightToolsOpen
                ? bi('Ẩn thanh công cụ nổi bên phải (1 click)', 'Hide floating side toolbar')
                : bi(
                    'Hiện thanh công cụ nổi bên phải — Kéo rê tự do & chỉnh sửa mọi nơi không cần cuộn lên đầu trang',
                    'Show floating side toolbar for quick formatting & tools'
                  )
            }
          >
            <Wrench className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">
              {isRightToolsOpen ? bi('Ẩn Công Cụ Nổi', 'Hide Side Tools') : bi('Công Cụ Định Dạng', 'Format Tools')}
            </span>
          </button>
        </div>

        {/* Action Group 2: Xuất Bản, Tải Bộ & Slide (4 Equal-Width Flush Columns) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <button
            type="button"
            onClick={() => handleExportWord(false, 'docx')}
            disabled={isExportingWord}
            className="w-full min-h-[42px] bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-2xs transition cursor-pointer"
            title={
              isPaidDownloadUnlocked
                ? bi(
                    'Xuất file Word hiện đại (.DOCX) theo đúng các khối lớp đang tick chọn',
                    'Export formatted Microsoft Word (.DOCX) document'
                  )
                : bi(
                    'Tính năng tải về đang khóa — Bấm để thanh toán, gửi ảnh chuyển khoản và nhập mã mở khóa',
                    'Download locked — click to view unlock options'
                  )
            }
          >
            <FileText className="w-3.5 h-3.5 text-sky-300 shrink-0" />
            <span className="truncate">
              {isExportingWord
                ? bi('Đang xuất...', 'Exporting...')
                : isEn
                  ? 'Export Word (.DOCX)'
                  : viewMode === 'all_grades'
                  ? `Tải ${bundleGradesShortLabel} (.DOCX)`
                  : viewMode === 'custom_template'
                  ? 'Tải Mẫu (.DOCX)'
                  : viewMode === 'single'
                  ? 'Tải Tiết (.DOCX)'
                  : `Tải K${viewMode.replace('grade_', '')} (.DOCX)`}
            </span>
            {!isPaidDownloadUnlocked && <Lock className="w-3 h-3 text-amber-300 shrink-0" />}
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="w-full min-h-[42px] bg-blue-600 hover:bg-blue-700 text-white px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-2xs transition cursor-pointer"
            title={
              isPaidDownloadUnlocked
                ? bi(
                    'Lưu file PDF hoặc in giấy A4 giữ trọn hình ảnh và nội dung',
                    'Print A4 sheet or Save as PDF (with all visuals & formations)'
                  )
                : bi(
                    'Tính năng tải/in PDF đang khóa cho tài khoản miễn phí — Bấm để xem mã QR mở khóa',
                    'PDF print locked — click to view unlock options'
                  )
            }
          >
            <Printer className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{bi('In A4 / Xuất PDF', 'Print A4 / PDF')}</span>
            {!isPaidDownloadUnlocked && <Lock className="w-3 h-3 text-amber-200 shrink-0" />}
          </button>

          <button
            type="button"
            onClick={() => {
              const activeGradeFromView: GradeLevel =
                viewMode === 'grade_1'
                  ? 1
                  : viewMode === 'grade_2'
                  ? 2
                  : viewMode === 'grade_3'
                  ? 3
                  : viewMode === 'grade_4'
                  ? 4
                  : viewMode === 'grade_5'
                  ? 5
                  : safeInitialGrade;
              setSemesterBundleGrade(activeGradeFromView);
              setSemesterBundleScope('weeks_4');
              setIsSemesterBundleOpen(true);
            }}
            className="w-full min-h-[42px] bg-indigo-50 hover:bg-indigo-100 text-indigo-900 border border-indigo-200 px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
            title={bi(
              `Tự động tạo & tải trọn bộ ${appConfig.freeConsecutiveWeeksCount} tuần liên tiếp bắt đầu từ Tuần ${selectedWeek}`,
              `Generate & export ${appConfig.freeConsecutiveWeeksCount} consecutive weeks bundle`
            )}
          >
            <FolderArchive className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
            <span className="truncate">
              {isEn
                ? `${appConfig.freeConsecutiveWeeksCount}-Week Pack`
                : `Tải Bộ ${appConfig.freeConsecutiveWeeksCount} Tuần`}
            </span>
            {isConsecutiveWeeksFreeUnlocked && appConfig.allowFreeConsecutiveWeeksDownload && (
              <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-extrabold shrink-0">
                {bi('0đ', 'Free')}
              </span>
            )}
            {!isConsecutiveWeeksFreeUnlocked && <Lock className="w-3 h-3 text-amber-500 shrink-0" />}
          </button>

          <button
            type="button"
            onClick={() => {
              const targetGrade: GradeLevel =
                viewMode === 'grade_1'
                  ? 1
                  : viewMode === 'grade_2'
                  ? 2
                  : viewMode === 'grade_3'
                  ? 3
                  : viewMode === 'grade_4'
                  ? 4
                  : viewMode === 'grade_5'
                  ? 5
                  : safeInitialGrade;
              const matchedPlan =
                plansByGrade.find((p) => p.grade === targetGrade) ||
                plansByGrade[0] ||
                currentMasterPlan;
              const g = matchedPlan?.grade || targetGrade;
              const pNum = matchedPlan?.lessonNum || (selectedWeek - 1) * 2 + 1;
              const deck = buildClassroomSlideDeck({
                level: 'primary',
                grade: g,
                week: selectedWeek,
                periodLabel: `Tiết ${pNum}`,
                sportOrTopic: matchedPlan?.topic || initialTopic || 'Giáo dục thể chất',
                lessonTitle: matchedPlan?.title || `Bài học Tuần ${selectedWeek}`,
                teacherName: schoolSettings.teacherName,
                schoolName: schoolSettings.schoolName,
                dateRange: customDateRange,
                primaryRows: matchedPlan?.rows,
              });
              setInteractiveSlideDeck(deck);
            }}
            className="w-full min-h-[42px] bg-orange-50 hover:bg-orange-100 text-orange-900 border border-orange-200 px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
            title={bi(
              'Tạo Slide Bài giảng Tương tác & Trò chơi chiếu TV / xuất .PPTX mở trên PowerPoint & Google Slides',
              'Generate interactive classroom TV slides & export .PPTX'
            )}
          >
            <MonitorPlay className="w-3.5 h-3.5 text-orange-600 shrink-0" />
            <span className="truncate">{bi('Tạo Slide (.PPTX)', 'Slides (.PPTX)')}</span>
          </button>
        </div>

        {/* English Lesson Table Guide for International PE Colleagues (Hidden on Print) */}
        {isEn && (
          <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="font-bold text-slate-800">A4 Table Columns:</span>
              <span><strong>Col 1:</strong> Lesson Phase &amp; Content</span>
              <span><strong>Col 2:</strong> Time &amp; Reps</span>
              <span><strong>Col 3:</strong> Teacher &amp; Student Activities (Differentiated)</span>
              <span><strong>Col 4:</strong> Movement Visuals &amp; Field Formations</span>
            </div>
            <span className="text-blue-700 font-semibold">Click &ldquo;Direct Edit&rdquo; to edit any cell live</span>
          </div>
        )}

        {/* 3. EDITABLE HEADER & SIGNATURE DRAWER */}
        {isHeaderEditorOpen && (
          <div className="bg-blue-50/70 border border-blue-200 rounded-xl p-4 text-xs space-y-3 animate-in fade-in">
            <div className="flex justify-between items-center border-b border-blue-200 pb-2">
              <span className="font-bold text-blue-900 text-xs">
                🏛️ Chỉnh Sửa Thông Tin Hành Chính & Khối BGH Duyệt
              </span>
              <button
                onClick={() => setIsHeaderEditorOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
              <div>
                <label className="text-[10px] font-bold text-slate-600 block mb-1">TÊN TRƯỜNG / CƠ QUAN:</label>
                <input
                  type="text"
                  value={localSettings.schoolName ?? ''}
                  onChange={(e) => updateEditableSchoolSettings({ schoolName: e.target.value })}
                  placeholder="Nhập tên trường / cơ quan"
                  className="w-full bg-white border border-slate-300 rounded p-1.5 text-xs font-semibold"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-600 block mb-1">TỔ CHUYÊN MÔN:</label>
                <input
                  type="text"
                  value={localSettings.departmentName}
                  onChange={(e) => updateEditableSchoolSettings({ departmentName: e.target.value })}
                  className="w-full bg-white border border-slate-300 rounded p-1.5 text-xs font-semibold"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-600 block mb-1">GIÁO VIÊN SOẠN:</label>
                <input
                  type="text"
                  value={localSettings.teacherName ?? ''}
                  onChange={(e) => updateEditableSchoolSettings({ teacherName: e.target.value })}
                  placeholder="Nhập họ tên giáo viên (hoặc để trống)"
                  className="w-full bg-white border border-slate-300 rounded p-1.5 text-xs font-semibold"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-600 block mb-1">NĂM HỌC:</label>
                <input
                  type="text"
                  value={localSettings.schoolYear ?? ''}
                  onChange={(e) => updateEditableSchoolSettings({ schoolYear: e.target.value })}
                  className="w-full bg-white border border-slate-300 rounded p-1.5 text-xs font-semibold"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1 border-t border-blue-200">
              <div>
                <label className="text-[10px] font-bold text-blue-900 block mb-1">BGH / P.HIỆU TRƯỞNG DUYỆT:</label>
                <input
                  type="text"
                  value={localSettings.approverPrincipal ?? ''}
                  onChange={(e) => updateEditableSchoolSettings({ approverPrincipal: e.target.value })}
                  placeholder="Để trống nếu không ghi tên"
                  className="w-full bg-white border border-blue-300 rounded p-1.5 text-xs font-bold text-slate-800"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-600 block mb-1">TỔ TRƯỞNG CHUYÊN MÔN:</label>
                <input
                  type="text"
                  value={localSettings.approverHead ?? ''}
                  onChange={(e) => updateEditableSchoolSettings({ approverHead: e.target.value })}
                  placeholder="Để trống nếu không ghi tên"
                  className="w-full bg-white border border-slate-300 rounded p-1.5 text-xs font-semibold"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-600 block mb-1">NGÀY THÁNG KÝ DUYỆT:</label>
                <input
                  type="text"
                  value={customApprovalDate}
                  onChange={(e) => syncWeeklyApprovalDate(e.target.value)}
                  placeholder="VD: Ngày ... tháng ... năm ..."
                  className="w-full bg-white border border-slate-300 rounded p-1.5 text-xs font-semibold"
                />
              </div>
            </div>
          </div>
        )}

        {/* 4. COLLAPSIBLE COMPACT VIEW & GRADE STRIP (Aligned Equal-Width Grids) */}
        {!isTopStripCollapsed && (
          <div className="space-y-2.5 pt-2.5 border-t border-slate-100 text-xs">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-center">
              {/* Primary View Modes */}
              <div
                className={`lg:col-span-6 grid gap-1 bg-slate-100 p-1 rounded-xl ${
                  userCustomTemplates.length > 0 ? 'grid-cols-3' : 'grid-cols-2'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setViewMode('all_grades')}
                  className={`w-full min-h-[36px] px-2.5 py-1.5 rounded-lg transition flex items-center justify-center gap-1.5 cursor-pointer ${
                    viewMode === 'all_grades' ? 'bg-blue-600 text-white shadow-xs font-bold' : 'text-slate-600 hover:text-slate-900 font-semibold'
                  }`}
                >
                  <BookOpen className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">
                    Bộ Tuần ({bundleGradesShortLabel} · {viewMode === 'all_grades' ? displayedPlans.length : plansByGrade.filter((p) => selectedBundleGrades.includes(p.grade as GradeLevel)).length}t)
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('single')}
                  className={`w-full min-h-[36px] px-2.5 py-1.5 rounded-lg transition flex items-center justify-center gap-1.5 cursor-pointer ${
                    viewMode === 'single' ? 'bg-blue-600 text-white shadow-xs font-bold' : 'text-slate-600 hover:text-slate-900 font-semibold'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">Xem Tiết Lẻ</span>
                </button>
                {userCustomTemplates.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      if (isGuest && onRequireAuth) {
                        onRequireAuth('Xem & sử dụng Mẫu giáo án mới từ người dùng');
                        return;
                      }
                      setViewMode('custom_template');
                    }}
                    className={`w-full min-h-[36px] px-2.5 py-1.5 rounded-lg transition flex items-center justify-center gap-1 cursor-pointer ${
                      viewMode === 'custom_template'
                        ? 'bg-indigo-600 text-white shadow-xs font-bold'
                        : 'text-indigo-700 hover:bg-indigo-50 font-semibold'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">Mẫu ({userCustomTemplates.length})</span>
                    {isGuest && <Lock className="w-3 h-3 text-amber-500 shrink-0" />}
                  </button>
                )}
              </div>

              {/* Date Range */}
              <div className="lg:col-span-6 flex items-center justify-between gap-2 bg-slate-50 px-3 py-1.5 min-h-[42px] rounded-xl border border-slate-200">
                <span className="font-semibold text-slate-500 shrink-0">Thời gian dạy:</span>
                {isEditMode ? (
                  <input
                    type="text"
                    value={customDateRange}
                    onChange={(e) => syncWeeklyDateRange(e.target.value)}
                    className="flex-1 font-bold text-slate-900 border-b border-blue-400 focus:outline-none text-xs bg-transparent"
                  />
                ) : (
                  <span className="font-bold text-slate-900 truncate">{customDateRange}</span>
                )}
              </div>
            </div>

            {singleGradeFocus ? (
              <div className="p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200/90 grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                <div className="sm:col-span-6 flex items-center gap-2 text-emerald-900">
                  <span className="px-2 py-0.5 rounded-lg bg-emerald-600 text-white text-[11px] font-extrabold shrink-0">
                    Khối {safeInitialGrade}
                  </span>
                  <span className="font-semibold text-xs truncate">
                    Chỉ xem &amp; xuất riêng Khối {safeInitialGrade} · Tuần {selectedWeek} (
                    {plansByGrade.filter((p) => selectedBundleGrades.includes(p.grade as GradeLevel)).length} tiết)
                  </span>
                </div>

                <label
                  className="sm:col-span-3 w-full min-h-[36px] inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-emerald-950 cursor-pointer select-none bg-white px-2.5 py-1.5 rounded-xl border border-emerald-200 hover:border-emerald-400 transition"
                  title="Hiển thị và xuất kèm trang Kế hoạch dạy học chung của khối đang chọn"
                >
                  <input
                    type="checkbox"
                    checked={includeScheduleInBundle}
                    onChange={(e) => {
                      setViewMode('all_grades');
                      setIncludeScheduleInBundle(e.target.checked);
                    }}
                    className="w-3.5 h-3.5 rounded text-emerald-600 cursor-pointer shrink-0"
                  />
                  <span className="truncate">Lịch tuần ({filteredWeeklyScheduleRows.length}t)</span>
                </label>

                {onToggleMultiGradeMode && (
                  <button
                    type="button"
                    onClick={onToggleMultiGradeMode}
                    className="sm:col-span-3 w-full min-h-[36px] px-2.5 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center justify-center gap-1 transition cursor-pointer"
                    title="Chuyển sang chế độ gộp nhiều khối để xuất chung 1 file Word"
                  >
                    <span className="truncate">+ Gộp thêm khối khác</span>
                  </button>
                )}
              </div>
            ) : (
              <>
                {/* 4 Equal-Width Multi-Grade Quick Presets */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {BATCH_GRADE_PRESETS.map((preset) => {
                    const isPresetActive = viewMode === 'all_grades' && isSameGradeSet(selectedBundleGrades, preset.grades);
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => applyBundleGradePreset(preset.grades)}
                        title={preset.description}
                        className={`w-full min-h-[36px] px-2.5 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer flex items-center justify-center ${
                          isPresetActive
                            ? 'bg-blue-600 text-white border-blue-600 shadow-2xs'
                            : 'bg-white text-slate-700 border-slate-300 hover:border-blue-400 hover:text-blue-700'
                        }`}
                      >
                        <span className="truncate">{preset.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Equal-Width Grade K1-K5 Tick-Box Grid + Weekly Schedule Checkbox */}
                <div className="p-2.5 rounded-xl bg-blue-50/55 border border-blue-200/80 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                  {(
                    [
                      { grade: 1 as GradeLevel, label: ppctG1.periodLabel },
                      { grade: 2 as GradeLevel, label: ppctG2.periodLabel },
                      { grade: 3 as GradeLevel, label: ppctG3.periodLabel },
                      { grade: 4 as GradeLevel, label: ppctG4.periodLabel },
                      { grade: 5 as GradeLevel, label: ppctG5.periodLabel }
                    ] as const
                  ).map(({ grade: g, label }) => {
                    const isChecked = viewMode === 'all_grades' && selectedBundleGrades.includes(g);
                    const countForGrade = plansByGrade.filter((p) => p.grade === g).length;
                    return (
                      <label
                        key={g}
                        className={`w-full min-h-[38px] inline-flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-xl border cursor-pointer select-none transition ${
                          isChecked
                            ? 'bg-blue-600 text-white border-blue-700 shadow-2xs font-bold'
                            : 'bg-white text-slate-700 border-slate-300 hover:border-blue-400 hover:bg-blue-50 font-semibold'
                        }`}
                        title={`Tick để thêm hoặc bỏ Khối ${g} (${countForGrade} tiết) khỏi bộ giáo án tuần chung`}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleBundleGrade(g)}
                          className="w-3.5 h-3.5 rounded accent-emerald-400 cursor-pointer shrink-0"
                        />
                        <span className="truncate">
                          K{g}{' '}
                          <span className={isChecked ? 'text-blue-100 font-medium' : 'text-slate-500 font-normal'}>
                            ({label})
                          </span>
                        </span>
                      </label>
                    );
                  })}

                  <label
                    className="w-full min-h-[38px] inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-blue-950 cursor-pointer select-none bg-white px-2 py-1.5 rounded-xl border border-blue-200 hover:border-blue-400 transition"
                    title="Hiển thị và xuất kèm trang Kế hoạch dạy học chung 7 cột của tuần ở đầu bộ giáo án"
                  >
                    <input
                      type="checkbox"
                      checked={includeScheduleInBundle}
                      onChange={(e) => {
                        setViewMode('all_grades');
                        setIncludeScheduleInBundle(e.target.checked);
                      }}
                      className="w-3.5 h-3.5 rounded text-blue-600 cursor-pointer shrink-0"
                    />
                    <span className="truncate">Lịch tuần ({filteredWeeklyScheduleRows.length}t)</span>
                  </label>
                </div>
              </>
            )}
          </div>
        )}

        {/* Batch 3-Grade / 5-Grade Editor Drawer inside Tab 6 */}
        {isBatchEditorOpen && (
          <div className="pt-2 border-t border-slate-100">
            <BatchMultiGradeEditorPanel
              week={selectedWeek}
              selectedGrades={selectedBundleGrades}
              onChangeSelectedGrades={applyBundleGradePreset}
              weekPlans={plansByGrade}
              compact
              singleGradeFocus={singleGradeFocus}
              onEnableMultiGradeMode={onToggleMultiGradeMode}
              onUpdateSinglePlanTitleTopic={(targetG, targetP, nextTopic, nextTitle) => {
                const updated = plansByGrade.map((p) =>
                  Number(p.grade) === Number(targetG) && Number(p.lessonNum) === Number(targetP)
                    ? { ...p, topic: nextTopic, title: nextTitle }
                    : p
                );
                recordHistory(updated);
              }}
              onApplyBatchSectionEdit={(payload: BatchSectionEditPayload) => {
                const { updatedPlans, modifiedPlansCount, modifiedRowsCount } = applyBatchSectionEditToPlans(
                  plansByGrade,
                  selectedBundleGrades,
                  payload
                );
                if (modifiedPlansCount === 0) {
                  showToast(`⚠️ Không tìm thấy mục ${payload.sectionTarget} trong ${formatBatchGradesShort(selectedBundleGrades)}.`);
                  return;
                }
                recordHistory(updatedPlans);
                showToast(
                  `✅ Đã sửa đồng loạt mục ${payload.sectionTarget} cho ${formatBatchGradesShort(selectedBundleGrades)} (${modifiedPlansCount} tiết · ${modifiedRowsCount} dòng)!`
                );
              }}
              onApplyBatchMetaEdit={(payload: BatchMetaEditPayload) => {
                const { updatedPlans, modifiedPlansCount } = applyBatchMetaEditToPlans(
                  plansByGrade,
                  selectedBundleGrades,
                  payload
                );
                if (modifiedPlansCount === 0) return;
                let finalUpdatedPlans = updatedPlans;
                if (payload.dateRange) {
                  setCustomDateRange(payload.dateRange);
                  safeLocalStorageSet(
                    `gdtc_dates_w${selectedWeek}`,
                    JSON.stringify({
                      dateRange: payload.dateRange,
                      approvalDate: customApprovalDate
                    })
                  );
                  finalUpdatedPlans = updatedPlans.map((p) => ({
                    ...p,
                    dateRange: payload.dateRange!
                  }));
                }
                recordHistory(finalUpdatedPlans);
                showToast(
                  `✅ Đã cập nhật thông tin chung đồng loạt cho ${formatBatchGradesShort(selectedBundleGrades)} (${modifiedPlansCount} tiết)!`
                );
              }}
              onApplyBatchFindReplace={(payload: BatchFindReplacePayload) => {
                const { updatedPlans, modifiedPlansCount, replacementsCount } = applyBatchFindReplaceToPlans(
                  plansByGrade,
                  selectedBundleGrades,
                  payload
                );
                if (replacementsCount === 0) {
                  showToast(`Không tìm thấy "${payload.findText}" trong ${formatBatchGradesShort(selectedBundleGrades)}.`);
                  return;
                }
                recordHistory(updatedPlans);
                showToast(
                  `✅ Đã thay thế đồng loạt ${replacementsCount} vị trí trên ${modifiedPlansCount} tiết của ${formatBatchGradesShort(selectedBundleGrades)}!`
                );
              }}
              onBatchSyncPpctSelectedGrades={() => {
                handleAutoSyncAllCurriculum();
              }}
              onInspectSinglePlan={(targetG, targetP) => {
                setSelectedPlanKey(`k${targetG}_t${targetP}`);
                setViewMode('single');
                setIsEditMode(true);
                setIsBatchEditorOpen(false);
              }}
              isGuest={isGuest}
              onRequireAuth={onRequireAuth}
            />
          </div>
        )}

        {/* Single Mode Lesson Selector Tabs */}
        {viewMode === 'single' && (
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 text-xs">
            <span className="text-slate-500 font-semibold mr-1">Chọn Tiết Cần Xem:</span>
            {plansByGrade.map((p) => {
              const key = `k${p.grade}_t${p.lessonNum}`;
              const isSelected = selectedPlanKey === key;
              return (
                <button
                  key={p.id}
                  onClick={() => setSelectedPlanKey(key)}
                  className={`px-2.5 py-1.5 rounded-lg font-semibold transition border ${
                    isSelected
                      ? 'bg-blue-600 text-white border-blue-600 shadow-2xs'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  Khối {p.grade} · Tiết {p.lessonNum} ({p.title.split('-')[0].trim().toUpperCase()})
                </button>
              );
            })}
          </div>
        )}

        {/* Custom User Template Switcher Bar */}
        {viewMode === 'custom_template' && userCustomTemplates.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-indigo-100 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-indigo-900 font-bold">Mẫu giáo án mới từ người dùng:</span>
              {userCustomTemplates.map((tpl) => {
                const isSelected = activeUserCustomTemplate?.id === tpl.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => onSelectCustomTemplate?.(tpl.id)}
                    className={`px-2.5 py-1.5 rounded-lg font-semibold transition border ${
                      isSelected
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                        : 'bg-indigo-50/70 text-indigo-900 border-indigo-200 hover:bg-indigo-100'
                    }`}
                  >
                    {tpl.name} (K{tpl.grade} · T{tpl.week} · Tiết {tpl.lessonNum})
                  </button>
                );
              })}
            </div>
            {onOpenImportModal && (
              <button
                type="button"
                onClick={onOpenImportModal}
                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold flex items-center gap-1"
              >
                <Upload className="w-3.5 h-3.5" /> Nạp mẫu mới
              </button>
            )}
          </div>
        )}
      </div>

      {/* 2. OFFICIAL A4 DOCUMENT CONTAINER */}
      <div
        id="print-document"
        className="bg-white p-3.5 sm:p-8 md:p-12 rounded-2xl border border-slate-200 shadow-md max-w-4xl mx-auto text-slate-900 leading-relaxed"
        style={{
          fontFamily: fontFamily,
          fontSize: fontSize
        }}
      >
        {/* TRANG ĐẦU: KẾ HOẠCH DẠY HỌC CHUNG CỦA TUẦN (MẪU KẾ HOẠCH 7 CỘT CHUẨN CỦA TRƯỜNG) */}
        {viewMode === 'all_grades' && includeScheduleInBundle && (
          <div className="official-master-overview-page mb-10 print:break-after-page">


            {/* Title Trang Đầu */}
            <div className="text-center space-y-1 mb-6">
              <h1 className="font-extrabold text-base sm:text-lg uppercase tracking-wide text-slate-900">
                KẾ HOẠCH DẠY HỌC MÔN GIÁO DỤC THỂ CHẤT
              </h1>
              <p className="font-bold text-sm text-slate-900 uppercase">
                TUẦN {selectedWeek}
              </p>
              {isEditMode ? (
                <div className="flex justify-center items-center gap-2 py-0.5">
                  <span className="text-xs text-slate-500 font-medium">Thời gian:</span>
                  <input
                    type="text"
                    value={customDateRange}
                    onChange={(e) => syncWeeklyDateRange(e.target.value)}
                    className="text-xs font-semibold p-1 border border-blue-400 rounded w-64 text-center bg-blue-50/50"
                  />
                </div>
              ) : (
                <p className="text-xs font-semibold text-slate-600 italic">
                  ({customDateRange})
                </p>
              )}
              {isEditMode ? (
                <div className="flex justify-center items-center gap-3 text-xs pt-1">
                  <div className="flex items-center gap-1">
                    <span className="text-slate-600">Giáo viên:</span>
                    <input
                      type="text"
                      value={localSettings.teacherName || 'LÊ QUỐC HƯNG'}
                      onChange={(e) => setLocalSettings({ ...localSettings, teacherName: e.target.value })}
                      className="p-1 border border-blue-400 rounded w-36 text-center font-bold bg-blue-50/50"
                    />
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="text-slate-600">Năm học:</span>
                    <input
                      type="text"
                      value={localSettings.schoolYear || '2026 - 2027'}
                      onChange={(e) => setLocalSettings({ ...localSettings, schoolYear: e.target.value })}
                      className="p-1 border border-blue-400 rounded w-28 text-center font-bold bg-blue-50/50"
                    />
                  </div>
                </div>
              ) : null}
            </div>

            {/* ACTION TOOLBAR SPECIFIC TO WEEKLY PLAN & PPCT AUDIT */}
            <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 mb-2 bg-gradient-to-r from-blue-50 via-indigo-50 to-emerald-50 rounded-xl border border-blue-200 no-print">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-blue-600" /> Bảng {filteredWeeklyScheduleRows.length} Tiết Giảng Dạy Tuần {selectedWeek} ({bundleGradesFullLabel}):
                </span>
                <span className="text-[11px] font-semibold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-md">
                  Tự động đồng bộ theo các khối đã tick chọn
                </span>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  onClick={() => {
                    if (isGuest && onRequireAuth) {
                      onRequireAuth('Nạp file Kế hoạch tuần & Tự động tích hợp');
                      return;
                    }
                    setIsUploadPlanModalOpen(true);
                  }}
                  className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold shadow-2xs flex items-center gap-1.5 transition"
                  title="Tải tệp Word (.docx) hoặc dán bảng thời khóa biểu tuần mới để tự động phân tích và trích xuất nội dung tích hợp vào giáo án 5 khối"
                >
                  <Upload className="w-3.5 h-3.5 text-blue-200" />
                  <span>📥 Nạp File Kế Hoạch Tuần & Tích Hợp</span>
                  {isGuest && <Lock className="w-3 h-3 text-amber-200" />}
                </button>
                <button
                  onClick={() => {
                    if (isGuest && onRequireAuth) {
                      onRequireAuth('Quản lý & đối chiếu Phân phối chương trình (PPCT) 5 khối');
                      return;
                    }
                    setIsPpctManagerOpen(true);
                  }}
                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold shadow-2xs flex items-center gap-1.5 transition"
                  title="Quản lý Phân phối chương trình cả 5 khối, đối chiếu và rà soát tiến độ tuần"
                >
                  <BookOpen className="w-3.5 h-3.5 text-emerald-200" />
                  <span>📊 Rà Soát & Đối Chiếu PPCT 5 Khối</span>
                  {isGuest && <Lock className="w-3 h-3 text-amber-200" />}
                </button>
              </div>
            </div>

            {/* MERGE CELLS / ROWS / COLUMNS CONTROL BAR (NO-PRINT) */}
            <div className="mb-2.5 p-2.5 rounded-xl border border-indigo-200 bg-indigo-50/70 space-y-2 no-print">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    type="button"
                    onClick={handleAutoMergeSameGradeLesson}
                    className="px-2.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold shadow-2xs flex items-center gap-1.5 transition"
                    title="Tự động gộp các ô Thứ, Bài học, PPCT, ND Tích hợp, ĐDDH theo buổi cho các lớp cùng khối dạy chung 1 bài"
                  >
                    <Layers className="w-3.5 h-3.5 text-indigo-200" />
                    <span>Gộp tự động bài cùng khối</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleApplyMergePatternToAllWeeks}
                    className="px-2.5 py-1.5 bg-violet-600 hover:bg-violet-700 text-white rounded-lg text-xs font-bold shadow-2xs flex items-center gap-1.5 transition"
                    title="Lưu nguyên mẫu gộp & thứ tự dòng của tuần hiện tại làm mặc định cho tất cả các tuần còn lại (Tuần 1–35)"
                  >
                    <Star className="w-3.5 h-3.5 text-amber-200" />
                    <span>Mặc định 35 tuần</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleGroupByGradeAndAutoMerge}
                    className="px-2.5 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-bold shadow-2xs flex items-center gap-1.5 transition"
                    title="Tự động gom các lớp cùng khối – chung 1 bài về đứng liền kề nhau rồi gộp ô tự động"
                  >
                    <ArrowUpDown className="w-3.5 h-3.5 text-teal-200" />
                    <span>Xếp nhóm khối &amp; Gộp</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsScheduleMergeMode((prev) => {
                        const next = !prev;
                        if (!next) setMergeSelection(null);
                        return next;
                      });
                    }}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 border transition ${
                      isScheduleMergeMode
                        ? 'bg-amber-500 hover:bg-amber-600 text-white border-amber-600 shadow-2xs'
                        : 'bg-white hover:bg-indigo-100 text-indigo-800 border-indigo-300'
                    }`}
                    title="Bật chế độ chọn trực tiếp các ô/dòng/cột trong bảng để gộp ngang, gộp dọc, gộp khối hoặc tách ô tùy ý"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>{isScheduleMergeMode ? 'Đang chọn ô gộp/tách (Xong)' : 'Gộp / Tách ô tùy chỉnh'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAutoMergeOptions((v) => !v)}
                    className="px-2 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition"
                    title="Chọn các cột sẽ tự động gộp khi bấm Gộp tự động"
                  >
                    <Sliders className="w-3 h-3 text-slate-500" />
                    <span>Cột gộp</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const sel = getNormalizedSelectionBounds();
                      const anchorRow =
                        (sel ? filteredWeeklyScheduleRows[sel.maxR] : null) ||
                        filteredWeeklyScheduleRows[filteredWeeklyScheduleRows.length - 1];
                      if (anchorRow) handleInsertScheduleRowAt(anchorRow.id, 'below');
                    }}
                    className="px-2 py-1.5 bg-white hover:bg-emerald-50 text-emerald-700 border border-emerald-300 rounded-lg text-[11px] font-bold flex items-center gap-1 transition"
                    title="Chèn thêm 1 hàng mới vào bảng kế hoạch tuần"
                  >
                    <PlusCircle className="w-3 h-3" />
                    <span>+ Hàng</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleInsertScheduleColumn(scheduleColumns.length)}
                    disabled={scheduleColumns.length >= 14}
                    className="px-2 py-1.5 bg-white hover:bg-blue-50 text-blue-700 border border-blue-300 disabled:opacity-40 rounded-lg text-[11px] font-bold flex items-center gap-1 transition"
                    title="Chèn thêm 1 cột tùy chỉnh mới vào bảng (tự lưu & đồng bộ khi In A4 / Xuất Word)"
                  >
                    <PlusCircle className="w-3 h-3" />
                    <span>+ Cột</span>
                  </button>
                  <div className="inline-flex items-center rounded-lg border border-slate-300 bg-white overflow-hidden">
                    <button
                      type="button"
                      disabled={scheduleUndoStack.length === 0}
                      onClick={handleUndoSchedule}
                      className="px-2 py-1.5 hover:bg-slate-100 text-slate-700 disabled:opacity-35 disabled:cursor-not-allowed text-[11px] font-bold flex items-center gap-1 border-r border-slate-200 transition"
                      title="Hoàn tác thao tác bảng kế hoạch tuần (Ctrl+Z)"
                    >
                      <Undo2 className="w-3.5 h-3.5" />
                      <span>Undo{scheduleUndoStack.length > 0 ? ` (${scheduleUndoStack.length})` : ''}</span>
                    </button>
                    <button
                      type="button"
                      disabled={scheduleRedoStack.length === 0}
                      onClick={handleRedoSchedule}
                      className="px-2 py-1.5 hover:bg-slate-100 text-slate-700 disabled:opacity-35 disabled:cursor-not-allowed text-[11px] font-bold flex items-center gap-1 transition"
                      title="Làm lại thao tác vừa hoàn tác (Ctrl+Y)"
                    >
                      <Redo2 className="w-3.5 h-3.5" />
                      <span>Redo</span>
                    </button>
                  </div>
                  {activeMergedCount > 0 && (
                    <button
                      type="button"
                      onClick={handleUnmergeAllScheduleCells}
                      className="px-2.5 py-1.5 bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 rounded-lg text-xs font-bold flex items-center gap-1 transition"
                      title="Tách tất cả các ô đã gộp về dạng từng dòng riêng biệt"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Tách tất cả ({activeMergedCount})</span>
                    </button>
                  )}
                </div>
                <span className="text-[11px] font-medium text-indigo-900/80">
                  {activeMergedCount > 0
                    ? `Đang gộp ${activeMergedCount} vùng ô · ${scheduleColumns.length} cột · Tự lưu & đồng bộ Word/DOCX`
                    : 'Chuột phải vào bất kỳ ô nào để gộp ô, dời dòng, chèn hàng/cột, sao chép & Undo/Redo'}
                </span>
              </div>

              {/* Column selection options for Auto-Merge */}
              {showAutoMergeOptions && (
                <div className="flex flex-wrap items-center gap-3 pt-1.5 border-t border-indigo-200/70 text-[11.5px] text-slate-700">
                  <span className="font-bold text-indigo-900">Cột tự động gộp cùng khối – chung bài:</span>
                  {(
                    [
                      ['dayOfWeek', 'Thứ / Buổi'],
                      ['lessonTitle', 'Bài học'],
                      ['ppct', 'PPCT'],
                      ['integrationNotes', 'ND Tích hợp/điều chỉnh'],
                      ['equipment', 'ĐDDH']
                    ] as Array<[keyof AutoMergeColumnOptions, string]>
                  ).map(([key, label]) => (
                    <label key={key} className="inline-flex items-center gap-1.5 cursor-pointer select-none font-medium">
                      <input
                        type="checkbox"
                        checked={Boolean(autoMergeCols[key])}
                        onChange={(e) =>
                          setAutoMergeCols((prev) => ({ ...prev, [key]: e.target.checked }))
                        }
                        className="rounded border-indigo-400 text-indigo-600 focus:ring-indigo-500"
                      />
                      <span>{label}</span>
                    </label>
                  ))}
                </div>
              )}

              {/* Interactive Manual Merge / Unmerge Action Strip */}
              {isScheduleMergeMode && (() => {
                const sel = getNormalizedSelectionBounds();
                const canMerge = Boolean(sel && (sel.rowCount > 1 || sel.colCount > 1));
                const selHasMergedCell = Boolean(
                  sel &&
                    (() => {
                      const rowIdSet = new Set(
                        filteredWeeklyScheduleRows.slice(sel.minR, sel.maxR + 1).map((r) => r.id)
                      );
                      return scheduleMerges.some((reg) => {
                        if (!reg.rowIds.some((id) => rowIdSet.has(id))) return false;
                        const regEndC = reg.startCol + reg.colSpan - 1;
                        return !(regEndC < sel.minC || reg.startCol > sel.maxC);
                      });
                    })()
                );
                return (
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-amber-300/80 bg-amber-50/90 -mx-2.5 -mb-2.5 px-2.5 py-2 rounded-b-xl">
                    <div className="text-[11.5px] text-amber-950 font-medium">
                      {sel ? (
                        <span>
                          Đang chọn:{' '}
                          <strong className="text-indigo-800">
                            {sel.rowCount} dòng × {sel.colCount} cột
                          </strong>{' '}
                          ({scheduleColumns[sel.minC]?.label || ''}
                          {sel.colCount > 1 ? ` → ${scheduleColumns[sel.maxC]?.label || ''}` : ''}, dòng{' '}
                          {sel.minR + 1}
                          {sel.rowCount > 1 ? `–${sel.maxR + 1}` : ''})
                        </span>
                      ) : (
                        <span>
                          Kéo chuột hoặc chạm ô đầu rồi chạm ô cuối (gộp ô, di chuyển dòng vượt khối gộp, sao chép Ctrl+C / dán Ctrl+V).
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <button
                        type="button"
                        disabled={!canMerge}
                        onClick={handleMergeSelectedCells}
                        className="px-3 py-1 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-45 disabled:cursor-not-allowed text-white rounded-lg text-xs font-bold flex items-center gap-1 shadow-2xs transition"
                      >
                        <Layers className="w-3.5 h-3.5" />
                        <span>Gộp vùng chọn</span>
                      </button>
                      <button
                        type="button"
                        disabled={!selHasMergedCell}
                        onClick={handleUnmergeSelectedCells}
                        className="px-2.5 py-1 bg-rose-600 hover:bg-rose-700 disabled:opacity-45 disabled:cursor-not-allowed text-white rounded-lg text-xs font-bold flex items-center gap-1 shadow-2xs transition"
                      >
                        <Scissors className="w-3.5 h-3.5" />
                        <span>Tách ô chọn</span>
                      </button>
                      {sel && (
                        <button
                          type="button"
                          onClick={() => setMergeSelection(null)}
                          className="px-2 py-1 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-lg text-xs font-semibold"
                        >
                          Bỏ chọn
                        </button>
                      )}
                      {!isEditMode && (
                        <button
                          type="button"
                          onClick={() => setIsEditMode(true)}
                          className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold flex items-center gap-1"
                          title="Bật chế độ chỉnh sửa trực tiếp chữ trong các ô đã gộp hoặc đổi thứ tự dòng"
                        >
                          <Edit3 className="w-3 h-3" />
                          <span>Sửa chữ / Đổi dòng</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* BẢNG KẾ HOẠCH 7 CỘT CHUẨN MẪU BỘ GIÁO ÁN 3 KHỐI CHUNG */}
            <div className="space-y-2 mb-6">
              {/* Mobile Readable Schedule Cards (< md, never printed; hidden when editing or merging so user can use full 7-col table) */}
              {!isEditMode && !isScheduleMergeMode && (
                <div className="md:hidden print:hidden space-y-2.5 mt-2">
                  {filteredWeeklyScheduleRows.map((row) => (
                    <div
                      key={`m_sched_${row.id}`}
                      className="p-3 rounded-xl border border-slate-200 bg-slate-50/60 space-y-1.5 text-[12.5px]"
                    >
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <span className="font-bold text-slate-900">
                          {row.dayOfWeek} · Tiết {row.period} · Lớp {row.className}
                        </span>
                        <span className="text-[11px] font-bold text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-md tabular-nums">
                          PPCT {row.ppct}
                        </span>
                      </div>
                      <p className="font-semibold text-slate-900 leading-snug">{row.lessonTitle}</p>
                      {row.integrationNotes && (
                        <p className="text-[11.5px] text-slate-700 leading-snug">
                          <span className="font-semibold text-slate-600">Tích hợp/ĐC:</span> {row.integrationNotes}
                        </p>
                      )}
                      {row.equipment && (
                        <p className="text-[11.5px] text-slate-600">
                          <span className="font-semibold">ĐDDH:</span> {row.equipment}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Desktop, Edit Mode, Merge Mode & A4 Print 7-Column Table */}
              <div className={`${!isEditMode && !isScheduleMergeMode ? 'hidden md:block print:block' : 'block'} overflow-x-auto print:overflow-visible`}>
                {!isCustomScheduleCols ? (
                  <ColumnWidthToolbar
                    tableKey="weeklySchedule"
                    widths={scheduleCols.widths}
                    isCustomized={scheduleCols.isCustomized}
                    onReset={scheduleCols.resetWidths}
                    className="mb-1.5"
                  />
                ) : (
                  <div className="no-print mb-1.5 flex items-center justify-between px-2.5 py-1 rounded-lg bg-blue-50/80 border border-blue-200 text-[11px] text-blue-900">
                    <span className="font-semibold">
                      Bảng đang có {scheduleColumns.length} cột (đã tùy chỉnh cột) · Tự cân tỷ lệ 100% khi In A4 &amp; Xuất Word/DOCX
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        pushScheduleSnapshot();
                        updateScheduleColumns(DEFAULT_SCHEDULE_COLUMNS.map((c) => ({ ...c })));
                        updateScheduleMerges([]);
                        showToast('🔄 Đã khôi phục 7 cột chuẩn mặc định.');
                      }}
                      className="px-2 py-0.5 rounded bg-white hover:bg-blue-100 border border-blue-300 text-blue-800 font-bold"
                    >
                      Khôi phục 7 cột chuẩn
                    </button>
                  </div>
                )}
                <table
                  data-schedule-table="true"
                  data-custom-context-menu="true"
                  className={`w-full table-fixed min-w-[720px] print:min-w-0 border-collapse border border-slate-600 text-xs mt-1 ${
                    isScheduleMergeMode ? 'select-none' : ''
                  }`}
                >
                  <colgroup>
                    {effectiveScheduleWidths.map((w, idx) => (
                      <col key={scheduleColumns[idx]?.id || idx} style={{ width: `${w}%` }} />
                    ))}
                  </colgroup>
                  <thead>
                    <tr className="bg-slate-100 text-slate-900 font-bold border-b border-slate-600 text-center">
                      {scheduleColumns.map((col, colIdx) => (
                        <th
                          key={col.id}
                          className={`relative border border-slate-600 ${
                            col.builtInKey === 'period' || col.builtInKey === 'ppct'
                              ? 'p-1'
                              : col.builtInKey === 'className'
                              ? 'p-1.5'
                              : 'p-2'
                          } select-none`}
                        >
                          {isEditMode ? (
                            <div className="flex items-center justify-center gap-0.5">
                              <input
                                type="text"
                                value={col.label}
                                onChange={(e) => handleRenameScheduleColumn(colIdx, e.target.value)}
                                className="w-full text-center text-xs font-bold bg-white/80 hover:bg-white focus:bg-white border border-transparent focus:border-indigo-400 rounded px-0.5 py-0.5 outline-none"
                                title="Bấm để đổi tên tiêu đề cột"
                              />
                              {!col.isBuiltIn && (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteScheduleColumn(colIdx)}
                                  className="shrink-0 p-0.5 rounded bg-rose-100 hover:bg-rose-200 text-rose-700 no-print"
                                  title={`Xóa cột tự thêm "${col.label}"`}
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          ) : (
                            col.label
                          )}
                          {!isCustomScheduleCols && colIdx < scheduleColumns.length - 1 && (
                            <ColumnResizeHandle
                              colIndex={colIdx}
                              widths={scheduleCols.widths}
                              activeDividerIndex={scheduleCols.activeDividerIndex}
                              onStartResize={scheduleCols.startResize}
                              onReset={scheduleCols.resetWidths}
                              variant="header"
                            />
                          )}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filteredWeeklyScheduleRows.map((row, rIdx) => {
                      const rowCells = scheduleMergeGrid[rIdx] || [];
                      const selBounds = getNormalizedSelectionBounds();
                      return (
                        <tr key={row.id} className="hover:bg-slate-50/50">
                          {rowCells.map((cell, cIdx) => {
                            if (cell.hidden) return null;
                            const colDef = scheduleColumns[cIdx];
                            const builtInKey = colDef?.builtInKey;
                            const isMerged = cell.rowSpan > 1 || cell.colSpan > 1;
                            const isSelected = Boolean(
                              selBounds &&
                                (isScheduleMergeMode ||
                                  selBounds.rowCount > 1 ||
                                  selBounds.colCount > 1 ||
                                  editorContextMenu?.kind === 'schedule_table') &&
                                !(
                                  rIdx + cell.rowSpan - 1 < selBounds.minR ||
                                  rIdx > selBounds.maxR ||
                                  cIdx + cell.colSpan - 1 < selBounds.minC ||
                                  cIdx > selBounds.maxC
                                )
                            );
                            const cellStyle =
                              scheduleCellStyles[getScheduleCellStyleKey(row.id, cIdx)] || {};
                            const mergedCustomText =
                              cell.colSpan > 1 && cell.region && cell.region.mergedText !== undefined
                                ? cell.region.mergedText
                                : null;
                            const alignCls =
                              cellStyle.vAlign === 'top'
                                ? 'align-top'
                                : cellStyle.vAlign === 'bottom'
                                ? 'align-bottom'
                                : cellStyle.vAlign === 'middle' || isMerged
                                ? 'align-middle'
                                : 'align-top';
                            const baseColCls =
                              builtInKey === 'dayOfWeek'
                                ? 'p-1.5 text-center font-bold'
                                : builtInKey === 'period'
                                ? 'p-1 text-center font-semibold'
                                : builtInKey === 'className'
                                ? 'p-1.5 text-center font-bold text-slate-800'
                                : builtInKey === 'lessonTitle'
                                ? 'p-2 font-medium leading-relaxed'
                                : builtInKey === 'ppct'
                                ? 'p-1 text-center font-bold text-blue-900'
                                : builtInKey === 'integrationNotes'
                                ? 'p-2 leading-relaxed text-slate-700 text-[11px]'
                                : builtInKey === 'equipment'
                                ? 'p-2 text-center text-slate-700 text-[11px]'
                                : 'p-2 leading-relaxed text-slate-800 text-[11px]';

                            const customTextAlignCls =
                              cellStyle.align === 'left'
                                ? '!text-left'
                                : cellStyle.align === 'center'
                                ? '!text-center'
                                : cellStyle.align === 'right'
                                ? '!text-right'
                                : '';
                            const customFontCls = [
                              cellStyle.bold === true ? '!font-bold' : cellStyle.bold === false ? '!font-normal' : '',
                              cellStyle.italic ? 'italic' : '',
                              cellStyle.underline ? 'underline' : ''
                            ]
                              .filter(Boolean)
                              .join(' ');

                            const tdInlineStyle: React.CSSProperties = {
                              ...(cellStyle.fontSize ? { fontSize: `${cellStyle.fontSize}pt` } : {}),
                              ...(cellStyle.textColor ? { color: cellStyle.textColor } : {}),
                              ...(cellStyle.bgColor && !isSelected ? { backgroundColor: cellStyle.bgColor } : {})
                            };

                            const inputInheritedStyle: React.CSSProperties = {
                              ...(cellStyle.fontSize ? { fontSize: `${cellStyle.fontSize}pt` } : {}),
                              ...(cellStyle.textColor ? { color: cellStyle.textColor } : {}),
                              ...(cellStyle.align ? { textAlign: cellStyle.align } : {}),
                              ...(cellStyle.bold === true ? { fontWeight: 700 } : cellStyle.bold === false ? { fontWeight: 400 } : {}),
                              ...(cellStyle.italic ? { fontStyle: 'italic' } : {}),
                              ...(cellStyle.underline ? { textDecoration: 'underline' } : {})
                            };

                            const selectionCls = isSelected
                              ? 'bg-indigo-100/90 ring-2 ring-inset ring-indigo-500'
                              : isScheduleMergeMode && isMerged && !cellStyle.bgColor
                              ? 'bg-emerald-50/60'
                              : '';

                            const interactiveCls = isScheduleMergeMode
                              ? 'cursor-cell transition-colors hover:bg-indigo-50/70'
                              : '';

                            const renderCellContent = () => {
                              // Multi-column horizontal / block merged cell
                              if (cell.colSpan > 1) {
                                const displayVal =
                                  mergedCustomText !== null
                                    ? mergedCustomText
                                    : getRowCellRawText(row, cIdx, scheduleColumns);
                                return isEditMode ? (
                                  <textarea
                                    value={displayVal}
                                    style={inputInheritedStyle}
                                    onChange={(e) =>
                                      handleMergedScheduleCellChange(cell, row, cIdx, e.target.value)
                                    }
                                    rows={Math.max(2, Math.min(4, cell.rowSpan))}
                                    className="w-full p-1 text-xs border border-indigo-400 rounded bg-white text-center font-medium"
                                  />
                                ) : (
                                  <div className="whitespace-pre-line">{displayVal}</div>
                                );
                              }

                              // Standard or vertically-merged built-in columns
                              if (builtInKey === 'dayOfWeek') {
                                return isEditMode ? (
                                  <input
                                    type="text"
                                    value={row.dayOfWeek}
                                    style={inputInheritedStyle}
                                    onChange={(e) =>
                                      handleMergedScheduleCellChange(cell, row, cIdx, e.target.value)
                                    }
                                    className="w-full text-center text-xs p-1 border border-blue-300 rounded font-bold bg-white"
                                  />
                                ) : (
                                  row.dayOfWeek
                                );
                              }
                              if (builtInKey === 'period') {
                                return isEditMode ? (
                                  <input
                                    type="number"
                                    value={Number.isFinite(row.period) ? row.period : ''}
                                    style={inputInheritedStyle}
                                    onChange={(e) =>
                                      handleMergedScheduleCellChange(
                                        cell,
                                        row,
                                        cIdx,
                                        parseInt(e.target.value, 10) || 1
                                      )
                                    }
                                    className="w-full text-center text-xs p-1 border border-blue-300 rounded bg-white"
                                  />
                                ) : (
                                  row.period
                                );
                              }
                              if (builtInKey === 'className') {
                                return isEditMode ? (
                                  <div className="space-y-1">
                                    <input
                                      type="text"
                                      value={row.className}
                                      style={inputInheritedStyle}
                                      onChange={(e) =>
                                        handleMergedScheduleCellChange(cell, row, cIdx, e.target.value)
                                      }
                                      className="w-full text-center text-xs p-1 border border-blue-300 rounded font-bold bg-white"
                                    />
                                    {cell.rowSpan === 1 && (
                                      <div className="flex items-center justify-center gap-0.5 no-print">
                                        <button
                                          type="button"
                                          onClick={() => handleMoveScheduleRow(row.id, -1)}
                                          disabled={rIdx === 0}
                                          className="p-0.5 rounded bg-slate-100 hover:bg-blue-100 text-slate-700 disabled:opacity-30"
                                          title="Đưa dòng này lên trên (tự vượt qua khối gộp liền trên)"
                                        >
                                          <ChevronUp className="w-3 h-3" />
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => handleMoveScheduleRow(row.id, 1)}
                                          disabled={rIdx === filteredWeeklyScheduleRows.length - 1}
                                          className="p-0.5 rounded bg-slate-100 hover:bg-blue-100 text-slate-700 disabled:opacity-30"
                                          title="Đưa dòng này xuống dưới (tự vượt qua khối gộp liền dưới)"
                                        >
                                          <ChevronDown className="w-3 h-3" />
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => handleDuplicateScheduleRow(row.id)}
                                          className="p-0.5 rounded bg-emerald-50 hover:bg-emerald-100 text-emerald-700"
                                          title="Thêm 1 dòng lớp mới cùng bài học phía dưới"
                                        >
                                          <PlusCircle className="w-3 h-3" />
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => handleDeleteScheduleRow(row.id)}
                                          className="p-0.5 rounded bg-rose-50 hover:bg-rose-100 text-rose-600"
                                          title="Xóa dòng này"
                                        >
                                          <Trash2 className="w-3 h-3" />
                                        </button>
                                      </div>
                                    )}
                                  </div>
                                ) : (
                                  row.className
                                );
                              }
                              if (builtInKey === 'lessonTitle') {
                                return isEditMode ? (
                                  <textarea
                                    value={row.lessonTitle}
                                    style={inputInheritedStyle}
                                    onChange={(e) =>
                                      handleMergedScheduleCellChange(cell, row, cIdx, e.target.value)
                                    }
                                    rows={Math.max(2, Math.min(4, cell.rowSpan))}
                                    className="w-full p-1 text-xs border border-blue-300 rounded bg-white"
                                  />
                                ) : (
                                  row.lessonTitle
                                );
                              }
                              if (builtInKey === 'ppct') {
                                return isEditMode ? (
                                  <input
                                    type="number"
                                    value={Number.isFinite(row.ppct) ? row.ppct : ''}
                                    style={inputInheritedStyle}
                                    onChange={(e) =>
                                      handleMergedScheduleCellChange(
                                        cell,
                                        row,
                                        cIdx,
                                        parseInt(e.target.value, 10) || 1
                                      )
                                    }
                                    className="w-full text-center text-xs p-1 border border-blue-300 rounded font-bold bg-white"
                                  />
                                ) : (
                                  row.ppct
                                );
                              }
                              if (builtInKey === 'integrationNotes') {
                                return isEditMode ? (
                                  <textarea
                                    value={row.integrationNotes}
                                    style={inputInheritedStyle}
                                    onChange={(e) =>
                                      handleMergedScheduleCellChange(cell, row, cIdx, e.target.value)
                                    }
                                    rows={Math.max(3, Math.min(5, cell.rowSpan + 1))}
                                    className="w-full p-1 text-xs border border-blue-300 rounded bg-white"
                                  />
                                ) : (
                                  <div className="whitespace-pre-line">{row.integrationNotes}</div>
                                );
                              }
                              if (builtInKey === 'equipment') {
                                return isEditMode ? (
                                  <textarea
                                    value={row.equipment}
                                    style={inputInheritedStyle}
                                    onChange={(e) =>
                                      handleMergedScheduleCellChange(cell, row, cIdx, e.target.value)
                                    }
                                    rows={Math.max(2, Math.min(4, cell.rowSpan))}
                                    className="w-full text-center text-xs p-1 border border-blue-300 rounded bg-white"
                                  />
                                ) : (
                                  row.equipment
                                );
                              }

                              // Custom inserted column
                              const customVal = colDef ? row.extraCells?.[colDef.id] || '' : '';
                              return isEditMode ? (
                                <textarea
                                  value={customVal}
                                  placeholder="Nhập nội dung..."
                                  style={inputInheritedStyle}
                                  onChange={(e) =>
                                    handleMergedScheduleCellChange(cell, row, cIdx, e.target.value)
                                  }
                                  rows={Math.max(2, Math.min(4, cell.rowSpan))}
                                  className="w-full p-1 text-xs border border-blue-300 rounded bg-white"
                                />
                              ) : (
                                <div className="whitespace-pre-line">{customVal}</div>
                              );
                            };

                            return (
                              <td
                                key={`c_${rIdx}_${colDef?.id || cIdx}`}
                                rowSpan={cell.rowSpan > 1 ? cell.rowSpan : undefined}
                                colSpan={cell.colSpan > 1 ? cell.colSpan : undefined}
                                style={tdInlineStyle}
                                onMouseDown={(e) => handleScheduleCellMouseDown(rIdx, cIdx, cell, e)}
                                onMouseEnter={() => handleScheduleCellMouseEnter(rIdx, cIdx, cell)}
                                onContextMenu={(e) => handleScheduleCellContextMenu(rIdx, cIdx, cell, row, e)}
                                title="Nhấp chuột phải để gộp/tách ô, dời dòng, chèn hàng/cột, sao chép & Undo/Redo"
                                className={`relative border border-slate-600 ${baseColCls} ${alignCls} ${customTextAlignCls} ${customFontCls} ${selectionCls} ${interactiveCls}`}
                              >
                                {renderCellContent()}
                                {isScheduleMergeMode && isMerged && (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      pushScheduleSnapshot();
                                      updateScheduleMerges(
                                        unmergeScheduleAtCell(scheduleMerges, row.id, cIdx)
                                      );
                                      setMergeSelection(null);
                                    }}
                                    className="absolute top-0.5 right-0.5 px-1 py-0.5 rounded bg-white/90 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[9.5px] font-bold leading-none shadow-2xs no-print"
                                    title="Tách riêng ô gộp này"
                                  >
                                    Tách
                                  </button>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* CÁC BÀI DẠY CHI TIẾT THEO TỪNG TIẾT */}
        {displayedPlans.map((plan, planIdx) => {
          const isSingle = viewMode === 'single';
          const planKey = getPlanVersionKey(plan.week, plan.grade, plan.lessonNum);
          const planVersions = getVersionsForPlan(planVersionStore, plan.week, plan.grade, plan.lessonNum);
          const activeVer = getPreferredVersionForPlan(planVersionStore, plan.week, plan.grade, plan.lessonNum);
          const bestVer = getBestVersionForPlan(planVersionStore, plan.week, plan.grade, plan.lessonNum);
          const isCurrentBest = Boolean(activeVer && (activeVer.isStarredBest || activeVer.status === 'best'));

          return (
            <div key={plan.id} className="official-lesson-page mb-12 print:mb-0 print:break-after-page">
              {/* Per-Lesson Version Status & Quick Actions Strip (hidden when printing) */}
              <div className="mb-4 px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs no-print">
                <div className="flex items-center gap-2 flex-wrap text-slate-600 tabular-nums">
                  <span className="font-bold text-slate-900">
                    K{plan.grade} · Tiết {plan.lessonNum}
                  </span>
                  <span aria-hidden="true">·</span>
                  {activeVer ? (
                    <>
                      <span
                        className={`font-semibold inline-flex items-center gap-1 ${
                          isCurrentBest
                            ? 'text-amber-700'
                            : activeVer.status === 'draft'
                            ? 'text-blue-700'
                            : 'text-emerald-700'
                        }`}
                      >
                        {isCurrentBest ? (
                          <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                        ) : activeVer.status === 'draft' ? (
                          <FileEdit className="w-3.5 h-3.5" />
                        ) : (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        )}
                        Phiên bản #{activeVer.versionNumber} (
                        {isCurrentBest
                          ? 'Hoàn hảo nhất'
                          : activeVer.status === 'draft'
                          ? 'Bản nháp đang sửa dở'
                          : 'Đã lưu chính thức'}
                        )
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 text-slate-500">
                        <Clock className="w-3 h-3" />
                        {formatRelativeTimeVi(activeVer.updatedAt)}
                      </span>
                    </>
                  ) : (
                    <span className="text-slate-500">Bản mặc định SGK (chưa có chỉnh sửa)</span>
                  )}
                </div>

                <div className="flex items-center gap-1.5 flex-wrap">
                  {bestVer && activeVer?.versionId !== bestVer.versionId && onLoadPlanVersion && (
                    <button
                      type="button"
                      onClick={() => {
                        if (isGuest && onRequireAuth) {
                          onRequireAuth('Tải phiên bản hoàn hảo nhất');
                          return;
                        }
                        onLoadPlanVersion(planKey, bestVer.versionId);
                      }}
                      className="px-2.5 py-1 rounded-md text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-300 hover:bg-amber-100 flex items-center gap-1 whitespace-nowrap shrink-0 transition"
                    >
                      <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                      <span>Tải bản hoàn hảo (v{bestVer.versionNumber})</span>
                      {isGuest && <Lock className="w-3 h-3 text-amber-600" />}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      if (isGuest && onRequireAuth) {
                        onRequireAuth('Đánh dấu phiên bản hoàn hảo nhất');
                        return;
                      }
                      const freshPlan =
                        (plan.id.startsWith('custom_tpl_') ? customPlanState : latestPlansRef.current.find((x) => x.id === plan.id)) ||
                        plan;
                      if (activeVer && onToggleBestVersion) {
                        onToggleBestVersion(planKey, activeVer.versionId);
                      } else if (onSaveOfficialVersion) {
                        const baseline = buildBaselinePlanForSlot(
                          freshPlan.grade as GradeLevel,
                          freshPlan.lessonNum,
                          `k${freshPlan.grade}_t${freshPlan.lessonNum}`
                        );
                        onSaveOfficialVersion(freshPlan, undefined, true, baseline, true);
                      }
                    }}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border flex items-center gap-1 whitespace-nowrap shrink-0 transition ${
                      isCurrentBest
                        ? 'bg-amber-100 text-amber-900 border-amber-300'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-amber-400 hover:text-amber-800'
                    }`}
                  >
                    <Star className={`w-3 h-3 ${isCurrentBest ? 'fill-amber-500 text-amber-500' : 'text-slate-400'}`} />
                    <span>{isCurrentBest ? 'Hoàn hảo nhất' : 'Chọn hoàn hảo'}</span>
                    {isGuest && <Lock className="w-3 h-3 text-amber-500" />}
                  </button>

                  {onSaveOfficialVersion && (
                    <button
                      type="button"
                      onClick={() => {
                        if (isGuest && onRequireAuth) {
                          onRequireAuth('Lưu phiên bản giáo án mới');
                          return;
                        }
                        flushPendingDraft();
                        const freshPlan =
                          (plan.id.startsWith('custom_tpl_') ? customPlanState : latestPlansRef.current.find((x) => x.id === plan.id)) ||
                          plan;
                        const baseline = buildBaselinePlanForSlot(
                          freshPlan.grade as GradeLevel,
                          freshPlan.lessonNum,
                          `k${freshPlan.grade}_t${freshPlan.lessonNum}`
                        );
                        onSaveOfficialVersion(freshPlan, undefined, false, baseline, true);
                        setAutoDraftStatus('saved');
                      }}
                      className="px-2.5 py-1 rounded-md text-[11px] font-semibold bg-emerald-600 hover:bg-emerald-700 text-white flex items-center gap-1 whitespace-nowrap shrink-0 transition"
                    >
                      <Save className="w-3 h-3" />
                      <span>Lưu phiên bản</span>
                      {isGuest && <Lock className="w-3 h-3 text-amber-200" />}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      if (isGuest && onRequireAuth) {
                        onRequireAuth('Xem Lịch sử các phiên bản đã lưu');
                        return;
                      }
                      setVersionModalInitialKey(planKey);
                      setIsVersionModalOpen(true);
                    }}
                    className="px-2.5 py-1 rounded-md text-[11px] font-semibold bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 flex items-center gap-1 whitespace-nowrap shrink-0 transition tabular-nums"
                  >
                    <History className="w-3 h-3 text-blue-600" />
                    <span>Lịch sử ({planVersions.length})</span>
                    {isGuest && <Lock className="w-3 h-3 text-amber-500" />}
                  </button>
                </div>
              </div>

              {!isEn && (() => {
                const rows = Array.isArray(plan.rows) ? plan.rows : [];
                const equipmentStr = [
                  plan.locationEquipment?.teacherTools,
                  plan.locationEquipment?.studentTools
                ]
                  .filter(Boolean)
                  .join('; ');
                const hasObjectives = Boolean(
                  plan.specialCompetencies?.basicMovement ||
                    plan.specialCompetencies?.healthCare ||
                    plan.specialCompetencies?.sportsCompetency
                );
                const hasCompetenciesAndQualities = Boolean(
                  (plan.generalCompetencies?.autonomy || plan.generalCompetencies?.collaboration) &&
                    (plan.qualities?.diligence || plan.qualities?.responsibility || plan.qualities?.honesty)
                );
                const hasInclusiveSupport = Boolean(
                  plan.specialCompetencies?.disabledStudents?.trim() ||
                    plan.generalCompetencies?.disabledStudents?.trim() ||
                    plan.qualities?.disabledStudents?.trim()
                );
                const hasIntegrations = Boolean(
                  plan.integrations?.addressContent?.trim() ||
                    plan.integrations?.digitalSkill?.trim() ||
                    (plan.integrations?.domains && plan.integrations.domains.length > 0)
                );
                const hasEquipmentAndVenue = Boolean(
                  plan.locationEquipment?.location?.trim() &&
                    (plan.locationEquipment?.teacherTools?.trim() || plan.locationEquipment?.studentTools?.trim())
                );
                const hasQuantifiedLvd = rows.some((r) => Boolean(r.lvd && /\d/.test(r.lvd)));
                const hasVisualsOrFormations = rows.some(
                  (r) =>
                    Boolean(r.contentImgUrl || r.hsImgUrl) ||
                    (Array.isArray(r.contentImages) && r.contentImages.length > 0) ||
                    (Array.isArray(r.hsImages) && r.hsImages.length > 0) ||
                    /đội hình|hàng ngang|vòng tròn|sơ đồ/i.test(`${r.gv || ''} ${r.hs || ''}`)
                );
                const bodySample = rows
                  .map((r) => `${r.content || ''} ${r.gv || ''} ${r.hs || ''}`)
                  .join(' ')
                  .slice(0, 2500);
                const hasCommonErrorsOrDrills = /sửa sai|lỗi sai|chú ý|tổ|nhóm|trò chơi/i.test(bodySample);

                const objectivesExcerpt = [
                  plan.specialCompetencies?.basicMovement && `VĐCB: ${plan.specialCompetencies.basicMovement}`,
                  plan.specialCompetencies?.healthCare && `CSSK: ${plan.specialCompetencies.healthCare}`,
                  plan.specialCompetencies?.sportsCompetency && `HĐTT: ${plan.specialCompetencies.sportsCompetency}`
                ]
                  .filter(Boolean)
                  .join(' · ');

                const competenciesExcerpt = [
                  plan.generalCompetencies?.autonomy && `Tự chủ: ${plan.generalCompetencies.autonomy}`,
                  plan.generalCompetencies?.collaboration && `Hợp tác: ${plan.generalCompetencies.collaboration}`,
                  plan.qualities?.diligence && `Chăm chỉ: ${plan.qualities.diligence}`,
                  plan.qualities?.responsibility && `Trách nhiệm: ${plan.qualities.responsibility}`
                ]
                  .filter(Boolean)
                  .join(' · ');

                const inclusiveExcerpt = [
                  plan.specialCompetencies?.disabledStudents,
                  plan.generalCompetencies?.disabledStudents,
                  plan.qualities?.disabledStudents
                ]
                  .map((s) => s?.trim())
                  .filter(Boolean)
                  .join(' · ');

                const integrationExcerpt = [
                  plan.integrations?.addressLabel && `[${plan.integrations.addressLabel}]`,
                  plan.integrations?.addressContent,
                  plan.integrations?.digitalSkill && `NLS: ${plan.integrations.digitalSkill}`
                ]
                  .filter(Boolean)
                  .join(' — ');

                const equipmentExcerpt = [
                  plan.locationEquipment?.location && `Địa điểm: ${plan.locationEquipment.location}`,
                  plan.locationEquipment?.teacherTools && `GV: ${plan.locationEquipment.teacherTools}`,
                  plan.locationEquipment?.studentTools && `HS: ${plan.locationEquipment.studentTools}`
                ]
                  .filter(Boolean)
                  .join(' | ');

                const structureItems = rows
                  .map((r) => cleanAuditExcerpt(String(r.content || '').split('\n')[0], 56))
                  .filter(Boolean)
                  .slice(0, 6);

                const lvdExcerpts = rows
                  .map((r) => cleanAuditExcerpt(r.lvd, 48))
                  .filter((s) => Boolean(s && /\d/.test(s)))
                  .slice(0, 5);

                const totalMinutesLabel = extractMinutesTotalLabel(rows.map((r) => r.lvd));

                let contentImgCount = 0;
                let formationCount = 0;
                const mediaTitles: string[] = [];
                rows.forEach((r) => {
                  if (Array.isArray(r.contentImages) && r.contentImages.length > 0) {
                    contentImgCount += r.contentImages.length;
                    r.contentImages.forEach((img) => {
                      if (img?.title) mediaTitles.push(img.title);
                    });
                  } else if (r.contentImgUrl) {
                    contentImgCount += 1;
                    if (r.contentImgTitle) mediaTitles.push(r.contentImgTitle);
                  }
                  if (Array.isArray(r.hsImages) && r.hsImages.length > 0) {
                    formationCount += r.hsImages.length;
                    r.hsImages.forEach((img) => {
                      if (img?.title) mediaTitles.push(img.title);
                    });
                  } else if (r.hsImgUrl) {
                    formationCount += 1;
                    if (r.hsImgTitle) mediaTitles.push(r.hsImgTitle);
                  }
                });
                const visualsSummary =
                  contentImgCount > 0 || formationCount > 0
                    ? `Đang gắn ${contentImgCount} ảnh động tác & ${formationCount} sơ đồ đội hình${
                        mediaTitles.length > 0 ? ` (${mediaTitles.slice(0, 3).join(', ')})` : ''
                      }.`
                    : hasVisualsOrFormations
                      ? 'Có mô tả bố trí đội hình trực tiếp trong cột Hoạt động GV/HS.'
                      : undefined;

                const drillsRow = rows.find((r) => /luyện tập|sửa sai|trò chơi|tổ|nhóm/i.test(`${r.content || ''} ${r.gv || ''}`));
                const drillsOrErrorsExcerpt = drillsRow
                  ? cleanAuditExcerpt(`${drillsRow.content || ''}: ${drillsRow.gv || ''}`, 185)
                  : undefined;

                const assessRow = rows.find((r) => /nhận xét|đánh giá|tuyên dương|vận dụng/i.test(`${r.content || ''} ${r.gv || ''}`));
                const assessmentExcerpt = assessRow
                  ? cleanAuditExcerpt(assessRow.gv || assessRow.content, 175)
                  : undefined;

                return (
                  <LessonDualStandardScoreBar
                    lessonLabel={`Lớp ${plan.grade} · Tuần ${plan.week} · Tiết ${plan.lessonNum}`}
                    insertEnabled={isIntlStandardVi}
                    onToggleInsert={setIsIntlStandardVi}
                    auditInput={{
                      level: 'primary',
                      grade: Number(plan.grade) || 1,
                      week: plan.week,
                      period: plan.lessonNum,
                      topic: plan.topic || '',
                      lessonTitle: plan.title || '',
                      equipment: equipmentStr,
                      hasObjectives,
                      hasCompetenciesAndQualities,
                      hasInclusiveSupport,
                      hasIntegrations,
                      hasEquipmentAndVenue,
                      activityOrRowCount: rows.length,
                      hasQuantifiedLvd,
                      hasVisualsOrFormations,
                      hasCommonErrorsOrDrills,
                      hasReflectionSection: true,
                      intlAppendixAttached: isIntlStandardVi,
                      bodyTextSample: bodySample,
                      evidence: {
                        objectivesExcerpt,
                        competenciesExcerpt,
                        inclusiveExcerpt,
                        integrationExcerpt,
                        equipmentExcerpt,
                        structureItems,
                        lvdExcerpts,
                        totalMinutesLabel,
                        visualsSummary,
                        drillsOrErrorsExcerpt,
                        reflectionExcerpt: plan.postLessonAdjustment?.trim() || undefined,
                        assessmentExcerpt
                      }
                    }}
                    appendixLessonMeta={{
                      level: 'primary',
                      grade: Number(plan.grade) || 1,
                      week: plan.week,
                      period: plan.lessonNum,
                      topic: plan.topic || '',
                      lessonTitle: plan.title || '',
                      equipment: equipmentStr
                    }}
                    appendixDocMeta={{
                      schoolName: localSettings.schoolName,
                      departmentName: localSettings.departmentName,
                      teacherName: localSettings.teacherName,
                      schoolYear: localSettings.schoolYear,
                      dateRange: plan.dateRange
                    }}
                  />
                );
              })()}

              {/* Optional Custom Blueprint Top Administrative Header (School / National Motto) */}
              {activeLayoutBlueprint &&
                (activeLayoutBlueprint.headerBlock.showSchoolHeader ||
                  activeLayoutBlueprint.headerBlock.showNationalMotto) && (
                  <div className="flex items-start justify-between gap-4 mb-5 text-xs">
                    <div
                      className={
                        activeLayoutBlueprint.headerBlock.showNationalMotto
                          ? 'w-[46%] text-center'
                          : 'w-full text-left'
                      }
                    >
                      {activeLayoutBlueprint.headerBlock.showSchoolHeader && (
                        <>
                          <p className="font-bold uppercase leading-snug text-slate-900">
                            {activeLayoutBlueprint.headerBlock.topLeftLine1 || localSettings.schoolName}
                          </p>
                          <p className="font-bold uppercase leading-snug text-slate-800 mt-0.5">
                            {activeLayoutBlueprint.headerBlock.topLeftLine2 || localSettings.departmentName}
                          </p>
                        </>
                      )}
                    </div>
                    {activeLayoutBlueprint.headerBlock.showNationalMotto && (
                      <div className="w-[54%] text-center">
                        <p className="font-bold uppercase leading-snug text-slate-900">
                          CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM
                        </p>
                        <p className="font-bold underline underline-offset-4 text-slate-800 mt-0.5">
                          Độc lập – Tự do – Hạnh phúc
                        </p>
                      </div>
                    )}
                  </div>
                )}

              {/* Title Section - In HOA, KHÔNG gạch ngang dưới tiêu đề */}
              <div className="text-center space-y-1.5 mb-6">
                <h2 className="font-extrabold text-sm sm:text-base uppercase tracking-wider text-slate-900">
                  {(activeLayoutBlueprint?.headerBlock?.documentTitlePrefix || 'KẾ HOẠCH BÀI DẠY')} TUẦN {plan.week} – KHỐI {plan.grade}
                </h2>
                {isEditMode ? (
                  <div className="flex justify-center items-center gap-2 py-0.5">
                    <span className="text-xs text-slate-500 font-medium">Thời gian:</span>
                    <input
                      type="text"
                      value={plan.dateRange || customDateRange}
                      onChange={(e) => handlePlanMetaChange(plan.id, 'dateRange', e.target.value)}
                      className="text-xs font-semibold p-1 border border-blue-400 rounded w-60 text-center bg-blue-50/50"
                    />
                  </div>
                ) : (
                  <p className="text-[11px] font-semibold text-slate-600 italic">
                    ({plan.dateRange || customDateRange})
                  </p>
                )}
                <div className="pt-1.5">
                  {isEditMode ? (
                    <div className="space-y-1.5">
                      <div className="flex justify-center items-center gap-2 flex-wrap" data-case-field>
                        <span className="text-xs text-slate-500">Chủ đề:</span>
                        <input
                          type="text"
                          value={plan.topic}
                          onChange={(e) => handlePlanMetaChange(plan.id, 'topic', e.target.value)}
                          className="font-bold text-xs text-blue-900 bg-blue-50/80 px-3 py-1 rounded-full border border-blue-300 text-center w-80"
                        />
                        <TextCaseButtons />
                      </div>
                      <div className="flex items-center gap-1.5" data-case-field>
                        <input
                          type="text"
                          value={plan.title}
                          onChange={(e) => handlePlanMetaChange(plan.id, 'title', e.target.value)}
                          className="w-full text-center font-extrabold text-sm text-slate-900 focus:outline-none p-1 border border-blue-300 rounded bg-blue-50/50"
                          title="Sửa tên bài học"
                        />
                        <TextCaseButtons />
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-1">
                      <p className="font-bold text-xs tracking-wider text-blue-900">
                        {cleanTopicForDisplay(plan.topic, plan.grade)}&nbsp;&nbsp;&nbsp;&nbsp;TIẾT {plan.lessonNum}
                      </p>
                      <h3 className="font-extrabold text-xs sm:text-sm text-slate-900 tracking-wide">
                        {cleanLessonTitleForHeader(plan.title)}
                      </h3>
                      {activeLayoutBlueprint?.headerBlock?.showTeacherMetaLine && (
                        <p className="text-[11px] text-slate-700 pt-0.5">
                          <b>Môn học:</b> Giáo dục thể chất &nbsp;|&nbsp; <b>Lớp:</b> Khối {plan.grade} &nbsp;|&nbsp;{' '}
                          <b>Giáo viên:</b> {localSettings.teacherName}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* I. YÊU CẦU CẦN ĐẠT - Chi tiết đầy đủ các năng lực và giảm tải cho HS khuyết tật */}
              <div className="space-y-2 mb-5">
                <h4 className="font-bold uppercase text-xs border-b border-slate-300 pb-1 text-slate-800">
                  {activeLayoutBlueprint?.sectionHeadings?.sec1 || 'I. YÊU CẦU CẦN ĐẠT'}
                </h4>
                {isEditMode ? (
                  <div className="pl-2 space-y-3 text-xs bg-slate-50 p-3 rounded-xl border border-slate-200">
                    <div>
                      <label className="font-bold text-slate-800 block mb-0.5">1. Năng lực đặc thù:</label>
                      <div className="space-y-1.5 pl-2">
                        <div>
                          <span className="text-[11px] text-slate-600 block">- Chăm sóc sức khỏe:</span>
                          <textarea
                            value={plan.specialCompetencies.healthCare}
                            onChange={(e) => handlePlanSectionChange(plan.id, 'specialCompetencies', 'healthCare', e.target.value)}
                            rows={1}
                            className="w-full p-1 border border-blue-300 rounded text-xs"
                          />
                        </div>
                        <div>
                          <span className="text-[11px] text-slate-600 block">- Vận động cơ bản:</span>
                          <textarea
                            value={plan.specialCompetencies.basicMovement}
                            onChange={(e) => handlePlanSectionChange(plan.id, 'specialCompetencies', 'basicMovement', e.target.value)}
                            rows={1}
                            className="w-full p-1 border border-blue-300 rounded text-xs"
                          />
                        </div>
                        <div>
                          <span className="text-[11px] text-slate-600 block">- Thể dục thể thao:</span>
                          <textarea
                            value={plan.specialCompetencies.sportsCompetency || ''}
                            onChange={(e) => handlePlanSectionChange(plan.id, 'specialCompetencies', 'sportsCompetency', e.target.value)}
                            rows={1}
                            className="w-full p-1 border border-blue-300 rounded text-xs"
                          />
                        </div>
                        <div>
                          <span className="text-[11px] text-amber-800 font-semibold block">* Giảm tải cho Học sinh khuyết tật:</span>
                          <textarea
                            value={plan.specialCompetencies.disabledStudents || ''}
                            onChange={(e) => handlePlanSectionChange(plan.id, 'specialCompetencies', 'disabledStudents', e.target.value)}
                            rows={2}
                            className="w-full p-1 border border-amber-300 rounded text-xs bg-amber-50/40"
                          />
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="font-bold text-slate-800 block mb-0.5">2. Năng lực chung:</label>
                      <div className="space-y-1.5 pl-2">
                        <div>
                          <span className="text-[11px] text-slate-600 block">- Tự chủ và tự học:</span>
                          <textarea
                            value={plan.generalCompetencies.autonomy}
                            onChange={(e) => handlePlanSectionChange(plan.id, 'generalCompetencies', 'autonomy', e.target.value)}
                            rows={1}
                            className="w-full p-1 border border-blue-300 rounded text-xs"
                          />
                        </div>
                        <div>
                          <span className="text-[11px] text-slate-600 block">- Giao tiếp và hợp tác:</span>
                          <textarea
                            value={plan.generalCompetencies.collaboration}
                            onChange={(e) => handlePlanSectionChange(plan.id, 'generalCompetencies', 'collaboration', e.target.value)}
                            rows={1}
                            className="w-full p-1 border border-blue-300 rounded text-xs"
                          />
                        </div>
                        <div>
                          <span className="text-[11px] text-slate-600 block">- Giải quyết vấn đề & sáng tạo:</span>
                          <textarea
                            value={plan.generalCompetencies.problemSolving || ''}
                            onChange={(e) => handlePlanSectionChange(plan.id, 'generalCompetencies', 'problemSolving', e.target.value)}
                            rows={1}
                            className="w-full p-1 border border-blue-300 rounded text-xs"
                          />
                        </div>
                        <div>
                          <span className="text-[11px] text-amber-800 font-semibold block">* Giảm tải cho Học sinh khuyết tật:</span>
                          <textarea
                            value={plan.generalCompetencies.disabledStudents || ''}
                            onChange={(e) => handlePlanSectionChange(plan.id, 'generalCompetencies', 'disabledStudents', e.target.value)}
                            rows={1}
                            className="w-full p-1 border border-amber-300 rounded text-xs bg-amber-50/40"
                          />
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="font-bold text-slate-800 block mb-0.5">3. Phẩm chất:</label>
                      <div className="space-y-1.5 pl-2">
                        <div>
                          <span className="text-[11px] text-slate-600 block">- Chăm chỉ:</span>
                          <textarea
                            value={plan.qualities.diligence}
                            onChange={(e) => handlePlanSectionChange(plan.id, 'qualities', 'diligence', e.target.value)}
                            rows={1}
                            className="w-full p-1 border border-blue-300 rounded text-xs"
                          />
                        </div>
                        <div>
                          <span className="text-[11px] text-slate-600 block">- Trung thực:</span>
                          <textarea
                            value={plan.qualities.honesty || ''}
                            onChange={(e) => handlePlanSectionChange(plan.id, 'qualities', 'honesty', e.target.value)}
                            rows={1}
                            className="w-full p-1 border border-blue-300 rounded text-xs"
                          />
                        </div>
                        <div>
                          <span className="text-[11px] text-slate-600 block">- Trách nhiệm, nhân ái:</span>
                          <textarea
                            value={plan.qualities.responsibility}
                            onChange={(e) => handlePlanSectionChange(plan.id, 'qualities', 'responsibility', e.target.value)}
                            rows={1}
                            className="w-full p-1 border border-blue-300 rounded text-xs"
                          />
                        </div>
                        <div>
                          <span className="text-[11px] text-amber-800 font-semibold block">* Giảm tải cho Học sinh khuyết tật:</span>
                          <textarea
                            value={plan.qualities.disabledStudents || ''}
                            onChange={(e) => handlePlanSectionChange(plan.id, 'qualities', 'disabledStudents', e.target.value)}
                            rows={1}
                            className="w-full p-1 border border-amber-300 rounded text-xs bg-amber-50/40"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="pt-1 border-t border-slate-200/80">
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                        <label className="font-bold text-slate-800">4. Tích hợp liên môn (Địa chỉ tích hợp chuẩn theo Bài/Tuần):</label>
                        <button
                          type="button"
                          onClick={() => handleResetPlanIntegrationToOfficial(plan.id, true)}
                          className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-indigo-100 hover:bg-indigo-200 text-indigo-800 text-[11px] font-semibold transition"
                          title="Tự động nạp lại địa chỉ tích hợp chuẩn theo Khối/Tuần/Bài và chèn đúng vị trí vào bảng Hoạt động dạy học (III)"
                        >
                          <Sparkles className="w-3 h-3" />
                          Nạp chuẩn &amp; Chèn vào bảng (III)
                        </button>
                      </div>
                      <div className="space-y-1.5">
                        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                          <input
                            type="text"
                            value={plan.integrations.addressLabel || ''}
                            onChange={(e) => handlePlanSectionChange(plan.id, 'integrations', 'addressLabel', e.target.value)}
                            placeholder="Mạch tích hợp (VD: NLS & GDQPAN)"
                            className="p-1.5 border border-blue-300 rounded text-xs font-bold bg-blue-50/40"
                          />
                          <textarea
                            value={plan.integrations.addressContent || ''}
                            onChange={(e) => handlePlanSectionChange(plan.id, 'integrations', 'addressContent', e.target.value)}
                            rows={2}
                            placeholder="Nội dung địa chỉ tích hợp trọng tâm theo bài/tuần"
                            className="sm:col-span-3 p-1.5 border border-blue-300 rounded text-xs bg-white"
                          />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                          <input
                            type="text"
                            value={plan.integrations.digitalSkill || ''}
                            onChange={(e) => handlePlanSectionChange(plan.id, 'integrations', 'digitalSkill', e.target.value)}
                            placeholder="Mã NLS (VD: mức L1–L2 – Mã 1.1)"
                            className="p-1 border border-slate-300 rounded text-xs font-semibold"
                          />
                          <input
                            type="text"
                            value={plan.integrations.digitalDescription || ''}
                            onChange={(e) => handlePlanSectionChange(plan.id, 'integrations', 'digitalDescription', e.target.value)}
                            placeholder="Mô tả tích hợp Năng lực số (nếu bổ sung thêm)"
                            className="sm:col-span-3 p-1 border border-slate-300 rounded text-xs"
                          />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={plan.integrations.lifeSkills || ''}
                            onChange={(e) => handlePlanSectionChange(plan.id, 'integrations', 'lifeSkills', e.target.value)}
                            placeholder="Kỹ năng sống & An toàn tập luyện"
                            className="p-1 border border-slate-300 rounded text-xs"
                          />
                          <input
                            type="text"
                            value={plan.integrations.environmentalEducation || ''}
                            onChange={(e) => handlePlanSectionChange(plan.id, 'integrations', 'environmentalEducation', e.target.value)}
                            placeholder="Bảo vệ môi trường / Vệ sinh sân bãi"
                            className="p-1 border border-slate-300 rounded text-xs"
                          />
                        </div>
                      </div>
                    </div>

                  </div>
                ) : (
                  <div className="pl-3 space-y-2 text-xs text-slate-700 leading-relaxed">
                    <div>
                      <p className="font-bold text-slate-900">1. Năng lực đặc thù:</p>
                      <ul className="pl-4 space-y-0.5 mt-0.5 list-none">
                        <li>
                          <span className="font-semibold text-slate-800">- Năng lực chăm sóc sức khỏe:</span>{' '}
                          {plan.specialCompetencies?.healthCare || 'Biết chuẩn bị trang phục, giày tập, vệ sinh sân tập và thực hiện các yêu cầu an toàn trước, trong, sau khi tập luyện.'}
                        </li>
                        <li>
                          <span className="font-semibold text-slate-800">- Năng lực vận động cơ bản:</span>{' '}
                          {plan.specialCompetencies?.basicMovement || 'Thực hiện được động tác theo khẩu lệnh và biết giữ khoảng cách an toàn khi thực hiện.'}
                        </li>
                        <li>
                          <span className="font-semibold text-slate-800">- Năng lực thể dục thể thao:</span>{' '}
                          {plan.specialCompetencies?.sportsCompetency || 'Biết quan sát tranh ảnh SGK, học liệu số/video minh họa hoặc động tác mẫu của GV; biết tự điều chỉnh động tác khi luyện tập.'}
                        </li>
                        <li className="text-amber-900 font-medium italic pt-0.5">
                          <span>* Học sinh khuyết tật:</span>{' '}
                          <span className="font-normal">{plan.specialCompetencies?.disabledStudents || 'Tuỳ tình hình của HS mà GV linh hoạt áp dụng với tinh thần học hoà nhập. Có thể giao những việc mà học sinh thích thú như bắt, tập theo các động tác của GV một cách đơn giản nhất. Tham gia các trò chơi cùng bạn.'}</span>
                        </li>
                      </ul>
                    </div>

                    <div>
                      <p className="font-bold text-slate-900">2. Năng lực chung:</p>
                      <ul className="pl-4 space-y-0.5 mt-0.5 list-none">
                        <li>
                          <span className="font-semibold text-slate-800">- Tự chủ và tự học:</span>{' '}
                          {plan.generalCompetencies?.autonomy || 'Chủ động chuẩn bị SGK, trang phục, dụng cụ cá nhân; lắng nghe hướng dẫn, tự giác luyện tập và tự điều chỉnh lỗi sai.'}
                        </li>
                        <li>
                          <span className="font-semibold text-slate-800">- Giao tiếp và hợp tác:</span>{' '}
                          {plan.generalCompetencies?.collaboration || 'Biết phối hợp với bạn, tổ/nhóm; chấp hành phân công, hỗ trợ bạn trong quá trình tập luyện và tham gia trò chơi.'}
                        </li>
                        <li>
                          <span className="font-semibold text-slate-800">- Giải quyết vấn đề và sáng tạo:</span>{' '}
                          {plan.generalCompetencies?.problemSolving || 'Biết quan sát, nhận xét tình huống vận động đơn giản; phát hiện lỗi sai thường gặp và lựa chọn cách thực hiện an toàn, phù hợp.'}
                        </li>
                        <li className="text-amber-900 font-medium italic pt-0.5">
                          <span>* Học sinh khuyết tật:</span>{' '}
                          <span className="font-normal">{plan.generalCompetencies?.disabledStudents || 'Tuỳ tình hình tiến bộ của HS mà GV linh hoạt áp dụng với tinh thần học hoà nhập.'}</span>
                        </li>
                      </ul>
                    </div>

                    <div>
                      <p className="font-bold text-slate-900">3. Phẩm chất:</p>
                      <ul className="pl-4 space-y-0.5 mt-0.5 list-none">
                        <li>
                          <span className="font-semibold text-slate-800">- Chăm chỉ:</span>{' '}
                          {plan.qualities?.diligence || 'Tích cực, tự giác trong tập luyện, hoạt động tập thể và rèn luyện thể dục thể thao hằng ngày.'}
                        </li>
                        <li>
                          <span className="font-semibold text-slate-800">- Trung thực:</span>{' '}
                          {plan.qualities?.honesty || 'Thực hiện đúng luật chơi, đúng hiệu lệnh; nhận xét kết quả luyện tập của bản thân và bạn một cách trung thực.'}
                        </li>
                        <li>
                          <span className="font-semibold text-slate-800">- Trách nhiệm, nhân ái:</span>{' '}
                          {plan.qualities?.responsibility || 'Có trách nhiệm bảo đảm an toàn cho bản thân và bạn; đoàn kết, tôn trọng, giúp đỡ bạn khi luyện tập.'}
                        </li>
                        <li className="text-amber-900 font-medium italic pt-0.5">
                          <span>* Học sinh khuyết tật:</span>{' '}
                          <span className="font-normal">{plan.qualities?.disabledStudents || 'Tuỳ tình hình tiến bộ của HS mà GV linh hoạt áp dụng với tinh thần học hoà nhập.'}</span>
                        </li>
                      </ul>
                    </div>

                    {(() => {
                      const officialInteg = buildMasterPlanIntegrationsFromAddress(
                        plan.grade,
                        plan.week,
                        plan.lessonNum,
                        plan.title
                      );
                      const isStaleFallbackText = (t: string) =>
                        /Giữ khoảng cách an toàn khi tập luyện,\s*hợp tác thân thiện với bạn và giữ gìn vệ sinh sân bãi sạch đẹp/i.test(t) ||
                        /Rèn ý thức tự giác,\s*hợp tác với bạn,\s*tuân thủ quy tắc an toàn khi tập luyện và chơi trò chơi/i.test(t) ||
                        /Giữ gìn vệ sinh sân tập sạch sẽ,\s*thu dọn và bảo quản dụng cụ đúng nơi quy định sau tiết học/i.test(t) ||
                        /Quan sát tranh ảnh\/học liệu số minh họa tư thế bài học an toàn theo hướng dẫn của giáo viên/i.test(t);

                      const rawPrimaryContent = (plan.integrations?.addressContent || officialInteg.addressContent || '').trim();
                      const primaryContent = isStaleFallbackText(rawPrimaryContent) ? '' : rawPrimaryContent;
                      const primaryLabel = (plan.integrations?.addressLabel || officialInteg.addressLabel || 'Tích hợp').trim();
                      const isGeneralKnowledgeLabel = /kiến thức chung|vệ sinh\s*&\s*dinh dưỡng/i.test(primaryLabel);
                      const domainTags = (
                        (plan.integrations?.domains && plan.integrations.domains.length > 0 && primaryContent
                          ? plan.integrations.domains
                          : officialInteg.domains) || []
                      ).slice(0, 2) as IntegrationDomainTag[];
                      const normPrimary = primaryContent.toLowerCase();
                      const rawDigitalDesc = (plan.integrations?.digitalDescription || officialInteg.digitalDescription || '').trim();
                      const digitalDesc = isStaleFallbackText(rawDigitalDesc) ? '' : rawDigitalDesc;
                      const digitalSkill = (plan.integrations?.digitalSkill || officialInteg.digitalSkill || '').trim();
                      const rawLifeSkills = (plan.integrations?.lifeSkills || officialInteg.lifeSkills || '').trim();
                      const lifeSkills = isStaleFallbackText(rawLifeSkills) ? '' : rawLifeSkills;
                      const rawEnvText = (plan.integrations?.environmentalEducation || officialInteg.environmentalEducation || '').trim();
                      const envText = isStaleFallbackText(rawEnvText) ? '' : rawEnvText;

                      const integItems: Array<{ label: string; text: string }> = [];
                      if (primaryContent && !isGeneralKnowledgeLabel) {
                        integItems.push({ label: primaryLabel, text: primaryContent });
                      }
                      if (integItems.length < 2 && digitalDesc && digitalDesc.toLowerCase() !== normPrimary) {
                        integItems.push({
                          label: `Năng lực số${digitalSkill ? ` (${digitalSkill})` : ''}`,
                          text: digitalDesc
                        });
                      }
                      if (
                        integItems.length < 2 &&
                        lifeSkills &&
                        lifeSkills.toLowerCase() !== normPrimary &&
                        lifeSkills.toLowerCase() !== digitalDesc.toLowerCase()
                      ) {
                        integItems.push({ label: 'Kỹ năng sống & An toàn', text: lifeSkills });
                      }
                      if (
                        integItems.length < 2 &&
                        envText &&
                        envText.toLowerCase() !== normPrimary &&
                        envText.toLowerCase() !== lifeSkills.toLowerCase()
                      ) {
                        integItems.push({ label: 'Bảo vệ môi trường', text: envText });
                      }
                      if (integItems.length === 0) return null;

                      return (
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="font-bold text-slate-900">4. Tích hợp:</p>
                            {domainTags.map((tag) => {
                              const meta = INTEGRATION_DOMAIN_META[tag];
                              if (!meta) return null;
                              return (
                                <span
                                  key={tag}
                                  className={`print:hidden inline-flex items-center px-1.5 py-0.5 rounded border text-[10px] font-bold ${meta.badgeClass}`}
                                >
                                  {meta.shortLabel}
                                </span>
                              );
                            })}
                          </div>
                          <ul className="pl-4 space-y-0.5 mt-0.5 list-none">
                            {integItems.slice(0, 2).map((item, iIdx) => (
                              <li key={iIdx}>
                                <span className="font-semibold text-slate-800">- {item.label}:</span>{' '}
                                {item.text}
                              </li>
                            ))}
                          </ul>
                        </div>
                      );
                    })()}
                  </div>
                )}
              </div>

              {/* II. ĐỊA ĐIỂM – PHƯƠNG TIỆN */}
              <div className="space-y-1.5 mb-5">
                <h4 className="font-bold uppercase text-xs border-b border-slate-300 pb-1 text-slate-800">
                  {activeLayoutBlueprint?.sectionHeadings?.sec2 || 'II. ĐỊA ĐIỂM – PHƯƠNG TIỆN'}
                </h4>
                {isEditMode ? (
                  <div className="pl-2 space-y-1.5 text-xs bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-700 w-36 shrink-0">• Địa điểm:</span>
                      <input
                        type="text"
                        value={plan.locationEquipment.location}
                        onChange={(e) => handlePlanSectionChange(plan.id, 'locationEquipment', 'location', e.target.value)}
                        className="flex-1 p-1 border border-blue-300 rounded text-xs"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-700 w-36 shrink-0">• Giáo viên chuẩn bị:</span>
                      <input
                        type="text"
                        value={plan.locationEquipment.teacherTools}
                        onChange={(e) => handlePlanSectionChange(plan.id, 'locationEquipment', 'teacherTools', e.target.value)}
                        className="flex-1 p-1 border border-blue-300 rounded text-xs"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-700 w-36 shrink-0">• Học sinh chuẩn bị:</span>
                      <input
                        type="text"
                        value={plan.locationEquipment.studentTools}
                        onChange={(e) => handlePlanSectionChange(plan.id, 'locationEquipment', 'studentTools', e.target.value)}
                        className="flex-1 p-1 border border-blue-300 rounded text-xs"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="pl-3 space-y-1 text-xs text-slate-700">
                    <p>- <strong>Địa điểm:</strong> {plan.locationEquipment.location}</p>
                    <p>- <strong>Giáo viên chuẩn bị:</strong> {plan.locationEquipment.teacherTools}</p>
                    <p>- <strong>Học sinh chuẩn bị:</strong> {plan.locationEquipment.studentTools}</p>
                  </div>
                )}
              </div>

              {/* III. TIẾN TRÌNH DẠY HỌC - BẢNG 4 CỘT CHUẨN MẪU */}
              <div className="space-y-2 mb-6">
                <div className="flex items-center justify-between border-b border-slate-300 pb-1">
                  <h4 className="font-bold uppercase text-xs text-slate-800 flex items-center gap-1.5">
                    <Layers className="w-4 h-4 text-blue-600" />
                    <span>{activeLayoutBlueprint?.sectionHeadings?.sec3 || 'III. CÁC HOẠT ĐỘNG DẠY HỌC CHỦ YẾU'}</span>
                  </h4>
                  <span className="text-[11px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded-full">
                    {plan.rows.length} hoạt động tương xứng 1:1
                  </span>
                </div>

                {/* Banner Chuẩn hóa tương xứng 1:1 */}
                <div className="flex flex-wrap items-center justify-between gap-2 bg-gradient-to-r from-blue-50/90 to-indigo-50/90 p-2.5 rounded-xl border border-blue-200 no-print mt-2">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 bg-blue-600 text-white rounded-lg shadow-2xs">
                      <Sparkles className="w-4 h-4 text-amber-300" />
                    </div>
                    <div>
                      <span className="font-bold text-xs text-blue-950 block">
                        Cấu trúc tương xứng 1:1 theo chiều ngang giữa 4 Cột
                      </span>
                      <p className="text-[11px] text-slate-600">
                        Mỗi hoạt động (Trò chơi, Luyện tập, Động tác mới...) là một hàng riêng biệt, tương ứng ngang trực tiếp giữa Cột 1 (Nội dung & Ảnh), Cột 3 (GV) và Cột 4 (HS & Sơ đồ).
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {onNavigateToGenerator && (
                      <button
                        type="button"
                        onClick={onNavigateToGenerator}
                        className="px-2.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg shadow-2xs flex items-center gap-1.5 transition"
                        title="Chuyển sang Tab 5 (Sinh Giáo Án Tuần Mới)"
                      >
                        <Edit3 className="w-3.5 h-3.5 text-white" />
                        <span>{isGuest ? 'Xem tại Tab 5' : 'Chỉnh sửa tại Tab 5'}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleNormalizePlanRows1to1(plan.id)}
                      className="px-2.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg shadow-2xs flex items-center gap-1.5 transition"
                      title="Tự động phân tách toàn bộ các hoạt động gộp thành các dòng ngang riêng biệt tương xứng 1:1"
                    >
                      <Layers className="w-3.5 h-3.5 text-amber-300" />
                      <span>📐 Tách & Chuẩn hóa 1:1</span>
                      {isGuest && <Lock className="w-3 h-3 text-amber-300" />}
                    </button>
                    {isEditMode && (
                      <button
                        type="button"
                        onClick={() => handleAddActivityRow(plan.id)}
                        className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg shadow-2xs flex items-center gap-1.5 transition"
                        title="Thêm 1 hoạt động mới vào cuối bảng"
                      >
                        <PlusCircle className="w-3.5 h-3.5 text-white" />
                        <span>+ Thêm hoạt động</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Mobile Readable Lesson Cards (< md when viewing, never printed) */}
                {!isEditMode && (
                  <div className="md:hidden print:hidden space-y-3 mt-2">
                    {plan.rows.map((row, rowIdx) => {
                      const mContentImgs: DiagramAttachment[] = (
                        row.contentImages && row.contentImages.length > 0
                          ? row.contentImages
                          : row.contentImgUrl
                          ? [{ id: 'mc_init', url: row.contentImgUrl, title: row.contentImgTitle || 'Ảnh động tác' }]
                          : []
                      ).filter(
                        (att) =>
                          Boolean(att?.url && att.url.trim()) &&
                          (Boolean(row.userEditedMedia) ||
                            Boolean(att.userPinned) ||
                            !isInvalidColumn1AttachmentForRow(row.content, att.url, att.title, plan.grade, plan.title))
                      );

                      const mGvImgs: DiagramAttachment[] = (
                        row.gvImages && row.gvImages.length > 0
                          ? row.gvImages
                          : row.gvImgUrl
                          ? [{ id: 'mgv_init', url: row.gvImgUrl, title: row.gvImgTitle || 'Hình minh họa GV' }]
                          : []
                      ).filter((att) => Boolean(att?.url && att.url.trim()));

                      const mHsImgs: DiagramAttachment[] = (
                        row.hsImages && row.hsImages.length > 0
                          ? row.hsImages
                          : row.hsImgUrl
                          ? [{ id: 'mhs_init', url: row.hsImgUrl, title: row.hsImgTitle || 'Sơ đồ đội hình' }]
                          : []
                      ).filter((att) => Boolean(att?.url && att.url.trim()));

                      return (
                        <div
                          key={`m_exp_${plan.id}_${rowIdx}`}
                          className="p-3 rounded-xl border border-slate-200 bg-white space-y-2.5 shadow-2xs"
                        >
                          <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-100">
                            <span className="text-xs font-bold text-blue-800">
                              Hoạt động {rowIdx + 1}
                            </span>
                            {row.lvd && (
                              <span className="text-[11px] font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md tabular-nums">
                                LVĐ: {row.lvd.replace(/\n/g, ' · ')}
                              </span>
                            )}
                          </div>

                          <div className="space-y-1.5">
                            <div className="text-[11px] font-bold text-slate-500">Nội dung / Kỹ thuật</div>
                            <div className="space-y-1.5 text-[13px] font-semibold text-slate-900 leading-relaxed">
                              {splitColumn1ContentForMedia(row.content, mContentImgs).map((seg, sIdx) =>
                                seg.type === 'text' ? (
                                  <RichTextWithImages
                                    key={`m_txt_${sIdx}`}
                                    text={seg.text}
                                    imageHeight={110}
                                    showCaptions={true}
                                    isEditMode={false}
                                  />
                                ) : (
                                  <div
                                    key={`m_img_${sIdx}`}
                                    className={`grid ${seg.images.length > 1 ? 'grid-cols-2' : 'grid-cols-1'} gap-2 py-1`}
                                  >
                                    {seg.images.map((img, iIdx) => {
                                      const mSlot = detectRowSlotMeta(row.content, rowIdx, 'content', plan.title);
                                      const mFolder: SgkImageItem['folder'] =
                                        mSlot.category === 'khoi_dong'
                                          ? 'khoiDong'
                                          : mSlot.category === 'tro_choi_kd'
                                          ? 'troChoiKhoiDong'
                                          : mSlot.category === 'luyen_tap'
                                          ? 'luyenTap'
                                          : mSlot.category === 'tro_choi_vd'
                                          ? 'troChoi'
                                          : mSlot.category === 'van_dung'
                                          ? 'vanDung'
                                          : 'kyThuat';
                                      return (
                                        <div key={img.id || iIdx} className="p-1.5 bg-slate-50 rounded-lg border border-slate-200 text-center">
                                          <img
                                            src={img.url}
                                            alt={img.title}
                                            onClick={() =>
                                              handleAnalyzeColumn1ImageForFormation(
                                                plan,
                                                rowIdx,
                                                img.url,
                                                img.title,
                                                mFolder,
                                                row.content
                                              )
                                            }
                                            className="max-h-40 w-auto mx-auto object-contain rounded cursor-pointer hover:ring-2 hover:ring-emerald-400 transition"
                                            title="Nhấp vào ảnh để phân tích & tạo sơ đồ đội hình chuẩn thực tế cho Cột 4"
                                          />
                                          {img.title && <p className="text-[10.5px] text-slate-600 mt-1">{img.title}</p>}
                                          <button
                                            type="button"
                                            onClick={() =>
                                              handleAnalyzeColumn1ImageForFormation(
                                                plan,
                                                rowIdx,
                                                img.url,
                                                img.title,
                                                mFolder,
                                                row.content
                                              )
                                            }
                                            className="no-print mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-[10px] font-bold transition"
                                          >
                                            <Compass className="w-3 h-3 text-emerald-600" />
                                            <span>Phân tích tạo sơ đồ</span>
                                          </button>
                                        </div>
                                      );
                                    })}
                                  </div>
                                )
                              )}
                            </div>
                          </div>

                          <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200/80 space-y-1">
                            <div className="text-[11px] font-bold text-emerald-800">Hoạt động của Giáo viên</div>
                            <div className="text-[13px] text-slate-800 leading-relaxed">
                              <RichTextWithImages text={row.gv} imageHeight={96} showCaptions={true} isEditMode={false} />
                            </div>
                            {mGvImgs.length > 0 && (
                              <div className="grid grid-cols-1 gap-1.5 pt-1">
                                {mGvImgs.map((img, iIdx) => (
                                  <div key={img.id || iIdx} className="p-1.5 bg-white rounded-lg border border-slate-200 text-center">
                                    <img src={img.url} alt={img.title} className="max-h-36 w-auto mx-auto object-contain rounded" />
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>

                          <div className="p-2.5 rounded-lg bg-blue-50/40 border border-blue-200/70 space-y-1">
                            <div className="text-[11px] font-bold text-indigo-800">Hoạt động của Học sinh &amp; Sơ đồ</div>
                            <div className="text-[13px] text-slate-800 leading-relaxed">
                              <RichTextWithImages text={row.hs} imageHeight={105} showCaptions={true} isEditMode={false} />
                            </div>
                            {mHsImgs.length > 0 && (
                              <div className="grid grid-cols-1 gap-1.5 pt-1">
                                {mHsImgs.map((img, iIdx) => (
                                  <div key={img.id || iIdx} className="p-1.5 bg-white rounded-lg border border-slate-200 text-center">
                                    <img src={img.url} alt={img.title} className="max-h-40 w-auto mx-auto object-contain rounded" />
                                    {img.title && <p className="text-[10.5px] text-slate-600 mt-1">{img.title}</p>}
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Desktop, Edit Mode, & A4 Print 4-Column Table */}
                <div className={`${!isEditMode ? 'hidden md:block print:block' : 'block'} overflow-x-auto print:overflow-visible`}>
                {isEditMode && (
                  <p className="md:hidden text-[11px] text-blue-700 bg-blue-50 border border-blue-200 rounded-lg px-2.5 py-1.5 mb-1.5 no-print">
                    Vuốt ngang sang phải để chỉnh sửa đầy đủ 4 cột giáo án.
                  </p>
                )}
                {/* Custom 2/3/5-Column Table Render when a non-4-col Custom Layout Blueprint is active (View/Print mode) */}
                {!isEditMode && activeLayoutBlueprint && activeLayoutBlueprint.columnMode !== '4col_standard' ? (
                  (() => {
                    const spec = COLUMN_MODE_SPECS[activeLayoutBlueprint.columnMode];
                    const bpWidths = normalizeBlueprintWidths(activeLayoutBlueprint.columnWidths, spec.colCount);
                    const bpHeaders = spec.defaultHeaders.map(
                      (def, idx) => activeLayoutBlueprint.columnHeaders[idx]?.trim() || def
                    );
                    return (
                      <table className="w-full table-fixed min-w-[700px] print:min-w-0 border-collapse border border-slate-400 text-xs mt-2">
                        <colgroup>
                          {bpWidths.map((w, idx) => (
                            <col key={idx} style={{ width: `${w}%` }} />
                          ))}
                        </colgroup>
                        <thead>
                          <tr className="bg-slate-100 text-slate-900 font-bold border-b border-slate-400">
                            {bpHeaders.map((hdr, idx) => (
                              <th key={idx} className="border border-slate-400 p-2 text-center">
                                {hdr}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {plan.rows.map((row, rowIdx) => {
                            const extracted = extractRowAttachments(row);
                            const validC1 = extracted.c1Images.filter(
                              (att) =>
                                Boolean(row.userEditedMedia) ||
                                Boolean(att.userPinned) ||
                                !isInvalidColumn1AttachmentForRow(
                                  row.content,
                                  att.url,
                                  att.title,
                                  plan.grade,
                                  plan.title
                                )
                            );
                            const cells = projectRowForBlueprint(row, rowIdx, activeLayoutBlueprint.columnMode, {
                              c1Images: validC1,
                              c3Images: extracted.c3Images,
                              c4Images: extracted.c4Images
                            });
                            return (
                              <tr key={rowIdx} className="hover:bg-slate-50/50 align-top">
                                {cells.map((cell, cIdx) => (
                                  <td
                                    key={cIdx}
                                    className={`border border-slate-400 p-2 align-top leading-relaxed break-words ${
                                      cell.align === 'center' ? 'text-center' : 'text-left'
                                    } ${cell.bold ? 'font-bold' : ''}`}
                                  >
                                    {cell.blocks.map((blk, bIdx) => (
                                      <div
                                        key={bIdx}
                                        className={bIdx > 0 ? 'mt-2 pt-1.5 border-t border-dashed border-slate-300' : ''}
                                      >
                                        {blk.badge && (
                                          <p className="font-bold text-blue-900 text-[11px] mb-0.5">
                                            • {blk.badge}:
                                          </p>
                                        )}
                                        {blk.sourceCol === 'c1' ? (
                                          <div className="space-y-2">
                                            {splitColumn1ContentForMedia(blk.text || '', blk.images || []).map(
                                              (seg, sIdx) =>
                                                seg.type === 'text' ? (
                                                  <RichTextWithImages
                                                    key={sIdx}
                                                    text={seg.text}
                                                    imageHeight={imageHeight}
                                                    className="whitespace-pre-line font-medium"
                                                  />
                                                ) : (
                                                  <div key={sIdx} className="flex flex-col items-center gap-1.5 my-1">
                                                    {seg.images.map((im, iIdx) => (
                                                      <div key={im.id || iIdx} className="p-1 bg-slate-50 rounded border border-slate-200 text-center">
                                                        <img
                                                          src={im.url}
                                                          alt={im.title}
                                                          style={{ maxHeight: `${imageHeight}px` }}
                                                          className="w-auto mx-auto object-contain rounded bg-white shadow-2xs"
                                                        />
                                                      </div>
                                                    ))}
                                                  </div>
                                                )
                                            )}
                                          </div>
                                        ) : (
                                          <>
                                            {blk.text && (
                                              <RichTextWithImages
                                                text={blk.text}
                                                imageHeight={imageHeight}
                                                className="whitespace-pre-line"
                                              />
                                            )}
                                            {blk.images && blk.images.length > 0 && (
                                              <div className="flex flex-col items-center gap-1.5 mt-1.5">
                                                {blk.images.map((im, iIdx) => (
                                                  <div key={im.id || iIdx} className="p-1 bg-slate-50 rounded border border-slate-200 text-center">
                                                    <img
                                                      src={im.url}
                                                      alt={im.title}
                                                      style={{ maxHeight: `${imageHeight}px` }}
                                                      className="w-auto mx-auto object-contain rounded bg-white shadow-2xs"
                                                    />
                                                  </div>
                                                ))}
                                              </div>
                                            )}
                                          </>
                                        )}
                                      </div>
                                    ))}
                                  </td>
                                ))}
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    );
                  })()
                ) : (
                <>
                <ColumnWidthToolbar
                  tableKey="lessonPlan"
                  widths={lessonCols.widths}
                  isCustomized={lessonCols.isCustomized}
                  onReset={lessonCols.resetWidths}
                  className="mt-2 mb-1"
                />
                <table className="w-full table-fixed min-w-[740px] print:min-w-0 border-collapse border border-slate-400 text-xs mt-1">
                  <colgroup>
                    {lessonCols.widths.map((w, idx) => (
                      <col key={idx} style={{ width: `${w}%` }} />
                    ))}
                  </colgroup>
                  <thead>
                    <tr className="bg-slate-100 text-slate-900 font-bold border-b border-slate-400">
                      {(activeLayoutBlueprint && activeLayoutBlueprint.columnMode === '4col_standard'
                        ? [
                            activeLayoutBlueprint.columnHeaders[0] || 'Nội Dung / Kỹ Thuật Động Tác',
                            activeLayoutBlueprint.columnHeaders[1] || 'LVĐ',
                            activeLayoutBlueprint.columnHeaders[2] || 'Hoạt Động Của Giáo Viên',
                            activeLayoutBlueprint.columnHeaders[3] || 'Hoạt Động Của Học Sinh / Sơ Đồ'
                          ]
                        : [
                            'Nội Dung / Kỹ Thuật Động Tác',
                            'LVĐ',
                            'Hoạt Động Của Giáo Viên',
                            'Hoạt Động Của Học Sinh / Sơ Đồ'
                          ]
                      ).map((label, colIdx) => (
                        <th
                          key={colIdx}
                          className={`relative border border-slate-400 ${colIdx === 1 ? 'p-1' : 'p-2'} text-center select-none`}
                        >
                          {label}
                          {colIdx < 3 && (
                            <ColumnResizeHandle
                              colIndex={colIdx}
                              widths={lessonCols.widths}
                              activeDividerIndex={lessonCols.activeDividerIndex}
                              onStartResize={lessonCols.startResize}
                              onReset={lessonCols.resetWidths}
                              variant="header"
                            />
                          )}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {plan.rows.map((row, rowIdx) => {
                      const movementName = extractRowMovementName(row);

                      // Gather all valid raster images for Column 1 (strictly rejecting fake .svg placeholders & cross-grade movement leaks)
                      const displayedContentImages: DiagramAttachment[] = (
                        (row.contentImages && row.contentImages.length > 0)
                          ? row.contentImages
                          : row.contentImgUrl
                          ? [{ id: 'c_init', url: row.contentImgUrl, title: row.contentImgTitle || 'Ảnh động tác' }]
                          : []
                      ).filter(
                        (att) =>
                          Boolean(att?.url && att.url.trim()) &&
                          (Boolean(row.userEditedMedia) ||
                            Boolean(att.userPinned) ||
                            !isInvalidColumn1AttachmentForRow(row.content, att.url, att.title, plan.grade, plan.title))
                      );

                      // Gather all diagrams/images for Column 3 (Hoạt động GV)
                      const displayedGvDiagrams: DiagramAttachment[] = (
                        (row.gvImages && row.gvImages.length > 0)
                          ? row.gvImages
                          : row.gvImgUrl
                          ? [{ id: 'gv_init', url: row.gvImgUrl, title: row.gvImgTitle || 'Hình minh họa GV' }]
                          : []
                      ).filter((att) => Boolean(att?.url && att.url.trim()));

                      // Gather all diagrams for Column 4 (Hoạt động HS / Sơ đồ)
                      const displayedDiagrams: DiagramAttachment[] = (
                        (row.hsImages && row.hsImages.length > 0)
                          ? row.hsImages
                          : row.hsImgUrl
                          ? [{ id: 'diag_init', url: row.hsImgUrl, title: row.hsImgTitle || 'Sơ đồ đội hình' }]
                          : []
                      ).filter((att) => Boolean(att?.url && att.url.trim()));

                      return (
                        <tr key={rowIdx} className="hover:bg-slate-50/50">
                          {/* Cột 1: Nội Dung / Kỹ Thuật Động Tác */}
                          <td className="relative border border-slate-400 p-2 align-top font-medium leading-relaxed break-words">
                            <ColumnResizeHandle
                              colIndex={0}
                              widths={lessonCols.widths}
                              activeDividerIndex={lessonCols.activeDividerIndex}
                              onStartResize={lessonCols.startResize}
                              onReset={lessonCols.resetWidths}
                              variant="cell"
                            />
                            {isEditMode ? (
                              <div className="space-y-1.5">
                                {/* Toolbar: Row actions + Insert image & diagram at cursor */}
                                <div className="flex items-center justify-between bg-blue-50/80 border border-b-0 border-blue-200 px-2 py-1 rounded-t text-[10.5px]">
                                  <div className="flex items-center gap-1">
                                    <span className="px-1.5 py-0.5 bg-blue-700 text-white font-bold rounded text-[9px]">
                                      Dòng {rowIdx + 1}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => handleAddActivityRow(plan.id, rowIdx)}
                                      className="p-0.5 text-emerald-700 hover:bg-emerald-100 rounded transition"
                                      title="Thêm 1 dòng mới bên dưới dòng này"
                                    >
                                      <PlusCircle className="w-3 h-3" />
                                    </button>
                                    {rowIdx > 0 && (
                                      <button
                                        type="button"
                                        onClick={() => handleMoveActivityRow(plan.id, rowIdx, 'up')}
                                        className="p-0.5 text-slate-600 hover:bg-slate-200 rounded transition text-[10px]"
                                        title="Chuyển dòng lên"
                                      >
                                        ▲
                                      </button>
                                    )}
                                    {rowIdx < plan.rows.length - 1 && (
                                      <button
                                        type="button"
                                        onClick={() => handleMoveActivityRow(plan.id, rowIdx, 'down')}
                                        className="p-0.5 text-slate-600 hover:bg-slate-200 rounded transition text-[10px]"
                                        title="Chuyển dòng xuống"
                                      >
                                        ▼
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteActivityRow(plan.id, rowIdx)}
                                      className="p-0.5 text-red-600 hover:bg-red-100 rounded transition"
                                      title="Xóa dòng hoạt động này"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                    </button>
                                  </div>

                                  <div className="flex items-center gap-1 flex-wrap justify-end">
                                    <TextCaseButtons />
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        const textarea = e.currentTarget.closest('td')?.querySelector('textarea');
                                        const start = textarea?.selectionStart ?? (row.content?.length || 0);
                                        const end = textarea?.selectionEnd ?? start;
                                        handleOpenInlinePicker(plan.id, rowIdx, 'inline_content', start, end, movementName);
                                      }}
                                      className="px-1.5 py-0.5 bg-blue-600 hover:bg-blue-700 text-white rounded font-bold flex items-center gap-1 transition shadow-2xs text-[10px]"
                                      title="Chèn ảnh động tác / SGK vào vị trí con trỏ hoặc dòng chữ đang chọn"
                                    >
                                      <ImageIcon className="w-3 h-3 text-amber-300" />
                                      <span>📷 Chèn ảnh</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        const textarea = e.currentTarget.closest('td')?.querySelector('textarea');
                                        const start = textarea?.selectionStart ?? (row.content?.length || 0);
                                        const end = textarea?.selectionEnd ?? start;
                                        handleOpenInlineFormationPicker(plan.id, rowIdx, 'inline_content', start, end);
                                      }}
                                      className="px-1.5 py-0.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded font-bold flex items-center gap-1 transition shadow-2xs text-[10px]"
                                      title="Chèn sơ đồ đội hình vào vị trí con trỏ"
                                    >
                                      <Compass className="w-3 h-3 text-amber-300" />
                                      <span>📐 Chèn sơ đồ</span>
                                    </button>
                                  </div>
                                </div>

                                <textarea
                                  value={sanitizeInlineImageTagsInText(row.content)}
                                  onChange={(e) => handlePlanRowChange(plan.id, rowIdx, 'content', e.target.value)}
                                  rows={5}
                                  className="w-full p-1.5 text-xs border border-blue-300 rounded-b font-sans focus:outline-none focus:ring-1 focus:ring-blue-400"
                                  placeholder="Nhập nội dung hoạt động... (Có thể bấm 'Chèn hình vào dòng này' để chèn ảnh tại con trỏ)"
                                />

                                {/* Mini Live Preview of inline images if tags exist */}
                                {row.content && hasInlineMedia(row.content) && (
                                  <div className="p-2 bg-slate-50 rounded-lg border border-slate-200 text-xs">
                                    <p className="text-[10px] font-bold text-slate-500 uppercase mb-1">
                                      👁️ Xem trước nội dung kèm hình ảnh:
                                    </p>
                                    <RichTextWithImages
                                      text={row.content}
                                      imageHeight={imageHeight}
                                      showCaptions={showImageCaptions}
                                      isEditMode={true}
                                      onRemoveImage={(rawTag) => handleRemoveInlineImage(plan.id, rowIdx, 'content', rawTag)}
                                    />
                                  </div>
                                )}

                                {/* Attached Images Gallery for Column 1 */}
                                {displayedContentImages.length > 0 && (() => {
                                  const slotMeta = detectRowSlotMeta(row.content, rowIdx, 'content', movementName);
                                  const tooltipFolder =
                                    slotMeta.category === 'khoi_dong'
                                      ? 'khoiDong'
                                      : slotMeta.category === 'tro_choi_kd'
                                      ? 'troChoiKhoiDong'
                                      : slotMeta.category === 'luyen_tap'
                                      ? 'luyenTap'
                                      : slotMeta.category === 'tro_choi_vd'
                                      ? 'troChoi'
                                      : slotMeta.category === 'van_dung'
                                      ? 'vanDung'
                                      : 'kyThuat';
                                  return (
                                  <div className="mt-2 space-y-1.5">
                                    <div className={`grid ${displayedContentImages.length > 1 ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'} gap-1.5`}>
                                      {displayedContentImages.map((cImg, cIdx) => (
                                        <div
                                          key={`content_img_${cIdx}`}
                                          className="p-1 bg-slate-50 rounded border border-slate-200 text-center relative group group/imgtip"
                                        >
                                          <img
                                            src={cImg.url}
                                            alt={cImg.title || 'Ảnh động tác'}
                                            style={{ maxHeight: `${imageHeight}px` }}
                                            onClick={() =>
                                              handleAnalyzeColumn1ImageForFormation(
                                                plan,
                                                rowIdx,
                                                cImg.url,
                                                cImg.title || row.contentImgTitle || movementName,
                                                tooltipFolder,
                                                row.content
                                              )
                                            }
                                            className="w-auto mx-auto object-contain rounded bg-white shadow-2xs cursor-pointer hover:ring-2 hover:ring-emerald-400 transition"
                                            title="Nhấp vào ảnh để AI phân tích & tạo sơ đồ đội hình chuẩn sân trường cho Cột 4"
                                          />
                                          {showImageCaptions && cImg.title && (
                                            <p className="text-[10px] text-slate-600 italic mt-0.5 truncate" title={cImg.title}>
                                              {cImg.title}
                                            </p>
                                          )}
                                          <ImageProvenanceTooltip
                                            image={{
                                              title: cImg.title || row.contentImgTitle || movementName,
                                              grade: String(plan.grade),
                                              lessonTitle: plan.title,
                                              folder: tooltipFolder,
                                              imgUrl: cImg.url
                                            }}
                                            position="bottom"
                                            className="no-print"
                                          />
                                          <div className="flex flex-wrap items-center justify-center gap-1.5 mt-1 no-print">
                                            <button
                                              type="button"
                                              onClick={() =>
                                                handleAnalyzeColumn1ImageForFormation(
                                                  plan,
                                                  rowIdx,
                                                  cImg.url,
                                                  cImg.title || row.contentImgTitle || movementName,
                                                  tooltipFolder,
                                                  row.content
                                                )
                                              }
                                              className="text-[10px] text-emerald-700 hover:text-emerald-900 underline font-bold"
                                              title="Phân tích ảnh này & dựng sơ đồ đội hình tập luyện chuẩn thực tế gắn vào Cột 4"
                                            >
                                              Tạo sơ đồ
                                            </button>
                                            <span className="text-slate-300">•</span>
                                            <button
                                              onClick={() => {
                                                const slot = detectRowSlotMeta(row.content, rowIdx, 'content', movementName);
                                                handleOpenPicker(plan.id, rowIdx, 'content', slot.defaultQuery, slot.category);
                                              }}
                                              className="text-[10px] text-blue-600 hover:text-blue-800 underline font-semibold"
                                            >
                                              Đổi ảnh
                                            </button>
                                            <span className="text-slate-300">•</span>
                                            <button
                                              onClick={() => handleRemoveContentImage(plan.id, rowIdx, cIdx)}
                                              className="text-[10px] text-red-600 hover:text-red-800 underline font-semibold"
                                            >
                                              Xóa
                                            </button>
                                          </div>
                                        </div>
                                      ))}
                                    </div>

                                    <div className="flex gap-1 mt-1 no-print">
                                      <button
                                        onClick={() => {
                                          const slot = detectRowSlotMeta(row.content, rowIdx, 'content', movementName);
                                          handleOpenPicker(plan.id, rowIdx, 'content', slot.defaultQuery, slot.category);
                                        }}
                                        className="flex-1 py-1 px-1.5 bg-blue-50 border border-blue-200 hover:bg-blue-100 text-blue-700 rounded text-[10px] font-bold flex items-center justify-center gap-1 transition"
                                      >
                                        <PlusCircle className="w-3 h-3 text-blue-600" />
                                        <span>+ Thêm ảnh khác</span>
                                      </button>
                                      <button
                                        onClick={() => handleOpenFormationPicker(plan.id, rowIdx, 'content')}
                                        className="flex-1 py-1 px-1.5 bg-indigo-50 border border-indigo-200 hover:bg-indigo-100 text-indigo-700 rounded text-[10px] font-bold flex items-center justify-center gap-1 transition"
                                        title="Chèn sơ đồ đội hình vào Cột 1"
                                      >
                                        <Compass className="w-3 h-3 text-indigo-600" />
                                        <span>+ Thêm sơ đồ</span>
                                      </button>
                                    </div>
                                  </div>
                                  );
                                })()}

                                {displayedContentImages.length === 0 && (() => {
                                  const slot = detectRowSlotMeta(row.content, rowIdx, 'content', movementName);
                                  const contextKws = extractContextSearchKeywords(plan.title, plan.topic, row.content);
                                  const btnTheme =
                                    slot.category === 'tro_choi_kd' || slot.category === 'khoi_dong'
                                      ? 'bg-amber-50 border-amber-200 hover:bg-amber-100 text-amber-800'
                                      : slot.category === 'tro_choi_vd'
                                      ? 'bg-purple-50 border-purple-200 hover:bg-purple-100 text-purple-800'
                                      : slot.category === 'van_dung'
                                      ? 'bg-emerald-50 border-emerald-200 hover:bg-emerald-100 text-emerald-800'
                                      : 'bg-blue-50 border-blue-200 hover:bg-blue-100 text-blue-700';
                                  return (
                                    <div className="space-y-1.5 mt-1.5 no-print">
                                      <div className="flex gap-1">
                                        <button
                                          onClick={() =>
                                            handleOpenPicker(
                                              plan.id,
                                              rowIdx,
                                              'content',
                                              contextKws[0] || slot.defaultQuery,
                                              slot.category,
                                              contextKws
                                            )
                                          }
                                          className={`flex-1 px-2 py-1 border rounded text-[10px] font-semibold flex items-center justify-center gap-1 transition ${btnTheme}`}
                                        >
                                          <FolderOpen className="w-3 h-3" />
                                          <span>{slot.addBtnLabel}</span>
                                        </button>
                                        <button
                                          onClick={() => handleOpenFormationPicker(plan.id, rowIdx, 'content')}
                                          className="px-2 py-1 bg-indigo-50 border border-indigo-200 hover:bg-indigo-100 text-indigo-800 rounded text-[10px] font-semibold flex items-center justify-center gap-1 transition"
                                          title="Gắn sơ đồ vào Cột 1"
                                        >
                                          <Compass className="w-3 h-3 text-indigo-600" />
                                          <span>+ Sơ đồ Cột 1</span>
                                        </button>
                                      </div>
                                    </div>
                                  );
                                })()}
                              </div>
                            ) : (
                              /* VIEW / PRINT MODE FOR COLUMN 1 — Clean preview: completely blank when no matching image is found (notices live exclusively in Tab 5) */
                              (() => {
                                const slotMeta = detectRowSlotMeta(row.content, rowIdx, 'content', movementName);
                                const tooltipFolder =
                                  slotMeta.category === 'khoi_dong'
                                    ? 'khoiDong'
                                    : slotMeta.category === 'tro_choi_kd'
                                    ? 'troChoiKhoiDong'
                                    : slotMeta.category === 'luyen_tap'
                                    ? 'luyenTap'
                                    : slotMeta.category === 'tro_choi_vd'
                                    ? 'troChoi'
                                    : slotMeta.category === 'van_dung'
                                    ? 'vanDung'
                                    : 'kyThuat';
                                const col1Segments = splitColumn1ContentForMedia(row.content, displayedContentImages);

                                return (
                                  <div className="space-y-1.5">
                                    {col1Segments.map((seg, sIdx) =>
                                      seg.type === 'text' ? (
                                        <RichTextWithImages
                                          key={`print_txt_${sIdx}`}
                                          text={seg.text}
                                          imageHeight={imageHeight}
                                          showCaptions={showImageCaptions}
                                          isEditMode={false}
                                        />
                                      ) : (
                                        <div key={`print_imgs_${sIdx}`} className="space-y-1.5">
                                          {seg.images.map((cImg, cIdx) => (
                                            <div
                                              key={`print_c_${sIdx}_${cIdx}`}
                                              className="my-1 p-1 bg-slate-50/80 rounded border border-slate-200 text-center relative group/imgtip"
                                            >
                                              <button
                                                type="button"
                                                onClick={(e) => {
                                                  e.stopPropagation();
                                                  handleAnalyzeColumn1ImageForFormation(
                                                    plan,
                                                    rowIdx,
                                                    cImg.url,
                                                    cImg.title || row.contentImgTitle || movementName,
                                                    tooltipFolder,
                                                    row.content
                                                  );
                                                }}
                                                className="no-print opacity-0 group-hover/imgtip:opacity-100 focus:opacity-100 absolute top-1 left-1 z-10 px-1.5 py-0.5 bg-emerald-600/95 hover:bg-emerald-700 text-white border border-emerald-700 rounded text-[9.5px] font-bold shadow-2xs transition flex items-center gap-0.5 cursor-pointer"
                                                title="Nhấp để phân tích ảnh này & dựng sơ đồ đội hình chuẩn thực tế cho Cột 4"
                                              >
                                                <Compass className="w-2.5 h-2.5" />
                                                <span>Tạo sơ đồ</span>
                                              </button>
                                              <button
                                                type="button"
                                                onClick={(e) => {
                                                  e.stopPropagation();
                                                  handleOpenPicker(
                                                    plan.id,
                                                    rowIdx,
                                                    'content',
                                                    slotMeta.defaultQuery,
                                                    slotMeta.category
                                                  );
                                                }}
                                                className="no-print opacity-0 group-hover/imgtip:opacity-100 focus:opacity-100 absolute top-1 right-1 z-10 px-1.5 py-0.5 bg-white/95 hover:bg-blue-50 text-blue-700 border border-blue-200 rounded text-[9.5px] font-bold shadow-2xs transition flex items-center gap-0.5 cursor-pointer"
                                                title="Tìm & đổi ảnh khác theo từ khóa trong Thư viện"
                                              >
                                                <FolderOpen className="w-2.5 h-2.5" />
                                                <span>Đổi ảnh</span>
                                              </button>
                                              <img
                                                src={cImg.url}
                                                alt={cImg.title || 'Ảnh động tác'}
                                                style={{ maxHeight: `${imageHeight}px` }}
                                                onClick={() =>
                                                  handleAnalyzeColumn1ImageForFormation(
                                                    plan,
                                                    rowIdx,
                                                    cImg.url,
                                                    cImg.title || row.contentImgTitle || movementName,
                                                    tooltipFolder,
                                                    row.content
                                                  )
                                                }
                                                className="w-auto mx-auto object-contain rounded bg-white shadow-2xs cursor-pointer hover:ring-2 hover:ring-emerald-400 transition"
                                                title="Nhấp vào ảnh để phân tích & tạo sơ đồ đội hình chuẩn sân trường cho Cột 4"
                                              />
                                              <ImageProvenanceTooltip
                                                image={{
                                                  title: cImg.title || row.contentImgTitle || movementName,
                                                  grade: String(plan.grade),
                                                  lessonTitle: plan.title,
                                                  folder: tooltipFolder,
                                                  imgUrl: cImg.url
                                                }}
                                                position="bottom"
                                                className="no-print"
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
                          </td>

                          {/* Cột 2: LVĐ */}
                          <td className="relative border border-slate-400 p-1.5 align-top text-center font-semibold text-slate-800 break-words">
                            <ColumnResizeHandle
                              colIndex={1}
                              widths={lessonCols.widths}
                              activeDividerIndex={lessonCols.activeDividerIndex}
                              onStartResize={lessonCols.startResize}
                              onReset={lessonCols.resetWidths}
                              variant="cell"
                            />
                            {isEditMode ? (
                              <LvdDualInput
                                value={row.lvd}
                                onChange={(nextVal) => handlePlanRowChange(plan.id, rowIdx, 'lvd', nextVal)}
                                layout="stacked"
                                variant="blue"
                              />
                            ) : (
                              <RichTextWithImages text={(row.lvd || '').trim()} imageHeight={60} showCaptions={false} />
                            )}
                          </td>

                          {/* Cột 3: Hoạt Động Giáo Viên */}
                          <td className="relative border border-slate-400 p-2 align-top leading-relaxed text-slate-800 break-words">
                            <ColumnResizeHandle
                              colIndex={2}
                              widths={lessonCols.widths}
                              activeDividerIndex={lessonCols.activeDividerIndex}
                              onStartResize={lessonCols.startResize}
                              onReset={lessonCols.resetWidths}
                              variant="cell"
                            />
                            {isEditMode ? (
                              <div className="space-y-1.5">
                                {/* Toolbar: Insert image at cursor */}
                                <div className="flex items-center justify-between bg-emerald-50/80 border border-b-0 border-emerald-200 px-2 py-1 rounded-t text-[10.5px]">
                                  <span className="font-bold text-emerald-900 flex items-center gap-1">
                                    <Users className="w-3 h-3 text-emerald-600" />
                                    <span>Hoạt động GV</span>
                                  </span>
                                  <div className="flex items-center gap-1 flex-wrap justify-end">
                                    <TextCaseButtons />
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        const textarea = e.currentTarget.closest('td')?.querySelector('textarea');
                                        const start = textarea?.selectionStart ?? (row.gv?.length || 0);
                                        const end = textarea?.selectionEnd ?? start;
                                        handleOpenInlinePicker(plan.id, rowIdx, 'inline_gv', start, end, movementName);
                                      }}
                                      className="px-2 py-0.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded font-bold flex items-center gap-1 transition shadow-2xs text-[10px]"
                                      title="Chèn ảnh vào vị trí con trỏ hoặc dòng chữ đang chọn trong Cột 3"
                                    >
                                      <ImageIcon className="w-3 h-3 text-amber-300" />
                                      <span>📷 Chèn ảnh</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        const textarea = e.currentTarget.closest('td')?.querySelector('textarea');
                                        const start = textarea?.selectionStart ?? (row.gv?.length || 0);
                                        const end = textarea?.selectionEnd ?? start;
                                        handleOpenInlineFormationPicker(plan.id, rowIdx, 'inline_gv', start, end);
                                      }}
                                      className="px-2 py-0.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded font-bold flex items-center gap-1 transition shadow-2xs text-[10px]"
                                      title="Chèn sơ đồ vị trí GV / hiệu lệnh vào dòng chữ này"
                                    >
                                      <Compass className="w-3 h-3 text-amber-300" />
                                      <span>📐 Chèn sơ đồ</span>
                                    </button>
                                  </div>
                                </div>

                                <textarea
                                  value={sanitizeInlineImageTagsInText(row.gv)}
                                  onChange={(e) => handlePlanRowChange(plan.id, rowIdx, 'gv', e.target.value)}
                                  rows={5}
                                  className="w-full p-1.5 text-xs border border-blue-300 rounded-b font-sans focus:outline-none focus:ring-1 focus:ring-blue-400"
                                  placeholder="Nhập kịch bản hoạt động của GV..."
                                />

                                {/* Mini Live Preview of inline images if tags exist */}
                                {row.gv && hasInlineMedia(row.gv) && (
                                  <div className="p-2 bg-slate-50 rounded-lg border border-slate-200 text-xs">
                                    <p className="text-[10px] font-bold text-slate-500 uppercase mb-1">
                                      👁️ Xem trước nội dung kèm hình ảnh:
                                    </p>
                                    <RichTextWithImages
                                      text={row.gv}
                                      imageHeight={imageHeight}
                                      showCaptions={showImageCaptions}
                                      isEditMode={true}
                                      onRemoveImage={(rawTag) => handleRemoveInlineImage(plan.id, rowIdx, 'gv', rawTag)}
                                    />
                                  </div>
                                )}

                                {/* Attached Images Gallery for Column 3 */}
                                {displayedGvDiagrams.length > 0 && (
                                  <div className="mt-2 space-y-1.5">
                                    <div className={`grid ${displayedGvDiagrams.length > 1 ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'} gap-1.5`}>
                                      {displayedGvDiagrams.map((gvImg, gvIdx) => (
                                        <div
                                          key={`gv_diag_${gvIdx}`}
                                          className="p-1 bg-slate-50 rounded border border-slate-200 text-center relative group"
                                        >
                                          <img
                                            src={gvImg.url}
                                            alt={gvImg.title || 'Hình minh họa GV'}
                                            style={{ maxHeight: `${imageHeight}px` }}
                                            className="w-auto mx-auto object-contain rounded bg-white shadow-2xs"
                                          />
                                          <button
                                            onClick={() => handleRemoveGvImage(plan.id, rowIdx, gvIdx)}
                                            className="absolute top-1 right-1 bg-red-600 hover:bg-red-700 text-white p-1 rounded text-[10px] shadow-xs no-print transition"
                                            title="Xóa hình ảnh này"
                                          >
                                            <Trash2 className="w-3 h-3" />
                                          </button>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                )}

                                 <div className="flex gap-1 mt-1 no-print">
                                    <button
                                      onClick={() => handleOpenPicker(plan.id, rowIdx, 'gv', movementName, 'dong_tac')}
                                      className="flex-1 py-1 px-2 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 text-emerald-800 rounded text-[10px] font-bold flex items-center justify-center gap-1 transition"
                                      title="Chèn thêm hình minh họa hoặc vị trí GV vào Cột 3"
                                    >
                                      <PlusCircle className="w-3 h-3 text-emerald-600" />
                                      <span>+ Ảnh Cột 3</span>
                                    </button>
                                    <button
                                      onClick={() => handleOpenFormationPicker(plan.id, rowIdx, 'gv')}
                                      className="flex-1 py-1 px-2 bg-indigo-50 border border-indigo-200 hover:bg-indigo-100 text-indigo-800 rounded text-[10px] font-bold flex items-center justify-center gap-1 transition"
                                      title="Chèn sơ đồ vị trí GV vào Cột 3"
                                    >
                                      <Compass className="w-3 h-3 text-indigo-600" />
                                      <span>+ Sơ đồ Cột 3</span>
                                    </button>
                                  </div>
                              </div>
                            ) : (
                              /* VIEW / PRINT MODE FOR COLUMN 3 */
                              <div className="space-y-2">
                                <RichTextWithImages
                                  text={row.gv}
                                  imageHeight={imageHeight}
                                  showCaptions={showImageCaptions}
                                  isEditMode={false}
                                />

                                {displayedGvDiagrams.length > 0 && (
                                  <div className="space-y-1.5">
                                    {displayedGvDiagrams.map((gvImg, gvIdx) => (
                                      <div
                                        key={`print_gv_${gvIdx}`}
                                        className="my-1.5 p-1 bg-slate-50/80 rounded border border-slate-200 text-center"
                                      >
                                        <img
                                          src={gvImg.url}
                                          alt={gvImg.title || 'Hình minh họa GV'}
                                          style={{ maxHeight: `${imageHeight}px` }}
                                          className="w-auto mx-auto object-contain rounded bg-white shadow-2xs"
                                        />
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            )}
                          </td>

                          {/* Cột 4: Hoạt Động HS & SƠ ĐỒ ĐỘI HÌNH */}
                          <td className="border border-slate-400 p-2 align-top leading-relaxed text-slate-800 break-words">
                            {isEditMode ? (
                              <div className="space-y-1.5">
                                {/* Toolbar: Insert image and diagram at cursor */}
                                <div className="flex items-center justify-between bg-purple-50/80 border border-b-0 border-purple-200 px-2 py-1 rounded-t text-[10.5px]">
                                  <span className="font-bold text-purple-900 flex items-center gap-1">
                                    <Activity className="w-3 h-3 text-purple-600" />
                                    <span>Hoạt động HS & Sơ đồ</span>
                                  </span>
                                  <div className="flex items-center gap-1 flex-wrap justify-end">
                                    <TextCaseButtons />
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        const textarea = e.currentTarget.closest('td')?.querySelector('textarea');
                                        const start = textarea?.selectionStart ?? (row.hs?.length || 0);
                                        const end = textarea?.selectionEnd ?? start;
                                        handleOpenInlinePicker(plan.id, rowIdx, 'inline_hs', start, end, movementName);
                                      }}
                                      className="px-2 py-0.5 bg-purple-600 hover:bg-purple-700 text-white rounded font-bold flex items-center gap-1 transition shadow-2xs text-[10px]"
                                      title="Chèn ảnh SGK / hình động tác vào vị trí con trỏ hoặc dòng chữ đang chọn trong Cột 4"
                                    >
                                      <ImageIcon className="w-3 h-3 text-amber-300" />
                                      <span>📷 Chèn ảnh</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        const textarea = e.currentTarget.closest('td')?.querySelector('textarea');
                                        const start = textarea?.selectionStart ?? (row.hs?.length || 0);
                                        const end = textarea?.selectionEnd ?? start;
                                        handleOpenInlineFormationPicker(plan.id, rowIdx, 'inline_hs', start, end);
                                      }}
                                      className="px-2 py-0.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded font-bold flex items-center gap-1 transition shadow-2xs text-[10px]"
                                      title="Chèn sơ đồ đội hình (hàng ngang, cặp đôi, vòng tròn...) vào vị trí con trỏ trong Cột 4"
                                    >
                                      <Compass className="w-3 h-3 text-amber-300" />
                                      <span>📐 Chèn sơ đồ</span>
                                    </button>
                                  </div>
                                </div>

                                <textarea
                                  value={sanitizeInlineImageTagsInText(row.hs)}
                                  onChange={(e) => handlePlanRowChange(plan.id, rowIdx, 'hs', e.target.value)}
                                  rows={4}
                                  className="w-full p-1.5 text-xs border border-blue-300 rounded-b font-sans focus:outline-none focus:ring-1 focus:ring-blue-400"
                                  placeholder="Nhập hoạt động của học sinh..."
                                />

                                {/* Mini Live Preview of inline images if tags exist */}
                                {row.hs && hasInlineMedia(row.hs) && (
                                  <div className="p-2 bg-slate-50 rounded-lg border border-slate-200 text-xs">
                                    <p className="text-[10px] font-bold text-slate-500 uppercase mb-1">
                                      👁️ Xem trước nội dung kèm hình ảnh:
                                    </p>
                                    <RichTextWithImages
                                      text={row.hs}
                                      imageHeight={imageHeight}
                                      showCaptions={showImageCaptions}
                                      isEditMode={true}
                                      onRemoveImage={(rawTag) => handleRemoveInlineImage(plan.id, rowIdx, 'hs', rawTag)}
                                    />
                                  </div>
                                )}

                                {/* Render Multi-Diagrams in Column 4 */}
                                {displayedDiagrams.length > 0 && (
                                  <div className="mt-2 space-y-1.5">
                                    <div className={`grid ${displayedDiagrams.length > 1 ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'} gap-1.5`}>
                                      {displayedDiagrams.map((diag, diagIdx) => (
                                        <div
                                          key={`${diag.id || 'diag'}_${diagIdx}`}
                                          className="p-1 bg-slate-50 rounded border border-slate-200 text-center relative group"
                                        >
                                          <img
                                            src={diag.url}
                                            alt={diag.title || 'Sơ đồ'}
                                            style={{ maxHeight: `${imageHeight}px` }}
                                            className="w-auto mx-auto object-contain rounded bg-white shadow-2xs"
                                          />
                                          <button
                                            onClick={() => handleRemoveDiagram(plan.id, rowIdx, diagIdx)}
                                            className="absolute top-1 right-1 bg-red-600 hover:bg-red-700 text-white p-1 rounded text-[10px] shadow-xs no-print transition"
                                            title="Xóa sơ đồ này"
                                          >
                                            <Trash2 className="w-3 h-3" />
                                          </button>
                                        </div>
                                      ))}
                                    </div>

                                    <button
                                      onClick={() => {
                                        setFormationTarget({ planId: plan.id, rowIndex: rowIdx });
                                        setIsFormationPickerOpen(true);
                                      }}
                                      className="w-full py-1 px-2 bg-blue-50 border border-blue-200 hover:bg-blue-100 text-blue-700 rounded text-[10.5px] font-bold flex items-center justify-center gap-1 no-print transition"
                                      title="Chèn thêm sơ đồ tập đồng loạt, tổ nhóm, cặp đôi hoặc cá nhân vào dòng này"
                                    >
                                      <PlusCircle className="w-3.5 h-3.5 text-blue-600" />
                                      <span>+ Thêm Sơ Đồ Khác (Đồng loạt / Tổ / Cặp / Cá nhân)</span>
                                    </button>
                                  </div>
                                )}

                                {/* When no diagram attached yet */}
                                {displayedDiagrams.length === 0 && (
                                  <button
                                    onClick={() => {
                                      setFormationTarget({ planId: plan.id, rowIndex: rowIdx });
                                      setIsFormationPickerOpen(true);
                                    }}
                                    className="w-full mt-2 py-1 px-2 bg-purple-50 border border-purple-200 hover:bg-purple-100 text-purple-700 rounded text-[10.5px] font-bold flex items-center justify-center gap-1 no-print transition"
                                  >
                                    <Compass className="w-3.5 h-3.5 text-purple-600" />
                                    <span>+ Chèn Sơ Đồ Đội Hình (Cột 4)</span>
                                  </button>
                                )}
                              </div>
                            ) : (
                              /* VIEW / PRINT MODE FOR COLUMN 4 */
                              <div className="space-y-2">
                                <RichTextWithImages
                                  text={row.hs}
                                  imageHeight={imageHeight}
                                  showCaptions={showImageCaptions}
                                  isEditMode={false}
                                />

                                {displayedDiagrams.length > 0 && (
                                  <div className="mt-2 space-y-1.5">
                                    <div className={`grid ${displayedDiagrams.length > 1 ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'} gap-1.5`}>
                                      {displayedDiagrams.map((diag, diagIdx) => (
                                        <div
                                          key={`${diag.id || 'diag'}_${diagIdx}`}
                                          className="p-1 bg-slate-50 rounded border border-slate-200 text-center"
                                        >
                                          <img
                                            src={diag.url}
                                            alt={diag.title || 'Sơ đồ'}
                                            style={{ maxHeight: `${imageHeight}px` }}
                                            className="w-auto mx-auto object-contain rounded bg-white shadow-2xs"
                                          />
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                )}
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                </>
                )}
                </div>
              </div>

              {/* IV. ĐIỀU CHỈNH SAU BÀI DẠY */}
              {(!activeLayoutBlueprint || activeLayoutBlueprint.sectionHeadings.showSec4 !== false) && (
                <div className="space-y-1.5 mb-6">
                  <h4 className="font-bold uppercase text-xs border-b border-slate-300 pb-1 text-slate-800">
                    {activeLayoutBlueprint?.sectionHeadings?.sec4 || 'IV. ĐIỀU CHỈNH SAU BÀI DẠY'}
                  </h4>
                  {isEditMode ? (
                    <textarea
                      value={plan.postLessonAdjustment || ''}
                      onChange={(e) => handlePlanMetaChange(plan.id, 'postLessonAdjustment', e.target.value)}
                      rows={2}
                      placeholder="Ghi chú điều chỉnh sau bài dạy..."
                      className="w-full p-1.5 border border-blue-300 rounded text-xs"
                    />
                  ) : (
                    <p className="text-slate-400 italic text-[11px] pl-3">
                      {plan.postLessonAdjustment || '…………………………………………………………………………………………………………………………………………………………………………………………'}
                    </p>
                  )}
                </div>
              )}

              {/* PHỤ LỤC CHUẨN TRƯỜNG HỌC QUỐC TẾ (IB / CAMBRIDGE / SHAPE) */}
              {!isEn && (
                <InternationalStandardViBlock
                  enabled={isIntlStandardVi}
                  input={{
                    level: 'primary',
                    grade: Number(plan.grade) || 1,
                    topic: plan.topic || '',
                    lessonTitle: plan.title || '',
                    equipment: [plan.locationEquipment?.teacherTools, plan.locationEquipment?.studentTools]
                      .filter(Boolean)
                      .join('; ')
                  }}
                />
              )}

              {/* Ngắt trang in giữa các tiết (in A4 tự động sang trang) */}
              {!isSingle && planIdx < displayedPlans.length - 1 && (
                <div className="my-6 border-b border-slate-200 no-print" />
              )}
            </div>
          );
        })}

        {/* KHỐI DUYỆT DUY NHẤT Ở SAU CÙNG CỦA TOÀN BỘ TẬP GIÁO ÁN (BGH DUYỆT) */}
        {displayedPlans.length > 0 && (!activeLayoutBlueprint || activeLayoutBlueprint.signatureBlock.enabled !== false) && (
          <div className="mt-10 pt-6 border-t-2 border-slate-300 break-inside-avoid">
            <div className="text-right text-slate-700 italic mb-4 text-xs">
              {stripLocationFromApprovalDate(customApprovalDate)}
            </div>

            {(() => {
              const sig = activeLayoutBlueprint?.signatureBlock;
              const sigCount = sig?.count ?? 3;
              const leftTitle = sig?.leftTitle || 'BGH DUYỆT';
              const middleTitle = sig?.middleTitle || 'TỔ TRƯỞNG CHUYÊN MÔN';
              const rightTitle = sig?.rightTitle || 'GIÁO VIÊN SOẠN BÀI';

              if (sigCount === 1) {
                return (
                  <div className="grid grid-cols-2 gap-4 text-center font-bold text-xs">
                    <div />
                    <div className="space-y-16">
                      <p className="uppercase text-[11px] text-slate-800">{rightTitle}</p>
                      {isEditMode ? (
                        <input
                          type="text"
                          value={localSettings.teacherName ?? ''}
                          onChange={(e) => updateEditableSchoolSettings({ teacherName: e.target.value })}
                          placeholder="Để trống nếu không ghi tên"
                          className="w-full text-center p-1 border border-blue-300 rounded font-bold text-xs"
                        />
                      ) : (
                        <p className="font-bold text-slate-900 text-xs min-h-[1rem]">{localSettings.teacherName || ''}</p>
                      )}
                    </div>
                  </div>
                );
              }

              if (sigCount === 2) {
                return (
                  <div className="grid grid-cols-2 gap-4 text-center font-bold text-xs">
                    <div className="space-y-16">
                      <p className="uppercase text-[11px] text-slate-800">{leftTitle}</p>
                      {isEditMode ? (
                        <input
                          type="text"
                          value={localSettings.approverPrincipal ?? ''}
                          onChange={(e) => updateEditableSchoolSettings({ approverPrincipal: e.target.value })}
                          placeholder="Để trống nếu không ghi tên"
                          className="w-full text-center p-1 border border-blue-300 rounded font-bold text-xs"
                        />
                      ) : (
                        <p className="font-bold text-slate-900 text-xs min-h-[1rem]">{localSettings.approverPrincipal || ''}</p>
                      )}
                    </div>
                    <div className="space-y-16">
                      <p className="uppercase text-[11px] text-slate-800">{rightTitle}</p>
                      {isEditMode ? (
                        <input
                          type="text"
                          value={localSettings.teacherName ?? ''}
                          onChange={(e) => updateEditableSchoolSettings({ teacherName: e.target.value })}
                          placeholder="Để trống nếu không ghi tên"
                          className="w-full text-center p-1 border border-blue-300 rounded font-bold text-xs"
                        />
                      ) : (
                        <p className="font-bold text-slate-900 text-xs min-h-[1rem]">{localSettings.teacherName || ''}</p>
                      )}
                    </div>
                  </div>
                );
              }

              return (
                <div className="grid grid-cols-3 gap-4 text-center font-bold text-xs">
                  <div className="space-y-16">
                    <p className="uppercase text-[11px] text-slate-800">{leftTitle}</p>
                    {isEditMode ? (
                      <input
                        type="text"
                        value={localSettings.approverPrincipal ?? ''}
                        onChange={(e) => updateEditableSchoolSettings({ approverPrincipal: e.target.value })}
                        placeholder="Để trống nếu không ghi tên"
                        className="w-full text-center p-1 border border-blue-300 rounded font-bold text-xs"
                      />
                    ) : (
                      <p className="font-bold text-slate-900 text-xs min-h-[1rem]">{localSettings.approverPrincipal || ''}</p>
                    )}
                  </div>
                  <div className="space-y-16">
                    <p className="uppercase text-[11px] text-slate-800">{middleTitle}</p>
                    {isEditMode ? (
                      <input
                        type="text"
                        value={localSettings.approverHead ?? ''}
                        onChange={(e) => updateEditableSchoolSettings({ approverHead: e.target.value })}
                        placeholder="Để trống nếu không ghi tên"
                        className="w-full text-center p-1 border border-blue-300 rounded font-bold text-xs"
                      />
                    ) : (
                      <p className="font-bold text-slate-900 text-xs min-h-[1rem]">{localSettings.approverHead || ''}</p>
                    )}
                  </div>
                  <div className="space-y-16">
                    <p className="uppercase text-[11px] text-slate-800">{rightTitle}</p>
                    {isEditMode ? (
                      <input
                        type="text"
                        value={localSettings.teacherName ?? ''}
                        onChange={(e) => updateEditableSchoolSettings({ teacherName: e.target.value })}
                        placeholder="Để trống nếu không ghi tên"
                        className="w-full text-center p-1 border border-blue-300 rounded font-bold text-xs"
                      />
                    ) : (
                      <p className="font-bold text-slate-900 text-xs min-h-[1rem]">{localSettings.teacherName || ''}</p>
                    )}
                  </div>
                </div>
              );
            })()}
          </div>
        )}
      </div>

      {/* Multi-diagram Formation Picker Modal */}
      {isFormationPickerOpen && formationTarget && (
        <Suspense fallback={null}>
          <SelectFormationModal
            isOpen={true}
            onClose={() => {
              setIsFormationPickerOpen(false);
              setFormationTarget(null);
            }}
            targetRowIndex={formationTarget.rowIndex}
            grade={plansByGrade.find((p) => p.id === formationTarget.planId)?.grade}
            week={plansByGrade.find((p) => p.id === formationTarget.planId)?.week}
            lessonTitle={plansByGrade.find((p) => p.id === formationTarget.planId)?.title}
            lessonTopic={plansByGrade.find((p) => p.id === formationTarget.planId)?.topic}
            rowContent={
              plansByGrade.find((p) => p.id === formationTarget.planId)?.rows?.[formationTarget.rowIndex]?.content || ''
            }
            libraryImages={images}
            onSelectFormation={(rowIdx, diag) => {
              handleAddDiagramToRow(
                formationTarget.planId,
                formationTarget.rowIndex,
                diag,
                formationTarget.col,
                formationTarget.cursorStart,
                formationTarget.cursorEnd
              );
              setIsFormationPickerOpen(false);
              setFormationTarget(null);
            }}
          />
        </Suspense>
      )}

      {/* 1-Click Column 1 Image -> Practical Formation Studio Analyzer Modal */}
      {imageToFormationTarget && (
        <Suspense fallback={null}>
          <FormationStudioModal
            isOpen={true}
            onClose={() => setImageToFormationTarget(null)}
            targetRowIndex={imageToFormationTarget.rowIndex}
            libraryImages={images}
            grade={imageToFormationTarget.grade}
            initialReferenceImage={imageToFormationTarget.image}
            openReferencePanelInitially={true}
            autoAnalyzeReferenceOnOpen={true}
            initialRowContext={imageToFormationTarget.rowContent}
            initialLessonTitle={imageToFormationTarget.lessonTitle}
            onApplyFormationToRow={(_rowIdx, customFormation) => {
              handleApplyAnalyzedFormationToHs(
                imageToFormationTarget.planId,
                imageToFormationTarget.rowIndex,
                customFormation
              );
              setImageToFormationTarget(null);
            }}
          />
        </Suspense>
      )}

      {/* Per-Grade Formation Style Customizer Modal (Khối 1 · Khối 3 · Khối 5) */}
      {isGradeFormationStyleOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
          onClick={() => setIsGradeFormationStyleOpen(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-2xl w-full p-5 shadow-2xl border border-slate-200 space-y-4 max-h-[90vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-amber-100 text-amber-800 rounded-xl">
                  <Compass className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-slate-900">
                    Đa Dạng Hóa Kiểu Sơ Đồ Đội Hình Theo Khối (1 · 2 · 3 · 4 · 5)
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Chọn bộ đội hình riêng cho từng khối để tránh lặp lại giống hệt nhau giữa 5 khối khi in giáo án.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsGradeFormationStyleOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 overflow-y-auto pr-1 text-xs">
              {([1, 2, 3, 4, 5] as const).map((gVal) => {
                const selectedKey = gradeFormationStyles[gVal];
                const selectedInfo = GRADE_FORMATION_STYLE_OPTIONS.find((o) => o.key === selectedKey);
                return (
                  <div
                    key={gVal}
                    className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-extrabold text-sm text-slate-900">
                        {gVal === 1
                          ? 'Khối 1 (Trực quan · Gần gũi · Dễ quan sát)'
                          : gVal === 2
                          ? 'Khối 2 (Nhịp nhàng · 2–4 hàng so le · Vòng tròn đôi)'
                          : gVal === 3
                          ? 'Khối 3 (Nề nếp · Bậc thang · 4 khu A-B-C-D)'
                          : gVal === 4
                          ? 'Khối 4 (Linh hoạt · Vòng tròn/Tuyến tập với vòng)'
                          : 'Khối 5 (Tự quản · Giãn cách 1.5m · 4 Trạm xoay vòng)'}
                      </span>
                      <select
                        value={selectedKey}
                        onChange={(e) =>
                          setGradeFormationStyles((prev) => ({
                            ...prev,
                            [gVal]: e.target.value as GradeFormationStyleKey
                          }))
                        }
                        className="bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        {GRADE_FORMATION_STYLE_OPTIONS.map((opt) => (
                          <option key={opt.key} value={opt.key}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    {selectedInfo && (
                      <p className="text-[11px] text-slate-600 bg-white px-2.5 py-1.5 rounded-lg border border-slate-200">
                        {selectedInfo.shortSummary}
                      </p>
                    )}
                  </div>
                );
              })}

              <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                Các sơ đồ tự vẽ bằng Studio hoặc do AI tạo từ ảnh trò chơi sẽ luôn được giữ nguyên, không bị ghi đè.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setIsGradeFormationStyleOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-xs font-semibold text-slate-700"
              >
                Đóng
              </button>
              <button
                type="button"
                onClick={() => {
                  saveGradeFormationStyles(gradeFormationStyles);
                  const updatedPlans = plansByGrade.map((p) => ({
                    ...p,
                    rows: applyGradeDistinctFormationsToRows(p.rows, p.grade, true, {
                      week: p.week,
                      lessonTitle: p.title,
                      topic: p.topic
                    })
                  }));
                  recordHistory(updatedPlans);
                  setIsGradeFormationStyleOpen(false);
                  showToast('✨ Đã áp dụng bộ sơ đồ đội hình riêng biệt cho cả 5 khối (Khối 1, 2, 3, 4, 5)!');
                }}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm"
              >
                <Check className="w-4 h-4 text-emerald-300" />
                <span>Lưu & Áp Dụng Cho 5 Khối</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Upload Weekly Timetable & Auto-Extract Integrations Modal */}
      {isUploadPlanModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5">
          <div className="bg-white rounded-2xl max-w-xl w-full p-5 shadow-2xl border border-slate-200 space-y-4 max-h-[90vh] flex flex-col">
            <div className="flex justify-between items-center border-b pb-3 shrink-0">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
                  <Upload className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-slate-900">
                    Nạp File Kế Hoạch Tuần & Tự Động Tích Hợp
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Bóc tách thời khóa biểu 7 cột và tự động đưa nội dung tích hợp (QPAN, Năng lực số, Môi trường) vào giáo án 5 khối.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsUploadPlanModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto flex-1 space-y-4 pr-1 text-xs">
              {/* File Upload Dropzone */}
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-slate-300 hover:border-blue-500 rounded-xl p-5 text-center bg-slate-50/70 hover:bg-blue-50/30 transition cursor-pointer flex flex-col items-center justify-center space-y-1.5"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".docx,.doc,.txt,.html,.htm,.csv"
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      handleUploadWeeklyFile(e.target.files[0]);
                    }
                  }}
                />
                <div className="p-2.5 bg-white text-blue-600 rounded-xl shadow-2xs">
                  <FileText className="w-6 h-6 text-blue-600" />
                </div>
                <div>
                  <p className="font-bold text-slate-800 text-xs">
                    {isParsingFile ? 'Đang phân tích tệp kế hoạch...' : 'Bấm để tải tệp Word (.docx) hoặc bảng tuần'}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Hỗ trợ file Word chứa bảng 7 cột chuẩn của tuần học mới.
                  </p>
                </div>
              </div>

              {/* Paste Textarea */}
              <div className="space-y-1">
                <label className="font-bold text-slate-700 text-xs block">
                  Hoặc dán bảng thời khóa biểu tuần từ Word / Excel:
                </label>
                <textarea
                  value={pasteTableText}
                  onChange={(e) => setPasteTableText(e.target.value)}
                  placeholder="Dán nội dung bảng thời khóa biểu 7 cột (Thứ, Tiết, Lớp, Bài học, PPCT, Tích hợp/điều chỉnh, ĐDDH) vào đây..."
                  rows={5}
                  className="w-full p-2.5 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
                />
              </div>

              {/* Feature highlight */}
              <div className="bg-emerald-50/80 border border-emerald-200 rounded-xl p-3 text-[11px] text-emerald-900 flex items-start gap-2">
                <Sparkles className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <p>
                  <strong>Tính năng thông minh:</strong> Hệ thống sẽ tự động quét cột <em>"ND Tích hợp/điều chỉnh"</em> và tiêu đề để đưa các mã Năng lực số (3.1TC1a, 4.1TC1a, 6.1TC2a), QPAN, Bảo vệ môi trường vào mục <strong>I.4 Yêu cầu cần đạt</strong> của giáo án Khối 1, 2, 3, 4, 5.
                </p>
              </div>
            </div>

            <div className="flex justify-between items-center pt-2 border-t border-slate-100 shrink-0 text-xs">
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => {
                    const w10Info = getWeekDateInfo(10);
                    safeLocalStorageSet(
                      'gdtc_dates_w10',
                      JSON.stringify({
                        dateRange: w10Info.dateRangeText,
                        approvalDate: w10Info.approvalDateText
                      })
                    );
                    setWeeklyScheduleRows(getDefaultWeeklySchedule(10));
                    setSelectedWeek(10);
                    onActiveWeekChange?.(10);
                    setCustomDateRange(w10Info.dateRangeText);
                    setCustomApprovalDate(w10Info.approvalDateText);
                    setIsUploadPlanModalOpen(false);
                    showToast('Đã áp dụng mẫu kế hoạch Tuần 10 chuẩn GDPT 2018!');
                  }}
                  className="px-2.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg font-bold"
                >
                  Mẫu Tuần 10
                </button>
                <button
                  onClick={() => {
                    safeLocalStorageSet(
                      'gdtc_dates_w9',
                      JSON.stringify({
                        dateRange: 'Từ ngày 02-06 tháng 11 năm 2026',
                        approvalDate: 'Ngày 06 tháng 11 năm 2026'
                      })
                    );
                    setWeeklyScheduleRows(defaultWeek9Schedule);
                    setSelectedWeek(9);
                    onActiveWeekChange?.(9);
                    setCustomDateRange('Từ ngày 02-06 tháng 11 năm 2026');
                    setCustomApprovalDate('Ngày 06 tháng 11 năm 2026');
                    setIsUploadPlanModalOpen(false);
                    showToast('Đã áp dụng mẫu kế hoạch Tuần 9 chuẩn của trường!');
                  }}
                  className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-semibold"
                >
                  Mẫu Tuần 9
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setIsUploadPlanModalOpen(false)}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg font-semibold"
                >
                  Hủy
                </button>
                <button
                  onClick={() => {
                    if (!pasteTableText.trim()) {
                      showToast('Vui lòng chọn file hoặc dán văn bản bảng kế hoạch!');
                      return;
                    }
                    const parsed = parseUploadedWeeklyPlanTable(pasteTableText);
                    if (parsed.rows && parsed.rows.length > 0) {
                      applyParsedWeeklySchedule(parsed.rows, parsed.week, parsed.dateRange, pasteTableText);
                    } else {
                      showToast('Không phân tích được bảng từ văn bản dán.');
                    }
                  }}
                  className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold shadow-xs"
                >
                  Áp Dụng & Tích Hợp
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PPCT Manager & Pacing Audit Modal */}
      {isPpctManagerOpen && (
        <Suspense fallback={null}>
          <PpctManagerModal
            isOpen={isPpctManagerOpen}
            onClose={() => setIsPpctManagerOpen(false)}
            ppctList={ppctList}
            onUpdatePpctList={(updated) => {
              setPpctList(updated);
              saveStoredPpctData(updated);
            }}
            currentWeek={selectedWeek}
            weeklyScheduleRows={weeklyScheduleRows}
            onSyncScheduleWithPpct={handleSyncScheduleWithPpct}
            showToast={showToast}
          />
        </Suspense>
      )}

      {/* Curriculum Audit & SGK Synchronization Modal (Khối 1 - Khối 3 - Khối 5) */}
      {isAuditModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5">
          <div className="bg-white rounded-2xl max-w-4xl w-full p-5 shadow-2xl border border-slate-200 space-y-4 max-h-[90vh] flex flex-col">
            {/* Header */}
            <div className="flex justify-between items-center border-b pb-3 shrink-0">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-indigo-50 text-indigo-700 rounded-xl">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-sm sm:text-base text-slate-900">
                    Rà Soát & Đối Chiếu Chuẩn SGK (Khối 1 - 2 - 3 - 4 - 5) · Tuần {selectedWeek}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Đối chiếu tên bài TKB vs Giáo án, kỹ thuật động tác, trò chơi và giảm tải cho HS khuyết tật
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsAuditModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Overall Score & 1-Click Sync Banner */}
            <div className="bg-gradient-to-r from-indigo-50 via-blue-50 to-emerald-50 border border-indigo-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-indigo-900">
                    Mức độ đồng bộ chuẩn SGK:
                  </span>
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-extrabold ${auditReport.allPassed ? 'bg-emerald-600 text-white' : 'bg-amber-500 text-white'}`}>
                    {auditReport.overallScore}% Chuẩn
                  </span>
                </div>
                <div className="w-64 bg-slate-200 rounded-full h-2 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-500 ${auditReport.allPassed ? 'bg-emerald-500' : 'bg-indigo-600'}`}
                    style={{ width: `${auditReport.overallScore}%` }}
                  />
                </div>
                <p className="text-[11px] text-slate-600">
                  {auditReport.passedChecks}/{auditReport.totalChecks} tiêu chí kiểm định đã đạt chuẩn tuyệt đối
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    handleAutoSyncAllCurriculum();
                    setIsAuditModalOpen(false);
                  }}
                  className="px-4 py-2 bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white rounded-xl font-bold text-xs shadow-md flex items-center gap-1.5 transition active:scale-95"
                >
                  <Sparkles className="w-4 h-4 text-amber-200" />
                  <span>Đồng Bộ 100% Cả 5 Khối Chuẩn SGK</span>
                  {isGuest && <Lock className="w-3.5 h-3.5 text-amber-200" />}
                </button>
              </div>
            </div>

            {/* Checklist Table */}
            <div className="overflow-auto flex-1 border border-slate-200 rounded-xl">
              <table className="w-full min-w-[680px] text-left text-xs border-collapse">
                <thead className="bg-slate-100 text-slate-700 sticky top-0 border-b border-slate-200 font-bold">
                  <tr>
                    <th className="p-2.5 w-24">Khối / PPCT</th>
                    <th className="p-2.5">Tên Bài TKB vs Giáo Án</th>
                    <th className="p-2.5">Động Tác Cột 1 & Ảnh</th>
                    <th className="p-2.5">Trò Chơi SGK</th>
                    <th className="p-2.5 w-32">HS Khuyết Tật</th>
                    <th className="p-2.5 w-28 text-center">Trạng Thái</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {auditReport.items.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/80 transition">
                      <td className="p-2.5 align-top font-bold text-slate-800">
                        <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-extrabold ${
                          item.grade === 1 ? 'bg-blue-100 text-blue-800'
                          : item.grade === 2 ? 'bg-sky-100 text-sky-800'
                          : item.grade === 3 ? 'bg-emerald-100 text-emerald-800'
                          : item.grade === 4 ? 'bg-amber-100 text-amber-800'
                          : 'bg-purple-100 text-purple-800'
                        }`}>
                          Khối {item.grade}
                        </span>
                        <div className="text-[11px] text-slate-500 font-semibold mt-0.5">
                          Tiết {item.ppct}
                        </div>
                      </td>
                      <td className="p-2.5 align-top">
                        <div className="font-semibold text-slate-800 text-[11px]">
                          {item.cleanMasterTitle}
                        </div>
                        <div className="flex items-center gap-1 mt-1 text-[10px]">
                          {item.isTitleSynced ? (
                            <span className="text-emerald-700 flex items-center gap-0.5 font-medium">
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Khớp 100% TKB & Giáo án
                            </span>
                          ) : (
                            <span className="text-amber-700 flex items-center gap-0.5 font-medium">
                              <AlertCircle className="w-3 h-3 text-amber-500" /> Chưa khớp TKB
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="p-2.5 align-top">
                        <div className="font-medium text-slate-700 text-[11px]">
                          {item.movementText}
                        </div>
                        <div className="flex items-center gap-1 mt-1 text-[10px]">
                          {item.hasAuthenticImage ? (
                            <span className="text-blue-700 flex items-center gap-0.5 font-medium">
                              <CheckCircle2 className="w-3 h-3 text-blue-600" /> Ảnh scan SGK thật
                            </span>
                          ) : (
                            <span className="text-amber-700 flex items-center gap-0.5 font-medium">
                              <AlertCircle className="w-3 h-3 text-amber-500" /> Ảnh cần thay thế
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="p-2.5 align-top text-[11px] text-slate-700">
                        <div><strong className="text-[10px] text-slate-500">Khởi động:</strong> {item.warmupGame}</div>
                        <div><strong className="text-[10px] text-slate-500">Vận động:</strong> {item.practiceGame}</div>
                      </td>
                      <td className="p-2.5 align-top text-[11px]">
                        {item.hasDisabledCompetencies ? (
                          <span className="text-emerald-700 font-medium flex items-center gap-1">
                            <Check className="w-3 h-3 text-emerald-600" /> Đã có giảm tải
                          </span>
                        ) : (
                          <span className="text-amber-700 font-medium flex items-center gap-1">
                            <AlertCircle className="w-3 h-3 text-amber-500" /> Cần bổ sung
                          </span>
                        )}
                      </td>
                      <td className="p-2.5 align-top text-center">
                        {item.status === 'passed' ? (
                          <span className="inline-block px-2 py-1 bg-emerald-100 text-emerald-800 rounded-full font-bold text-[10px]">
                            ✓ Đạt Chuẩn
                          </span>
                        ) : (
                          <span className="inline-block px-2 py-1 bg-amber-100 text-amber-900 rounded-full font-bold text-[10px]">
                            ⚠️ Cần Đồng Bộ
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Footer */}
            <div className="flex justify-between items-center pt-2 border-t border-slate-100 shrink-0 text-xs">
              <span className="text-slate-500 text-[11px]">
                Nguồn đối chiếu: Khung chương trình chuẩn SGK GDTC GDPT 2018 (Kết nối tri thức)
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setIsAuditModalOpen(false)}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-semibold"
                >
                  Đóng
                </button>
                <button
                  onClick={() => {
                    handleAutoSyncAllCurriculum();
                    setIsAuditModalOpen(false);
                  }}
                  className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold shadow-xs flex items-center gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Đồng Bộ Ngay</span>
                  {isGuest && <Lock className="w-3 h-3 text-amber-200" />}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Classified Movement & Game Image Picker */}
      {pickerOpen && pickerTarget && (
        <Suspense fallback={null}>
          <ClassifiedImagePickerModal
          isOpen={pickerOpen}
          onClose={() => {
            setPickerOpen(false);
            setPickerTarget(null);
          }}
          images={images}
          initialGrade={pickerTarget.grade ? (String(pickerTarget.grade) as '1' | '2' | '3' | '4' | '5') : 'all'}
          initialCategory={pickerTarget.category || 'all'}
          initialSearchQuery={pickerTarget.searchQuery}
          suggestedKeywords={pickerTarget.suggestedKeywords}
          targetInfo={{
            grade: pickerTarget.grade,
            lessonTitle: pickerTarget.lessonTitle,
            lessonTopic: pickerTarget.lessonTopic,
            rowName: pickerTarget.rowName,
            rowIndex: pickerTarget.rowIndex,
            gameName: pickerTarget.gameName
          }}
          matchingGameTargets={
            pickerTarget.gameName
              ? findMatchingGameSlotsAcrossPlans(
                  getEditablePlansList(),
                  pickerTarget.gameName,
                  pickerTarget.category === 'tro_choi_kd' || pickerTarget.category === 'tro_choi_vd'
                    ? pickerTarget.category
                    : 'any'
                )
              : []
          }
          onSelectImage={handleAttachImage}
          onSelectImageForAllMatchingGrades={handleAttachImageForMatchingGrades}
        />
        </Suspense>
      )}

      {/* Version History & Draft Recovery Modal */}
      {isVersionModalOpen && (
        <Suspense fallback={null}>
          <PlanVersionHistoryModal
          isOpen={isVersionModalOpen}
          onClose={() => setIsVersionModalOpen(false)}
          store={planVersionStore}
          initialTargetKey={versionModalInitialKey}
          targets={plansByGrade.map((p) => ({
            week: p.week,
            grade: p.grade as GradeLevel,
            lessonNum: p.lessonNum,
            title: p.title,
            currentPlan: p,
            defaultBaselinePlan: buildBaselinePlanForSlot(
              p.grade as GradeLevel,
              p.lessonNum,
              `k${p.grade}_t${p.lessonNum}`
            )
          }))}
          onSaveNewVersion={(plan, customLabel, markAsBest, baselinePlan, forceNew) => {
            if (onSaveOfficialVersion) {
              flushPendingDraft();
              onSaveOfficialVersion(plan, customLabel, markAsBest, baselinePlan, forceNew ?? true);
              setAutoDraftStatus('saved');
            }
          }}
          onLoadVersion={(planKey, versionId) => {
            if (onLoadPlanVersion) {
              onLoadPlanVersion(planKey, versionId);
            }
          }}
          onToggleBest={(planKey, versionId) => {
            if (onToggleBestVersion) {
              onToggleBestVersion(planKey, versionId);
            }
          }}
          onDeleteVersion={(planKey, versionId) => {
            if (onDeletePlanVersion) {
              onDeletePlanVersion(planKey, versionId);
            }
          }}
          onPruneOldVersions={onPruneOldVersions}
          onResetToDefaultBaseline={(target) => {
            if (!target.defaultBaselinePlan) return;
            const fresh = normalizeMasterPlan(target.defaultBaselinePlan);
            setPlansByGrade((prev) =>
              prev.map((p) =>
                p.grade === fresh.grade && p.lessonNum === fresh.lessonNum && p.week === fresh.week
                  ? fresh
                  : p
              )
            );
            if (onSaveOfficialVersion) {
              onSaveOfficialVersion(fresh, 'Khôi phục từ bản gốc mặc định', false, fresh);
            }
            showToast(
              `↩️ Đã khôi phục Tuần ${fresh.week} · Khối ${fresh.grade} · Tiết ${fresh.lessonNum} về mẫu gốc (các phiên bản cũ vẫn được giữ trong lịch sử).`
            );
          }}
        />
        </Suspense>
      )}

      {isSemesterBundleOpen && (
        <Suspense fallback={null}>
          <SemesterBundleExportModal
            isOpen={isSemesterBundleOpen}
            onClose={() => setIsSemesterBundleOpen(false)}
            initialGrade={semesterBundleGrade}
            initialScope={semesterBundleScope}
            currentWeek={selectedWeek}
            schoolSettings={localSettings}
            resolveWeekPlansForGrade={resolveWeekPlansForGrade}
            lessonPlanColWidths={lessonCols.widths}
            scheduleColWidths={scheduleCols.widths}
            imageMaxHeightPt={Math.max(82, Math.min(120, Math.round(imageHeight * 0.85)))}
            layoutBlueprint={activeLayoutBlueprint || null}
            showToast={showToast}
          />
        </Suspense>
      )}

      {isSgvModalOpen && (
        <Suspense fallback={null}>
          <SgvGuideModal
        isOpen={isSgvModalOpen}
        onClose={() => setIsSgvModalOpen(false)}
        activeGrade={
          viewMode.startsWith('grade_')
            ? Number(viewMode.replace('grade_', ''))
            : currentMasterPlan?.grade || initialGrade || 3
        }
        activeWeek={selectedWeek}
        activeLessonNum={
          (() => {
            const gTarget = viewMode.startsWith('grade_')
              ? Number(viewMode.replace('grade_', ''))
              : currentMasterPlan?.grade || initialGrade || 3;
            const matchPlan = plansByGrade.find((p) => p.grade === gTarget);
            return matchPlan?.lessonNum || currentMasterPlan?.lessonNum;
          })()
        }
        activeTitle={
          (() => {
            const gTarget = viewMode.startsWith('grade_')
              ? Number(viewMode.replace('grade_', ''))
              : currentMasterPlan?.grade || initialGrade || 3;
            const matchPlan = plansByGrade.find((p) => p.grade === gTarget);
            return matchPlan?.title || currentMasterPlan?.title || initialTitle;
          })()
        }
        activeTopic={
          (() => {
            const gTarget = viewMode.startsWith('grade_')
              ? Number(viewMode.replace('grade_', ''))
              : currentMasterPlan?.grade || initialGrade || 3;
            const matchPlan = plansByGrade.find((p) => p.grade === gTarget);
            return matchPlan?.topic || currentMasterPlan?.topic || initialTopic;
          })()
        }
        images={images}
        onApplySgvLesson={(sgvUnit: SgvLessonUnit, unitPeriodIndex?: number) => {
          const sameGradePlans = plansByGrade.filter((p) => p.grade === sgvUnit.grade);
          const updated = plansByGrade.map((p) => {
            if (p.grade !== sgvUnit.grade) return p;
            // When 2 periods of the same grade exist in the week, let each period resolve its OWN PPCT slot (e.g. T25 = Tiết 1/3, T26 = Tiết 2/3)
            const explicitForThisPlan = sameGradePlans.length === 1 ? unitPeriodIndex : undefined;
            const newRows = applySgvOfficialLessonToRows(
              sgvUnit,
              p.grade,
              p.title || sgvUnit.title,
              images,
              p.week || selectedWeek,
              p.lessonNum,
              explicitForThisPlan
            );
            return {
              ...p,
              rows: newRows
            };
          });
          recordHistory(updated);
          showToast(
            `✓ Đã chia tiết theo PPCT & áp dụng SGV Lớp ${sgvUnit.grade} (${sgvUnit.sgvPages}): "${sgvUnit.title}" vào giáo án Tuần ${selectedWeek}!`
          );
        }}
        onInsertSgvSection={(payload: SgvInsertPayload) => {
          const activeTargetGrade = viewMode.startsWith('grade_')
            ? Number(viewMode.replace('grade_', ''))
            : payload.lesson.grade;
          const hasMatchingGrade = plansByGrade.some((p) => p.grade === activeTargetGrade);
          const resolvedGrade = hasMatchingGrade
            ? activeTargetGrade
            : currentMasterPlan?.grade || initialGrade || payload.lesson.grade;

          const updated = plansByGrade.map((p) => {
            if (p.grade !== resolvedGrade) return p;
            return {
              ...p,
              rows: insertSgvSectionIntoRows(p.rows, payload)
            };
          });
          recordHistory(updated);
          showToast(
            `✓ Đã chèn ${payload.targetLabel} (${payload.lesson.title}) vào Giáo án Lớp ${resolvedGrade} · Tuần ${selectedWeek}!`
          );
        }}
      />
        </Suspense>
      )}

      {interactiveSlideDeck && (
        <InteractiveSlideStudioModal
          isOpen={Boolean(interactiveSlideDeck)}
          onClose={() => setInteractiveSlideDeck(null)}
          initialDeck={interactiveSlideDeck}
          showToast={showToast}
        />
      )}

      {/* Floating Bottom Quick Action Bar (Move Row Up/Down, Copy/Paste, Merge/Unmerge, Undo/Redo — never scroll up!) */}
      {(() => {
        const sel = getNormalizedSelectionBounds();
        if (!sel) return null;
        const isMultiCell = sel.rowCount > 1 || sel.colCount > 1;
        if (!isMultiCell && !isScheduleMergeMode) return null;
        const rowIdSet = new Set(
          filteredWeeklyScheduleRows.slice(sel.minR, sel.maxR + 1).map((r) => r.id)
        );
        const hasMerged = scheduleMerges.some((reg) => {
          if (!reg.rowIds.some((id) => rowIdSet.has(id))) return false;
          const regEndC = reg.startCol + reg.colSpan - 1;
          return !(regEndC < sel.minC || reg.startCol > sel.maxC);
        });
        const canUp = sel.minR > 0;
        const canDown = sel.maxR < filteredWeeklyScheduleRows.length - 1;
        return (
          <div className="no-print fixed bottom-4 left-1/2 -translate-x-1/2 z-[9000] max-w-[96vw] flex flex-wrap items-center justify-center gap-1.5 px-3 py-2 rounded-2xl bg-slate-900/95 text-white shadow-2xl border border-slate-700 text-xs">
            <span className="font-semibold text-indigo-200 whitespace-nowrap pr-1">
              {sel.rowCount}×{sel.colCount}
            </span>
            <button
              type="button"
              disabled={!canUp}
              onClick={() => handleMoveSelectedScheduleRows(-1)}
              className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-35 text-white font-bold flex items-center gap-1 transition whitespace-nowrap"
              title="Đưa dòng đang chọn lên trên (tự vượt qua khối gộp liền trên)"
            >
              <ChevronUp className="w-3.5 h-3.5" />
              <span>Lên trên</span>
            </button>
            <button
              type="button"
              disabled={!canDown}
              onClick={() => handleMoveSelectedScheduleRows(1)}
              className="px-2.5 py-1 rounded-lg bg-slate-700 hover:bg-slate-600 disabled:opacity-35 text-white font-bold flex items-center gap-1 transition whitespace-nowrap"
              title="Đưa dòng đang chọn xuống dưới (tự vượt qua khối gộp liền dưới)"
            >
              <ChevronDown className="w-3.5 h-3.5" />
              <span>Xuống</span>
            </button>
            <button
              type="button"
              onClick={handleCopyScheduleSelection}
              className="px-2.5 py-1 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-bold flex items-center gap-1 transition whitespace-nowrap"
              title="Sao chép nội dung vùng đang chọn (Ctrl+C)"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Chép</span>
            </button>
            {copiedScheduleCells && (
              <button
                type="button"
                onClick={() => {
                  void handlePasteScheduleAtSelection();
                }}
                className="px-2.5 py-1 rounded-lg bg-teal-600 hover:bg-teal-500 text-white font-bold flex items-center gap-1 transition whitespace-nowrap"
                title="Dán nội dung đã sao chép vào vị trí đang chọn (Ctrl+V)"
              >
                <Clipboard className="w-3.5 h-3.5" />
                <span>Dán</span>
              </button>
            )}
            {isMultiCell && (
              <button
                type="button"
                onClick={handleMergeSelectedCells}
                className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold flex items-center gap-1 transition whitespace-nowrap"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Gộp</span>
              </button>
            )}
            {hasMerged && (
              <button
                type="button"
                onClick={handleUnmergeSelectedCells}
                className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold flex items-center gap-1 transition whitespace-nowrap"
              >
                <Scissors className="w-3.5 h-3.5" />
                <span>Tách</span>
              </button>
            )}
            {(scheduleUndoStack.length > 0 || scheduleRedoStack.length > 0) && (
              <div className="flex items-center gap-1 pl-1 border-l border-slate-700">
                <button
                  type="button"
                  disabled={scheduleUndoStack.length === 0}
                  onClick={handleUndoSchedule}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-35 text-slate-200"
                  title="Hoàn tác (Ctrl+Z)"
                >
                  <Undo2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={scheduleRedoStack.length === 0}
                  onClick={handleRedoSchedule}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-35 text-slate-200"
                  title="Làm lại (Ctrl+Y)"
                >
                  <Redo2 className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
            <button
              type="button"
              onClick={() => setMergeSelection(null)}
              className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold whitespace-nowrap"
            >
              Bỏ chọn
            </button>
          </div>
        );
      })()}

      {/* Word-Style Right-Click Context Menu for Weekly Schedule Table & Lesson Plan Text Editing */}
      <EditorContextMenu
        menu={editorContextMenu}
        onClose={() => setEditorContextMenu(null)}
        onMergeSelection={handleMergeSelectedCells}
        onQuickMergeDown={handleQuickMergeDown}
        onQuickMergeRight={handleQuickMergeRight}
        onUnmergeSelection={handleUnmergeSelectedCells}
        onAutoMergeSameGrade={handleAutoMergeSameGradeLesson}
        onGroupByGradeAndAutoMerge={handleGroupByGradeAndAutoMerge}
        onUnmergeAll={handleUnmergeAllScheduleCells}
        onApplyCellStyle={handleApplyCellStyleToSelection}
        onClearCellStyle={handleClearCellStyleOnSelection}
        onSelectEntireRow={handleSelectEntireScheduleRow}
        onCopySelection={handleCopyScheduleSelection}
        onPasteAtSelection={() => {
          void handlePasteScheduleAtSelection();
        }}
        onUndoSchedule={handleUndoSchedule}
        onRedoSchedule={handleRedoSchedule}
        onInsertRowAbove={(rowId) => handleInsertScheduleRowAt(rowId, 'above')}
        onInsertRowBelow={(rowId) => handleInsertScheduleRowAt(rowId, 'below')}
        onMoveRowUp={(rowId) => handleMoveScheduleRow(rowId, -1)}
        onMoveRowDown={(rowId) => handleMoveScheduleRow(rowId, 1)}
        onDeleteRow={handleDeleteScheduleRow}
        onInsertColLeft={(colIdx) => handleInsertScheduleColumn(colIdx)}
        onInsertColRight={(colIdx) => handleInsertScheduleColumn(colIdx + 1)}
        onDeleteCustomCol={handleDeleteScheduleColumn}
        onToggleEditMode={() => setIsEditMode((v) => !v)}
        onApplyScheduleTextCase={handleApplyScheduleTextCase}
        onNotify={showToast}
      />

      {/* Welcome Greeting & Quick 5-Question Survey Modal on Tab 6 */}
      <Tab6WelcomeSurveyModal
        isOpen={isWelcomeSurveyOpen}
        onClose={() => setIsWelcomeSurveyOpen(false)}
        teacherEmail={authUser?.email}
        teacherName={authUser?.fullName || localSettings.teacherName}
        schoolName={localSettings.schoolName}
        weekViewed={selectedWeek}
        defaultEducationLevel="tieu_hoc"
        detectedGradesLabel={bundleGradesFullLabel || `Khối ${safeInitialGrade}`}
        detectedClassesLabel={Array.from(
          new Set(
            filteredWeeklyScheduleRows
              .map((r) => String(r.className || '').trim())
              .filter(Boolean)
          )
        )
          .slice(0, 10)
          .join(', ')}
        onSubmitted={(savedToCloud) => {
          showToast(
            savedToCloud
              ? 'Trân trọng cảm ơn quý thầy cô! Góp ý đã được gửi tới đội ngũ PeSmartPlan 2.0.'
              : 'Trân trọng cảm ơn quý thầy cô! Góp ý của thầy cô đã được ghi nhận.'
          );
        }}
      />
    </div>
  );
});
