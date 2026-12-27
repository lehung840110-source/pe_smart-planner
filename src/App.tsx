import React, { useState, useEffect, useMemo, useRef, useCallback, useTransition, lazy, Suspense } from 'react';
import { Header } from './components/Header';
import { LeftSidebarNav } from './components/LeftSidebarNav';
import { TabGenerator } from './components/TabGenerator';
import type { VisionAnalysisResult } from './components/VisionAnalysisModal';
import { LockedFeatureGate } from './components/LockedFeatureGate';
import { GlobalFloatingTextCaseBar } from './components/TextCaseToolbar';
import { OfflineIndicator } from './components/OfflineIndicator';
import { SeasonalParticlesOverlay } from './components/SeasonalParticlesOverlay';
import { SeasonalHeroBanner } from './components/SeasonalHeroBanner';
import { AppFooterBanner } from './components/AppFooterBanner';
import { FloatingMiniAudioBar } from './components/FloatingMiniAudioBar';
import { TabAudioGuideBar } from './components/TabAudioGuideBar';
import { RelaxMusicInlineBar } from './components/RelaxMusicInlineBar';
import { useSeasonTheme } from './contexts/SeasonThemeContext';
import {
  FormationDiagram,
  CUSTOM_FORMATIONS_CHANGED_EVENT,
  OPEN_BACKUP_RESTORE_EVENT,
  TRIGGER_CLOUD_SYNC_EVENT,
  getSavedCustomFormations,
  getGradeFormationStyles,
  saveCustomFormationToStorage,
  saveCustomFormationsList,
  saveGradeFormationStyles,
  hydrateCustomFormationsFromDB,
  mergeCustomFormationsIntoStorage,
  standardFormationDiagrams
} from './data/formationDiagrams';
import { ParsedLessonFileResult, customTemplateToMasterPlan } from './utils/documentParser';
import type { Marketing30DaySlot } from './utils/marketing30DayPlan';
import type { PartnerTargetItem } from './utils/partnerOutreachPlan';

const MARKETING_30DAY_UPDATED_EVENT_NAME = 'gdtc:marketing-30day-plan-updated';
const PARTNER_OUTREACH_UPDATED_EVENT_NAME = 'gdtc:partner-outreach-updated';

const STANDALONE_MARKETING_TABS: ReadonlySet<MarketingTabId> = new Set([
  'composer',
  'ideas',
  'partners',
  'library',
  'tutorials',
  'plan30',
  'calendar',
  'comments',
  'fanpage_feed',
  'engagement',
  'groups',
  'connect',
]);

function detectStandaloneMarketingRoute(): { active: boolean; tab: MarketingTabId } {
  if (typeof window === 'undefined') return { active: false, tab: 'calendar' };
  try {
    const pathname = window.location.pathname.replace(/\/+$/, '').toLowerCase();
    const params = new URLSearchParams(window.location.search);
    const modeParam = (params.get('mode') || params.get('hub') || '').toLowerCase();
    const active =
      pathname === '/truyen-thong' ||
      pathname === '/marketing-hub' ||
      modeParam === 'marketing-hub' ||
      modeParam === 'marketing' ||
      modeParam === 'truyen-thong';
    const rawTab = (params.get('tab') || '').trim() as MarketingTabId;
    const tab = STANDALONE_MARKETING_TABS.has(rawTab) ? rawTab : 'calendar';
    return { active, tab };
  } catch {
    return { active: false, tab: 'calendar' };
  }
}

function formatVnTimeHHmmLocal(tsMs: number): string {
  try {
    return new Intl.DateTimeFormat('vi-VN', {
      timeZone: 'Asia/Ho_Chi_Minh',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(new Date(tsMs));
  } catch {
    const d = new Date(tsMs);
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }
}

// Resilient dynamic-import wrapper: retries transient network / server-restart blips cleanly
function lazyWithRetry<T extends React.ComponentType<any>>(
  loader: () => Promise<{ default: T }>,
  retries = 2
) {
  return lazy(async () => {
    const delays = [350, 900];
    let lastError: unknown;
    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        return await loader();
      } catch (err) {
        lastError = err;
        if (attempt < retries) {
          await new Promise((resolve) => setTimeout(resolve, delays[attempt] ?? 1000));
        }
      }
    }
    const errMsg = lastError instanceof Error ? lastError.message : String(lastError || '');
    if (
      typeof window !== 'undefined' &&
      /Failed to fetch dynamically imported module|Importing a module script failed/i.test(errMsg)
    ) {
      try {
        const lastReload = Number(window.sessionStorage.getItem('gdtc_chunk_reload_ts') || '0');
        if (Date.now() - lastReload > 10000) {
          window.sessionStorage.setItem('gdtc_chunk_reload_ts', String(Date.now()));
          window.location.reload();
          return new Promise<{ default: T }>(() => {});
        }
      } catch {
        // ignore storage errors
      }
    }
    throw lastError;
  });
}

