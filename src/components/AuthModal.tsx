import React, { useState, useEffect, useCallback, useRef, lazy, Suspense } from 'react';
import {
  X,
  UserCheck,
  Mail,
  User,
  School,
  LogOut,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ShieldCheck,
  Sparkles,
  KeyRound,
  Trash2,
  Clock,
  Check,
  Coffee,
  Copy,
  Crown,
  Gift,
  Lock,
  Plus,
  Send,
  Ticket,
  Users,
  ChevronDown,
  ChevronUp,
  LogIn,
  Smartphone,
  Image as ImageIcon,
  Link2,
  History,
  BookOpen,
  ThumbsUp,
  Heart,
  Share2,
  Laptop,
  Tablet,
  Download,
  Globe,
  Cloud,
  Phone,
  MessageSquare,
  UploadCloud,
  ExternalLink,
  Minus,
  RotateCcw,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Minimize2
} from 'lucide-react';
import {
  useAuth,
  AuthUser,
  LicenseKeyRecord,
  RegistrationNotificationItem,
  PaymentProofRequest,
  LessonActivityRecord
} from '../contexts/AuthContext';
import { useAppConfig } from '../contexts/AppConfigContext';
import { useLanguage } from '../contexts/LanguageContext';
import { AuthorOpenLetterCard } from './AuthorOpenLetterCard';
import { detectClientDeviceInfo } from '../utils/deviceInfo';
import {
  evaluateEmailLocally,
  normalizeEmailInput,
  verifyEmailOnServer
} from '../utils/emailVerification';
import {
  isDownloadAction,
  getUnsyncedLocalEventsCount,
  syncPendingAndLocalHistoryToCloud
} from '../services/cloudActivityService';
import { signInFirebaseAdminPopup, FIREBASE_AUTHORIZED_DOMAINS_URL } from '../firebase';
import {
  googleQuickSignIn,
  googleSignIn,
  googleGmailSignIn,
  getCachedAccessTokenSync,
  getInAppBrowserName
} from '../services/googleAuth';
import {
  ADMIN_NOTIFICATION_EMAIL,
  isSmartPlanMailboxReady,
  sendEmailViaGmailApi,
  buildRegistrationNotificationEmail,
  buildActivationSuccessEmailToUser,
  buildWeeklyCreationNoticeEmailToUser,
  buildFreeQuotaNoticeEmailToUser,
  buildFreeQuotaNoticePlainText,
  buildGmailWebComposeUrl,
  SendGmailParams
} from '../services/googleGmailService';
import {
  SUBSCRIPTION_PLANS,
  SubscriptionPlanId,
  TRIAL_DURATION_DAYS,
  formatVnDate,
  formatVnd,
  getShortPaidPlanBadge
} from '../utils/subscriptionPlans';
import { DonationSupportCard } from './DonationSupportCard';
const AdminSuperControlPanel = lazy(() =>
  import('./AdminSuperControlPanel').then((m) => ({ default: m.AdminSuperControlPanel }))
);
import {
  DEFAULT_FREE_QUOTA_REOPEN_MESSAGE,
  adminManageUserAccount,
  adminReopenTeacherFreeQuota,
  adminSetTeacherExtraFreeWeeks,
  adminSetUserFeatureGrants,
  getCachedUserAccountGrant,
  getCachedUserFeatureGrant
} from '../services/appConfigService';
import {
  APP_FEATURE_DEFINITIONS,
  AppFeatureKey,
  sanitizeFeatureKeyList
} from '../utils/featureAccess';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultSchoolName?: string;
  defaultTeacherName?: string;
  initialMode?: 'login' | 'register' | 'billing' | 'admin';
  gateReason?: string | null;
  onAuthSuccess: (mode: 'login' | 'register') => Promise<void> | void;
  onManualSyncUp: () => Promise<void>;
  onNavigateToFeedback?: () => void;
  showToast: (msg: string) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  defaultSchoolName = '',
  defaultTeacherName = '',
  initialMode = 'login',
  gateReason = null,
  onAuthSuccess,
  onManualSyncUp,
  onNavigateToFeedback,
  showToast
}) => {
  const { isEn } = useLanguage();
  const {
    user,
    token,
    isSyncing,
    lastSyncedAt,
    rememberedAccounts,
    removeRememberedAccount,
    login,
    passwordlessSignIn,
    redeemLicenseKey,
    adminGetSubscriptions,
    adminCreateLicenseKey,
    adminExtendUser,
    adminGetPaymentRequests,
    adminApprovePaymentRequest,
    adminMarkPaymentRequestEmailed,
    getMyLessonHistory,
    adminGetLessonHistory,
    adminMarkLessonHistoryEmailed,
    refreshUser,
    logout,
    getRegistrationNotifications,
    markNotificationSent
  } = useAuth();

  // Passwordless login form (never prefill admin personal info or school unit)
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [schoolName, setSchoolName] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [copiedPageUrl, setCopiedPageUrl] = useState(false);
  const [hasLikedApp, setHasLikedApp] = useState(false);
  const [hasHeartedApp, setHasHeartedApp] = useState(false);
  const [hasSharedApp, setHasSharedApp] = useState(false);
  const [appreciationThankYou, setAppreciationThankYou] = useState<string | null>(null);
  const emailInputRef = useRef<HTMLInputElement | null>(null);
  const inAppBrowserName = getInAppBrowserName();

  // Optional legacy password login toggle
  const [showLegacyPassword, setShowLegacyPassword] = useState(false);
  const [legacyPassword, setLegacyPassword] = useState('');

  // Logged-in inner tab: 'overview' | 'billing' | 'admin'
  const [loggedInTab, setLoggedInTab] = useState<'overview' | 'billing' | 'admin'>('overview');

  // Feature reference & Key redemption state
  const [showFeaturePlans, setShowFeaturePlans] = useState(false);
  const [licenseCodeInput, setLicenseCodeInput] = useState('');
  const [isRedeeming, setIsRedeeming] = useState(false);

  // Admin license & user management state
  const [adminUsers, setAdminUsers] = useState<AuthUser[]>([]);
  const [adminKeys, setAdminKeys] = useState<LicenseKeyRecord[]>([]);
  const [adminPaymentRequests, setAdminPaymentRequests] = useState<PaymentProofRequest[]>([]);
  const [approvingRequestId, setApprovingRequestId] = useState<string | null>(null);
  const [sendingActivationEmailId, setSendingActivationEmailId] = useState<string | null>(null);
  const [previewReceiptUrl, setPreviewReceiptUrl] = useState<string | null>(null);
  const [isLoadingAdmin, setIsLoadingAdmin] = useState(false);
  const [adminGenPlanId, setAdminGenPlanId] = useState<SubscriptionPlanId>('week_1');
  const [adminGenEmail, setAdminGenEmail] = useState('');
  const [adminGenNote, setAdminGenNote] = useState('');
  const [isGeneratingKey, setIsGeneratingKey] = useState(false);
  const [newlyGeneratedKey, setNewlyGeneratedKey] = useState<LicenseKeyRecord | null>(null);
  const [manualKeyRecipientEmail, setManualKeyRecipientEmail] = useState('');
  const [sendingManualKeyCode, setSendingManualKeyCode] = useState<string | null>(null);
  const [copiedKeyCode, setCopiedKeyCode] = useState<string | null>(null);
  const [extendingEmail, setExtendingEmail] = useState<string | null>(null);
  const [managingUserAction, setManagingUserAction] = useState<string | null>(null);
  const [confirmDeleteUserEmail, setConfirmDeleteUserEmail] = useState<string | null>(null);
  const [userFeatureGrantsByEmail, setUserFeatureGrantsByEmail] = useState<
    Record<string, AppFeatureKey[]>
  >({});
  const [savingFeatureGrantKey, setSavingFeatureGrantKey] = useState<string | null>(null);
  const [reopeningQuotaKey, setReopeningQuotaKey] = useState<string | null>(null);
  const [reopenedExtraByEmail, setReopenedExtraByEmail] = useState<Record<string, number>>({});
  const [myLessonHistory, setMyLessonHistory] = useState<LessonActivityRecord[]>([]);
  const [myHistoryFilter, setMyHistoryFilter] = useState<'all' | 'created' | 'downloaded'>('all');
  const [adminLessonHistory, setAdminLessonHistory] = useState<LessonActivityRecord[]>([]);
  const [adminHistoryFilter, setAdminHistoryFilter] = useState<'all' | 'created' | 'downloaded'>('all');
  const [needsCloudAdminAuth, setNeedsCloudAdminAuth] = useState(false);
  const [isConnectingCloudAdmin, setIsConnectingCloudAdmin] = useState(false);
  const [sendingWeeklyNoticeId, setSendingWeeklyNoticeId] = useState<string | null>(null);

  const { appConfig } = useAppConfig();
  const isFreeExperienceDownloadOpen =
    appConfig.allowFreeAllWeeksDownload ||
    appConfig.allowFreeCurrentWeekDownload ||
    appConfig.allowFreeConsecutiveWeeksDownload;
  const currentDeviceInfo = detectClientDeviceInfo();

  const formatDateTimeShort = (ts?: number) => {
    if (!ts) return '—';
    try {
      const d = new Date(ts);
      const hh = String(d.getHours()).padStart(2, '0');
      const mm = String(d.getMinutes()).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      const mo = String(d.getMonth() + 1).padStart(2, '0');
      return `${hh}:${mm} · ${dd}/${mo}/${d.getFullYear()}`;
    } catch {
      return '';
    }
  };

  const getActionBadgeMeta = (action: LessonActivityRecord['action']) => {
    switch (action) {
      case 'created':
        return { label: 'Đã tạo', cls: 'bg-indigo-100 text-indigo-800' };
      case 'downloaded_word':
        return { label: 'Đã tải Word', cls: 'bg-emerald-100 text-emerald-800' };
      case 'downloaded_pdf':
        return { label: 'Đã tải PDF/In', cls: 'bg-sky-100 text-sky-800' };
      case 'downloaded_zip':
        return { label: 'Đã tải ZIP', cls: 'bg-teal-100 text-teal-800' };
      case 'downloaded_paid_week':
        return { label: 'Tải 20k', cls: 'bg-blue-100 text-blue-800' };
      case 'downloaded_free_bonus':
        return { label: 'Tải 0đ tặng', cls: 'bg-emerald-100 text-emerald-800' };
      default:
        return { label: 'Đã tải gói', cls: 'bg-teal-100 text-teal-800' };
    }
  };

  // Optional notifications state (for Gmail registration notification)
  const [notifications, setNotifications] = useState<RegistrationNotificationItem[]>([]);
  const [isSendingGmail, setIsSendingGmail] = useState(false);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isAdminOwner = Boolean(user && user.email.toLowerCase() === ADMIN_NOTIFICATION_EMAIL.toLowerCase());
  const isExpired = Boolean(user && user.hasFullAccess === false);
  const daysRemaining = user?.daysRemaining ?? TRIAL_DURATION_DAYS;
  const planTier = user?.planTier || (isAdminOwner ? 'admin_lifetime' : 'trial');
  const pendingPaymentCount = adminPaymentRequests.filter((r) => r.status === 'pending').length;

  const ADMIN_ZOOM_STEPS = [100, 115, 125, 140, 155] as const;
  type AdminZoomPct = (typeof ADMIN_ZOOM_STEPS)[number];
  const ADMIN_ZOOM_CLASS_MAP: Record<AdminZoomPct, string> = {
    100: '',
    115: '[zoom:1.15]',
    125: '[zoom:1.25]',
    140: '[zoom:1.4]',
    155: '[zoom:1.55]'
  };
  const [adminZoomPct, setAdminZoomPct] = useState<AdminZoomPct>(() => {
    try {
      const raw = Number(localStorage.getItem('pe_smartplan_admin_zoom_pct_v1'));
      if (ADMIN_ZOOM_STEPS.includes(raw as AdminZoomPct)) return raw as AdminZoomPct;
    } catch {}
    return 125;
  });
  const [isAdminFullscreen, setIsAdminFullscreen] = useState<boolean>(false);

  const handleAdjustAdminZoom = (delta: -1 | 1) => {
    setAdminZoomPct((curr) => {
      const idx = ADMIN_ZOOM_STEPS.indexOf(curr);
      const nextIdx = Math.max(0, Math.min(ADMIN_ZOOM_STEPS.length - 1, (idx < 0 ? 2 : idx) + delta));
      const next = ADMIN_ZOOM_STEPS[nextIdx];
      try {
        localStorage.setItem('pe_smartplan_admin_zoom_pct_v1', String(next));
      } catch {}
      return next;
    });
  };
  const isWideAdminView = Boolean(isAdminOwner && loggedInTab === 'admin');

  const loadAdminData = useCallback(async () => {
    if (!user || user.email.toLowerCase() !== ADMIN_NOTIFICATION_EMAIL.toLowerCase()) return;
    setIsLoadingAdmin(true);
    const [subRes, payRes, histRes] = await Promise.all([
      adminGetSubscriptions(),
      adminGetPaymentRequests(),
      adminGetLessonHistory()
    ]);
    if (subRes.success) {
      setAdminUsers(subRes.users || []);
      setAdminKeys(subRes.keys || []);
    }
    if (payRes.success) {
      setAdminPaymentRequests(payRes.requests || []);
    }
    if (histRes.success) {
      setAdminLessonHistory(histRes.activities || []);
    }
    setNeedsCloudAdminAuth(Boolean(subRes.needsCloudAdminAuth || histRes.needsCloudAdminAuth));
    setUnsyncedLocalCount(getUnsyncedLocalEventsCount());
    setIsLoadingAdmin(false);
  }, [user, adminGetSubscriptions, adminGetPaymentRequests, adminGetLessonHistory]);

  const [sendingQuotaNoticeEmail, setSendingQuotaNoticeEmail] = useState<string | null>(null);
  const [isUnauthorizedDomainErr, setIsUnauthorizedDomainErr] = useState(false);
  const [unsyncedLocalCount, setUnsyncedLocalCount] = useState(0);
  const [isSyncingLocalToCloud, setIsSyncingLocalToCloud] = useState(false);
  const [adminHistoryDeviceFilter, setAdminHistoryDeviceFilter] = useState<'all' | 'mobile' | 'desktop'>('all');

  const handlePushLocalHistoryToCloud = async () => {
    setIsSyncingLocalToCloud(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await syncPendingAndLocalHistoryToCloud(40);
      setUnsyncedLocalCount(res.remaining);
      await loadAdminData();
      if (res.quotaHit) {
        setErrorMsg('Hạn mức ghi miễn phí trong ngày của Firestore tạm đầy — dữ liệu sẽ tự đồng bộ khi đặt lại.');
      } else if (res.uploaded > 0) {
        const msg = `✅ Đã đẩy ${res.uploaded} bản ghi tạo/tải từ thiết bị này lên Cloud Firestore!`;
        setSuccessMsg(msg);
        showToast(msg);
      } else {
        showToast('✅ Toàn bộ lịch sử tạo/tải trên thiết bị này đã đồng bộ lên Cloud.');
      }
    } finally {
      setIsSyncingLocalToCloud(false);
    }
  };

  const handleConnectCloudAdmin = async () => {
    setIsConnectingCloudAdmin(true);
    setErrorMsg(null);
    setIsUnauthorizedDomainErr(false);
    try {
      await signInFirebaseAdminPopup();
      await syncPendingAndLocalHistoryToCloud(25);
      setUnsyncedLocalCount(getUnsyncedLocalEventsCount());
      showToast('✅ Đã kết nối Cloud Firestore đa thiết bị (Điện thoại + Máy tính)! Đang tải lịch sử...');
      await loadAdminData();
    } catch (err: any) {
      const code = String(err?.code || '');
      const msg = String(err?.message || '');
      if (code === 'auth/unauthorized-domain' || msg.toLowerCase().includes('unauthorized-domain')) {
        const host = typeof window !== 'undefined' ? window.location.hostname : 'giaoan2018.vercel.app';
        setIsUnauthorizedDomainErr(true);
        setErrorMsg(
          `Tên miền "${host}" chưa được thêm vào Authorized Domains của Firebase Auth. Bấm "Mở Firebase Authorized Domains" bên dưới để thêm "${host}" (1 lần duy nhất) là cả Điện thoại và Máy tính sẽ đồng bộ chung ngay!`
        );
      } else {
        setErrorMsg(msg || 'Chưa xác nhận được tài khoản Google Quản trị.');
      }
    } finally {
      setIsConnectingCloudAdmin(false);
    }
  };

  const buildUserQuotaNoticePayload = (u: AuthUser) => {
    const emailKey = u.email.trim().toLowerCase();
    const cachedGrantExtra = getCachedUserAccountGrant(emailKey).extraFreeWeeks || 0;
    const extraGranted =
      reopenedExtraByEmail[emailKey] !== undefined
        ? reopenedExtraByEmail[emailKey]
        : cachedGrantExtra > 0
        ? cachedGrantExtra
        : u.extraFreeWeeks || 0;
    const baseFreeLimit = appConfig.freeConsecutiveWeeksCount || 4;
    const freeLimit = baseFreeLimit + extraGranted;
    const usedWeeksCount =
      u.usedFreeWeeksCount ??
      Array.from(new Set([...(u.createdWeeks || []), ...(u.downloadedWeeks || [])])).length;
    const remaining =
      u.planTier === 'admin_lifetime' || u.planTier === 'paid'
        ? freeLimit
        : Math.max(0, freeLimit - usedWeeksCount);
    const deviceSummary =
      u.deviceBreakdown && u.deviceBreakdown.length > 0
        ? u.deviceBreakdown.map((d) => `${d.deviceLabel}: ${d.loginCount} lần ĐN`).join('; ')
        : u.lastDeviceLabel || '';
    return {
      recipientEmail: u.email,
      fullName: u.fullName || u.email,
      schoolName: u.schoolName || '',
      loginCount: u.loginCount || 1,
      createCount: u.createCount || 0,
      downloadCount: u.downloadCount || 0,
      usedFreeWeeksCount: usedWeeksCount,
      freeWeeksLimit: freeLimit,
      remainingFreeWeeks: remaining,
      extraGrantedWeeks: extraGranted,
      deviceSummary,
      appUrl: typeof window !== 'undefined' ? window.location.origin : 'https://giaoan2018.vercel.app'
    };
  };

  const handleAdminReopenFreeQuota = async (u: AuthUser, addWeeks: number) => {
    const emailKey = u.email.trim().toLowerCase();
    const actionKey = `${emailKey}_add_${addWeeks}`;
    setErrorMsg(null);
    setSuccessMsg(null);
    setReopeningQuotaKey(actionKey);
    try {
      const payload = buildUserQuotaNoticePayload(u);
      const res = await adminReopenTeacherFreeQuota({
        email: emailKey,
        addWeeks,
        currentUsedWeeks: payload.usedFreeWeeksCount,
        baseFreeLimit: appConfig.freeConsecutiveWeeksCount || 4,
        customMessage: DEFAULT_FREE_QUOTA_REOPEN_MESSAGE,
        token
      });
      if (res.success) {
        setReopenedExtraByEmail((prev) => ({
          ...prev,
          [emailKey]: res.grant.extraFreeWeeks
        }));
        const msg = `🎉 Đã mở lại +${addWeeks} lượt tạo/tải cho ${u.fullName || u.email} (tổng mở thêm: +${res.grant.extraFreeWeeks} lượt)!`;
        setSuccessMsg(msg);
        showToast(msg);
        await loadAdminData();
      } else {
        setErrorMsg(res.error || 'Không thể mở lại lượt cho tài khoản này.');
      }
    } finally {
      setReopeningQuotaKey(null);
    }
  };

  const handleAdminSetExtraFreeQuota = async (
    u: AuthUser,
    nextExtraWeeks: number,
    actionLabel: string
  ) => {
    const emailKey = u.email.trim().toLowerCase();
    const clampedNext = Math.max(0, Math.round(nextExtraWeeks));
    const actionKey = `${emailKey}_set_${clampedNext}`;
    setErrorMsg(null);
    setSuccessMsg(null);
    setReopeningQuotaKey(actionKey);
    try {
      const res = await adminSetTeacherExtraFreeWeeks({
        email: emailKey,
        extraFreeWeeks: clampedNext,
        token
      });
      if (res.success) {
        setReopenedExtraByEmail((prev) => ({
          ...prev,
          [emailKey]: res.grant.extraFreeWeeks
        }));
        const msg =
          res.grant.extraFreeWeeks === 0
            ? `✅ Đã đặt lại lượt mở thêm của ${u.fullName || u.email} về 0 (mặc định).`
            : `✅ Đã điều chỉnh (${actionLabel}) lượt mở thêm của ${u.fullName || u.email} còn +${res.grant.extraFreeWeeks} lượt.`;
        setSuccessMsg(msg);
        showToast(msg);
        await loadAdminData();
      } else {
        setErrorMsg(res.error || 'Không thể điều chỉnh lượt mở thêm cho tài khoản này.');
      }
    } finally {
      setReopeningQuotaKey(null);
    }
  };

  const handleSendFreeQuotaNoticeViaGmail = async (u: AuthUser) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setSendingQuotaNoticeEmail(u.email);
    try {
      const useSmtpMailbox = await isSmartPlanMailboxReady();
      if (!useSmtpMailbox) {
        let token = getCachedAccessTokenSync();
        if (!token) {
          const gRes = await googleGmailSignIn();
          token = gRes?.accessToken || null;
        }
        if (!token) {
          setErrorMsg(`Chưa cấp quyền gửi tự động qua Gmail. Hãy bấm "Mở Gmail" ngay bên cạnh để gửi cho ${u.email}.`);
          return;
        }
      }
      const payload = buildUserQuotaNoticePayload(u);
      const sendRes = await sendEmailViaGmailApi(buildFreeQuotaNoticeEmailToUser(payload));
      const viaLabel = sendRes.transport === 'smtp_smartplan' ? ` từ ${sendRes.fromEmail || ADMIN_NOTIFICATION_EMAIL}` : '';
      const msg = `📧 Đã gửi thông báo lượt miễn phí${viaLabel} (còn ${payload.remainingFreeWeeks}/${payload.freeWeeksLimit} lượt) tới ${u.email}!`;
      setSuccessMsg(msg);
      showToast(msg);
    } catch (err: any) {
      setErrorMsg(
        err?.message || `Không gửi tự động qua Gmail được. Hãy bấm "Mở Gmail" hoặc "Chép tin" để gửi tới ${u.email}.`
      );
    } finally {
      setSendingQuotaNoticeEmail(null);
    }
  };

  const handleCopyFreeQuotaNotice = async (u: AuthUser) => {
    const { body } = buildFreeQuotaNoticePlainText(buildUserQuotaNoticePayload(u));
    try {
      await navigator.clipboard.writeText(body);
      setCopiedKeyCode(`quota_${u.email}`);
      showToast(`📋 Đã sao chép thông báo lượt miễn phí cho ${u.fullName} — có thể dán gửi Zalo/Gmail!`);
      setTimeout(() => setCopiedKeyCode(null), 2200);
    } catch {
      showToast('Không thể sao chép tự động, vui lòng bấm "Mở Gmail".');
    }
  };

  const loadNotifications = useCallback(async () => {
    if (!user) return;
    const res = await getRegistrationNotifications();
    if (res.success) {
      setNotifications(res.notifications || []);
    }
  }, [user, getRegistrationNotifications]);

  useEffect(() => {
    if (isOpen) {
      setErrorMsg(null);
      setSuccessMsg(null);
      setShowFeaturePlans(false);
      setAppreciationThankYou(null);
      if (!user) {
        setEmail('');
        setFullName('');
        setSchoolName('');
      }
      if (user) {
        refreshUser();
        loadNotifications();
        getMyLessonHistory().then((hRes) => {
          if (hRes.success) setMyLessonHistory(hRes.activities || []);
        });
        const isOwner = user.email.toLowerCase() === ADMIN_NOTIFICATION_EMAIL.toLowerCase();
        if (isOwner) {
          loadAdminData();
        }
        if (initialMode === 'admin' && isOwner) {
          setLoggedInTab('admin');
        } else if (initialMode === 'billing' || user.hasFullAccess === false) {
          setLoggedInTab('billing');
        } else {
          setLoggedInTab('overview');
        }
      }
    }
  }, [isOpen, initialMode, user?.id, user?.hasFullAccess]);

  if (!isOpen) return null;

  const triggerBackgroundSync = (mode: 'login' | 'register') => {
    try {
      Promise.resolve(onAuthSuccess(mode)).catch(() => {
        // Keep login succeeded even if background workspace sync fails on slow mobile network
      });
    } catch {
      // Ignore sync errors so modal always closes cleanly
    }
  };

  const handleCopyLinkForBrowser = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedPageUrl(true);
      showToast('✅ Đã sao chép đường dẫn! Thầy/cô hãy dán vào Chrome hoặc Safari.');
      setTimeout(() => setCopiedPageUrl(false), 3000);
    } catch {
      showToast('Hãy bấm biểu tượng ba chấm (⋯) góc trên rồi chọn "Mở bằng trình duyệt" (Chrome/Safari).');
    }
  };

  const handleGoogleQuickSignIn = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsGoogleLoading(true);
    try {
      const gRes = await googleQuickSignIn();
      if (gRes.status === 'redirecting') {
        setSuccessMsg('Đang chuyển sang trang đăng nhập Google trên điện thoại...');
        showToast('🔄 Đang chuyển sang trang đăng nhập Google...');
        return;
      }
      if (gRes.status === 'cancelled') {
        setIsGoogleLoading(false);
        return;
      }
      const res = await passwordlessSignIn({
        email: gRes.email,
        fullName: gRes.displayName || fullName.trim() || gRes.email.split('@')[0],
        schoolName: schoolName.trim() || 'Đơn vị / Trường học',
        provider: 'google',
        rememberMe
      });
      setIsGoogleLoading(false);
      if (!res.success || !res.user) {
        setErrorMsg(res.error || 'Không thể đăng nhập bằng tài khoản Google.');
        return;
      }
      triggerBackgroundSync(res.isNewUser ? 'register' : 'login');
      if (res.user.planTier === 'admin_lifetime') {
        showToast(`👑 Xin chào Quản trị viên ${res.user.fullName}! Toàn quyền vĩnh viễn đã sẵn sàng.`);
      } else if (res.unlockedBonusAfterRelogin) {
        showToast(
          `🎁 Chào mừng ${res.user.fullName} quay lại! Đã mở khóa 1 lượt tải MIỄN PHÍ 0 đ cho giáo án tuần bạn tự tạo bằng ứng dụng.`
        );
      } else if (res.user.hasFullAccess === false) {
        showToast(`⏰ Tài khoản ${res.user.email} đã hết thời gian trải nghiệm 1 học kỳ. Vui lòng xem gói duy trì để tiếp tục.`);
        setLoggedInTab('billing');
        return;
      } else {
        showToast(
          res.isNewUser
            ? `🎉 Chào mừng ${res.user.fullName}! Đã mở khóa trải nghiệm miễn phí trực tuyến 120 ngày.`
            : `✅ Xin chào ${res.user.fullName}! Đăng nhập thành công.`
        );
      }
      onClose();
    } catch (err: any) {
      setIsGoogleLoading(false);
      setErrorMsg(
        err?.message ||
          'Không mở được cửa sổ Google trên điện thoại. Thầy/cô chỉ cần nhập trực tiếp Email cá nhân bên dưới (không cần mật khẩu).'
      );
      setTimeout(() => {
        emailInputRef.current?.focus();
      }, 120);
    }
  };

  const handlePasswordlessSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const cleanEmail = normalizeEmailInput(email);
    const localCheck = evaluateEmailLocally(cleanEmail);
    if (localCheck.status === 'invalid_syntax') {
      setErrorMsg(
        'Địa chỉ Email chưa đúng định dạng. Quý thầy/cô vui lòng nhập Email thật đang hoạt động (ví dụ: ten.giaovien@gmail.com) hoặc bấm Đăng nhập Google 1 chạm ở trên.'
      );
      emailInputRef.current?.focus();
      return;
    }
    if (localCheck.status === 'disposable') {
      setErrorMsg(
        'Hệ thống không hỗ trợ email ảo / email tạm thời. Quý thầy/cô vui lòng sử dụng Email cá nhân thật đang hoạt động (hoặc Đăng nhập Google 1 chạm) để nhận mã kích hoạt, mở thêm lượt miễn phí và hỗ trợ kỹ thuật.'
      );
      emailInputRef.current?.focus();
      return;
    }
    if (localCheck.status === 'typo' && localCheck.suggestedEmail) {
      setErrorMsg(
        `Địa chỉ "${cleanEmail}" có thể bị gõ nhầm tên miền — ý thầy/cô là "${localCheck.suggestedEmail}"? Vui lòng bấm nút "Sửa nhanh" ngay bên dưới ô Email để tránh mất quyền lợi hỗ trợ.`
      );
      emailInputRef.current?.focus();
      return;
    }

    setIsSubmitting(true);
    try {
      // Verify domain mail server (DNS MX) quickly; fails open gracefully if offline
      const serverCheck = await verifyEmailOnServer(cleanEmail, 3000);
      if (serverCheck.status === 'no_mx') {
        setErrorMsg(
          `Email "${cleanEmail}" có tên miền không tồn tại hoặc không thể nhận thư. Quý thầy/cô vui lòng kiểm tra lại và sử dụng địa chỉ Email thật đang hoạt động (hoặc bấm Đăng nhập Google 1 chạm ở trên).`
        );
        emailInputRef.current?.focus();
        return;
      }

      const res = await passwordlessSignIn({
        email: cleanEmail,
        fullName: fullName.trim() || cleanEmail.split('@')[0],
        schoolName: schoolName.trim() || 'Đơn vị / Trường học',
        provider: 'email_passwordless',
        rememberMe
      });
      if (!res.success || !res.user) {
        setErrorMsg(res.error || 'Đăng nhập thất bại. Vui lòng thử lại.');
        return;
      }

      triggerBackgroundSync(res.isNewUser ? 'register' : 'login');
      if (res.user.planTier === 'admin_lifetime') {
        showToast(`👑 Xin chào Quản trị viên ${res.user.fullName}! Toàn quyền vĩnh viễn đã sẵn sàng.`);
      } else if (res.unlockedBonusAfterRelogin) {
        showToast(
          `🎁 Chào mừng ${res.user.fullName} quay lại! Đã mở khóa 1 lượt tải MIỄN PHÍ 0 đ cho giáo án tuần bạn tự tạo bằng ứng dụng.`
        );
      } else if (res.user.hasFullAccess === false) {
        showToast(`⏰ Tài khoản ${res.user.email} đã kết thúc giai đoạn trải nghiệm miễn phí. Mời thầy/cô xem gói duy trì.`);
        setLoggedInTab('billing');
        return;
      } else {
        showToast(
          res.isNewUser
            ? `🎉 Chào mừng ${res.user.fullName}! Đã mở khóa trải nghiệm miễn phí trực tuyến 120 ngày.`
            : `✅ Đăng nhập thành công: ${res.user.fullName}!`
        );
      }
      onClose();
    } catch {
      setErrorMsg('Không thể kết nối lúc này. Vui lòng thử lại sau vài giây.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleQuickRememberedSignIn = async (acc: {
    email: string;
    fullName: string;
    schoolName: string;
  }) => {
    setErrorMsg(null);
    setIsSubmitting(true);
    try {
      const res = await passwordlessSignIn({
        email: acc.email,
        fullName: acc.fullName,
        schoolName: acc.schoolName,
        provider: 'email_passwordless',
        rememberMe: true
      });
      if (!res.success || !res.user) {
        setErrorMsg(res.error || 'Đăng nhập nhanh thất bại.');
        return;
      }
      triggerBackgroundSync('login');
      if (res.unlockedBonusAfterRelogin) {
        showToast(
          `🎁 Chào mừng ${res.user.fullName} quay lại! Đã mở khóa 1 lượt tải MIỄN PHÍ 0 đ cho giáo án tuần bạn tự tạo.`
        );
        onClose();
        return;
      }
      if (res.user.hasFullAccess === false) {
        showToast(`⏰ Tài khoản ${res.user.email} đã hết hạn dùng thử. Vui lòng gia hạn để tiếp tục.`);
        setLoggedInTab('billing');
        return;
      }
      showToast(`✅ Đã vào lại tài khoản ${res.user.fullName} (không cần mật khẩu)!`);
      onClose();
    } catch {
      setErrorMsg('Không thể đăng nhập nhanh lúc này. Vui lòng thử lại.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLegacyPasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const cleanEmail = email.replace(/[\s\u200B-\u200D\uFEFF]+/g, '').trim().toLowerCase();
    if (!cleanEmail) {
      setErrorMsg('Vui lòng nhập Email tài khoản ở ô phía trên trước khi đăng nhập bằng mật khẩu cũ.');
      emailInputRef.current?.focus();
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await login(cleanEmail, legacyPassword, rememberMe);
      if (!res.success || !res.user) {
        setErrorMsg(res.error || 'Email hoặc mật khẩu chưa chính xác.');
        return;
      }
      triggerBackgroundSync('login');
      if (res.unlockedBonusAfterRelogin) {
        showToast(
          `🎁 Đã mở khóa 1 lượt tải MIỄN PHÍ 0 đ cho giáo án tuần bạn tự tạo bằng ứng dụng!`
        );
      } else {
        showToast(`✅ Đăng nhập thành công: ${res.user.fullName}`);
      }
      onClose();
    } catch {
      setErrorMsg('Đăng nhập thất bại. Vui lòng thử lại.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRedeemKey = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    const code = licenseCodeInput.trim().toUpperCase();
    if (!code) {
      setErrorMsg('Vui lòng nhập mã kích hoạt (ví dụ: GDTC-W1-XXXX-XXXX).');
      return;
    }
    setIsRedeeming(true);
    const res = await redeemLicenseKey(code);
    setIsRedeeming(false);
    if (!res.success) {
      setErrorMsg(res.error || 'Mã kích hoạt không hợp lệ.');
      return;
    }
    setLicenseCodeInput('');
    const msg =
      res.planId === 'week_1'
        ? '🎉 Đã nạp +1 lượt tải Giáo án Tuần lẻ (20.000 đ)! Tải xong hệ thống sẽ khóa ngay và tặng 1 tuần tự tạo miễn phí 0 đ khi bạn đăng nhập lại.'
        : `🎉 Đã kích hoạt sử dụng phần mềm thành công! (${res.planLabel || 'Bản quyền'}${res.durationDays ? ` · +${res.durationDays} ngày` : ''} · Đã mở khóa tải về 0 đ.)`;
    setSuccessMsg(msg);
    showToast(msg);
  };

  const buildActivationGmailWebHref = (req: PaymentProofRequest) => {
    const code = req.licenseCode || '';
    const link =
      req.activationLink ||
      `${window.location.origin}/?activate=${encodeURIComponent(code)}&email=${encodeURIComponent(req.email)}`;
    const subject = `[PE SmartPlan] Mã & Link kích hoạt ${req.scopeLabel} — PE SmartPlan 2.0`;
    const body = [
      `Xin chào ${req.fullName || req.email},`,
      '',
      `Quản trị viên đã duyệt chuyển khoản và tạo Mã kích hoạt gói ${req.scopeLabel}:`,
      `- Mã kích hoạt (Khóa kích hoạt): ${code}`,
      `- Link kích hoạt 1 chạm: ${link}`,
      '',
      `Thầy/cô đăng nhập vào ứng dụng bằng email ${req.email}, sau đó nhập mã trên (hoặc bấm trực tiếp vào link) để kích hoạt mở khóa tải giáo án đúng theo gói đã đăng ký.`,
      'Trân trọng, @HL PE SM2.0 (PE SmartPlan 2.0)'
    ].join('\n');
    return buildGmailWebComposeUrl({ to: req.email, subject, body });
  };

  const buildLicenseKeyActivationLink = (code: string, recipientEmail?: string) => {
    const cleanEmail = (recipientEmail || '').trim().toLowerCase();
    return `${window.location.origin}/?activate=${encodeURIComponent(code)}${
      cleanEmail ? `&email=${encodeURIComponent(cleanEmail)}` : ''
    }`;
  };

  const buildLicenseKeyGmailWebHref = (keyRec: LicenseKeyRecord, recipientEmail?: string) => {
    const to = (recipientEmail ?? keyRec.targetEmail ?? '').trim().toLowerCase();
    const link = buildLicenseKeyActivationLink(keyRec.code, to);
    const subject = `[PE SmartPlan] Mã & Link kích hoạt ${keyRec.planLabel} — PE SmartPlan 2.0`;
    const body = [
      `Xin chào ${keyRec.note || to || 'Thầy/Cô'},`,
      '',
      `Quản trị viên gửi thầy/cô Mã kích hoạt gói ${keyRec.planLabel} trên ứng dụng PE SmartPlan 2.0:`,
      `- Mã kích hoạt: ${keyRec.code}`,
      `- Link kích hoạt 1 chạm: ${link}`,
      '',
      'Hướng dẫn kích hoạt mở khóa tải theo gói:',
      '1. Đăng nhập ứng dụng PE SmartPlan bằng Email cá nhân.',
      '2. Nhập mã kích hoạt trên vào mục Mở khóa tải giáo án (hoặc bấm trực tiếp vào link kích hoạt 1 chạm).',
      '3. Sau khi kích hoạt thành công, tính năng tải giáo án theo gói đã đăng ký sẽ tự động mở khóa!',
      '',
      'Trân trọng, @HL PE SM2.0 (PE SmartPlan 2.0)'
    ].join('\n');
    return buildGmailWebComposeUrl({ to, subject, body });
  };

  const handleSendLicenseKeyViaGmail = async (keyRec: LicenseKeyRecord, rawRecipientEmail: string) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    const cleanEmail = rawRecipientEmail.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMsg('Vui lòng nhập đúng địa chỉ Email của giáo viên trước khi gửi mã qua Gmail.');
      return;
    }
    setSendingManualKeyCode(keyRec.code);
    try {
      const useSmtpMailbox = await isSmartPlanMailboxReady();
      if (!useSmtpMailbox) {
        let token = getCachedAccessTokenSync();
        if (!token) {
          const gRes = await googleGmailSignIn();
          token = gRes?.accessToken || null;
        }
        if (!token) {
          setErrorMsg('Chưa cấp quyền gửi tự động qua Gmail. Thầy có thể bấm "Mở Gmail gửi mã" để gửi nhanh.');
          return;
        }
      }
      const link = buildLicenseKeyActivationLink(keyRec.code, cleanEmail);
      const mailParams = buildActivationSuccessEmailToUser({
        recipientEmail: cleanEmail,
        fullName: keyRec.note || cleanEmail,
        planLabel: keyRec.planLabel,
        licenseCode: keyRec.code,
        activationLink: link
      });
      const sendRes = await sendEmailViaGmailApi(mailParams);
      const viaLabel = sendRes.transport === 'smtp_smartplan' ? ` từ ${sendRes.fromEmail || ADMIN_NOTIFICATION_EMAIL}` : '';
      const msg = `📧 Đã gửi Mã (${keyRec.code}) & Link kích hoạt${viaLabel} gói ${keyRec.planLabel} về email ${cleanEmail}! Giáo viên đăng nhập và nhập mã để mở khóa tải theo gói.`;
      setSuccessMsg(msg);
      showToast(`📧 Đã gửi mã ${keyRec.code} về ${cleanEmail}!`);
    } catch (err: any) {
      setErrorMsg(
        err?.message || `Không gửi tự động qua Gmail được. Hãy bấm "Mở Gmail gửi mã" để gửi cho ${cleanEmail}.`
      );
    } finally {
      setSendingManualKeyCode(null);
    }
  };

  const handleCopyLicenseKeyAndLink = async (keyRec: LicenseKeyRecord, recipientEmail?: string) => {
    const cleanEmail = (recipientEmail ?? keyRec.targetEmail ?? '').trim().toLowerCase();
    const link = buildLicenseKeyActivationLink(keyRec.code, cleanEmail);
    const text = [
      `PE SmartPlan — Mã kích hoạt gói ${keyRec.planLabel}:`,
      `Mã kích hoạt: ${keyRec.code}`,
      `Link kích hoạt 1 chạm: ${link}`,
      'Thầy/cô đăng nhập ứng dụng rồi nhập mã (hoặc bấm link trên) để mở khóa tải giáo án theo gói.'
    ].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKeyCode(`${keyRec.code}_link`);
      showToast(`📋 Đã chép Mã & Link kích hoạt ${keyRec.code}`);
      setTimeout(() => setCopiedKeyCode(null), 2000);
    } catch {
      showToast(`Mã: ${keyRec.code}`);
    }
  };

  const handleSendActivationEmailViaGmail = async (
    req: PaymentProofRequest,
    overrideCode?: string,
    overrideLink?: string,
    allowPromptSignIn = true
  ): Promise<boolean> => {
    const code = overrideCode || req.licenseCode;
    if (!code) return false;
    const link =
      overrideLink ||
      req.activationLink ||
      `${window.location.origin}/?activate=${encodeURIComponent(code)}&email=${encodeURIComponent(req.email)}`;

    setSendingActivationEmailId(req.id);
    try {
      const useSmtpMailbox = await isSmartPlanMailboxReady();
      if (!useSmtpMailbox) {
        let token = getCachedAccessTokenSync();
        if (!token && allowPromptSignIn) {
          const signInRes = await googleGmailSignIn();
          token = signInRes?.accessToken || null;
        }
        if (!token) {
          return false;
        }
      }
      const mailParams = buildActivationSuccessEmailToUser({
        recipientEmail: req.email,
        fullName: req.fullName || req.email,
        planLabel: req.scopeLabel,
        licenseCode: code,
        activationLink: link
      });
      const sendRes = await sendEmailViaGmailApi(mailParams);
      await adminMarkPaymentRequestEmailed(req.id);
      setAdminPaymentRequests((prev) =>
        prev.map((item) =>
          item.id === req.id
            ? { ...item, activationEmailSent: true, activationEmailSentAt: Date.now() }
            : item
        )
      );
      const viaLabel = sendRes.transport === 'smtp_smartplan' ? ` từ ${sendRes.fromEmail || ADMIN_NOTIFICATION_EMAIL}` : '';
      showToast(`📧 Đã tự động gửi Mã & Link kích hoạt${viaLabel} về email ${req.email}!`);
      return true;
    } catch (err: any) {
      setErrorMsg(
        err?.message ||
          `Chưa gửi tự động qua Gmail được. Thầy có thể bấm "Mở Gmail gửi sẵn" để gửi Mã & Link cho ${req.email}.`
      );
      return false;
    } finally {
      setSendingActivationEmailId(null);
    }
  };

  const handleApprovePaymentRequest = async (req: PaymentProofRequest) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setApprovingRequestId(req.id);
    try {
      // Request lightweight Gmail send token inside the click gesture if not cached yet
      let gmailToken = getCachedAccessTokenSync();
      if (!gmailToken) {
        const gRes = await googleGmailSignIn();
        gmailToken = gRes?.accessToken || null;
      }

      const res = await adminApprovePaymentRequest(req.id, window.location.origin);
      if (!res.success || !res.key) {
        setErrorMsg(res.error || 'Không thể duyệt yêu cầu thanh toán.');
        return;
      }
      const generatedCode = res.key.code;
      const activationLink =
        res.activationLink ||
        `${window.location.origin}/?activate=${encodeURIComponent(generatedCode)}&email=${encodeURIComponent(req.email)}`;

      const updatedReq: PaymentProofRequest = {
        ...req,
        status: 'approved',
        licenseCode: generatedCode,
        activationLink,
        approvedAt: Date.now()
      };

      // Send activation email automatically right away if token is available
      let emailAutoSent = false;
      if (gmailToken || getCachedAccessTokenSync()) {
        emailAutoSent = await handleSendActivationEmailViaGmail(updatedReq, generatedCode, activationLink, false);
      }

      await loadAdminData();

      const msg = emailAutoSent
        ? `✅ Đã tạo Mã (${generatedCode} · ${req.scopeLabel}) & gửi về email ${req.email}! Giáo viên đăng nhập và nhập mã (hoặc bấm link trong mail) để kích hoạt mở khóa tải theo gói.`
        : `✅ Đã tạo Mã ${generatedCode} (${req.scopeLabel}) cho ${req.email}. Bấm "Gửi tự động qua Gmail" hoặc "Mở Gmail gửi sẵn" để gửi ngược mã về email giáo viên.`;
      setSuccessMsg(msg);
      showToast(msg);
    } finally {
      setApprovingRequestId(null);
    }
  };

  const handleCopyCodeAndLink = async (req: PaymentProofRequest) => {
    const code = req.licenseCode || '';
    const link =
      req.activationLink ||
      `${window.location.origin}/?activate=${encodeURIComponent(code)}&email=${encodeURIComponent(req.email)}`;
    const text = `Đã kích hoạt sử dụng phần mềm thành công!\nMã kích hoạt: ${code}\nLink kích hoạt 1 chạm: ${link}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKeyCode(req.id);
      showToast(`📋 Đã chép Mã & Link kích hoạt cho ${req.email}`);
      setTimeout(() => setCopiedKeyCode(null), 2000);
    } catch {
      showToast(`Mã: ${code}`);
    }
  };

  const handleAdminCreateKey = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsGeneratingKey(true);
    const res = await adminCreateLicenseKey({
      planId: adminGenPlanId,
      targetEmail: adminGenEmail.trim() || undefined,
      note: adminGenNote.trim() || undefined
    });
    setIsGeneratingKey(false);
    if (!res.success || !res.key) {
      setErrorMsg(res.error || 'Không thể tạo mã kích hoạt.');
      return;
    }
    setNewlyGeneratedKey(res.key);
    setManualKeyRecipientEmail(res.key.targetEmail || '');
    setAdminGenEmail('');
    setAdminGenNote('');
    setSuccessMsg(
      res.key.targetEmail
        ? `Đã tạo mã ${res.key.code} (${res.key.planLabel}) cho ${res.key.targetEmail}. Bấm "Gửi Mã về Email" ngay bên dưới để gửi cho giáo viên nhập sau khi đăng nhập!`
        : `Đã tạo mã kích hoạt mới: ${res.key.code} (${res.key.planLabel}). Nhập email giáo viên bên dưới để gửi mã về mail.`
    );
    showToast(`🎟️ Đã tạo mã ${res.key.code} (${res.key.planLabel})`);
    await loadAdminData();
  };

  const handleAdminExtend = async (targetEmail: string, days: number, label: string) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setExtendingEmail(`${targetEmail}_${days}`);
    const res = await adminExtendUser({ email: targetEmail, durationDays: days });
    setExtendingEmail(null);
    if (!res.success) {
      setErrorMsg(res.error || 'Không thể gia hạn tài khoản.');
      return;
    }
    setSuccessMsg(`Đã gia hạn trực tiếp +${days} ngày (${label}) cho tài khoản ${targetEmail}.`);
    showToast(`✅ Đã gia hạn +${days} ngày cho ${targetEmail}!`);
    await loadAdminData();
  };

  const buildWeeklyNoticeGmailWebHref = (item: LessonActivityRecord) => {
    const appUrl = window.location.origin;
    const isCreated = item.action === 'created';
    const subject = isCreated
      ? `[PE SmartPlan] Xác nhận bạn đã tạo giáo án Tuần thứ ${item.week} (${item.gradeLabel})`
      : `[PE SmartPlan] Lịch sử tải giáo án Tuần thứ ${item.week} (${item.gradeLabel})`;
    const body = [
      `Xin chào ${item.fullName || item.email},`,
      '',
      isCreated
        ? `Hệ thống PE SmartPlan xác nhận tài khoản của bạn (${item.email}) đã tạo giáo án Tuần thứ ${item.week} (${item.gradeLabel} — ${item.title}).`
        : `Hệ thống PE SmartPlan ghi nhận tài khoản của bạn (${item.email}) đã tải giáo án Tuần thứ ${item.week} (${item.gradeLabel} — ${item.title}).`,
      '',
      'Lưu ý quyền tải giáo án tuần:',
      '- Nếu bạn đã mua 1 tuần lẻ (20k), sau khi đăng nhập trở lại ứng dụng bạn được tải miễn phí 0 đ cho 1 tuần tự tạo bằng ứng dụng.',
      '- Hoặc đăng ký gói 1 Học kỳ 18 tuần (360k) / Cả năm 2 Học kỳ (700k) để tải không giới hạn.',
      `- Truy cập ứng dụng: ${appUrl}`,
      '',
      'Trân trọng, @HL PE SM2.0 (PE SmartPlan 2.0)'
    ].join('\n');
    return buildGmailWebComposeUrl({ to: item.email, subject, body });
  };

  const handleSendWeeklyHistoryEmailViaGmail = async (item: LessonActivityRecord) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setSendingWeeklyNoticeId(item.id);
    try {
      const useSmtpMailbox = await isSmartPlanMailboxReady();
      if (!useSmtpMailbox) {
        let token = getCachedAccessTokenSync();
        if (!token) {
          const gRes = await googleGmailSignIn();
          token = gRes?.accessToken || null;
        }
        if (!token) {
          setErrorMsg('Chưa cấp quyền gửi tự động qua Gmail. Hãy bấm nút "Mở Gmail" ngay bên cạnh để gửi nhanh.');
          return;
        }
      }
      const mailParams = buildWeeklyCreationNoticeEmailToUser({
        recipientEmail: item.email,
        fullName: item.fullName || item.email,
        week: item.week,
        gradeLabel: item.gradeLabel,
        title: item.title,
        action: item.action,
        createdAt: item.createdAt,
        appUrl: window.location.origin
      });
      const sendRes = await sendEmailViaGmailApi(mailParams);
      await adminMarkLessonHistoryEmailed(item.id);
      setAdminLessonHistory((prev) =>
        prev.map((h) =>
          h.id === item.id ? { ...h, notifiedEmailSent: true, notifiedEmailSentAt: Date.now() } : h
        )
      );
      const viaLabel = sendRes.transport === 'smtp_smartplan' ? ` từ ${sendRes.fromEmail || ADMIN_NOTIFICATION_EMAIL}` : '';
      const msg = `📧 Đã gửi email xác nhận giáo án Tuần ${item.week}${viaLabel} tới ${item.email}!`;
      setSuccessMsg(msg);
      showToast(msg);
    } catch (err: any) {
      setErrorMsg(
        err?.message || `Không gửi tự động qua Gmail được. Hãy bấm "Mở Gmail" để gửi báo Tuần ${item.week} cho ${item.email}.`
      );
    } finally {
      setSendingWeeklyNoticeId(null);
    }
  };

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedKeyCode(code);
      showToast(`📋 Đã sao chép mã kích hoạt: ${code}`);
      setTimeout(() => setCopiedKeyCode(null), 2000);
    } catch {
      showToast(`Mã kích hoạt: ${code}`);
    }
  };

  const buildRenewalMailtoHref = () => {
    const subject = `[PE SmartPlan] Liên hệ hỗ trợ kích hoạt Tính năng nâng cao - ${user?.email || email}`;
    const body = [
      'Kính gửi đội ngũ phát triển @HL PE SM2.0,',
      '',
      'Tôi muốn liên hệ tìm hiểu và kích hoạt Tính năng nâng cao trên PE SmartPlan:',
      `- Tài khoản Email: ${user?.email || email || '(chưa nhập)'}`,
      `- Họ và tên: ${user?.fullName || fullName || '(chưa nhập)'}`,
      `- Đơn vị / Trường: ${user?.schoolName || schoolName || '(chưa nhập)'}`,
      '',
      'Vui lòng hỗ trợ hướng dẫn và cấp Mã kích hoạt giúp tôi. Xin cảm ơn!'
    ].join('\n');
    return `mailto:${encodeURIComponent(ADMIN_NOTIFICATION_EMAIL)}?subject=${encodeURIComponent(
      subject
    )}&body=${encodeURIComponent(body)}`;
  };

  const handleSendRenewalViaGmail = async () => {
    if (!user) return;
    setIsSendingGmail(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const useSmtpMailbox = await isSmartPlanMailboxReady();
      if (!useSmtpMailbox) {
        let token = getCachedAccessTokenSync();
        if (!token) {
          const signInRes = await googleSignIn();
          token = signInRes?.accessToken || null;
        }
        if (!token) {
          setIsSendingGmail(false);
          return;
        }
      }
      const params: SendGmailParams = {
        to: ADMIN_NOTIFICATION_EMAIL,
        subject: `[PE SmartPlan] Liên hệ hỗ trợ kích hoạt Tính năng nâng cao - ${user.email}`,
        htmlBody: `
          <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #0f172a;">
            <h2 style="color: #1d4ed8;">Yêu Cầu Hỗ Trợ Kích Hoạt Tính Năng Nâng Cao</h2>
            <p>Thầy/cô vừa gửi yêu cầu hỗ trợ tài khoản PE SmartPlan:</p>
            <ul>
              <li><strong>Họ và tên:</strong> ${user.fullName}</li>
              <li><strong>Email tài khoản:</strong> ${user.email}</li>
              <li><strong>Đơn vị / Trường:</strong> ${user.schoolName}</li>
            </ul>
            <p>Quản trị viên vui lòng mở mục <em>Quản Trị Mã</em> trong ứng dụng để cấp mã hoặc gia hạn trực tiếp cho email trên.</p>
          </div>
        `
      };
      await sendEmailViaGmailApi(params);
      setSuccessMsg(`Đã gửi yêu cầu hỗ trợ trực tiếp tới ${ADMIN_NOTIFICATION_EMAIL} qua Gmail!`);
      showToast(`📧 Đã gửi yêu cầu tới ${ADMIN_NOTIFICATION_EMAIL}!`);
    } catch (err: any) {
      setErrorMsg(
        err?.message ||
          `Không gửi được qua Gmail trực tiếp. Thầy/cô hãy bấm nút "Mở ứng dụng Email" để gửi tới ${ADMIN_NOTIFICATION_EMAIL}.`
      );
    } finally {
      setIsSendingGmail(false);
    }
  };

  const handleSendRegNotification = async (notif: RegistrationNotificationItem) => {
    setIsSendingGmail(true);
    setErrorMsg(null);
    try {
      const useSmtpMailbox = await isSmartPlanMailboxReady();
      let senderEmail = user?.email || ADMIN_NOTIFICATION_EMAIL;
      if (!useSmtpMailbox) {
        let token = getCachedAccessTokenSync();
        if (!token) {
          const signInRes = await googleSignIn();
          token = signInRes?.accessToken || null;
          senderEmail = signInRes?.user?.email || senderEmail;
        }
        if (!token) {
          setIsSendingGmail(false);
          return;
        }
      }
      const emailParams = buildRegistrationNotificationEmail({
        fullName: notif.fullName,
        email: notif.email,
        schoolName: notif.schoolName,
        registeredAt: notif.registeredAt,
        confirmationCode: notif.confirmationCode
      });
      const res = await sendEmailViaGmailApi(emailParams);
      await markNotificationSent(notif.id, {
        gmailMessageId: res.id,
        sentByEmail: res.fromEmail || senderEmail
      });
      await loadNotifications();
      showToast(`📧 Đã thông báo đăng ký tới ${ADMIN_NOTIFICATION_EMAIL}!`);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Không gửi được email thông báo.');
    } finally {
      setIsSendingGmail(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    showToast('Đã đăng xuất khỏi tài khoản.');
    onClose();
  };

  const trialProgressPercent =
    planTier === 'trial'
      ? Math.min(100, Math.max(4, Math.round((daysRemaining / TRIAL_DURATION_DAYS) * 100)))
      : 100;

  return (
    <div
      className={`fixed inset-0 z-[90] bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center overscroll-contain no-print ${
        isWideAdminView && isAdminFullscreen ? 'p-0' : isWideAdminView ? 'p-0 sm:p-2' : 'p-0 sm:p-4'
      }`}
      onClick={onClose}
    >
      <div
        className={`bg-white shadow-2xl border border-slate-200 overflow-hidden flex flex-col pb-safe transition-all ${
          isWideAdminView && isAdminFullscreen
            ? 'w-screen h-[100dvh] rounded-none border-0'
            : isWideAdminView
            ? 'rounded-t-3xl sm:rounded-2xl w-full sm:w-[98vw] max-w-[1640px] h-[96dvh]'
            : 'rounded-t-3xl sm:rounded-2xl max-w-xl w-full max-h-[92dvh]'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 bg-gradient-to-r from-slate-50 via-blue-50/60 to-emerald-50/50 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={`p-2 rounded-xl text-white shrink-0 ${
                isExpired
                  ? 'bg-amber-600'
                  : isAdminOwner
                  ? 'bg-indigo-600'
                  : 'bg-blue-600'
              }`}
            >
              {isExpired ? (
                <Coffee className="w-5 h-5" />
              ) : isAdminOwner ? (
                <Crown className="w-5 h-5" />
              ) : (
                <UserCheck className="w-5 h-5" />
              )}
            </div>
            <div className="min-w-0">
              <h3 className={`font-extrabold text-slate-900 truncate ${isWideAdminView ? 'text-base sm:text-lg' : 'text-sm'}`}>
                {!user
                  ? 'Đăng Nhập 1 Chạm — Miễn Phí Trọn 1 Học Kỳ'
                  : isExpired
                  ? 'Ủng Hộ & Gia Hạn Duy Trì Hệ Thống'
                  : 'Tài Khoản & Trải Nghiệm PE SmartPlan'}
              </h3>
              <p className={`text-slate-600 truncate ${isWideAdminView ? 'text-xs sm:text-sm' : 'text-[11px]'}`}>
                {!user
                  ? 'Không cần mật khẩu · Mở khóa 100% tính năng miễn phí trọn 1 học kỳ (120 ngày)'
                  : isAdminOwner
                  ? 'Quản trị viên hệ thống · Toàn quyền vĩnh viễn & Cấp mã kích hoạt'
                  : `Tài khoản cá nhân: ${user.email}`}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {isWideAdminView && (
              <>
                <div
                  className="flex items-center bg-indigo-50 border border-indigo-200 rounded-xl p-0.5"
                  role="group"
                  aria-label="Phóng lớn cỡ chữ bảng quản trị"
                >
                  <button
                    type="button"
                    onClick={() => handleAdjustAdminZoom(-1)}
                    disabled={adminZoomPct <= ADMIN_ZOOM_STEPS[0]}
                    className="min-h-[32px] px-2 py-1 rounded-lg hover:bg-indigo-100 disabled:opacity-40 text-indigo-800 text-xs font-extrabold inline-flex items-center cursor-pointer"
                    title="Thu nhỏ cỡ chữ"
                  >
                    <ZoomOut className="w-4 h-4" />
                  </button>
                  <span className="px-2 text-xs font-extrabold tabular-nums text-indigo-950 select-none">
                    {adminZoomPct}%
                  </span>
                  <button
                    type="button"
                    onClick={() => handleAdjustAdminZoom(1)}
                    disabled={adminZoomPct >= ADMIN_ZOOM_STEPS[ADMIN_ZOOM_STEPS.length - 1]}
                    className="min-h-[32px] px-2 py-1 rounded-lg hover:bg-indigo-100 disabled:opacity-40 text-indigo-800 text-xs font-extrabold inline-flex items-center cursor-pointer"
                    title="Phóng lớn cỡ chữ dễ đọc"
                  >
                    <ZoomIn className="w-4 h-4" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setIsAdminFullscreen((v) => !v)}
                  className="min-h-[34px] px-2.5 py-1 rounded-xl bg-white hover:bg-indigo-50 border border-indigo-200 text-indigo-800 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                  title={isAdminFullscreen ? 'Thu gọn khung cửa sổ' : 'Phóng lớn toàn màn hình'}
                >
                  {isAdminFullscreen ? (
                    <Minimize2 className="w-4 h-4" />
                  ) : (
                    <Maximize2 className="w-4 h-4" />
                  )}
                  <span className="hidden sm:inline">
                    {isAdminFullscreen ? 'Thu gọn' : 'Toàn màn hình'}
                  </span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-200/70 transition shrink-0 cursor-pointer"
              aria-label="Đóng"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="overflow-y-auto flex-1">
          {user ? (
            <div className={`p-5 space-y-4 text-xs ${isWideAdminView ? ADMIN_ZOOM_CLASS_MAP[adminZoomPct] : ''}`}>
              {/* Gate Reason Banner when Expired user clicked a locked feature */}
              {isExpired && gateReason && (
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 flex items-start gap-2.5">
                  <Lock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div className="leading-relaxed">
                    <p className="font-bold text-amber-900">
                      Đã kết thúc giai đoạn trải nghiệm miễn phí 1 học kỳ
                    </p>
                    <p className="text-[11.5px] text-amber-800 mt-0.5">
                      Để tiếp tục sử dụng <strong>{gateReason}</strong>, thầy/cô có thể nhập Mã kích hoạt hoặc bấm <strong>Tham khảo tính năng</strong> bên dưới.
                    </p>
                  </div>
                </div>
              )}

              {/* Logged-in Navigation Tabs */}
              <div
                className={`grid ${
                  isAdminOwner ? 'grid-cols-3' : 'grid-cols-2'
                } bg-slate-100 p-1 rounded-xl gap-1`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setLoggedInTab('overview');
                    setErrorMsg(null);
                    setSuccessMsg(null);
                  }}
                  className={`py-2 px-2 rounded-lg font-bold flex items-center justify-center gap-1.5 transition ${
                    loggedInTab === 'overview'
                      ? 'bg-white text-blue-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Tài Khoản</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLoggedInTab('billing');
                    setErrorMsg(null);
                    setSuccessMsg(null);
                  }}
                  className={`py-2 px-2 rounded-lg font-bold flex items-center justify-center gap-1.5 transition ${
                    loggedInTab === 'billing'
                      ? 'bg-white text-emerald-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Coffee className="w-3.5 h-3.5" />
                  <span>{isExpired ? 'Gia Hạn Ngay' : 'Ủng Hộ & Duy Trì'}</span>
                </button>
                {isAdminOwner && (
                  <button
                    type="button"
                    onClick={() => {
                      setLoggedInTab('admin');
                      setErrorMsg(null);
                      setSuccessMsg(null);
                      loadAdminData();
                    }}
                    className={`py-2 px-2 rounded-lg font-bold flex items-center justify-center gap-1.5 transition ${
                      loggedInTab === 'admin'
                        ? 'bg-white text-indigo-700 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Crown className="w-3.5 h-3.5" />
                    <span>Quản Trị Mã</span>
                    {pendingPaymentCount > 0 && (
                      <span className="ml-0.5 px-1.5 py-0.2 rounded-full bg-rose-600 text-white text-[10px] font-extrabold leading-tight">
                        {pendingPaymentCount}
                      </span>
                    )}
                  </button>
                )}
              </div>

              {errorMsg && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span className="font-medium leading-relaxed">{errorMsg}</span>
                </div>
              )}
              {successMsg && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
                  <span className="font-medium leading-relaxed">{successMsg}</span>
                </div>
              )}

              {/* TAB 1: OVERVIEW */}
              {loggedInTab === 'overview' && (
                <div className="space-y-4">
                  {/* Subscription Status Card */}
                  {planTier === 'admin_lifetime' ? (
                    <div className="rounded-xl p-4 bg-gradient-to-br from-indigo-50 via-blue-50 to-emerald-50 border border-indigo-200 space-y-2">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <span className="inline-flex items-center gap-1.5 font-extrabold text-indigo-900">
                          <Crown className="w-4 h-4 text-amber-500" />
                          Quản Trị Viên Hệ Thống · Toàn Quyền Vĩnh Viễn
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-indigo-600 text-white text-[10px] font-bold">
                          KHÔNG GIỚI HẠN
                        </span>
                      </div>
                      <p className="text-[11.5px] text-indigo-900/80 leading-relaxed">
                        Thầy/cô có toàn quyền tạo mã kích hoạt và gia hạn trực tiếp cho giáo viên tại mục <strong>Quản Trị Mã</strong>.
                      </p>
                    </div>
                  ) : planTier === 'paid' ? (
                    <div className="rounded-xl p-4 bg-emerald-50 border border-emerald-200 space-y-2">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <span className="inline-flex items-center gap-1.5 font-extrabold text-emerald-900">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                          Đã Đăng Ký Sử Dụng Phần Mềm Có Phí
                        </span>
                        <span className="px-2.5 py-0.5 rounded-md bg-emerald-600 text-white text-[10.5px] font-bold tabular-nums">
                          Còn {daysRemaining} ngày · Đã mở khóa tải về
                        </span>
                      </div>
                      <p className="text-[11.5px] text-emerald-900/85">
                        Đang mở khóa <strong>100% tính năng &amp; tải về miễn phí</strong> đến hết ngày{' '}
                        <strong>{formatVnDate(user.activeUntil)}</strong>. Cảm ơn thầy/cô đã đăng ký sử dụng phần mềm!
                      </p>
                      <button
                        type="button"
                        onClick={() => setLoggedInTab('billing')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-[11px] transition"
                      >
                        <Ticket className="w-3.5 h-3.5" />
                        <span>Gia hạn thêm / Nhập mã kích hoạt</span>
                      </button>
                    </div>
                  ) : planTier === 'trial' ? (
                    <div
                      className={`rounded-xl p-4 space-y-2.5 border ${
                        isFreeExperienceDownloadOpen
                          ? 'bg-emerald-50/80 border-emerald-200'
                          : 'bg-amber-50/80 border-amber-300'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <span
                          className={`inline-flex items-center gap-1.5 font-extrabold ${
                            isFreeExperienceDownloadOpen ? 'text-emerald-950' : 'text-amber-950'
                          }`}
                        >
                          {isFreeExperienceDownloadOpen ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                          ) : (
                            <Lock className="w-4 h-4 text-amber-600" />
                          )}
                          {isFreeExperienceDownloadOpen
                            ? 'Tài Khoản Miễn Phí · Đang Mở Khóa Trải Nghiệm Tải Về'
                            : 'Tài Khoản Miễn Phí (Đăng Nhập Email · Chưa Đăng Ký Có Phí)'}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-md text-white text-[10.5px] font-bold tabular-nums ${
                            isFreeExperienceDownloadOpen ? 'bg-emerald-600' : 'bg-amber-600'
                          }`}
                        >
                          {isFreeExperienceDownloadOpen
                            ? `Miễn phí ${daysRemaining}/${TRIAL_DURATION_DAYS} ngày · Tải trực tiếp`
                            : `Dùng thử ${daysRemaining}/${TRIAL_DURATION_DAYS} ngày · Khóa tải về`}
                        </span>
                      </div>
                      <p
                        className={`text-[11.5px] leading-relaxed ${
                          isFreeExperienceDownloadOpen ? 'text-emerald-950/90' : 'text-amber-950/90'
                        }`}
                      >
                        {isFreeExperienceDownloadOpen ? (
                          <>
                            Tài khoản của Quý thầy cô được <strong>tạo miễn phí và tải về kế hoạch bài dạy trong 4 tuần</strong> để trải nghiệm <strong>PE Smart Plan 2.0</strong>. Nếu quý thầy cô cảm thấy hữu ích hãy đánh giá và góp ý ở <strong>Tab 8</strong>. Quý thầy cô vui lòng liên hệ tác giả qua email (<strong>quantri@smartplan.pro.vn</strong>, điện thoại <strong>0915900112</strong>) để mở lượt tạo giáo án các tuần tiếp theo. Trân trọng cảm ơn quý thầy cô!
                          </>
                        ) : (
                          <>
                            Đăng nhập bằng Email chỉ là tài khoản dùng thử miễn phí trực tuyến, <strong>chưa phải đăng ký sử dụng phần mềm có phí</strong> nên <strong>tính năng tải về file Word / PDF / ZIP đang bị khóa</strong>. Để mở khóa toàn bộ: chuyển khoản, gửi email kèm <strong>hình ảnh chuyển khoản thành công</strong> tới <strong>{ADMIN_NOTIFICATION_EMAIL}</strong> để nhận <strong>Mã Kích Hoạt</strong>.
                          </>
                        )}
                      </p>
                      <div className="w-full h-2 bg-white rounded-full overflow-hidden border border-slate-200">
                        <div
                          className="h-full rounded-full transition-all bg-gradient-to-r from-emerald-500 to-blue-500"
                          style={{ width: `${trialProgressPercent}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-slate-700 flex-wrap gap-1">
                        <span>
                          Hạn dùng thử trực tuyến: <strong>{formatVnDate(user.trialEndsAt)}</strong>
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setLoggedInTab('billing')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] transition cursor-pointer"
                        >
                          <KeyRound className="w-3.5 h-3.5" />
                          <span>
                            {isFreeExperienceDownloadOpen
                              ? 'Ủng hộ duy trì / Nhập Mã Kích Hoạt'
                              : 'Thanh toán & Nhập Mã Kích Hoạt mở khóa tải về'}
                          </span>
                        </button>
                        {onNavigateToFeedback && (
                          <button
                            type="button"
                            onClick={onNavigateToFeedback}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-emerald-100/60 text-emerald-800 border border-emerald-300 font-bold text-[11px] transition cursor-pointer"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                            <span>Đánh giá &amp; Góp ý (Tab 8)</span>
                          </button>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-xl p-4 bg-rose-50 border border-rose-200 space-y-2.5">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <span className="inline-flex items-center gap-1.5 font-extrabold text-rose-900">
                          <Clock className="w-4 h-4 text-rose-600" />
                          Đã Kết Thúc Giai Đoạn Trải Nghiệm Miễn Phí 1 Học Kỳ
                        </span>
                        <span className="px-2.5 py-0.5 rounded-md bg-rose-600 text-white text-[10.5px] font-bold">
                          CHẾ ĐỘ CƠ BẢN
                        </span>
                      </div>
                      <p className="text-[11.5px] text-rose-900/90 leading-relaxed">
                        Hồ sơ và toàn bộ giáo án thầy/cô đã soạn vẫn được lưu giữ an toàn. Mời thầy/cô nhập Mã kích hoạt hoặc liên hệ tác giả để tiếp tục mở khóa đầy đủ tính năng.
                      </p>
                      <button
                        type="button"
                        onClick={() => setLoggedInTab('billing')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-xs transition"
                      >
                        <Coffee className="w-4 h-4" />
                        <span>Ủng Hộ Duy Trì &amp; Nhập Mã Kích Hoạt</span>
                      </button>
                    </div>
                  )}

                  {/* Profile Summary */}
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-1.5">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <span className="inline-flex items-center gap-1.5 font-bold text-slate-800">
                        <UserCheck className="w-4 h-4 text-emerald-600" />
                        Thông tin tài khoản cá nhân
                      </span>
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-slate-200 text-slate-700">
                        {user.authMethod === 'google'
                          ? 'Google 1 chạm'
                          : user.authMethod === 'email_passwordless'
                          ? 'Email không mật khẩu'
                          : 'Tài khoản cá nhân'}
                      </span>
                    </div>
                    <p className="text-sm font-extrabold text-slate-900 pt-1">{user.fullName}</p>
                    <p className="text-slate-600">{user.email}</p>
                    <p className="text-slate-600 font-medium">{user.schoolName}</p>
                    <div className="flex flex-wrap items-center gap-2 pt-1.5 text-[11px] text-slate-700">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-slate-200 font-semibold">
                        {(user.lastDeviceType || currentDeviceInfo.deviceType) === 'mobile' ? (
                          <Smartphone className="w-3.5 h-3.5 text-blue-600" />
                        ) : (user.lastDeviceType || currentDeviceInfo.deviceType) === 'tablet' ? (
                          <Tablet className="w-3.5 h-3.5 text-blue-600" />
                        ) : (
                          <Laptop className="w-3.5 h-3.5 text-blue-600" />
                        )}
                        <span>Thiết bị: {user.lastDeviceLabel || currentDeviceInfo.deviceLabel}</span>
                      </span>
                      {(user.lastHost || currentDeviceInfo.host) && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-600 font-medium">
                          <Globe className="w-3 h-3 text-slate-500" />
                          <span>{user.lastHost || currentDeviceInfo.host}</span>
                        </span>
                      )}
                    </div>
                    {lastSyncedAt && (
                      <p className="text-[11px] text-emerald-700 flex items-center gap-1 pt-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Đã đồng bộ giáo án lần cuối: {new Date(lastSyncedAt).toLocaleString('vi-VN')}
                      </p>
                    )}
                  </div>

                  {/* Personal Weekly Credits & Lesson Activity Summary */}
                  {(() => {
                    const myDownloadCount = Math.max(
                      user.downloadCount || 0,
                      myLessonHistory.filter((h) => isDownloadAction(h.action)).length
                    );
                    const myCreateCount = Math.max(
                      user.createCount || 0,
                      myLessonHistory.filter((h) => h.action === 'created').length
                    );
                    const filteredMyHistory = myLessonHistory.filter((h) =>
                      myHistoryFilter === 'all'
                        ? true
                        : myHistoryFilter === 'created'
                        ? h.action === 'created'
                        : isDownloadAction(h.action)
                    );
                    return (
                      <div className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-2.5">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <span className="inline-flex items-center gap-1.5 font-bold text-slate-900">
                            <History className="w-4 h-4 text-blue-600" />
                            <span>Thống kê &amp; Lịch sử Tạo / Tải giáo án</span>
                          </span>
                          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-[10px] font-bold">
                            {[
                              { id: 'all', label: `Tất cả (${myLessonHistory.length})` },
                              { id: 'created', label: `Đã tạo (${myCreateCount})` },
                              { id: 'downloaded', label: `Đã tải (${myDownloadCount})` }
                            ].map((tab) => (
                              <button
                                key={tab.id}
                                type="button"
                                onClick={() => setMyHistoryFilter(tab.id as any)}
                                className={`px-2 py-0.5 rounded transition ${
                                  myHistoryFilter === tab.id
                                    ? 'bg-slate-900 text-white'
                                    : 'text-slate-600 hover:text-slate-900'
                                }`}
                              >
                                {tab.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Clear Download & Create Metrics */}
                        <div className="grid grid-cols-2 gap-2">
                          <div className="rounded-lg bg-emerald-50/70 border border-emerald-200 px-3 py-2 flex items-center justify-between">
                            <span className="text-[11px] font-semibold text-emerald-900 inline-flex items-center gap-1">
                              <Download className="w-3.5 h-3.5 text-emerald-600" />
                              Số lần đã tải về
                            </span>
                            <strong className="text-sm font-extrabold text-emerald-700 tabular-nums">
                              {myDownloadCount}
                            </strong>
                          </div>
                          <div className="rounded-lg bg-indigo-50/70 border border-indigo-200 px-3 py-2 flex items-center justify-between">
                            <span className="text-[11px] font-semibold text-indigo-900 inline-flex items-center gap-1">
                              <BookOpen className="w-3.5 h-3.5 text-indigo-600" />
                              Số lần đã tạo
                            </span>
                            <strong className="text-sm font-extrabold text-indigo-700 tabular-nums">
                              {myCreateCount}
                            </strong>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-600 tabular-nums">
                          <span>
                            Lượt mua 20k: <strong className="text-blue-700">{user.weeklyPaidCredits || 0}</strong>
                          </span>
                          <span>·</span>
                          <span>
                            Tuần tự tạo 0 đ: <strong className="text-emerald-700">{user.freeCreatedWeekCredits || 0}</strong>
                          </span>
                          {(user.pendingBonusAfterRelogin || 0) > 0 && (
                            <>
                              <span>·</span>
                              <span className="font-bold text-amber-700">
                                Chờ đăng nhập lại để nhận {user.pendingBonusAfterRelogin} tuần tự tạo 0 đ
                              </span>
                            </>
                          )}
                        </div>
                        {(user.downloadedWeeks?.length || 0) > 0 && (
                          <div className="text-[11px] text-slate-600">
                            Các tuần đã tải về:{' '}
                            <strong className="text-emerald-800">
                              {user.downloadedWeeks!.map((w) => `Tuần ${w}`).join(', ')}
                            </strong>
                          </div>
                        )}
                        {(user.createdWeeks?.length || 0) > 0 && (
                          <div className="text-[11px] text-slate-600">
                            Các tuần đã tạo trong app:{' '}
                            <strong className="text-slate-900">
                              {user.createdWeeks!.map((w) => `Tuần ${w}`).join(', ')}
                            </strong>
                          </div>
                        )}
                        {filteredMyHistory.length === 0 ? (
                          <p className="text-[11px] text-slate-400 border-t border-slate-100 pt-2">
                            {myHistoryFilter === 'downloaded'
                              ? 'Chưa có lượt tải file Word / PDF / ZIP nào được ghi nhận trên thiết bị này.'
                              : 'Chưa có lịch sử tạo hoặc tải giáo án.'}
                          </p>
                        ) : (
                          <div className="border-t border-slate-100 pt-2 space-y-1.5 max-h-44 overflow-y-auto pr-1">
                            {filteredMyHistory.slice(0, 25).map((h) => {
                              const badge = getActionBadgeMeta(h.action);
                              return (
                                <div
                                  key={h.id}
                                  className="flex items-start justify-between gap-2 text-[11px] bg-slate-50/70 rounded-lg px-2 py-1.5 border border-slate-100"
                                >
                                  <div className="min-w-0 space-y-0.5">
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                      <span className={`text-[9.5px] font-bold px-1.5 py-0.5 rounded ${badge.cls}`}>
                                        {badge.label}
                                      </span>
                                      <strong className="text-slate-900">
                                        {h.week > 0 ? `Tuần ${h.week}` : 'Gói'}
                                      </strong>
                                      <span className="text-slate-600 truncate">({h.gradeLabel})</span>
                                    </div>
                                    <div className="text-[10px] text-slate-500 truncate">
                                      {h.title}
                                      {h.deviceLabel ? ` · ${h.deviceLabel}` : ''}
                                    </div>
                                  </div>
                                  <span className="text-[9.5px] text-slate-400 tabular-nums shrink-0 pt-0.5">
                                    {formatDateTimeShort(h.createdAt)}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {!isAdminOwner && (
                          <div className="mt-2.5 rounded-lg bg-emerald-50/75 border border-emerald-200 p-3 space-y-2 text-[11.5px] leading-relaxed text-emerald-950">
                            <p>
                              Tài khoản của Quý thầy cô được <strong>tạo miễn phí và tải về kế hoạch bài dạy trong 4 tuần</strong> để trải nghiệm <strong>PE Smart Plan 2.0</strong>. Nếu quý thầy cô cảm thấy hữu ích hãy đánh giá và góp ý ở <strong>Tab 8</strong>. Quý thầy cô vui lòng liên hệ tác giả qua email (<strong>quantri@smartplan.pro.vn</strong>, điện thoại <strong>0915900112</strong>) để mở lượt tạo giáo án các tuần tiếp theo. Trân trọng cảm ơn quý thầy cô!
                            </p>
                            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                              {onNavigateToFeedback && (
                                <button
                                  type="button"
                                  onClick={onNavigateToFeedback}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10.5px] transition cursor-pointer"
                                >
                                  <MessageSquare className="w-3 h-3" />
                                  <span>Đánh giá &amp; Góp ý (Tab 8)</span>
                                </button>
                              )}
                              <a
                                href="tel:0915900112"
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white hover:bg-emerald-100/60 text-emerald-800 border border-emerald-300 font-bold text-[10.5px] transition"
                              >
                                <Phone className="w-3 h-3" />
                                <span>0915900112</span>
                              </a>
                              <a
                                href="mailto:quantri@smartplan.pro.vn?subject=M%E1%BB%9F%20l%C6%B0%E1%BB%A3t%20t%E1%BA%A1o%20gi%C3%A1o%20%C3%A1n%20PE%20Smart%20Plan%202.0"
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white hover:bg-emerald-100/60 text-emerald-800 border border-emerald-300 font-bold text-[10.5px] transition"
                              >
                                <Mail className="w-3 h-3" />
                                <span>quantri@smartplan.pro.vn</span>
                              </a>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })()}

                  {/* Quick Notification to Author (optional for new accounts) */}
                  {!isAdminOwner && notifications.length > 0 && !notifications[0].emailSent && (
                    <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-200 flex items-center justify-between gap-2">
                      <div className="text-[11px] text-blue-900 leading-snug">
                        <strong>Gửi thông báo kích hoạt về tác giả</strong> ({ADMIN_NOTIFICATION_EMAIL}) để được hỗ trợ nhanh nhất khi cần.
                      </div>
                      <button
                        type="button"
                        disabled={isSendingGmail}
                        onClick={() => handleSendRegNotification(notifications[0])}
                        className="px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold text-[11px] shrink-0 flex items-center gap-1"
                      >
                        {isSendingGmail ? <Loader2 className="w-3 h-3 animate-spin" /> : <Send className="w-3 h-3" />}
                        <span>Gửi Gmail</span>
                      </button>
                    </div>
                  )}

                  {/* Sync + Logout Actions */}
                  <div className="flex flex-col gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        await onManualSyncUp();
                      }}
                      disabled={isSyncing}
                      className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold flex items-center justify-center gap-2 transition"
                    >
                      {isSyncing ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <RefreshCw className="w-4 h-4" />
                      )}
                      <span>Lưu &amp; Đồng Bộ Giáo Án Lên Tài Khoản Ngay</span>
                    </button>

                    <button
                      type="button"
                      disabled={isGoogleLoading}
                      onClick={handleGoogleQuickSignIn}
                      className="w-full py-2.5 px-4 rounded-xl bg-white hover:bg-blue-50 text-slate-800 border-2 border-blue-600/80 font-bold flex items-center justify-center gap-2 transition disabled:opacity-50"
                    >
                      {isGoogleLoading ? (
                        <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                      ) : (
                        <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                          <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47a5.54 5.54 0 0 1-2.4 3.63v3h3.88c2.27-2.09 3.54-5.17 3.54-8.87z" />
                          <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.09A12 12 0 0 0 12 24z" />
                          <path fill="#FBBC05" d="M5.28 14.29a7.2 7.2 0 0 1 0-4.58V6.62H1.29a12 12 0 0 0 0 10.76l3.99-3.09z" />
                          <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.62l3.99 3.09c.95-2.85 3.6-4.96 6.72-4.96z" />
                        </svg>
                      )}
                      <span>
                        {user.authMethod === 'google'
                          ? 'Đổi Tài Khoản Google Khác'
                          : 'Chuyển Sang Đăng Nhập Bằng Tài Khoản Google'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full py-2.5 px-4 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 font-bold flex items-center justify-center gap-2 transition"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Đăng Xuất / Chuyển Tài Khoản Khác</span>
                    </button>
                  </div>
                </div>
              )}

              {/* TAB 2: VOLUNTARY SUPPORT & COLLAPSIBLE FEATURE PLANS (NO PRICES) */}
              {loggedInTab === 'billing' && (
                <div className="space-y-4">
                  {/* Official Vietcombank Support & Charitable Student Fund Card */}
                  <DonationSupportCard
                    compact
                    defaultShowQr
                    suggestedTransferNote={`Ung ho PE SmartPlan - ${user.fullName || user.email.split('@')[0]}`}
                    onShowToast={showToast}
                  />

                  {/* Activation Key Redemption Box */}
                  <form
                    onSubmit={handleRedeemKey}
                    className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5"
                  >
                    <label className="block font-extrabold text-slate-900 text-xs flex items-center gap-1.5">
                      <Ticket className="w-4 h-4 text-blue-600" />
                      <span>Đã có Mã Kích Hoạt? Nhập để mở khóa ngay lập tức</span>
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={licenseCodeInput}
                        onChange={(e) => setLicenseCodeInput(e.target.value.toUpperCase())}
                        placeholder="VD: GDTC-S1-7K9M-XXXX"
                        className="flex-1 px-3 py-2.5 rounded-xl border border-slate-300 bg-white font-mono text-xs font-bold tracking-wider uppercase focus:border-blue-500 focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={isRedeeming}
                        className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-xs flex items-center gap-1.5 shrink-0 transition"
                      >
                        {isRedeeming ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Check className="w-4 h-4" />
                        )}
                        <span>Kích Hoạt</span>
                      </button>
                    </div>
                    <p className="text-[10.5px] text-slate-500">
                      Sau khi kích hoạt, thời hạn mới sẽ được cộng dồn trực tiếp vào tài khoản <strong>{user.email}</strong>.
                    </p>
                  </form>

                  {/* Collapsible Toggle: Hidden by default — only opens when user clicks "Tham khảo tính năng" */}
                  <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setShowFeaturePlans((v) => !v)}
                      className="w-full px-4 py-3 flex items-center justify-between gap-2 text-left bg-slate-50/80 hover:bg-blue-50/70 transition"
                    >
                      <span className="inline-flex items-center gap-2 font-bold text-slate-800 text-xs">
                        <Sparkles className="w-4 h-4 text-blue-600 shrink-0" />
                        <span>Tham khảo tính năng</span>
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700">
                        <span>{showFeaturePlans ? 'Thu gọn' : 'Xem chi tiết'}</span>
                        {showFeaturePlans ? (
                          <ChevronUp className="w-4 h-4" />
                        ) : (
                          <ChevronDown className="w-4 h-4" />
                        )}
                      </span>
                    </button>

                    {showFeaturePlans && (
                      <div className="p-4 border-t border-slate-200 space-y-3.5">
                        {/* Only 2 Feature Tiers: Basic & Advanced — NO PRICES */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[11.5px]">
                          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-2">
                            <div className="flex items-center gap-2">
                              <span className="px-2 py-0.5 rounded bg-slate-200 text-slate-700 text-[10px] font-extrabold uppercase">
                                Cơ bản
                              </span>
                              <span className="font-extrabold text-slate-900 text-xs">
                                Tính năng cơ bản
                              </span>
                            </div>
                            <ul className="space-y-1.5 text-slate-600 leading-snug">
                              <li className="flex items-start gap-1.5">
                                <CheckCircle2 className="w-3.5 h-3.5 text-slate-500 shrink-0 mt-0.5" />
                                <span>Duyệt, tra cứu Thư viện ảnh SGK (Tab 2) &amp; Kịch bản sư phạm (Tab 4).</span>
                              </li>
                              <li className="flex items-start gap-1.5">
                                <CheckCircle2 className="w-3.5 h-3.5 text-slate-500 shrink-0 mt-0.5" />
                                <span>Xem trước bản A4 theo từng khối hoặc gộp cả 5 khối.</span>
                              </li>
                              <li className="flex items-start gap-1.5">
                                <CheckCircle2 className="w-3.5 h-3.5 text-slate-500 shrink-0 mt-0.5" />
                                <span>Bảo toàn 100% giáo án đã tạo, không khóa cứng dữ liệu.</span>
                              </li>
                            </ul>
                          </div>

                          <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 p-3.5 space-y-2">
                            <div className="flex items-center gap-2">
                              <span className="px-2 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-extrabold uppercase">
                                Nâng cao
                              </span>
                              <span className="font-extrabold text-emerald-950 text-xs">
                                Tính năng nâng cao
                              </span>
                            </div>
                            <ul className="space-y-1.5 text-emerald-900 leading-snug">
                              <li className="flex items-start gap-1.5">
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                                <span><strong>308+ hình ảnh SGK (K1–K5)</strong>, quét bóc tách SGK &amp; làm sạch ảnh AI.</span>
                              </li>
                              <li className="flex items-start gap-1.5">
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                                <span><strong>Studio Sơ Đồ Đội Hình Pro:</strong> lưới, nhóm hình, nối nét, xoay góc, Mirror.</span>
                              </li>
                              <li className="flex items-start gap-1.5">
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                                <span>Sửa trực tiếp 4 cột, nạp mẫu riêng, kết nối <strong>Google Docs / Drive</strong> &amp; xuất Word/PDF.</span>
                              </li>
                            </ul>
                          </div>
                        </div>

                        {/* Contact Author for Activation Support — NO PRICES */}
                        <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-200 space-y-2.5">
                          <div className="font-bold text-blue-950 text-xs flex items-center gap-1.5">
                            <Mail className="w-4 h-4 text-blue-600" />
                            <span>Liên hệ @HL PE SM2.0 để được hỗ trợ kích hoạt</span>
                          </div>
                          <p className="text-[11px] text-slate-700 leading-relaxed">
                            Gửi email tới hộp thư hỗ trợ{' '}
                            <strong className="text-blue-700">{ADMIN_NOTIFICATION_EMAIL}</strong> để được hỗ trợ kích hoạt Tính năng nâng cao cho tài khoản cá nhân hoặc tổ chuyên môn.
                          </p>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <a
                              href={buildRenewalMailtoHref()}
                              className="py-2.5 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition"
                            >
                              <Mail className="w-3.5 h-3.5" />
                              <span>Mở Email Liên Hệ</span>
                            </a>
                            <button
                              type="button"
                              disabled={isSendingGmail}
                              onClick={handleSendRenewalViaGmail}
                              className="py-2.5 px-3 rounded-xl bg-white hover:bg-blue-100 text-blue-800 border border-blue-300 font-bold text-xs flex items-center justify-center gap-1.5 transition disabled:opacity-50"
                            >
                              {isSendingGmail ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Send className="w-3.5 h-3.5" />
                              )}
                              <span>Gửi Nhanh Qua Gmail</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 3: SUPER ADMIN CONTROL CENTER, LICENSE KEY & EXTENSION MANAGER */}
              {loggedInTab === 'admin' && isAdminOwner && (
                <div className="space-y-4">
                  {/* Supreme Zero-Code App Control Center */}
                  <Suspense
                    fallback={
                      <div className="p-4 rounded-xl border border-indigo-200 bg-indigo-50/40 text-xs font-bold text-indigo-700 flex items-center gap-2">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Đang mở Trung tâm Quản trị Tối cao...</span>
                      </div>
                    }
                  >
                    <AdminSuperControlPanel
                      authToken={token}
                      knownTeacherEmails={adminUsers
                        .filter((u) => u.planTier !== 'admin_lifetime')
                        .map((u) => u.email)}
                      onOpenBannerCustomizer={() => {
                        onClose();
                        if (typeof window !== 'undefined') {
                          window.dispatchEvent(new CustomEvent('gdtc_open_banner_customizer'));
                        }
                      }}
                    />
                  </Suspense>

                  {/* Payment Proof Approval Queue -> Auto Generate Key + 1-Click Activation Link + Auto Email */}
                  <div className="border-2 border-emerald-200 rounded-xl p-3.5 space-y-2.5 bg-emerald-50/40">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-extrabold text-emerald-950 text-xs flex items-center gap-1.5">
                        <ImageIcon className="w-4 h-4 text-emerald-600" />
                        <span>
                          Ảnh chuyển khoản chờ duyệt ({pendingPaymentCount} chờ · {adminPaymentRequests.length} tổng)
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={loadAdminData}
                        disabled={isLoadingAdmin}
                        className="p-1 text-emerald-700 hover:bg-emerald-100 rounded"
                        title="Làm mới danh sách"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${isLoadingAdmin ? 'animate-spin' : ''}`} />
                      </button>
                    </div>

                    {adminPaymentRequests.length === 0 ? (
                      <p className="text-[11px] text-slate-500">
                        Chưa có giáo viên nào tải lên ảnh chuyển khoản.
                      </p>
                    ) : (
                      <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                        {adminPaymentRequests.map((req) => (
                          <div
                            key={req.id}
                            className={`p-3 rounded-xl border space-y-2 ${
                              req.status === 'pending'
                                ? 'bg-white border-amber-300'
                                : 'bg-white/90 border-emerald-200'
                            }`}
                          >
                            <div className="flex items-start gap-2.5">
                              {req.proofImageDataUrl ? (
                                <button
                                  type="button"
                                  onClick={() => setPreviewReceiptUrl(req.proofImageDataUrl || null)}
                                  className="shrink-0 w-16 h-16 rounded-lg overflow-hidden border border-slate-200 bg-slate-100 hover:ring-2 hover:ring-emerald-500 transition"
                                  title="Bấm xem ảnh chuyển khoản lớn"
                                >
                                  <img
                                    src={req.proofImageDataUrl}
                                    alt={`Ảnh chuyển khoản ${req.id}`}
                                    className="w-full h-full object-cover"
                                  />
                                </button>
                              ) : (
                                <div className="shrink-0 w-16 h-16 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-400">
                                  <ImageIcon className="w-5 h-5" />
                                </div>
                              )}

                              <div className="min-w-0 flex-1 space-y-0.5">
                                <div className="flex items-center justify-between gap-2 flex-wrap">
                                  <span className="font-extrabold text-slate-900 text-xs truncate">
                                    {req.email}
                                  </span>
                                  <span
                                    className={`text-[10px] font-extrabold px-2 py-0.5 rounded shrink-0 ${
                                      req.status === 'approved'
                                        ? 'bg-emerald-100 text-emerald-800'
                                        : 'bg-amber-100 text-amber-800'
                                    }`}
                                  >
                                    {req.status === 'approved' ? 'Đã duyệt · Cấp mã' : 'Chờ duyệt'}
                                  </span>
                                </div>
                                <div className="text-[11px] text-slate-600 truncate">
                                  {req.fullName}
                                  {req.schoolName ? ` · ${req.schoolName}` : ''}
                                </div>
                                <div className="text-[11px] text-slate-700 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                                  <span className="font-bold text-emerald-700">{formatVnd(req.amountVnd)}</span>
                                  <span>· {req.scopeLabel}</span>
                                  <span className="text-slate-400">#{req.id}</span>
                                </div>
                                <div className="text-[10.5px] font-mono text-slate-500 truncate">
                                  ND: {req.transferNote}
                                </div>
                              </div>
                            </div>

                            {req.status === 'pending' ? (
                              <button
                                type="button"
                                disabled={approvingRequestId === req.id}
                                onClick={() => handleApprovePaymentRequest(req)}
                                className="w-full py-2 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition"
                              >
                                {approvingRequestId === req.id ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                )}
                                <span>Duyệt → Tự động tạo Mã &amp; Gửi Link Kích Hoạt</span>
                              </button>
                            ) : (
                              <div className="pt-1.5 border-t border-emerald-100 space-y-1.5">
                                <div className="flex items-center justify-between gap-2 text-[11px]">
                                  <span className="font-mono font-extrabold text-emerald-900">
                                    Mã: {req.licenseCode}
                                  </span>
                                  {req.activationEmailSent ? (
                                    <span className="text-[10px] font-bold text-emerald-700 inline-flex items-center gap-1">
                                      <Check className="w-3 h-3" /> Đã gửi email
                                    </span>
                                  ) : (
                                    <span className="text-[10px] font-semibold text-amber-700">
                                      Chưa gửi email
                                    </span>
                                  )}
                                </div>
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <button
                                    type="button"
                                    disabled={sendingActivationEmailId === req.id}
                                    onClick={() => handleSendActivationEmailViaGmail(req, undefined, undefined, true)}
                                    className="px-2.5 py-1 rounded-md bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold text-[10.5px] inline-flex items-center gap-1"
                                  >
                                    {sendingActivationEmailId === req.id ? (
                                      <Loader2 className="w-3 h-3 animate-spin" />
                                    ) : (
                                      <Send className="w-3 h-3" />
                                    )}
                                    <span>{req.activationEmailSent ? 'Gửi lại qua Gmail' : 'Gửi tự động qua Gmail'}</span>
                                  </button>
                                  <a
                                    href={buildActivationGmailWebHref(req)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="px-2.5 py-1 rounded-md bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 font-bold text-[10.5px] inline-flex items-center gap-1"
                                  >
                                    <Mail className="w-3 h-3" />
                                    <span>Mở Gmail gửi sẵn</span>
                                  </a>
                                  <button
                                    type="button"
                                    onClick={() => handleCopyCodeAndLink(req)}
                                    className="px-2.5 py-1 rounded-md bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-bold text-[10.5px] inline-flex items-center gap-1"
                                  >
                                    <Link2 className="w-3 h-3" />
                                    <span>{copiedKeyCode === req.id ? 'Đã chép' : 'Chép Mã & Link'}</span>
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Receipt Fullscreen Lightbox */}
                  {previewReceiptUrl && (
                    <div
                      className="fixed inset-0 z-[120] bg-slate-950/80 flex items-center justify-center p-4"
                      onClick={() => setPreviewReceiptUrl(null)}
                    >
                      <div
                        className="relative max-w-lg w-full bg-white rounded-2xl overflow-hidden shadow-2xl"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="px-4 py-2.5 bg-slate-900 text-white flex items-center justify-between text-xs font-bold">
                          <span>Ảnh biên lai chuyển khoản</span>
                          <button
                            type="button"
                            onClick={() => setPreviewReceiptUrl(null)}
                            className="p-1 hover:bg-white/15 rounded-lg"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="p-3 bg-slate-100 flex items-center justify-center max-h-[75vh] overflow-auto">
                          <img
                            src={previewReceiptUrl}
                            alt="Biên lai chuyển khoản"
                            className="max-w-full max-h-[68vh] object-contain rounded-lg"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Generate New Key Form */}
                  <form
                    onSubmit={handleAdminCreateKey}
                    className="p-4 rounded-xl bg-indigo-50/70 border border-indigo-200 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-indigo-950 text-xs flex items-center gap-1.5">
                        <Plus className="w-4 h-4 text-indigo-600" />
                        <span>Tạo Mã Kích Hoạt Mới Cho Giáo Viên</span>
                      </span>
                      <button
                        type="button"
                        onClick={loadAdminData}
                        disabled={isLoadingAdmin}
                        className="p-1 text-indigo-600 hover:bg-indigo-100 rounded"
                        title="Làm mới danh sách"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${isLoadingAdmin ? 'animate-spin' : ''}`} />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-1.5">
                      {SUBSCRIPTION_PLANS.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setAdminGenPlanId(p.id)}
                          className={`px-2.5 py-2 rounded-lg border text-left transition ${
                            adminGenPlanId === p.id
                              ? 'bg-indigo-600 text-white border-indigo-600 font-bold'
                              : 'bg-white text-slate-700 border-slate-200 hover:border-indigo-300 font-medium'
                          }`}
                        >
                          <div className="text-[11px]">{p.shortLabel}</div>
                          <div
                            className={`text-[10px] ${
                              adminGenPlanId === p.id ? 'text-indigo-100' : 'text-emerald-700 font-semibold'
                            }`}
                          >
                            {p.id === 'week_1'
                              ? '1 lượt tải tuần + 1 tuần tự tạo 0đ'
                              : p.id === 'semester_1'
                              ? '+126 ngày (Trọn 18 tuần · 1 HK)'
                              : p.id === 'year_1'
                              ? '+365 ngày (Trọn cả 2 Học kỳ)'
                              : `+${p.durationDays} ngày Full`}
                          </div>
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="email"
                        value={adminGenEmail}
                        onChange={(e) => setAdminGenEmail(e.target.value)}
                        placeholder="Email nhận (để trống = mã dùng chung)"
                        className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs focus:border-indigo-500 focus:outline-none"
                      />
                      <input
                        type="text"
                        value={adminGenNote}
                        onChange={(e) => setAdminGenNote(e.target.value)}
                        placeholder="Ghi chú (VD: Thầy Nam - TH Nghĩa Hiệp)"
                        className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs focus:border-indigo-500 focus:outline-none"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={isGeneratingKey}
                      className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition"
                    >
                      {isGeneratingKey ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Ticket className="w-4 h-4" />
                      )}
                      <span>Tạo Mã Kích Hoạt Ngay</span>
                    </button>

                    {newlyGeneratedKey && (
                      <div className="p-3 rounded-xl bg-white border-2 border-emerald-400 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-[10px] font-bold text-emerald-700 uppercase">
                              Mã vừa tạo ({newlyGeneratedKey.planLabel})
                            </div>
                            <div className="font-mono text-sm font-extrabold text-slate-900 tracking-wider select-all">
                              {newlyGeneratedKey.code}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleCopyCode(newlyGeneratedKey.code)}
                            className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-[11px] flex items-center gap-1 shrink-0"
                          >
                            {copiedKeyCode === newlyGeneratedKey.code ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                            <span>{copiedKeyCode === newlyGeneratedKey.code ? 'Đã chép' : 'Chép mã'}</span>
                          </button>
                        </div>

                        <div className="pt-2 border-t border-emerald-100 space-y-2">
                          <input
                            type="email"
                            value={manualKeyRecipientEmail}
                            onChange={(e) => setManualKeyRecipientEmail(e.target.value)}
                            placeholder="Nhập Email giáo viên để gửi ngược mã & link kích hoạt..."
                            className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-slate-50 focus:bg-white text-xs focus:border-blue-500 focus:outline-none"
                          />
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              disabled={sendingManualKeyCode === newlyGeneratedKey.code}
                              onClick={() =>
                                handleSendLicenseKeyViaGmail(newlyGeneratedKey, manualKeyRecipientEmail)
                              }
                              className="px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold text-[11px] inline-flex items-center gap-1 transition"
                            >
                              {sendingManualKeyCode === newlyGeneratedKey.code ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Send className="w-3.5 h-3.5" />
                              )}
                              <span>Gửi Mã về Email (Gmail)</span>
                            </button>
                            <a
                              href={buildLicenseKeyGmailWebHref(newlyGeneratedKey, manualKeyRecipientEmail)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 font-bold text-[11px] inline-flex items-center gap-1 transition"
                            >
                              <Mail className="w-3.5 h-3.5 text-blue-600" />
                              <span>Mở Gmail gửi mã</span>
                            </a>
                            <button
                              type="button"
                              onClick={() =>
                                handleCopyLicenseKeyAndLink(newlyGeneratedKey, manualKeyRecipientEmail)
                              }
                              className="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-bold text-[11px] inline-flex items-center gap-1 transition"
                            >
                              <Link2 className="w-3.5 h-3.5" />
                              <span>
                                {copiedKeyCode === `${newlyGeneratedKey.code}_link` ? 'Đã chép' : 'Chép Mã & Link'}
                              </span>
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </form>

                  {/* Cloud Firestore Cross-Device Activity Sync Banner for Admin */}
                  {needsCloudAdminAuth ? (
                    <div className="border border-blue-200 bg-blue-50/80 rounded-xl p-3 space-y-2.5">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                        <div className="text-[11px] text-blue-950 space-y-0.5">
                          <p className="font-extrabold flex items-center gap-1.5">
                            <Cloud className="w-4 h-4 text-blue-600 shrink-0" />
                            <span>Đang chỉ xem dữ liệu cục bộ máy này — Kết nối Cloud để gộp Điện thoại + Máy tính</span>
                          </p>
                          <p className="text-blue-900/80">
                            Xác nhận Google Quản trị 1 lần ngay trên Vercel để dù mở bằng Điện thoại hay Máy tính đều xem được toàn bộ lịch sử tạo/tải của mọi thiết bị.
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                          {unsyncedLocalCount > 0 && (
                            <button
                              type="button"
                              disabled={isSyncingLocalToCloud}
                              onClick={handlePushLocalHistoryToCloud}
                              className="px-2.5 py-2 rounded-lg bg-white hover:bg-blue-100 border border-blue-300 text-blue-800 font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                            >
                              {isSyncingLocalToCloud ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <UploadCloud className="w-3.5 h-3.5" />
                              )}
                              <span>Đẩy {unsyncedLocalCount} mục lên Cloud</span>
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={isConnectingCloudAdmin}
                            onClick={handleConnectCloudAdmin}
                            className="px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold text-[11px] inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer transition"
                          >
                            {isConnectingCloudAdmin ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Cloud className="w-3.5 h-3.5" />
                            )}
                            <span>Kết nối Cloud Vercel</span>
                          </button>
                        </div>
                      </div>
                      {isUnauthorizedDomainErr && (
                        <div className="pt-2 border-t border-blue-200 flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={async () => {
                              const host =
                                typeof window !== 'undefined' ? window.location.hostname : 'giaoan2018.vercel.app';
                              try {
                                await navigator.clipboard.writeText(host);
                                showToast(`📋 Đã sao chép tên miền "${host}"!`);
                              } catch {}
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-rose-50 border border-rose-300 text-rose-800 font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Copy className="w-3 h-3" />
                            <span>
                              Chép tên miền ({typeof window !== 'undefined' ? window.location.hostname : 'giaoan2018.vercel.app'})
                            </span>
                          </button>
                          <a
                            href={FIREBASE_AUTHORIZED_DOMAINS_URL}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-[11px] inline-flex items-center gap-1 transition"
                          >
                            <ExternalLink className="w-3 h-3" />
                            <span>Mở Firebase Authorized Domains</span>
                          </a>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="border border-emerald-200 bg-emerald-50/75 rounded-xl px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-emerald-950">
                      <span className="font-bold inline-flex items-center gap-1.5">
                        <Cloud className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>Đã đồng bộ Cloud đa thiết bị (Điện thoại + Máy tính)</span>
                      </span>
                      {unsyncedLocalCount > 0 && (
                        <button
                          type="button"
                          disabled={isSyncingLocalToCloud}
                          onClick={handlePushLocalHistoryToCloud}
                          className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10.5px] inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                        >
                          {isSyncingLocalToCloud ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <UploadCloud className="w-3 h-3" />
                          )}
                          <span>Đẩy {unsyncedLocalCount} mục trên máy này lên Cloud</span>
                        </button>
                      )}
                    </div>
                  )}

                  {/* Registered Users & 1-Click Direct Extension */}
                  <div className="border border-slate-200 rounded-xl p-3.5 space-y-2.5 bg-slate-50/70">
                    <div className="font-extrabold text-slate-900 flex items-center justify-between gap-2 flex-wrap">
                      <span className="inline-flex items-center gap-1.5">
                        <Users className="w-4 h-4 text-blue-600" />
                        <span>Danh sách Giáo viên ({adminUsers.length}) · Thiết bị &amp; Lượt tải</span>
                      </span>
                      <button
                        type="button"
                        disabled={isLoadingAdmin}
                        onClick={loadAdminData}
                        className="px-2 py-1 rounded-md bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <RefreshCw className={`w-3 h-3 ${isLoadingAdmin ? 'animate-spin' : ''}`} />
                        <span>Làm mới</span>
                      </button>
                    </div>
                    {adminUsers.length === 0 ? (
                      <p className="text-[11px] text-slate-500">Chưa có tài khoản giáo viên nào.</p>
                    ) : (
                      <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                        {adminUsers.map((u) => {
                          const dlCount = u.downloadCount || 0;
                          const crCount = u.createCount || 0;
                          const loginCount = u.loginCount || 1;
                          const quotaPayload = buildUserQuotaNoticePayload(u);
                          const isUnlimitedUser = u.planTier === 'admin_lifetime' || u.planTier === 'paid';
                          const isExhausted = !isUnlimitedUser && quotaPayload.remainingFreeWeeks <= 0;
                          const isLow = !isUnlimitedUser && quotaPayload.remainingFreeWeeks === 1;
                          const plainNotice = buildFreeQuotaNoticePlainText(quotaPayload);
                          const gmailComposeHref = buildGmailWebComposeUrl({
                            to: u.email,
                            subject: plainNotice.subject,
                            body: plainNotice.body
                          });
                          return (
                            <div
                              key={u.id}
                              className={`p-2.5 rounded-lg bg-white border space-y-1.5 ${
                                isExhausted
                                  ? 'border-rose-300 bg-rose-50/20'
                                  : isLow
                                  ? 'border-amber-300 bg-amber-50/20'
                                  : 'border-slate-200'
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <p className="font-bold text-slate-900 truncate">
                                    {u.fullName}
                                    {u.schoolName ? (
                                      <span className="font-normal text-slate-500 text-[10.5px]"> · {u.schoolName}</span>
                                    ) : null}
                                  </p>
                                  <p className="text-[10.5px] text-slate-500 truncate">{u.email}</p>
                                </div>
                                <span
                                  className={`text-[10px] font-bold px-2 py-0.5 rounded shrink-0 ${
                                    u.planTier === 'admin_lifetime'
                                      ? 'bg-indigo-100 text-indigo-800'
                                      : u.planTier === 'paid'
                                      ? 'bg-emerald-100 text-emerald-800'
                                      : isExhausted
                                      ? 'bg-rose-100 text-rose-800'
                                      : isLow
                                      ? 'bg-amber-100 text-amber-800'
                                      : 'bg-blue-100 text-blue-800'
                                  }`}
                                >
                                  {u.planTier === 'admin_lifetime'
                                    ? 'Admin · Vĩnh viễn'
                                    : u.planTier === 'paid'
                                    ? `${getShortPaidPlanBadge(u.paidPlanId)} · Còn ${u.daysRemaining} ngày`
                                    : isExhausted
                                    ? `Hết ${quotaPayload.freeWeeksLimit}/${quotaPayload.freeWeeksLimit} tuần MP`
                                    : `Còn ${quotaPayload.remainingFreeWeeks}/${quotaPayload.freeWeeksLimit} tuần MP`}
                                </span>
                              </div>

                              {/* Device + Login/Download/Create Stats Row */}
                              <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-blue-50 text-blue-800 border border-blue-200 font-bold tabular-nums">
                                  <span>{loginCount} lần ĐN</span>
                                </span>
                                <span
                                  className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded font-bold tabular-nums ${
                                    crCount > 0
                                      ? 'bg-indigo-50 text-indigo-800 border border-indigo-200'
                                      : 'bg-slate-100 text-slate-600'
                                  }`}
                                >
                                  <BookOpen className="w-3 h-3" />
                                  <span>{crCount} lần tạo</span>
                                </span>
                                <span
                                  className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded font-bold tabular-nums ${
                                    dlCount > 0
                                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                      : 'bg-slate-100 text-slate-600'
                                  }`}
                                >
                                  <Download className="w-3 h-3" />
                                  <span>{dlCount} lượt tải</span>
                                </span>
                                {u.lastHost && (
                                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-sky-50 text-sky-800 border border-sky-200 font-medium">
                                    <Globe className="w-2.5 h-2.5" />
                                    <span>{u.lastHost}</span>
                                  </span>
                                )}
                                {u.lastLoginAt ? (
                                  <span className="text-slate-400 tabular-nums ml-auto">
                                    {formatDateTimeShort(u.lastLoginAt)}
                                  </span>
                                ) : null}
                              </div>

                              {/* Per-device breakdown (logins / creates / downloads per device) */}
                              {u.deviceBreakdown && u.deviceBreakdown.length > 0 ? (
                                <div className="space-y-1 bg-slate-50 rounded-md p-1.5 border border-slate-100">
                                  {u.deviceBreakdown.map((dev, idx) => (
                                    <div
                                      key={`${u.id}_dev_${idx}`}
                                      className="flex flex-wrap items-center justify-between gap-1 text-[10px]"
                                    >
                                      <span className="inline-flex items-center gap-1 text-slate-700 font-semibold min-w-0 truncate">
                                        {dev.deviceType === 'mobile' ? (
                                          <Smartphone className="w-3 h-3 text-blue-600 shrink-0" />
                                        ) : dev.deviceType === 'tablet' ? (
                                          <Tablet className="w-3 h-3 text-indigo-600 shrink-0" />
                                        ) : (
                                          <Laptop className="w-3 h-3 text-slate-500 shrink-0" />
                                        )}
                                        <span className="truncate">{dev.deviceLabel}</span>
                                      </span>
                                      <span className="tabular-nums font-bold text-slate-600 shrink-0">
                                        <span className="text-blue-700">{dev.loginCount} ĐN</span> ·{' '}
                                        <span className="text-indigo-700">{dev.createCount} tạo</span> ·{' '}
                                        <span className="text-emerald-700">{dev.downloadCount} tải</span>
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              ) : (
                                <div className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-medium text-[10px]">
                                  {u.lastDeviceType === 'mobile' ? (
                                    <Smartphone className="w-3 h-3 text-blue-600" />
                                  ) : u.lastDeviceType === 'tablet' ? (
                                    <Tablet className="w-3 h-3 text-blue-600" />
                                  ) : (
                                    <Laptop className="w-3 h-3 text-slate-600" />
                                  )}
                                  <span>{u.lastDeviceLabel || 'Chưa ghi nhận thiết bị'}</span>
                                </div>
                              )}

                              {(u.downloadedWeeks?.length || 0) > 0 && (
                                <p className="text-[10px] text-emerald-700 truncate">
                                  Tuần đã tải: <strong>{u.downloadedWeeks!.map((w) => `T${w}`).join(', ')}</strong>
                                </p>
                              )}

                              {u.planTier !== 'admin_lifetime' && (
                                <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-100">
                                  <button
                                    type="button"
                                    disabled={sendingQuotaNoticeEmail === u.email}
                                    onClick={() => handleSendFreeQuotaNoticeViaGmail(u)}
                                    className={`px-2 py-1 rounded-md font-bold text-[10px] inline-flex items-center gap-1 transition cursor-pointer disabled:opacity-50 ${
                                      isExhausted
                                        ? 'bg-rose-600 hover:bg-rose-700 text-white'
                                        : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                                    }`}
                                  >
                                    {sendingQuotaNoticeEmail === u.email ? (
                                      <Loader2 className="w-3 h-3 animate-spin" />
                                    ) : (
                                      <Send className="w-3 h-3" />
                                    )}
                                    <span>
                                      {isExhausted
                                        ? 'B1: Gửi báo hết lượt & hỏi thăm'
                                        : `B1: Báo còn ${quotaPayload.remainingFreeWeeks} lượt & hỏi thăm`}
                                    </span>
                                  </button>
                                  <a
                                    href={gmailComposeHref}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="px-2 py-1 rounded-md bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 font-bold text-[10px] inline-flex items-center gap-1 transition"
                                  >
                                    <Mail className="w-3 h-3 text-blue-600" />
                                    <span>Mở Gmail</span>
                                  </a>
                                  <button
                                    type="button"
                                    onClick={() => handleCopyFreeQuotaNotice(u)}
                                    className="px-2 py-1 rounded-md bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-bold text-[10px] inline-flex items-center gap-1 transition cursor-pointer"
                                  >
                                    {copiedKeyCode === `quota_${u.email}` ? (
                                      <Check className="w-3 h-3 text-emerald-600" />
                                    ) : (
                                      <Copy className="w-3 h-3" />
                                    )}
                                    <span>{copiedKeyCode === `quota_${u.email}` ? 'Đã chép' : 'Chép tin'}</span>
                                  </button>
                                </div>
                              )}

                              {u.planTier !== 'admin_lifetime' && u.planTier !== 'paid' && (
                                <div
                                  className={`space-y-1.5 p-2 rounded-lg border ${
                                    isExhausted
                                      ? 'bg-emerald-50/90 border-emerald-300'
                                      : 'bg-teal-50/50 border-teal-200/80'
                                  }`}
                                >
                                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                                    <span className="text-[10px] font-extrabold text-emerald-950 inline-flex items-center gap-1 flex-wrap">
                                      <Gift className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                      <span>
                                        {isExhausted
                                          ? 'B2 · Mở lại tải & tạo:'
                                          : 'B2 · Mở thêm / Giảm lượt:'}
                                      </span>
                                      {quotaPayload.extraGrantedWeeks > 0 && (
                                        <span className="px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800 border border-emerald-300 text-[9.5px] font-extrabold">
                                          +{quotaPayload.extraGrantedWeeks} đã mở
                                        </span>
                                      )}
                                    </span>
                                    <div className="flex flex-wrap items-center gap-1">
                                      {[
                                        { weeks: 4, label: 'Mở lại (+4 lượt)', primary: true },
                                        { weeks: 2, label: '+2 lượt', primary: false },
                                        { weeks: 1, label: '+1 lượt', primary: false }
                                      ].map((opt) => {
                                        const busyKey = `${u.email.trim().toLowerCase()}_add_${opt.weeks}`;
                                        const isBusy = reopeningQuotaKey === busyKey;
                                        return (
                                          <button
                                            key={opt.weeks}
                                            type="button"
                                            disabled={Boolean(reopeningQuotaKey)}
                                            onClick={() => handleAdminReopenFreeQuota(u, opt.weeks)}
                                            className={`px-2 py-1 rounded-md font-extrabold text-[10px] inline-flex items-center gap-1 transition cursor-pointer disabled:opacity-50 ${
                                              opt.primary
                                                ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-2xs'
                                                : 'bg-white hover:bg-emerald-100 text-emerald-800 border border-emerald-300'
                                            }`}
                                          >
                                            {isBusy ? (
                                              <Loader2 className="w-3 h-3 animate-spin" />
                                            ) : opt.primary ? (
                                              <Sparkles className="w-3 h-3" />
                                            ) : null}
                                            <span>{opt.label}</span>
                                          </button>
                                        );
                                      })}
                                    </div>
                                  </div>

                                  {quotaPayload.extraGrantedWeeks > 0 && (
                                    <div className="flex flex-wrap items-center justify-between gap-1 pt-1 border-t border-emerald-200/80">
                                      <span className="text-[9.5px] font-bold text-amber-900">
                                        Giảm lại / Hủy lượt mở dư:
                                      </span>
                                      <div className="flex flex-wrap items-center gap-1">
                                        <button
                                          type="button"
                                          disabled={Boolean(reopeningQuotaKey)}
                                          onClick={() =>
                                            handleAdminSetExtraFreeQuota(
                                              u,
                                              quotaPayload.extraGrantedWeeks - 1,
                                              '-1 lượt'
                                            )
                                          }
                                          className="px-1.5 py-0.5 rounded bg-white hover:bg-amber-50 border border-amber-300 text-amber-900 font-extrabold text-[9.5px] inline-flex items-center gap-0.5 cursor-pointer disabled:opacity-50"
                                        >
                                          <Minus className="w-2.5 h-2.5" />
                                          <span>-1 lượt</span>
                                        </button>
                                        {quotaPayload.extraGrantedWeeks >= 2 && (
                                          <button
                                            type="button"
                                            disabled={Boolean(reopeningQuotaKey)}
                                            onClick={() =>
                                              handleAdminSetExtraFreeQuota(
                                                u,
                                                Math.max(0, quotaPayload.extraGrantedWeeks - 4),
                                                '-4 lượt'
                                              )
                                            }
                                            className="px-1.5 py-0.5 rounded bg-white hover:bg-amber-50 border border-amber-300 text-amber-900 font-extrabold text-[9.5px] inline-flex items-center gap-0.5 cursor-pointer disabled:opacity-50"
                                          >
                                            <Minus className="w-2.5 h-2.5" />
                                            <span>-{Math.min(4, quotaPayload.extraGrantedWeeks)} lượt</span>
                                          </button>
                                        )}
                                        <button
                                          type="button"
                                          disabled={Boolean(reopeningQuotaKey)}
                                          onClick={() => handleAdminSetExtraFreeQuota(u, 0, 'Về 0')}
                                          className="px-1.5 py-0.5 rounded bg-rose-50 hover:bg-rose-100 border border-rose-300 text-rose-800 font-extrabold text-[9.5px] inline-flex items-center gap-0.5 cursor-pointer disabled:opacity-50"
                                        >
                                          <RotateCcw className="w-2.5 h-2.5" />
                                          <span>Về 0</span>
                                        </button>
                                      </div>
                                    </div>
                                  )}
                                </div>
                              )}

                              {u.planTier !== 'admin_lifetime' && (
                                <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-100">
                                  <span className="text-[10px] text-slate-500">Quản trị nhanh:</span>
                                  {[
                                    { days: 30, label: '+30 ngày' },
                                    { days: 126, label: '+126 ngày (1 HK)' },
                                    { days: 365, label: '+365 ngày (Cả năm)' }
                                  ].map((btn) => (
                                    <button
                                      key={btn.days}
                                      type="button"
                                      disabled={extendingEmail === `${u.email}_${btn.days}`}
                                      onClick={() => handleAdminExtend(u.email, btn.days, btn.label)}
                                      className="px-2 py-1 rounded-md bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-bold text-[10px] transition cursor-pointer"
                                    >
                                      {extendingEmail === `${u.email}_${btn.days}` ? '...' : btn.label}
                                    </button>
                                  ))}
                                  {u.planTier === 'paid' && (
                                    <button
                                      type="button"
                                      disabled={managingUserAction === `${u.email}_reset_free`}
                                      onClick={async () => {
                                        setManagingUserAction(`${u.email}_reset_free`);
                                        const res = await adminManageUserAccount(u.email, 'reset_free', token);
                                        setManagingUserAction(null);
                                        if (res.success) {
                                          showToast?.(`Đã đưa tài khoản ${u.email} về gói Miễn phí.`);
                                          loadAdminData();
                                        } else {
                                          setErrorMsg(res.error || 'Không thể thu hồi gói.');
                                        }
                                      }}
                                      className="px-2 py-1 rounded-md bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 font-bold text-[10px] transition cursor-pointer"
                                    >
                                      {managingUserAction === `${u.email}_reset_free` ? '...' : 'Về Miễn phí'}
                                    </button>
                                  )}
                                  {confirmDeleteUserEmail === u.email ? (
                                    <span className="inline-flex items-center gap-1">
                                      <button
                                        type="button"
                                        disabled={managingUserAction === `${u.email}_delete`}
                                        onClick={async () => {
                                          setManagingUserAction(`${u.email}_delete`);
                                          const res = await adminManageUserAccount(u.email, 'delete', token);
                                          setManagingUserAction(null);
                                          setConfirmDeleteUserEmail(null);
                                          if (res.success) {
                                            showToast?.(`Đã xóa tài khoản ${u.email}.`);
                                            loadAdminData();
                                          } else {
                                            setErrorMsg(res.error || 'Không thể xóa tài khoản.');
                                          }
                                        }}
                                        className="px-2 py-1 rounded-md bg-rose-600 text-white font-bold text-[10px] cursor-pointer"
                                      >
                                        Xác nhận xóa
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setConfirmDeleteUserEmail(null)}
                                        className="px-1.5 py-1 rounded-md bg-slate-200 text-slate-700 font-bold text-[10px] cursor-pointer"
                                      >
                                        Hủy
                                      </button>
                                    </span>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteUserEmail(u.email)}
                                      className="px-2 py-1 rounded-md bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-[10px] transition cursor-pointer"
                                    >
                                      Xóa TK
                                    </button>
                                  )}
                                </div>
                              )}

                              {u.planTier !== 'admin_lifetime' && (() => {
                                const emailKey = u.email.toLowerCase();
                                const activeFeatures =
                                  userFeatureGrantsByEmail[emailKey] ??
                                  sanitizeFeatureKeyList(
                                    u.unlockedFeatures && u.unlockedFeatures.length > 0
                                      ? u.unlockedFeatures
                                      : getCachedUserFeatureGrant(emailKey)
                                  );
                                return (
                                  <div className="flex flex-wrap items-center gap-1 pt-1 border-t border-slate-100">
                                    <span className="text-[10px] font-bold text-indigo-800 mr-0.5">
                                      Mở tính năng riêng:
                                    </span>
                                    {APP_FEATURE_DEFINITIONS.map((feat) => {
                                      const isGranted = activeFeatures.includes(feat.key);
                                      const busyKey = `${emailKey}_${feat.key}`;
                                      return (
                                        <button
                                          key={feat.key}
                                          type="button"
                                          disabled={savingFeatureGrantKey === busyKey}
                                          onClick={async () => {
                                            const nextList = isGranted
                                              ? activeFeatures.filter((k) => k !== feat.key)
                                              : [...activeFeatures, feat.key];
                                            setSavingFeatureGrantKey(busyKey);
                                            const res = await adminSetUserFeatureGrants(
                                              emailKey,
                                              nextList,
                                              token
                                            );
                                            setSavingFeatureGrantKey(null);
                                            if (res.success) {
                                              setUserFeatureGrantsByEmail((prev) => ({
                                                ...prev,
                                                [emailKey]: res.features
                                              }));
                                              showToast?.(
                                                `${!isGranted ? 'Đã mở khóa' : 'Đã tắt mở riêng'} "${feat.shortLabel}" cho ${u.email}`
                                              );
                                            } else {
                                              setErrorMsg(
                                                res.error || 'Không thể cập nhật quyền tính năng.'
                                              );
                                            }
                                          }}
                                          className={`px-1.5 py-0.5 rounded-md border text-[10px] font-bold transition cursor-pointer disabled:opacity-50 ${
                                            isGranted
                                              ? 'bg-emerald-600 text-white border-emerald-700'
                                              : 'bg-slate-50 hover:bg-indigo-50 text-slate-600 border-slate-200 hover:border-indigo-300'
                                          }`}
                                          title={
                                            isGranted
                                              ? `Đang mở riêng "${feat.title}" cho ${u.email} (bấm để tắt)`
                                              : `Bấm để mở riêng "${feat.title}" cho ${u.email}`
                                          }
                                        >
                                          {savingFeatureGrantKey === busyKey
                                            ? '...'
                                            : `${isGranted ? '✓ ' : '+ '}${feat.shortLabel}`}
                                        </button>
                                      );
                                    })}
                                  </div>
                                );
                              })()}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Teacher Weekly Lesson Creation & Download History + Email Notifier */}
                  {(() => {
                    const totalCreated = adminLessonHistory.filter((i) => i.action === 'created').length;
                    const totalDownloaded = adminLessonHistory.filter((i) => isDownloadAction(i.action)).length;
                    const totalMobileHist = adminLessonHistory.filter(
                      (i) => i.deviceType === 'mobile' || i.deviceType === 'tablet'
                    ).length;
                    const totalDesktopHist = adminLessonHistory.length - totalMobileHist;
                    const filteredAdminHistory = adminLessonHistory.filter((item) => {
                      const matchesAction =
                        adminHistoryFilter === 'all'
                          ? true
                          : adminHistoryFilter === 'created'
                          ? item.action === 'created'
                          : isDownloadAction(item.action);
                      const isMob = item.deviceType === 'mobile' || item.deviceType === 'tablet';
                      const matchesDevice =
                        adminHistoryDeviceFilter === 'all'
                          ? true
                          : adminHistoryDeviceFilter === 'mobile'
                          ? isMob
                          : !isMob;
                      return matchesAction && matchesDevice;
                    });
                    return (
                      <div className="border border-blue-200 rounded-xl p-3.5 space-y-2.5 bg-blue-50/35">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <span className="font-extrabold text-slate-900 text-xs flex items-center gap-1.5">
                            <BookOpen className="w-4 h-4 text-blue-600" />
                            <span>Lịch sử Tạo &amp; Tải Giáo án Tuần ({adminLessonHistory.length})</span>
                          </span>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-[10px] font-bold">
                              {[
                                { id: 'all', label: `Tất cả (${adminLessonHistory.length})` },
                                { id: 'created', label: `Đã tạo (${totalCreated})` },
                                { id: 'downloaded', label: `Đã tải (${totalDownloaded})` }
                              ].map((tab) => (
                                <button
                                  key={tab.id}
                                  type="button"
                                  onClick={() => setAdminHistoryFilter(tab.id as any)}
                                  className={`px-2 py-0.5 rounded cursor-pointer ${
                                    adminHistoryFilter === tab.id
                                      ? 'bg-slate-900 text-white'
                                      : 'text-slate-600 hover:text-slate-900'
                                  }`}
                                >
                                  {tab.label}
                                </button>
                              ))}
                            </div>
                            <div className="inline-flex rounded-lg border border-blue-200 bg-white p-0.5 text-[10px] font-bold">
                              {[
                                { id: 'all', label: 'Mọi TB' },
                                { id: 'mobile', label: `ĐT (${totalMobileHist})` },
                                { id: 'desktop', label: `MT (${totalDesktopHist})` }
                              ].map((devTab) => (
                                <button
                                  key={devTab.id}
                                  type="button"
                                  onClick={() => setAdminHistoryDeviceFilter(devTab.id as any)}
                                  className={`px-2 py-0.5 rounded cursor-pointer ${
                                    adminHistoryDeviceFilter === devTab.id
                                      ? 'bg-blue-600 text-white'
                                      : 'text-slate-600 hover:text-blue-700'
                                  }`}
                                >
                                  {devTab.label}
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>

                        {filteredAdminHistory.length === 0 ? (
                          <p className="text-[11px] text-slate-500">
                            {adminHistoryFilter === 'downloaded'
                              ? 'Chưa có lượt tải Word / PDF / ZIP nào được ghi nhận.'
                              : 'Chưa có giáo viên nào tạo hoặc tải giáo án tuần.'}
                          </p>
                        ) : (
                          <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                            {filteredAdminHistory.slice(0, 60).map((item) => {
                              const actionMeta = getActionBadgeMeta(item.action);
                              return (
                                <div
                                  key={item.id}
                                  className="p-2.5 rounded-lg bg-white border border-slate-200 space-y-1.5"
                                >
                                  <div className="flex items-start justify-between gap-2">
                                    <div className="min-w-0">
                                      <div className="flex items-center gap-1.5 flex-wrap">
                                        <span className="font-extrabold text-slate-900 text-[11px] truncate">
                                          {item.fullName || item.email}
                                        </span>
                                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${actionMeta.cls}`}>
                                          {actionMeta.label}
                                          {item.week > 0 ? ` · Tuần ${item.week}` : ''}
                                        </span>
                                      </div>
                                      <div className="text-[10.5px] text-slate-500 truncate">
                                        {item.email} · {item.gradeLabel} · {item.title}
                                      </div>
                                      {(item.deviceLabel || item.host) && (
                                        <div className="flex flex-wrap items-center gap-1.5 pt-0.5 text-[10px] text-slate-500">
                                          {item.deviceLabel && (
                                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-medium">
                                              {item.deviceType === 'mobile' ? (
                                                <Smartphone className="w-2.5 h-2.5 text-blue-600" />
                                              ) : item.deviceType === 'tablet' ? (
                                                <Tablet className="w-2.5 h-2.5 text-blue-600" />
                                              ) : (
                                                <Laptop className="w-2.5 h-2.5 text-slate-600" />
                                              )}
                                              <span>{item.deviceLabel}</span>
                                            </span>
                                          )}
                                          {item.host && (
                                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-sky-50 text-sky-700 font-medium">
                                              <Globe className="w-2.5 h-2.5" />
                                              <span>{item.host}</span>
                                            </span>
                                          )}
                                        </div>
                                      )}
                                    </div>
                                    <span className="text-[10px] text-slate-400 tabular-nums shrink-0">
                                      {formatDateTimeShort(item.createdAt)}
                                    </span>
                                  </div>
                                  <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-100">
                                    <button
                                      type="button"
                                      disabled={sendingWeeklyNoticeId === item.id}
                                      onClick={() => handleSendWeeklyHistoryEmailViaGmail(item)}
                                      className="px-2 py-1 rounded-md bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold text-[10px] inline-flex items-center gap-1"
                                    >
                                      {sendingWeeklyNoticeId === item.id ? (
                                        <Loader2 className="w-3 h-3 animate-spin" />
                                      ) : (
                                        <Send className="w-3 h-3" />
                                      )}
                                      <span>
                                        {item.notifiedEmailSent
                                          ? `Gửi lại mail báo Tuần ${item.week}`
                                          : `Gửi mail báo Tuần ${item.week}`}
                                      </span>
                                    </button>
                                    <a
                                      href={buildWeeklyNoticeGmailWebHref(item)}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="px-2 py-1 rounded-md bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 font-bold text-[10px] inline-flex items-center gap-1"
                                    >
                                      <Mail className="w-3 h-3" />
                                      <span>Mở Gmail</span>
                                    </a>
                                    {item.notifiedEmailSent && (
                                      <span className="text-[10px] font-bold text-emerald-700 inline-flex items-center gap-0.5">
                                        <Check className="w-3 h-3" /> Đã gửi mail
                                      </span>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })()}

                  {/* Generated Keys History */}
                  <div className="border border-slate-200 rounded-xl p-3.5 space-y-2 bg-white">
                    <div className="font-bold text-slate-800 flex items-center gap-1.5">
                      <KeyRound className="w-3.5 h-3.5 text-indigo-600" />
                      <span>Lịch sử Mã Kích Hoạt ({adminKeys.length})</span>
                    </div>
                    {adminKeys.length === 0 ? (
                      <p className="text-[11px] text-slate-500">Chưa tạo mã kích hoạt nào.</p>
                    ) : (
                      <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                        {adminKeys.slice(0, 25).map((k) => (
                          <div
                            key={k.code}
                            className="p-2 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="font-mono font-extrabold text-slate-900 text-[11px]">
                                  {k.code}
                                </span>
                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 font-semibold">
                                  {k.planLabel}
                                </span>
                              </div>
                              <p className="text-[10px] text-slate-500 truncate">
                                {k.redeemedAt
                                  ? `Đã dùng bởi ${k.redeemedByEmail} (${formatVnDate(k.redeemedAt)})`
                                  : k.targetEmail
                                  ? `Cấp riêng: ${k.targetEmail}`
                                  : k.note || 'Chưa sử dụng · Dùng cho mọi tài khoản'}
                              </p>
                            </div>
                            {k.redeemedAt ? (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-200 text-slate-600 shrink-0">
                                Đã dùng
                              </span>
                            ) : (
                              <div className="flex items-center gap-1 shrink-0 flex-wrap justify-end">
                                {k.targetEmail && (
                                  <button
                                    type="button"
                                    disabled={sendingManualKeyCode === k.code}
                                    onClick={() => handleSendLicenseKeyViaGmail(k, k.targetEmail || '')}
                                    className="px-2 py-1 rounded-md bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold text-[10px] flex items-center gap-1"
                                    title={`Gửi mã về email ${k.targetEmail}`}
                                  >
                                    {sendingManualKeyCode === k.code ? (
                                      <Loader2 className="w-3 h-3 animate-spin" />
                                    ) : (
                                      <Send className="w-3 h-3" />
                                    )}
                                    <span>Gửi mail</span>
                                  </button>
                                )}
                                <a
                                  href={buildLicenseKeyGmailWebHref(k, k.targetEmail)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="px-2 py-1 rounded-md bg-white hover:bg-blue-50 text-slate-700 border border-slate-200 font-bold text-[10px] flex items-center gap-1"
                                  title="Mở Gmail soạn sẵn mã & link kích hoạt"
                                >
                                  <Mail className="w-3 h-3 text-blue-600" />
                                  <span>Gmail</span>
                                </a>
                                <button
                                  type="button"
                                  onClick={() => handleCopyCode(k.code)}
                                  className="px-2 py-1 rounded-md bg-white hover:bg-blue-50 text-blue-700 border border-slate-200 font-bold text-[10px] flex items-center gap-1"
                                >
                                  <Copy className="w-3 h-3" />
                                  <span>{copiedKeyCode === k.code ? 'Đã chép' : 'Chép'}</span>
                                </button>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* NOT LOGGED IN: PASSWORDLESS 30-DAY FREE TRIAL FLOW */
            <div className="p-5 space-y-4 text-xs">
              {gateReason && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 flex items-start gap-2">
                  <Sparkles className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div className="leading-relaxed">
                    <p className="font-bold text-amber-900">
                      Mở khóa Full 100% tính năng miễn phí trọn 1 học kỳ (120 ngày)
                    </p>
                    <p className="text-[11px] text-amber-800 mt-0.5">
                      Đăng nhập nhanh bằng tài khoản cá nhân (không cần mật khẩu) để sử dụng: <strong>{gateReason}</strong>
                    </p>
                  </div>
                </div>
              )}

              {/* 1-Semester Free Online Trial Hero Card */}
              <div className="rounded-xl bg-gradient-to-br from-emerald-50 via-blue-50/70 to-indigo-50/70 border border-emerald-200 p-3 sm:p-4 space-y-1.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="inline-flex items-center gap-1.5 font-extrabold text-emerald-950 text-xs">
                    <Gift className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>
                      {isEn
                        ? 'Free Educator Sign-In (120-Day Full Semester Access)'
                        : 'Đăng Nhập Tài Khoản Miễn Phí (Trải Nghiệm 120 Ngày)'}
                    </span>
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-extrabold">
                    {isEn ? 'PASSWORDLESS' : 'KHÔNG CẦN MẬT KHẨU'}
                  </span>
                </div>
                <p className="text-[11.5px] font-bold text-blue-900 leading-relaxed">
                  {isEn
                    ? 'Welcome! Please enter your educator account details below to sign in.'
                    : 'Xin mời Quý thầy cô vui lòng nhập thông tin tài khoản để đăng nhập ứng dụng.'}
                </p>
                <p className="text-[11px] sm:text-[11.5px] text-slate-700 leading-relaxed">
                  {isEn ? (
                    <>
                      Sign in instantly with <strong>Google</strong> or your <strong>personal email</strong> to plan, edit, and sync PE lessons online for free.
                    </>
                  ) : (
                    <>
                      Đăng nhập nhanh bằng <strong>Google</strong> hoặc <strong>Email cá nhân</strong> để xem &amp; soạn bài trực tuyến miễn phí. <em>(Tính năng tải file Word / PDF / ZIP mở khóa sau khi thanh toán &amp; nhập Mã Kích Hoạt.)</em>
                    </>
                  )}
                </p>
              </div>

              {/* Author Heartfelt Open Letter on Login Screen */}
              <AuthorOpenLetterCard
                variant="login"
                onOpenFeedback={
                  onNavigateToFeedback
                    ? () => {
                        onClose();
                        onNavigateToFeedback();
                      }
                    : undefined
                }
              />

              {/* Prominent Reminder: Please Use Real Teacher Email / Google Account */}
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div className="text-[11px] sm:text-[11.5px] leading-relaxed space-y-0.5">
                  <p className="font-extrabold text-amber-950">
                    {isEn
                      ? 'Kindly use an active, real personal Email address:'
                      : 'Kính mong Quý thầy/cô sử dụng tài khoản Email thật đang hoạt động:'}
                  </p>
                  <p className="text-amber-900">
                    {isEn ? (
                      <>
                        We recommend <strong>1-Tap Google Sign-In</strong> or your real{' '}
                        <strong>educator email</strong> so you can receive license keys, bonus free access updates, long-term cloud lesson sync, and direct technical support. Accounts using disposable or mistyped emails will not receive support messages.
                      </>
                    ) : (
                      <>
                        Ưu tiên bấm <strong>Đăng nhập Google (1 chạm)</strong> hoặc nhập đúng{' '}
                        <strong>Email cá nhân thật</strong> để nhận <strong>Mã kích hoạt bản quyền</strong>, thông báo{' '}
                        <strong>mở thêm lượt tạo/tải miễn phí</strong>, lưu đồng bộ giáo án lâu dài và được{' '}
                        <strong>hỗ trợ kỹ thuật nhanh nhất</strong>. Tài khoản dùng email ảo hoặc gõ sai địa chỉ sẽ không nhận được thư hỗ trợ.
                      </>
                    )}
                  </p>
                </div>
              </div>

              {errorMsg && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span className="font-medium leading-relaxed">{errorMsg}</span>
                </div>
              )}

              {successMsg && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
                  <span className="font-medium leading-relaxed">{successMsg}</span>
                </div>
              )}

              {/* In-App Browser Helper Banner (Zalo, Facebook, Messenger, TikTok) */}
              {inAppBrowserName && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 space-y-2">
                  <div className="flex items-start gap-2">
                    <Smartphone className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <p className="text-[11.5px] leading-relaxed">
                      Thầy/cô đang mở ứng dụng bên trong <strong>{inAppBrowserName}</strong> (nơi Google chặn cửa sổ đăng nhập). Để vào ngay trên điện thoại: chỉ cần <strong>nhập Email cá nhân bên dưới</strong> (không cần mật khẩu) hoặc mở trang này bằng <strong>Chrome / Safari</strong>.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => emailInputRef.current?.focus()}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-bold text-[11px] active:bg-emerald-700"
                    >
                      Nhập Email vào ngay
                    </button>
                    <button
                      type="button"
                      onClick={handleCopyLinkForBrowser}
                      className="px-3 py-1.5 rounded-lg bg-white border border-amber-300 text-amber-900 font-bold text-[11px] flex items-center gap-1 active:bg-amber-100"
                    >
                      {copiedPageUrl ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedPageUrl ? 'Đã sao chép link' : 'Sao chép link mở Chrome/Safari'}</span>
                    </button>
                  </div>
                </div>
              )}

              {/* 1-Tap Google Sign-In */}
              <button
                type="button"
                disabled={isGoogleLoading || isSubmitting}
                onClick={handleGoogleQuickSignIn}
                className="w-full min-h-[46px] py-3 px-4 rounded-xl bg-white hover:bg-slate-50 active:bg-blue-50 border-2 border-blue-600 text-slate-900 font-extrabold text-xs shadow-xs flex items-center justify-center gap-2.5 transition disabled:opacity-50"
              >
                {isGoogleLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                ) : (
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47a5.54 5.54 0 0 1-2.4 3.63v3h3.88c2.27-2.09 3.54-5.17 3.54-8.87z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.09A12 12 0 0 0 12 24z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.29a7.2 7.2 0 0 1 0-4.58V6.62H1.29a12 12 0 0 0 0 10.76l3.99-3.09z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.62l3.99 3.09c.95-2.85 3.6-4.96 6.72-4.96z"
                    />
                  </svg>
                )}
                <span>
                  {isEn
                    ? 'Continue with Google Account (1-Tap · Passwordless)'
                    : 'Tiếp Tục Với Tài Khoản Google (1 Chạm · Không Mật Khẩu)'}
                </span>
              </button>

              {/* Remembered Accounts — 1-Tap Re-entry */}
              {rememberedAccounts.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-[11px] font-bold text-slate-600">
                    {isEn
                      ? 'Saved accounts on this device (1-tap sign in):'
                      : 'Tài khoản đã dùng trên máy này (bấm 1 chạm để vào ngay):'}
                  </p>
                  <div className="space-y-1.5">
                    {rememberedAccounts.map((acc) => (
                      <div
                        key={acc.email}
                        className="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-blue-50/70 hover:border-blue-300 transition"
                      >
                        <button
                          type="button"
                          disabled={isSubmitting}
                          onClick={() => handleQuickRememberedSignIn(acc)}
                          className="flex-1 text-left min-w-0 flex items-center gap-2.5 min-h-[40px]"
                        >
                          <div className="w-8 h-8 rounded-lg bg-blue-600 text-white font-extrabold text-xs flex items-center justify-center shrink-0">
                            {(acc.fullName || acc.email).charAt(0).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <p className="font-bold text-slate-900 truncate">{acc.fullName}</p>
                            <p className="text-[10.5px] text-slate-500 truncate">{acc.email}</p>
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => removeRememberedAccount(acc.email)}
                          className="p-2 text-slate-400 hover:text-red-600 rounded-lg"
                          title={isEn ? 'Remove saved account' : 'Xóa khỏi danh sách ghi nhớ'}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Divider */}
              <div className="relative flex items-center justify-center">
                <div className="border-t border-slate-200 w-full" />
                <span className="bg-white px-2.5 text-[10.5px] font-semibold text-slate-400 whitespace-nowrap">
                  {isEn
                    ? 'or enter your personal email (no password needed)'
                    : 'hoặc nhập Email cá nhân (không cần tạo mật khẩu)'}
                </span>
                <div className="border-t border-slate-200 w-full" />
              </div>

              {/* Passwordless Personal Email Form */}
              <form onSubmit={handlePasswordlessSubmit} noValidate className="space-y-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    {isEn ? 'Your Personal Email' : 'Email cá nhân của thầy/cô'}{' '}
                    <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3 sm:top-2.5" />
                    <input
                      ref={emailInputRef}
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      enterKeyHint="go"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={isEn ? 'educator.pe@gmail.com' : 'giaovien.gdtc@gmail.com'}
                      className="w-full pl-9 pr-3 py-2.5 text-base sm:text-xs border border-slate-300 rounded-xl focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                  {(() => {
                    const trimmed = email.trim();
                    if (!trimmed || !trimmed.includes('@') || trimmed.endsWith('@')) return null;
                    const check = evaluateEmailLocally(trimmed);
                    if (check.status === 'typo' && check.suggestedEmail) {
                      return (
                        <div className="mt-1.5 p-2 rounded-lg bg-amber-50 border border-amber-300 text-amber-950 text-[11px] flex flex-wrap items-center justify-between gap-2">
                          <span>
                            {isEn ? (
                              <>
                                ⚠️ Did you mean <strong>{check.suggestedEmail}</strong>?
                              </>
                            ) : (
                              <>
                                ⚠️ Có vẻ thầy/cô gõ nhầm tên miền — ý là{' '}
                                <strong>{check.suggestedEmail}</strong>?
                              </>
                            )}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setEmail(check.suggestedEmail || '');
                              setErrorMsg(null);
                            }}
                            className="px-2.5 py-1 rounded-md bg-amber-600 hover:bg-amber-700 text-white font-bold text-[10.5px] cursor-pointer transition"
                          >
                            {isEn
                              ? `Fix to ${check.suggestedEmail}`
                              : `Sửa nhanh thành ${check.suggestedEmail}`}
                          </button>
                        </div>
                      );
                    }
                    if (check.status === 'disposable') {
                      return (
                        <p className="mt-1.5 text-[11px] font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-2.5 py-1.5 leading-snug">
                          {isEn
                            ? '⚠️ Disposable or temporary emails are not supported. Please enter your active personal email.'
                            : `⚠️ ${check.reason} Quý thầy/cô vui lòng nhập Email thật đang sử dụng.`}
                        </p>
                      );
                    }
                    if (check.status === 'suspicious') {
                      return (
                        <p className="mt-1.5 text-[11px] font-medium text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5 leading-snug">
                          {isEn ? (
                            <>
                              💡 This looks like a placeholder email. Please use your <strong>real email</strong> to receive support and keep your lesson plans synced.
                            </>
                          ) : (
                            <>
                              💡 Địa chỉ này giống email gõ thử. Quý thầy/cô nên dùng <strong>Email thật</strong> để nhận hỗ trợ, mở thêm lượt miễn phí và bảo toàn giáo án đã soạn.
                            </>
                          )}
                        </p>
                      );
                    }
                    return null;
                  })()}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      {isEn ? 'Educator Full Name' : 'Họ và tên giáo viên'}
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-slate-400 absolute left-3 top-3 sm:top-2.5" />
                      <input
                        type="text"
                        autoComplete="name"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder={isEn ? 'e.g., Alex Morgan' : 'VD: Nguyễn Văn An'}
                        className="w-full pl-9 pr-3 py-2 text-base sm:text-xs border border-slate-300 rounded-xl focus:border-blue-500 focus:outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      {isEn ? 'School / Institution' : 'Đơn vị / Trường'}
                    </label>
                    <div className="relative">
                      <School className="w-4 h-4 text-slate-400 absolute left-3 top-3 sm:top-2.5" />
                      <input
                        type="text"
                        autoComplete="organization"
                        value={schoolName}
                        onChange={(e) => setSchoolName(e.target.value)}
                        placeholder={isEn ? 'e.g., Greenfield Primary School' : 'VD: Trường Tiểu học / THCS...'}
                        className="w-full pl-9 pr-3 py-2 text-base sm:text-xs border border-slate-300 rounded-xl focus:border-blue-500 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                <label className="flex items-center gap-2 text-[11px] text-slate-600 cursor-pointer select-none py-1">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span>
                    {isEn
                      ? 'Keep me signed in on this device'
                      : 'Ghi nhớ đăng nhập trên thiết bị này cho lần mở sau'}
                  </span>
                </label>

                <button
                  type="submit"
                  disabled={isSubmitting || isGoogleLoading}
                  className="w-full min-h-[46px] py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-blue-600 hover:from-emerald-700 hover:to-blue-700 active:opacity-90 disabled:opacity-50 text-white font-extrabold text-xs shadow-sm flex items-center justify-center gap-2 transition"
                >
                  {isSubmitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Sparkles className="w-4 h-4 text-amber-200" />
                  )}
                  <span>
                    {isEn
                      ? 'Start Free 1-Semester Access (Passwordless)'
                      : 'Vào Dùng Miễn Phí Trọn 1 Học Kỳ (Không Cần Mật Khẩu)'}
                  </span>
                </button>
              </form>

              {/* Transparent Pricing & Contact Footer */}
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600 space-y-1 leading-relaxed">
                <p>
                  {isEn ? (
                    <>
                      <strong className="text-slate-800">☕ Built for the Global PE Community:</strong> Free full-semester access (120 days) with 100% protection for your saved lesson plans. Voluntary support is always optional.
                    </>
                  ) : (
                    <>
                      <strong className="text-slate-800">☕ Vì cộng đồng giáo viên GDTC:</strong> Mở miễn phí trọn 1 học kỳ (120 ngày) &amp; cam kết bảo toàn 100% giáo án cũ. Nếu thấy hữu ích, thầy cô có thể ủng hộ tùy tâm duy trì máy chủ/API bất cứ lúc nào.
                    </>
                  )}
                </p>
                <p>
                  {isEn ? 'Questions, feedback & direct author support: ' : 'Mọi ý kiến đóng góp & hỗ trợ gửi về: '}
                  <a
                    href={`mailto:${ADMIN_NOTIFICATION_EMAIL}`}
                    className="font-bold text-blue-700 hover:underline"
                  >
                    {ADMIN_NOTIFICATION_EMAIL}
                  </a>
                </p>
              </div>

              {/* Optional Legacy Password Login Collapsible */}
              <div className="pt-1 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowLegacyPassword((v) => !v)}
                  className="w-full py-2 text-[11px] text-slate-500 hover:text-slate-700 font-medium flex items-center justify-center gap-1"
                >
                  <span>Đã có tài khoản mật khẩu cũ?</span>
                  {showLegacyPassword ? (
                    <ChevronUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                </button>
                {showLegacyPassword && (
                  <form onSubmit={handleLegacyPasswordLogin} noValidate className="mt-2 p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                    <p className="text-[10.5px] text-slate-500">
                      Lưu ý: Bạn vẫn có thể vào lại tài khoản cũ ngay bên trên chỉ bằng Email mà không cần mật khẩu.
                    </p>
                    <input
                      type="password"
                      autoComplete="current-password"
                      required
                      value={legacyPassword}
                      onChange={(e) => setLegacyPassword(e.target.value)}
                      placeholder="Nhập mật khẩu cũ..."
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-base sm:text-xs focus:border-blue-500 focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full min-h-[42px] py-2 rounded-lg bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs flex items-center justify-center gap-1.5"
                    >
                      <LogIn className="w-3.5 h-3.5" />
                      <span>Đăng nhập bằng mật khẩu cũ</span>
                    </button>
                  </form>
                )}
              </div>

              {/* Community Appreciation Footer: Like, Heart, Share + 120-Day Trial Thank-You */}
              <div className="rounded-2xl bg-gradient-to-br from-rose-50/70 via-white to-blue-50/70 border border-rose-200/80 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-[11px] font-extrabold text-slate-800">
                    Ủng hộ tinh thần &amp; nhận ưu đãi tạo giáo án 120 ngày miễn phí:
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const next = !hasLikedApp;
                      setHasLikedApp(next);
                      const msg =
                        'Cảm ơn Quý thầy cô đã thích, thả tim, chia sẻ ứng dụng này! Nhận ngay ưu đãi sử dụng miễn phí tạo giáo án 120 ngày.';
                      setAppreciationThankYou(msg);
                      showToast(`👍 ${msg}`);
                    }}
                    className={`min-h-[40px] px-2.5 py-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer whitespace-nowrap ${
                      hasLikedApp
                        ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                        : 'bg-white hover:bg-blue-50 text-blue-700 border-blue-200'
                    }`}
                  >
                    <ThumbsUp className="w-3.5 h-3.5 shrink-0" />
                    <span>{hasLikedApp ? 'Đã Thích' : 'Thích'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const next = !hasHeartedApp;
                      setHasHeartedApp(next);
                      const msg =
                        'Cảm ơn Quý thầy cô đã thích, thả tim, chia sẻ ứng dụng này! Nhận ngay ưu đãi sử dụng miễn phí tạo giáo án 120 ngày.';
                      setAppreciationThankYou(msg);
                      showToast(`❤️ ${msg}`);
                    }}
                    className={`min-h-[40px] px-2.5 py-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer whitespace-nowrap ${
                      hasHeartedApp
                        ? 'bg-rose-600 text-white border-rose-600 shadow-xs'
                        : 'bg-white hover:bg-rose-50 text-rose-600 border-rose-200'
                    }`}
                  >
                    <Heart className={`w-3.5 h-3.5 shrink-0 ${hasHeartedApp ? 'fill-current' : ''}`} />
                    <span>{hasHeartedApp ? 'Đã Thả Tim' : 'Thả tim'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={async () => {
                      setHasSharedApp(true);
                      const shareUrl = typeof window !== 'undefined' ? window.location.origin : '';
                      const shareData = {
                        title: 'PE SmartPlan 2.0 — Tạo Giáo Án GDTC Tiểu Học',
                        text: 'Mời Quý thầy cô dùng thử miễn phí 120 ngày ứng dụng tạo giáo án GDTC chuẩn GDPT 2018!',
                        url: shareUrl
                      };
                      try {
                        if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
                          await navigator.share(shareData);
                        } else if (typeof navigator !== 'undefined' && navigator.clipboard) {
                          await navigator.clipboard.writeText(`${shareData.text} ${shareUrl}`);
                        }
                      } catch {
                        // Ignore share sheet cancellation while still rewarding intent
                      }
                      const msg =
                        'Cảm ơn Quý thầy cô đã thích, thả tim, chia sẻ ứng dụng này! Nhận ngay ưu đãi sử dụng miễn phí tạo giáo án 120 ngày.';
                      setAppreciationThankYou(msg);
                      showToast(`🎁 ${msg}`);
                    }}
                    className={`min-h-[40px] px-2.5 py-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer whitespace-nowrap ${
                      hasSharedApp
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                        : 'bg-white hover:bg-emerald-50 text-emerald-700 border-emerald-200'
                    }`}
                  >
                    <Share2 className="w-3.5 h-3.5 shrink-0" />
                    <span>{hasSharedApp ? 'Đã Chia Sẻ' : 'Chia sẻ'}</span>
                  </button>
                </div>

                {appreciationThankYou && (
                  <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 flex items-start gap-2 animate-fade-in">
                    <Gift className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <p className="text-[11.5px] font-bold leading-relaxed">
                      {appreciationThankYou}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