class ModalErrorBoundary extends React.Component<
  { children: React.ReactNode; isEn: boolean },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode; isEn: boolean }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: unknown) {
    console.warn('ModalErrorBoundary caught modal load error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 no-print">
          <div className="max-w-sm w-full bg-white rounded-2xl border border-slate-200 p-5 text-center shadow-xl space-y-3">
            <h3 className="text-base font-extrabold text-slate-900">
              {this.props.isEn ? 'Could not open this tool' : 'Không thể mở công cụ lúc này'}
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              {this.props.isEn
                ? 'A newer version of the app may be available. Please refresh the page or try again.'
                : 'Ứng dụng có thể vừa được cập nhật. Vui lòng tải lại trang hoặc thử mở lại.'}
            </p>
            <div className="flex items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => this.setState({ hasError: false })}
                className="px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer"
              >
                {this.props.isEn ? 'Close' : 'Đóng'}
              </button>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
              >
                {this.props.isEn ? 'Reload Page' : 'Tải lại trang'}
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// Lazy-loaded heavy tabs (keeps initial JS bundle lean & fast on mobile + desktop)
const loadTabExportPrint = () => import('./components/TabExportPrint');
const loadTabImageLibrary = () => import('./components/TabImageLibrary');
const TabScan = lazyWithRetry(() => import('./components/TabScan').then((m) => ({ default: m.TabScan })));
const TabImageLibrary = lazyWithRetry(() => loadTabImageLibrary().then((m) => ({ default: m.TabImageLibrary })));
const TabExtractSample = lazyWithRetry(() => import('./components/TabExtractSample').then((m) => ({ default: m.TabExtractSample })));
const TabScenarioLibrary = lazyWithRetry(() => import('./components/TabScenarioLibrary').then((m) => ({ default: m.TabScenarioLibrary })));
const TabExportPrint = lazyWithRetry(() => loadTabExportPrint().then((m) => ({ default: m.TabExportPrint })));
const TabTemplateLab = lazyWithRetry(() => import('./components/TabTemplateLab').then((m) => ({ default: m.TabTemplateLab })));
const TabIntro = lazyWithRetry(() => import('./components/TabIntro').then((m) => ({ default: m.TabIntro })));
const TabFeedback = lazyWithRetry(() => import('./components/TabFeedback').then((m) => ({ default: m.TabFeedback })));
const ThcsLessonStudio = lazyWithRetry(() => import('./components/ThcsLessonStudio').then((m) => ({ default: m.ThcsLessonStudio })));
const ThptLessonStudio = lazyWithRetry(() => import('./components/ThptLessonStudio').then((m) => ({ default: m.ThptLessonStudio })));

// Lazy-loaded 100% Pure English PE Suite (loaded only when user activates EN mode)
const loadEnglishWorkspaceSuite = () => import('./components/EnglishWorkspaceSuite');
const EnglishLessonPlanner = lazyWithRetry(() => loadEnglishWorkspaceSuite().then((m) => ({ default: m.EnglishLessonPlanner })));
const EnglishExportPrintView = lazyWithRetry(() => loadEnglishWorkspaceSuite().then((m) => ({ default: m.EnglishExportPrintView })));
const EnglishSecondaryStudio = lazyWithRetry(() => loadEnglishWorkspaceSuite().then((m) => ({ default: m.EnglishSecondaryStudio })));
const EnglishVisualLibrary = lazyWithRetry(() => loadEnglishWorkspaceSuite().then((m) => ({ default: m.EnglishVisualLibrary })));
const EnglishScenarioLibrary = lazyWithRetry(() => loadEnglishWorkspaceSuite().then((m) => ({ default: m.EnglishScenarioLibrary })));
const EnglishScannerWorkspace = lazyWithRetry(() => loadEnglishWorkspaceSuite().then((m) => ({ default: m.EnglishScannerWorkspace })));
const EnglishMasterTemplateView = lazyWithRetry(() => loadEnglishWorkspaceSuite().then((m) => ({ default: m.EnglishMasterTemplateView })));
const EnglishTemplateLab = lazyWithRetry(() => loadEnglishWorkspaceSuite().then((m) => ({ default: m.EnglishTemplateLab })));
const EnglishFeedbackView = lazyWithRetry(() => loadEnglishWorkspaceSuite().then((m) => ({ default: m.EnglishFeedbackView })));
const loadEnglishToolModals = () => import('./components/EnglishToolModals');
const EnglishFormationLibraryModal = lazyWithRetry(() => loadEnglishToolModals().then((m) => ({ default: m.EnglishFormationLibraryModal })));
const EnglishFormationStudioModal = lazyWithRetry(() => loadEnglishToolModals().then((m) => ({ default: m.EnglishFormationStudioModal })));
const EnglishWeeklyLibraryModal = lazyWithRetry(() => loadEnglishToolModals().then((m) => ({ default: m.EnglishWeeklyLibraryModal })));
const EnglishOerResourcesModal = lazyWithRetry(() => loadEnglishToolModals().then((m) => ({ default: m.EnglishOerResourcesModal })));
const EnglishBackupRestoreModal = lazyWithRetry(() => loadEnglishToolModals().then((m) => ({ default: m.EnglishBackupRestoreModal })));
const EnglishVirtualCoachModal = lazyWithRetry(() => loadEnglishToolModals().then((m) => ({ default: m.EnglishVirtualCoachModal })));
const EnglishImportModal = lazyWithRetry(() => loadEnglishToolModals().then((m) => ({ default: m.EnglishImportModal })));
const EnglishAccountModal = lazyWithRetry(() => loadEnglishToolModals().then((m) => ({ default: m.EnglishAccountModal })));
const CountryOnboardingModal = lazyWithRetry(() => import('./components/CountryOnboardingModal').then((m) => ({ default: m.CountryOnboardingModal })));
const EnglishQuickTranslatePopover = lazyWithRetry(() => import('./components/EnglishQuickTranslatePopover').then((m) => ({ default: m.EnglishQuickTranslatePopover })));
const EnglishPeAiStudioModal = lazyWithRetry(() => import('./components/EnglishPeAiStudioModal').then((m) => ({ default: m.EnglishPeAiStudioModal })));
import {
  buildEnglishPrimaryLesson,
  type EnglishLessonPlan,
  type EnglishPeLevel,
  type EnglishPeScenario
} from './data/englishPeCurriculum';
import {
  SEA_COUNTRY_STORAGE_KEY,
  SEA_PE_CURRICULA,
  type CountryCurriculumUnit,
  type SeaCountryCode,
  type SeaCountryCurriculum,
  buildCountryAlignedLesson,
  getSeaCountryCurriculum
} from './data/seaPeCurricula';

// Lazy-loaded modals (never downloaded or mounted until actually opened)
const SettingsModal = lazyWithRetry(() => import('./components/SettingsModal').then((m) => ({ default: m.SettingsModal })));
const SelectCellModal = lazyWithRetry(() => import('./components/SelectCellModal').then((m) => ({ default: m.SelectCellModal })));
const ScenarioModal = lazyWithRetry(() => import('./components/ScenarioModal').then((m) => ({ default: m.ScenarioModal })));
const VisionAnalysisModal = lazyWithRetry(() => import('./components/VisionAnalysisModal').then((m) => ({ default: m.VisionAnalysisModal })));
const ImportLessonModal = lazyWithRetry(() => import('./components/ImportLessonModal').then((m) => ({ default: m.ImportLessonModal })));
const SmartCleanModal = lazyWithRetry(() => import('./components/SmartCleanModal').then((m) => ({ default: m.SmartCleanModal })));
const FormationStudioModal = lazyWithRetry(() => import('./components/FormationStudioModal').then((m) => ({ default: m.FormationStudioModal })));
const HocLieuGdtcModal = lazyWithRetry(() => import('./components/HocLieuGdtcModal').then((m) => ({ default: m.HocLieuGdtcModal })));
const SelectFormationModal = lazyWithRetry(() => import('./components/SelectFormationModal').then((m) => ({ default: m.SelectFormationModal })));
const GoogleDriveModal = lazyWithRetry(() => import('./components/GoogleDriveModal').then((m) => ({ default: m.GoogleDriveModal })));
const BackupRestoreModal = lazyWithRetry(() => import('./components/BackupRestoreModal').then((m) => ({ default: m.BackupRestoreModal })));
const AuthModal = lazyWithRetry(() => import('./components/AuthModal').then((m) => ({ default: m.AuthModal })));
const AuthorPostLoginWelcomeModal = lazyWithRetry(() =>
  import('./components/AuthorOpenLetterCard').then((m) => ({
    default: m.AuthorPostLoginWelcomeModal
  }))
);
const SemesterBundleExportModal = lazyWithRetry(() => import('./components/SemesterBundleExportModal').then((m) => ({ default: m.SemesterBundleExportModal })));
const WeeklyPlanLibraryModal = lazyWithRetry(() => import('./components/WeeklyPlanLibraryModal').then((m) => ({ default: m.WeeklyPlanLibraryModal })));
const OerPlatformSearchModal = lazyWithRetry(() => import('./components/OerPlatformSearchModal').then((m) => ({ default: m.OerPlatformSearchModal })));
const RelaxationLoungeModal = lazyWithRetry(() => import('./components/RelaxationLoungeModal').then((m) => ({ default: m.RelaxationLoungeModal })));
const RealTeacherRainyDemoModal = lazyWithRetry(() =>
  import('./components/RealTeacherRainyDemoModal').then((m) => ({ default: m.RealTeacherRainyDemoModal }))
);
const PerformanceBoosterModal = lazyWithRetry(() =>
  import('./components/PerformanceBoosterModal').then((m) => ({ default: m.PerformanceBoosterModal }))
);
const AdminMarketingHubModal = lazyWithRetry(() =>
  import('./components/AdminMarketingHubModal').then((m) => ({ default: m.AdminMarketingHubModal }))
);
import type { MarketingTabId } from './components/AdminMarketingHubModal';
import {
  getCachedPendingMarketingApprovalCount,
  loadAdminMarketingPosts,
} from './services/adminMarketingService';
import {
  getPerformanceMode,
  PERFORMANCE_MODE_CHANGED_EVENT,
  scheduleIdleTask
} from './utils/performanceBooster';
import {
  findMatchingGameSlotsAcrossPlans,
  applyGameImageToMatchingPlans,
  extractGameNameFromRowText,
  doGameNamesMatch,
  ensureWeeklyFitnessRowInRows
} from './utils/planAutoMatcher';
import { enforceStrict3ColumnSeparation } from './utils/columnSeparationSanitizer';
import { useAuth, PaymentProofRequest } from './contexts/AuthContext';
import {
  defaultSchoolSettings,
  defaultScenarios,
  defaultSgkImages,
  initialLessonsData,
} from './data/defaultData';
import { MasterPlanItem, masterPlansTuan8, normalizeMasterPlan } from './data/masterTemplateTuan8';
import { masterPlansTuan9 } from './data/masterTemplateTuan9';
import {
  buildMasterPlanIntegrationsFromAddress,
  applyOfficialIntegrationsToLessonRows,
  hasActivityIntegrationMarkers,
  hasExplicitOfficialIntegration,
  hasStaleFallbackIntegrationMarkers
} from './data/integrationAddressesData';
import { GradeLevel, SgkImageItem, ScenarioItem, SchoolSettings, LessonRow, ImageCategory, UserCustomTemplate, CustomLayoutBlueprint, WeeklyMasterScheduleRow } from './types/gdtc';
import {
  getSavedLayoutBlueprints,
  getActiveLayoutBlueprintId,
  saveLayoutBlueprints,
  setActiveLayoutBlueprintId,
  hydrateLayoutBlueprintsFromDB
} from './utils/customLayoutBlueprint';
import {
  getAllImagesDB,
  saveImageDB,
  saveImagesDB,
  deleteImageDB,
  getAllScenariosDB,
  saveScenariosDB,
  getAppStateDB,
  setAppStateDB,
  clearImagesDB,
  safeLocalStorageSet
} from './utils/db';
import { CheckCircle2, Loader2, Lock, UserPlus, LogIn, Clock, Coffee, Sparkles, Download, X, GraduationCap, Award, BookOpen, Share2, Megaphone, ShieldCheck, ArrowLeft, Headphones, Music2, Image as ImageIcon } from 'lucide-react';
import { ADMIN_OWNER_EMAIL, EXPIRY_WARNING_DAYS, formatVnDate } from './utils/subscriptionPlans';
import {
  PlanVersionStore,
  LessonPlanVersion,
  getPlanVersionKey,
  getPreferredVersionForPlan,
  loadPlanVersionStoreDB,
  savePlanVersionStoreDB,
  upsertDraftVersion,
  commitOfficialVersion,
  activateVersionInStore,
  toggleBestVersionInStore,
  deleteVersionFromStore,
  pruneVersionsKeepLatest,
  formatBytesApproxVi
} from './utils/planVersionHistory';
import { getGradePpctInfo } from './utils/academicCalendar';
import { getPpctPeriodItem } from './data/defaultPpctData';
import {
  loadSavedBatchGrades,
  normalizeBatchGrades,
  resolvePpctPeriodForWeek,
  resolveWeekForPpctPeriod,
  saveBatchGrades
} from './utils/batchGradeUtils';
import { cleanLessonTitleForHeader } from './utils/curriculumAuditSync';
import { createBalancedGranularLessonRows, stripFabricatedGameRows } from './utils/planAutoMatcher';
import type { User as FirebaseGoogleUser } from 'firebase/auth';
import {
  getSgkTreeOverrides,
  saveSgkTreeLessonOverride,
  SGK_TREE_OVERRIDES_EVENT
} from './data/sgkCurriculumTree';
import {
  CloudSyncStatusInfo,
  LocalSyncSnapshot,
  performTwoWayCloudSync,
  checkCloudHasNewerUpdate,
  getCloudAutoSyncPref,
  setCloudAutoSyncPref
} from './services/cloudAutoSyncService';
import { useSeoMeta } from './hooks/useSeoMeta';
import type { SemesterExportScope } from './components/SemesterBundleExportModal';
import {
  getSavedLessonPlanColWidths,
  getSavedWeeklyScheduleColWidths
} from './utils/tableColumnWidths';
import {
  resolveWeekSlotPlan as resolveWeekSlotPlanShared,
  resolveWeekPlansForGrade as resolveWeekPlansForGradeShared,
  resolveFullWeekPlans as resolveFullWeekPlansShared,
  ResolvedWeekBundle
} from './utils/weekPlanResolver';
import {
  WeeklyLibraryMetaMap,
  WeekLibraryActionKind,
  loadWeeklyLibraryMetaDB,
  saveWeeklyLibraryMetaDB,
  markWeekInLibraryMeta,
  togglePinWeekInLibraryMeta,
  renameWeekNoteInLibraryMeta,
  deleteSavedWeekFromStores,
  buildWeeklyLibraryCatalog
} from './utils/weeklyLibraryManager';
import { consumeNewVisitFlag, pingUsageSession } from './services/usageStatsService';
import { useAppConfig } from './contexts/AppConfigContext';
import { onAuthStateChanged } from 'firebase/auth';
import {
  auth as firebaseAuth,
  testFirestoreConnection,
  isFirebaseAdminUser,
  signInFirebaseAdminPopup,
  ADMIN_CLOUD_EMAIL
} from './firebase';
import {
  fetchCloudSharedLibrary,
  fetchPublishedSharedLibrary,
  mergePublishedLibraryWithLocal,
  publishImagesToCloudFirestore,
  computeLibraryFingerprint,
  computeRemovedDefaultIds,
  RepoSyncState
} from './services/sharedLibrarySyncService';
import {
  getCachedUserFeatureGrant,
  subscribeUserFeatureGrant
} from './services/appConfigService';
import {
  AppFeatureKey,
  canUseAppFeature,
  getAppFeatureDefinition
} from './utils/featureAccess';
import { FeatureLockedNoticeModal } from './components/FeatureLockedNoticeModal';
import { FreeQuotaReopenedModal } from './components/FreeQuotaReopenedModal';
import { ContentProtectionGuard } from './components/ContentProtectionGuard';
import { useLanguage } from './contexts/LanguageContext';

export default function App() {
  const { isEn, bi } = useLanguage();
  const {
    user: authUser,
    token: authToken,
    isLoading: authLoading,
    pullWorkspace,
    pushWorkspace,
    passwordlessSignIn,
    redeemLicenseKey,
    refreshUser,
    recordCreatedWeek,
    adminGetPaymentRequests
  } = useAuth();
  const { appConfig } = useAppConfig();
  const isAdminOwner = Boolean(
    !authLoading &&
      authUser &&
      authUser.planTier === 'admin_lifetime' &&
      String(authUser.email || '').trim().toLowerCase() === ADMIN_OWNER_EMAIL.toLowerCase()
  );
  const [userGrantedFeatures, setUserGrantedFeatures] = useState<AppFeatureKey[]>([]);
  const [lockedFeatureModalKey, setLockedFeatureModalKey] = useState<AppFeatureKey | null>(null);
  const [reopenNoticeModalOpen, setReopenNoticeModalOpen] = useState(false);
  const [activeReopenNoticeMs, setActiveReopenNoticeMs] = useState<number>(0);

  useEffect(() => {
    const email = authUser?.email;
    if (!email) {
      setUserGrantedFeatures([]);
      setReopenNoticeModalOpen(false);
      return;
    }
    setUserGrantedFeatures(getCachedUserFeatureGrant(email));
    return subscribeUserFeatureGrant(email, (features) => {
      setUserGrantedFeatures(features);
    });
  }, [authUser?.email]);

  useEffect(() => {
    if (
      !authUser ||
      authUser.planTier === 'admin_lifetime' ||
      !authUser.reopenNoticeAtMs ||
      authUser.reopenNoticeAtMs <= 0 ||
      !(authUser.extraFreeWeeks && authUser.extraFreeWeeks > 0)
    ) {
      return;
    }
    const emailKey = authUser.email.trim().toLowerCase();
    const seenKey = `gdtc_seen_reopen_notice_${emailKey}`;
    let lastSeenMs = 0;
    try {
      lastSeenMs = Number(localStorage.getItem(seenKey) || '0') || 0;
    } catch {
      lastSeenMs = 0;
    }
    if (authUser.reopenNoticeAtMs > lastSeenMs) {
      setActiveReopenNoticeMs(authUser.reopenNoticeAtMs);
      setReopenNoticeModalOpen(true);
    }
  }, [authUser?.email, authUser?.planTier, authUser?.reopenNoticeAtMs, authUser?.extraFreeWeeks]);

  const handleCloseReopenNoticeModal = () => {
    setReopenNoticeModalOpen(false);
    if (authUser?.email) {
      const seenKey = `gdtc_seen_reopen_notice_${authUser.email.trim().toLowerCase()}`;
      const stamp = Math.max(activeReopenNoticeMs || 0, authUser.reopenNoticeAtMs || 0, Date.now());
      try {
        localStorage.setItem(seenKey, String(stamp));
      } catch {
        // ignore storage quota errors
      }
    }
  };

  const canUseImageScan = canUseAppFeature('image_scan', authUser, appConfig, userGrantedFeatures);
  const canCreateAiHdHocLieu = canUseAppFeature('ai_hd_create', authUser, appConfig, userGrantedFeatures);
  const canDownloadHdHocLieu = canUseAppFeature('hd_image_download', authUser, appConfig, userGrantedFeatures);
  const canOpenHocLieuGdtc = canUseAppFeature('hoc_lieu_gdtc', authUser, appConfig, userGrantedFeatures);
  const canOpenVirtualTeacher = canUseAppFeature('virtual_teacher', authUser, appConfig, userGrantedFeatures);
  const canUseTemplateLab = canUseAppFeature('template_lab', authUser, appConfig, userGrantedFeatures);
  const isGuest = !authLoading && !authUser;
  const isSubscriptionExpired = Boolean(!authLoading && authUser && authUser.hasFullAccess === false);
  const isAccessLocked = isGuest || isSubscriptionExpired;
  const isTrialExpiringSoon = Boolean(
    !authLoading &&
      authUser &&
      authUser.planTier === 'trial' &&
      typeof authUser.daysRemaining === 'number' &&
      authUser.daysRemaining > 0 &&
      authUser.daysRemaining <= EXPIRY_WARNING_DAYS
  );
  const [activeTab, setActiveTab] = useState<string>('tab-generator');
  const [visualTab, setVisualTab] = useState<string>('tab-generator');
  const [isTabPending, startTabTransition] = useTransition();
  const lastWorkspaceTabRef = useRef<string>('tab-generator');
  const lastWorkspaceLevelRef = useRef<'primary' | 'thcs' | 'thpt'>('primary');
  const [activeUtilityDrawer, setActiveUtilityDrawer] = useState<'guide' | 'music' | 'banner' | null>(null);
  const [dismissedGuestPromo, setDismissedGuestPromo] = useState<boolean>(false);
  const { activeSoundTrack, bannerCollapsed, setBannerCollapsed } = useSeasonTheme();
  const googleAuthModRef = useRef<typeof import('./services/googleAuth') | null>(null);
  const [isLeftSidebarOpen, setIsLeftSidebarOpen] = useState<boolean>(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState<boolean>(false);
  const [isRainyTeacherDemoOpen, setIsRainyTeacherDemoOpen] = useState<boolean>(false);
  const [isPerformanceBoosterOpen, setIsPerformanceBoosterOpen] = useState<boolean>(false);
  const initialStandaloneMarketing = useMemo(() => detectStandaloneMarketingRoute(), []);
  const [isStandaloneMarketingRoute, setIsStandaloneMarketingRoute] = useState<boolean>(
    initialStandaloneMarketing.active
  );
  const [isAdminMarketingOpen, setIsAdminMarketingOpen] = useState<boolean>(false);
  const [adminMarketingInitialTab, setAdminMarketingInitialTab] = useState<MarketingTabId>(
    initialStandaloneMarketing.active ? initialStandaloneMarketing.tab : 'composer'
  );
  const [pendingMarketingApprovalCount, setPendingMarketingApprovalCount] = useState<number>(0);
  const [due30DayReviewSlots, setDue30DayReviewSlots] = useState<Marketing30DaySlot[]>([]);
  const [dismissedMarketingApprovalBar, setDismissedMarketingApprovalBar] =
    useState<boolean>(false);
  const [duePartnerOutreachList, setDuePartnerOutreachList] = useState<PartnerTargetItem[]>([]);
  const [dismissedPartnerReminderBar, setDismissedPartnerReminderBar] = useState<boolean>(() => {
    try {
      const todayKey = new Date().toISOString().slice(0, 10);
      return localStorage.getItem('pe_partner_reminder_dismissed_day') === todayKey;
    } catch {
      return false;
    }
  });
  const [isTurboMode, setIsTurboMode] = useState<boolean>(() => getPerformanceMode() === 'turbo');

  useEffect(() => {
    if (!isAdminOwner) {
      setPendingMarketingApprovalCount(0);
      setDue30DayReviewSlots([]);
      setDuePartnerOutreachList([]);
      return;
    }
    setPendingMarketingApprovalCount(getCachedPendingMarketingApprovalCount());
    let cancelled = false;
    loadAdminMarketingPosts()
      .then((res) => {
        if (cancelled) return;
        const count = res.posts.filter((p) => p.status === 'pending_approval').length;
        setPendingMarketingApprovalCount(count);
      })
      .catch(() => {
        // Ignore background refresh errors
      });

    // Background 30-day marketing review notification watcher (dynamically loaded only for Admin)
    const check30DayDueReviews = () => {
      import('./utils/marketing30DayPlan')
        .then((mod) => {
          if (cancelled) return;
          try {
            const plan = mod.load30DayMarketingPlan();
            if (!plan || !plan.notificationsEnabled) {
              setDue30DayReviewSlots([]);
              return;
            }
            const due = mod.getDueReviewSlots(plan, Date.now());
            setDue30DayReviewSlots(due);

            const unnotified = due.filter((s) => !s.notifiedAtMs);
            if (unnotified.length > 0) {
              setDismissedMarketingApprovalBar(false);
              if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
                const first = unnotified[0];
                const post = mod.getLibraryPostById(first.postId);
                const cat = mod.getCategoryMetaById(first.category);
                try {
                  new Notification(
                    `PE SmartPlan · Đến giờ kiểm duyệt ${first.shiftLabel} (${mod.formatVnTimeHHmm(first.scheduledAtMs)})`,
                    {
                      body:
                        unnotified.length === 1 && post
                          ? `Ngày ${first.dayIndex}/30 · [${cat.shortLabel}] ${post.title}`
                          : `Có ${unnotified.length} bài trong Kế hoạch 30 Ngày đến khung giờ kiểm duyệt!`,
                    }
                  );
                } catch {}
              }
              mod.mark30DaySlotsNotified(unnotified.map((s) => s.slotId));
            }
          } catch {}
        })
        .catch(() => {});
    };

    // Background daily Partner Outreach reminder watcher (dynamically loaded only for Admin, 0đ localStorage)
    const checkDuePartnerOutreach = () => {
      import('./utils/partnerOutreachPlan')
        .then((mod) => {
          if (cancelled) return;
          try {
            const st = mod.loadPartnerOutreachState();
            if (!st.profile.remindersEnabled) {
              setDuePartnerOutreachList([]);
              return;
            }
            const summary = mod.getDuePartnerReminders(st);
            setDuePartnerOutreachList(summary.dueTodayOrOverdue);

            if (
              summary.dueTodayOrOverdue.length > 0 &&
              st.lastDailyNotifiedDate !== summary.todayKey
            ) {
              setDismissedPartnerReminderBar(false);
              if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
                const first = summary.dueTodayOrOverdue[0];
                try {
                  new Notification(
                    `PE SmartPlan · Nhắc lịch gửi đối tác hôm nay (${summary.dueTodayOrOverdue.length} đối tác)`,
                    {
                      body:
                        summary.dueTodayOrOverdue.length === 1
                          ? `Gửi cho ${first.name} (${first.scheduledTime || '20:00'})`
                          : `${first.name} và ${summary.dueTodayOrOverdue.length - 1} đối tác khác đến lịch gửi hôm nay.`,
                    }
                  );
                } catch {}
              }
              mod.markPartnerRemindersNotifiedToday();
            }
          } catch {}
        })
        .catch(() => {});
    };

    const runChecks = () => {
      check30DayDueReviews();
      checkDuePartnerOutreach();
    };

    const initialCheckTimer = window.setTimeout(runChecks, 1200);
    window.addEventListener(MARKETING_30DAY_UPDATED_EVENT_NAME, check30DayDueReviews);
    window.addEventListener(PARTNER_OUTREACH_UPDATED_EVENT_NAME, checkDuePartnerOutreach);
    const intervalId = window.setInterval(runChecks, 60000);

    return () => {
      cancelled = true;
      window.clearTimeout(initialCheckTimer);
      window.removeEventListener(MARKETING_30DAY_UPDATED_EVENT_NAME, check30DayDueReviews);
      window.removeEventListener(PARTNER_OUTREACH_UPDATED_EVENT_NAME, checkDuePartnerOutreach);
      window.clearInterval(intervalId);
    };
  }, [isAdminOwner, authUser]);

  useEffect(() => {
    const onPerfChanged = () => setIsTurboMode(getPerformanceMode() === 'turbo');
    window.addEventListener(PERFORMANCE_MODE_CHANGED_EVENT, onPerfChanged);
    return () => window.removeEventListener(PERFORMANCE_MODE_CHANGED_EVENT, onPerfChanged);
  }, []);

  const handleOpenPerformanceBooster = useCallback(() => {
    setIsPerformanceBoosterOpen(true);
  }, []);
  const handleOpenAdminMarketing = useCallback(
    (tab?: MarketingTabId) => {
      setAdminMarketingInitialTab(
        tab || (pendingMarketingApprovalCount > 0 ? 'calendar' : 'composer')
      );
      setIsAdminMarketingOpen(true);
    },
    [pendingMarketingApprovalCount]
  );

  const handleExitStandaloneMarketing = useCallback(() => {
    setIsStandaloneMarketingRoute(false);
    setIsAdminMarketingOpen(false);
    try {
      const nextUrl = new URL(window.location.href);
      if (
        nextUrl.pathname.toLowerCase().startsWith('/truyen-thong') ||
        nextUrl.pathname.toLowerCase().startsWith('/marketing-hub')
      ) {
        nextUrl.pathname = '/';
      }
      nextUrl.searchParams.delete('mode');
      nextUrl.searchParams.delete('hub');
      nextUrl.searchParams.delete('tab');
      window.history.replaceState({}, '', nextUrl.pathname + nextUrl.search);
    } catch {}
  }, []);
  const [educationLevel, setEducationLevel] = useState<'primary' | 'thcs' | 'thpt'>(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const capParam = (params.get('cap') || window.location.hash.replace(/^#/, '') || '').toLowerCase();
      if (capParam === 'thcs') return 'thcs';
      if (capParam === 'thpt') return 'thpt';
      if (capParam === 'primary' || capParam === 'tieuhoc' || capParam === 'th') return 'primary';
      const saved = window.localStorage.getItem('gdtc_education_level');
      if (saved === 'thcs' || saved === 'thpt') return saved;
      return 'primary';
    } catch {
      return 'primary';
    }
  });

  const handleChangeEducationLevel = useCallback((nextLevel: 'primary' | 'thcs' | 'thpt') => {
    setEducationLevel(nextLevel);
    try {
      window.localStorage.setItem('gdtc_education_level', nextLevel);
      const url = new URL(window.location.href);
      if (nextLevel === 'primary') {
        url.searchParams.delete('cap');
      } else {
        url.searchParams.set('cap', nextLevel);
      }
      window.history.replaceState({}, '', url.toString());
    } catch {
      // ignore
    }
  }, []);

  // Keep instant highlight tab synced whenever activeTab changes programmatically
  useEffect(() => {
    setVisualTab(activeTab);
  }, [activeTab]);

  // Idle-prefetch the 2 most-used tabs after first paint so switching feels 0ms instant
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const prefetch = () => {
      loadTabExportPrint().catch(() => {});
      loadTabImageLibrary().catch(() => {});
    };
    const w = window as any;
    if (typeof w.requestIdleCallback === 'function') {
      const id = w.requestIdleCallback(prefetch, { timeout: 2500 });
      return () => w.cancelIdleCallback?.(id);
    }
    const timer = window.setTimeout(prefetch, 1600);
    return () => window.clearTimeout(timer);
  }, []);
  const initialVisitSentRef = useRef<boolean>(false);
  const pendingServerVisitRef = useRef<boolean>(false);

  // Offline-safe lightweight visit & active-presence heartbeat (never blocks UI or offline mode)
  useEffect(() => {
    if (authLoading) return;
    if (!initialVisitSentRef.current) {
      initialVisitSentRef.current = true;
      if (consumeNewVisitFlag()) {
        pendingServerVisitRef.current = true;
      }
    }

    const sendPing = () => {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
      const shouldCountVisit = pendingServerVisitRef.current;
      pingUsageSession({
        token: authToken,
        activeTab,
        isNewVisit: shouldCountVisit
      })
        .then((ok) => {
          if (ok && shouldCountVisit) {
            pendingServerVisitRef.current = false;
          }
        })
        .catch(() => {});
    };

    const initTimer = window.setTimeout(sendPing, 400);
    const heartbeatId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        sendPing();
      }
    }, 60_000);

    const handleOnline = () => sendPing();
    window.addEventListener('online', handleOnline);

    return () => {
      window.clearTimeout(initTimer);
      window.clearInterval(heartbeatId);
      window.removeEventListener('online', handleOnline);
    };
  }, [authLoading, authUser?.id, authToken, activeTab]);

  const toggleLeftSidebar = useCallback(() => {
    setIsLeftSidebarOpen((prev) => !prev);
  }, []);

  const handleCloseMobileSidebar = useCallback(() => {
    setIsMobileSidebarOpen(false);
  }, []);

  const handleOpenMobileSidebar = useCallback(() => {
    setIsMobileSidebarOpen(true);
  }, []);

  const handleOpenRelaxLounge = useCallback((tab?: 'audio' | 'video' | 'break') => {
    setRelaxLoungeState({ isOpen: true, tab: tab || 'audio' });
  }, []);

  const handleOpenSettingsCallback = useCallback(() => {
    setIsSettingsOpen(true);
  }, []);

  const handleOpenWeeklyLibraryCallback = useCallback(() => {
    setIsWeeklyLibraryOpen(true);
  }, []);

  const handleOpenOerSearchCallback = useCallback(() => {
    setIsOerSearchOpen(true);
  }, []);

  const [semesterBundleTrigger, setSemesterBundleTrigger] = useState<{
    grade: GradeLevel;
    scope: SemesterExportScope;
    nonce: number;
  } | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);
  const [isAuthorWelcomeOpen, setIsAuthorWelcomeOpen] = useState<boolean>(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register' | 'billing' | 'admin'>('register');
  const [forceFullAuthModalInEn, setForceFullAuthModalInEn] = useState<boolean>(false);
  const [authGateReason, setAuthGateReason] = useState<string | null>(null);
  const [activationSuccessBanner, setActivationSuccessBanner] = useState<{
    email?: string;
    planLabel?: string;
    code?: string;
  } | null>(null);
  const [pendingAdminPayments, setPendingAdminPayments] = useState<PaymentProofRequest[]>([]);
  const handledUrlActivationRef = useRef<boolean>(false);
  const [userCustomTemplates, setUserCustomTemplates] = useState<UserCustomTemplate[]>([]);
  const [activeCustomTemplateId, setActiveCustomTemplateId] = useState<string | null>(null);
  const userCustomTemplatesRef = useRef<UserCustomTemplate[]>([]);
  useEffect(() => {
    userCustomTemplatesRef.current = userCustomTemplates;
  }, [userCustomTemplates]);

  // Custom Layout Blueprints (Tab 7: Thử nghiệm mẫu giáo án riêng)
  const [layoutBlueprints, setLayoutBlueprints] = useState<CustomLayoutBlueprint[]>(() =>
    getSavedLayoutBlueprints()
  );
  const [activeLayoutBlueprintId, setActiveLayoutBlueprintIdState] = useState<string | null>(() =>
    getActiveLayoutBlueprintId()
  );

  useEffect(() => {
    hydrateLayoutBlueprintsFromDB().then(({ blueprints, activeId }) => {
      if (blueprints.length > 0) {
        setLayoutBlueprints(blueprints);
      }
      if (activeId !== undefined) {
        setActiveLayoutBlueprintIdState(activeId);
      }
    });
    const onBlueprintChanged = () => {
      setLayoutBlueprints(getSavedLayoutBlueprints());
      setActiveLayoutBlueprintIdState(getActiveLayoutBlueprintId());
    };
    window.addEventListener('gdtc:custom-layout-blueprint-changed', onBlueprintChanged);
    return () => window.removeEventListener('gdtc:custom-layout-blueprint-changed', onBlueprintChanged);
  }, []);

  const activeLayoutBlueprint: CustomLayoutBlueprint | null =
    activeLayoutBlueprintId
      ? layoutBlueprints.find((b) => b.id === activeLayoutBlueprintId) || null
      : null;

  const handleSaveLayoutBlueprint = (bp: CustomLayoutBlueprint, activate = false) => {
    setLayoutBlueprints((prev) => {
      const next = [bp, ...prev.filter((item) => item.id !== bp.id)];
      saveLayoutBlueprints(next);
      return next;
    });
    if (activate) {
      setActiveLayoutBlueprintIdState(bp.id);
      setActiveLayoutBlueprintId(bp.id);
    }
  };

  const handleUpdateLayoutBlueprint = (updatedBp: CustomLayoutBlueprint) => {
    setLayoutBlueprints((prev) => {
      const next = prev.map((item) => (item.id === updatedBp.id ? updatedBp : item));
      saveLayoutBlueprints(next);
      return next;
    });
  };

  const handleDeleteLayoutBlueprint = (id: string) => {
    setLayoutBlueprints((prev) => {
      const next = prev.filter((item) => item.id !== id);
      saveLayoutBlueprints(next);
      return next;
    });
    if (activeLayoutBlueprintId === id) {
      setActiveLayoutBlueprintIdState(null);
      setActiveLayoutBlueprintId(null);
      showToast('Đã xóa mẫu và quay về mẫu chuẩn 4 cột GDPT 2018.');
    } else {
      showToast('Đã xóa mẫu khỏi kho mẫu thử nghiệm.');
    }
  };

  const handleActivateLayoutBlueprint = (id: string | null, applyDetectedSchoolMeta = true) => {
    setActiveLayoutBlueprintIdState(id);
    setActiveLayoutBlueprintId(id);
    if (!id) {
      showToast('🔄 Đã quay về mẫu chuẩn 4 cột GDPT 2018 mặc định!');
      return;
    }
    const target = layoutBlueprints.find((b) => b.id === id);
    if (target) {
      if (
        applyDetectedSchoolMeta &&
        (target.detectedSchoolName ||
          target.detectedDepartmentName ||
          target.detectedTeacherName ||
          target.detectedApproverPrincipal ||
          target.detectedApproverHead)
      ) {
        setSchoolSettings((prev) => ({
          ...prev,
          schoolName: target.detectedSchoolName || prev.schoolName,
          departmentName: target.detectedDepartmentName || prev.departmentName,
          teacherName: target.detectedTeacherName || prev.teacherName,
          approverPrincipal: target.detectedApproverPrincipal || prev.approverPrincipal,
          approverHead: target.detectedApproverHead || prev.approverHead
        }));
      }
      showToast(`✨ Đã áp dụng trực tiếp mẫu "${target.name}" cho toàn bộ giáo án (Tab 6 & xuất Word)!`);
    }
  };

  // IndexedDB-backed State
  const [images, setImages] = useState<SgkImageItem[]>(defaultSgkImages);
  const [scenarios, setScenarios] = useState<ScenarioItem[]>(defaultScenarios);
  const [schoolSettings, setSchoolSettings] = useState<SchoolSettings>(defaultSchoolSettings);
  const [englishSchoolSettings, setEnglishSchoolSettings] = useState<SchoolSettings>(() => {
    const fallback: SchoolSettings = {
      schoolName: 'International Elementary & Secondary School',
      departmentName: 'Physical Education Department',
      schoolYear: '2026 - 2027',
      teacherName: 'PE Educator',
      approverPrincipal: '',
      approverHead: ''
    };
    try {
      const raw = window.localStorage.getItem('pe_smartplan_en_school_settings_v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          return {
            schoolName: typeof parsed.schoolName === 'string' ? parsed.schoolName : fallback.schoolName,
            departmentName: typeof parsed.departmentName === 'string' ? parsed.departmentName : fallback.departmentName,
            schoolYear: typeof parsed.schoolYear === 'string' ? parsed.schoolYear : fallback.schoolYear,
            teacherName: typeof parsed.teacherName === 'string' ? parsed.teacherName : fallback.teacherName,
            approverPrincipal: typeof parsed.approverPrincipal === 'string' ? parsed.approverPrincipal : '',
            approverHead: typeof parsed.approverHead === 'string' ? parsed.approverHead : ''
          };
        }
      }
    } catch {
      // ignore storage errors
    }
    return fallback;
  });
  const handleSaveEnglishSchoolSettings = useCallback((next: SchoolSettings) => {
    setEnglishSchoolSettings(next);
    try {
      window.localStorage.setItem('pe_smartplan_en_school_settings_v1', JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  }, []);

  // Southeast Asia & Global Country Curriculum Selection (English mode)
  const [selectedSeaCountryCode, setSelectedSeaCountryCode] = useState<SeaCountryCode | null>(() => {
    try {
      const saved = window.localStorage.getItem(SEA_COUNTRY_STORAGE_KEY) as SeaCountryCode | null;
      if (saved && SEA_PE_CURRICULA.some((c) => c.code === saved)) return saved;
    } catch {
      // ignore storage errors
    }
    return null;
  });
  const [isCountryOnboardingOpen, setIsCountryOnboardingOpen] = useState<boolean>(false);
  const activeSeaCountry = useMemo(
    () => getSeaCountryCurriculum(selectedSeaCountryCode || 'sg'),
    [selectedSeaCountryCode]
  );

  // Auto-prompt foreign educators to choose their country when first entering English mode
  useEffect(() => {
    if (isEn && !selectedSeaCountryCode) {
      setIsCountryOnboardingOpen(true);
    }
  }, [isEn, selectedSeaCountryCode]);
  const [currentMasterPlan, setCurrentMasterPlan] = useState<MasterPlanItem>(masterPlansTuan8.k1_t15);
  // Synchronized All-Grades Master Plans Dictionary (K1-K5 across weeks)
  const [allMasterPlans, setAllMasterPlans] = useState<Record<string, MasterPlanItem>>(() => {
    return {
      ...JSON.parse(JSON.stringify(masterPlansTuan8)),
      ...JSON.parse(JSON.stringify(masterPlansTuan9))
    };
  });

  // Generator Plan State
  const [week, setWeek] = useState<number>(9);
  const [grade, setGrade] = useState<number>(1);
  const [lessonNum, setLessonNum] = useState<number>(17);
  const [topic, setTopic] = useState<string>('CHỦ ĐỀ 2: BÀI THỂ DỤC');
  const [title, setTitle] = useState<string>(
    'Bài 2: ĐỘNG TÁC CHÂN, ĐỘNG TÁC BỤNG (Tiết 1)'
  );
  const [lessonRows, setLessonRows] = useState<LessonRow[]>(() =>
    applyOfficialIntegrationsToLessonRows(
      initialLessonsData.k1_t15.rows,
      1,
      9,
      17,
      'Bài 2: ĐỘNG TÁC CHÂN, ĐỘNG TÁC BỤNG (Tiết 1)'
    )
  );

  // Modals
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [isScenarioModalOpen, setIsScenarioModalOpen] = useState<boolean>(false);
  const [scenarioToEdit, setScenarioToEdit] = useState<ScenarioItem | null>(null);
  const [isSelectCellModalOpen, setIsSelectCellModalOpen] = useState<boolean>(false);
  const [imageToAttach, setImageToAttach] = useState<SgkImageItem | null>(null);

  // Gemini Vision State
  const [isVisionModalOpen, setIsVisionModalOpen] = useState<boolean>(false);
  const [visionImage, setVisionImage] = useState<SgkImageItem | null>(null);
  const [visionResult, setVisionResult] = useState<VisionAnalysisResult | null>(null);
  const [isAnalyzingVision, setIsAnalyzingVision] = useState<boolean>(false);

  // Import Lesson Plan State
  const [isImportModalOpen, setIsImportModalOpen] = useState<boolean>(false);

  // Smart Clean / Tẩy rác State
  const [isSmartCleanOpen, setIsSmartCleanOpen] = useState<boolean>(false);
  const [cleanImageTarget, setCleanImageTarget] = useState<SgkImageItem | null>(null);

  // Formation Studio & Library Global States
  const [isGlobalStudioOpen, setIsGlobalStudioOpen] = useState<boolean>(false);
  const [isHocLieuGdtcOpen, setIsHocLieuGdtcOpen] = useState<boolean>(false);
  const [hocLieuRefImage, setHocLieuRefImage] = useState<SgkImageItem | null>(null);
  const [isGlobalFormationLibraryOpen, setIsGlobalFormationLibraryOpen] = useState<boolean>(false);

  // Google Drive Modal State
  const [isGoogleDriveOpen, setIsGoogleDriveOpen] = useState<boolean>(false);
  const [googleDriveBundle, setGoogleDriveBundle] = useState<{
    week: number;
    title: string;
    plans: MasterPlanItem[];
    scheduleRows?: any[];
    includeSchedule: boolean;
    settings: SchoolSettings;
    approvalDate?: string;
    dateRange?: string;
  } | null>(null);

  // Backup & Restore Modal State
  const [isBackupRestoreOpen, setIsBackupRestoreOpen] = useState<boolean>(false);

  // Weekly Lesson Plan Library & Standalone Download Modal State
  const [weeklyLibraryMeta, setWeeklyLibraryMeta] = useState<WeeklyLibraryMetaMap>({});
  const weeklyLibraryMetaRef = useRef<WeeklyLibraryMetaMap>({});
  const [isWeeklyLibraryOpen, setIsWeeklyLibraryOpen] = useState<boolean>(false);
  const [isOerSearchOpen, setIsOerSearchOpen] = useState<boolean>(false);
  const [appBundleModalState, setAppBundleModalState] = useState<{
    isOpen: boolean;
    grade: GradeLevel;
    scope: SemesterExportScope;
    week: number;
  }>({ isOpen: false, grade: 1, scope: 'week_1', week: 9 });
  const recordedAccountWeeksRef = useRef<Set<string>>(new Set());

  // Teacher Relaxation & Audio/Video Lounge State
  const [relaxLoungeState, setRelaxLoungeState] = useState<{
    isOpen: boolean;
    tab: 'audio' | 'video' | 'break';
  }>({ isOpen: false, tab: 'audio' });

  // SGK Page Jump State
  const [scanInitialGrade, setScanInitialGrade] = useState<GradeLevel | undefined>(undefined);
  const [scanInitialPage, setScanInitialPage] = useState<number | undefined>(undefined);

  const handleNavigateToScanFromLesson = (targetGrade: GradeLevel, targetPage?: number) => {
    if (isAccessLocked) {
      requireAuth('Quét & bóc tách ảnh trực tiếp từ SGK (Tab 1)');
      return;
    }
    setScanInitialGrade(targetGrade);
    setScanInitialPage(targetPage);
    setActiveTab('tab-scan');
    showToast(`📖 Đang mở SGK Lớp ${targetGrade}${targetPage ? ` (Trang ${targetPage})` : ''} để bóc tách...`);
  };

  // Shared Batch Grade Selection (3 khối / 5 khối) synced seamlessly between Tab 5 & Tab 6
  const [selectedBatchGrades, setSelectedBatchGrades] = useState<GradeLevel[]>(() =>
    loadSavedBatchGrades()
  );
  // Single-Grade Focus Mode (Default TRUE: selecting Khối X hides other grades across all tabs to reduce CTA clutter)
  const [isMultiGradeMode, setIsMultiGradeMode] = useState<boolean>(false);

  const handleChangeBatchGrades = useCallback((nextGrades: GradeLevel[]) => {
    const normalized = normalizeBatchGrades(nextGrades);
    setSelectedBatchGrades(normalized);
    saveBatchGrades(normalized);
    if (normalized.length > 1) {
      setIsMultiGradeMode(true);
    }
  }, []);

  // Toast
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const isDbLoadedRef = useRef<boolean>(false);
  const [dbReadyNonce, setDbReadyNonce] = useState<number>(0);

  // Automatic Cloud Firestore Shared Library Sync State (live sync between AI Studio & giaoan2018.vercel.app)
  const [firebaseAdminReady, setFirebaseAdminReady] = useState<boolean>(() =>
    isFirebaseAdminUser(firebaseAuth.currentUser)
  );
  const [repoSyncState, setRepoSyncState] = useState<RepoSyncState>({
    phase: 'idle',
    publishedCount: 0,
    totalCount: 0,
    uploadedCount: 0,
    progressCurrent: 0,
    progressTotal: 0,
    lastPublishedAt: 0
  });
  const repoSyncInFlightRef = useRef<boolean>(false);
  const lastPublishedFpRef = useRef<string>('');
  const publishedCatalogCountRef = useRef<number>(0);
  const lastCloudPullCheckRef = useRef<number>(0);

  useEffect(() => {
    const connTimer = window.setTimeout(() => {
      testFirestoreConnection();
    }, 900);
    const unsub = onAuthStateChanged(firebaseAuth, (fbUser) => {
      setFirebaseAdminReady(isFirebaseAdminUser(fbUser));
    });
    return () => {
      window.clearTimeout(connTimer);
      unsub();
    };
  }, []);

  // Dynamic SEO metadata (title, description, canonical, OpenGraph, live JSON-LD with Fanpage/Community links)
  const safeGradeLevel: GradeLevel = (grade >= 1 && grade <= 5 ? grade : 1) as GradeLevel;
  useSeoMeta({
    activeTab,
    grade: safeGradeLevel,
    week,
    title,
    lang: isEn ? 'en' : 'vi',
    fanpageUrl: appConfig.fanpageUrl,
    facebookGroupUrl: appConfig.facebookGroupUrl,
    supportEmail: appConfig.supportEmail,
    supportPhone: appConfig.supportPhone,
  });

  // Parse SEO & shared deep-link query params (?tab=, ?khoi=, ?tuan=, ?hocky=) once on mount
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const tabParam = (params.get('tab') || '').toLowerCase();
      const khoiParam = parseInt(params.get('khoi') || '', 10);
      const tuanParam = parseInt(params.get('tuan') || '', 10);
      const hockyParam = (params.get('hocky') || '').toLowerCase();

      const tabMap: Record<string, string> = {
        scan: 'tab-scan',
        extract: 'tab-img-library',
        library: 'tab-library',
        template: 'tab-template',
        generator: 'tab-generator',
        export: 'tab-export',
        intro: 'tab-intro',
        feedback: 'tab-feedback',
      };

      const validGrade: GradeLevel | null =
        khoiParam >= 1 && khoiParam <= 5 ? (khoiParam as GradeLevel) : null;
      if (validGrade) {
        setGrade(validGrade);
        setScanInitialGrade(validGrade);
      }
      if (tuanParam >= 1 && tuanParam <= 35) {
        const gForUrl = validGrade || 1;
        setWeek(tuanParam);
        setLessonNum(resolvePpctPeriodForWeek(gForUrl, tuanParam));
      }
      if (tabParam && tabMap[tabParam]) {
        setActiveTab(tabMap[tabParam]);
      } else if (hockyParam === '1' || hockyParam === '2' || hockyParam === 'all') {
        setActiveTab('tab-export');
      }

      if (hockyParam === '1' || hockyParam === '2' || hockyParam === 'all') {
        const mappedScope: SemesterExportScope =
          hockyParam === '1' ? 'hk1' : hockyParam === '2' ? 'hk2' : 'full_year';
        setSemesterBundleTrigger({
          grade: validGrade || 1,
          scope: mappedScope,
          nonce: Date.now(),
        });
      }
    } catch {
      // Ignore malformed query strings
    }
  }, []);

  const openAuthModal = (mode: 'login' | 'register' | 'billing' | 'admin' = 'login', reason: string | null = null) => {
    setAuthGateReason(reason);
    setAuthModalMode(mode);
    setIsAuthModalOpen(true);
  };

  // Handle 1-click activation links (?activate=CODE&email=EMAIL) & Admin payment review link (?adminTab=payments)
  useEffect(() => {
    if (authLoading || handledUrlActivationRef.current) return;
    try {
      const params = new URLSearchParams(window.location.search);
      const activateCode = (params.get('activate') || '').trim().toUpperCase();
      const activateEmail = (params.get('email') || '').trim().toLowerCase();
      const adminTabParam = (params.get('adminTab') || '').trim().toLowerCase();

      if (!activateCode && !adminTabParam) return;
      handledUrlActivationRef.current = true;

      const cleanUrlParams = () => {
        try {
          const nextUrl = new URL(window.location.href);
          nextUrl.searchParams.delete('activate');
          nextUrl.searchParams.delete('email');
          nextUrl.searchParams.delete('adminTab');
          window.history.replaceState({}, '', nextUrl.pathname + nextUrl.search + nextUrl.hash);
        } catch {
          // ignore
        }
      };

      if (adminTabParam === 'payments') {
        cleanUrlParams();
        openAuthModal('admin', null);
        return;
      }

      if (activateCode) {
        (async () => {
          try {
            let activeEmail = authUser?.email || '';
            if (activateEmail && (!authUser || authUser.email.toLowerCase() !== activateEmail)) {
              const signRes = await passwordlessSignIn({
                email: activateEmail,
                provider: 'email_passwordless',
                rememberMe: true
              });
              if (!signRes.success) {
                showToast(`⚠️ ${signRes.error || 'Vui lòng đăng nhập để hoàn tất kích hoạt.'}`);
                openAuthModal('login', `Kích hoạt mã ${activateCode}`);
                return;
              }
              activeEmail = signRes.user?.email || activateEmail;
            } else if (!authUser) {
              showToast(`🔑 Vui lòng đăng nhập Email để kích hoạt mã ${activateCode}.`);
              openAuthModal('login', `Kích hoạt mã ${activateCode}`);
              return;
            }

            const redeemRes = await redeemLicenseKey(activateCode);
            await refreshUser();
            cleanUrlParams();

            if (redeemRes.success) {
              const isWeekPurchase = redeemRes.planId === 'week_1';
              setActivationSuccessBanner({
                email: redeemRes.user?.email || activeEmail,
                planLabel: isWeekPurchase
                  ? 'Mua lẻ 1 Tuần (20k) · Tải xong khóa ngay, tặng 1 tuần tự tạo 0đ khi đăng nhập lại'
                  : redeemRes.planLabel || 'Bản quyền có phí',
                code: activateCode
              });
              setActiveTab('tab-export');
              showToast(
                isWeekPurchase
                  ? '🎉 Đã nạp +1 lượt tải Giáo án Tuần (20k)! Tải xong hệ thống khóa ngay & tặng 1 tuần tự tạo miễn phí 0 đ khi bạn đăng nhập lại.'
                  : `🎉 Đã kích hoạt thành công ${redeemRes.planLabel || 'gói bản quyền'}! Tính năng tải giáo án theo gói đã được mở khóa.`
              );
            } else {
              showToast(`⚠️ ${redeemRes.error || 'Mã kích hoạt không hợp lệ hoặc đã được dùng cho tài khoản khác.'}`);
              openAuthModal('billing', null);
            }
          } catch {
            showToast('⚠️ Không thể tự động kích hoạt lúc này. Vui lòng nhập mã trực tiếp trong phần Mở khóa.');
          }
        })();
      }
    } catch {
      // Ignore URL parsing errors
    }
  }, [authLoading, authUser, passwordlessSignIn, redeemLicenseKey, refreshUser]);

  // Live notification bar for Admin owner whenever teachers upload bank transfer screenshots
  useEffect(() => {
    if (!authUser || authUser.planTier !== 'admin_lifetime') {
      setPendingAdminPayments([]);
      return;
    }
    let active = true;
    const fetchPending = async () => {
      try {
        const res = await adminGetPaymentRequests();
        if (active && res.success && res.requests) {
          setPendingAdminPayments(res.requests.filter((r) => r.status === 'pending'));
        }
      } catch {
        // ignore transient network issues
      }
    };
    fetchPending();
    const onFocus = () => fetchPending();
    window.addEventListener('focus', onFocus);
    const interval = window.setInterval(fetchPending, 30000);
    return () => {
      active = false;
      window.removeEventListener('focus', onFocus);
      window.clearInterval(interval);
    };
  }, [authUser?.id, authUser?.planTier, isAuthModalOpen, adminGetPaymentRequests]);

  useEffect(() => {
    const onRedirectSuccess = (ev: Event) => {
      const detail = (ev as CustomEvent<{ user?: { fullName?: string; daysRemaining?: number; planTier?: string }; isNewUser?: boolean }>).detail;
      setIsAuthModalOpen(false);
      setAuthGateReason(null);
      if (detail?.user?.planTier === 'admin_lifetime') {
        showToast(`👑 Xin chào Quản trị viên ${detail.user.fullName || ''}! Toàn quyền vĩnh viễn đã sẵn sàng.`);
      } else if (detail?.user) {
        showToast(
          detail.isNewUser
            ? `🎉 Chào mừng ${detail.user.fullName || ''}! Đã mở khóa FULL tính năng miễn phí trọn 1 học kỳ (120 ngày)!`
            : `✅ Đăng nhập Google thành công! Xin chào ${detail.user.fullName || ''}.`
        );
      }
    };
    const onRedirectError = (ev: Event) => {
      const detail = (ev as CustomEvent<{ error?: string }>).detail;
      if (detail?.error) {
        showToast(`⚠️ ${detail.error}`);
        setAuthModalMode('login');
        setIsAuthModalOpen(true);
      }
    };
    window.addEventListener('gdtc_google_redirect_login_success', onRedirectSuccess);
    window.addEventListener('gdtc_google_redirect_login_error', onRedirectError);
    return () => {
      window.removeEventListener('gdtc_google_redirect_login_success', onRedirectSuccess);
      window.removeEventListener('gdtc_google_redirect_login_error', onRedirectError);
    };
  }, []);

  const requireAuth = (featureName: string, mode: 'login' | 'register' | 'billing' = 'register') => {
    if (isSubscriptionExpired) {
      openAuthModal('billing', featureName);
      showToast(`☕ Đã hết thời gian trải nghiệm 1 học kỳ — Xem gói duy trì hoặc nhập mã để mở khóa: ${featureName}`);
      return;
    }
    openAuthModal(mode, featureName);
    showToast(`🎁 Đăng nhập 1 chạm (không cần mật khẩu) để dùng miễn phí trọn 1 học kỳ: ${featureName}`);
  };

  // Unified Lesson Plan Version History & Draft Store (Default = Last Edited Version)
  const [planVersionStore, setPlanVersionStore] = useState<PlanVersionStore>({
    versionsByPlanKey: {},
    activeVersionIdByPlanKey: {}
  });
  const planVersionStoreRef = useRef<PlanVersionStore>(planVersionStore);
  useEffect(() => {
    planVersionStoreRef.current = planVersionStore;
  }, [planVersionStore]);

  const loadedPlanKeyRef = useRef<string>(getPlanVersionKey(9, 1, 17));
  const skipNextAutoDraftRef = useRef<boolean>(false);
  const [versionRefreshNonce, setVersionRefreshNonce] = useState<number>(0);

  // 1. Fast Parallel Local IndexedDB Hydration + Non-Blocking Background Cloud Sync
  useEffect(() => {
    let alive = true;
    let cloudTimer: number | null = null;

    async function loadIndexedDB() {
      try {
        // Read all local IndexedDB stores in parallel (~30-50ms) instead of blocking sequentially behind network calls
        const [
          storedImages,
          storedScenarios,
          storedSettings,
          loadedVersionStore,
          loadedLibraryMeta,
          storedCustomTemplates,
          storedActiveCustomId,
          storedAllPlans,
          rawSavedWeek,
          rawSavedGrade,
          rawSavedLessonNum,
          rawSavedTopic,
          rawSavedTitle,
          storedMasterPlan,
          storedRows
        ] = await Promise.all([
          getAllImagesDB(),
          getAllScenariosDB(),
          getAppStateDB('school_settings', defaultSchoolSettings),
          loadPlanVersionStoreDB(),
          loadWeeklyLibraryMetaDB(),
          getAppStateDB<UserCustomTemplate[]>('user_custom_templates', []),
          getAppStateDB<string | null>('active_custom_template_id', null),
          getAppStateDB<Record<string, MasterPlanItem> | null>('gdtc_all_master_plans', null),
          getAppStateDB('active_week', 9),
          getAppStateDB('active_grade', 1),
          getAppStateDB<number | null>('active_lesson_num', null),
          getAppStateDB<string | null>('active_topic', null),
          getAppStateDB<string | null>('active_title', null),
          getAppStateDB<MasterPlanItem | null>('master_plan', null),
          getAppStateDB<LessonRow[] | null>('current_lesson_rows', null),
          hydrateCustomFormationsFromDB()
        ]);

        if (!alive) return;

        let localBaseImages: SgkImageItem[] = [];
        let hadStoredImages = false;

        if (storedImages && storedImages.length > 0) {
          hadStoredImages = true;
          const legacyFakeIds = new Set([
            'img_sgk_k3_tc_kd_chui_ham',
            'img_sgk_k3_tc_kd_meo_duoi_chuot',
            'img_sgk_k1_tro_choi',
            'img_sgk_k1_tc_kd_hieu_lenh',
            'img_sgk_k1_tc_vd_tho',
            'img_sgk_k5_chuyen_gay'
          ]);
          const triangleRealDiagram = standardFormationDiagrams.find((f) => f.id === 'f_tro_choi_tam_giac')?.svgDataUrl;
          localBaseImages = storedImages
            .filter((img: SgkImageItem) => !legacyFakeIds.has(img.id))
            .map((img: SgkImageItem) => {
              if (
                (img.id === 'img_sgk_k3_chay_tam_giac' || img.title?.toLowerCase().includes('tam giác')) &&
                img.imgUrl?.includes('k3_tro_choi_tam_giac.jpg') &&
                triangleRealDiagram
              ) {
                return {
                  ...img,
                  imgUrl: triangleRealDiagram,
                  title: 'Sơ đồ Trò chơi: Chạy theo hình tam giác - SGK Lớp 3 (Trang 29)',
                  category: 'tro_choi' as ImageCategory,
                  folder: 'troChoi' as any,
                  caption: 'Sơ đồ Trò chơi vận động Chạy theo hình tam giác: 3 cọc mốc A-B-C cự ly 8-10m, học sinh chạy tiếp sức vòng quanh tam giác.'
                };
              }
              if (img.id === 'img_sgk_k3_on_di_deu' && img.imgUrl?.includes('k3_on_di_deu_doi_chan.jpg')) {
                return { ...img, imgUrl: '/assets/sgk_chuan/k3_di_deu_dung_lai.jpg' };
              }
              if (img.id === 'img_sgk_k5_tc_kd_ai_keo_khoe' && img.imgUrl?.includes('k5_tro_choi_doi_nao_nhanh_nhat.jpg')) {
                return { ...img, imgUrl: '/assets/sgk_chuan/k3_on_di_deu_doi_chan.jpg' };
              }
              if (!img.imgUrl) {
                const defMatch = defaultSgkImages.find((d) => d.id === img.id);
                if (defMatch) return { ...img, imgUrl: defMatch.imgUrl };
              }
              return img;
            });
        } else {
          const legacy = localStorage.getItem('gdtc_sgk_images');
          if (legacy) {
            try {
              const parsed = JSON.parse(legacy);
              if (Array.isArray(parsed)) localBaseImages = parsed;
            } catch {}
            localStorage.removeItem('gdtc_sgk_images');
          }
        }

        const initialLocalMerge = mergePublishedLibraryWithLocal(
          localBaseImages,
          null,
          defaultSgkImages
        );
        imagesRef.current = initialLocalMerge.mergedImages;
        setImages(initialLocalMerge.mergedImages);
        if (!hadStoredImages || initialLocalMerge.changed) {
          saveImagesDB(initialLocalMerge.mergedImages).catch(() => {});
        }

        if (storedScenarios && storedScenarios.length > 0) {
          setScenarios(storedScenarios);
        } else {
          const legacy = localStorage.getItem('gdtc_scenarios');
          const initial = legacy ? JSON.parse(legacy) : defaultScenarios;
          setScenarios(initial);
          saveScenariosDB(initial).catch(() => {});
        }

        if (!schoolSettingsSyncedByAuthRef.current) {
          setSchoolSettings(storedSettings);
        }

        planVersionStoreRef.current = loadedVersionStore;
        setPlanVersionStore(loadedVersionStore);

        weeklyLibraryMetaRef.current = loadedLibraryMeta;
        setWeeklyLibraryMeta(loadedLibraryMeta);

        const safeCustomTemplates = Array.isArray(storedCustomTemplates) ? storedCustomTemplates : [];
        userCustomTemplatesRef.current = safeCustomTemplates;
        setUserCustomTemplates(safeCustomTemplates);

        setActiveCustomTemplateId(
          storedActiveCustomId && safeCustomTemplates.some((t) => t.id === storedActiveCustomId)
            ? storedActiveCustomId
            : safeCustomTemplates[0]?.id || null
        );

        const normalizedMap: Record<string, MasterPlanItem> = {
          ...masterPlansTuan8,
          ...masterPlansTuan9
        };
        let shouldPersistMap = !storedAllPlans || Object.keys(storedAllPlans).length === 0;
        if (storedAllPlans && typeof storedAllPlans === 'object' && Object.keys(storedAllPlans).length > 0) {
          Object.keys(storedAllPlans).forEach((key) => {
            normalizedMap[key] = normalizeMasterPlan(storedAllPlans[key]);
          });
        }
        Object.keys(loadedVersionStore.versionsByPlanKey || {}).forEach((pKey) => {
          const versions = loadedVersionStore.versionsByPlanKey[pKey] || [];
          const activeId = loadedVersionStore.activeVersionIdByPlanKey?.[pKey];
          const chosen =
            (activeId ? versions.find((v) => v.versionId === activeId) : null) ||
            [...versions].sort((a, b) => b.updatedAt - a.updatedAt)[0];
          if (chosen?.snapshot) {
            const snap = normalizeMasterPlan(chosen.snapshot);
            const shortKey = `k${snap.grade}_t${snap.lessonNum}`;
            const fullKey = `${shortKey}_w${snap.week}`;
            if (!storedAllPlans?.[fullKey]) shouldPersistMap = true;
            normalizedMap[fullKey] = snap;
            normalizedMap[shortKey] = snap;
          }
        });
        allMasterPlansRef.current = normalizedMap;
        setAllMasterPlans(normalizedMap);
        if (shouldPersistMap) {
          setAppStateDB('gdtc_all_master_plans', normalizedMap).catch(() => {});
        }
        setVersionRefreshNonce((n) => n + 1);

        const savedWeek = Math.min(35, Math.max(1, Number(rawSavedWeek) || 9));
        const savedGrade: GradeLevel = ([1, 2, 3, 4, 5].includes(Number(rawSavedGrade))
          ? Number(rawSavedGrade)
          : 1) as GradeLevel;
        const fallbackPeriod = (savedWeek - 1) * 2 + 1;
        const savedLessonNum = resolvePpctPeriodForWeek(
          savedGrade,
          savedWeek,
          Number(rawSavedLessonNum) || fallbackPeriod
        );
        const savedPpctPeriod = getPpctPeriodItem(savedGrade, savedLessonNum);
        const savedTopic = rawSavedTopic || savedPpctPeriod?.topic || 'CHỦ ĐỀ 2: BÀI THỂ DỤC';
        const savedTitle =
          rawSavedTitle ||
          savedPpctPeriod?.lessonTitle ||
          'BÀI 2: ĐỘNG TÁC CHÂN, ĐỘNG TÁC BỤNG (TIẾT 1)';

        const latestVer = getPreferredVersionForPlan(loadedVersionStore, savedWeek, savedGrade, savedLessonNum);
        loadedPlanKeyRef.current = getPlanVersionKey(savedWeek, savedGrade, savedLessonNum);
        skipNextAutoDraftRef.current = true;

        setWeek(savedWeek);
        setGrade(savedGrade);
        setLessonNum(savedLessonNum);

        const sanitizeLoadedRowsForPlan = (
          rows: LessonRow[],
          g: number,
          t: string,
          tp: string = '',
          w?: number,
          p?: number
        ): LessonRow[] => {
          const cloned: LessonRow[] = JSON.parse(JSON.stringify(rows || []));
          const needsIntegSync =
            typeof w === 'number' &&
            w >= 1 &&
            w <= 35 &&
            (hasExplicitOfficialIntegration(g, w, p, t)
              ? !hasActivityIntegrationMarkers(cloned)
              : hasStaleFallbackIntegrationMarkers(cloned));
          const withInteg = needsIntegSync
            ? applyOfficialIntegrationsToLessonRows(cloned, g, w!, p, t)
            : cloned;
          return enforceStrict3ColumnSeparation(
            ensureWeeklyFitnessRowInRows(withInteg, g, t, tp, w, p),
            g,
            t
          );
        };

        if (latestVer?.snapshot) {
          const snap = normalizeMasterPlan(latestVer.snapshot);
          snap.rows = sanitizeLoadedRowsForPlan(snap.rows, snap.grade, snap.title || savedTitle, snap.topic || savedTopic, snap.week, snap.lessonNum);
          setCurrentMasterPlan(snap);
          setLessonRows(JSON.parse(JSON.stringify(snap.rows)));
          setTopic(snap.topic || savedTopic);
          setTitle(snap.title || savedTitle);
        } else {
          const mapMatch =
            normalizedMap[`k${savedGrade}_t${savedLessonNum}_w${savedWeek}`] ||
            normalizedMap[`k${savedGrade}_t${savedLessonNum}`];
          if (storedMasterPlan && storedMasterPlan.grade === savedGrade && storedMasterPlan.lessonNum === savedLessonNum && storedMasterPlan.week === savedWeek) {
            const normStored = normalizeMasterPlan(storedMasterPlan);
            normStored.rows = sanitizeLoadedRowsForPlan(normStored.rows, savedGrade, normStored.title || savedTitle, normStored.topic || savedTopic, savedWeek, savedLessonNum);
            setCurrentMasterPlan(normStored);
          } else if (mapMatch) {
            const normMatch = normalizeMasterPlan(mapMatch);
            normMatch.rows = sanitizeLoadedRowsForPlan(normMatch.rows, savedGrade, normMatch.title || savedTitle, normMatch.topic || savedTopic, savedWeek, savedLessonNum);
            setCurrentMasterPlan(normMatch);
          }

          if (storedRows && Array.isArray(storedRows) && storedRows.length > 0) {
            setLessonRows(sanitizeLoadedRowsForPlan(storedRows, savedGrade, savedTitle, savedTopic, savedWeek, savedLessonNum));
          } else if (mapMatch?.rows?.length) {
            setLessonRows(sanitizeLoadedRowsForPlan(mapMatch.rows, savedGrade, mapMatch.title || savedTitle, mapMatch.topic || savedTopic, savedWeek, savedLessonNum));
          }
          setTopic(savedTopic);
          setTitle(savedTitle);
        }

        // Schedule live Cloud Firestore shared catalog pull in background AFTER first paint so mobile boot never stalls
        cloudTimer = window.setTimeout(async () => {
          if (!alive) return;
          try {
            lastCloudPullCheckRef.current = Date.now();
            const cloudRes = await fetchCloudSharedLibrary({
              localImageCount: imagesRef.current.length
            });
            if (!alive) return;

            let publishedCatalog = cloudRes.catalog;
            if (!publishedCatalog && !cloudRes.upToDate && cloudRes.cloudCount === 0) {
              publishedCatalog = await fetchPublishedSharedLibrary();
            }
            if (!alive) return;

            const effectiveCloudCount = cloudRes.cloudCount || publishedCatalog?.totalCount || 0;
            if (effectiveCloudCount > 0) {
              publishedCatalogCountRef.current = effectiveCloudCount;
            }

            if (publishedCatalog && publishedCatalog.totalCount > 0) {
              const { mergedImages, changed, addedCount, updatedCount } = mergePublishedLibraryWithLocal(
                imagesRef.current,
                publishedCatalog,
                defaultSgkImages
              );
              if (changed) {
                imagesRef.current = mergedImages;
                setImages(mergedImages);
                saveImagesDB(mergedImages).catch(() => {});
                if (addedCount > 0 || updatedCount > 0) {
                  showToast(`✨ Đã tự động đồng bộ kho ảnh SGK mới nhất từ đám mây (${mergedImages.length} ảnh).`);
                }
              }
              setRepoSyncState({
                phase: 'vercel_synced',
                publishedCount: effectiveCloudCount,
                totalCount: mergedImages.length,
                uploadedCount: 0,
                progressCurrent: 0,
                progressTotal: 0,
                lastPublishedAt: cloudRes.cloudUpdatedAt || Date.now()
              });
            } else if (cloudRes.upToDate && effectiveCloudCount > 0) {
              lastPublishedFpRef.current = cloudRes.cloudFingerprint;
              setRepoSyncState({
                phase: 'vercel_synced',
                publishedCount: effectiveCloudCount,
                totalCount: imagesRef.current.length,
                uploadedCount: 0,
                progressCurrent: 0,
                progressTotal: 0,
                lastPublishedAt: cloudRes.cloudUpdatedAt || Date.now()
              });
            }
          } catch {
            // Non-blocking background sync failure
          }
        }, 700);
      } catch (err) {
        console.warn('IndexedDB initialization notice:', err);
      } finally {
        if (alive) {
          isDbLoadedRef.current = true;
          setDbReadyNonce((n) => n + 1);
        }
      }
    }

    loadIndexedDB();
    return () => {
      alive = false;
      if (cloudTimer !== null) window.clearTimeout(cloudTimer);
    };
  }, []);

  // 2. Persist to IndexedDB on state changes (Debounced to keep mobile UI & typing silky-smooth)
  useEffect(() => {
    if (!isDbLoadedRef.current) return;
    const t = window.setTimeout(() => {
      saveImagesDB(images).catch((e) => console.warn('Error syncing images to DB', e));
    }, 450);
    return () => window.clearTimeout(t);
  }, [images]);

  // 2b. Live Cloud Firestore Sync (Admin publishes 309+ images straight to Cloud -> Vercel users receive automatically!)
  const handlePullCloudLibrary = useCallback(async (opts?: { force?: boolean; notifyToast?: boolean }) => {
    if (repoSyncInFlightRef.current) return;
    repoSyncInFlightRef.current = true;
    try {
      const cloudRes = await fetchCloudSharedLibrary({
        localImageCount: imagesRef.current.length,
        forceDownload: Boolean(opts?.force)
      });
      if (cloudRes.catalog && cloudRes.catalog.totalCount > 0) {
        publishedCatalogCountRef.current = cloudRes.cloudCount;
        const { mergedImages, changed, addedCount, updatedCount } = mergePublishedLibraryWithLocal(
          imagesRef.current,
          cloudRes.catalog,
          defaultSgkImages
        );
        if (changed) {
          imagesRef.current = mergedImages;
          setImages(mergedImages);
          await saveImagesDB(mergedImages);
        }
        setRepoSyncState({
          phase: 'vercel_synced',
          publishedCount: cloudRes.cloudCount,
          totalCount: mergedImages.length,
          uploadedCount: 0,
          progressCurrent: 0,
          progressTotal: 0,
          lastPublishedAt: cloudRes.cloudUpdatedAt || Date.now()
        });
        if (opts?.notifyToast || addedCount > 0 || updatedCount > 0) {
          showToast(`✨ Đã cập nhật kho ảnh mới nhất từ đám mây (${mergedImages.length} ảnh SGK).`);
        }
      } else if (cloudRes.upToDate && cloudRes.cloudCount > 0) {
        publishedCatalogCountRef.current = cloudRes.cloudCount;
        setRepoSyncState({
          phase: 'vercel_synced',
          publishedCount: cloudRes.cloudCount,
          totalCount: imagesRef.current.length,
          uploadedCount: 0,
          progressCurrent: 0,
          progressTotal: 0,
          lastPublishedAt: cloudRes.cloudUpdatedAt || Date.now()
        });
        if (opts?.notifyToast) {
          showToast(`✅ Kho ảnh đã là bản mới nhất (${imagesRef.current.length} ảnh).`);
        }
      } else if (opts?.notifyToast) {
        showToast('ℹ️ Quản trị viên chưa đẩy bản cập nhật ảnh mới lên đám mây.');
      }
    } catch (err: any) {
      if (opts?.notifyToast) {
        showToast(`⚠️ Chưa thể tải kho ảnh đám mây: ${err?.message || 'Lỗi kết nối'}`);
      }
    } finally {
      repoSyncInFlightRef.current = false;
    }
  }, []);

  const handlePublishLibraryToRepo = useCallback(
    async (opts?: { force?: boolean; notifyToast?: boolean; interactive?: boolean }) => {
      if (repoSyncInFlightRef.current) return;
      const currentImages = imagesRef.current;
      if (!currentImages || currentImages.length === 0) return;

      if (!isAdminOwner) {
        await handlePullCloudLibrary({ force: true, notifyToast: Boolean(opts?.notifyToast) });
        return;
      }

      // If Admin clicked the button and isn't signed into Firebase Google Auth yet, prompt 1-click Google popup
      if (!isFirebaseAdminUser(firebaseAuth.currentUser)) {
        if (!opts?.interactive) {
          setRepoSyncState((prev) => ({
            ...prev,
            phase: 'needs_admin_auth',
            publishedCount: publishedCatalogCountRef.current,
            totalCount: currentImages.length,
            message: `Bấm để xác nhận Google Admin (${ADMIN_CLOUD_EMAIL}) và đồng bộ ${currentImages.length} ảnh lên Vercel ngay.`
          }));
          return;
        }
        try {
          setRepoSyncState((prev) => ({
            ...prev,
            phase: 'checking',
            totalCount: currentImages.length,
            message: 'Đang xác nhận tài khoản Google Quản trị...'
          }));
          const signedUser = await signInFirebaseAdminPopup();
          if (!isFirebaseAdminUser(signedUser)) {
            setRepoSyncState((prev) => ({
              ...prev,
              phase: 'error',
              totalCount: currentImages.length,
              message: `Vui lòng chọn đúng tài khoản Google Quản trị (${ADMIN_CLOUD_EMAIL}).`
            }));
            showToast(`⚠️ Vui lòng đăng nhập đúng email quản trị ${ADMIN_CLOUD_EMAIL}.`);
            return;
          }
          setFirebaseAdminReady(true);
        } catch (authErr: any) {
          const msg =
            authErr?.code === 'auth/popup-closed-by-user'
              ? 'Đã hủy cửa sổ đăng nhập Google.'
              : authErr?.message || 'Chưa thể xác nhận Google Admin.';
          setRepoSyncState((prev) => ({
            ...prev,
            phase: 'needs_admin_auth',
            totalCount: currentImages.length,
            message: msg
          }));
          if (opts?.notifyToast) showToast(`⚠️ ${msg}`);
          return;
        }
      }

      repoSyncInFlightRef.current = true;
      setRepoSyncState((prev) => ({
        ...prev,
        phase: 'checking',
        totalCount: currentImages.length,
        message: 'Đang kiểm tra kho ảnh trên đám mây Vercel...'
      }));

      try {
        const result = await publishImagesToCloudFirestore(
          currentImages,
          defaultSgkImages,
          ({ current, total, stage }) => {
            setRepoSyncState((prev) => ({
              ...prev,
              phase: 'syncing',
              totalCount: currentImages.length,
              uploadedCount: stage === 'upload' ? current : prev.uploadedCount,
              progressCurrent: current,
              progressTotal: total,
              message:
                stage === 'prepare'
                  ? `Đang tối ưu ảnh đồng bộ đám mây (${current}/${total} ảnh)...`
                  : `Đang tải lên đám mây Vercel (${current}/${total} gói · ${currentImages.length} ảnh)...`
            }));
          },
          { force: Boolean(opts?.force) }
        );

        if (result.needsAdminAuth) {
          setRepoSyncState((prev) => ({
            ...prev,
            phase: 'needs_admin_auth',
            publishedCount: publishedCatalogCountRef.current,
            totalCount: currentImages.length,
            message: result.error
          }));
          return;
        }

        if (result.error) {
          setRepoSyncState((prev) => ({
            ...prev,
            phase: 'error',
            totalCount: currentImages.length,
            message: result.error
          }));
          if (opts?.notifyToast) {
            showToast(`⚠️ Chưa thể đồng bộ kho ảnh lên đám mây: ${result.error}`);
          }
          return;
        }

        lastPublishedFpRef.current = result.fingerprint;
        publishedCatalogCountRef.current = result.syncedCount;
        setRepoSyncState({
          phase: 'synced',
          publishedCount: result.syncedCount,
          totalCount: currentImages.length,
          uploadedCount: result.chunkCount,
          progressCurrent: result.chunkCount,
          progressTotal: result.chunkCount,
          lastPublishedAt: result.updatedAt,
          message: `Đã đồng bộ trực tiếp ${result.syncedCount} ảnh lên đám mây Vercel!`
        });

        if (opts?.notifyToast || !result.alreadySynced) {
          showToast(
            result.alreadySynced
              ? `✅ Toàn bộ ${result.syncedCount} ảnh đã đồng bộ sẵn trên Vercel!`
              : `✅ Đã đồng bộ trực tiếp ${result.syncedCount} ảnh lên đám mây — mọi giáo viên trên Vercel tải lại trang sẽ thấy ngay!`
          );
        }
      } catch (err: any) {
        const msg = err?.message || 'Lỗi kết nối cơ sở dữ liệu đám mây.';
        setRepoSyncState((prev) => ({
          ...prev,
          phase: 'error',
          totalCount: currentImages.length,
          message: msg
        }));
        if (opts?.notifyToast) {
          showToast(`⚠️ ${msg}`);
        }
      } finally {
        repoSyncInFlightRef.current = false;
      }
    },
    [isAdminOwner, handlePullCloudLibrary]
  );

  // Track local vs cloud sync status without firing automatic background full-library writes
  // (Prevents burning Firestore's free daily write quota on repeated edits/reloads; Admin clicks Sync when ready)
  useEffect(() => {
    if (dbReadyNonce === 0 || !isDbLoadedRef.current) return;
    if (!isAdminOwner || images.length === 0) return;

    const removedDefaults = computeRemovedDefaultIds(images, defaultSgkImages);
    const nextFp = computeLibraryFingerprint(images, removedDefaults);

    if (lastPublishedFpRef.current === nextFp && publishedCatalogCountRef.current === images.length) {
      return;
    }

    if (!firebaseAdminReady) {
      if (
        publishedCatalogCountRef.current === 0 ||
        images.length > publishedCatalogCountRef.current ||
        lastPublishedFpRef.current !== nextFp
      ) {
        setRepoSyncState((prev) => ({
          ...prev,
          phase: 'needs_admin_auth',
          publishedCount: publishedCatalogCountRef.current,
          totalCount: images.length,
          message: `Bấm để đồng bộ ${images.length} ảnh lên đám mây Vercel cho mọi giáo viên.`
        }));
      }
      return;
    }

    // Admin is authenticated: show ready-to-sync badge rather than auto-uploading 300+ images in the background
    setRepoSyncState((prev) => {
      if (prev.phase === 'syncing' || prev.phase === 'error') return prev;
      return {
        ...prev,
        phase: 'needs_admin_auth',
        publishedCount: publishedCatalogCountRef.current,
        totalCount: images.length,
        message: `Có thay đổi (${images.length} ảnh). Bấm để đẩy đồng bộ lên đám mây Vercel.`
      };
    });
  }, [images, isAdminOwner, firebaseAdminReady, dbReadyNonce]);

  // Auto-check cloud updates on tab focus (for Vercel teachers like Đoàn Duyên, throttled to 60s)
  useEffect(() => {
    if (dbReadyNonce === 0) return;
    const onVisibilityChange = () => {
      if (document.visibilityState !== 'visible') return;
      if (Date.now() - lastCloudPullCheckRef.current < 60_000) return;
      lastCloudPullCheckRef.current = Date.now();
      handlePullCloudLibrary({ force: false, notifyToast: false });
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, [dbReadyNonce, handlePullCloudLibrary]);

  useEffect(() => {
    if (!isDbLoadedRef.current) return;
    const t = window.setTimeout(() => {
      saveScenariosDB(scenarios).catch((e) => console.warn('Error syncing scenarios to DB', e));
    }, 450);
    return () => window.clearTimeout(t);
  }, [scenarios]);

  useEffect(() => {
    if (!isDbLoadedRef.current) return;
    const t = window.setTimeout(() => {
      setAppStateDB('school_settings', schoolSettings);
    }, 350);
    return () => window.clearTimeout(t);
  }, [schoolSettings]);

  useEffect(() => {
    if (!isDbLoadedRef.current) return;
    let cancelIdle: (() => void) | null = null;
    const t = window.setTimeout(() => {
      cancelIdle = scheduleIdleTask(() => {
        setAppStateDB('master_plan', currentMasterPlan);
      }, 1000);
    }, 800);
    return () => {
      window.clearTimeout(t);
      cancelIdle?.();
    };
  }, [currentMasterPlan]);

  useEffect(() => {
    if (!isDbLoadedRef.current) return;
    let cancelIdle: (() => void) | null = null;
    const t = window.setTimeout(() => {
      cancelIdle = scheduleIdleTask(() => {
        setAppStateDB('gdtc_all_master_plans', allMasterPlans);
      }, 1500);
    }, 1100);
    return () => {
      window.clearTimeout(t);
      cancelIdle?.();
    };
  }, [allMasterPlans]);

  useEffect(() => {
    if (!isDbLoadedRef.current) return;
    let cancelIdle: (() => void) | null = null;
    const t = window.setTimeout(() => {
      cancelIdle = scheduleIdleTask(() => {
        savePlanVersionStoreDB(planVersionStore).catch((e) => console.warn('Error syncing version store', e));
      }, 1500);
    }, 1100);
    return () => {
      window.clearTimeout(t);
      cancelIdle?.();
    };
  }, [planVersionStore]);

  useEffect(() => {
    if (!isDbLoadedRef.current) return;
    const t = window.setTimeout(() => {
      setAppStateDB('user_custom_templates', userCustomTemplates);
    }, 450);
    return () => window.clearTimeout(t);
  }, [userCustomTemplates]);

  useEffect(() => {
    if (isDbLoadedRef.current) {
      setAppStateDB('active_custom_template_id', activeCustomTemplateId);
    }
  }, [activeCustomTemplateId]);

  const allMasterPlansRef = useRef<Record<string, MasterPlanItem>>(allMasterPlans);
  useEffect(() => {
    allMasterPlansRef.current = allMasterPlans;
  }, [allMasterPlans]);

  const schoolSettingsRef = useRef<SchoolSettings>(schoolSettings);
  const schoolSettingsSyncedByAuthRef = useRef<boolean>(false);
  useEffect(() => {
    schoolSettingsRef.current = schoolSettings;
  }, [schoolSettings]);

  const imagesRef = useRef<SgkImageItem[]>(images);
  useEffect(() => {
    imagesRef.current = images;
  }, [images]);

  const buildWorkspaceSnapshot = () => ({
    version: 3,
    updatedAt: Date.now(),
    schoolSettings: schoolSettingsRef.current,
    images: imagesRef.current,
    customFormations: getSavedCustomFormations(),
    gradeFormationStyles: getGradeFormationStyles(),
    planVersionStore: planVersionStoreRef.current,
    allMasterPlans: allMasterPlansRef.current,
    weeklyLibraryMeta: weeklyLibraryMetaRef.current,
    userCustomTemplates: userCustomTemplatesRef.current,
    activeCustomTemplateId,
    activeWeek: week,
    activeGrade: grade,
    activeLessonNum: lessonNum
  });

  const mergeAndApplyServerWorkspace = async (serverWs: any) => {
    if (!serverWs || typeof serverWs !== 'object') return false;
    let changed = false;

    if (Array.isArray(serverWs.images) && serverWs.images.length > 0) {
      const mergedImgMap = new Map<string, SgkImageItem>();
      imagesRef.current.forEach((img) => {
        if (img?.id) mergedImgMap.set(img.id, img);
      });
      serverWs.images.forEach((img: SgkImageItem) => {
        if (img?.id && img?.imgUrl) {
          mergedImgMap.set(img.id, { ...img, selected: false });
        }
      });
      const mergedImages = Array.from(mergedImgMap.values());
      if (mergedImages.length !== imagesRef.current.length) {
        imagesRef.current = mergedImages;
        setImages(mergedImages);
        await saveImagesDB(mergedImages);
        changed = true;
      }
    }

    if (Array.isArray(serverWs.customFormations) && serverWs.customFormations.length > 0) {
      const { addedCount } = mergeCustomFormationsIntoStorage(serverWs.customFormations, {
        silentEvent: true,
        source: 'server_pull'
      });
      if (addedCount > 0) changed = true;
    }

    if (serverWs.gradeFormationStyles && typeof serverWs.gradeFormationStyles === 'object') {
      saveGradeFormationStyles(serverWs.gradeFormationStyles, { silentEvent: true });
    }

    if (serverWs.schoolSettings && typeof serverWs.schoolSettings === 'object') {
      const mergedSettings: SchoolSettings = {
        ...schoolSettingsRef.current,
        ...serverWs.schoolSettings
      };
      if (authUser && authUser.planTier !== 'admin_lifetime') {
        const isDefaultAuthorName = /^(lê quốc hưng|le quoc hung)$/i.test((mergedSettings.teacherName || '').trim());
        const isDefaultDemoSchool = /nghĩa hiệp|nghia hiep/i.test((mergedSettings.schoolName || '').trim());
        if ((!mergedSettings.teacherName || isDefaultAuthorName) && authUser.fullName?.trim()) {
          mergedSettings.teacherName = authUser.fullName.trim();
        }
        if ((!mergedSettings.schoolName || isDefaultDemoSchool) && authUser.schoolName?.trim()) {
          mergedSettings.schoolName = authUser.schoolName.trim();
        } else if (isDefaultDemoSchool && !authUser.schoolName?.trim()) {
          mergedSettings.schoolName = '';
        }
        if (/^(võ thị thuận|vo thi thuan)$/i.test((mergedSettings.approverPrincipal || '').trim())) {
          mergedSettings.approverPrincipal = '';
        }
        if (/^(bùi ngọc lâm|bui ngoc lam)$/i.test((mergedSettings.approverHead || '').trim())) {
          mergedSettings.approverHead = '';
        }
      }
      schoolSettingsSyncedByAuthRef.current = true;
      schoolSettingsRef.current = mergedSettings;
      setSchoolSettings(mergedSettings);
      await setAppStateDB('school_settings', mergedSettings);
      if (authUser?.id) {
        await setAppStateDB('school_settings_owner_id', authUser.id);
      }
    }

    if (Array.isArray(serverWs.userCustomTemplates) && serverWs.userCustomTemplates.length > 0) {
      const mergedMap = new Map<string, UserCustomTemplate>();
      [...userCustomTemplatesRef.current, ...serverWs.userCustomTemplates].forEach((tpl: UserCustomTemplate) => {
        if (!tpl?.id) return;
        const existing = mergedMap.get(tpl.id);
        if (!existing || (tpl.updatedAt || 0) >= (existing.updatedAt || 0)) {
          mergedMap.set(tpl.id, tpl);
        }
      });
      const mergedTemplates = Array.from(mergedMap.values()).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
      userCustomTemplatesRef.current = mergedTemplates;
      setUserCustomTemplates(mergedTemplates);
      await setAppStateDB('user_custom_templates', mergedTemplates);
      if (!activeCustomTemplateId && mergedTemplates[0]) {
        setActiveCustomTemplateId(serverWs.activeCustomTemplateId || mergedTemplates[0].id);
      }
      changed = true;
    }

    if (serverWs.planVersionStore && typeof serverWs.planVersionStore === 'object') {
      const localStore = planVersionStoreRef.current;
      const remoteStore = serverWs.planVersionStore as PlanVersionStore;
      const mergedByKey: Record<string, LessonPlanVersion[]> = { ...(localStore.versionsByPlanKey || {}) };
      const mergedActive: Record<string, string> = { ...(localStore.activeVersionIdByPlanKey || {}) };

      Object.entries(remoteStore.versionsByPlanKey || {}).forEach(([planKey, remoteList]) => {
        const localList = mergedByKey[planKey] || [];
        const byId = new Map<string, LessonPlanVersion>();
        [...localList, ...(remoteList || [])].forEach((v) => {
          if (!v?.versionId) return;
          const prev = byId.get(v.versionId);
          if (!prev || (v.updatedAt || 0) >= (prev.updatedAt || 0)) {
            byId.set(v.versionId, v);
          }
        });
        const sorted = Array.from(byId.values()).sort((a, b) => a.versionNumber - b.versionNumber);
        mergedByKey[planKey] = sorted;
        const newest = [...sorted].sort((a, b) => b.updatedAt - a.updatedAt)[0];
        if (newest) {
          mergedActive[planKey] = newest.versionId;
        }
      });

      const nextStore: PlanVersionStore = {
        versionsByPlanKey: mergedByKey,
        activeVersionIdByPlanKey: mergedActive
      };
      planVersionStoreRef.current = nextStore;
      setPlanVersionStore(nextStore);
      await savePlanVersionStoreDB(nextStore);
      changed = true;
    }

    if (serverWs.weeklyLibraryMeta && typeof serverWs.weeklyLibraryMeta === 'object') {
      const mergedMeta: WeeklyLibraryMetaMap = { ...weeklyLibraryMetaRef.current };
      Object.entries(serverWs.weeklyLibraryMeta).forEach(([wKey, remoteEntry]) => {
        const wNum = Number(wKey);
        if (!Number.isInteger(wNum) || !remoteEntry || typeof remoteEntry !== 'object') return;
        const r = remoteEntry as any;
        const local = mergedMeta[wNum];
        if (!local) {
          mergedMeta[wNum] = r;
        } else {
          mergedMeta[wNum] = {
            ...local,
            grades: Array.from(new Set<GradeLevel>([...(local.grades || []), ...(r.grades || [])])).sort(
              (a, b) => a - b
            ),
            lastAction:
              (r.updatedAt || 0) > (local.updatedAt || 0) ? r.lastAction || local.lastAction : local.lastAction,
            updatedAt: Math.max(local.updatedAt || 0, r.updatedAt || 0),
            createdAt: Math.min(local.createdAt || Date.now(), r.createdAt || Date.now()),
            customNote: local.customNote || r.customNote,
            isPinned: Boolean(local.isPinned || r.isPinned)
          };
        }
      });
      weeklyLibraryMetaRef.current = mergedMeta;
      setWeeklyLibraryMeta(mergedMeta);
      await saveWeeklyLibraryMetaDB(mergedMeta);
    }

    const nextAllPlans: Record<string, MasterPlanItem> = { ...allMasterPlansRef.current };
    if (serverWs.allMasterPlans && typeof serverWs.allMasterPlans === 'object') {
      Object.entries(serverWs.allMasterPlans).forEach(([k, val]) => {
        if (val && typeof val === 'object') {
          nextAllPlans[k] = normalizeMasterPlan(val as MasterPlanItem);
        }
      });
    }
    Object.values(planVersionStoreRef.current.versionsByPlanKey || {}).forEach((versions) => {
      const latest = [...(versions || [])].sort((a, b) => b.updatedAt - a.updatedAt)[0];
      if (latest?.snapshot) {
        const snap = normalizeMasterPlan(latest.snapshot);
        const shortKey = `k${snap.grade}_t${snap.lessonNum}`;
        nextAllPlans[shortKey] = snap;
        nextAllPlans[`${shortKey}_w${snap.week}`] = snap;
      }
    });
    setAllMasterPlans(nextAllPlans);
    await setAppStateDB('gdtc_all_master_plans', nextAllPlans);

    const activeVer = getPreferredVersionForPlan(planVersionStoreRef.current, week, grade, lessonNum);
    if (activeVer?.snapshot) {
      const snap = normalizeMasterPlan(activeVer.snapshot);
      const needsSnapInteg =
        snap.week >= 1 &&
        snap.week <= 35 &&
        (hasExplicitOfficialIntegration(snap.grade, snap.week, snap.lessonNum, snap.title)
          ? !hasActivityIntegrationMarkers(snap.rows)
          : hasStaleFallbackIntegrationMarkers(snap.rows));
      const snapRowsWithInteg = needsSnapInteg
        ? applyOfficialIntegrationsToLessonRows(snap.rows, snap.grade, snap.week, snap.lessonNum, snap.title)
        : snap.rows;
      snap.rows = enforceStrict3ColumnSeparation(
        ensureWeeklyFitnessRowInRows(snapRowsWithInteg, snap.grade, snap.title, snap.topic, snap.week, snap.lessonNum),
        snap.grade,
        snap.title
      );
      skipNextAutoDraftRef.current = true;
      setCurrentMasterPlan(snap);
      setLessonRows(JSON.parse(JSON.stringify(snap.rows)));
      setTitle(snap.title);
      setTopic(snap.topic);
    }

    setVersionRefreshNonce((n) => n + 1);
    return changed;
  };

  const lastPulledUserIdRef = useRef<string | null>(null);
  useEffect(() => {
    if (!authUser) {
      lastPulledUserIdRef.current = null;
      return;
    }
    if (lastPulledUserIdRef.current === authUser.id) return;
    lastPulledUserIdRef.current = authUser.id;

    let cancelled = false;
    (async () => {
      const isDefaultAdmin = authUser.planTier === 'admin_lifetime';
      const storedOwnerId = await getAppStateDB<string>('school_settings_owner_id', '');
      const storedLocalSettings = await getAppStateDB<SchoolSettings>('school_settings', defaultSchoolSettings);

      const isTemplateAuthor = /^(lê quốc hưng|le quoc hung)$/i.test((storedLocalSettings?.teacherName || '').trim());
      const isTemplateSchool = /nghĩa hiệp|nghia hiep/i.test((storedLocalSettings?.schoolName || '').trim());
      const isDifferentAccount = Boolean(storedOwnerId && storedOwnerId !== authUser.id);
      const shouldApplyAccountProfile =
        !isDefaultAdmin && (isDifferentAccount || !storedOwnerId || isTemplateAuthor || isTemplateSchool);

      const accountFullName = (authUser.fullName || authUser.email?.split('@')[0] || '').trim();
      const accountSchoolName = (authUser.schoolName || '').trim();

      if (!cancelled && shouldApplyAccountProfile) {
        const nextForUser: SchoolSettings = {
          schoolName: accountSchoolName,
          departmentName: isDifferentAccount || isTemplateSchool ? 'TỔ CHUYÊN MÔN' : (storedLocalSettings?.departmentName || 'TỔ CHUYÊN MÔN'),
          schoolYear: storedLocalSettings?.schoolYear || defaultSchoolSettings.schoolYear,
          teacherName: accountFullName,
          approverPrincipal:
            isDifferentAccount || /^(võ thị thuận|vo thi thuan)$/i.test((storedLocalSettings?.approverPrincipal || '').trim())
              ? ''
              : (storedLocalSettings?.approverPrincipal ?? ''),
          approverHead:
            isDifferentAccount || /^(bùi ngọc lâm|bui ngoc lam)$/i.test((storedLocalSettings?.approverHead || '').trim())
              ? ''
              : (storedLocalSettings?.approverHead ?? '')
        };
        schoolSettingsSyncedByAuthRef.current = true;
        schoolSettingsRef.current = nextForUser;
        setSchoolSettings(nextForUser);
        await setAppStateDB('school_settings', nextForUser);
        await setAppStateDB('school_settings_owner_id', authUser.id);
      } else if (!cancelled && !storedOwnerId) {
        await setAppStateDB('school_settings_owner_id', authUser.id);
      }

      try {
        const ws = await pullWorkspace();
        if (!cancelled && ws && (ws.planVersionStore || ws.userCustomTemplates?.length || ws.allMasterPlans || ws.schoolSettings)) {
          await mergeAndApplyServerWorkspace(ws);
        }
      } catch {
        // ignore pull failure
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [authUser?.id, authUser?.fullName, authUser?.schoolName]);

  const [customFormationsNonce, setCustomFormationsNonce] = useState<number>(0);

  // Debounced automatic server sync when authenticated
  const autoSyncTimerRef = useRef<number | null>(null);
  useEffect(() => {
    if (!authUser || !isDbLoadedRef.current) return;
    if (autoSyncTimerRef.current !== null) {
      window.clearTimeout(autoSyncTimerRef.current);
    }
    autoSyncTimerRef.current = window.setTimeout(() => {
      autoSyncTimerRef.current = null;
      pushWorkspace(buildWorkspaceSnapshot()).catch(() => {});
    }, 2000);
    return () => {
      if (autoSyncTimerRef.current !== null) {
        window.clearTimeout(autoSyncTimerRef.current);
      }
    };
  }, [authUser?.id, planVersionStore, userCustomTemplates, schoolSettings, activeCustomTemplateId, customFormationsNonce]);

  // =========================================================================
  // 2-WAY GOOGLE DRIVE CLOUD AUTO-SYNC (AI STUDIO <-> VERCEL <-> MOBILE)
  // =========================================================================
  const [cloudGoogleUser, setCloudGoogleUser] = useState<FirebaseGoogleUser | null>(null);
  const [cloudAutoSyncEnabled, setCloudAutoSyncEnabled] = useState<boolean>(() => getCloudAutoSyncPref());
  const [cloudSessionConsented, setCloudSessionConsented] = useState<boolean>(false);
  const [cloudSyncStatus, setCloudSyncStatus] = useState<CloudSyncStatusInfo>({
    phase: 'idle',
    lastSyncedAt: null,
    syncedImageCount: 0,
    syncedPlanCount: 0,
    lastSummary: '',
    errorMessage: null,
    unauthorizedDomain: null
  });

  const scenariosRef = useRef<ScenarioItem[]>(scenarios);
  useEffect(() => {
    scenariosRef.current = scenarios;
  }, [scenarios]);

  const lessonRowsRef = useRef<LessonRow[]>(lessonRows);
  useEffect(() => {
    lessonRowsRef.current = lessonRows;
  }, [lessonRows]);

  const activeMetaRef = useRef({ week, grade, lessonNum, topic, title, activeCustomTemplateId });
  useEffect(() => {
    activeMetaRef.current = { week, grade, lessonNum, topic, title, activeCustomTemplateId };
  }, [week, grade, lessonNum, topic, title, activeCustomTemplateId]);

  const isCloudSyncingRef = useRef<boolean>(false);
  const lastCloudSyncedAtRef = useRef<number | null>(null);
  const suppressNextAutoPushRef = useRef<boolean>(false);
  const lastFocusCheckRef = useRef<number>(0);
  const [sgkOverridesNonce, setSgkOverridesNonce] = useState<number>(0);

  // Monitor Firebase Google Auth session lazily after first paint (removes Firebase SDK from critical startup path)
  useEffect(() => {
    let cancelled = false;
    let unsubscribe: (() => void) | null = null;
    const initTimer = window.setTimeout(() => {
      import('./services/googleAuth')
        .then((mod) => {
          if (cancelled) return;
          googleAuthModRef.current = mod;
          unsubscribe = mod.initAuth(
            (gUser) => {
              setCloudGoogleUser(gUser);
            },
            () => {
              setCloudGoogleUser(null);
              setCloudSessionConsented(false);
              if (getCloudAutoSyncPref()) {
                setCloudSyncStatus((prev) => ({
                  ...prev,
                  phase: 'needs_reconnect'
                }));
              }
            }
          );
        })
        .catch(() => {});
    }, 1200);
    return () => {
      cancelled = true;
      window.clearTimeout(initTimer);
      unsubscribe?.();
    };
  }, []);

  // Track SGK curriculum tree edits AND custom formation library edits so they auto-sync too
  useEffect(() => {
    const onTreeOverride = () => setSgkOverridesNonce((n) => n + 1);
    const onFormationsChanged = () => setCustomFormationsNonce((n) => n + 1);
    const onOpenBackupRestore = () => setIsBackupRestoreOpen(true);

    window.addEventListener(SGK_TREE_OVERRIDES_EVENT, onTreeOverride);
    window.addEventListener(CUSTOM_FORMATIONS_CHANGED_EVENT, onFormationsChanged);
    window.addEventListener(OPEN_BACKUP_RESTORE_EVENT, onOpenBackupRestore);
    return () => {
      window.removeEventListener(SGK_TREE_OVERRIDES_EVENT, onTreeOverride);
      window.removeEventListener(CUSTOM_FORMATIONS_CHANGED_EVENT, onFormationsChanged);
      window.removeEventListener(OPEN_BACKUP_RESTORE_EVENT, onOpenBackupRestore);
    };
  }, []);

  const buildLocalCloudSyncSnapshot = (): LocalSyncSnapshot => ({
    images: imagesRef.current,
    customFormations: getSavedCustomFormations(),
    gradeFormationStyles: getGradeFormationStyles(),
    scenarios: scenariosRef.current,
    schoolSettings: schoolSettingsRef.current,
    allMasterPlans: allMasterPlansRef.current,
    planVersionStore: planVersionStoreRef.current,
    userCustomTemplates: userCustomTemplatesRef.current,
    activeCustomTemplateId: activeMetaRef.current.activeCustomTemplateId,
    sgkTreeOverrides: getSgkTreeOverrides(),
    activeState: {
      week: activeMetaRef.current.week,
      grade: activeMetaRef.current.grade,
      lessonNum: activeMetaRef.current.lessonNum,
      topic: activeMetaRef.current.topic,
      title: activeMetaRef.current.title,
      lessonRows: lessonRowsRef.current
    }
  });

  const applyCloudMergedSnapshot = async (merged: LocalSyncSnapshot) => {
    suppressNextAutoPushRef.current = true;

    imagesRef.current = merged.images;
    setImages(merged.images);
    await saveImagesDB(merged.images);

    if (Array.isArray(merged.customFormations)) {
      saveCustomFormationsList(merged.customFormations, {
        silentEvent: true,
        source: 'cloud_sync_pull'
      });
    }
    if (merged.gradeFormationStyles && typeof merged.gradeFormationStyles === 'object') {
      saveGradeFormationStyles(merged.gradeFormationStyles, { silentEvent: true });
    }

    scenariosRef.current = merged.scenarios;
    setScenarios(merged.scenarios);
    await saveScenariosDB(merged.scenarios);

    schoolSettingsRef.current = merged.schoolSettings;
    setSchoolSettings(merged.schoolSettings);
    await setAppStateDB('school_settings', merged.schoolSettings);

    planVersionStoreRef.current = merged.planVersionStore;
    setPlanVersionStore(merged.planVersionStore);
    await savePlanVersionStoreDB(merged.planVersionStore);

    userCustomTemplatesRef.current = merged.userCustomTemplates;
    setUserCustomTemplates(merged.userCustomTemplates);
    await setAppStateDB('user_custom_templates', merged.userCustomTemplates);

    if (merged.activeCustomTemplateId) {
      setActiveCustomTemplateId(merged.activeCustomTemplateId);
      await setAppStateDB('active_custom_template_id', merged.activeCustomTemplateId);
    }

    allMasterPlansRef.current = merged.allMasterPlans;
    setAllMasterPlans(merged.allMasterPlans);
    await setAppStateDB('gdtc_all_master_plans', merged.allMasterPlans);

    if (merged.sgkTreeOverrides && typeof merged.sgkTreeOverrides === 'object') {
      Object.entries(merged.sgkTreeOverrides).forEach(([lessonId, ov]) => {
        if (ov) saveSgkTreeLessonOverride(lessonId, ov);
      });
    }

    const activeVer = getPreferredVersionForPlan(
      merged.planVersionStore,
      activeMetaRef.current.week,
      activeMetaRef.current.grade,
      activeMetaRef.current.lessonNum
    );
    if (activeVer?.snapshot) {
      const snap = normalizeMasterPlan(activeVer.snapshot);
      const needsSnapInteg =
        snap.week >= 1 &&
        snap.week <= 35 &&
        (hasExplicitOfficialIntegration(snap.grade, snap.week, snap.lessonNum, snap.title)
          ? !hasActivityIntegrationMarkers(snap.rows)
          : hasStaleFallbackIntegrationMarkers(snap.rows));
      const snapRowsWithInteg = needsSnapInteg
        ? applyOfficialIntegrationsToLessonRows(snap.rows, snap.grade, snap.week, snap.lessonNum, snap.title)
        : snap.rows;
      snap.rows = enforceStrict3ColumnSeparation(
        ensureWeeklyFitnessRowInRows(snapRowsWithInteg, snap.grade, snap.title, snap.topic, snap.week, snap.lessonNum),
        snap.grade,
        snap.title
      );
      skipNextAutoDraftRef.current = true;
      setCurrentMasterPlan(snap);
      setLessonRows(JSON.parse(JSON.stringify(snap.rows)));
      setTitle(snap.title);
      setTopic(snap.topic);
    }

    setVersionRefreshNonce((n) => n + 1);
  };

  const runTwoWayCloudSync = async (opts?: {
    silent?: boolean;
    interactiveSignIn?: boolean;
    enableAutoSyncAfter?: boolean;
    forcePushImages?: boolean;
    forcePushWorkspace?: boolean;
  }): Promise<boolean> => {
    if (isCloudSyncingRef.current) return false;
    isCloudSyncingRef.current = true;

    setCloudSyncStatus((prev) => ({
      ...prev,
      phase: 'syncing',
      errorMessage: null,
      unauthorizedDomain: null
    }));

    try {
      // Check cached token synchronously so googleSignIn() runs directly inside the click gesture
      const authMod = googleAuthModRef.current || (await import('./services/googleAuth'));
      googleAuthModRef.current = authMod;
      let token = authMod.getCachedAccessTokenSync();
      if (!token) {
        if (!opts?.interactiveSignIn) {
          setCloudSyncStatus((prev) => ({
            ...prev,
            phase: 'needs_reconnect',
            errorMessage: 'Vui lòng kết nối lại Google Drive để đồng bộ.'
          }));
          return false;
        }
        const signInRes = await authMod.googleSignIn();
        if (!signInRes) {
          // User closed the Google sign-in popup before completing
          setCloudSyncStatus((prev) => ({
            ...prev,
            phase: prev.lastSyncedAt ? 'needs_reconnect' : 'idle',
            errorMessage:
              'Bạn đã đóng cửa sổ đăng nhập Google trước khi hoàn tất. Hãy bấm lại nút đăng nhập và chọn tài khoản Google để đồng bộ.'
          }));
          if (!opts?.silent) {
            showToast('ℹ️ Đã đóng cửa sổ đăng nhập Google. Bấm lại khi bạn sẵn sàng đồng bộ.');
          }
          return false;
        }
        setCloudGoogleUser(signInRes.user);
        token = signInRes.accessToken;
      }

      if (opts?.interactiveSignIn) {
        setCloudSessionConsented(true);
      }

      if (opts?.enableAutoSyncAfter) {
        setCloudAutoSyncEnabled(true);
        setCloudAutoSyncPref(true);
      }

      const localSnapshot = buildLocalCloudSyncSnapshot();
      const result = await performTwoWayCloudSync(localSnapshot, {
        lastSyncedAt: lastCloudSyncedAtRef.current,
        forcePushImages: opts?.forcePushImages,
        forcePushWorkspace: opts?.forcePushWorkspace
      });

      if (result.didPullChanges) {
        await applyCloudMergedSnapshot(result.merged);
      }

      lastCloudSyncedAtRef.current = result.syncedAt;
      const totalPlans = Object.keys(result.merged.allMasterPlans || {}).length;
      const totalFormations = result.merged.customFormations?.length || 0;
      const summaryParts: string[] = [];
      if (result.addedImagesFromCloud > 0) {
        summaryParts.push(`+${result.addedImagesFromCloud} ảnh mới từ Drive`);
      }
      if (result.addedFormationsFromCloud > 0) {
        summaryParts.push(`+${result.addedFormationsFromCloud} sơ đồ tự vẽ từ Drive`);
      }
      if (result.didPushImages) {
        summaryParts.push(`đã đẩy ${result.merged.images.length} ảnh lên Drive`);
      }
      if (result.didPushWorkspace && totalFormations > 0) {
        summaryParts.push(`đã đồng bộ ${totalFormations} sơ đồ tự thiết kế`);
      } else if (result.didPushWorkspace && !result.didPushImages) {
        summaryParts.push('đã cập nhật giáo án lên Drive');
      } else if (result.didPullChanges && result.addedImagesFromCloud === 0 && result.addedFormationsFromCloud === 0) {
        summaryParts.push('đã cập nhật giáo án mới từ Drive');
      }
      const summaryText =
        summaryParts.length > 0
          ? summaryParts.join(' · ')
          : `Đã đồng bộ khít (${result.merged.images.length} ảnh · ${totalFormations} sơ đồ · ${totalPlans} giáo án)`;

      setCloudSyncStatus({
        phase: 'synced',
        lastSyncedAt: result.syncedAt,
        syncedImageCount: result.merged.images.length,
        syncedPlanCount: totalPlans,
        syncedFormationCount: totalFormations,
        lastSummary: summaryText,
        errorMessage: null,
        unauthorizedDomain: null
      });

      if (!opts?.silent) {
        showToast(
          `☁️ Đồng bộ 2 nền tảng thành công! ${summaryText} (${result.merged.images.length} ảnh · ${totalFormations} sơ đồ tự vẽ).`
        );
      }
      return true;
    } catch (err: any) {
      const isUnauthorized =
        err?.code === 'auth/unauthorized-domain' ||
        (typeof err?.message === 'string' && err.message.toLowerCase().includes('unauthorized-domain'));
      const currentDomain =
        typeof window !== 'undefined' ? window.location.hostname : 'pe-smart-planner.vercel.app';

      const msg = isUnauthorized
        ? `Tên miền "${currentDomain}" chưa được thêm vào Authorized Domains của Firebase.`
        : err?.message || 'Đồng bộ Google Drive chưa thành công. Vui lòng thử lại.';

      if (!isUnauthorized) {
        console.warn('Cloud Auto-Sync notice:', err?.code || msg);
      }

      setCloudSyncStatus((prev) => ({
        ...prev,
        phase: 'error',
        errorMessage: msg,
        unauthorizedDomain: isUnauthorized ? currentDomain : null
      }));

      if (!opts?.silent) {
        showToast(`⚠️ ${msg}`);
      }
      return false;
    } finally {
      isCloudSyncingRef.current = false;
    }
  };

  const handleToggleCloudAutoSync = (nextEnabled: boolean) => {
    setCloudAutoSyncEnabled(nextEnabled);
    setCloudAutoSyncPref(nextEnabled);
    if (!nextEnabled) {
      showToast('Đã tạm dừng tự động đồng bộ nền Google Drive.');
    } else {
      showToast('☁️ Đã bật chế độ Tự động đồng bộ 2 nền tảng mỗi khi sửa ảnh hoặc giáo án!');
    }
  };

  const handleDisconnectCloudSync = async () => {
    try {
      const authMod = googleAuthModRef.current || (await import('./services/googleAuth'));
      googleAuthModRef.current = authMod;
      await authMod.logoutGoogle();
    } catch {
      // ignore sign-out error
    }
    setCloudGoogleUser(null);
    setCloudSessionConsented(false);
    setCloudAutoSyncEnabled(false);
    setCloudAutoSyncPref(false);
    setCloudSyncStatus({
      phase: 'idle',
      lastSyncedAt: null,
      syncedImageCount: 0,
      syncedPlanCount: 0,
      lastSummary: '',
      errorMessage: null,
      unauthorizedDomain: null
    });
    showToast('Đã ngắt kết nối đồng bộ Google Drive.');
  };

  // Debounced automatic background push to Google Drive when Auto-Sync is active in this session
  const cloudAutoPushTimerRef = useRef<number | null>(null);
  useEffect(() => {
    if (!isDbLoadedRef.current) return;
    if (!cloudAutoSyncEnabled || !cloudSessionConsented || !cloudGoogleUser) return;

    if (suppressNextAutoPushRef.current) {
      suppressNextAutoPushRef.current = false;
      return;
    }

    if (cloudAutoPushTimerRef.current !== null) {
      window.clearTimeout(cloudAutoPushTimerRef.current);
    }

    cloudAutoPushTimerRef.current = window.setTimeout(() => {
      cloudAutoPushTimerRef.current = null;
      runTwoWayCloudSync({ silent: true, interactiveSignIn: false }).catch(() => {});
    }, 4500);

    return () => {
      if (cloudAutoPushTimerRef.current !== null) {
        window.clearTimeout(cloudAutoPushTimerRef.current);
      }
    };
  }, [
    cloudAutoSyncEnabled,
    cloudSessionConsented,
    cloudGoogleUser?.uid,
    images,
    allMasterPlans,
    planVersionStore,
    userCustomTemplates,
    scenarios,
    schoolSettings,
    sgkOverridesNonce,
    customFormationsNonce
  ]);

  // Allow any child modal (e.g., SelectFormationModal) to trigger immediate 2-way Cloud Sync
  const runTwoWayCloudSyncRef = useRef(runTwoWayCloudSync);
  runTwoWayCloudSyncRef.current = runTwoWayCloudSync;
  useEffect(() => {
    const onTriggerCloudSync = () => {
      runTwoWayCloudSyncRef.current({
        silent: false,
        interactiveSignIn: true,
        enableAutoSyncAfter: true,
        forcePushWorkspace: true
      }).catch(() => {});
    };
    window.addEventListener(TRIGGER_CLOUD_SYNC_EVENT, onTriggerCloudSync);
    return () => window.removeEventListener(TRIGGER_CLOUD_SYNC_EVENT, onTriggerCloudSync);
  }, []);

  // Automatic background pull when returning to tab (switching AI Studio <-> Vercel <-> Mobile)
  useEffect(() => {
    if (!cloudAutoSyncEnabled || !cloudSessionConsented || !cloudGoogleUser) return;

    const handleVisibilityOrFocus = async () => {
      if (document.visibilityState === 'hidden') return;
      const now = Date.now();
      if (now - lastFocusCheckRef.current < 45000) return;
      if (isCloudSyncingRef.current) return;
      lastFocusCheckRef.current = now;

      try {
        const hasNewer = await checkCloudHasNewerUpdate(lastCloudSyncedAtRef.current);
        if (hasNewer) {
          await runTwoWayCloudSync({ silent: true, interactiveSignIn: false });
        }
      } catch {
        // silent background check
      }
    };

    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    return () => {
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, [cloudAutoSyncEnabled, cloudSessionConsented, cloudGoogleUser?.uid]);

  // Helper: sync a plan into allMasterPlans safely by both week-specific and generic key
  const upsertMasterPlanInDictionary = (plan: MasterPlanItem) => {
    const normalized = normalizeMasterPlan(plan);
    const shortKey = `k${normalized.grade}_t${normalized.lessonNum}`;
    const weekKey = `${shortKey}_w${normalized.week}`;
    setAllMasterPlans((prev) => ({
      ...prev,
      [shortKey]: normalized,
      [weekKey]: normalized
    }));
  };

  // Synchronized Plan Updater: updates allMasterPlans reactively
  const handleUpdateSingleMasterPlan = (key: string, updatedPlan: MasterPlanItem) => {
    const normalized = normalizeMasterPlan(updatedPlan);
    setAllMasterPlans((prev) => ({
      ...prev,
      [key]: normalized,
      [`k${normalized.grade}_t${normalized.lessonNum}_w${normalized.week}`]: normalized
    }));

    if (
      currentMasterPlan.id === normalized.id ||
      (currentMasterPlan.lessonNum === normalized.lessonNum &&
        currentMasterPlan.grade === normalized.grade &&
        currentMasterPlan.week === normalized.week)
    ) {
      skipNextAutoDraftRef.current = true;
      setCurrentMasterPlan(normalized);
      setLessonRows(JSON.parse(JSON.stringify(normalized.rows)));
    }
  };

  // Sync weeklyLibraryMeta & account createdWeeks silently whenever plans are generated/edited/saved
  const updateLibraryMetaForPlans = (
    plansToTrack: MasterPlanItem[],
    actionKind: WeekLibraryActionKind
  ) => {
    if (!plansToTrack || plansToTrack.length === 0) return;
    const gradesByWeek = new Map<number, { grades: Set<GradeLevel>; title: string }>();
    plansToTrack.forEach((p) => {
      const w = Number(p.week);
      const g = Number(p.grade) as GradeLevel;
      if (!Number.isInteger(w) || w < 1 || w > 35 || g < 1 || g > 5) return;
      const entry = gradesByWeek.get(w) || { grades: new Set<GradeLevel>(), title: p.title || '' };
      entry.grades.add(g);
      if (!entry.title && p.title) entry.title = p.title;
      gradesByWeek.set(w, entry);
    });

    if (gradesByWeek.size === 0) return;

    let nextMeta = weeklyLibraryMetaRef.current;
    gradesByWeek.forEach((info, w) => {
      const gradeArr = Array.from(info.grades);
      nextMeta = markWeekInLibraryMeta(nextMeta, w, gradeArr, actionKind);
      if (authUser) {
        const acctKey = `u_${authUser.id}_w${w}`;
        if (!recordedAccountWeeksRef.current.has(acctKey)) {
          recordedAccountWeeksRef.current.add(acctKey);
          recordCreatedWeek({
            week: w,
            gradeLabel: gradeArr.length >= 4 ? '5 Khối (K1–K5)' : `Khối ${gradeArr.join(', ')}`,
            title: info.title || `Giáo án Tuần ${w}`,
            source: actionKind === 'official' ? 'weekly_library_official' : 'auto_save'
          }).catch(() => {
            recordedAccountWeeksRef.current.delete(acctKey);
          });
        }
      }
    });

    weeklyLibraryMetaRef.current = nextMeta;
    setWeeklyLibraryMeta(nextMeta);
    saveWeeklyLibraryMetaDB(nextMeta).catch(() => {});
  };

  // Immediate auto-save for generated/applied plans in Tab 5 (also tracks into Weekly Library!)
  const handleAutoSaveGeneratedPlan = (
    rawPlan: MasterPlanItem,
    actionKind: WeekLibraryActionKind = 'generated'
  ) => {
    if (!isDbLoadedRef.current || isSubscriptionExpired) return;
    const normalized = normalizeMasterPlan(rawPlan);
    const res = upsertDraftVersion(planVersionStoreRef.current, normalized, 'tab-generator', null);
    if (res.changed) {
      planVersionStoreRef.current = res.store;
      setPlanVersionStore(res.store);
      savePlanVersionStoreDB(res.store).catch(() => {});
    }
    const shortKey = `k${normalized.grade}_t${normalized.lessonNum}`;
    const weekKey = `${shortKey}_w${normalized.week}`;
    setAllMasterPlans((prev) => ({
      ...prev,
      [shortKey]: normalized,
      [weekKey]: normalized
    }));
    if (
      Number(normalized.week) === Number(week) &&
      Number(normalized.grade) === Number(grade) &&
      Number(normalized.lessonNum) === Number(lessonNum)
    ) {
      setCurrentMasterPlan(normalized);
      setAppStateDB('master_plan', normalized).catch(() => {});
      setAppStateDB('current_lesson_rows', normalized.rows).catch(() => {});
    }
    updateLibraryMetaForPlans([normalized], actionKind);
  };

  // Auto-save draft helper for single or multiple plans (never triggers destructive Tab 6 reset)
  const handleAutoSaveDraftPlans = (
    plansToSave: MasterPlanItem[],
    sourceTab: 'tab-generator' | 'tab-export'
  ) => {
    if (!isDbLoadedRef.current || isSubscriptionExpired || plansToSave.length === 0) return;
    let updatedStore = planVersionStoreRef.current;
    let anyChanged = false;
    const dictUpdates: Record<string, MasterPlanItem> = {};

    plansToSave.forEach((rawPlan) => {
      const normalized = normalizeMasterPlan(rawPlan);
      const res = upsertDraftVersion(updatedStore, normalized, sourceTab, null);
      if (res.changed) {
        updatedStore = res.store;
        anyChanged = true;
      }
      const shortKey = `k${normalized.grade}_t${normalized.lessonNum}`;
      dictUpdates[shortKey] = normalized;
      dictUpdates[`${shortKey}_w${normalized.week}`] = normalized;
    });

    if (anyChanged) {
      planVersionStoreRef.current = updatedStore;
      setPlanVersionStore(updatedStore);
    }
    setAllMasterPlans((prev) => ({ ...prev, ...dictUpdates }));
    updateLibraryMetaForPlans(plansToSave, sourceTab === 'tab-export' ? 'edited' : 'generated');
  };

  const handleSaveOfficialVersion = (
    plan: MasterPlanItem,
    sourceTab: 'tab-generator' | 'tab-export',
    customLabel?: string,
    markAsBest?: boolean,
    baselinePlan?: MasterPlanItem | null,
    forceNewVersion?: boolean
  ): LessonPlanVersion => {
    const res = commitOfficialVersion(planVersionStoreRef.current, plan, sourceTab, {
      customLabel,
      markAsBest,
      baselinePlan,
      forceNewVersion: forceNewVersion ?? Boolean(customLabel)
    });
    planVersionStoreRef.current = res.store;
    setPlanVersionStore(res.store);
    savePlanVersionStoreDB(res.store).catch(() => {});

    const snap = normalizeMasterPlan(res.savedVersion.snapshot);
    const shortKey = `k${snap.grade}_t${snap.lessonNum}`;
    const weekKey = `${shortKey}_w${snap.week}`;
    setAllMasterPlans((prev) => ({ ...prev, [shortKey]: snap, [weekKey]: snap }));

    if (
      Number(snap.week) === Number(week) &&
      Number(snap.grade) === Number(grade) &&
      Number(snap.lessonNum) === Number(lessonNum)
    ) {
      skipNextAutoDraftRef.current = true;
      setCurrentMasterPlan(snap);
      setLessonRows(JSON.parse(JSON.stringify(snap.rows)));
      setTitle(snap.title);
      setTopic(snap.topic);
      setAppStateDB('master_plan', snap).catch(() => {});
      setAppStateDB('current_lesson_rows', snap.rows).catch(() => {});
    }

    updateLibraryMetaForPlans([snap], 'official');
    setVersionRefreshNonce((n) => n + 1);
    showToast(
      `💾 Đã lưu "${res.savedVersion.label}" (Phiên bản #${res.savedVersion.versionNumber}) vào Thư viện!`
    );
    return res.savedVersion;
  };

  const handleSaveMultipleOfficialVersions = (
    plans: MasterPlanItem[],
    sourceTab: 'tab-export'
  ) => {
    let nextStore = planVersionStoreRef.current;
    const dictUpdates: Record<string, MasterPlanItem> = {};
    plans.forEach((p) => {
      const res = commitOfficialVersion(nextStore, p, sourceTab, { forceNewVersion: false });
      nextStore = res.store;
      const snap = normalizeMasterPlan(res.savedVersion.snapshot);
      dictUpdates[`k${snap.grade}_t${snap.lessonNum}`] = snap;
      dictUpdates[`k${snap.grade}_t${snap.lessonNum}_w${snap.week}`] = snap;
    });
    planVersionStoreRef.current = nextStore;
    setPlanVersionStore(nextStore);
    savePlanVersionStoreDB(nextStore).catch(() => {});
    setAllMasterPlans((prev) => ({ ...prev, ...dictUpdates }));

    // If current Tab 5 lesson is among these plans, keep it synced silently without wiping Tab 6
    const matchingTab5 = plans.find(
      (p) => Number(p.grade) === Number(grade) && Number(p.lessonNum) === Number(lessonNum) && Number(p.week) === Number(week)
    );
    if (matchingTab5) {
      const normalizedMatch = normalizeMasterPlan(matchingTab5);
      skipNextAutoDraftRef.current = true;
      setCurrentMasterPlan(normalizedMatch);
      setLessonRows(JSON.parse(JSON.stringify(normalizedMatch.rows)));
      setTitle(normalizedMatch.title);
      setTopic(normalizedMatch.topic);
      setAppStateDB('master_plan', normalizedMatch).catch(() => {});
      setAppStateDB('current_lesson_rows', normalizedMatch.rows).catch(() => {});
    }
    updateLibraryMetaForPlans(plans, 'official');
    setVersionRefreshNonce((n) => n + 1);
  };

  const handleLoadPlanVersion = (planKey: string, versionId: string) => {
    const res = activateVersionInStore(planVersionStoreRef.current, planKey, versionId);
    if (!res.version) return;
    planVersionStoreRef.current = res.store;
    setPlanVersionStore(res.store);
    savePlanVersionStoreDB(res.store).catch(() => {});

    const snap = normalizeMasterPlan(res.version.snapshot);
    const needsSnapInteg =
      snap.week >= 1 &&
      snap.week <= 35 &&
      (hasExplicitOfficialIntegration(snap.grade, snap.week, snap.lessonNum, snap.title)
        ? !hasActivityIntegrationMarkers(snap.rows)
        : hasStaleFallbackIntegrationMarkers(snap.rows));
    const snapRowsWithInteg = needsSnapInteg
      ? applyOfficialIntegrationsToLessonRows(snap.rows, snap.grade, snap.week, snap.lessonNum, snap.title)
      : snap.rows;
    snap.rows = enforceStrict3ColumnSeparation(
      ensureWeeklyFitnessRowInRows(snapRowsWithInteg, snap.grade, snap.title, snap.topic, snap.week, snap.lessonNum),
      snap.grade,
      snap.title
    );
    upsertMasterPlanInDictionary(snap);

    if (
      Number(snap.week) === Number(week) &&
      Number(snap.grade) === Number(grade) &&
      Number(snap.lessonNum) === Number(lessonNum)
    ) {
      skipNextAutoDraftRef.current = true;
      setCurrentMasterPlan(snap);
      setLessonRows(JSON.parse(JSON.stringify(snap.rows)));
      setTitle(snap.title);
      setTopic(snap.topic);
    }

    setVersionRefreshNonce((n) => n + 1);
    showToast(`📂 Đã tải lại Phiên bản #${res.version.versionNumber}: "${res.version.label}"!`);
  };

  const handleToggleBestVersion = (planKey: string, versionId: string) => {
    const nextStore = toggleBestVersionInStore(planVersionStoreRef.current, planKey, versionId);
    planVersionStoreRef.current = nextStore;
    setPlanVersionStore(nextStore);
    savePlanVersionStoreDB(nextStore).catch(() => {});
    showToast('⭐ Đã cập nhật trạng thái Phiên bản hoàn hảo nhất!');
  };

  const handleDeletePlanVersion = (planKey: string, versionId: string) => {
    const nextStore = deleteVersionFromStore(planVersionStoreRef.current, planKey, versionId);
    planVersionStoreRef.current = nextStore;
    setPlanVersionStore(nextStore);
    savePlanVersionStoreDB(nextStore).catch(() => {});
    showToast('🗑️ Đã xóa phiên bản cũ khỏi lịch sử.');
  };

  const handlePrunePlanVersions = (targetPlanKey?: string, keepCount: number = 3) => {
    if (isAccessLocked) {
      requireAuth('Dọn các phiên bản cũ để tiết kiệm dung lượng');
      return;
    }
    const res = pruneVersionsKeepLatest(planVersionStoreRef.current, keepCount, targetPlanKey);
    if (res.removedCount === 0) {
      showToast(`✅ Dữ liệu đã gọn nhẹ — mỗi tiết hiện đều đang có ≤ ${keepCount} phiên bản gần nhất!`);
      return;
    }
    planVersionStoreRef.current = res.store;
    setPlanVersionStore(res.store);
    savePlanVersionStoreDB(res.store).catch(() => {});
    setVersionRefreshNonce((n) => n + 1);
    const scopeText = targetPlanKey ? 'tiết giáo án này' : `${res.affectedPlansCount} tiết giáo án`;
    showToast(
      `🧹 Đã xóa ${res.removedCount} phiên bản cũ của ${scopeText} (chỉ giữ ${keepCount} bản gần nhất/tiết) · Tiết kiệm ~${formatBytesApproxVi(res.freedBytesApprox)}!`
    );
  };

  const handlePruneVersionsForBooster = useCallback(() => {
    const res = pruneVersionsKeepLatest(planVersionStoreRef.current, 2);
    if (res.removedCount > 0) {
      planVersionStoreRef.current = res.store;
      setPlanVersionStore(res.store);
      savePlanVersionStoreDB(res.store).catch(() => {});
      setVersionRefreshNonce((n) => n + 1);
    }
    return {
      removedCount: res.removedCount,
      freedBytesApprox: res.freedBytesApprox
    };
  }, []);

  useEffect(() => {
    if (!isDbLoadedRef.current) return;
    let cancelIdle: (() => void) | null = null;
    const t = window.setTimeout(() => {
      cancelIdle = scheduleIdleTask(() => {
        setAppStateDB('current_lesson_rows', lessonRows);
      }, 1200);
    }, 950);
    return () => {
      window.clearTimeout(t);
      cancelIdle?.();
    };
  }, [lessonRows]);

  // Context switching in Tab 5 & Tab 6: always keep (week <-> lessonNum PPCT) strictly synced
  const handleChangeGeneratorContext = (
    rawNextWeek: number,
    rawNextGrade: number,
    rawNextLessonNum?: number
  ) => {
    const safeNextGrade: GradeLevel = ([1, 2, 3, 4, 5].includes(Number(rawNextGrade))
      ? Number(rawNextGrade)
      : 1) as GradeLevel;
    const safeNextWeek = Math.min(35, Math.max(1, Math.round(rawNextWeek || 1)));
    const expectedP1 = (safeNextWeek - 1) * 2 + 1;
    const expectedP2 = (safeNextWeek - 1) * 2 + 2;

    // If caller changed lessonNum directly outside current week's pair without changing week, jump week to match;
    // otherwise snap lessonNum strictly to the target week's PPCT pair [2w-1, 2w].
    let nextWeek = safeNextWeek;
    let nextLessonNum: number;
    if (
      typeof rawNextLessonNum === 'number' &&
      rawNextLessonNum >= 1 &&
      rawNextLessonNum <= 70 &&
      rawNextWeek === week &&
      rawNextLessonNum !== lessonNum &&
      rawNextLessonNum !== expectedP1 &&
      rawNextLessonNum !== expectedP2
    ) {
      nextLessonNum = Math.round(rawNextLessonNum);
      nextWeek = resolveWeekForPpctPeriod(nextLessonNum);
    } else {
      nextLessonNum = resolvePpctPeriodForWeek(safeNextGrade, safeNextWeek, rawNextLessonNum ?? lessonNum);
    }
    const nextGrade = safeNextGrade;

    const targetKey = getPlanVersionKey(nextWeek, nextGrade, nextLessonNum);
    if (loadedPlanKeyRef.current !== targetKey) {
      // Flush current active plan draft before switching context
      const currentPlanSnapshot: MasterPlanItem = normalizeMasterPlan({
        ...currentMasterPlan,
        id: `plan_k${grade}_t${lessonNum}_w${week}`,
        grade: grade as GradeLevel,
        week,
        lessonNum,
        topic,
        title,
        rows: JSON.parse(JSON.stringify(lessonRows))
      });
      handleAutoSaveDraftPlans([currentPlanSnapshot], 'tab-generator');
    }

    loadedPlanKeyRef.current = targetKey;
    skipNextAutoDraftRef.current = true;
    setWeek(nextWeek);
    setGrade(nextGrade);
    setLessonNum(nextLessonNum);

    const ppctPeriod = getPpctPeriodItem(nextGrade as GradeLevel, nextLessonNum);
    const ppct = getGradePpctInfo(nextGrade as GradeLevel, nextWeek);
    const expectedPpctTitle = ppctPeriod?.lessonTitle || '';
    const isPdfIntegratedGrade = nextGrade === 1 || nextGrade === 3 || nextGrade === 5;
    const normTitle = (s: string) =>
      cleanLessonTitleForHeader(s || '')
        .toLowerCase()
        .replace(/[^a-z0-9àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệđìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵ]/gi, ' ')
        .replace(/\s+/g, ' ')
        .trim();
    const isDraftStaleAgainstPpct = (snapTitle: string): boolean => {
      if (!isPdfIntegratedGrade || !expectedPpctTitle) return false;
      const a = normTitle(snapTitle);
      const b = normTitle(expectedPpctTitle);
      if (!a || !b) return false;
      return a !== b && !a.includes(b.slice(0, 14)) && !b.includes(a.slice(0, 14));
    };

    const existingVer = getPreferredVersionForPlan(
      planVersionStoreRef.current,
      nextWeek,
      nextGrade,
      nextLessonNum
    );
    if (existingVer?.snapshot) {
      const snap = normalizeMasterPlan(existingVer.snapshot);
      const isUnpinnedDraft = existingVer.status === 'draft' && !existingVer.isStarredBest;
      if (!(isUnpinnedDraft && isDraftStaleAgainstPpct(snap.title))) {
        const officialInteg = buildMasterPlanIntegrationsFromAddress(nextGrade, nextWeek, nextLessonNum, snap.title);
        const shouldRefreshInteg =
          !snap.integrations?.addressLabel ||
          !snap.integrations?.addressContent ||
          (isUnpinnedDraft && isPdfIntegratedGrade && snap.integrations.addressContent !== officialInteg.addressContent);
        if (shouldRefreshInteg) {
          snap.integrations = { ...officialInteg };
        }
        const cleanedSnapRows = stripFabricatedGameRows(snap.rows);
        const hydratedRows = enforceStrict3ColumnSeparation(
          ensureWeeklyFitnessRowInRows(
            hasActivityIntegrationMarkers(cleanedSnapRows) && !shouldRefreshInteg
              ? cleanedSnapRows
              : applyOfficialIntegrationsToLessonRows(cleanedSnapRows, nextGrade, nextWeek, nextLessonNum, snap.title),
            nextGrade,
            snap.title,
            snap.topic,
            nextWeek,
            nextLessonNum
          ),
          nextGrade,
          snap.title
        );
        snap.rows = hydratedRows;
        setCurrentMasterPlan(snap);
        setTopic(snap.topic);
        setTitle(snap.title);
        setLessonRows(JSON.parse(JSON.stringify(hydratedRows)));
        showToast(
          `📂 Đã mở phiên bản chỉnh sửa gần nhất (#${existingVer.versionNumber}) cho Tuần ${nextWeek} · Khối ${nextGrade} · Tiết ${nextLessonNum}!`
        );
        return;
      }
    }

    const weekSpecific = allMasterPlans[`k${nextGrade}_t${nextLessonNum}_w${nextWeek}`];
    if (weekSpecific) {
      const snap = normalizeMasterPlan(weekSpecific);
      if (!isDraftStaleAgainstPpct(snap.title)) {
        const officialInteg = buildMasterPlanIntegrationsFromAddress(nextGrade, nextWeek, nextLessonNum, snap.title);
        if (!snap.integrations?.addressLabel || !snap.integrations?.addressContent) {
          snap.integrations = { ...officialInteg, ...(snap.integrations || {}), ...officialInteg };
        }
        const cleanedSnapRows = stripFabricatedGameRows(snap.rows);
        const hydratedRows = enforceStrict3ColumnSeparation(
          ensureWeeklyFitnessRowInRows(
            hasActivityIntegrationMarkers(cleanedSnapRows)
              ? cleanedSnapRows
              : applyOfficialIntegrationsToLessonRows(cleanedSnapRows, nextGrade, nextWeek, nextLessonNum, snap.title),
            nextGrade,
            snap.title,
            snap.topic,
            nextWeek,
            nextLessonNum
          ),
          nextGrade,
          snap.title
        );
        snap.rows = hydratedRows;
        setCurrentMasterPlan(snap);
        setTopic(snap.topic);
        setTitle(snap.title);
        setLessonRows(JSON.parse(JSON.stringify(hydratedRows)));
        return;
      }
    }

    const isSecondPeriod = ppct.periods[1] === nextLessonNum;
    const nextTopic = ppctPeriod?.topic || (isSecondPeriod ? ppct.period2Topic : ppct.period1Topic) || ppct.defaultTopic;
    const nextTitle =
      ppctPeriod?.lessonTitle ||
      (isSecondPeriod ? ppct.period2Title : ppct.period1Title) ||
      `${ppct.defaultTitle} (${isSecondPeriod ? 'Tiết 2' : 'Tiết 1'})`;
    const freshRows = createBalancedGranularLessonRows(nextGrade, nextTitle, images, undefined, undefined, nextWeek, nextLessonNum);
    const officialInteg = buildMasterPlanIntegrationsFromAddress(nextGrade, nextWeek, nextLessonNum, nextTitle);
    setCurrentMasterPlan((prev) =>
      normalizeMasterPlan({
        ...prev,
        id: `plan_k${nextGrade}_t${nextLessonNum}_w${nextWeek}`,
        grade: nextGrade as GradeLevel,
        week: nextWeek,
        lessonNum: nextLessonNum,
        topic: nextTopic,
        title: nextTitle,
        integrations: officialInteg,
        rows: freshRows
      })
    );
    setTopic(nextTopic);
    setTitle(nextTitle);
    setLessonRows(freshRows);
  };

  // Debounced auto-save draft for Tab 5 edits (NEVER overwrites a different week/grade/lesson slot!)
  useEffect(() => {
    if (!isDbLoadedRef.current || isSubscriptionExpired) return;
    if (!lessonRows || lessonRows.length === 0) return;

    const currentKey = getPlanVersionKey(week, grade, lessonNum);
    if (loadedPlanKeyRef.current !== currentKey) {
      // Context changed via direct state update without handleChangeGeneratorContext: check stored version first!
      loadedPlanKeyRef.current = currentKey;
      const existingVer = getPreferredVersionForPlan(planVersionStoreRef.current, week, grade, lessonNum);
      if (existingVer?.snapshot) {
        skipNextAutoDraftRef.current = true;
        const snap = normalizeMasterPlan(existingVer.snapshot);
        const cleanedSnapRows = stripFabricatedGameRows(snap.rows);
        const needsSnapInteg =
          snap.week >= 1 &&
          snap.week <= 35 &&
          (hasExplicitOfficialIntegration(snap.grade, snap.week, snap.lessonNum, snap.title)
            ? !hasActivityIntegrationMarkers(cleanedSnapRows)
            : hasStaleFallbackIntegrationMarkers(cleanedSnapRows));
        const snapRowsWithInteg = needsSnapInteg
          ? applyOfficialIntegrationsToLessonRows(cleanedSnapRows, snap.grade, snap.week, snap.lessonNum, snap.title)
          : cleanedSnapRows;
        snap.rows = enforceStrict3ColumnSeparation(
          ensureWeeklyFitnessRowInRows(snapRowsWithInteg, snap.grade, snap.title, snap.topic, snap.week, snap.lessonNum),
          snap.grade,
          snap.title
        );
        setCurrentMasterPlan(snap);
        setTopic(snap.topic);
        setTitle(snap.title);
        setLessonRows(JSON.parse(JSON.stringify(snap.rows)));
        return;
      }
    }

    if (skipNextAutoDraftRef.current) {
      skipNextAutoDraftRef.current = false;
      return;
    }

    const timer = setTimeout(() => {
      const sameContext =
        Number(currentMasterPlan.grade) === Number(grade) &&
        Number(currentMasterPlan.week) === Number(week);
      const resolvedIntegrations =
        sameContext && currentMasterPlan.integrations?.addressLabel && currentMasterPlan.integrations?.addressContent
          ? currentMasterPlan.integrations
          : buildMasterPlanIntegrationsFromAddress(grade, week, lessonNum, title);
      const syncedPlan: MasterPlanItem = normalizeMasterPlan({
        ...currentMasterPlan,
        id: `plan_k${grade}_t${lessonNum}_w${week}`,
        grade: grade as GradeLevel,
        week,
        lessonNum,
        topic,
        title,
        integrations: resolvedIntegrations,
        rows: JSON.parse(JSON.stringify(lessonRows))
      });
      setCurrentMasterPlan(syncedPlan);
      handleAutoSaveDraftPlans([syncedPlan], 'tab-generator');
    }, 900);

    return () => clearTimeout(timer);
  }, [lessonRows, week, grade, lessonNum, topic, title, isSubscriptionExpired]);

  // Flush draft immediately when closing/reloading browser tab
  useEffect(() => {
    const handleBeforeUnload = () => {
      if (!isDbLoadedRef.current || isSubscriptionExpired || !lessonRows || lessonRows.length === 0) return;
      const currentKey = getPlanVersionKey(week, grade, lessonNum);
      if (loadedPlanKeyRef.current !== currentKey) return;
      const syncedPlan: MasterPlanItem = normalizeMasterPlan({
        ...currentMasterPlan,
        id: `plan_k${grade}_t${lessonNum}_w${week}`,
        grade: grade as GradeLevel,
        week,
        lessonNum,
        topic,
        title,
        rows: lessonRows
      });
      const res = upsertDraftVersion(planVersionStoreRef.current, syncedPlan, 'tab-generator', null);
      if (res.changed) {
        savePlanVersionStoreDB(res.store).catch(() => {});
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [lessonRows, week, grade, lessonNum, topic, title, currentMasterPlan, isSubscriptionExpired]);

  // Shared resolvers + Weekly Library handlers (stable useCallback via refs so child useMemo never thrashes)
  const resolveWeekPlansForGradeApp = useCallback((targetW: number, targetGrade: GradeLevel): ResolvedWeekBundle => {
    return resolveWeekPlansForGradeShared(targetW, targetGrade, {
      planVersionStore: planVersionStoreRef.current,
      allMasterPlans: allMasterPlansRef.current,
      images: imagesRef.current,
      schoolSettings: schoolSettingsRef.current
    });
  }, []);

  const resolveFullWeekPlansApp = useCallback(
    (targetW: number, grades: GradeLevel[] = [1, 2, 3, 4, 5]): ResolvedWeekBundle => {
      return resolveFullWeekPlansShared(
        targetW,
        {
          planVersionStore: planVersionStoreRef.current,
          allMasterPlans: allMasterPlansRef.current,
          images: imagesRef.current,
          schoolSettings: schoolSettingsRef.current
        },
        grades
      );
    },
    []
  );

  const resolveWeekPlansForBatchApp = useCallback(
    (targetW: number, grades: GradeLevel[]): MasterPlanItem[] => {
      return resolveFullWeekPlansApp(targetW, grades).plans;
    },
    [resolveFullWeekPlansApp]
  );

  // Batch-save multiple grade plans (3 khối / 5 khối) from Tab 5 simultaneously into Version Store, Master Dictionary & Weekly Library
  const handleBatchSavePlansFromGenerator = (
    plans: MasterPlanItem[],
    actionKind: WeekLibraryActionKind = 'edited'
  ) => {
    if (!plans || plans.length === 0) return;
    let nextStore = planVersionStoreRef.current;
    const dictUpdates: Record<string, MasterPlanItem> = {};
    const normalizedPlans: MasterPlanItem[] = [];

    plans.forEach((p) => {
      const normalized = normalizeMasterPlan(p);
      normalizedPlans.push(normalized);
      const res = commitOfficialVersion(nextStore, normalized, 'tab-generator', {
        forceNewVersion: false
      });
      nextStore = res.store;
      const snap = normalizeMasterPlan(res.savedVersion.snapshot);
      dictUpdates[`k${snap.grade}_t${snap.lessonNum}`] = snap;
      dictUpdates[`k${snap.grade}_t${snap.lessonNum}_w${snap.week}`] = snap;
    });

    planVersionStoreRef.current = nextStore;
    setPlanVersionStore(nextStore);
    savePlanVersionStoreDB(nextStore).catch(() => {});

    allMasterPlansRef.current = { ...allMasterPlansRef.current, ...dictUpdates };
    setAllMasterPlans(allMasterPlansRef.current);
    setAppStateDB('gdtc_all_master_plans', allMasterPlansRef.current).catch(() => {});

    // Keep currently inspected Tab 5 single lesson synced if it is part of the saved batch
    const matchingCurrent = normalizedPlans.find(
      (p) =>
        Number(p.week) === Number(week) &&
        Number(p.grade) === Number(grade) &&
        Number(p.lessonNum) === Number(lessonNum)
    );
    if (matchingCurrent) {
      skipNextAutoDraftRef.current = true;
      setCurrentMasterPlan(matchingCurrent);
      setTopic(matchingCurrent.topic);
      setTitle(matchingCurrent.title);
      setLessonRows(JSON.parse(JSON.stringify(matchingCurrent.rows)));
    }

    updateLibraryMetaForPlans(normalizedPlans, actionKind);
    setVersionRefreshNonce((n) => n + 1);
  };

  const savedLibraryWeeksCount = React.useMemo(() => {
    const catalog = buildWeeklyLibraryCatalog({
      selectedGrade: safeGradeLevel,
      planVersionStore,
      allMasterPlans,
      weeklyLibraryMeta,
      userCreatedWeeks: authUser?.createdWeeks || [],
      userDownloadedWeeks: authUser?.downloadedWeeks || []
    });
    return catalog.filter((item) => item.isSavedInLibrary).length;
  }, [
    safeGradeLevel,
    planVersionStore,
    allMasterPlans,
    weeklyLibraryMeta,
    authUser?.createdWeeks,
    authUser?.downloadedWeeks
  ]);

  const handleOpenWeekFromLibrary = (
    targetWeek: number,
    targetGrade: GradeLevel,
    targetTab: 'tab-generator' | 'tab-export' = 'tab-export',
    targetLessonNum?: number
  ) => {
    const ppct = getGradePpctInfo(targetGrade, targetWeek);
    const resolvedLessonNum = targetLessonNum || ppct.periods[0];
    const resolvedPlan = resolveWeekSlotPlanShared(
      targetGrade,
      resolvedLessonNum,
      `k${targetGrade}_t15`,
      {
        week: targetWeek,
        planVersionStore: planVersionStoreRef.current,
        allMasterPlans: allMasterPlansRef.current,
        images: imagesRef.current,
        schoolSettings: schoolSettingsRef.current
      }
    );

    loadedPlanKeyRef.current = getPlanVersionKey(targetWeek, targetGrade, resolvedLessonNum);
    skipNextAutoDraftRef.current = true;
    setWeek(targetWeek);
    setGrade(targetGrade);
    setLessonNum(resolvedLessonNum);
    setTopic(resolvedPlan.topic);
    setTitle(resolvedPlan.title);
    setCurrentMasterPlan(resolvedPlan);
    setLessonRows(JSON.parse(JSON.stringify(resolvedPlan.rows)));
    setVersionRefreshNonce((n) => n + 1);
    setActiveTab(targetTab);
    showToast(
      `📂 Đã mở giáo án Tuần ${targetWeek} · Khối ${targetGrade} (giữ nguyên toàn bộ nội dung đã lưu)!`
    );
  };

  const handleDeleteSavedWeek = (targetWeek: number, targetGrade?: GradeLevel) => {
    const { nextStore, nextAllMasterPlans, nextMeta, removedCount } = deleteSavedWeekFromStores({
      store: planVersionStoreRef.current,
      allMasterPlans: allMasterPlansRef.current,
      weeklyLibraryMeta: weeklyLibraryMetaRef.current,
      week: targetWeek,
      grade: targetGrade
    });

    planVersionStoreRef.current = nextStore;
    setPlanVersionStore(nextStore);
    savePlanVersionStoreDB(nextStore).catch(() => {});

    allMasterPlansRef.current = nextAllMasterPlans;
    setAllMasterPlans(nextAllMasterPlans);
    setAppStateDB('gdtc_all_master_plans', nextAllMasterPlans).catch(() => {});

    weeklyLibraryMetaRef.current = nextMeta;
    setWeeklyLibraryMeta(nextMeta);
    saveWeeklyLibraryMetaDB(nextMeta).catch(() => {});

    if (
      Number(week) === Number(targetWeek) &&
      (!targetGrade || Number(grade) === Number(targetGrade))
    ) {
      const cleanBaseline = resolveWeekSlotPlanShared(
        grade as GradeLevel,
        lessonNum,
        `k${grade}_t15`,
        {
          week: targetWeek,
          planVersionStore: nextStore,
          allMasterPlans: nextAllMasterPlans,
          images: imagesRef.current,
          schoolSettings: schoolSettingsRef.current
        }
      );
      skipNextAutoDraftRef.current = true;
      setCurrentMasterPlan(cleanBaseline);
      setTopic(cleanBaseline.topic);
      setTitle(cleanBaseline.title);
      setLessonRows(JSON.parse(JSON.stringify(cleanBaseline.rows)));
    }

    setVersionRefreshNonce((n) => n + 1);
    showToast(
      removedCount > 0
        ? `🗑️ Đã xóa ${removedCount} bản lưu giáo án Tuần ${targetWeek}${targetGrade ? ` (Khối ${targetGrade})` : ''}.`
        : `Tuần ${targetWeek} đã ở trạng thái mẫu chuẩn ban đầu.`
    );
  };

  const handleTogglePinWeek = (targetWeek: number) => {
    const nextMeta = togglePinWeekInLibraryMeta(weeklyLibraryMetaRef.current, targetWeek);
    weeklyLibraryMetaRef.current = nextMeta;
    setWeeklyLibraryMeta(nextMeta);
    saveWeeklyLibraryMetaDB(nextMeta).catch(() => {});
  };

  const handleRenameWeekNote = (targetWeek: number, note: string) => {
    const nextMeta = renameWeekNoteInLibraryMeta(weeklyLibraryMetaRef.current, targetWeek, note);
    weeklyLibraryMetaRef.current = nextMeta;
    setWeeklyLibraryMeta(nextMeta);
    saveWeeklyLibraryMetaDB(nextMeta).catch(() => {});
    showToast(`📝 Đã cập nhật ghi chú cho Tuần ${targetWeek} trong Thư viện.`);
  };

  const handleImportWeekJsonToLibrary = (
    importedPlans: MasterPlanItem[],
    scheduleRows?: WeeklyMasterScheduleRow[],
    targetWeek?: number
  ) => {
    let nextStore = planVersionStoreRef.current;
    const dictUpdates: Record<string, MasterPlanItem> = {};
    importedPlans.forEach((rawPlan) => {
      const normalized = normalizeMasterPlan(rawPlan);
      const res = upsertDraftVersion(nextStore, normalized, 'tab-generator', null);
      if (res.changed) nextStore = res.store;
      const shortKey = `k${normalized.grade}_t${normalized.lessonNum}`;
      dictUpdates[shortKey] = normalized;
      dictUpdates[`${shortKey}_w${normalized.week}`] = normalized;
    });

    planVersionStoreRef.current = nextStore;
    setPlanVersionStore(nextStore);
    savePlanVersionStoreDB(nextStore).catch(() => {});

    setAllMasterPlans((prev) => {
      const next = { ...prev, ...dictUpdates };
      allMasterPlansRef.current = next;
      setAppStateDB('gdtc_all_master_plans', next).catch(() => {});
      return next;
    });

    const w = targetWeek || importedPlans[0]?.week;
    if (w && Array.isArray(scheduleRows) && scheduleRows.length > 0) {
      setAppStateDB(`gdtc_schedule_w${w}`, scheduleRows).catch(() => {});
      safeLocalStorageSet(`gdtc_schedule_w${w}`, JSON.stringify(scheduleRows));
    }

    updateLibraryMetaForPlans(importedPlans, 'imported');
    setVersionRefreshNonce((n) => n + 1);
  };

  useEffect(() => {
    if (!isDbLoadedRef.current) return;
    const t = window.setTimeout(() => {
      setAppStateDB('active_week', week);
      setAppStateDB('active_grade', grade);
      setAppStateDB('active_lesson_num', lessonNum);
      setAppStateDB('active_topic', topic);
      setAppStateDB('active_title', title);
    }, 350);
    return () => window.clearTimeout(t);
  }, [week, grade, lessonNum, topic, title]);

  const isLandingView = educationLevel === 'primary' && activeTab === 'tab-intro';

  useEffect(() => {
    if (activeTab !== 'tab-intro') {
      lastWorkspaceTabRef.current = activeTab;
    }
  }, [activeTab]);

  useEffect(() => {
    if (educationLevel !== 'primary' || activeTab !== 'tab-intro') {
      lastWorkspaceLevelRef.current = educationLevel;
    }
  }, [educationLevel, activeTab]);

  useEffect(() => {
    if (bannerCollapsed && activeUtilityDrawer === 'banner') {
      setActiveUtilityDrawer(null);
    }
  }, [bannerCollapsed, activeUtilityDrawer]);

  const handleToggleLandingView = () => {
    if (isLandingView) {
      const targetLevel = lastWorkspaceLevelRef.current || 'primary';
      const targetTab = lastWorkspaceTabRef.current || 'tab-generator';
      if (targetLevel !== 'primary') {
        handleChangeEducationLevel(targetLevel);
      }
      handleTabChange(targetTab);
      showToast(bi('Đã mở Không gian Soạn giáo án!', 'Opened PE Lesson Workspace!'));
    } else {
      lastWorkspaceLevelRef.current = educationLevel;
      if (activeTab !== 'tab-intro') {
        lastWorkspaceTabRef.current = activeTab;
      }
      if (educationLevel !== 'primary') {
        handleChangeEducationLevel('primary');
      }
      handleTabChange('tab-intro');
      showToast(bi('Đang xem Trang giới thiệu (Landing Page). Bấm "Vào Ứng Dụng" để quay lại soạn bài.', 'Viewing Landing Page. Click "Open Workspace" anytime to return.'));
    }
  };

  const handleTabChange = (nextTab: string) => {
    if (nextTab === activeTab) {
      setVisualTab(nextTab);
      return;
    }

    // 1. Instant visual feedback on the tapped button (<16ms on mobile & desktop)
    setVisualTab(nextTab);

    // 2. Capture & defer heavy draft persistence so it never freezes the button click frame
    if (activeTab === 'tab-generator' && nextTab !== 'tab-generator' && lessonRows.length > 0) {
      const snapshotRows = lessonRows;
      const snapshotPlan = currentMasterPlan;
      const snapGrade = grade;
      const snapWeek = week;
      const snapLessonNum = lessonNum;
      const snapTopic = topic;
      const snapTitle = title;
      window.setTimeout(() => {
        const key = `k${snapGrade}_t${snapLessonNum}`;
        const sameContext =
          Number(snapshotPlan.grade) === Number(snapGrade) &&
          Number(snapshotPlan.week) === Number(snapWeek);
        const resolvedIntegrations =
          sameContext && snapshotPlan.integrations?.addressLabel && snapshotPlan.integrations?.addressContent
            ? snapshotPlan.integrations
            : buildMasterPlanIntegrationsFromAddress(snapGrade, snapWeek, snapLessonNum, snapTitle);
        const syncedPlan: MasterPlanItem = normalizeMasterPlan({
          ...snapshotPlan,
          id: `plan_${key}_w${snapWeek}`,
          grade: snapGrade as GradeLevel,
          week: snapWeek,
          lessonNum: snapLessonNum,
          topic: snapTopic,
          title: snapTitle,
          integrations: resolvedIntegrations,
          rows: JSON.parse(JSON.stringify(snapshotRows))
        });
        setCurrentMasterPlan(syncedPlan);
        handleAutoSaveDraftPlans([syncedPlan], 'tab-generator');
      }, 0);
    }

    // 3. Switch tab inside React 19 concurrent transition so UI stays responsive while rendering heavy tabs
    startTabTransition(() => {
      if (nextTab === 'tab-generator') {
        const latestVer = getPreferredVersionForPlan(planVersionStoreRef.current, week, grade, lessonNum);
        if (latestVer?.snapshot) {
          const snap = normalizeMasterPlan(latestVer.snapshot);
          const needsTabInteg =
            hasExplicitOfficialIntegration(grade, week, lessonNum, snap.title)
              ? !hasActivityIntegrationMarkers(snap.rows)
              : hasStaleFallbackIntegrationMarkers(snap.rows);
          const baseRows = needsTabInteg
            ? applyOfficialIntegrationsToLessonRows(snap.rows, grade, week, lessonNum, snap.title)
            : snap.rows;
          const hydratedRows = enforceStrict3ColumnSeparation(
            ensureWeeklyFitnessRowInRows(baseRows, grade, snap.title, snap.topic, week, lessonNum),
            grade,
            snap.title
          );
          snap.rows = hydratedRows;
          skipNextAutoDraftRef.current = true;
          setCurrentMasterPlan(snap);
          setLessonRows(JSON.parse(JSON.stringify(hydratedRows)));
          setTitle(snap.title);
          setTopic(snap.topic);
        } else {
          setLessonRows((prev) => {
            const needsPrevInteg =
              hasExplicitOfficialIntegration(grade, week, lessonNum, title)
                ? !hasActivityIntegrationMarkers(prev)
                : hasStaleFallbackIntegrationMarkers(prev);
            return enforceStrict3ColumnSeparation(
              ensureWeeklyFitnessRowInRows(
                needsPrevInteg
                  ? applyOfficialIntegrationsToLessonRows(prev, grade, week, lessonNum, title)
                  : prev,
                grade,
                title,
                topic,
                week,
                lessonNum
              ),
              grade,
              title
            );
          });
        }
      }

      if (nextTab === 'tab-export') {
        setVersionRefreshNonce((n) => n + 1);
      }

      setActiveTab(nextTab);
    });
  };

  const handleSwitchToExportFromGenerator = () => {
    const key = `k${grade}_t${lessonNum}`;
    const sameContext =
      Number(currentMasterPlan.grade) === Number(grade) &&
      Number(currentMasterPlan.week) === Number(week);
    const resolvedIntegrations =
      sameContext && currentMasterPlan.integrations?.addressLabel && currentMasterPlan.integrations?.addressContent
        ? currentMasterPlan.integrations
        : buildMasterPlanIntegrationsFromAddress(grade, week, lessonNum, title);
    const syncedPlan: MasterPlanItem = normalizeMasterPlan({
      ...currentMasterPlan,
      id: `plan_${key}_w${week}`,
      grade: grade as GradeLevel,
      week,
      lessonNum,
      topic,
      title,
      integrations: resolvedIntegrations,
      rows: JSON.parse(JSON.stringify(lessonRows))
    });
    setCurrentMasterPlan(syncedPlan);
    handleAutoSaveDraftPlans([syncedPlan], 'tab-generator');
    setVersionRefreshNonce((n) => n + 1);
    setActiveTab('tab-export');
    showToast(
      isAccessLocked
        ? `Đang mở chế độ Xem trước A4 cho giáo án Tuần ${week} - Khối ${grade} (Tiết ${lessonNum})!`
        : `✅ Đã đồng bộ bản cuối từ Tab 5 sang Tab 6 (Tuần ${week} · Khối ${grade} · Tiết ${lessonNum})!`
    );
  };

  const toastTimerRef = useRef<number | null>(null);
  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage((current) => (current === msg ? null : current));
      toastTimerRef.current = null;
    }, 3400);
  }, []);

  // Dedicated 100% Pure English Primary Lesson Plan state (keeps EN experience completely free of Vietnamese mixing)
  const [englishPrimaryPlan, setEnglishPrimaryPlan] = useState<EnglishLessonPlan>(() =>
    buildEnglishPrimaryLesson(grade || 1, week || 9, lessonNum || 17, images)
  );
  const englishPlanHydratedRef = useRef(false);

  useEffect(() => {
    if (englishPlanHydratedRef.current || images.length === 0) return;
    englishPlanHydratedRef.current = true;
    setEnglishPrimaryPlan((prev) => {
      const hasAnyImage = prev.rows.some((r) => Boolean(r.imageUrl));
      if (hasAnyImage) return prev;
      return buildEnglishPrimaryLesson(prev.grade, prev.week, prev.period, images);
    });
  }, [images]);

  const handleSelectEnglishGradeWeek = useCallback(
    (nextGrade: number, nextWeek: number, nextPeriod: number) => {
      setGrade(nextGrade);
      setWeek(nextWeek);
      setLessonNum(nextPeriod);
      setEnglishPrimaryPlan(buildEnglishPrimaryLesson(nextGrade, nextWeek, nextPeriod, images));
      showToast(`Loaded Grade ${nextGrade} · Week ${nextWeek} · Period ${nextPeriod} English PE Lesson Plan!`);
    },
    [images, showToast]
  );

  const handleInsertEnglishScenario = useCallback(
    (sc: EnglishPeScenario) => {
      setEnglishPrimaryPlan((prev) => ({
        ...prev,
        rows: [
          ...prev.rows,
          {
            id: `en-sc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            phase: sc.category,
            content: `${sc.title}\n${sc.summary}`,
            quantification: sc.duration,
            teacherStudentActivity: sc.teacherStudentActivity,
            formationKind: sc.formationKind,
            formationLabel: sc.formationLabel
          }
        ]
      }));
      setActiveTab('tab-generator');
      showToast(`Inserted "${sc.title}" into your active English lesson plan!`);
    },
    [showToast]
  );

  const handleAttachEnglishVisual = useCallback(
    (img: SgkImageItem) => {
      setEnglishPrimaryPlan((prev) => {
        const targetIndex =
          prev.rows.findIndex((r) => r.phase === 'Skill Exploration') >= 0
            ? prev.rows.findIndex((r) => r.phase === 'Skill Exploration')
            : 0;
        return {
          ...prev,
          rows: prev.rows.map((r, i) =>
            i === targetIndex
              ? {
                  ...r,
                  imageUrl: img.imgUrl,
                  imageCaption: `Movement Visual · Grade ${img.grade || prev.grade}`
                }
              : r
          )
        };
      });
      setActiveTab('tab-generator');
      showToast('Attached movement visual to your active English lesson plan!');
    },
    [showToast]
  );

  const handleUploadEnglishVisual = useCallback(
    (file: File) => {
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = typeof reader.result === 'string' ? reader.result : '';
        if (!dataUrl) return;
        const cleanTitle = file.name.replace(/\.[^/.]+$/, '').slice(0, 60) || 'Custom PE Movement Visual';
        const newImg: SgkImageItem = {
          id: `en-upload-${Date.now()}`,
          title: cleanTitle,
          grade: String(englishPrimaryPlan.grade || 1),
          category: 'dong_tac',
          imgUrl: dataUrl,
          caption: `Uploaded PE visual (${cleanTitle})`,
          createdAt: Date.now()
        };
        saveImageDB(newImg).catch(() => {});
        setImages((prev) => [newImg, ...prev]);
        setActiveTab('tab-img-library');
        showToast(`Added "${cleanTitle}" to your PE Visuals Bank!`);
      };
      reader.readAsDataURL(file);
    },
    [englishPrimaryPlan.grade, showToast]
  );

  const handleUploadMultipleEnglishVisuals = useCallback((newItems: SgkImageItem[]) => {
    if (!newItems || newItems.length === 0) return;
    newItems.forEach((item) => {
      saveImageDB(item).catch(() => {});
    });
    setImages((prev) => {
      const newIds = new Set(newItems.map((it) => it.id));
      return [...newItems, ...prev.filter((im) => !newIds.has(im.id))];
    });
  }, []);

  const handleDeleteEnglishVisual = useCallback(
    (id: string) => {
      deleteImageDB(id).catch(() => {});
      setImages((prev) => prev.filter((im) => im.id !== id));
      showToast('Removed uploaded visual from your library.');
    },
    [showToast]
  );

  const handleSelectSeaCountry = useCallback(
    (country: SeaCountryCurriculum) => {
      setSelectedSeaCountryCode(country.code);
      setIsCountryOnboardingOpen(false);
      try {
        window.localStorage.setItem(SEA_COUNTRY_STORAGE_KEY, country.code);
      } catch {
        // ignore storage errors
      }
      // Update default English school profile if still using a generic/country default
      const knownDefaultSchools = new Set([
        '',
        'International Elementary & Secondary School',
        ...SEA_PE_CURRICULA.map((c) => c.defaultSchoolName)
      ]);
      if (knownDefaultSchools.has(englishSchoolSettings.schoolName.trim())) {
        handleSaveEnglishSchoolSettings({
          ...englishSchoolSettings,
          schoolName: country.defaultSchoolName,
          departmentName: country.defaultDepartmentName
        });
      }
      // Load first ready-to-teach unit from the selected country into the active English plan
      const firstUnit = country.units.primary[0];
      if (firstUnit) {
        setEnglishPrimaryPlan(
          buildCountryAlignedLesson(country, 'primary', firstUnit, 1, 1, images)
        );
      }
      showToast(`Loaded ${country.name} (${country.curriculumShort}) curriculum!`);
    },
    [englishSchoolSettings, handleSaveEnglishSchoolSettings, images, showToast]
  );

  const handleLoadCountryUnitIntoPlanner = useCallback(
    (unit: CountryCurriculumUnit, level: EnglishPeLevel) => {
      const targetGrade = level === 'middle' ? 7 : level === 'high' ? 10 : englishPrimaryPlan.grade || 1;
      const built = buildCountryAlignedLesson(
        activeSeaCountry,
        level,
        unit,
        targetGrade,
        englishPrimaryPlan.week || 1,
        images
      );
      setEnglishPrimaryPlan(built);
      if (educationLevel !== 'primary') {
        handleChangeEducationLevel('primary');
      }
      setActiveTab('tab-generator');
      setVisualTab('tab-generator');
      showToast(`Loaded ${activeSeaCountry.shortName} unit "${unit.unitTitle}" into Lesson Planner!`);
    },
    [activeSeaCountry, educationLevel, englishPrimaryPlan.grade, englishPrimaryPlan.week, handleChangeEducationLevel, images, showToast]
  );

  const handleResetData = async () => {
    if (isEn) {
      setEnglishPrimaryPlan(buildEnglishPrimaryLesson(1, 1, 1, images));
      showToast('Reset the active English PE lesson plan to its clean default template!');
      return;
    }
    if (isAccessLocked) {
      requireAuth('Khôi phục dữ liệu gốc của hệ thống');
      return;
    }
    if (
      window.confirm(
        'Khôi phục toàn bộ Thư viện ảnh, Kịch bản và Kế hoạch bài dạy về dữ liệu gốc trong IndexedDB?'
      )
    ) {
      await clearImagesDB();
      await saveImagesDB(defaultSgkImages);
      await saveScenariosDB(defaultScenarios);
      await setAppStateDB('school_settings', defaultSchoolSettings);
      await setAppStateDB('master_plan', masterPlansTuan8.k1_t15);
      await setAppStateDB('current_lesson_rows', initialLessonsData.k1_t15.rows);

      setImages(defaultSgkImages);
      setScenarios(defaultScenarios);
      setSchoolSettings(defaultSchoolSettings);
      setCurrentMasterPlan(masterPlansTuan8.k1_t15);
      setLessonRows(initialLessonsData.k1_t15.rows);
      showToast('Đã khôi phục dữ liệu ban đầu trong IndexedDB thành công!');
    }
  };

  const handleImageExtracted = (newImg: SgkImageItem) => {
    // Save directly to IndexedDB and localStorage mirror
    saveImageDB(newImg).catch((err) => console.warn('Lỗi ghi IndexedDB:', err));

    setImages((prev) => {
      // Filter by ID only so subsequent crops are never silently dropped
      const filtered = prev.filter((im) => im.id !== newImg.id);
      return [newImg, ...filtered];
    });
    showToast(`✅ Đã quét và lưu thành công "${newImg.title}" vào Thư viện!`);
  };

  const handleOpenSelectCellModal = (img: SgkImageItem) => {
    if (isAccessLocked) {
      requireAuth('Gắn ảnh vào giáo án');
      return;
    }
    setImageToAttach(img);
    setIsSelectCellModalOpen(true);
  };

  const handleConfirmAttachImage = (rowIndex: number, column: 'content' | 'hs') => {
    if (!imageToAttach || !lessonRows[rowIndex]) return;

    setLessonRows((prev) => {
      const updated = [...prev];
      if (column === 'content') {
        updated[rowIndex] = {
          ...updated[rowIndex],
          contentImgUrl: imageToAttach.imgUrl,
          contentImgTitle: imageToAttach.title,
        };
      } else {
        updated[rowIndex] = {
          ...updated[rowIndex],
          hsImgUrl: imageToAttach.imgUrl,
          hsImgTitle: imageToAttach.title,
        };
      }
      return updated;
    });

    setActiveTab('tab-generator');
    showToast(
      `Đã chèn "${imageToAttach.title}" vào ${
        column === 'content' ? 'Cột Nội Dung' : 'Cột Hoạt Động HS'
      } thành công!`
    );
  };

  const getUniqueSavedMasterPlans = (): MasterPlanItem[] => {
    const seen = new Set<string>();
    const list: MasterPlanItem[] = [];
    Object.values(allMasterPlans).forEach((plan) => {
      if (!plan || !plan.id) return;
      const dedupeKey = `${plan.week}_${plan.grade}_${plan.lessonNum}`;
      if (seen.has(dedupeKey)) return;
      seen.add(dedupeKey);
      list.push(plan);
    });
    return list;
  };

  const getMatchingMultiGradeGameTargets = (gameName: string) => {
    return findMatchingGameSlotsAcrossPlans(getUniqueSavedMasterPlans(), gameName, 'any');
  };

  const handleConfirmAttachImageForAllMatchingGrades = (gameName: string) => {
    if (!imageToAttach) return;
    const uniquePlans = getUniqueSavedMasterPlans();
    const { updatedPlans, matchedTargets } = applyGameImageToMatchingPlans(
      uniquePlans,
      imageToAttach.imgUrl,
      imageToAttach.title,
      gameName,
      { slotHint: 'any' }
    );

    if (matchedTargets.length > 0) {
      const planMapUpdate: Record<string, MasterPlanItem> = {};
      updatedPlans.forEach((p) => {
        const wasTouched = matchedTargets.some((t) => t.planId === p.id);
        if (!wasTouched) return;
        const wkKey = `k${p.grade}_t${p.lessonNum}_w${p.week}`;
        const genKey = `k${p.grade}_t${p.lessonNum}`;
        planMapUpdate[wkKey] = p;
        planMapUpdate[genKey] = p;
      });
      setAllMasterPlans((prev) => ({ ...prev, ...planMapUpdate }));
    }

    // Also update current open lessonRows in TabGenerator if any game row matches the same game name
    setLessonRows((prev) =>
      prev.map((row) => {
        const rowGame = extractGameNameFromRowText(row.content || '');
        if (!rowGame || !doGameNamesMatch(rowGame, gameName)) return row;
        const cLow = (row.content || '').toLowerCase();
        const isCol1 = cLow.includes('1.3.') || (cLow.includes('3.5.') && !cLow.includes('phát triển thể lực')) || (cLow.includes('3.4.') && cLow.includes('trò chơi'));
        if (isCol1) {
          const existing =
            row.contentImages && row.contentImages.length > 0
              ? [...row.contentImages]
              : row.contentImgUrl
              ? [{ id: 'content_img_1', url: row.contentImgUrl, title: row.contentImgTitle || 'Ảnh trò chơi' }]
              : [];
          const nextList = existing.some((it) => it.url === imageToAttach.imgUrl)
            ? existing
            : [...existing, { id: `game_sync_${Date.now()}`, url: imageToAttach.imgUrl, title: imageToAttach.title }];
          return {
            ...row,
            contentImgUrl: nextList[0]?.url,
            contentImgTitle: nextList[0]?.title,
            contentImages: nextList
          };
        }
        return {
          ...row,
          hsImgUrl: imageToAttach.imgUrl,
          hsImgTitle: imageToAttach.title
        };
      })
    );

    const grades = Array.from(new Set(matchedTargets.map((t) => t.grade))).sort((a, b) => a - b);
    showToast(
      `🎮 Đã tự động chèn ảnh "${imageToAttach.title}" vào ${matchedTargets.length} tiết cùng trò chơi "${gameName}" (${grades
        .map((g) => `Khối ${g}`)
        .join(', ')})!`
    );
  };

  const handleOpenHocLieuGdtc = useCallback(
    (refImg: SgkImageItem | null = null) => {
      if (isEn) {
        setHocLieuRefImage(refImg);
        setIsHocLieuGdtcOpen(true);
        return;
      }
      if (!canOpenHocLieuGdtc) {
        setLockedFeatureModalKey('hoc_lieu_gdtc');
        return;
      }
      setHocLieuRefImage(refImg);
      setIsHocLieuGdtcOpen(true);
    },
    [canOpenHocLieuGdtc, isEn]
  );

  const handleOpenVirtualTeacher = useCallback(() => {
    if (isEn) {
      setIsRainyTeacherDemoOpen(true);
      return;
    }
    if (!canOpenVirtualTeacher) {
      setLockedFeatureModalKey('virtual_teacher');
      return;
    }
    setIsRainyTeacherDemoOpen(true);
  }, [canOpenVirtualTeacher, isEn]);

  const handleOpenSmartClean = (img: SgkImageItem) => {
    if (isAccessLocked) {
      requireAuth('Tẩy rác & làm sạch ảnh bằng AI');
      return;
    }
    if (!canUseImageScan) {
      setLockedFeatureModalKey('image_scan');
      return;
    }
    setCleanImageTarget(img);
    setIsSmartCleanOpen(true);
  };

  const handleSaveCleanedImage = (updatedImg: SgkImageItem) => {
    setImages((prev) => {
      const updated = prev.map((im) => (im.id === updatedImg.id ? updatedImg : im));
      saveImagesDB(updated).catch((err) => console.warn('Lỗi ghi IndexedDB:', err));
      return updated;
    });
    showToast(`Đã làm sạch và cập nhật ảnh "${updatedImg.title}" thành công!`);
  };

  // Gemini Vision AI Analysis
  const handleAnalyzeVision = async (img: SgkImageItem) => {
    if (isAccessLocked) {
      requireAuth('Phân tích động tác bằng Gemini Vision AI');
      return;
    }
    if (!canUseImageScan) {
      setLockedFeatureModalKey('image_scan');
      return;
    }
    setIsAnalyzingVision(true);
    showToast('Gemini Vision AI đang đọc hình ảnh động tác SGK...');

    try {
      const res = await fetch('/api/ai/analyze-vision', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: img.imgUrl,
          grade,
          lessonTitle: title,
          imageTitle: img.title,
          caption: img.caption,
          folder: img.folder,
          category: img.category,
        }),
      });

      const data = await res.json();
      if (data.success && data.analysis) {
        setVisionImage(img);
        setVisionResult(data.analysis);
        setIsVisionModalOpen(true);
        showToast('✨ Gemini Vision đã nhận diện xong hình ảnh!');
      } else {
        throw new Error(data.error || 'Lỗi nhận diện');
      }
    } catch (err: any) {
      console.warn('Vision analysis fallback notice:', err);
      const capHead = (img.caption || '').split('•')[0] || '';
      const rawText = `${img.title || ''} ${capHead} ${img.folder || ''} ${img.category || ''} ${title || ''}`.toLowerCase();
      const isWarmupGeneral = img.folder === 'khoiDong' || img.category === 'khoi_dong';
      const isWarmupGame = img.folder === 'troChoiKhoiDong' || img.category === 'tro_choi_khoi_dong';
      const isPairPractice =
        rawText.includes('cặp đôi') ||
        rawText.includes('cap doi') ||
        rawText.includes('đối diện') ||
        rawText.includes('doi dien');
      const isPractice = img.folder === 'luyenTap' || img.category === 'tap_luyen' || isPairPractice;
      const isGame =
        !isWarmupGame &&
        (img.category === 'tro_choi' ||
          img.folder === 'troChoi' ||
          rawText.includes('trò chơi') ||
          rawText.includes('tiếp sức') ||
          rawText.includes('lò cò') ||
          rawText.includes('kéo co'));
      const isVanDung =
        img.category === 'van_dung' ||
        img.folder === 'vanDung' ||
        rawText.includes('vận dụng') ||
        rawText.includes('hồi tĩnh');

      let fallbackCategory: ImageCategory = img.category;
      const fallbackTargetCol: 'content' | 'hs' = 'content';
      let fallbackName = img.title || 'Động tác kỹ thuật SGK';
      let fallbackLvd = "5 - 7'";
      let fallbackGv =
        '- GV làm mẫu chuẩn xác 2-3 lần kết hợp phân tích kỹ thuật từng nhịp.\n- Cho HS quan sát hình ảnh SGK đính kèm.\n- Hô nhịp dứt khoát và hướng dẫn HS sửa sai tư thế.';
      let fallbackHs =
        '- Đội hình 4 hàng ngang cự ly 1 sải tay so le.\n- Quan sát mẫu của GV và thực hiện đồng loạt theo nhịp đếm.';

      if (isWarmupGeneral) {
        fallbackCategory = 'khoi_dong';
        fallbackLvd = "3 - 4'";
        fallbackGv =
          '- Tổ chức đội hình 4 hàng ngang giãn cách 1 sải tay, điều hành khởi động xoay kỹ các khớp cổ, vai, khuỷu tay, hông, gối, cổ tay cổ chân.';
        fallbackHs =
          '- Cả lớp đồng loạt khởi động tích cực theo nhịp đếm 2x8 nhịp của cán sự lớp.';
      } else if (isWarmupGame) {
        fallbackCategory = 'tro_choi_khoi_dong';
        fallbackLvd = "3 - 4'";
        fallbackGv =
          '- GV nêu tên trò chơi khởi động, hướng dẫn luật chơi ngắn gọn và cho HS chơi thử 1 lượt tạo không khí sôi nổi.';
        fallbackHs =
          '- Tham gia trò chơi bổ trợ khởi động hào hứng, chú ý an toàn theo hiệu lệnh GV.';
      } else if (isPractice) {
        fallbackCategory = 'tap_luyen';
        fallbackName = img.title || (isPairPractice ? 'Luyện tập cặp đôi sửa sai cho nhau' : 'Luyện tập theo tổ nhóm SGK');
        fallbackLvd = isPairPractice ? "3 - 5' (2 - 3 lượt đổi vai)" : "4 - 6' (2 - 3 lần)";
        fallbackGv =
          '- Chia lớp theo tổ nhóm / cặp đôi tại 4 khu vực sân tập.\n- Giao nhiệm vụ tự quản cho tổ trưởng điều hành và GV luân phiên quan sát, sửa sai.';
        fallbackHs =
          '- HS luyện tập tích cực theo nhóm/cặp đôi; quan sát giúp bạn điều chỉnh biên độ và nhịp động tác chuẩn xác.';
      } else if (isGame) {
        fallbackCategory = 'tro_choi';
        fallbackName = img.title || 'Trò chơi vận động rèn luyện phản xạ';
        fallbackLvd = "4 - 6' (2 - 3 lượt chơi)";
        fallbackGv =
          '- GV nêu tên trò chơi vận động, phổ biến luật chơi và các lỗi phạm quy cần tránh.\n- Cho 1 nhóm chơi thử 1 lượt, sau đó tổ chức thi đua hào hứng giữa các tổ.';
        fallbackHs =
          '- Đội hình theo các tổ đứng sau vạch xuất phát.\n- Tích cực thi đua đúng luật, đoàn kết và cổ vũ bạn.';
      } else if (isVanDung) {
        fallbackCategory = 'van_dung';
        fallbackName = img.title || 'Hoạt động vận dụng thực tế cuộc sống';
        fallbackLvd = "2 - 3'";
        fallbackGv =
          '- Nêu câu hỏi vận dụng gắn với nội dung bài học theo đúng SGK và gợi mở HS liên hệ thực hành ở nhà.\n- Nhắc nhở HS giữ gìn vệ sinh và thu dọn dụng cụ ngăn nắp.';
        fallbackHs =
          '- Quan sát tranh vận dụng SGK, trả lời câu hỏi và ghi nhớ thực hành cùng người thân tại nhà.';
      } else {
        fallbackCategory = 'dong_tac';
      }

      setVisionImage(img);
      setVisionResult({
        name: fallbackName,
        category: fallbackCategory,
        targetColumn: fallbackTargetCol,
        lvd: fallbackLvd,
        caption:
          img.caption ||
          'Hình thức tập luyện chuẩn mực chuyên môn GDTC theo chương trình GDPT 2018.',
        technicalCues: [
          'Giữ cự ly và thăng bằng cơ thể',
          'Biên độ tay chân mở rộng dứt khoát',
          'Hít thở đều đặn và phối hợp cùng bạn'
        ],
        commonErrors: ['Đứng quá gần hoặc nói chuyện', 'Chưa thẳng thân người'],
        gvScript: fallbackGv,
        hsScript: fallbackHs,
      });
      setIsVisionModalOpen(true);
    } finally {
      setIsAnalyzingVision(false);
    }
  };

  const handleApplyVisionToLesson = (
    rowIndex: number,
    targetCol: 'content' | 'hs',
    movementName: string,
    lvdVal: string,
    gvScriptVal: string,
    hsScriptVal: string,
    imgItem: SgkImageItem
  ) => {
    setLessonRows((prev) => {
      const copy = [...prev];
      if (copy[rowIndex]) {
        let updatedContent = copy[rowIndex].content;
        if (targetCol === 'content') {
          // Chỉ thêm dòng động tác vào Cột Nội dung nếu là tranh phân thế kỹ thuật mới
          const firstLine = copy[rowIndex].content.split('\n')[0];
          if (!copy[rowIndex].content.includes(movementName)) {
            updatedContent = `${firstLine}\n- ${movementName}\n${copy[rowIndex].content.substring(firstLine.length).trim()}`;
          }
          copy[rowIndex].contentImgUrl = imgItem.imgUrl;
          copy[rowIndex].contentImgTitle = movementName;
        } else {
          // Nếu là Cột Hoạt động HS (Luyện tập cặp đôi, đồng loạt, tổ nhóm, trò chơi)
          copy[rowIndex].hsImgUrl = imgItem.imgUrl;
          copy[rowIndex].hsImgTitle = movementName;
        }

        copy[rowIndex] = {
          ...copy[rowIndex],
          content: updatedContent,
          lvd: lvdVal || copy[rowIndex].lvd,
          gv: gvScriptVal || copy[rowIndex].gv,
          hs: hsScriptVal || copy[rowIndex].hs,
        };
      }
      return copy;
    });

    setActiveTab('tab-generator');
    showToast(`Đã tự động điền kịch bản và chèn ảnh "${movementName}" vào đúng cột!`);
  };

  const handleSaveUserTemplate = (tpl: UserCustomTemplate, applyImmediately: boolean) => {
    setUserCustomTemplates((prev) => {
      const next = [tpl, ...prev.filter((t) => t.id !== tpl.id)];
      userCustomTemplatesRef.current = next;
      setAppStateDB('user_custom_templates', next).catch(() => {});
      return next;
    });
    setActiveCustomTemplateId(tpl.id);
    setAppStateDB('active_custom_template_id', tpl.id).catch(() => {});

    const mp = customTemplateToMasterPlan(tpl);
    if (tpl.teacherName || tpl.schoolName) {
      setSchoolSettings((prev) => ({
        ...prev,
        teacherName: tpl.teacherName || prev.teacherName,
        schoolName: tpl.schoolName || prev.schoolName
      }));
    }

    // Also store in version store for quick recall across Tab 5 & Tab 6
    const versionRes = commitOfficialVersion(planVersionStoreRef.current, mp, 'tab-generator', {
      customLabel: `Mẫu mới: ${tpl.name}`,
      forceNewVersion: true
    });
    planVersionStoreRef.current = versionRes.store;
    setPlanVersionStore(versionRes.store);
    savePlanVersionStoreDB(versionRes.store).catch(() => {});
    upsertMasterPlanInDictionary(mp);

    if (applyImmediately) {
      loadedPlanKeyRef.current = getPlanVersionKey(mp.week, mp.grade, mp.lessonNum);
      skipNextAutoDraftRef.current = true;
      setCurrentMasterPlan(mp);
      setWeek(mp.week);
      setGrade(mp.grade);
      setLessonNum(mp.lessonNum);
      setTopic(mp.topic);
      setTitle(mp.title);
      setLessonRows(JSON.parse(JSON.stringify(mp.rows)));
      setVersionRefreshNonce((n) => n + 1);
      setActiveTab('tab-extract');
      showToast(`✨ Đã lưu & hiển thị "${tpl.name}" với ${tpl.rows.length} hoạt động (Tab 3, Tab 5 & Tab 6)!`);
    } else {
      setVersionRefreshNonce((n) => n + 1);
      showToast(`✅ Đã lưu mẫu "${tpl.name}" vào bộ sưu tập Mẫu mới từ người dùng!`);
    }
  };

  const handleUpdateCustomTemplate = (updatedTpl: UserCustomTemplate) => {
    setUserCustomTemplates((prev) => {
      const next = prev.map((t) => (t.id === updatedTpl.id ? updatedTpl : t));
      userCustomTemplatesRef.current = next;
      setAppStateDB('user_custom_templates', next).catch(() => {});
      return next;
    });
    const mp = customTemplateToMasterPlan(updatedTpl);
    if (activeCustomTemplateId === updatedTpl.id) {
      setCurrentMasterPlan(mp);
    }
    upsertMasterPlanInDictionary(mp);
  };

  const handleDeleteCustomTemplate = (tplId: string) => {
    setUserCustomTemplates((prev) => {
      const next = prev.filter((t) => t.id !== tplId);
      userCustomTemplatesRef.current = next;
      setAppStateDB('user_custom_templates', next).catch(() => {});
      if (activeCustomTemplateId === tplId) {
        const nextActive = next[0]?.id || null;
        setActiveCustomTemplateId(nextActive);
        setAppStateDB('active_custom_template_id', nextActive).catch(() => {});
      }
      return next;
    });
    showToast('🗑️ Đã xóa mẫu giáo án khỏi danh sách Mẫu mới từ người dùng.');
  };

  const handleSelectCustomTemplate = (tpl: UserCustomTemplate) => {
    setActiveCustomTemplateId(tpl.id);
    setAppStateDB('active_custom_template_id', tpl.id).catch(() => {});
    const mp = customTemplateToMasterPlan(tpl);
    setCurrentMasterPlan(mp);
  };

  const handleApplyCustomTemplateToGenerator = (tpl: UserCustomTemplate) => {
    setActiveCustomTemplateId(tpl.id);
    setAppStateDB('active_custom_template_id', tpl.id).catch(() => {});
    const mp = customTemplateToMasterPlan(tpl);
    loadedPlanKeyRef.current = getPlanVersionKey(mp.week, mp.grade, mp.lessonNum);
    skipNextAutoDraftRef.current = true;
    setCurrentMasterPlan(mp);
    setWeek(mp.week);
    setGrade(mp.grade);
    setLessonNum(mp.lessonNum);
    setTopic(mp.topic);
    setTitle(mp.title);
    setLessonRows(JSON.parse(JSON.stringify(mp.rows)));
    setActiveTab('tab-generator');
    showToast(`✨ Đã nạp mẫu "${tpl.name}" vào Trình tạo giáo án!`);
  };

  const handleSaveAllExtractedToLibrary = (newScenarios: ScenarioItem[]) => {
    setScenarios((prev) => [...newScenarios, ...prev]);
  };

  const handleSaveSingleExtractedToLibrary = (scenario: ScenarioItem) => {
    setScenarios((prev) => [scenario, ...prev]);
  };

  const handleSaveScenario = (scenario: ScenarioItem) => {
    if (scenarioToEdit) {
      setScenarios((prev) => prev.map((s) => (s.id === scenario.id ? scenario : s)));
      showToast('Đã cập nhật kịch bản thành công!');
    } else {
      setScenarios((prev) => [scenario, ...prev]);
      showToast('Đã thêm kịch bản mới vào thư viện!');
    }
    setScenarioToEdit(null);
  };

  const handleInsertScenarioToLesson = (sc: ScenarioItem) => {
    setLessonRows((prev) => {
      const copy = [...prev];
      if (sc.category === 'Mở đầu' && copy[0]) {
        copy[0] = {
          ...copy[0],
          content: sc.content || copy[0].content,
          lvd: sc.lvd || copy[0].lvd,
          gv: sc.gv || copy[0].gv,
          hs: sc.hs || copy[0].hs,
        };
      } else if (sc.category === 'Động tác mới' && copy[1]) {
        copy[1] = {
          ...copy[1],
          content: sc.content || `2. HÌNH THÀNH KIẾN THỨC MỚI\n- ${sc.title}`,
          lvd: sc.lvd || copy[1].lvd,
          gv: sc.gv,
          hs: sc.hs,
        };
      } else if (sc.category === 'Luyện tập' && copy[2]) {
        copy[2] = {
          ...copy[2],
          content: sc.content || `3. HOẠT ĐỘNG LUYỆN TẬP\n- ${sc.title}`,
          lvd: sc.lvd || copy[2].lvd,
          gv: sc.gv,
          hs: sc.hs,
        };
      } else if (sc.category === 'Trò chơi' && copy[3]) {
        copy[3] = {
          ...copy[3],
          content: sc.content || `3.4 Trò chơi vận động: ${sc.title}`,
          lvd: sc.lvd || copy[3].lvd,
          gv: sc.gv,
          hs: sc.hs,
        };
      } else if ((sc.category === 'Hồi tĩnh' || sc.category === 'Vận dụng') && copy[4]) {
        copy[4] = {
          ...copy[4],
          content: sc.content || copy[4].content,
          lvd: sc.lvd || copy[4].lvd,
          gv: sc.gv,
          hs: sc.hs,
        };
      } else if (copy[0]) {
        copy[0] = {
          ...copy[0],
          content: sc.content || copy[0].content,
          gv: sc.gv,
          hs: sc.hs,
        };
      }
      return copy;
    });

    setActiveTab('tab-generator');
    showToast(`Đã chèn kịch bản "${sc.title}" vào kế hoạch bài dạy!`);
  };

  if (isStandaloneMarketingRoute) {
    if (isAdminOwner) {
      return (
        <div className="min-h-screen bg-slate-950 text-slate-900 antialiased font-sans">
          {toastMessage && (
            <div className="no-print fixed bottom-6 right-6 bg-slate-900 text-white px-4 py-3.5 rounded-2xl shadow-2xl flex items-center space-x-3 z-[95] border border-slate-700/80 max-w-sm">
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
              <span className="text-sm font-semibold leading-snug">{toastMessage}</span>
            </div>
          )}
          <ModalErrorBoundary isEn={isEn}>
            <Suspense
              fallback={
                <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-gradient-to-br from-blue-950 via-indigo-950 to-slate-950 text-white p-6">
                  <Loader2 className="w-10 h-10 animate-spin text-blue-300" />
                  <p className="text-sm font-bold">Đang mở Phòng Truyền Thông độc lập...</p>
                </div>
              }
            >
              <AdminMarketingHubModal
                isOpen={true}
                standaloneMode={true}
                onClose={handleExitStandaloneMarketing}
                onExitStandalone={handleExitStandaloneMarketing}
                authUser={authUser}
                authToken={authToken}
                currentWeek={week}
                libraryImages={images}
                showToast={showToast}
                initialTab={adminMarketingInitialTab}
                onPendingCountChange={setPendingMarketingApprovalCount}
              />
            </Suspense>
          </ModalErrorBoundary>
        </div>
      );
    }

    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-950 via-indigo-950 to-slate-950 p-4 text-slate-900 antialiased font-sans">
        <div className="w-full max-w-lg rounded-3xl bg-white p-6 sm:p-8 shadow-2xl border border-indigo-200/60">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-700 flex items-center justify-center text-white shadow-md shrink-0">
              <Megaphone className="w-6 h-6" />
            </div>
            <div>
              <span className="inline-flex items-center gap-1 text-[11px] font-extrabold uppercase tracking-wide text-indigo-700">
                <ShieldCheck className="w-3.5 h-3.5" />
                Ứng dụng Độc lập · Chỉ Quản trị viên
              </span>
              <h1 className="text-xl font-black text-slate-900">
                Phòng Truyền Thông PE SmartPlan 2.0
              </h1>
            </div>
          </div>

          <p className="mt-4 text-sm leading-relaxed text-slate-600">
            Đây là cổng truy cập riêng cho <strong>Phòng Truyền Thông Facebook &amp; Quản trị Đối tác</strong>.
            {authLoading
              ? ' Đang kiểm tra phiên đăng nhập Quản trị viên...'
              : authUser
                ? ` Tài khoản hiện tại (${authUser.email}) không có quyền Quản trị Phòng Truyền Thông. Vui lòng đăng nhập bằng tài khoản Quản trị.`
                : ' Vui lòng đăng nhập bằng tài khoản Quản trị viên để mở toàn màn hình Phòng Truyền Thông (không tải giao diện Soạn Giáo Án).'}
          </p>

          <div className="mt-6 flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              disabled={authLoading}
              onClick={() => openAuthModal('login', 'Đăng nhập tài khoản Quản trị để mở Phòng Truyền Thông độc lập')}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-3 text-sm font-extrabold shadow-md transition disabled:opacity-60 cursor-pointer"
            >
              {authLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogIn className="w-4 h-4" />}
              Đăng nhập Quản trị viên
            </button>
            <button
              type="button"
              onClick={handleExitStandaloneMarketing}
              className="inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 px-4 py-3 text-sm font-bold transition cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Về Soạn Giáo Án
            </button>
          </div>
        </div>

        <ModalErrorBoundary isEn={isEn}>
          <Suspense fallback={null}>
            {isAuthModalOpen && (
              <AuthModal
                isOpen={isAuthModalOpen}
                onClose={() => {
                  setIsAuthModalOpen(false);
                  setForceFullAuthModalInEn(false);
                  setAuthGateReason(null);
                }}
                initialMode={authModalMode}
                gateReason={authGateReason}
                defaultSchoolName=""
                defaultTeacherName=""
                onAuthSuccess={() => {
                  setAuthGateReason(null);
                  setIsAuthModalOpen(false);
                }}
                onManualSyncUp={async () => {}}
                showToast={showToast}
              />
            )}
          </Suspense>
        </ModalErrorBoundary>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col season-app-shell text-slate-900 antialiased font-sans">
      {/* Subtle Toggleable 4-Season Ambient Particle Overlay (Hidden on Print) */}
      <SeasonalParticlesOverlay />

      {/* Toast Notification (Hidden when printing to PDF) */}
      {toastMessage && (
        <div className="no-print fixed bottom-20 md:bottom-6 left-3 right-3 md:left-auto md:right-6 bg-slate-900 text-white px-4 py-3.5 rounded-2xl shadow-2xl flex items-center space-x-3 z-50 border border-slate-700/80 animate-in fade-in slide-in-from-bottom-3 duration-200 max-w-md md:max-w-sm">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span className="text-sm font-semibold leading-snug">{toastMessage}</span>
        </div>
      )}

      {/* Vision Loading Overlay if active */}
      {isAnalyzingVision && (
        <div className="no-print fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white p-5 rounded-2xl shadow-2xl border border-indigo-100 flex items-center gap-3">
            <Loader2 className="w-6 h-6 text-indigo-600 animate-spin" />
            <div>
              <p className="text-xs font-bold text-slate-900">
                {bi(
                  'Gemini Vision AI đang phân tích hình ảnh...',
                  'Gemini Vision AI is analyzing the movement image...'
                )}
              </p>
              <p className="text-[11px] text-slate-500">
                {bi(
                  'Đang đọc tên động tác, góc thân người và soạn kịch bản sư phạm',
                  'Detecting exercise posture, body angles, and drafting pedagogical cues'
                )}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Main Top Header */}
      <Header
        activeTab={visualTab}
        setActiveTab={handleTabChange}
        imageCount={images.length}
        schoolSettings={isEn ? englishSchoolSettings : schoolSettings}
        activeSeaCountry={isEn ? activeSeaCountry : null}
        onOpenCountrySelector={() => setIsCountryOnboardingOpen(true)}
        onOpenSettings={() =>
          isEn
            ? setIsSettingsOpen(true)
            : isAccessLocked
              ? requireAuth('Cài đặt thông tin Trường & Giáo viên')
              : setIsSettingsOpen(true)
        }
        onResetData={handleResetData}
        onOpenImport={() =>
          isEn
            ? setIsImportModalOpen(true)
            : isAccessLocked
              ? requireAuth('Nạp & phân tích đa nhiệm file Giáo án mới')
              : setIsImportModalOpen(true)
        }
        onOpenGoogleDrive={() => {
          if (isAccessLocked) {
            requireAuth('Đồng bộ & lưu trữ giáo án lên Google Drive');
            return;
          }
          setGoogleDriveBundle(null);
          setIsGoogleDriveOpen(true);
        }}
        onOpenBackupRestore={() => setIsBackupRestoreOpen(true)}
        onOpenFormationStudio={() =>
          isEn
            ? setIsGlobalStudioOpen(true)
            : isAccessLocked
              ? requireAuth('Studio thiết kế & tự vẽ Sơ đồ đội hình')
              : setIsGlobalStudioOpen(true)
        }
        onOpenHocLieuGdtc={() => handleOpenHocLieuGdtc(null)}
        onOpenFormationLibrary={() =>
          isEn
            ? setIsGlobalFormationLibraryOpen(true)
            : isAccessLocked
              ? requireAuth('Kho 32+ sơ đồ đội hình & chèn vào giáo án')
              : setIsGlobalFormationLibraryOpen(true)
        }
        onOpenPpctManager={() => {
          if (isEn) {
            setIsWeeklyLibraryOpen(true);
            return;
          }
          handleTabChange('tab-export');
          showToast('📊 Chuyển đến Xem trước & Rà soát Phân phối chương trình (PPCT) 5 khối!');
        }}
        currentWeek={isEn ? englishPrimaryPlan.week : week}
        onSelectCurrentWeek={() => {
          handleTabChange('tab-export');
          showToast(
            bi(
              `✨ Đang xem Kế hoạch bài dạy Tuần ${week} (Tuần hiện hành)!`,
              `Viewing Week ${englishPrimaryPlan.week} Lesson Preview & Print!`
            )
          );
        }}
        authUser={authUser}
        isGuest={isAccessLocked}
        onOpenAuth={() =>
          openAuthModal(
            isAdminOwner ? 'admin' : isSubscriptionExpired ? 'billing' : 'login',
            null
          )
        }
        activeLayoutBlueprintName={activeLayoutBlueprint?.name || null}
        onOpenRelaxLounge={(tab) => setRelaxLoungeState({ isOpen: true, tab: tab || 'audio' })}
        onOpenWeeklyLibrary={() => setIsWeeklyLibraryOpen(true)}
        onOpenOerPlatformSearch={() => setIsOerSearchOpen(true)}
        onOpenRainyTeacherDemo={handleOpenVirtualTeacher}
        savedWeeksCount={savedLibraryWeeksCount}
        isLeftSidebarOpen={isLeftSidebarOpen}
        onToggleLeftSidebar={toggleLeftSidebar}
        onOpenMobileSidebar={() => setIsMobileSidebarOpen(true)}
        educationLevel={educationLevel}
        onChangeEducationLevel={(nextLevel) => {
          handleChangeEducationLevel(nextLevel);
          showToast(
            nextLevel === 'thpt'
              ? bi(
                  'Đã chuyển sang chế độ Soạn giáo án GDTC THPT (Lớp 10–12 · Chuẩn CV 5512)!',
                  'Switched to High School PE (Grades 10–12)!'
                )
              : nextLevel === 'thcs'
                ? bi(
                    'Đã chuyển sang chế độ Soạn giáo án GDTC THCS (Lớp 6–9 · Chuẩn CV 5512)!',
                    'Switched to Middle School PE (Grades 6–9)!'
                  )
                : bi(
                    'Đã quay lại chế độ Soạn giáo án GDTC Tiểu học (Lớp 1–5 · Chuẩn CV 2345)!',
                    'Switched to Primary PE (Grades 1–5)!'
                  )
          );
        }}
        onOpenPerformanceBooster={handleOpenPerformanceBooster}
        onOpenAdminMarketing={isAdminOwner ? () => handleOpenAdminMarketing() : undefined}
        pendingMarketingApprovalCount={isAdminOwner ? pendingMarketingApprovalCount : 0}
        isTurboMode={isTurboMode}
        showToast={showToast}
        isLandingView={isLandingView}
        onToggleLandingView={handleToggleLandingView}
      />

      {/* Global Live Announcement Bar controlled by Super Admin */}
      {appConfig.announcementEnabled && appConfig.announcementText && (
        <div
          className={`border-b no-print ${
            appConfig.announcementTone === 'holiday'
              ? 'bg-gradient-to-r from-rose-700 via-red-600 to-amber-600 text-white border-rose-800'
              : appConfig.announcementTone === 'success'
              ? 'bg-emerald-600 text-white border-emerald-700'
              : appConfig.announcementTone === 'warning'
              ? 'bg-amber-400 text-slate-950 border-amber-500'
              : 'bg-blue-600 text-white border-blue-700'
          }`}
        >
          <div className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 py-2 flex items-center justify-between gap-2 text-xs font-bold">
            <span className="leading-snug">{appConfig.announcementText}</span>
            {isAdminOwner && (
              <button
                type="button"
                onClick={() => openAuthModal('admin', null)}
                className="px-2 py-0.5 rounded-md bg-black/20 hover:bg-black/30 text-[10.5px] font-extrabold whitespace-nowrap shrink-0 cursor-pointer"
              >
                Sửa TB
              </button>
            )}
          </div>
        </div>
      )}

      {/* Maintenance Mode Indicator for Admin & Lock Screen for Non-Admin Users */}
      {appConfig.maintenanceMode && isAdminOwner && (
        <div className="bg-rose-700 text-white border-b border-rose-800 no-print">
          <div className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 py-2 flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
            <span>⚠️ Chế độ Bảo trì đang BẬT (người dùng thường đang tạm dừng truy cập). Riêng Quản trị viên vẫn thao tác bình thường.</span>
            <button
              type="button"
              onClick={() => openAuthModal('admin', null)}
              className="px-2.5 py-1 rounded-lg bg-white text-rose-800 font-extrabold text-[11px] cursor-pointer"
            >
              Mở Quản trị để Tắt Bảo trì
            </button>
          </div>
        </div>
      )}

      {/* Admin-only Notification Bar: 30-Day Due Review & Pending Approval Posts */}
      {isAdminOwner &&
        (pendingMarketingApprovalCount > 0 || due30DayReviewSlots.length > 0) &&
        !dismissedMarketingApprovalBar && (
          <div className="bg-amber-50 text-amber-950 border-b border-amber-300 no-print">
            <div className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 py-2 flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
              <span className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-amber-700 text-white text-[10px] font-extrabold uppercase tracking-wide">
                  Chỉ Quản trị viên thấy
                </span>
                <span>
                  {due30DayReviewSlots.length > 0 ? (
                    <>
                      Thông báo kiểm duyệt khung giờ vàng: Có {due30DayReviewSlots.length} bài trong Kế hoạch 30 Ngày đến giờ kiểm duyệt ({due30DayReviewSlots[0].shiftLabel} {formatVnTimeHHmmLocal(due30DayReviewSlots[0].scheduledAtMs)})
                      {pendingMarketingApprovalCount > 0
                        ? ` · và ${pendingMarketingApprovalCount} bài đang chờ duyệt Cloud.`
                        : '.'}
                    </>
                  ) : (
                    <>
                      Thông báo Admin: Có {pendingMarketingApprovalCount} bài truyền thông Facebook (kể chuyện nghề · AI · giờ vàng giáo viên) đang chờ bạn duyệt trước khi hẹn giờ đăng tự động.
                    </>
                  )}
                </span>
              </span>
              <div className="flex items-center gap-2 shrink-0">
                {due30DayReviewSlots.length > 0 && (
                  <button
                    type="button"
                    onClick={() => handleOpenAdminMarketing('plan30')}
                    className="px-3 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-[11px] cursor-pointer transition"
                  >
                    Kiểm duyệt lịch 30 ngày ngay
                  </button>
                )}
                {pendingMarketingApprovalCount > 0 && (
                  <button
                    type="button"
                    onClick={() => handleOpenAdminMarketing('calendar')}
                    className="px-3 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-extrabold text-[11px] cursor-pointer transition"
                  >
                    Mở duyệt &amp; hẹn giờ ngay
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setDismissedMarketingApprovalBar(true)}
                  className="px-2 py-1 rounded-lg border border-amber-300 bg-white/80 hover:bg-white text-amber-900 font-bold text-[11px] cursor-pointer"
                  aria-label="Ẩn thông báo duyệt bài"
                >
                  Ẩn
                </button>
              </div>
            </div>
          </div>
        )}

      {/* Admin-only Daily Partner Outreach Reminder Bar (Group 1 & Group 2) */}
      {isAdminOwner && duePartnerOutreachList.length > 0 && !dismissedPartnerReminderBar && (
        <div className="bg-emerald-50 text-emerald-950 border-b border-emerald-300 no-print">
          <div className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 py-2 flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
            <span className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-emerald-700 text-white text-[10px] font-extrabold uppercase tracking-wide">
                Chỉ Quản trị viên thấy
              </span>
              <span>
                Nhắc lịch gửi đối tác hôm nay: Có{' '}
                <strong>{duePartnerOutreachList.length} đối tác</strong> đến hạn gửi (
                {duePartnerOutreachList
                  .slice(0, 2)
                  .map((p) => p.name)
                  .join(' · ')}
                {duePartnerOutreachList.length > 2
                  ? ` và ${duePartnerOutreachList.length - 2} đối tác khác`
                  : ''}
                ).
              </span>
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleOpenAdminMarketing('partners')}
                className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-[11px] cursor-pointer transition"
              >
                Mở lịch gửi đối tác ngay
              </button>
              <button
                type="button"
                onClick={() => {
                  setDismissedPartnerReminderBar(true);
                  try {
                    localStorage.setItem(
                      'pe_partner_reminder_dismissed_day',
                      new Date().toISOString().slice(0, 10)
                    );
                  } catch {}
                }}
                className="px-2 py-1 rounded-lg border border-emerald-300 bg-white/80 hover:bg-white text-emerald-900 font-bold text-[11px] cursor-pointer"
                aria-label="Ẩn thông báo nhắc gửi đối tác"
              >
                Ẩn hôm nay
              </button>
            </div>
          </div>
        </div>
      )}

      {appConfig.maintenanceMode && !isAdminOwner && (
        <div className="fixed inset-0 z-[95] bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4 no-print">
          <div className="max-w-md w-full bg-white rounded-2xl shadow-2xl border border-slate-200 p-6 text-center space-y-4">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center font-black text-xl">
              !
            </div>
            <div className="space-y-1.5">
              <h2 className="text-base font-extrabold text-slate-900">
                {appConfig.appName} đang cập nhật hệ thống
              </h2>
              <p className="text-xs text-slate-600 leading-relaxed">
                {appConfig.maintenanceMessage}
              </p>
            </div>
            <div className="pt-2 flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => openAuthModal('login', null)}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
              >
                Đăng nhập Quản trị viên
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Live Admin Notification Bar when teachers have uploaded bank transfer receipts */}
      {authUser?.planTier === 'admin_lifetime' && pendingAdminPayments.length > 0 && (
        <div className="bg-amber-500 text-slate-950 border-b border-amber-600 no-print">
          <div className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 font-bold">
              <Sparkles className="w-4 h-4 text-slate-900 shrink-0" />
              <span>
                Có {pendingAdminPayments.length} ảnh chuyển khoản mới chờ duyệt ({pendingAdminPayments[0].email} · #{pendingAdminPayments[0].id})
              </span>
            </div>
            <button
              type="button"
              onClick={() => openAuthModal('admin', null)}
              className="px-3 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs whitespace-nowrap shrink-0 transition"
            >
              Xem ảnh &amp; Duyệt gửi Mã kích hoạt
            </button>
          </div>
        </div>
      )}

      {/* Celebratory 1-Click Activation Success Banner */}
      {activationSuccessBanner && (
        <div className="bg-emerald-600 text-white border-b border-emerald-700 no-print">
          <div className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <div className="flex items-start sm:items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-100 shrink-0 mt-0.5 sm:mt-0" />
              <div className="leading-snug">
                <strong className="font-extrabold">
                  Đã kích hoạt sử dụng phần mềm thành công!
                </strong>{' '}
                <span>
                  {activationSuccessBanner.email ? `Tài khoản ${activationSuccessBanner.email} · ` : ''}
                  {activationSuccessBanner.planLabel || 'Bản quyền có phí'} — Toàn bộ tính năng tải Word (.DOC/.DOCX), PDF &amp; trọn bộ Học kỳ / Cả năm đã được mở khóa.
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('tab-export');
                  setActivationSuccessBanner(null);
                }}
                className="px-3 py-1.5 rounded-lg bg-white text-emerald-800 hover:bg-emerald-50 font-extrabold text-xs inline-flex items-center gap-1.5 shadow-2xs transition whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Tải Giáo Án Ngay</span>
              </button>
              <button
                type="button"
                onClick={() => setActivationSuccessBanner(null)}
                className="p-1.5 rounded-lg hover:bg-white/15 text-white transition"
                title="Đóng thông báo"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Compact Dismissible Guest Banner (Single CTA — avoids duplicating Header login clutter) */}
      {isGuest && !dismissedGuestPromo && (
        <div className="bg-slate-50/95 border-b border-slate-200/90 no-print">
          <div className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 text-slate-700 min-w-0">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-600 text-white font-bold text-[11px] shrink-0">
                <Sparkles className="w-3 h-3" />
                {bi('Miễn Phí 1 Học Kỳ', 'Free 120-Day Access')}
              </span>
              <span className="leading-snug truncate sm:whitespace-normal">
                {isEn
                  ? 'Sign in (passwordless) to unlock 100% free PE tools for 120 days: 300+ visuals, Formation Studio & Word/Docs.'
                  : 'Đăng nhập không cần mật khẩu để mở khóa 100% tính năng miễn phí 120 ngày: 308+ ảnh SGK (K1–K5), Studio Sơ đồ Pro & xuất Word.'}
              </span>
            </div>
            <div className="grid grid-cols-[1fr_auto] sm:flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => openAuthModal('login', null)}
                className="min-h-[36px] px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition"
              >
                <LogIn className="w-3.5 h-3.5 shrink-0" />
                <span>{bi('Đăng nhập miễn phí', 'Sign In Free')}</span>
              </button>
              <button
                type="button"
                onClick={() => setDismissedGuestPromo(true)}
                className="min-h-[36px] min-w-[36px] px-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-500 hover:text-slate-800 inline-flex items-center justify-center cursor-pointer transition"
                aria-label={bi('Ẩn thông báo này', 'Dismiss notice')}
                title={bi('Ẩn thông báo này', 'Dismiss notice')}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Gentle 7-Day Pre-Expiry Reminder Banner */}
      {isTrialExpiringSoon && authUser && (
        <div className="bg-amber-50/90 border-b border-amber-200 no-print">
          <div className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <div className="flex items-start sm:items-center gap-2 text-slate-800">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-600 text-white font-bold text-[10.5px] shrink-0">
                <Clock className="w-3 h-3" />
                {isEn
                  ? `${authUser.daysRemaining} days left`
                  : `Còn ${authUser.daysRemaining} ngày Full`}
              </span>
              <span className="leading-snug text-[11.5px] sm:text-xs">
                {isEn ? (
                  <>
                    Your free 1-semester access ends on <strong>{formatVnDate(authUser.trialEndsAt)}</strong> · Your saved lesson plans are <strong>always preserved</strong>.
                  </>
                ) : (
                  <>
                    Giai đoạn trải nghiệm miễn phí trọn 1 học kỳ kết thúc ngày <strong>{formatVnDate(authUser.trialEndsAt)}</strong> · Cam kết <strong>không mất giáo án cũ</strong>. Thầy/cô có thể bấm <strong>Tham khảo tính năng</strong> hoặc nhập mã kích hoạt khi cần.
                  </>
                )}
              </span>
            </div>
            <button
              type="button"
              onClick={() => openAuthModal('billing', null)}
              className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-2xs transition whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Coffee className="w-3.5 h-3.5" />
              <span>{bi('Tham khảo tính năng', 'View Plans')}</span>
            </button>
          </div>
        </div>
      )}

      {/* Expired Trial -> Friendly Basic Mode Banner */}
      {isSubscriptionExpired && authUser && (
        <div className="bg-rose-50/90 border-b border-rose-200 no-print">
          <div className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <div className="flex items-start sm:items-center gap-2 text-slate-800">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-600 text-white font-bold text-[10.5px] shrink-0 mt-0.5 sm:mt-0">
                <Lock className="w-3 h-3" />
                {bi('Tính năng cơ bản', 'Basic Mode')}
              </span>
              <span className="leading-snug text-[11.5px] sm:text-xs">
                {isEn ? (
                  <>
                    Your 1-semester trial has ended · All existing lesson plans remain intact and viewable in Basic Mode.
                  </>
                ) : (
                  <>
                    Đã kết thúc giai đoạn trải nghiệm miễn phí 1 học kỳ · Toàn bộ giáo án cũ vẫn giữ nguyên &amp; tiếp tục xem/tra cứu ở chế độ Tính năng cơ bản. Bấm <strong>Tham khảo tính năng</strong> hoặc nhập mã kích hoạt để mở Tính năng nâng cao.
                  </>
                )}
              </span>
            </div>
            <button
              type="button"
              onClick={() => openAuthModal('billing', null)}
              className="min-h-[34px] px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-2xs transition whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Coffee className="w-3.5 h-3.5" />
              <span>{bi('Tham khảo tính năng', 'Upgrade Access')}</span>
            </button>
          </div>
        </div>
      )}

      {/* Main Body View with Collapsible Left Vertical Navigation (Hidden on Clean Landing Page) */}
      <div className="flex-1 flex w-full relative">
        {educationLevel === 'primary' && !isLandingView && (
          <LeftSidebarNav
            activeTab={visualTab}
            onSelectTab={handleTabChange}
            isDesktopOpen={isLeftSidebarOpen}
            onToggleDesktop={toggleLeftSidebar}
            isMobileOpen={isMobileSidebarOpen}
            onCloseMobile={handleCloseMobileSidebar}
            onOpenMobile={handleOpenMobileSidebar}
            imageCount={images.length}
            isGuest={isAccessLocked}
            authUser={authUser}
            authToken={authToken}
            onOpenAuth={() => openAuthModal(isSubscriptionExpired ? 'billing' : 'login', null)}
            onOpenAuthMode={(mode) => openAuthModal(isSubscriptionExpired ? 'billing' : mode, null)}
            activeLayoutBlueprintName={activeLayoutBlueprint?.name || null}
            onOpenWeeklyLibrary={handleOpenWeeklyLibraryCallback}
            onOpenOerPlatformSearch={handleOpenOerSearchCallback}
            onOpenHocLieuGdtc={() => handleOpenHocLieuGdtc(null)}
            onOpenAdminMarketing={isAdminOwner ? () => handleOpenAdminMarketing() : undefined}
            pendingMarketingApprovalCount={isAdminOwner ? pendingMarketingApprovalCount : 0}
            isHocLieuGdtcOpen={isHocLieuGdtcOpen}
            savedWeeksCount={savedLibraryWeeksCount}
            educationLevel={educationLevel}
            onChangeEducationLevel={(nextLevel) => {
              handleChangeEducationLevel(nextLevel);
              showToast(
                nextLevel === 'thpt'
                  ? bi(
                      'Đã chuyển sang phân hệ GDTC THPT (Lớp 10–12 · Chuẩn CV 5512)!',
                      'Switched to High School PE (Grades 10–12)!'
                    )
                  : nextLevel === 'thcs'
                    ? bi(
                        'Đã chuyển sang phân hệ GDTC THCS (Lớp 6–9 · Chuẩn CV 5512)!',
                        'Switched to Middle School PE (Grades 6–9)!'
                      )
                    : bi(
                        'Đã quay lại phân hệ GDTC Tiểu học (Lớp 1–5 · Chuẩn CV 2345)!',
                        'Switched to Primary PE (Grades 1–5)!'
                      )
              );
            }}
          />
        )}

        <main
          className={`relative z-20 flex-1 min-w-0 w-full mx-auto py-4 sm:py-5 pb-24 md:pb-10 flex flex-col ${
            activeTab === 'tab-scan' && educationLevel === 'primary' && !isLandingView
              ? 'max-w-none px-3 sm:px-6 lg:px-14'
              : 'max-w-[1440px] px-3 sm:px-6 lg:px-8 sm:py-6'
          }`}
        >
          {/* Instant subtle progress bar while switching heavy tabs */}
          {isTabPending && (
            <div className="fixed top-0 left-0 right-0 z-[70] h-1 bg-blue-100/70 overflow-hidden pointer-events-none no-print">
              <div className="h-full w-1/2 bg-gradient-to-r from-blue-500 via-indigo-500 to-emerald-500 animate-pulse rounded-r-full" />
            </div>
          )}

          {/* Unified 1-Row Context & Support Bar (Workspace Mode Only — Replaces 5 Stacked Bars) */}
          {!isLandingView && (
            <div className="mb-4 space-y-2.5 no-print">
              <div
                role="navigation"
                aria-label={bi('Thanh ngữ cảnh cấp học và tiện ích hỗ trợ', 'Education levels and workspace utilities')}
                className="rounded-2xl bg-white/95 border border-slate-200/90 p-2.5 shadow-2xs grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-center"
              >
                {/* Left Group: 3 Equal-Width Education Level Buttons */}
                <div className="lg:col-span-6 grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-slate-100/90 border border-slate-200/70">
                  <button
                    type="button"
                    onClick={() => {
                      handleChangeEducationLevel('primary');
                      showToast(
                        bi(
                          'Đang ở phân hệ GDTC Tiểu học (Lớp 1–5 · Chuẩn CV 2345)',
                          'Switched to Primary PE (Grades 1–5)'
                        )
                      );
                    }}
                    aria-pressed={educationLevel === 'primary'}
                    className={`w-full min-h-[38px] px-2.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition cursor-pointer ${
                      educationLevel === 'primary'
                        ? 'bg-white text-blue-700 shadow-xs ring-1 ring-slate-200/80'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                    }`}
                  >
                    <BookOpen className="w-3.5 h-3.5 shrink-0 hidden sm:inline" />
                    <span className="truncate">{bi('Tiểu học 1–5', 'Primary 1–5')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      handleChangeEducationLevel('thcs');
                      showToast(
                        bi(
                          'Đã mở phân hệ GDTC THCS (Lớp 6–9 · Chuẩn CV 5512)!',
                          'Switched to Middle School PE (Grades 6–9)!'
                        )
                      );
                    }}
                    aria-pressed={educationLevel === 'thcs'}
                    className={`w-full min-h-[38px] px-2.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition cursor-pointer ${
                      educationLevel === 'thcs'
                        ? 'bg-white text-indigo-700 shadow-xs ring-1 ring-slate-200/80'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                    }`}
                  >
                    <GraduationCap className="w-3.5 h-3.5 shrink-0 hidden sm:inline" />
                    <span className="truncate">{bi('THCS 6–9', 'Middle 6–9')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      handleChangeEducationLevel('thpt');
                      showToast(
                        bi(
                          'Đã mở phân hệ GDTC THPT (Lớp 10–12 · Chuẩn CV 5512)!',
                          'Switched to High School PE (Grades 10–12)!'
                        )
                      );
                    }}
                    aria-pressed={educationLevel === 'thpt'}
                    className={`w-full min-h-[38px] px-2.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition cursor-pointer ${
                      educationLevel === 'thpt'
                        ? 'bg-white text-emerald-700 shadow-xs ring-1 ring-slate-200/80'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                    }`}
                  >
                    <Award className="w-3.5 h-3.5 shrink-0 hidden sm:inline" />
                    <span className="truncate">{bi('THPT 10–12', 'High 10–12')}</span>
                  </button>
                </div>

                {/* Right Group: 4 Equal-Width Support Utility Toggles */}
                <div className="lg:col-span-6 grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setActiveUtilityDrawer((prev) => (prev === 'guide' ? null : 'guide'))
                    }
                    aria-expanded={activeUtilityDrawer === 'guide'}
                    className={`w-full min-h-[38px] px-2.5 py-1.5 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition ${
                      activeUtilityDrawer === 'guide'
                        ? 'bg-blue-600 text-white border-blue-600 shadow-2xs'
                        : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200'
                    }`}
                    title={bi('Mở/Đóng trợ lý AI đọc hướng dẫn của trang hiện tại', 'Toggle AI Audio Guide for this tab')}
                  >
                    <Headphones className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{bi('Hướng dẫn AI', 'AI Guide')}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setActiveUtilityDrawer((prev) => (prev === 'music' ? null : 'music'))
                    }
                    aria-expanded={activeUtilityDrawer === 'music'}
                    className={`w-full min-h-[38px] px-2.5 py-1.5 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition ${
                      activeUtilityDrawer === 'music' || activeSoundTrack
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                        : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200'
                    }`}
                    title={bi('Mở thanh nhạc thư giãn khi soạn bài hoặc Góc Thư Giãn', 'Toggle relaxing focus music bar')}
                  >
                    <Music2 className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">
                      {activeSoundTrack ? bi('Đang phát', 'Playing') : bi('Thư giãn', 'Music')}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setActiveUtilityDrawer((prev) => {
                        const next = prev === 'banner' ? null : 'banner';
                        if (next === 'banner') {
                          setBannerCollapsed(false);
                        }
                        return next;
                      });
                    }}
                    aria-expanded={activeUtilityDrawer === 'banner'}
                    className={`w-full min-h-[38px] px-2.5 py-1.5 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition ${
                      activeUtilityDrawer === 'banner'
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                        : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200'
                    }`}
                    title={bi('Hiện/Ẩn Banner 4 mùa minh họa', 'Toggle 4-Season Hero Banner')}
                  >
                    <ImageIcon className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{bi('Banner 4 mùa', 'Banner')}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      try {
                        const params = new URLSearchParams();
                        if (educationLevel !== 'primary') {
                          params.set('cap', educationLevel);
                        }
                        if (isEn) {
                          params.set('lang', 'en');
                        }
                        const queryStr = params.toString();
                        const shareUrl = `${window.location.origin}${window.location.pathname}${
                          queryStr ? `?${queryStr}` : ''
                        }`;
                        navigator.clipboard?.writeText(shareUrl);
                        showToast(
                          isEn
                            ? `Copied English share link: ${shareUrl}`
                            : `Đã sao chép link vào thẳng ${
                                educationLevel === 'thcs'
                                  ? 'GDTC THCS (6–9)'
                                  : educationLevel === 'thpt'
                                    ? 'GDTC THPT (10–12)'
                                    : 'GDTC Tiểu học (1–5)'
                              }: ${shareUrl}`
                        );
                      } catch {
                        showToast(
                          bi(
                            'Không thể sao chép tự động, thầy cô có thể copy trực tiếp trên thanh địa chỉ trình duyệt.',
                            'Could not copy automatically — please copy the URL from your browser address bar.'
                          )
                        );
                      }
                    }}
                    className="w-full min-h-[38px] px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition"
                    title={bi(
                      'Sao chép đường dẫn mở thẳng cấp học đang chọn để gửi đồng nghiệp qua Zalo / Facebook',
                      'Copy direct share link'
                    )}
                  >
                    <Share2 className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                    <span className="truncate">{bi('Chia sẻ link', 'Share')}</span>
                  </button>
                </div>
              </div>

              {/* Row 2: Global Focused Grade (Khối 1–5) & Week (Tuần 1–35) Bar — Primary Level */}
              {educationLevel === 'primary' && !isEn && (
                <div className="bg-white border border-blue-200/80 rounded-2xl p-2 shadow-2xs grid grid-cols-1 lg:grid-cols-12 items-center gap-2">
                  {/* Left: 5 Equal-Width Grade Selector Buttons */}
                  <div className="lg:col-span-7 grid grid-cols-5 gap-1.5 bg-slate-100/90 p-1 rounded-xl border border-slate-200/70">
                    {([1, 2, 3, 4, 5] as GradeLevel[]).map((g) => {
                      const isActive = safeGradeLevel === g && !isMultiGradeMode;
                      return (
                        <button
                          key={g}
                          type="button"
                          onClick={() => {
                            const nextP = resolvePpctPeriodForWeek(g, week, lessonNum);
                            setIsMultiGradeMode(false);
                            setSelectedBatchGrades([g]);
                            saveBatchGrades([g]);
                            setScanInitialGrade(g);
                            setScanInitialPage(undefined);
                            handleChangeGeneratorContext(week, g, nextP);
                          }}
                          aria-pressed={isActive}
                          className={`w-full min-h-[38px] px-2 py-1.5 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1 whitespace-nowrap transition cursor-pointer ${
                            isActive
                              ? 'bg-blue-600 text-white shadow-xs'
                              : 'text-slate-700 hover:bg-white hover:text-blue-700'
                          }`}
                        >
                          <span>Khối {g}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Right: Week Selector + 1-Grade vs Multi-Grade Toggle */}
                  <div className="lg:col-span-5 grid grid-cols-12 gap-1.5 items-center">
                    <select
                      value={week}
                      aria-label="Chọn tuần dạy"
                      onChange={(e) => {
                        const nw = parseInt(e.target.value, 10);
                        const nextP = resolvePpctPeriodForWeek(safeGradeLevel, nw, lessonNum);
                        handleChangeGeneratorContext(nw, safeGradeLevel, nextP);
                      }}
                      className="col-span-7 w-full min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-300 bg-slate-50 text-xs font-extrabold text-slate-900 focus:border-blue-500 focus:outline-none cursor-pointer tabular-nums"
                    >
                      {Array.from({ length: 35 }, (_, i) => i + 1).map((w) => (
                        <option key={w} value={w}>
                          Tuần {w} (Tiết {(w - 1) * 2 + 1}–{(w - 1) * 2 + 2})
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={() => {
                        setIsMultiGradeMode((prev) => {
                          const next = !prev;
                          if (!next) {
                            setSelectedBatchGrades([safeGradeLevel]);
                            saveBatchGrades([safeGradeLevel]);
                          } else if (selectedBatchGrades.length <= 1) {
                            const preset: GradeLevel[] = [1, 2, 3, 4, 5];
                            setSelectedBatchGrades(preset);
                            saveBatchGrades(preset);
                          }
                          return next;
                        });
                      }}
                      className={`col-span-5 w-full min-h-[40px] px-2.5 py-1.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1 whitespace-nowrap transition cursor-pointer ${
                        isMultiGradeMode
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                          : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-200'
                      }`}
                      title={
                        isMultiGradeMode
                          ? 'Đang bật chế độ gộp nhiều khối — Bấm để quay về chế độ tập trung 1 khối cho gọn'
                          : `Đang tập trung riêng Khối ${safeGradeLevel} (ẩn các khối khác) — Bấm nếu muốn gộp nhiều khối`
                      }
                    >
                      <span className="truncate">
                        {isMultiGradeMode ? `Đang gộp ${selectedBatchGrades.length} khối` : `Chỉ Khối ${safeGradeLevel}`}
                      </span>
                    </button>
                  </div>
                </div>
              )}

              {/* On-Demand Expandable Utility Drawer (Only renders the selected utility — zero stacked clutter) */}
              {activeUtilityDrawer === 'guide' && educationLevel === 'primary' && (
                <TabAudioGuideBar activeTab={activeTab} showToast={showToast} />
              )}

              {activeUtilityDrawer === 'music' && (
                <RelaxMusicInlineBar
                  variant="workspace"
                  contextLabel={bi(
                    'Nhạc thư giãn khi soạn giáo án · Phát liên tục giữa các tab',
                    'Focus music while lesson planning · Plays continuously across tabs'
                  )}
                  onOpenRelaxLounge={handleOpenRelaxLounge}
                />
              )}

              {activeUtilityDrawer === 'banner' && educationLevel === 'primary' && (
                <SeasonalHeroBanner
                  currentWeek={week}
                  onOpenRelaxLounge={handleOpenRelaxLounge}
                  onQuickActionGenerator={() => handleTabChange('tab-generator')}
                  showToast={showToast}
                  authUser={authUser}
                  authToken={authToken}
                />
              )}
            </div>
          )}

          {educationLevel === 'thcs' ? (
            <div className="flex-1 flex flex-col">
              <Suspense
                fallback={
                  <div className="flex-1 flex flex-col items-center justify-center py-16 px-4 text-center">
                    <div className="w-11 h-11 rounded-2xl bg-indigo-50 border border-indigo-200 flex items-center justify-center mb-3 shadow-2xs">
                      <Loader2 className="w-5 h-5 text-indigo-600 animate-spin" />
                    </div>
                    <p className="text-sm font-bold text-slate-800">
                      {bi('Đang mở Không gian Soạn giáo án THCS (6–9)...', 'Loading Middle School PE Studio (Grades 6–9)...')}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {bi('Chuẩn Công văn 5512 · 70 tiết KNTT', 'Multi-Sport Curriculum · Tactical Field Diagrams · Word/PDF')}
                    </p>
                  </div>
                }
              >
                {isEn ? (
                  <EnglishSecondaryStudio
                    level="middle"
                    schoolSettings={englishSchoolSettings}
                    images={images}
                    activeCountry={activeSeaCountry}
                    onOpenCountrySelector={() => setIsCountryOnboardingOpen(true)}
                    onSwitchLevel={(nextLevel) => handleChangeEducationLevel(nextLevel)}
                    showToast={showToast}
                  />
                ) : (
                  <ThcsLessonStudio
                    schoolSettings={schoolSettings}
                    libraryImages={images}
                    onSwitchToPrimary={() => {
                      handleChangeEducationLevel('primary');
                      showToast('Đã quay lại chế độ Soạn giáo án GDTC Tiểu học (Lớp 1–5)!');
                    }}
                    showToast={showToast}
                  />
                )}
              </Suspense>
            </div>
          ) : educationLevel === 'thpt' ? (
            <div className="flex-1 flex flex-col">
              <Suspense
                fallback={
                  <div className="flex-1 flex flex-col items-center justify-center py-16 px-4 text-center">
                    <div className="w-11 h-11 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center mb-3 shadow-2xs">
                      <Loader2 className="w-5 h-5 text-emerald-600 animate-spin" />
                    </div>
                    <p className="text-sm font-bold text-slate-800">
                      {bi('Đang mở Không gian Soạn giáo án THPT (10–12)...', 'Loading High School PE Studio (Grades 10–12)...')}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {bi('Chuẩn Công văn 5512 · 5 môn Thể thao tự chọn KNTT', 'Elective Sports · Performance Analytics · Word/PDF')}
                    </p>
                  </div>
                }
              >
                {isEn ? (
                  <EnglishSecondaryStudio
                    level="high"
                    schoolSettings={englishSchoolSettings}
                    images={images}
                    activeCountry={activeSeaCountry}
                    onOpenCountrySelector={() => setIsCountryOnboardingOpen(true)}
                    onSwitchLevel={(nextLevel) => handleChangeEducationLevel(nextLevel)}
                    showToast={showToast}
                  />
                ) : (
                  <ThptLessonStudio
                    schoolSettings={schoolSettings}
                    libraryImages={images}
                    onSwitchLevel={(nextLevel) => {
                      handleChangeEducationLevel(nextLevel);
                      showToast(
                        nextLevel === 'thcs'
                          ? 'Đã chuyển sang chế độ Soạn giáo án GDTC THCS (Lớp 6–9 · Chuẩn CV 5512)!'
                          : nextLevel === 'primary'
                            ? 'Đã quay lại chế độ Soạn giáo án GDTC Tiểu học (Lớp 1–5 · Chuẩn CV 2345)!'
                            : 'Đang ở chế độ Soạn giáo án GDTC THPT (Lớp 10–12)!'
                      );
                    }}
                    showToast={showToast}
                  />
                )}
              </Suspense>
            </div>
          ) : (
            <>
              <div key={activeTab} className={`flex-1 flex flex-col transition-opacity duration-150 ${isTabPending ? 'opacity-85' : 'opacity-100'}`}>
              <Suspense
                fallback={
                  <div className="flex-1 flex flex-col items-center justify-center py-16 px-4 text-center">
                    <div className="w-11 h-11 rounded-2xl bg-blue-50 border border-blue-200 flex items-center justify-center mb-3 shadow-2xs">
                      <Loader2 className="w-5 h-5 text-blue-600 animate-spin" />
                    </div>
                    <p className="text-sm font-bold text-slate-800">
                      {bi('Đang mở phân hệ...', 'Loading workspace...')}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {bi('Tối ưu tốc độ cho máy tính & điện thoại', 'Optimized for desktop & mobile devices')}
                    </p>
                  </div>
                }
              >
              {activeTab === 'tab-scan' && (
          isEn ? (
            <EnglishScannerWorkspace
              onUploadVisual={handleUploadEnglishVisual}
              onGoToVisuals={() => handleTabChange('tab-img-library')}
            />
          ) : isAccessLocked || !canUseImageScan ? (
            <LockedFeatureGate
              badgeText={
                !isAccessLocked && !canUseImageScan
                  ? 'Tạm khóa bởi Quản trị viên · Tab 1'
                  : isSubscriptionExpired
                  ? 'Tính Năng Pro · Tab 1'
                  : 'Tab 1 · Bóc Tách SGK'
              }
              title={
                !isAccessLocked && !canUseImageScan
                  ? getAppFeatureDefinition('image_scan').lockedTitle
                  : 'Tab 1 · Quét & Bóc Tách Ảnh Từ SGK Điện Tử'
              }
              description={
                !isAccessLocked && !canUseImageScan
                  ? getAppFeatureDefinition('image_scan').lockedMessage
                  : isSubscriptionExpired
                  ? 'Giai đoạn trải nghiệm miễn phí 1 học kỳ đã kết thúc. Vui lòng nhập mã kích hoạt hoặc liên hệ tác giả để tiếp tục sử dụng tính năng quét SGK & phân tích Gemini Vision AI.'
                  : 'Đăng nhập 1 chạm bằng tài khoản cá nhân (không cần mật khẩu) để mở khóa miễn phí trọn 1 học kỳ toàn bộ tính năng quét SGK Khối 1–5, làm sạch nền AI và phân tích kỹ thuật Gemini Vision.'
              }
              highlights={getAppFeatureDefinition('image_scan').highlights}
              onRegister={() =>
                openAuthModal(
                  !isAccessLocked || isSubscriptionExpired ? 'billing' : 'register',
                  'Quét & Bóc Tách Ảnh SGK (Tab 1)'
                )
              }
              onLogin={() =>
                openAuthModal(
                  !isAccessLocked || isSubscriptionExpired ? 'billing' : 'login',
                  'Quét & Bóc Tách Ảnh SGK (Tab 1)'
                )
              }
              onFallbackTab={() => handleTabChange('tab-generator')}
            />
          ) : (
            <TabScan
              images={images}
              onImageExtracted={handleImageExtracted}
              onNavigateToGallery={() => handleTabChange('tab-img-library')}
              onAnalyzeVision={handleAnalyzeVision}
              onOpenSmartClean={handleOpenSmartClean}
              onOpenBatchUpload={() => {
                handleTabChange('tab-img-library');
              }}
              showToast={showToast}
              initialGrade={scanInitialGrade || safeGradeLevel}
              initialPage={scanInitialPage}
              singleGradeFocus={!isMultiGradeMode}
            />
          )
        )}

        {activeTab === 'tab-img-library' && (
          isEn ? (
            <EnglishVisualLibrary
              images={images}
              activeCountry={activeSeaCountry}
              onAttachImageToLesson={handleAttachEnglishVisual}
              onUploadImages={handleUploadMultipleEnglishVisuals}
              onDeleteImage={handleDeleteEnglishVisual}
              onOpenAiStudio={(refImg) => handleOpenHocLieuGdtc(refImg || null)}
              showToast={showToast}
            />
          ) : (
            <TabImageLibrary
              images={images}
              setImages={setImages}
              onOpenSelectCellModal={handleOpenSelectCellModal}
              onOpenAiRecreate={(targetImg) => handleOpenHocLieuGdtc(targetImg)}
              onAnalyzeVision={handleAnalyzeVision}
              onOpenSmartClean={handleOpenSmartClean}
              onOpenCloudSync={() => setIsBackupRestoreOpen(true)}
              cloudSyncConnected={Boolean(cloudGoogleUser && cloudSessionConsented)}
              cloudSyncing={cloudSyncStatus.phase === 'syncing'}
              isAdminOwner={isAdminOwner}
              repoSyncState={repoSyncState}
              onPublishLibraryToRepo={() =>
                handlePublishLibraryToRepo({ force: true, notifyToast: true, interactive: true })
              }
              showToast={showToast}
              isGuest={isAccessLocked}
              canDownloadHighQuality={canDownloadHdHocLieu}
              onOpenContactUpgrade={() =>
                openAuthModal('billing', 'Mở khóa tải học liệu chất lượng cao')
              }
              onRequireAuth={(feature) => requireAuth(feature)}
              focusedGrade={safeGradeLevel}
              singleGradeFocus={!isMultiGradeMode}
            />
          )
        )}

        {activeTab === 'tab-extract' && (
          isEn ? (
            <EnglishMasterTemplateView
              plan={englishPrimaryPlan}
              onGoToPlanner={() => handleTabChange('tab-generator')}
              onGoToExport={() => handleTabChange('tab-export')}
            />
          ) : isAccessLocked ? (
            <LockedFeatureGate
              badgeText={isSubscriptionExpired ? 'Tính Năng Pro · Tab 3' : 'Tab 3 · Sửa Giáo Án Mẫu'}
              title="Tab 3 · Giáo Án Mẫu & Chỉnh Sửa Trực Tiếp 4 Cột"
              description={
                isSubscriptionExpired
                  ? 'Giai đoạn trải nghiệm miễn phí 1 học kỳ đã kết thúc. Toàn bộ giáo án cũ của thầy/cô vẫn an toàn ở Tab 6. Vui lòng nhập mã kích hoạt hoặc liên hệ tác giả để mở lại chỉnh sửa trực tiếp 4 cột & nạp mẫu riêng.'
                  : 'Đăng nhập 1 chạm (không cần mật khẩu) để trải nghiệm miễn phí trọn 1 học kỳ không gian chỉnh sửa trực tiếp 4 cột chuẩn Công văn 5512 và nạp mẫu giáo án riêng.'
              }
              highlights={[
                'Sửa trực tiếp toàn bộ bảng 4 cột chuẩn 1:1 (Nội dung · LVĐ · GV · HS)',
                'Quản lý, chỉnh sửa và áp dụng bộ sưu tập Mẫu giáo án mới từ người dùng',
                'Đính kèm, thay thế ảnh động tác & sơ đồ đội hình ngay trên từng dòng',
                'Chuyển nhanh giáo án mẫu đã hoàn thiện sang Tuần mới (Tab 5)'
              ]}
              onRegister={() =>
                openAuthModal(isSubscriptionExpired ? 'billing' : 'register', 'Giáo Án Mẫu & Sửa Trực Tiếp (Tab 3)')
              }
              onLogin={() =>
                openAuthModal(isSubscriptionExpired ? 'billing' : 'login', 'Giáo Án Mẫu & Sửa Trực Tiếp (Tab 3)')
              }
              onFallbackTab={() => handleTabChange('tab-generator')}
            />
          ) : (
            <TabExtractSample
              currentMasterPlan={currentMasterPlan}
              setCurrentMasterPlan={setCurrentMasterPlan}
              userImages={images}
              userCustomTemplates={userCustomTemplates}
              activeCustomTemplateId={activeCustomTemplateId}
              onSelectCustomTemplate={handleSelectCustomTemplate}
              onUpdateCustomTemplate={handleUpdateCustomTemplate}
              onDeleteCustomTemplate={handleDeleteCustomTemplate}
              onOpenImport={() => setIsImportModalOpen(true)}
              onApplyMasterToGenerator={(plan) => {
                const targetWeek = plan.week + 1;
                const targetLesson = plan.lessonNum + 2;
                loadedPlanKeyRef.current = getPlanVersionKey(targetWeek, plan.grade, targetLesson);
                skipNextAutoDraftRef.current = true;
                setGrade(plan.grade);
                setLessonNum(targetLesson);
                setWeek(targetWeek);
                setTopic(plan.topic);
                setTitle(plan.title);
                setLessonRows(JSON.parse(JSON.stringify(plan.rows)));
                setActiveTab('tab-generator');
                showToast(`Đã chuyển giáo án mẫu sang Trình tạo bài giảng (Tuần ${targetWeek})!`);
              }}
              focusedGrade={safeGradeLevel}
              singleGradeFocus={!isMultiGradeMode}
              showToast={showToast}
            />
          )
        )}

        {activeTab === 'tab-library' && (
          isEn ? (
            <EnglishScenarioLibrary onInsertScenario={handleInsertEnglishScenario} />
          ) : (
            <TabScenarioLibrary
              scenarios={scenarios}
              setScenarios={setScenarios}
              onOpenAddModal={() => {
                if (isAccessLocked) {
                  requireAuth('Thêm kịch bản giảng dạy mới');
                  return;
                }
                setScenarioToEdit(null);
                setIsScenarioModalOpen(true);
              }}
              onEditScenario={(sc) => {
                if (isAccessLocked) {
                  requireAuth('Chỉnh sửa kịch bản giảng dạy');
                  return;
                }
                setScenarioToEdit(sc);
                setIsScenarioModalOpen(true);
              }}
              onInsertToLesson={(sc) => {
                if (isAccessLocked) {
                  requireAuth('Chèn kịch bản vào giáo án tuần này');
                  return;
                }
                handleInsertScenarioToLesson(sc);
              }}
              showToast={showToast}
              isGuest={isAccessLocked}
              onRequireAuth={(feature) => requireAuth(feature)}
              focusedGrade={safeGradeLevel}
              singleGradeFocus={!isMultiGradeMode}
            />
          )
        )}

        {activeTab === 'tab-generator' && (
          isEn ? (
            <EnglishLessonPlanner
              plan={englishPrimaryPlan}
              onChangePlan={setEnglishPrimaryPlan}
              onSelectGradeWeek={handleSelectEnglishGradeWeek}
              onRegenerate={() => {
                setEnglishPrimaryPlan(
                  buildEnglishPrimaryLesson(
                    englishPrimaryPlan.grade,
                    englishPrimaryPlan.week,
                    englishPrimaryPlan.period,
                    images
                  )
                );
                showToast('Regenerated fresh English PE lesson plan with formations & visuals!');
              }}
              onGoToExport={() => handleTabChange('tab-export')}
              onGoToScenarios={() => handleTabChange('tab-library')}
              onGoToVisuals={() => handleTabChange('tab-img-library')}
              onOpenRelaxLounge={handleOpenRelaxLounge}
              schoolSettings={englishSchoolSettings}
              activeCountry={activeSeaCountry}
              onOpenCountrySelector={() => setIsCountryOnboardingOpen(true)}
              onLoadCountryUnit={handleLoadCountryUnitIntoPlanner}
              showToast={showToast}
            />
          ) : (
          <TabGenerator
            week={week}
            setWeek={setWeek}
            grade={grade}
            setGrade={setGrade}
            lessonNum={lessonNum}
            setLessonNum={setLessonNum}
            topic={topic}
            setTopic={setTopic}
            title={title}
            setTitle={setTitle}
            lessonRows={lessonRows}
            setLessonRows={setLessonRows}
            scenarios={scenarios}
            images={images}
            currentMasterPlan={currentMasterPlan}
            onChangeLessonContext={handleChangeGeneratorContext}
            planVersionStore={planVersionStore}
            onSaveOfficialVersion={(plan, label, markAsBest, baseline, forceNew) => {
              if (isAccessLocked) {
                requireAuth('Lưu phiên bản giáo án mới');
                return;
              }
              return handleSaveOfficialVersion(plan, 'tab-generator', label, markAsBest, baseline, forceNew);
            }}
            onLoadPlanVersion={(planKey, versionId) => {
              if (isAccessLocked) {
                requireAuth('Tải phiên bản từ Lịch sử');
                return;
              }
              handleLoadPlanVersion(planKey, versionId);
            }}
            onToggleBestVersion={(planKey, versionId) => {
              if (isAccessLocked) {
                requireAuth('Đánh dấu phiên bản hoàn hảo nhất');
                return;
              }
              handleToggleBestVersion(planKey, versionId);
            }}
            onDeletePlanVersion={(planKey, versionId) => {
              if (isAccessLocked) {
                requireAuth('Xóa phiên bản trong Lịch sử');
                return;
              }
              handleDeletePlanVersion(planKey, versionId);
            }}
            onPruneOldVersions={handlePrunePlanVersions}
            userCustomTemplates={userCustomTemplates}
            activeCustomTemplateId={activeCustomTemplateId}
            onApplyCustomTemplate={(tpl) => {
              if (isAccessLocked) {
                requireAuth('Sử dụng mẫu giáo án mới từ người dùng');
                return;
              }
              handleApplyCustomTemplateToGenerator(tpl);
            }}
            onSwitchToExport={handleSwitchToExportFromGenerator}
            onSwitchToMasterTemplate={() => handleTabChange('tab-extract')}
            onNavigateToScan={handleNavigateToScanFromLesson}
            onAutoSaveGeneratedPlan={handleAutoSaveGeneratedPlan}
            onOpenWeeklyLibrary={() => setIsWeeklyLibraryOpen(true)}
            selectedBatchGrades={isMultiGradeMode ? selectedBatchGrades : [safeGradeLevel]}
            onChangeBatchGrades={handleChangeBatchGrades}
            singleGradeFocus={!isMultiGradeMode}
            onEnableMultiGradeMode={() => {
              setIsMultiGradeMode(true);
              if (selectedBatchGrades.length <= 1) {
                handleChangeBatchGrades([1, 2, 3, 4, 5]);
              }
            }}
            resolveWeekPlansForBatch={resolveWeekPlansForBatchApp}
            onBatchSavePlans={handleBatchSavePlansFromGenerator}
            versionRefreshNonce={versionRefreshNonce}
            showToast={showToast}
            onOpenImport={() =>
              isAccessLocked ? requireAuth('Nạp & phân tích đa nhiệm file Giáo án mới') : setIsImportModalOpen(true)
            }
            isGuest={isAccessLocked}
            onRequireAuth={(feature) => requireAuth(feature)}
            onOpenRelaxLounge={handleOpenRelaxLounge}
          />
          )
        )}

        {activeTab === 'tab-export' && (
          isEn ? (
            <EnglishExportPrintView
              plan={englishPrimaryPlan}
              onChangePlan={setEnglishPrimaryPlan}
              onSelectGradeWeek={handleSelectEnglishGradeWeek}
              schoolSettings={englishSchoolSettings}
              onUpdateSchoolSettings={(newSettings) => {
                handleSaveEnglishSchoolSettings(newSettings);
              }}
              onOpenRelaxLounge={handleOpenRelaxLounge}
              onGoToPlanner={() => handleTabChange('tab-generator')}
              activeCountry={activeSeaCountry}
              showToast={showToast}
            />
          ) : (
          <TabExportPrint
            week={week}
            grade={grade}
            lessonNum={lessonNum}
            topic={topic}
            title={title}
            lessonRows={lessonRows}
            schoolSettings={schoolSettings}
            onUpdateSchoolSettings={(newSettings) => {
              if (isAccessLocked) return;
              setSchoolSettings(newSettings);
              setAppStateDB('school_settings', newSettings);
            }}
            currentMasterPlan={currentMasterPlan}
            allMasterPlans={allMasterPlans}
            onUpdateMasterPlanItem={handleUpdateSingleMasterPlan}
            planVersionStore={planVersionStore}
            versionRefreshNonce={versionRefreshNonce}
            onAutoSaveDraftPlans={(plans) => handleAutoSaveDraftPlans(plans, 'tab-export')}
            onSaveOfficialVersion={(plan, label, markAsBest, baseline, forceNew) => {
              if (isAccessLocked) {
                requireAuth('Lưu phiên bản giáo án mới');
                return;
              }
              return handleSaveOfficialVersion(plan, 'tab-export', label, markAsBest, baseline, forceNew);
            }}
            onSaveMultipleOfficialVersions={(plans) => {
              if (isAccessLocked) {
                requireAuth('Lưu bộ giáo án 5 khối vào Lịch sử & Cơ sở dữ liệu');
                return;
              }
              handleSaveMultipleOfficialVersions(plans, 'tab-export');
            }}
            onLoadPlanVersion={(planKey, versionId) => {
              if (isAccessLocked) {
                requireAuth('Tải phiên bản từ Lịch sử');
                return;
              }
              handleLoadPlanVersion(planKey, versionId);
            }}
            onToggleBestVersion={(planKey, versionId) => {
              if (isAccessLocked) {
                requireAuth('Đánh dấu phiên bản hoàn hảo nhất');
                return;
              }
              handleToggleBestVersion(planKey, versionId);
            }}
            onDeletePlanVersion={(planKey, versionId) => {
              if (isAccessLocked) {
                requireAuth('Xóa phiên bản trong Lịch sử');
                return;
              }
              handleDeletePlanVersion(planKey, versionId);
            }}
            onPruneOldVersions={handlePrunePlanVersions}
            onActiveWeekChange={(nw) => {
              const nextPeriod = resolvePpctPeriodForWeek(safeGradeLevel, nw, lessonNum);
              handleChangeGeneratorContext(nw, safeGradeLevel, nextPeriod);
            }}
            selectedBatchGrades={isMultiGradeMode ? selectedBatchGrades : [safeGradeLevel]}
            onChangeBatchGrades={handleChangeBatchGrades}
            singleGradeFocus={!isMultiGradeMode}
            onToggleMultiGradeMode={() => {
              setIsMultiGradeMode((prev) => {
                const next = !prev;
                if (!next) {
                  setSelectedBatchGrades([safeGradeLevel]);
                  saveBatchGrades([safeGradeLevel]);
                } else if (selectedBatchGrades.length <= 1) {
                  handleChangeBatchGrades([1, 2, 3, 4, 5]);
                }
                return next;
              });
            }}
            userCustomTemplates={userCustomTemplates}
            activeCustomTemplateId={activeCustomTemplateId}
            onSelectCustomTemplate={(id) => {
              if (isAccessLocked) {
                requireAuth('Xem & sử dụng Mẫu giáo án mới từ người dùng');
                return;
              }
              setActiveCustomTemplateId(id);
              setAppStateDB('active_custom_template_id', id).catch(() => {});
            }}
            onUpdateUserCustomTemplate={(tpl) => {
              if (isAccessLocked) return;
              handleUpdateCustomTemplate(tpl);
            }}
            onOpenImportModal={() =>
              isAccessLocked ? requireAuth('Nạp & phân tích đa nhiệm file Giáo án mới') : setIsImportModalOpen(true)
            }
            images={images}
            showToast={showToast}
            onUpdateMasterPlan={(updated) => {
              skipNextAutoDraftRef.current = true;
              setCurrentMasterPlan(updated);
              setLessonRows(JSON.parse(JSON.stringify(updated.rows)));
            }}
            onNavigateToLibrary={() => handleTabChange('tab-img-library')}
            onOpenGoogleDrive={(bundle) => {
              if (isAccessLocked) {
                requireAuth('Đồng bộ & lưu trữ giáo án lên Google Drive');
                return;
              }
              setGoogleDriveBundle(bundle || null);
              setIsGoogleDriveOpen(true);
            }}
            onNavigateToGenerator={() => handleTabChange('tab-generator')}
            isGuest={isAccessLocked}
            onRequireAuth={(feature) => requireAuth(feature)}
            activeLayoutBlueprint={activeLayoutBlueprint}
            onClearActiveLayoutBlueprint={() => handleActivateLayoutBlueprint(null)}
            onNavigateToTemplateLab={() => handleTabChange('tab-template-lab')}
            onOpenWeeklyLibrary={() => setIsWeeklyLibraryOpen(true)}
            onOpenOerPlatformSearch={() => setIsOerSearchOpen(true)}
            onOpenRelaxLounge={handleOpenRelaxLounge}
            semesterBundleTrigger={semesterBundleTrigger}
          />
          )
        )}

        {activeTab === 'tab-template-lab' && (
          isEn ? (
            <EnglishTemplateLab
              onGoToExport={() => handleTabChange('tab-export')}
              showToast={showToast}
            />
          ) : !canUseTemplateLab ? (
            <LockedFeatureGate
              badgeText="Tạm khóa bởi Quản trị viên · Thử mẫu"
              title={getAppFeatureDefinition('template_lab').lockedTitle}
              description={getAppFeatureDefinition('template_lab').lockedMessage}
              highlights={getAppFeatureDefinition('template_lab').highlights}
              onRegister={() => openAuthModal('billing', 'Mở khóa Phòng Thử Mẫu Giáo Án')}
              onLogin={() => openAuthModal(authUser ? 'billing' : 'login', 'Mở khóa Phòng Thử Mẫu Giáo Án')}
              onFallbackTab={() => handleTabChange('tab-generator')}
            />
          ) : (
            <TabTemplateLab
              blueprints={layoutBlueprints}
              activeBlueprintId={activeLayoutBlueprintId}
              onSaveBlueprint={handleSaveLayoutBlueprint}
              onUpdateBlueprint={handleUpdateLayoutBlueprint}
              onDeleteBlueprint={handleDeleteLayoutBlueprint}
              onActivateBlueprint={handleActivateLayoutBlueprint}
              onSaveUserTemplate={handleSaveUserTemplate}
              onNavigateToExport={() => handleTabChange('tab-export')}
              currentMasterPlan={{
                ...currentMasterPlan,
                grade,
                week,
                lessonNum,
                topic,
                title,
                rows: lessonRows
              }}
              allMasterPlans={allMasterPlans}
              images={images}
              schoolSettings={schoolSettings}
              showToast={showToast}
            />
          )
        )}

        {activeTab === 'tab-intro' && (
          <TabIntro
            onNavigateTab={handleTabChange}
            onOpenImport={() =>
              isAccessLocked ? requireAuth('Nạp & phân tích đa nhiệm file Giáo án mới') : setIsImportModalOpen(true)
            }
            onOpenAuth={() => openAuthModal(isSubscriptionExpired ? 'billing' : 'login', null)}
            onOpenAuthMode={(mode) => openAuthModal(isSubscriptionExpired ? 'billing' : mode, null)}
            onOpenFormationStudio={() =>
              isAccessLocked ? requireAuth('Studio thiết kế & tự vẽ Sơ đồ đội hình') : setIsGlobalStudioOpen(true)
            }
            onOpenSettings={() =>
              isAccessLocked ? requireAuth('Cài đặt thông tin Trường & Giáo viên') : setIsSettingsOpen(true)
            }
            onOpenSemesterBundle={(targetGrade, targetScope) => {
              if (isAccessLocked) {
                requireAuth('Tải trọn bộ giáo án theo Khối, Học kỳ & Giáo án tích hợp năm học');
                return;
              }
              setGrade(targetGrade);
              setActiveTab('tab-export');
              setSemesterBundleTrigger({
                grade: targetGrade,
                scope: targetScope,
                nonce: Date.now(),
              });
            }}
            onOpenGradeTextbook={(targetGrade) => {
              handleNavigateToScanFromLesson(targetGrade);
            }}
            onOpenWeeklyLibrary={() => setIsWeeklyLibraryOpen(true)}
            onOpenOerPlatformSearch={() => setIsOerSearchOpen(true)}
            onOpenHocLieuGdtc={() => handleOpenHocLieuGdtc(null)}
            onOpenFormationLibrary={() =>
              isEn
                ? setIsGlobalFormationLibraryOpen(true)
                : isAccessLocked
                  ? requireAuth('Kho 32+ sơ đồ đội hình & chèn vào giáo án')
                  : setIsGlobalFormationLibraryOpen(true)
            }
            onOpenGoogleDrive={() => {
              if (isAccessLocked) {
                requireAuth('Đồng bộ & lưu trữ giáo án lên Google Drive');
                return;
              }
              setGoogleDriveBundle(null);
              setIsGoogleDriveOpen(true);
            }}
            onOpenBackupRestore={() => setIsBackupRestoreOpen(true)}
            onOpenRelaxLounge={(tab) => setRelaxLoungeState({ isOpen: true, tab: tab || 'audio' })}
            onOpenPpctManager={() => {
              if (isEn) {
                setIsWeeklyLibraryOpen(true);
                return;
              }
              handleTabChange('tab-export');
              showToast('Chuyển đến Xem trước & Rà soát Phân phối chương trình (PPCT) 5 khối!');
            }}
            savedWeeksCount={savedLibraryWeeksCount}
            showToast={showToast}
            isGuest={isAccessLocked}
            activeSeaCountry={isEn ? activeSeaCountry : undefined}
            onOpenCountrySelector={() => setIsCountryOnboardingOpen(true)}
            onLoadCountryUnit={handleLoadCountryUnitIntoPlanner}
            liveStats={{
              imageCount: images.length,
              planCount: Object.keys(allMasterPlans || {}).length,
              savedVersionCount: Object.values(planVersionStore.versionsByPlanKey || {}).reduce(
                (sum, list) => sum + list.length,
                0
              )
            }}
          />
        )}

        {activeTab === 'tab-feedback' && (
          isEn ? (
            <EnglishFeedbackView
              defaultTeacherName={
                englishSchoolSettings.teacherName && englishSchoolSettings.teacherName !== 'PE Educator'
                  ? englishSchoolSettings.teacherName
                  : ''
              }
              showToast={showToast}
            />
          ) : (
            <TabFeedback
              authUser={authUser}
              defaultTeacherName={schoolSettings.teacherName}
              defaultSchoolName={schoolSettings.schoolName}
              showToast={showToast}
            />
          )
        )}
        </Suspense>
        </div>
            </>
          )}

        <AppFooterBanner
          authUser={authUser}
          schoolSettings={isEn ? englishSchoolSettings : schoolSettings}
          currentWeek={isEn ? englishPrimaryPlan.week : week}
          imageCount={images.length}
          savedWeeksCount={savedLibraryWeeksCount}
          onOpenSettings={handleOpenSettingsCallback}
          onOpenWeeklyLibrary={handleOpenWeeklyLibraryCallback}
          onSelectTab={handleTabChange}
          fullWidthBanner={activeTab === 'tab-scan' && educationLevel === 'primary' && !isLandingView}
        />
        </main>
      </div>

      {/* Lazy-mounted Modals: only downloaded & mounted when actually opened */}
      <ModalErrorBoundary isEn={isEn}>
      <Suspense fallback={null}>
        {isSettingsOpen && (
          <SettingsModal
            isOpen={isSettingsOpen}
            onClose={() => setIsSettingsOpen(false)}
            settings={isEn ? englishSchoolSettings : schoolSettings}
            onSave={(newSettings) => {
              if (isEn) {
                handleSaveEnglishSchoolSettings(newSettings);
              } else {
                setSchoolSettings(newSettings);
              }
              showToast(bi('Đã lưu thông tin nhà trường và giáo viên!', 'Saved school & PE educator profile!'));
            }}
          />
        )}

        {isEn && isCountryOnboardingOpen && (
          <CountryOnboardingModal
            isOpen={isCountryOnboardingOpen}
            currentCountryCode={selectedSeaCountryCode}
            canDismiss={Boolean(selectedSeaCountryCode)}
            onSelectCountry={handleSelectSeaCountry}
            onClose={() => setIsCountryOnboardingOpen(false)}
          />
        )}

        {isSelectCellModalOpen && (
          <SelectCellModal
            isOpen={isSelectCellModalOpen}
            onClose={() => {
              setIsSelectCellModalOpen(false);
              setImageToAttach(null);
            }}
            imageItem={imageToAttach}
            lessonRows={lessonRows}
            onConfirm={handleConfirmAttachImage}
            getMatchingMultiGradeTargets={getMatchingMultiGradeGameTargets}
            onConfirmAllMatchingGrades={handleConfirmAttachImageForAllMatchingGrades}
          />
        )}

        {isScenarioModalOpen && (
          <ScenarioModal
            isOpen={isScenarioModalOpen}
            onClose={() => {
              setIsScenarioModalOpen(false);
              setScenarioToEdit(null);
            }}
            scenarioToEdit={scenarioToEdit}
            onSave={handleSaveScenario}
          />
        )}

        {isVisionModalOpen && (
          <VisionAnalysisModal
            isOpen={isVisionModalOpen}
            onClose={() => {
              setIsVisionModalOpen(false);
              setVisionImage(null);
              setVisionResult(null);
            }}
            imageItem={visionImage}
            analysis={visionResult}
            lessonRows={lessonRows}
            onApplyToLesson={handleApplyVisionToLesson}
          />
        )}

        {isImportModalOpen &&
          (isEn ? (
            <EnglishImportModal
              isOpen={isImportModalOpen}
              onClose={() => setIsImportModalOpen(false)}
              plan={englishPrimaryPlan}
              onApplyImportedText={(newTitle, bodyText) => {
                setEnglishPrimaryPlan((prev) => {
                  const nextRows = prev.rows.map((r, idx) =>
                    idx === 2
                      ? {
                          ...r,
                          teacherStudentActivity: `${r.teacherStudentActivity}\n\n[Imported Notes]\n${bodyText}`
                        }
                      : r
                  );
                  return { ...prev, lessonTitle: newTitle, rows: nextRows };
                });
                setActiveTab('tab-generator');
                setVisualTab('tab-generator');
                showToast(`Applied imported lesson notes to "${newTitle}"!`);
              }}
              showToast={showToast}
            />
          ) : (
            <ImportLessonModal
              isOpen={isImportModalOpen}
              onClose={() => setIsImportModalOpen(false)}
              onSaveUserTemplate={handleSaveUserTemplate}
              showToast={showToast}
            />
          ))}

        {isAuthModalOpen &&
          (isEn && !forceFullAuthModalInEn && authModalMode !== 'admin' ? (
            <EnglishAccountModal
              isOpen={isAuthModalOpen}
              onClose={() => {
                setIsAuthModalOpen(false);
                setForceFullAuthModalInEn(false);
                setAuthGateReason(null);
              }}
              schoolSettings={englishSchoolSettings}
              teacherEmail={authUser?.email || null}
              isAdminOwner={isAdminOwner}
              onOpenSchoolSettings={() => setIsSettingsOpen(true)}
              onOpenBackupRestore={() => setIsBackupRestoreOpen(true)}
              onOpenFullAuth={() => {
                setAuthModalMode('login');
                setForceFullAuthModalInEn(true);
              }}
              onOpenAdminPanel={() => {
                setAuthModalMode('admin');
                setForceFullAuthModalInEn(true);
              }}
              onOpenFeedback={() => {
                setIsAuthModalOpen(false);
                setForceFullAuthModalInEn(false);
                setAuthGateReason(null);
                handleTabChange('tab-feedback');
              }}
            />
          ) : (
            <AuthModal
              isOpen={isAuthModalOpen}
              onClose={() => {
                setIsAuthModalOpen(false);
                setForceFullAuthModalInEn(false);
                setAuthGateReason(null);
              }}
              initialMode={authModalMode}
              gateReason={authGateReason}
              defaultSchoolName={isGuest ? '' : schoolSettings.schoolName}
              defaultTeacherName={isGuest ? '' : schoolSettings.teacherName}
              onAuthSuccess={async (mode) => {
                setAuthGateReason(null);
                lastPulledUserIdRef.current = null;
                setIsAuthorWelcomeOpen(true);
                if (mode === 'register') {
                  showToast(
                    isEn
                      ? '☁️ Account created successfully! Your educator profile & workspace are ready.'
                      : '☁️ Đã tạo tài khoản thành công và tự động cập nhật tên người soạn & đơn vị theo tài khoản!'
                  );
                } else {
                  showToast(
                    isEn
                      ? '☁️ Signed in successfully and synced your educator workspace!'
                      : '☁️ Đã đăng nhập và đồng bộ thông tin giáo viên & dữ liệu từ tài khoản!'
                  );
                }
              }}
              onManualSyncUp={async () => {
                const ok = await pushWorkspace(buildWorkspaceSnapshot());
                if (ok) {
                  showToast(
                    isEn
                      ? '☁️ Synced your current lesson workspace to the cloud!'
                      : '☁️ Đã đồng bộ dữ liệu giáo án hiện tại lên máy chủ!'
                  );
                } else {
                  showToast(
                    isEn
                      ? '⚠️ Could not sync to cloud right now. Please try again.'
                      : '⚠️ Chưa thể đồng bộ lên máy chủ, vui lòng thử lại.'
                  );
                }
              }}
              onNavigateToFeedback={() => {
                setIsAuthModalOpen(false);
                setAuthGateReason(null);
                handleTabChange('tab-feedback');
              }}
              showToast={showToast}
            />
          ))}

        {isAuthorWelcomeOpen && (
          <AuthorPostLoginWelcomeModal
            isOpen={isAuthorWelcomeOpen}
            teacherName={
              authUser?.fullName ||
              (isEn ? englishSchoolSettings.teacherName : schoolSettings.teacherName) ||
              undefined
            }
            onClose={() => setIsAuthorWelcomeOpen(false)}
            onOpenFeedback={() => {
              setIsAuthorWelcomeOpen(false);
              handleTabChange('tab-feedback');
            }}
          />
        )}

        {isSmartCleanOpen && (
          <SmartCleanModal
            isOpen={isSmartCleanOpen}
            onClose={() => {
              setIsSmartCleanOpen(false);
              setCleanImageTarget(null);
            }}
            imageItem={cleanImageTarget}
            onSaveCleanedImage={handleSaveCleanedImage}
            onSaveAsNewImage={handleImageExtracted}
            showToast={showToast}
          />
        )}

        {/* Global Formation Studio Modal */}
        {isGlobalStudioOpen &&
          (isEn ? (
            <EnglishFormationStudioModal
              isOpen={isGlobalStudioOpen}
              onClose={() => setIsGlobalStudioOpen(false)}
              plan={englishPrimaryPlan}
              onApplyFormation={(rowIdx, kind, label) => {
                setEnglishPrimaryPlan((prev) => ({
                  ...prev,
                  rows: prev.rows.map((r, i) =>
                    i === rowIdx ? { ...r, formationKind: kind, formationLabel: label } : r
                  )
                }));
                setActiveTab('tab-generator');
                setVisualTab('tab-generator');
                showToast(`Applied custom formation "${label}" to Phase ${rowIdx + 1}!`);
              }}
              showToast={showToast}
            />
          ) : (
            <FormationStudioModal
              isOpen={isGlobalStudioOpen}
              onClose={() => setIsGlobalStudioOpen(false)}
              targetRowIndex={2}
              libraryImages={images}
              grade={grade}
              onApplyFormationToRow={(rowIdx, customFormation) => {
                setLessonRows((prev) => {
                  const updated = [...prev];
                  if (updated[rowIdx]) {
                    updated[rowIdx] = {
                      ...updated[rowIdx],
                      hsImgUrl: customFormation.svgDataUrl,
                      hsImgTitle: customFormation.name,
                      hsImages: [
                        ...(updated[rowIdx].hsImages || []),
                        {
                          id: `diag_${Date.now()}`,
                          url: customFormation.svgDataUrl,
                          title: customFormation.name,
                          userPinned: true
                        }
                      ],
                      userEditedMedia: true,
                      userClearedHsImages: false
                    };
                  }
                  return updated;
                });
                saveCustomFormationToStorage(customFormation);
                setIsGlobalStudioOpen(false);
                setActiveTab('tab-generator');
                showToast(`✨ Đã gắn sơ đồ "${customFormation.name}" vào Cột 4 dòng số ${rowIdx + 1}!`);
              }}
              onSaveToLibrary={(customFormation) => {
                saveCustomFormationToStorage(customFormation);
                showToast(`💾 Đã lưu sơ đồ "${customFormation.name}" vào thư viện!`);
              }}
            />
          ))}

        {/* Integrated Học Liệu GDTC Modal (Built-in AI Image/Video Studio + 300 DPI Extractor) */}
        {isHocLieuGdtcOpen &&
          (isEn ? (
            <EnglishPeAiStudioModal
              isOpen={isHocLieuGdtcOpen}
              onClose={() => {
                setIsHocLieuGdtcOpen(false);
                setHocLieuRefImage(null);
              }}
              defaultGrade={englishPrimaryPlan.grade}
              educationLevel={educationLevel}
              libraryImages={images}
              initialReferenceImage={hocLieuRefImage}
              canCreateAiHd={canCreateAiHdHocLieu}
              isAdminOwner={isAdminOwner}
              authToken={authToken}
              onOpenContactUpgrade={() =>
                openAuthModal('billing', 'Unlock High-Quality AI PE Media Pro')
              }
              onSaveToLibrary={(newImg) => {
                saveImageDB(newImg).catch(() => {});
                setImages((prev) => [newImg, ...prev.filter((im) => im.id !== newImg.id)]);
                showToast(`Saved "${newImg.title}" to your PE Visuals Bank!`);
              }}
              onInsertImageIntoEnglishPlan={(imgUrl, caption) => {
                setEnglishPrimaryPlan((prev) => {
                  const targetIndex =
                    prev.rows.findIndex((r) => r.phase === 'Skill Exploration') >= 0
                      ? prev.rows.findIndex((r) => r.phase === 'Skill Exploration')
                      : 0;
                  return {
                    ...prev,
                    rows: prev.rows.map((r, i) =>
                      i === targetIndex
                        ? {
                            ...r,
                            imageUrl: imgUrl,
                            imageCaption: caption
                          }
                        : r
                    )
                  };
                });
                setIsHocLieuGdtcOpen(false);
                setHocLieuRefImage(null);
                setActiveTab('tab-generator');
                showToast(`Inserted "${caption}" into your active English PE lesson plan!`);
              }}
              showToast={showToast}
            />
          ) : (
            <HocLieuGdtcModal
              isOpen={isHocLieuGdtcOpen}
              onClose={() => {
                setIsHocLieuGdtcOpen(false);
                setHocLieuRefImage(null);
              }}
              defaultGrade={grade}
              educationLevel={educationLevel}
              libraryImages={images}
              initialReferenceImage={hocLieuRefImage}
              canDownloadHighQuality={canDownloadHdHocLieu}
              canCreateAiHd={canCreateAiHdHocLieu}
              canUseImageScan={canUseImageScan}
              isAdminOwner={isAdminOwner}
              authToken={authToken}
              onOpenContactUpgrade={() =>
                openAuthModal('billing', 'Mở khóa tính năng Học liệu chất lượng cao')
              }
              onSaveToLibrary={(newImg) => {
                handleImageExtracted(newImg);
              }}
              onReplaceLibraryImage={(oldId, updatedImg) => {
                setImages((prev) => prev.map((it) => (it.id === oldId ? updatedImg : it)));
              }}
              onSaveAndAttachToLesson={
                educationLevel === 'primary'
                  ? (newImg) => {
                      handleImageExtracted(newImg);
                      handleOpenSelectCellModal(newImg);
                    }
                  : undefined
              }
              showToast={showToast}
            />
          ))}

        {/* Global Formation Library Modal */}
        {isGlobalFormationLibraryOpen &&
          (isEn ? (
            <EnglishFormationLibraryModal
              isOpen={isGlobalFormationLibraryOpen}
              onClose={() => setIsGlobalFormationLibraryOpen(false)}
              plan={englishPrimaryPlan}
              onInsertFormation={(rowIdx, kind, label) => {
                setEnglishPrimaryPlan((prev) => ({
                  ...prev,
                  rows: prev.rows.map((r, i) =>
                    i === rowIdx ? { ...r, formationKind: kind, formationLabel: label } : r
                  )
                }));
                setActiveTab('tab-generator');
                setVisualTab('tab-generator');
                showToast(`Inserted formation "${label}" into Phase ${rowIdx + 1}!`);
              }}
            />
          ) : (
            <SelectFormationModal
              isOpen={isGlobalFormationLibraryOpen}
              onClose={() => setIsGlobalFormationLibraryOpen(false)}
              targetRowIndex={2}
              grade={grade}
              libraryImages={images}
              onSelectFormation={(rowIdx, formation) => {
                setLessonRows((prev) => {
                  const updated = [...prev];
                  if (updated[rowIdx]) {
                    updated[rowIdx] = {
                      ...updated[rowIdx],
                      hsImgUrl: formation.svgDataUrl,
                      hsImgTitle: formation.name,
                      hsImages: [
                        ...(updated[rowIdx].hsImages || []),
                        {
                          id: `diag_${Date.now()}`,
                          url: formation.svgDataUrl,
                          title: formation.name,
                          userPinned: true
                        }
                      ],
                      userEditedMedia: true,
                      userClearedHsImages: false
                    };
                  }
                  return updated;
                });
                saveCustomFormationToStorage(formation);
                setIsGlobalFormationLibraryOpen(false);
                setActiveTab('tab-generator');
                showToast(`✨ Đã chèn sơ đồ "${formation.name}" vào Cột 4 dòng số ${rowIdx + 1}!`);
              }}
            />
          ))}

        {/* Google Drive Integration Modal */}
        {isGoogleDriveOpen && (
          <GoogleDriveModal
            isOpen={isGoogleDriveOpen}
            onClose={() => {
              setIsGoogleDriveOpen(false);
              setGoogleDriveBundle(null);
            }}
            onOpenAutoSyncCenter={() => {
              setIsGoogleDriveOpen(false);
              setIsBackupRestoreOpen(true);
            }}
            totalLibraryImages={images.length}
            currentPlanData={{
              week: googleDriveBundle?.week ?? week,
              title: googleDriveBundle?.title ?? title,
              generateGoogleDocHtml: async () => {
                const { buildWordExportPackage } = await import('./utils/exportUtils');
                const targetPlans: MasterPlanItem[] =
                  googleDriveBundle && googleDriveBundle.plans.length > 0
                    ? googleDriveBundle.plans
                    : [
                        {
                          ...currentMasterPlan,
                          grade,
                          week,
                          lessonNum,
                          topic,
                          title,
                          rows: lessonRows
                        }
                      ];
                const targetWeek = googleDriveBundle?.week ?? week;
                const pkg = await buildWordExportPackage({
                  plans: targetPlans,
                  scheduleRows: googleDriveBundle?.scheduleRows,
                  settings: googleDriveBundle?.settings ?? schoolSettings,
                  week: targetWeek,
                  includeSchedule: Boolean(googleDriveBundle?.includeSchedule),
                  approvalDate: googleDriveBundle?.approvalDate,
                  dateRange: googleDriveBundle?.dateRange,
                  format: 'docx',
                  filename: `KHBD_GDTC_Tuan_${targetWeek}.docx`,
                  layoutBlueprint: activeLayoutBlueprint || null
                });
                return pkg.html;
              },
              generateDocxBlob: async () => {
                const { buildWordExportPackage } = await import('./utils/exportUtils');
                const targetPlans: MasterPlanItem[] =
                  googleDriveBundle && googleDriveBundle.plans.length > 0
                    ? googleDriveBundle.plans
                    : [
                        {
                          ...currentMasterPlan,
                          grade,
                          week,
                          lessonNum,
                          topic,
                          title,
                          rows: lessonRows
                        }
                      ];
                const targetWeek = googleDriveBundle?.week ?? week;
                const pkg = await buildWordExportPackage({
                  plans: targetPlans,
                  scheduleRows: googleDriveBundle?.scheduleRows,
                  settings: googleDriveBundle?.settings ?? schoolSettings,
                  week: targetWeek,
                  includeSchedule: Boolean(googleDriveBundle?.includeSchedule),
                  approvalDate: googleDriveBundle?.approvalDate,
                  dateRange: googleDriveBundle?.dateRange,
                  format: 'docx',
                  filename: `KHBD_GDTC_Tuan_${targetWeek}.docx`,
                  layoutBlueprint: activeLayoutBlueprint || null
                });
                return pkg.docxBlob;
              },
              generateJsonBlob: () => {
                const fullData = {
                  week: googleDriveBundle?.week ?? week,
                  grade,
                  lessonNum,
                  topic,
                  title: googleDriveBundle?.title ?? title,
                  schoolSettings: googleDriveBundle?.settings ?? schoolSettings,
                  currentMasterPlan,
                  lessonRows,
                  mergedBundlePlans: googleDriveBundle?.plans,
                  mergedBundleSchedule: googleDriveBundle?.scheduleRows,
                  exportedAt: new Date().toISOString()
                };
                return new Blob([JSON.stringify(fullData, null, 2)], {
                  type: 'application/json'
                });
              }
            }}
            onImportFileContent={async (file: File) => {
              try {
                const { parseLessonFile } = await import('./utils/documentParser');
                const parsed = await parseLessonFile(file);
                if (parsed && parsed.rows && parsed.rows.length > 0) {
                  const importedGrade: GradeLevel = ([1, 2, 3, 4, 5].includes(Number(parsed.grade))
                    ? Number(parsed.grade)
                    : safeGradeLevel) as GradeLevel;
                  if (parsed.week) {
                    setWeek(parsed.week);
                    setLessonNum(resolvePpctPeriodForWeek(importedGrade, parsed.week));
                  }
                  if (parsed.grade) setGrade(parsed.grade);
                  if (parsed.topic) setTopic(parsed.topic);
                  if (parsed.title) setTitle(parsed.title);
                  setLessonRows(parsed.rows);
                  showToast(`Đã nạp thành công giáo án "${file.name}" từ Google Drive!`);
                  setActiveTab('tab-generator');
                  setIsGoogleDriveOpen(false);
                } else {
                  showToast(`Không thể đọc cấu trúc giáo án từ "${file.name}". Vui lòng kiểm tra lại định dạng.`);
                }
              } catch (err: any) {
                console.error(err);
                showToast(`Lỗi khi nạp file từ Drive: ${err?.message || err}`);
              }
            }}
          />
        )}

        {/* Backup and Restore Modal */}
        {isBackupRestoreOpen &&
          (isEn ? (
            <EnglishBackupRestoreModal
              isOpen={isBackupRestoreOpen}
              onClose={() => setIsBackupRestoreOpen(false)}
              plan={englishPrimaryPlan}
              schoolSettings={englishSchoolSettings}
              onRestoreEnglishBackup={(payload) => {
                if (payload.englishPlan) setEnglishPrimaryPlan(payload.englishPlan);
                if (payload.schoolSettings) handleSaveEnglishSchoolSettings(payload.schoolSettings);
              }}
              showToast={showToast}
            />
          ) : (
            <BackupRestoreModal
              isOpen={isBackupRestoreOpen}
              onClose={() => setIsBackupRestoreOpen(false)}
              images={images}
              scenarios={scenarios}
              schoolSettings={schoolSettings}
              allMasterPlans={allMasterPlans}
              currentMasterPlan={currentMasterPlan}
              lessonRows={lessonRows}
              planVersionStore={planVersionStore}
              userCustomTemplates={userCustomTemplates}
              activeCustomTemplateId={activeCustomTemplateId}
              activeWeek={week}
              activeGrade={grade}
              activeLessonNum={lessonNum}
              activeTopic={topic}
              activeTitle={title}
              cloudGoogleUser={cloudGoogleUser}
              cloudAutoSyncEnabled={cloudAutoSyncEnabled}
              cloudSessionConsented={cloudSessionConsented}
              cloudSyncStatus={cloudSyncStatus}
              onRunCloudSync={(options) => runTwoWayCloudSync(options)}
              onToggleCloudAutoSync={handleToggleCloudAutoSync}
              onDisconnectCloudSync={handleDisconnectCloudSync}
              onRestoreSuccess={(data) => {
                if (data.images) setImages(data.images);
                if (data.scenarios) setScenarios(data.scenarios);
                if (data.schoolSettings) setSchoolSettings(data.schoolSettings);
                if (data.allMasterPlans) setAllMasterPlans(data.allMasterPlans);
                if (data.currentMasterPlan) setCurrentMasterPlan(data.currentMasterPlan);
                if (data.lessonRows) setLessonRows(data.lessonRows);
                if (data.planVersionStore) {
                  planVersionStoreRef.current = data.planVersionStore;
                  setPlanVersionStore(data.planVersionStore);
                }
                if (data.userCustomTemplates) {
                  userCustomTemplatesRef.current = data.userCustomTemplates;
                  setUserCustomTemplates(data.userCustomTemplates);
                }
                if (data.activeCustomTemplateId !== undefined) {
                  setActiveCustomTemplateId(data.activeCustomTemplateId);
                }
                if (data.activeWeek) {
                  const restoredGrade: GradeLevel = ([1, 2, 3, 4, 5].includes(Number(data.activeGrade))
                    ? Number(data.activeGrade)
                    : safeGradeLevel) as GradeLevel;
                  setWeek(data.activeWeek);
                  setLessonNum(
                    resolvePpctPeriodForWeek(restoredGrade, data.activeWeek, data.activeLessonNum)
                  );
                } else if (data.activeLessonNum) {
                  setLessonNum(data.activeLessonNum);
                }
                if (data.activeGrade) setGrade(data.activeGrade);
                if (data.activeTopic) setTopic(data.activeTopic);
                if (data.activeTitle) setTitle(data.activeTitle);
                setVersionRefreshNonce((n) => n + 1);
                setCustomFormationsNonce((n) => n + 1);
              }}
              onPruneOldVersions={handlePrunePlanVersions}
              showToast={showToast}
            />
          ))}

        {/* Global Standalone Weekly Lesson Plan Library & Direct Downloader */}
        {isWeeklyLibraryOpen &&
          (isEn ? (
            <EnglishWeeklyLibraryModal
              isOpen={isWeeklyLibraryOpen}
              onClose={() => setIsWeeklyLibraryOpen(false)}
              activeGrade={englishPrimaryPlan.grade}
              activeWeek={englishPrimaryPlan.week}
              images={images}
              schoolSettings={englishSchoolSettings}
              onOpenGradeWeek={(g, w, p) => {
                handleSelectEnglishGradeWeek(g, w, p);
                setActiveTab('tab-generator');
                setVisualTab('tab-generator');
                showToast(`Loaded Grade ${g} · Week ${w} (Period ${p}) into the Planner!`);
              }}
              showToast={showToast}
            />
          ) : (
            <WeeklyPlanLibraryModal
              isOpen={isWeeklyLibraryOpen}
              onClose={() => setIsWeeklyLibraryOpen(false)}
              initialGrade={safeGradeLevel}
              currentWeek={week}
              schoolSettings={schoolSettings}
              planVersionStore={planVersionStore}
              allMasterPlans={allMasterPlans}
              weeklyLibraryMeta={weeklyLibraryMeta}
              resolveWeekPlansForGrade={resolveWeekPlansForGradeApp}
              resolveFullWeekPlans={resolveFullWeekPlansApp}
              lessonPlanColWidths={getSavedLessonPlanColWidths()}
              scheduleColWidths={getSavedWeeklyScheduleColWidths()}
              layoutBlueprint={activeLayoutBlueprint}
              onOpenWeekInApp={handleOpenWeekFromLibrary}
              onDeleteSavedWeek={handleDeleteSavedWeek}
              onTogglePinWeek={handleTogglePinWeek}
              onRenameWeekNote={handleRenameWeekNote}
              onImportWeekJson={handleImportWeekJsonToLibrary}
              onOpenPaymentModal={(targetGrade, targetScope, targetWeek) => {
                setAppBundleModalState({
                  isOpen: true,
                  grade: targetGrade,
                  scope: targetScope,
                  week: targetWeek
                });
              }}
              onOpenAccountModal={(reason) => openAuthModal('login', reason || null)}
              onOpenOerSearch={() => setIsOerSearchOpen(true)}
              showToast={showToast}
            />
          ))}

        {/* Search Open Educational Platforms allowing Free / Login-Only Upload */}
        {isOerSearchOpen &&
          (isEn ? (
            <EnglishOerResourcesModal
              isOpen={isOerSearchOpen}
              onClose={() => setIsOerSearchOpen(false)}
              showToast={showToast}
            />
          ) : (
            <OerPlatformSearchModal
              isOpen={isOerSearchOpen}
              onClose={() => setIsOerSearchOpen(false)}
              currentWeek={week}
              currentGrade={safeGradeLevel}
              schoolSettings={schoolSettings}
              resolveWeekPlansForGrade={resolveWeekPlansForGradeApp}
              resolveFullWeekPlans={resolveFullWeekPlansApp}
              lessonPlanColWidths={getSavedLessonPlanColWidths()}
              scheduleColWidths={getSavedWeeklyScheduleColWidths()}
              layoutBlueprint={activeLayoutBlueprint}
              onOpenPaymentModal={(targetGrade, targetScope, targetWeek) => {
                setAppBundleModalState({
                  isOpen: true,
                  grade: targetGrade,
                  scope: targetScope,
                  week: targetWeek
                });
              }}
              onOpenAccountModal={(reason) => openAuthModal('login', reason || null)}
              showToast={showToast}
            />
          ))}

        {/* Standalone Semester / Week Unlock & Bundle Download Modal (callable directly from Weekly Library) */}
        {appBundleModalState.isOpen && (
          <SemesterBundleExportModal
            isOpen={appBundleModalState.isOpen}
            onClose={() => setAppBundleModalState((prev) => ({ ...prev, isOpen: false }))}
            initialGrade={appBundleModalState.grade}
            initialScope={appBundleModalState.scope}
            currentWeek={appBundleModalState.week}
            schoolSettings={schoolSettings}
            resolveWeekPlansForGrade={resolveWeekPlansForGradeApp}
            lessonPlanColWidths={getSavedLessonPlanColWidths()}
            scheduleColWidths={getSavedWeeklyScheduleColWidths()}
            layoutBlueprint={activeLayoutBlueprint}
            showToast={showToast}
          />
        )}

        {/* Teacher Relaxation & Audio/Video Lounge Modal */}
        {relaxLoungeState.isOpen && (
          <RelaxationLoungeModal
            isOpen={relaxLoungeState.isOpen}
            initialTab={relaxLoungeState.tab}
            onClose={() => setRelaxLoungeState((prev) => ({ ...prev, isOpen: false }))}
            showToast={showToast}
          />
        )}

        {/* Rainy-Day Real Human PE Teacher Interactive TV Prototype Modal */}
        {isRainyTeacherDemoOpen &&
          (isEn ? (
            <EnglishVirtualCoachModal
              isOpen={isRainyTeacherDemoOpen}
              onClose={() => setIsRainyTeacherDemoOpen(false)}
              initialGrade={englishPrimaryPlan.grade}
              images={images}
            />
          ) : (
            <RealTeacherRainyDemoModal
              isOpen={isRainyTeacherDemoOpen}
              onClose={() => setIsRainyTeacherDemoOpen(false)}
              showToast={showToast}
              initialGrade={grade}
            />
          ))}

        {/* Safe Performance Cleaner & Turbo Speed Booster Modal (Desktop + Mobile) */}
        {isPerformanceBoosterOpen && (
          <PerformanceBoosterModal
            isOpen={isPerformanceBoosterOpen}
            onClose={() => setIsPerformanceBoosterOpen(false)}
            planVersionStore={planVersionStore}
            onPruneOldVersions={handlePruneVersionsForBooster}
            showToast={showToast}
          />
        )}

        {/* Strictly Admin-Only Facebook Fanpage & Teacher Groups Marketing Hub */}
        {isAdminOwner && isAdminMarketingOpen && (
          <AdminMarketingHubModal
            isOpen={isAdminMarketingOpen}
            onClose={() => setIsAdminMarketingOpen(false)}
            authUser={authUser}
            authToken={authToken}
            currentWeek={week}
            libraryImages={images}
            showToast={showToast}
            initialTab={adminMarketingInitialTab}
            onPendingCountChange={setPendingMarketingApprovalCount}
          />
        )}
      </Suspense>
      </ModalErrorBoundary>

      {/* Admin Feature Lock Notice Modal (Quét hình ảnh, Tạo ảnh HD, Học liệu GDTC, GV Ảo, Thử mẫu) */}
      <FeatureLockedNoticeModal
        featureKey={lockedFeatureModalKey}
        onClose={() => setLockedFeatureModalKey(null)}
        onOpenContactUpgrade={() =>
          openAuthModal(
            authUser ? 'billing' : 'login',
            lockedFeatureModalKey
              ? `Mở khóa ${getAppFeatureDefinition(lockedFeatureModalKey).title}`
              : null
          )
        }
      />

      {/* Teacher Free-Quota Reopened Congratulations & Feedback/Share Notice Modal */}
      <FreeQuotaReopenedModal
        isOpen={reopenNoticeModalOpen && Boolean(authUser)}
        teacherName={authUser?.fullName || authUser?.email}
        noticeText={authUser?.reopenNoticeText}
        remainingFreeWeeks={authUser?.remainingFreeWeeks}
        freeWeeksLimit={authUser?.freeWeeksLimit}
        extraFreeWeeks={authUser?.extraFreeWeeks}
        onClose={handleCloseReopenNoticeModal}
        onNavigateToFeedback={() => handleTabChange('tab-feedback')}
        onShareCopied={(msg) => showToast(msg)}
      />

      {/* Global copyright, anti-copy, anti-clone & domain lock guard (auto-bypassed for Admin owner & editable fields) */}
      <ContentProtectionGuard isAdminOwner={isAdminOwner} allowAdminBypass={true} showToast={showToast} />

      {/* Global quick uppercase/lowercase bar on text selection + Shift+F3 shortcut */}
      <GlobalFloatingTextCaseBar />
      {/* Floating EN -> VI quick translator & Vietnamese reading hints in English mode */}
      {isEn && (
        <Suspense fallback={null}>
          <EnglishQuickTranslatePopover />
        </Suspense>
      )}
      <OfflineIndicator />
      <FloatingMiniAudioBar
        onOpenLounge={() => setRelaxLoungeState({ isOpen: true, tab: 'audio' })}
      />
    </div>
  );
}
