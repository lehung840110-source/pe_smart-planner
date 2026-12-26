import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { onAuthStateChanged } from 'firebase/auth';
import {
  Activity,
  Users,
  Eye,
  CalendarDays,
  UserCheck,
  RefreshCw,
  Smartphone,
  Tablet,
  Monitor,
  ChevronRight,
  X,
  WifiOff,
  ShieldCheck,
  Clock,
  Search,
  Cloud,
  Download,
  BookOpen,
  LogIn,
  AlertTriangle,
  Mail,
  Send,
  Copy,
  Check,
  Globe,
  Loader2,
  UploadCloud,
  ExternalLink,
  Heart,
  Star,
  ChevronDown,
  ChevronUp,
  MessageSquareHeart,
  MailCheck,
  MailWarning,
  Inbox,
  CheckSquare,
  Square,
  Gift,
  Unlock,
  Minus,
  RotateCcw,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Minimize2,
  ShieldAlert,
  CheckCircle2,
  XCircle,
  SlidersHorizontal,
  BarChart3,
  EyeOff
} from 'lucide-react';
import type { AuthUser } from '../contexts/AuthContext';
import {
  DEFAULT_FREE_QUOTA_REOPEN_MESSAGE,
  adminReopenTeacherFreeQuota,
  adminSetTeacherExtraFreeWeeks,
  getCachedUserAccountGrant
} from '../services/appConfigService';
import {
  auth,
  signInFirebaseAdminPopup,
  FIREBASE_AUTHORIZED_DOMAINS_URL,
  FIRESTORE_QUOTA_UPGRADE_URL
} from '../firebase';
import {
  getUnsyncedLocalEventsCount,
  syncPendingAndLocalHistoryToCloud
} from '../services/cloudActivityService';
import {
  AdminUsageStats,
  UsageAccountSnapshot,
  TAB_DISPLAY_LABELS,
  fetchAdminUsageStats,
  formatRelativeTimeVi,
  formatLoginDateTimeVi,
  getVietnamDayKey,
  isAdminUser
} from '../services/usageStatsService';
import {
  ADMIN_NOTIFICATION_EMAIL,
  SMARTPLAN_WEBMAIL_INBOX_URL,
  buildFreeQuotaNoticeEmailToUser,
  buildFreeQuotaNoticePlainText,
  buildThankYouSurveyEmailToUser,
  buildThankYouSurveyPlainText,
  buildGmailWebComposeUrl,
  buildGmailSearchUrl,
  checkGmailSentAndRepliesViaApi,
  checkGmailBouncedEmailsViaApi,
  getFeedbackSurveyUrl,
  getPublicAppUrl,
  getSmartPlanMailboxStatus,
  isSmartPlanMailboxReady,
  sendEmailViaGmailApi,
  sendSmartPlanTestEmail,
  type SmartPlanMailboxStatus
} from '../services/googleGmailService';
import {
  getCachedAccessTokenSync,
  googleGmailSignIn,
  googleGmailReadAndSendSignIn,
  hasCachedGmailReadScope
} from '../services/googleAuth';
import {
  evaluateEmailLocally,
  isProblematicEmailStatus,
  normalizeEmailInput,
  verifyEmailOnServer,
  verifyEmailsBatchOnServer,
  type EmailVerificationResult
} from '../utils/emailVerification';

const THANK_YOU_SENT_STORAGE_KEY_V1 = 'smartplan_thankyou_sent_v1';
const THANK_YOU_RECORDS_STORAGE_KEY_V2 = 'smartplan_thankyou_records_v2';
const EMAIL_VERIFY_CACHE_STORAGE_KEY = 'smartplan_email_verify_cache_v1';
const QUOTA_INQUIRY_SENT_STORAGE_KEY = 'smartplan_quota_inquiry_sent_v1';
const FEEDBACK_LOCAL_STORAGE_KEY = 'smartplan_gdtc_feedback_v1';
const ADMIN_ZOOM_STORAGE_KEY = 'pe_smartplan_admin_zoom_pct_v1';
const ADMIN_LAYOUT_STORAGE_KEY = 'pe_smartplan_admin_layout_v1';
const ADMIN_ZOOM_STEPS = [100, 115, 125, 140, 155] as const;
type AdminZoomPct = (typeof ADMIN_ZOOM_STEPS)[number];

interface AdminLayoutPrefs {
  showOverviewPanels: boolean;
  showCampaignToolbar: boolean;
  expandAllCards: boolean;
}

function loadAdminLayoutPrefs(): AdminLayoutPrefs {
  try {
    const raw = localStorage.getItem(ADMIN_LAYOUT_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        return {
          showOverviewPanels: Boolean(parsed.showOverviewPanels),
          showCampaignToolbar:
            parsed.showCampaignToolbar === undefined ? true : Boolean(parsed.showCampaignToolbar),
          expandAllCards: Boolean(parsed.expandAllCards)
        };
      }
    }
  } catch {}
  return {
    showOverviewPanels: false,
    showCampaignToolbar: true,
    expandAllCards: false
  };
}

function saveAdminLayoutPrefs(prefs: AdminLayoutPrefs) {
  try {
    localStorage.setItem(ADMIN_LAYOUT_STORAGE_KEY, JSON.stringify(prefs));
  } catch {}
}

const ADMIN_ZOOM_CLASS_MAP: Record<AdminZoomPct, string> = {
  100: '',
  115: '[zoom:1.15]',
  125: '[zoom:1.25]',
  140: '[zoom:1.4]',
  155: '[zoom:1.55]'
};

function loadAdminZoomPct(): AdminZoomPct {
  try {
    const raw = Number(localStorage.getItem(ADMIN_ZOOM_STORAGE_KEY));
    if (ADMIN_ZOOM_STEPS.includes(raw as AdminZoomPct)) {
      return raw as AdminZoomPct;
    }
  } catch {}
  return 125;
}

interface ThankYouMailRecord {
  sent: boolean;
  sentAt?: number;
  sentMethod?: 'gmail_api' | 'gmail_web' | 'gmail_scan' | 'manual';
  lastSentSubject?: string;
  hasReplied?: boolean;
  replyCount?: number;
  lastReplyAt?: number;
  lastReplySubject?: string;
  lastReplySnippet?: string;
  checkedAt?: number;
}

interface MatchedFeedbackSummary {
  averageRating: number;
  createdAt: number;
  comment?: string;
}

function loadThankYouMailRecords(): Record<string, ThankYouMailRecord> {
  const records: Record<string, ThankYouMailRecord> = {};
  try {
    const rawV2 = localStorage.getItem(THANK_YOU_RECORDS_STORAGE_KEY_V2);
    if (rawV2) {
      const parsed = JSON.parse(rawV2);
      if (parsed && typeof parsed === 'object') {
        Object.entries(parsed).forEach(([k, v]) => {
          if (v && typeof v === 'object') {
            records[k.trim().toLowerCase()] = v as ThankYouMailRecord;
          }
        });
      }
    }
    // Migrate any legacy v1 sent list seamlessly
    const rawV1 = localStorage.getItem(THANK_YOU_SENT_STORAGE_KEY_V1);
    if (rawV1) {
      const parsedV1 = JSON.parse(rawV1);
      if (Array.isArray(parsedV1)) {
        parsedV1.forEach((email) => {
          if (typeof email === 'string' && email.trim()) {
            const key = email.trim().toLowerCase();
            if (!records[key]) {
              records[key] = { sent: true, sentMethod: 'gmail_api' };
            }
          }
        });
      }
    }
  } catch {}
  return records;
}

function saveThankYouMailRecords(records: Record<string, ThankYouMailRecord>) {
  try {
    localStorage.setItem(THANK_YOU_RECORDS_STORAGE_KEY_V2, JSON.stringify(records));
  } catch {}
}

function loadEmailVerifyCache(): Record<string, EmailVerificationResult> {
  const out: Record<string, EmailVerificationResult> = {};
  try {
    const raw = localStorage.getItem(EMAIL_VERIFY_CACHE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        Object.entries(parsed).forEach(([k, v]) => {
          if (v && typeof v === 'object' && typeof (v as EmailVerificationResult).status === 'string') {
            out[normalizeEmailInput(k)] = v as EmailVerificationResult;
          }
        });
      }
    }
  } catch {}
  return out;
}

function saveEmailVerifyCache(cache: Record<string, EmailVerificationResult>) {
  try {
    localStorage.setItem(EMAIL_VERIFY_CACHE_STORAGE_KEY, JSON.stringify(cache));
  } catch {}
}

function formatShortViDateTime(ms?: number): string {
  if (!ms || !Number.isFinite(ms)) return '';
  try {
    const d = new Date(ms);
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const mo = String(d.getMonth() + 1).padStart(2, '0');
    return `${hh}:${mm} ${dd}/${mo}`;
  } catch {
    return '';
  }
}

interface AdminUsageStatsWidgetProps {
  authUser: AuthUser | null;
  authToken?: string | null;
  activeTab: string;
}

export const AdminUsageStatsWidget: React.FC<AdminUsageStatsWidgetProps> = ({
  authUser,
  authToken,
  activeTab
}) => {
  const isAdmin = isAdminUser(authUser);
  const [stats, setStats] = useState<AdminUsageStats | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isConnectingCloud, setIsConnectingCloud] = useState<boolean>(false);
  const [cloudAuthError, setCloudAuthError] = useState<string | null>(null);
  const [isUnauthorizedDomainErr, setIsUnauthorizedDomainErr] = useState<boolean>(false);
  const [unsyncedLocalCount, setUnsyncedLocalCount] = useState<number>(0);
  const [isSyncingLocalToCloud, setIsSyncingLocalToCloud] = useState<boolean>(false);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [mailboxStatus, setMailboxStatus] = useState<SmartPlanMailboxStatus | null>(null);
  const [isTestingMailbox, setIsTestingMailbox] = useState<boolean>(false);
  const [adminZoomPct, setAdminZoomPct] = useState<AdminZoomPct>(() => loadAdminZoomPct());
  const [isFullscreenModal, setIsFullscreenModal] = useState<boolean>(false);
  const [layoutPrefs, setLayoutPrefs] = useState<AdminLayoutPrefs>(() => loadAdminLayoutPrefs());

  useEffect(() => {
    if (!isAdmin || !isModalOpen) return;
    let active = true;
    getSmartPlanMailboxStatus(true).then((st) => {
      if (active) setMailboxStatus(st);
    });
    return () => {
      active = false;
    };
  }, [isAdmin, isModalOpen]);

  const handleTestSmartPlanMailbox = async () => {
    setIsTestingMailbox(true);
    setNoticeBanner(null);
    try {
      const latest = await getSmartPlanMailboxStatus(true);
      setMailboxStatus(latest);
      if (!latest.configured) {
        setNoticeBanner({
          type: 'error',
          text: `Chưa thiết lập biến mật khẩu SMTP_PASS cho ${latest.fromEmail} trên máy chủ (AI Studio Secrets / Vercel Env). Khi chưa có SMTP_PASS, ứng dụng tự dự phòng qua Gmail.`
        });
        return;
      }
      const res = await sendSmartPlanTestEmail(latest.fromEmail);
      if (res.ok) {
        setNoticeBanner({
          type: 'success',
          text: `✅ Đã gửi thư kiểm tra thành công từ ${res.fromEmail} tới ${res.toEmail}! Thầy mở hộp thư mail.smartplan.pro.vn để kiểm tra nhé.`
        });
      } else {
        setNoticeBanner({
          type: 'error',
          text: res.error || `Không thể gửi thư kiểm tra từ ${latest.fromEmail}.`
        });
      }
    } finally {
      setIsTestingMailbox(false);
    }
  };
  const [expandedCardActions, setExpandedCardActions] = useState<Record<string, boolean>>({});
  const [expandedCardDevices, setExpandedCardDevices] = useState<Record<string, boolean>>({});
  const [modalFilter, setModalFilter] = useState<
    | 'all'
    | 'unsent_mail'
    | 'sent_mail'
    | 'replied_mail'
    | 'invalid_email'
    | 'mobile'
    | 'low_quota'
    | 'today'
  >('all');

  const updateLayoutPref = useCallback(
    <K extends keyof AdminLayoutPrefs>(key: K, value: AdminLayoutPrefs[K]) => {
      setLayoutPrefs((prev) => {
        const next = { ...prev, [key]: value };
        saveAdminLayoutPrefs(next);
        return next;
      });
    },
    []
  );

  const toggleExpandAllCards = useCallback(() => {
    setLayoutPrefs((prev) => {
      const nextExpand = !prev.expandAllCards;
      const next = { ...prev, expandAllCards: nextExpand };
      saveAdminLayoutPrefs(next);
      return next;
    });
    setExpandedCardActions({});
    setExpandedCardDevices({});
  }, []);

  const toggleCardActions = useCallback((emailKey: string) => {
    setExpandedCardActions((prev) => ({ ...prev, [emailKey]: !prev[emailKey] }));
  }, []);

  const toggleCardDevices = useCallback((emailKey: string) => {
    setExpandedCardDevices((prev) => ({ ...prev, [emailKey]: !prev[emailKey] }));
  }, []);

  const handleAdjustAdminZoom = (delta: -1 | 1) => {
    setAdminZoomPct((curr) => {
      const idx = ADMIN_ZOOM_STEPS.indexOf(curr);
      const nextIdx = Math.max(0, Math.min(ADMIN_ZOOM_STEPS.length - 1, (idx < 0 ? 2 : idx) + delta));
      const next = ADMIN_ZOOM_STEPS[nextIdx];
      try {
        localStorage.setItem(ADMIN_ZOOM_STORAGE_KEY, String(next));
      } catch {}
      return next;
    });
  };
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sendingNoticeEmail, setSendingNoticeEmail] = useState<string | null>(null);
  const [copiedNoticeEmail, setCopiedNoticeEmail] = useState<string | null>(null);
  const [sendingThankYouEmail, setSendingThankYouEmail] = useState<string | null>(null);
  const [copiedThankYouEmail, setCopiedThankYouEmail] = useState<string | null>(null);
  const [reopeningQuotaKey, setReopeningQuotaKey] = useState<string | null>(null);
  const [reopenedExtraByEmail, setReopenedExtraByEmail] = useState<Record<string, number>>({});
  const [quotaInquirySentByEmail, setQuotaInquirySentByEmail] = useState<Record<string, number>>(
    () => {
      try {
        const raw = localStorage.getItem(QUOTA_INQUIRY_SENT_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object') return parsed as Record<string, number>;
        }
      } catch {}
      return {};
    }
  );
  const [mailRecords, setMailRecords] = useState<Record<string, ThankYouMailRecord>>(() =>
    loadThankYouMailRecords()
  );
  const [emailVerifyCache, setEmailVerifyCache] = useState<Record<string, EmailVerificationResult>>(
    () => loadEmailVerifyCache()
  );
  const [isVerifyingEmails, setIsVerifyingEmails] = useState<boolean>(false);
  const [verifyingSingleEmail, setVerifyingSingleEmail] = useState<string | null>(null);
  const [lastEmailVerifiedAt, setLastEmailVerifiedAt] = useState<number | null>(null);
  const [selectedBulkEmails, setSelectedBulkEmails] = useState<string[]>([]);
  const [isCheckingGmail, setIsCheckingGmail] = useState<boolean>(false);
  const [lastGmailCheckedAt, setLastGmailCheckedAt] = useState<number | null>(null);
  const [feedbackByEmail, setFeedbackByEmail] = useState<Record<string, MatchedFeedbackSummary>>(
    {}
  );
  const [showThankYouComposer, setShowThankYouComposer] = useState<boolean>(false);
  const [thankYouCustomNote, setThankYouCustomNote] = useState<string>('');
  const [bulkSendProgress, setBulkSendProgress] = useState<{
    current: number;
    total: number;
    sent: number;
    failed: number;
    currentEmail: string;
  } | null>(null);
  const [noticeBanner, setNoticeBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const activeTabRef = useRef(activeTab);
  activeTabRef.current = activeTab;

  const loadStats = useCallback(
    async (forceRefresh = false) => {
      if (!isAdmin) return;
      setIsLoading(true);
      try {
        const result = await fetchAdminUsageStats({
          token: authToken,
          authUser,
          activeTab: activeTabRef.current,
          forceRefresh
        });
        if (result) {
          setStats(result);
        }
        setUnsyncedLocalCount(getUnsyncedLocalEventsCount());
      } finally {
        setIsLoading(false);
      }
    },
    [isAdmin, authToken, authUser]
  );

  useEffect(() => {
    if (!isAdmin) {
      setStats(null);
      return;
    }
    loadStats(false);

    // Auto-refresh immediately once Firebase Admin auth restores from IndexedDB on Vercel
    const unsubAuth = onAuthStateChanged(auth, (fbUser) => {
      if (fbUser?.email?.toLowerCase() === 'lehung840110@gmail.com') {
        setCloudAuthError(null);
        loadStats(false);
      }
    });

    const handleOnline = () => {
      loadStats(false);
    };
    window.addEventListener('online', handleOnline);
    return () => {
      unsubAuth();
      window.removeEventListener('online', handleOnline);
    };
  }, [isAdmin, loadStats]);

  useEffect(() => {
    if (!isModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsModalOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isModalOpen]);

  const handlePushLocalHistoryToCloud = async () => {
    setIsSyncingLocalToCloud(true);
    setNoticeBanner(null);
    try {
      const res = await syncPendingAndLocalHistoryToCloud(40);
      setUnsyncedLocalCount(res.remaining);
      await loadStats();
      if (res.quotaHit) {
        setNoticeBanner({
          type: 'error',
          text: 'Hạn mức ghi miễn phí trong ngày của Firestore tạm đầy — dữ liệu vẫn an toàn trên máy và sẽ tự đồng bộ khi hạn mức đặt lại.'
        });
      } else if (res.uploaded > 0) {
        setNoticeBanner({
          type: 'success',
          text: `Đã đẩy ${res.uploaded} bản ghi tạo/tải từ thiết bị này lên Cloud Firestore thành công! Mọi thiết bị khác đều sẽ thấy ngay.`
        });
      } else {
        setNoticeBanner({
          type: 'success',
          text: 'Toàn bộ lịch sử tạo/tải trên thiết bị này đã được đồng bộ lên Cloud Firestore.'
        });
      }
    } finally {
      setIsSyncingLocalToCloud(false);
    }
  };

  const handleConnectCloudAdmin = async () => {
    setIsConnectingCloud(true);
    setCloudAuthError(null);
    setIsUnauthorizedDomainErr(false);
    setNoticeBanner(null);
    try {
      await signInFirebaseAdminPopup();
      // Also flush any unsynced local history on this device right away so Phone + PC merge immediately
      await syncPendingAndLocalHistoryToCloud(25);
      setUnsyncedLocalCount(getUnsyncedLocalEventsCount());
      await loadStats(true);
      setNoticeBanner({
        type: 'success',
        text: 'Đã kết nối Cloud Firestore trực tiếp — đang gộp đầy đủ lịch sử Điện thoại & Máy tính từ mọi thiết bị!'
      });
    } catch (err: any) {
      const code = String(err?.code || '');
      const msg = String(err?.message || '');
      if (code === 'auth/unauthorized-domain' || msg.toLowerCase().includes('unauthorized-domain')) {
        const host = typeof window !== 'undefined' ? window.location.hostname : 'giaoan2018.vercel.app';
        setIsUnauthorizedDomainErr(true);
        setCloudAuthError(
          `Tên miền "${host}" chưa được cấp phép đăng nhập Google trên Firebase Auth. Hãy thêm "${host}" vào mục Authorized domains (1 lần duy nhất) để đồng bộ đa thiết bị giữa Điện thoại và Máy tính.`
        );
      } else if (code === 'auth/popup-closed-by-user') {
        setCloudAuthError('Bạn đã đóng cửa sổ đăng nhập Google trước khi hoàn tất.');
      } else {
        setCloudAuthError(msg || 'Không thể kết nối Google Cloud Admin lúc này.');
      }
    } finally {
      setIsConnectingCloud(false);
    }
  };

  const buildAccountNoticePayload = (acc: UsageAccountSnapshot) => {
    const deviceSummary =
      acc.deviceBreakdown.length > 0
        ? acc.deviceBreakdown
            .map((d) => `${d.deviceLabel}: ${d.loginCount} lần ĐN`)
            .join('; ')
        : acc.deviceLabel;
    return {
      recipientEmail: acc.email,
      fullName: acc.fullName,
      schoolName: acc.schoolName,
      loginCount: acc.loginCount,
      createCount: acc.createCount,
      downloadCount: acc.downloadCount,
      usedFreeWeeksCount: acc.usedFreeWeeksCount,
      freeWeeksLimit: acc.freeWeeksLimit,
      remainingFreeWeeks: acc.remainingFreeWeeks,
      deviceSummary,
      appUrl: getPublicAppUrl()
    };
  };

  const markQuotaInquirySent = useCallback((email: string) => {
    const key = email.trim().toLowerCase();
    if (!key) return;
    setQuotaInquirySentByEmail((prev) => {
      const next = { ...prev, [key]: Date.now() };
      try {
        localStorage.setItem(QUOTA_INQUIRY_SENT_STORAGE_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  }, []);

  const getEffectiveExtraForEmail = useCallback(
    (email: string) => {
      const key = email.trim().toLowerCase();
      if (reopenedExtraByEmail[key] !== undefined) return reopenedExtraByEmail[key];
      return getCachedUserAccountGrant(key).extraFreeWeeks || 0;
    },
    [reopenedExtraByEmail]
  );

  const handleSendQuotaNoticeViaGmail = async (acc: UsageAccountSnapshot) => {
    setSendingNoticeEmail(acc.email);
    setNoticeBanner(null);
    try {
      const useSmtpMailbox = await isSmartPlanMailboxReady();
      if (!useSmtpMailbox) {
        let token = getCachedAccessTokenSync();
        if (!token) {
          const gRes = await googleGmailSignIn();
          token = gRes?.accessToken || null;
        }
        if (!token) {
          setNoticeBanner({
            type: 'error',
            text: `Chưa kết nối hộp thư ${ADMIN_NOTIFICATION_EMAIL} (SMTP_PASS) và chưa cấp quyền Gmail. Hãy bấm "Mở Gmail" ngay bên cạnh để gửi nhanh cho ${acc.email}.`
          });
          return;
        }
      }
      const extraGranted = getEffectiveExtraForEmail(acc.email);
      const effectiveLimit = (acc.freeWeeksLimit || 4) + extraGranted;
      const effectiveRemaining = Math.max(0, effectiveLimit - acc.usedFreeWeeksCount);
      const mailParams = buildFreeQuotaNoticeEmailToUser({
        ...buildAccountNoticePayload(acc),
        freeWeeksLimit: effectiveLimit,
        remainingFreeWeeks: effectiveRemaining
      });
      const sendRes = await sendEmailViaGmailApi(mailParams);
      markQuotaInquirySent(acc.email);
      const senderLabel =
        sendRes.transport === 'smtp_smartplan'
          ? `từ ${sendRes.fromEmail || ADMIN_NOTIFICATION_EMAIL}`
          : 'qua Gmail';
      setNoticeBanner({
        type: 'success',
        text: `Đã gửi email thông báo hết/còn lượt (${senderLabel}) tới ${acc.email}!`
      });
    } catch (err: any) {
      setNoticeBanner({
        type: 'error',
        text:
          err?.message ||
          `Không gửi tự động được. Hãy bấm "Mở Gmail" hoặc "Chép tin" để gửi tới ${acc.email}.`
      });
    } finally {
      setSendingNoticeEmail(null);
    }
  };

  const handleCopyQuotaNotice = async (acc: UsageAccountSnapshot) => {
    const extraGranted = getEffectiveExtraForEmail(acc.email);
    const effectiveLimit = (acc.freeWeeksLimit || 4) + extraGranted;
    const effectiveRemaining = Math.max(0, effectiveLimit - acc.usedFreeWeeksCount);
    const { body } = buildFreeQuotaNoticePlainText({
      ...buildAccountNoticePayload(acc),
      freeWeeksLimit: effectiveLimit,
      remainingFreeWeeks: effectiveRemaining
    });
    try {
      await navigator.clipboard.writeText(body);
      markQuotaInquirySent(acc.email);
      setCopiedNoticeEmail(acc.email);
      setNoticeBanner({
        type: 'success',
        text: `Đã sao chép tin nhắn báo lượt & hỏi thăm trải nghiệm cho ${acc.fullName} (${acc.email}) — có thể dán gửi ngay qua Zalo/Gmail.`
      });
      setTimeout(() => setCopiedNoticeEmail((cur) => (cur === acc.email ? null : cur)), 2500);
    } catch {
      setNoticeBanner({
        type: 'error',
        text: 'Trình duyệt không cho sao chép tự động. Hãy bấm "Mở Gmail" để gửi thông báo.'
      });
    }
  };

  const handleReopenFreeQuota = async (acc: UsageAccountSnapshot, addWeeks: number) => {
    const emailKey = acc.email.trim().toLowerCase();
    const busyKey = `${emailKey}_add_${addWeeks}`;
    setReopeningQuotaKey(busyKey);
    setNoticeBanner(null);
    try {
      const res = await adminReopenTeacherFreeQuota({
        email: emailKey,
        addWeeks,
        currentUsedWeeks: acc.usedFreeWeeksCount,
        baseFreeLimit: acc.freeWeeksLimit || 4,
        customMessage: DEFAULT_FREE_QUOTA_REOPEN_MESSAGE,
        token: authToken
      });
      if (res.success) {
        setReopenedExtraByEmail((prev) => ({
          ...prev,
          [emailKey]: res.grant.extraFreeWeeks
        }));
        setNoticeBanner({
          type: 'success',
          text: `🎉 Đã mở lại +${addWeeks} lượt tạo & tải miễn phí cho ${acc.fullName} (${acc.email})! Tổng mở thêm: +${res.grant.extraFreeWeeks} lượt.`
        });
        loadStats();
      } else {
        setNoticeBanner({
          type: 'error',
          text: res.error || `Không thể mở lại lượt miễn phí cho ${acc.email}.`
        });
      }
    } finally {
      setReopeningQuotaKey(null);
    }
  };

  const handleAdjustExtraFreeQuota = async (
    acc: UsageAccountSnapshot,
    nextExtraWeeks: number,
    actionLabel: string
  ) => {
    const emailKey = acc.email.trim().toLowerCase();
    const clampedNext = Math.max(0, Math.round(nextExtraWeeks));
    const busyKey = `${emailKey}_set_${clampedNext}`;
    setReopeningQuotaKey(busyKey);
    setNoticeBanner(null);
    try {
      const res = await adminSetTeacherExtraFreeWeeks({
        email: emailKey,
        extraFreeWeeks: clampedNext,
        token: authToken
      });
      if (res.success) {
        setReopenedExtraByEmail((prev) => ({
          ...prev,
          [emailKey]: res.grant.extraFreeWeeks
        }));
        setNoticeBanner({
          type: 'success',
          text:
            res.grant.extraFreeWeeks === 0
              ? `✅ Đã đặt lại lượt mở thêm của ${acc.fullName} (${acc.email}) về 0 (mặc định ${acc.freeWeeksLimit || 4} tuần miễn phí).`
              : `✅ Đã điều chỉnh (${actionLabel}) lượt mở thêm của ${acc.fullName} (${acc.email}) còn +${res.grant.extraFreeWeeks} lượt.`
        });
        loadStats();
      } else {
        setNoticeBanner({
          type: 'error',
          text: res.error || `Không thể điều chỉnh lượt miễn phí cho ${acc.email}.`
        });
      }
    } finally {
      setReopeningQuotaKey(null);
    }
  };

  const appBaseUrl = getPublicAppUrl();

  // Sync submitted Tab 8 feedback so Admin can see immediately who already sent feedback/survey
  const loadTabFeedbackMatches = useCallback(async () => {
    const map: Record<string, MatchedFeedbackSummary> = {};
    const absorb = (items: any[]) => {
      if (!Array.isArray(items)) return;
      for (const it of items) {
        const em = typeof it?.email === 'string' ? it.email.trim().toLowerCase() : '';
        if (!em || !em.includes('@')) continue;
        const createdAt = Number(it?.createdAt || 0);
        if (!map[em] || createdAt > map[em].createdAt) {
          map[em] = {
            averageRating: Number(it?.averageRating || 5),
            createdAt,
            comment: typeof it?.comment === 'string' ? it.comment : ''
          };
        }
      }
    };
    try {
      const raw = localStorage.getItem(FEEDBACK_LOCAL_STORAGE_KEY);
      if (raw) absorb(JSON.parse(raw));
    } catch {}
    try {
      const res = await fetch('/api/feedback');
      if (res.ok) {
        const data = await res.json();
        if (data?.success && Array.isArray(data.items)) {
          absorb(data.items);
        }
      }
    } catch {}
    setFeedbackByEmail(map);
  }, []);

  useEffect(() => {
    if (isModalOpen && isAdmin) {
      loadTabFeedbackMatches();
    }
  }, [isModalOpen, isAdmin, loadTabFeedbackMatches]);

  const updateMailRecords = (
    updater: (
      prev: Record<string, ThankYouMailRecord>
    ) => Record<string, ThankYouMailRecord>
  ) => {
    setMailRecords((prev) => {
      const next = updater(prev);
      saveThankYouMailRecords(next);
      return next;
    });
  };

  const markThankYouSent = (
    email: string,
    method: ThankYouMailRecord['sentMethod'] = 'gmail_api',
    sentAt = Date.now(),
    subject?: string
  ) => {
    const lower = email.trim().toLowerCase();
    updateMailRecords((prev) => ({
      ...prev,
      [lower]: {
        ...(prev[lower] || {}),
        sent: true,
        sentAt: Math.max(sentAt, prev[lower]?.sentAt || 0),
        sentMethod: method,
        ...(subject ? { lastSentSubject: subject } : {})
      }
    }));
  };

  const toggleThankYouSentManual = (acc: UsageAccountSnapshot) => {
    const lower = acc.email.trim().toLowerCase();
    const currentlySent = Boolean(mailRecords[lower]?.sent);
    updateMailRecords((prev) => ({
      ...prev,
      [lower]: {
        ...(prev[lower] || {}),
        sent: !currentlySent,
        sentAt: !currentlySent ? Date.now() : undefined,
        sentMethod: !currentlySent ? 'manual' : undefined
      }
    }));
    setNoticeBanner({
      type: 'success',
      text: !currentlySent
        ? `Đã đánh dấu ĐÃ GỬI thư cảm ơn cho ${acc.fullName} (${acc.email}).`
        : `Đã đặt lại trạng thái CHƯA GỬI thư cho ${acc.fullName} (${acc.email}).`
    });
  };

  const markManyThankYouSent = (
    accounts: UsageAccountSnapshot[],
    method: ThankYouMailRecord['sentMethod']
  ) => {
    if (accounts.length === 0) return;
    const now = Date.now();
    updateMailRecords((prev) => {
      const next = { ...prev };
      for (const acc of accounts) {
        const lower = acc.email.trim().toLowerCase();
        next[lower] = {
          ...(next[lower] || {}),
          sent: true,
          sentAt: now,
          sentMethod: method
        };
      }
      return next;
    });
  };

  const buildThankYouPayloadForAccount = (acc?: UsageAccountSnapshot) => ({
    recipientEmail: acc?.email || '',
    fullName: acc?.fullName || '',
    schoolName: acc?.schoolName || '',
    appUrl: appBaseUrl,
    customNote: thankYouCustomNote.trim() || undefined
  });

  const handleSendThankYouViaGmail = async (acc: UsageAccountSnapshot) => {
    setSendingThankYouEmail(acc.email);
    setNoticeBanner(null);
    try {
      const useSmtpMailbox = await isSmartPlanMailboxReady();
      if (!useSmtpMailbox) {
        let token = getCachedAccessTokenSync();
        if (!token) {
          const gRes = await googleGmailSignIn();
          token = gRes?.accessToken || null;
        }
        if (!token) {
          setNoticeBanner({
            type: 'error',
            text: `Chưa kết nối hộp thư ${ADMIN_NOTIFICATION_EMAIL} (SMTP_PASS) và chưa cấp quyền Gmail. Hãy bấm "Mở Gmail Cảm ơn" ngay bên cạnh để gửi nhanh cho ${acc.email}.`
          });
          return;
        }
      }
      const mailParams = buildThankYouSurveyEmailToUser(buildThankYouPayloadForAccount(acc));
      const sendRes = await sendEmailViaGmailApi(mailParams);
      markThankYouSent(acc.email, 'gmail_api', Date.now(), mailParams.subject);
      const senderLabel =
        sendRes.transport === 'smtp_smartplan'
          ? `từ ${sendRes.fromEmail || ADMIN_NOTIFICATION_EMAIL}`
          : 'qua Gmail';
      setNoticeBanner({
        type: 'success',
        text: `Đã gửi email cảm ơn & khảo sát (${senderLabel}) tới ${acc.fullName} (${acc.email})!`
      });
    } catch (err: any) {
      setNoticeBanner({
        type: 'error',
        text:
          err?.message ||
          `Không gửi tự động được. Hãy bấm "Mở Gmail Cảm ơn" hoặc "Chép tin Cảm ơn" để gửi tới ${acc.email}.`
      });
    } finally {
      setSendingThankYouEmail(null);
    }
  };

  const handleCopyThankYouMessage = async (acc?: UsageAccountSnapshot) => {
    const key = acc?.email || '__BROADCAST__';
    const { body } = buildThankYouSurveyPlainText(buildThankYouPayloadForAccount(acc));
    try {
      await navigator.clipboard.writeText(body);
      setCopiedThankYouEmail(key);
      setNoticeBanner({
        type: 'success',
        text: acc
          ? `Đã sao chép thư cảm ơn & khảo sát cho ${acc.fullName} (${acc.email}) — dán gửi ngay qua Zalo/Gmail!`
          : 'Đã sao chép mẫu tin cảm ơn, khảo sát & link Tab Góp Ý — dán gửi ngay cho nhóm đồng nghiệp GDTC trên Zalo/Facebook!'
      });
      setTimeout(() => setCopiedThankYouEmail((cur) => (cur === key ? null : cur)), 2600);
    } catch {
      setNoticeBanner({
        type: 'error',
        text: 'Trình duyệt không cho sao chép tự động. Hãy bấm "Mở Gmail Cảm ơn" để gửi trực tiếp.'
      });
    }
  };

  const nonAdminTeacherAccounts = useMemo(() => {
    if (!stats) return [];
    return stats.recentAccounts.filter(
      (a) => a.role !== 'admin' && a.email && a.email.includes('@')
    );
  }, [stats]);

  const sentThankYouAccounts = useMemo(() => {
    return nonAdminTeacherAccounts.filter(
      (a) => Boolean(mailRecords[a.email.trim().toLowerCase()]?.sent)
    );
  }, [nonAdminTeacherAccounts, mailRecords]);

  const unsentThankYouAccounts = useMemo(() => {
    return nonAdminTeacherAccounts.filter(
      (a) => !mailRecords[a.email.trim().toLowerCase()]?.sent
    );
  }, [nonAdminTeacherAccounts, mailRecords]);

  const repliedAccounts = useMemo(() => {
    return nonAdminTeacherAccounts.filter((a) => {
      const lower = a.email.trim().toLowerCase();
      return Boolean(mailRecords[lower]?.hasReplied || feedbackByEmail[lower]);
    });
  }, [nonAdminTeacherAccounts, mailRecords, feedbackByEmail]);

  const updateEmailVerifyCache = useCallback(
    (
      updater: (
        prev: Record<string, EmailVerificationResult>
      ) => Record<string, EmailVerificationResult>
    ) => {
      setEmailVerifyCache((prev) => {
        const next = updater(prev);
        saveEmailVerifyCache(next);
        return next;
      });
    },
    []
  );

  const getEffectiveEmailVerification = useCallback(
    (rawEmail: string): EmailVerificationResult => {
      const normalized = normalizeEmailInput(rawEmail);
      const cached = emailVerifyCache[normalized];
      if (cached) return cached;
      return evaluateEmailLocally(normalized);
    },
    [emailVerifyCache]
  );

  const problematicEmailAccounts = useMemo(() => {
    return nonAdminTeacherAccounts.filter((a) =>
      isProblematicEmailStatus(getEffectiveEmailVerification(a.email).status)
    );
  }, [nonAdminTeacherAccounts, getEffectiveEmailVerification]);

  const handleVerifyAllEmails = async () => {
    if (nonAdminTeacherAccounts.length === 0) return;
    setIsVerifyingEmails(true);
    setNoticeBanner(null);
    try {
      const emails = nonAdminTeacherAccounts.map((a) => a.email);
      const gmailToken = hasCachedGmailReadScope() ? getCachedAccessTokenSync() : null;
      const [serverMap, bounceMap] = await Promise.all([
        verifyEmailsBatchOnServer(emails),
        gmailToken
          ? checkGmailBouncedEmailsViaApi(emails, gmailToken).catch(() => ({}))
          : Promise.resolve({})
      ]);

      const now = Date.now();
      let validCount = 0;
      let badCount = 0;
      let bouncedCount = 0;

      updateEmailVerifyCache((prev) => {
        const next = { ...prev };
        for (const acc of nonAdminTeacherAccounts) {
          const lower = normalizeEmailInput(acc.email);
          const bounced = (bounceMap as Record<string, { bouncedAt?: number; reason: string }>)[lower];
          if (bounced) {
            bouncedCount += 1;
            badCount += 1;
            next[lower] = {
              email: lower,
              status: 'bounced_nonexistent',
              label: 'Không tồn tại (Gmail trả thư)',
              reason: bounced.reason,
              checkedAt: now,
              source: 'gmail_bounce'
            };
          } else {
            const existing = prev[lower];
            // Preserve confirmed Gmail bounce unless user explicitly re-verified via Gmail
            if (existing?.status === 'bounced_nonexistent' && !gmailToken) {
              bouncedCount += 1;
              badCount += 1;
              next[lower] = existing;
            } else {
              const res = serverMap[lower] || evaluateEmailLocally(lower);
              next[lower] = res;
              if (isProblematicEmailStatus(res.status)) {
                badCount += 1;
              } else {
                validCount += 1;
              }
            }
          }
        }
        return next;
      });

      setLastEmailVerifiedAt(now);
      setNoticeBanner({
        type: badCount > 0 ? 'error' : 'success',
        text:
          badCount > 0
            ? `Đã kiểm tra ${nonAdminTeacherAccounts.length} email: ${validCount} email hợp lệ (có máy chủ mail MX) · PHÁT HIỆN ${badCount} email lỗi/nghi ảo${bouncedCount > 0 ? ` (gồm ${bouncedCount} email bị Gmail trả thư không tồn tại)` : ''}. Bấm thẻ "Email lỗi / nghi ảo" để lọc xem ngay!`
            : `Đã kiểm tra DNS MX cho toàn bộ ${nonAdminTeacherAccounts.length} email thầy/cô: 100% tên miền nhận thư hợp lệ${gmailToken ? ' & chưa ghi nhận thư bị trả lại (Bounce)' : ' (bấm thêm "Kiểm tra Gmail" để đối chiếu cả thư bị trả lại từ mailer-daemon)'}!`
      });
    } catch (err: any) {
      setNoticeBanner({
        type: 'error',
        text:
          err?.message ||
          'Không thể kết nối máy chủ kiểm tra DNS email lúc này. Đã kiểm tra nhanh cú pháp/tên miền cục bộ.'
      });
    } finally {
      setIsVerifyingEmails(false);
    }
  };

  const handleVerifySingleEmail = async (rawEmail: string) => {
    const lower = normalizeEmailInput(rawEmail);
    if (!lower) return;
    setVerifyingSingleEmail(lower);
    try {
      const gmailToken = hasCachedGmailReadScope() ? getCachedAccessTokenSync() : null;
      const [res, bounceMap] = await Promise.all([
        verifyEmailOnServer(lower),
        gmailToken
          ? checkGmailBouncedEmailsViaApi([lower], gmailToken).catch(() => ({}))
          : Promise.resolve({})
      ]);
      const bounced = (bounceMap as Record<string, { bouncedAt?: number; reason: string }>)[lower];
      const finalRes: EmailVerificationResult = bounced
        ? {
            email: lower,
            status: 'bounced_nonexistent',
            label: 'Không tồn tại (Gmail trả thư)',
            reason: bounced.reason,
            checkedAt: Date.now(),
            source: 'gmail_bounce'
          }
        : res;

      updateEmailVerifyCache((prev) => ({
        ...prev,
        [lower]: finalRes
      }));
      setNoticeBanner({
        type: isProblematicEmailStatus(finalRes.status) ? 'error' : 'success',
        text: `${lower}: ${finalRes.label} — ${finalRes.reason}`
      });
    } finally {
      setVerifyingSingleEmail(null);
    }
  };

  const toggleSelectForBulk = (email: string) => {
    const lower = email.trim().toLowerCase();
    setSelectedBulkEmails((prev) =>
      prev.includes(lower) ? prev.filter((e) => e !== lower) : [...prev, lower]
    );
  };

  const handleCheckGmailStatusAll = async () => {
    if (nonAdminTeacherAccounts.length === 0) return;
    setIsCheckingGmail(true);
    setNoticeBanner(null);
    try {
      await loadTabFeedbackMatches();
      let token = hasCachedGmailReadScope() ? getCachedAccessTokenSync() : null;
      if (!token) {
        const gRes = await googleGmailReadAndSendSignIn();
        token = gRes?.accessToken || null;
      }
      if (!token) {
        setNoticeBanner({
          type: 'error',
          text: 'Chưa cấp quyền đọc Gmail tự động. Thầy/cô vẫn có thể bấm nút "Kiểm tra Gmail" ngay trên từng tài khoản để xem trực tiếp trên hộp thư Gmail.'
        });
        return;
      }

      const emails = nonAdminTeacherAccounts.map((a) => a.email);
      const scanMap = await checkGmailSentAndRepliesViaApi(emails, token);
      const now = Date.now();
      let totalSent = 0;
      let totalReplied = 0;
      let totalBounced = 0;
      const bouncedUpdates: Record<string, EmailVerificationResult> = {};

      updateMailRecords((prev) => {
        const next = { ...prev };
        for (const acc of nonAdminTeacherAccounts) {
          const lower = acc.email.trim().toLowerCase();
          const scanned = scanMap[lower];
          const existing = next[lower] || { sent: false };
          const isSent = Boolean(scanned?.hasSentTo || existing.sent);
          const hasReplied = Boolean(scanned?.hasReplied);
          if (isSent) totalSent += 1;
          if (hasReplied) totalReplied += 1;
          if (scanned?.hasBounced) {
            totalBounced += 1;
            bouncedUpdates[lower] = {
              email: lower,
              status: 'bounced_nonexistent',
              label: 'Không tồn tại (Gmail trả thư)',
              reason:
                scanned.bounceReason ||
                'Gmail (mailer-daemon) báo địa chỉ email không tồn tại (Address not found).',
              checkedAt: now,
              source: 'gmail_bounce'
            };
          }
          next[lower] = {
            ...existing,
            sent: isSent,
            sentAt: scanned?.lastSentAt || existing.sentAt,
            sentMethod: scanned?.hasSentTo
              ? existing.sentMethod === 'gmail_api'
                ? 'gmail_api'
                : 'gmail_scan'
              : existing.sentMethod,
            lastSentSubject: scanned?.lastSentSubject || existing.lastSentSubject,
            hasReplied,
            replyCount: scanned?.replyCount || 0,
            lastReplyAt: scanned?.lastReplyAt,
            lastReplySubject: scanned?.lastReplySubject,
            lastReplySnippet: scanned?.lastReplySnippet,
            checkedAt: now
          };
        }
        return next;
      });

      if (totalBounced > 0) {
        updateEmailVerifyCache((prev) => ({ ...prev, ...bouncedUpdates }));
      }

      setLastGmailCheckedAt(now);
      const unsentCount = nonAdminTeacherAccounts.length - totalSent;
      setNoticeBanner({
        type: totalBounced > 0 ? 'error' : 'success',
        text: `Đã quét Gmail cho ${nonAdminTeacherAccounts.length} tài khoản: ${totalSent} TK ĐÃ GỬI thư · ${unsentCount} TK CHƯA GỬI · ${totalReplied} TK ĐÃ PHẢN HỒI${totalBounced > 0 ? ` · ⚠️ ${totalBounced} EMAIL KHÔNG TỒN TẠI (bị Gmail trả thư)!` : '!'}`
      });
    } catch (err: any) {
      setNoticeBanner({
        type: 'error',
        text:
          err?.message ||
          'Không quét tự động Gmail được lúc này. Thầy/cô hãy bấm nút "Xem hộp thư Gmail" để kiểm tra trực tiếp.'
      });
    } finally {
      setIsCheckingGmail(false);
    }
  };

  const handleBulkSendThankYou = async (mode: 'selected' | 'unsent' | 'all') => {
    const targets =
      mode === 'selected'
        ? nonAdminTeacherAccounts.filter((a) =>
            selectedBulkEmails.includes(a.email.trim().toLowerCase())
          )
        : mode === 'unsent'
        ? unsentThankYouAccounts
        : nonAdminTeacherAccounts;

    if (targets.length === 0) {
      setNoticeBanner({
        type: 'success',
        text:
          mode === 'unsent'
            ? 'Tất cả tài khoản thầy/cô trong danh sách đều đã được gửi thư cảm ơn rồi!'
            : 'Chưa có tài khoản nào được chọn để gửi đồng loạt.'
      });
      return;
    }
    setNoticeBanner(null);
    try {
      const useSmtpMailbox = await isSmartPlanMailboxReady();
      if (!useSmtpMailbox) {
        let token = getCachedAccessTokenSync();
        if (!token) {
          const gRes = await googleGmailSignIn();
          token = gRes?.accessToken || null;
        }
        if (!token) {
          setNoticeBanner({
            type: 'error',
            text: `Chưa kết nối hộp thư ${ADMIN_NOTIFICATION_EMAIL} (SMTP_PASS) và chưa cấp quyền Gmail. Thầy/cô hãy bấm "Soạn Gmail Web" ngay bên cạnh để gửi nhanh!`
          });
          return;
        }
      }

      let sent = 0;
      let failed = 0;
      let usedSmtp = false;
      const sentNames: string[] = [];
      for (let i = 0; i < targets.length; i++) {
        const acc = targets[i];
        setBulkSendProgress({
          current: i + 1,
          total: targets.length,
          sent,
          failed,
          currentEmail: acc.email
        });
        try {
          const mailParams = buildThankYouSurveyEmailToUser(buildThankYouPayloadForAccount(acc));
          const sendRes = await sendEmailViaGmailApi(mailParams);
          if (sendRes.transport === 'smtp_smartplan') usedSmtp = true;
          sent += 1;
          sentNames.push(acc.fullName || acc.email);
          markThankYouSent(acc.email, 'gmail_api', Date.now(), mailParams.subject);
        } catch {
          failed += 1;
        }
      }

      if (mode === 'selected') {
        setSelectedBulkEmails([]);
      }

      const viaLabel = usedSmtp ? ` từ ${ADMIN_NOTIFICATION_EMAIL}` : '';
      setNoticeBanner({
        type: failed === 0 ? 'success' : 'error',
        text:
          failed === 0
            ? `Đã gửi đồng loạt thành công${viaLabel} tới ${sent}/${targets.length} thầy/cô (${sentNames.slice(0, 4).join(', ')}${sentNames.length > 4 ? '...' : ''})!`
            : `Đã gửi thành công ${sent}/${targets.length} email${viaLabel} (${failed} email chưa gửi được — thầy/cô có thể bấm "Mở Gmail Cảm ơn" ở từng thẻ).`
      });
    } finally {
      setBulkSendProgress(null);
    }
  };

  const mobileAccountsCount = useMemo(() => {
    if (!stats) return 0;
    return stats.recentAccounts.filter(
      (a) =>
        a.deviceType === 'mobile' ||
        a.deviceType === 'tablet' ||
        a.deviceBreakdown.some((d) => d.deviceType === 'mobile' || d.deviceType === 'tablet')
    ).length;
  }, [stats]);

  const lowQuotaAccountsCount = useMemo(() => {
    if (!stats) return 0;
    return stats.recentAccounts.filter(
      (a) => a.role !== 'admin' && a.planTier !== 'paid' && a.remainingFreeWeeks <= 1
    ).length;
  }, [stats]);

  const modalAccounts = useMemo<UsageAccountSnapshot[]>(() => {
    if (!stats) return [];
    const todayKey = getVietnamDayKey(stats.serverTime);
    let base: UsageAccountSnapshot[];
    if (modalFilter === 'unsent_mail') {
      base = unsentThankYouAccounts;
    } else if (modalFilter === 'sent_mail') {
      base = sentThankYouAccounts;
    } else if (modalFilter === 'replied_mail') {
      base = repliedAccounts;
    } else if (modalFilter === 'invalid_email') {
      base = problematicEmailAccounts;
    } else if (modalFilter === 'mobile') {
      base = stats.recentAccounts.filter(
        (a) =>
          a.deviceType === 'mobile' ||
          a.deviceType === 'tablet' ||
          a.deviceBreakdown.some((d) => d.deviceType === 'mobile' || d.deviceType === 'tablet')
      );
    } else if (modalFilter === 'low_quota') {
      base = stats.recentAccounts.filter(
        (a) => a.role !== 'admin' && a.planTier !== 'paid' && a.remainingFreeWeeks <= 1
      );
    } else if (modalFilter === 'today') {
      base = stats.recentAccounts.filter(
        (a) => a.isOnline || (a.lastSeenAt > 0 && getVietnamDayKey(a.lastSeenAt) === todayKey)
      );
    } else {
      base = stats.recentAccounts;
    }
    const q = searchQuery.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (a) =>
        a.fullName.toLowerCase().includes(q) ||
        a.email.toLowerCase().includes(q) ||
        (a.schoolName || '').toLowerCase().includes(q) ||
        (a.deviceLabel || '').toLowerCase().includes(q) ||
        a.deviceBreakdown.some((d) => d.deviceLabel.toLowerCase().includes(q))
    );
  }, [
    stats,
    modalFilter,
    searchQuery,
    unsentThankYouAccounts,
    sentThankYouAccounts,
    repliedAccounts,
    problematicEmailAccounts
  ]);

  if (!isAdmin) return null;

  const previewAccounts: UsageAccountSnapshot[] = stats ? stats.recentAccounts.slice(0, 4) : [];
  const isCloudLive = stats?.source === 'cloud-firestore';
  const isCloudQuotaExceeded = /resource-exhausted|quota/i.test(stats?.cloudError || '');
  const needsCloudAuth = Boolean(stats?.needsCloudAdminAuth);
  const isOfflineOrLocal =
    !isCloudLive && (stats?.source === 'offline-cache' || stats?.source === 'local');
  const series7 = stats?.last7DaysSeries || [];
  const maxDayVisits = Math.max(1, ...series7.map((d) => d.visits));

  const renderDeviceIcon = (dt: 'mobile' | 'tablet' | 'desktop', sizeClass = 'w-3.5 h-3.5') => {
    if (dt === 'mobile') return <Smartphone className={`${sizeClass} text-blue-600 shrink-0`} />;
    if (dt === 'tablet') return <Tablet className={`${sizeClass} text-indigo-600 shrink-0`} />;
    return <Monitor className={`${sizeClass} text-slate-500 shrink-0`} />;
  };

  return (
    <>
      <div className="mt-2 rounded-xl border border-indigo-200/90 bg-gradient-to-b from-indigo-50/80 to-white p-2.5 space-y-2 shadow-2xs">
        {/* Card Header */}
        <div className="flex items-center justify-between gap-1.5">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="w-5 h-5 rounded-md bg-indigo-600 text-white flex items-center justify-center shrink-0">
              <Activity className="w-3 h-3" />
            </span>
            <span className="text-[11px] font-extrabold text-indigo-950 truncate">
              Thống kê truy cập
            </span>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {isCloudLive ? (
              <span
                title="Đang đồng bộ trực tiếp Cloud Firestore trên Vercel (điện thoại & máy tính)"
                className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[9.5px] font-bold"
              >
                <Cloud className="w-2.5 h-2.5" />
                <span>Cloud</span>
              </span>
            ) : needsCloudAuth ? (
              <button
                type="button"
                onClick={handleConnectCloudAdmin}
                disabled={isConnectingCloud}
                title="Bấm để kết nối Cloud Admin xem toàn bộ điện thoại & lượt tải trên Vercel"
                className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-blue-600 hover:bg-blue-700 text-white text-[9.5px] font-bold cursor-pointer disabled:opacity-60"
              >
                {isConnectingCloud ? (
                  <Loader2 className="w-2.5 h-2.5 animate-spin" />
                ) : (
                  <Cloud className="w-2.5 h-2.5" />
                )}
                <span>Kết nối</span>
              </button>
            ) : isOfflineOrLocal ? (
              <span
                title={
                  stats?.source === 'offline-cache'
                    ? 'Đang xem dữ liệu lưu tạm khi ngoại tuyến'
                    : 'Đang đếm trên thiết bị này'
                }
                className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[9.5px] font-bold"
              >
                <WifiOff className="w-2.5 h-2.5" />
                <span>Cục bộ</span>
              </span>
            ) : null}
            <button
              type="button"
              onClick={() => loadStats(true)}
              disabled={isLoading}
              title="Làm mới thống kê truy cập"
              aria-label="Làm mới thống kê truy cập"
              className="w-6 h-6 rounded-lg border border-indigo-200 bg-white hover:bg-indigo-50 text-indigo-700 flex items-center justify-center transition cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3 h-3 ${isLoading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* 2x2 Compact Metrics Grid */}
        <div className="grid grid-cols-2 gap-1.5">
          <div className="rounded-lg bg-white border border-slate-200/80 px-2 py-1.5">
            <div className="flex items-center gap-1 text-[9.5px] font-bold text-slate-500">
              <Eye className="w-3 h-3 text-blue-600 shrink-0" />
              <span className="truncate">Trong ngày</span>
            </div>
            <p className="text-sm font-extrabold text-blue-700 tabular-nums leading-tight mt-0.5">
              {stats ? stats.todayVisits.toLocaleString('vi-VN') : '—'}
            </p>
            <p className="text-[9px] font-semibold text-slate-500 tabular-nums truncate">
              Tổng: {stats ? stats.totalVisits.toLocaleString('vi-VN') : 0} ĐN
            </p>
          </div>

          <div className="rounded-lg bg-white border border-slate-200/80 px-2 py-1.5">
            <div className="flex items-center gap-1 text-[9.5px] font-bold text-slate-500">
              <Smartphone className="w-3 h-3 text-indigo-600 shrink-0" />
              <span className="truncate">Thiết bị</span>
            </div>
            <p className="text-sm font-extrabold text-indigo-700 tabular-nums leading-tight mt-0.5">
              {stats ? stats.uniqueDevices : '—'}
            </p>
            <p className="text-[9px] font-semibold text-slate-500 tabular-nums truncate">
              {stats
                ? `${stats.mobileDevicesCount + stats.tabletDevicesCount} ĐT · ${stats.desktopDevicesCount} MT`
                : '0 ĐT · 0 MT'}
            </p>
          </div>

          <div className="rounded-lg bg-white border border-slate-200/80 px-2 py-1.5">
            <div className="flex items-center gap-1 text-[9.5px] font-bold text-slate-500">
              <Download className="w-3 h-3 text-emerald-600 shrink-0" />
              <span className="truncate">Tạo / Tải</span>
            </div>
            <p className="text-sm font-extrabold text-emerald-700 tabular-nums leading-tight mt-0.5">
              {stats ? `${stats.totalCreates} / ${stats.totalDownloads}` : '—'}
            </p>
            <p className="text-[9px] font-semibold text-slate-500 tabular-nums truncate">
              {stats ? `${stats.totalLoggedInAccounts} tài khoản` : '0 TK'}
            </p>
          </div>

          <div className="rounded-lg bg-white border border-slate-200/80 px-2 py-1.5">
            <div className="flex items-center gap-1 text-[9.5px] font-bold text-slate-500">
              <UserCheck className="w-3 h-3 text-violet-600 shrink-0" />
              <span className="truncate">Hết/Sắp hết</span>
            </div>
            <p
              className={`text-sm font-extrabold tabular-nums leading-tight mt-0.5 ${
                lowQuotaAccountsCount > 0 ? 'text-rose-600' : 'text-slate-800'
              }`}
            >
              {stats ? `${lowQuotaAccountsCount} TK` : '—'}
            </p>
            <p className="text-[9px] font-semibold text-emerald-700 tabular-nums truncate">
              Online: {stats ? stats.onlineAccountsCount : 0}
            </p>
          </div>
        </div>

        {/* Mini 7-day spark bar strip */}
        {series7.length === 7 && (
          <div className="rounded-lg bg-white border border-slate-200/75 px-2 py-1.5">
            <div className="flex items-center justify-between text-[9.5px] font-bold text-slate-500 mb-1">
              <span>Lượt đăng nhập 7 ngày</span>
              <span className="text-indigo-700 tabular-nums">{stats?.last7DaysVisits || 0} lượt</span>
            </div>
            <div className="grid grid-cols-7 gap-1 items-end h-8">
              {series7.map((pt, idx) => {
                const isToday = idx === series7.length - 1;
                const heightPct =
                  pt.visits > 0 ? Math.max(20, Math.round((pt.visits / maxDayVisits) * 100)) : 8;
                return (
                  <div
                    key={pt.dateKey}
                    title={`${pt.label}: ${pt.visits} lượt`}
                    className="flex flex-col items-center justify-end h-full gap-0.5"
                  >
                    <div className="w-full flex-1 flex items-end">
                      <div
                        className={`w-full rounded-t-xs ${
                          isToday
                            ? 'bg-blue-600'
                            : pt.visits > 0
                            ? 'bg-indigo-300'
                            : 'bg-slate-100'
                        }`}
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                    <span
                      className={`text-[8px] leading-none tabular-nums ${
                        isToday ? 'font-extrabold text-blue-700' : 'text-slate-400'
                      }`}
                    >
                      {pt.label.split('/')[0]}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Compact list of logged-in accounts */}
        <div className="space-y-1">
          <p className="text-[10px] font-bold text-slate-500 flex items-center justify-between">
            <span>Tài khoản đã đăng nhập</span>
            <span className="text-[9.5px] text-indigo-700 font-bold tabular-nums">
              {stats ? `${stats.totalLoggedInAccounts} TK` : ''}
            </span>
          </p>

          {previewAccounts.length > 0 ? (
            <div className="space-y-1">
              {previewAccounts.map((acc) => (
                <div
                  key={acc.email}
                  className="flex items-center justify-between gap-1.5 px-2 py-1 rounded-lg bg-white border border-slate-100"
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    {renderDeviceIcon(acc.deviceType, 'w-3 h-3')}
                    <div className="min-w-0">
                      <p className="text-[10.5px] font-bold text-slate-800 truncate leading-tight">
                        {acc.fullName}
                      </p>
                      <p className="text-[9px] text-slate-500 truncate leading-tight tabular-nums">
                        {acc.loginCount} ĐN · {acc.createCount} tạo · {acc.downloadCount} tải
                      </p>
                    </div>
                  </div>
                  <span
                    className={`text-[9px] font-bold shrink-0 tabular-nums px-1 py-0.5 rounded ${
                      acc.role === 'admin' || acc.planTier === 'paid'
                        ? 'bg-emerald-50 text-emerald-700'
                        : acc.remainingFreeWeeks <= 0
                        ? 'bg-rose-100 text-rose-700'
                        : acc.remainingFreeWeeks === 1
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-blue-50 text-blue-700'
                    }`}
                  >
                    {acc.role === 'admin'
                      ? 'Admin'
                      : acc.planTier === 'paid'
                      ? 'VIP'
                      : `Còn ${acc.remainingFreeWeeks}/${acc.freeWeeksLimit}`}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-[10.5px] text-slate-500 italic px-1 py-0.5">
              {isLoading ? 'Đang tải danh sách...' : 'Chưa có tài khoản nào đăng nhập.'}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            setModalFilter('all');
            setSearchQuery('');
            setNoticeBanner(null);
            setIsModalOpen(true);
            loadStats();
          }}
          className="w-full min-h-[32px] px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold flex items-center justify-between gap-1 transition cursor-pointer"
        >
          <span className="truncate">
            Xem chi tiết ({stats?.totalLoggedInAccounts || 0} TK · Báo lượt)
          </span>
          <ChevronRight className="w-3.5 h-3.5 shrink-0" />
        </button>
      </div>

      {/* Full Detail Modal (rendered via Portal to avoid sidebar clipping) */}
      {isModalOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className={`fixed inset-0 z-[70] bg-slate-900/60 flex items-center justify-center no-print ${
              isFullscreenModal ? 'p-0' : 'p-1 sm:p-2.5'
            }`}
            onClick={() => setIsModalOpen(false)}
          >
            <div
              className={`bg-white shadow-2xl border border-slate-200 flex flex-col overflow-hidden transition-all ${
                isFullscreenModal
                  ? 'w-screen h-[100dvh] rounded-none border-0'
                  : 'w-[98vw] max-w-[1720px] h-[96dvh] rounded-2xl'
              }`}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 bg-gradient-to-r from-indigo-600 to-blue-600 text-white flex flex-wrap items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-6 h-6 text-white" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-base sm:text-xl font-extrabold truncate">
                      Thống Kê Thiết Bị, Lượt Tạo/Tải &amp; Giới Hạn 4 Tuần (Vercel)
                    </h3>
                    <p className="text-xs sm:text-sm text-indigo-100 truncate">
                      {stats ? `${stats.totalVisits.toLocaleString('vi-VN')} lượt ĐN` : '0 lượt ĐN'} ·{' '}
                      {stats
                        ? `${stats.mobileDevicesCount + stats.tabletDevicesCount} Điện thoại/MTB · ${stats.desktopDevicesCount} Máy tính`
                        : '0 thiết bị'}{' '}
                      ·{' '}
                      {isCloudLive
                        ? 'Đồng bộ Cloud trực tuyến'
                        : isCloudQuotaExceeded
                          ? 'Cloud tạm chạm hạn mức đọc trong ngày'
                          : 'Chế độ cục bộ'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0 flex-wrap">
                  {/* Zoom / Font Size Controls for Easy Reading */}
                  <div
                    className="flex items-center bg-slate-950/25 border border-white/25 rounded-xl p-0.5"
                    role="group"
                    aria-label="Phóng lớn cỡ chữ màn hình quản trị"
                  >
                    <button
                      type="button"
                      onClick={() => handleAdjustAdminZoom(-1)}
                      disabled={adminZoomPct <= ADMIN_ZOOM_STEPS[0]}
                      className="min-h-[34px] px-2.5 py-1 rounded-lg hover:bg-white/20 disabled:opacity-40 text-white text-xs font-extrabold inline-flex items-center gap-1 transition cursor-pointer"
                      title="Thu nhỏ cỡ chữ"
                    >
                      <ZoomOut className="w-4 h-4" />
                    </button>
                    <span className="px-2 text-xs sm:text-sm font-extrabold tabular-nums text-white select-none">
                      {adminZoomPct}%
                    </span>
                    <button
                      type="button"
                      onClick={() => handleAdjustAdminZoom(1)}
                      disabled={adminZoomPct >= ADMIN_ZOOM_STEPS[ADMIN_ZOOM_STEPS.length - 1]}
                      className="min-h-[34px] px-2.5 py-1 rounded-lg hover:bg-white/20 disabled:opacity-40 text-white text-xs font-extrabold inline-flex items-center gap-1 transition cursor-pointer"
                      title="Phóng lớn cỡ chữ dễ đọc"
                    >
                      <ZoomIn className="w-4 h-4" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setIsFullscreenModal((v) => !v)}
                    className="min-h-[36px] px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-white text-xs sm:text-sm font-bold flex items-center gap-1.5 transition cursor-pointer"
                    title={isFullscreenModal ? 'Thu gọn khung cửa sổ' : 'Phóng lớn toàn màn hình'}
                  >
                    {isFullscreenModal ? (
                      <Minimize2 className="w-4 h-4" />
                    ) : (
                      <Maximize2 className="w-4 h-4" />
                    )}
                    <span className="hidden md:inline">
                      {isFullscreenModal ? 'Thu gọn' : 'Toàn màn hình'}
                    </span>
                  </button>

                  {!isCloudLive && (
                    <button
                      type="button"
                      onClick={handleConnectCloudAdmin}
                      disabled={isConnectingCloud}
                      className="min-h-[36px] px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs sm:text-sm font-extrabold flex items-center gap-1.5 shadow-sm transition cursor-pointer disabled:opacity-60"
                      title="Đăng nhập Google Quản trị để đồng bộ toàn bộ lịch sử truy cập từ Cloud Firestore"
                    >
                      {isConnectingCloud ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Cloud className="w-4 h-4" />
                      )}
                      <span>Kết nối Cloud Admin</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => loadStats(true)}
                    disabled={isLoading}
                    className="min-h-[36px] px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-white text-xs sm:text-sm font-bold flex items-center gap-1.5 transition cursor-pointer disabled:opacity-60"
                  >
                    <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
                    <span className="hidden sm:inline">Cập nhật</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    aria-label="Đóng"
                    className="w-9 h-9 rounded-xl bg-white/15 hover:bg-rose-500 text-white flex items-center justify-center transition cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Unified Smoothly Scrollable & Zoomable Admin Body */}
              <div className="flex-1 overflow-y-auto bg-white">
                <div className={ADMIN_ZOOM_CLASS_MAP[adminZoomPct]}>

              {/* Cloud Admin 1-click Connect Banner (when viewing on Vercel before Google Admin popup auth) */}
              {needsCloudAuth && (
                <div className="px-4 py-2.5 bg-blue-50 border-b border-blue-200 text-blue-950 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 shrink-0">
                  <div className="flex items-start gap-2 min-w-0">
                    <Cloud className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <p className="font-extrabold">
                        Đang chỉ xem lịch sử cục bộ trên thiết bị này — Bấm Kết nối Cloud Admin 1 lần để gộp Điện thoại + Máy tính
                      </p>
                      <p className="text-[11px] text-blue-900/80">
                        Khi kết nối Google Quản trị, dù bạn mở trên Điện thoại hay Máy tính đều xem được chung 1 kho lịch sử tạo/tải của tất cả các thiết bị.
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    {unsyncedLocalCount > 0 && (
                      <button
                        type="button"
                        onClick={handlePushLocalHistoryToCloud}
                        disabled={isSyncingLocalToCloud}
                        className="min-h-[34px] px-2.5 py-1.5 rounded-lg bg-white hover:bg-blue-100 border border-blue-300 text-blue-800 text-xs font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-60"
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
                      onClick={handleConnectCloudAdmin}
                      disabled={isConnectingCloud}
                      className="min-h-[34px] px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer transition"
                    >
                      {isConnectingCloud ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Cloud className="w-3.5 h-3.5" />
                      )}
                      <span>Kết nối Cloud Admin (Google)</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Live Cross-Device Cloud Sync Bar */}
              {isCloudLive && (
                <div className="px-4 py-2 bg-emerald-50/80 border-b border-emerald-200 text-emerald-950 text-[11.5px] flex flex-wrap items-center justify-between gap-2 shrink-0">
                  <div className="flex items-center gap-1.5 font-bold">
                    <Cloud className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>
                      Đã đồng bộ đa thiết bị (Điện thoại + Máy tính · {stats?.cloudEventsCount || 0} sự kiện Cloud)
                    </span>
                  </div>
                  {unsyncedLocalCount > 0 && (
                    <button
                      type="button"
                      onClick={handlePushLocalHistoryToCloud}
                      disabled={isSyncingLocalToCloud}
                      className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-60"
                    >
                      {isSyncingLocalToCloud ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        <UploadCloud className="w-3 h-3" />
                      )}
                      <span>Đẩy thêm {unsyncedLocalCount} mục cục bộ lên Cloud</span>
                    </button>
                  )}
                </div>
              )}

              {cloudAuthError && (
                <div className="px-4 py-2.5 bg-rose-50 border-b border-rose-200 text-rose-900 text-xs font-medium space-y-2 shrink-0">
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <span>{cloudAuthError}</span>
                  </div>
                  {isUnauthorizedDomainErr && (
                    <div className="flex flex-wrap items-center gap-2 pl-6">
                      <button
                        type="button"
                        onClick={async () => {
                          const host =
                            typeof window !== 'undefined' ? window.location.hostname : 'giaoan2018.vercel.app';
                          try {
                            await navigator.clipboard.writeText(host);
                            setNoticeBanner({
                              type: 'success',
                              text: `Đã sao chép tên miền "${host}" — dán vào mục Authorized domains của Firebase Console rồi tải lại trang!`
                            });
                          } catch {}
                        }}
                        className="px-2.5 py-1 rounded-lg bg-white hover:bg-rose-100 border border-rose-300 text-rose-800 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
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
                        className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold inline-flex items-center gap-1 transition"
                      >
                        <ExternalLink className="w-3 h-3" />
                        <span>Mở Firebase Authorized Domains</span>
                      </a>
                    </div>
                  )}
                </div>
              )}

              {noticeBanner && (
                <div
                  className={`px-4 py-2 border-b text-xs font-semibold flex items-center justify-between gap-2 shrink-0 ${
                    noticeBanner.type === 'success'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-amber-50 border-amber-200 text-amber-900'
                  }`}
                >
                  <span>{noticeBanner.text}</span>
                  <button
                    type="button"
                    onClick={() => setNoticeBanner(null)}
                    className="text-slate-500 hover:text-slate-800 shrink-0 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* Offline or Cloud Fallback Notice with accurate diagnosis (including Firestore Quota) */}
              {!needsCloudAuth && (isOfflineOrLocal || isCloudQuotaExceeded) && (
                <div className="px-4 py-2.5 bg-amber-50 border-b border-amber-200 text-amber-950 text-xs font-medium flex flex-wrap items-center justify-between gap-2 shrink-0">
                  <div className="flex items-start gap-2 min-w-0 flex-1">
                    {isCloudQuotaExceeded ? (
                      <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    ) : (
                      <WifiOff className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    )}
                    <span className="leading-snug">
                      {typeof navigator !== 'undefined' && navigator.onLine === false
                        ? 'Đang ở chế độ ngoại tuyến (mất kết nối mạng) — hiển thị số liệu gần nhất đã lưu.'
                        : isCloudQuotaExceeded
                          ? 'Cloud Firestore đã chạm hạn mức đọc miễn phí (50.000 lượt đọc/ngày) — toàn bộ dữ liệu cũ vẫn nguyên vẹn trên Cloud và sẽ tự mở lại lúc 15:00 giờ Việt Nam (00:00 giờ Thái Bình Dương). Bản mới đã tắt tự động đọc mỗi 45 giây để tiết kiệm 98% hạn mức.'
                          : stats?.source === 'offline-cache'
                            ? 'Tạm chưa kết nối đồng bộ trực tuyến tới Cloud (hiển thị số liệu gần nhất đã lưu). Hãy bấm "Đồng bộ lại Cloud" hoặc "Cập nhật" để làm mới.'
                            : 'Chưa kết nối được máy chủ thống kê Cloud — đang hiển thị số liệu cục bộ trên trình duyệt này.'}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {isCloudQuotaExceeded && (
                      <a
                        href={FIRESTORE_QUOTA_UPGRADE_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2.5 py-1 rounded-lg bg-white hover:bg-amber-100 border border-amber-300 text-amber-900 text-[11px] font-bold inline-flex items-center gap-1 shrink-0 transition"
                      >
                        <ExternalLink className="w-3 h-3" />
                        <span>Nâng cấp hạn mức</span>
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={handleConnectCloudAdmin}
                      disabled={isConnectingCloud}
                      className="px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer disabled:opacity-60"
                    >
                      {isConnectingCloud ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        <Cloud className="w-3 h-3" />
                      )}
                      <span>Đồng bộ lại Cloud</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Compact 1-Row Quick KPI Summary + Panel Show/Hide Controls */}
              <div className="px-3.5 py-2 bg-slate-100/90 border-b border-slate-200 flex items-center justify-between gap-2 flex-wrap shrink-0">
                <div className="flex items-center gap-1.5 flex-wrap text-[11px] font-bold text-slate-700 tabular-nums">
                  <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-blue-700">
                    Hôm nay: {stats ? stats.todayVisits.toLocaleString('vi-VN') : 0}
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-indigo-700">
                    TB: {stats ? stats.uniqueDevices : 0}
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-emerald-700">
                    Tạo/Tải: {stats ? stats.totalCreates : 0}/{stats ? stats.totalDownloads : 0}
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-violet-700">
                    TK: {stats ? stats.totalLoggedInAccounts : 0} ({stats ? stats.onlineAccountsCount : 0} online)
                  </span>
                  {lowQuotaAccountsCount > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        setModalFilter(modalFilter === 'low_quota' ? 'all' : 'low_quota')
                      }
                      className="px-2 py-0.5 rounded-md bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 transition cursor-pointer"
                    >
                      Sắp/Hết: {lowQuotaAccountsCount}
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                  <button
                    type="button"
                    onClick={() =>
                      updateLayoutPref('showOverviewPanels', !layoutPrefs.showOverviewPanels)
                    }
                    className={`h-7 px-2.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 transition cursor-pointer ${
                      layoutPrefs.showOverviewPanels
                        ? 'bg-indigo-600 border-indigo-600 text-white'
                        : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                    }`}
                    title="Ẩn hoặc hiện bảng KPI, biểu đồ 7 ngày và 4 thẻ trạng thái thư"
                  >
                    <BarChart3 className="w-3.5 h-3.5" />
                    <span>Biểu đồ &amp; KPI</span>
                    {layoutPrefs.showOverviewPanels ? (
                      <ChevronUp className="w-3 h-3" />
                    ) : (
                      <ChevronDown className="w-3 h-3" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      updateLayoutPref('showCampaignToolbar', !layoutPrefs.showCampaignToolbar)
                    }
                    className={`h-7 px-2.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 transition cursor-pointer ${
                      layoutPrefs.showCampaignToolbar
                        ? 'bg-emerald-600 border-emerald-600 text-white'
                        : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                    }`}
                    title="Ẩn hoặc hiện hàng nút quét Email, quét Gmail và gửi thư đồng loạt"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>Thanh công cụ</span>
                    {layoutPrefs.showCampaignToolbar ? (
                      <ChevronUp className="w-3 h-3" />
                    ) : (
                      <ChevronDown className="w-3 h-3" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={toggleExpandAllCards}
                    className={`h-7 px-2.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 transition cursor-pointer ${
                      layoutPrefs.expandAllCards
                        ? 'bg-slate-800 border-slate-800 text-white'
                        : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                    }`}
                    title="Chuyển nhanh toàn bộ thẻ tài khoản giữa chế độ Gọn (1 hàng nút) và Đầy đủ"
                  >
                    {layoutPrefs.expandAllCards ? (
                      <EyeOff className="w-3.5 h-3.5" />
                    ) : (
                      <SlidersHorizontal className="w-3.5 h-3.5" />
                    )}
                    <span>{layoutPrefs.expandAllCards ? 'Thu gọn thẻ' : 'Mở rộng thẻ'}</span>
                  </button>
                </div>
              </div>

              {/* Collapsible Overview Analytics & Mail Status Panel */}
              {layoutPrefs.showOverviewPanels && (
                <div className="bg-slate-50 border-b border-slate-200 shrink-0">
                  {/* KPI Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-3 border-b border-slate-200/80">
                    <div className="rounded-xl bg-white border border-slate-200 p-2.5">
                      <p className="text-[11px] font-bold text-slate-500">Đăng nhập hôm nay</p>
                      <p className="text-lg font-extrabold text-blue-700 tabular-nums mt-0.5">
                        {stats ? stats.todayVisits.toLocaleString('vi-VN') : 0}
                      </p>
                      <p className="text-[10px] text-slate-500 tabular-nums">
                        Tổng: {stats ? stats.totalVisits.toLocaleString('vi-VN') : 0} lượt · 7 ngày:{' '}
                        {stats ? stats.last7DaysVisits : 0}
                      </p>
                    </div>
                    <div className="rounded-xl bg-white border border-slate-200 p-2.5">
                      <p className="text-[11px] font-bold text-slate-500">Thiết bị đăng nhập</p>
                      <p className="text-lg font-extrabold text-indigo-700 tabular-nums mt-0.5">
                        {stats ? stats.uniqueDevices : 0}{' '}
                        <span className="text-xs font-bold text-slate-500">thiết bị</span>
                      </p>
                      <p className="text-[10px] text-slate-600 tabular-nums font-semibold">
                        ĐT/MTB: {stats ? stats.mobileDevicesCount + stats.tabletDevicesCount : 0} · Máy tính:{' '}
                        {stats ? stats.desktopDevicesCount : 0}
                      </p>
                    </div>
                    <div className="rounded-xl bg-white border border-slate-200 p-2.5">
                      <p className="text-[11px] font-bold text-slate-500">Tổng Tạo &amp; Tải về</p>
                      <p className="text-lg font-extrabold text-emerald-700 tabular-nums mt-0.5">
                        {stats ? stats.totalCreates : 0}{' '}
                        <span className="text-xs font-bold text-slate-400">/</span>{' '}
                        {stats ? stats.totalDownloads : 0}
                      </p>
                      <p className="text-[10px] text-slate-500 tabular-nums">
                        {stats ? stats.totalCreates : 0} lượt tạo · {stats ? stats.totalDownloads : 0} lượt tải
                      </p>
                    </div>
                    <div className="rounded-xl bg-white border border-slate-200 p-2.5">
                      <p className="text-[11px] font-bold text-slate-500">Tài khoản &amp; Hết lượt</p>
                      <p className="text-lg font-extrabold text-violet-700 tabular-nums mt-0.5">
                        {stats ? stats.totalLoggedInAccounts : 0}{' '}
                        <span className="text-xs font-bold text-emerald-600">
                          ({stats ? stats.onlineAccountsCount : 0} online)
                        </span>
                      </p>
                      <p
                        className={`text-[10px] font-bold tabular-nums ${
                          lowQuotaAccountsCount > 0 ? 'text-rose-600' : 'text-slate-500'
                        }`}
                      >
                        Sắp/Hết 4 tuần: {lowQuotaAccountsCount} TK
                      </p>
                    </div>
                  </div>

                  {/* 7-Day Daily Visits Bar Chart */}
                  {series7.length === 7 && (
                    <div className="px-3.5 py-2.5 bg-white border-b border-slate-200/80">
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
                          <CalendarDays className="w-3.5 h-3.5 text-indigo-600" />
                          <span>Chi tiết lượt đăng nhập 7 ngày gần nhất</span>
                        </span>
                        <span className="text-[11px] font-bold text-indigo-700 tabular-nums">
                          Tổng 7 ngày: {stats?.last7DaysVisits.toLocaleString('vi-VN') || 0} lượt
                        </span>
                      </div>
                      <div className="grid grid-cols-7 gap-2 items-end h-14 pt-1">
                        {series7.map((pt, idx) => {
                          const isToday = idx === series7.length - 1;
                          const heightPct =
                            pt.visits > 0 ? Math.max(16, Math.round((pt.visits / maxDayVisits) * 100)) : 6;
                          return (
                            <div key={pt.dateKey} className="flex flex-col items-center justify-end h-full gap-0.5">
                              <span
                                className={`text-[10px] tabular-nums leading-none ${
                                  isToday ? 'font-extrabold text-blue-700' : 'font-semibold text-slate-600'
                                }`}
                              >
                                {pt.visits}
                              </span>
                              <div className="w-full max-w-[36px] flex-1 flex items-end">
                                <div
                                  className={`w-full rounded-t-md transition-all ${
                                    isToday
                                      ? 'bg-blue-600'
                                      : pt.visits > 0
                                      ? 'bg-indigo-300'
                                      : 'bg-slate-100'
                                  }`}
                                  style={{ height: `${heightPct}%` }}
                                />
                              </div>
                              <span
                                className={`text-[9.5px] tabular-nums leading-none ${
                                  isToday ? 'font-extrabold text-blue-700' : 'text-slate-500'
                                }`}
                              >
                                {isToday ? 'Hôm nay' : pt.label}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Mail Status Cards + Real-Account Reminder */}
                  <div className="px-3.5 py-2.5 space-y-2 bg-gradient-to-r from-emerald-50/60 via-teal-50/40 to-blue-50/60">
                    {nonAdminTeacherAccounts.length > 0 && (
                      <div className="grid grid-cols-2 lg:grid-cols-4 gap-1.5 text-[11px]">
                        <button
                          type="button"
                          onClick={() => setModalFilter(modalFilter === 'sent_mail' ? 'all' : 'sent_mail')}
                          className={`text-left rounded-lg border px-2.5 py-1.5 transition cursor-pointer ${
                            modalFilter === 'sent_mail'
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : 'bg-white/95 border-emerald-200 text-emerald-950 hover:bg-emerald-50'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1 font-extrabold">
                            <span className="inline-flex items-center gap-1">
                              <MailCheck className="w-3.5 h-3.5 shrink-0" />
                              <span>Đã gửi thư</span>
                            </span>
                            <span className="tabular-nums">
                              {sentThankYouAccounts.length}/{nonAdminTeacherAccounts.length} TK
                            </span>
                          </div>
                          <p
                            className={`text-[10px] truncate mt-0.5 ${
                              modalFilter === 'sent_mail' ? 'text-emerald-50' : 'text-emerald-700'
                            }`}
                          >
                            {sentThankYouAccounts.length > 0
                              ? sentThankYouAccounts.map((a) => a.fullName || a.email).join(', ')
                              : 'Chưa ghi nhận tài khoản nào đã gửi'}
                          </p>
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            setModalFilter(modalFilter === 'unsent_mail' ? 'all' : 'unsent_mail')
                          }
                          className={`text-left rounded-lg border px-2.5 py-1.5 transition cursor-pointer ${
                            modalFilter === 'unsent_mail'
                              ? 'bg-amber-600 text-white border-amber-600'
                              : 'bg-white/95 border-amber-200 text-amber-950 hover:bg-amber-50'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1 font-extrabold">
                            <span className="inline-flex items-center gap-1">
                              <MailWarning className="w-3.5 h-3.5 shrink-0" />
                              <span>Chưa gửi thư</span>
                            </span>
                            <span className="tabular-nums">{unsentThankYouAccounts.length} TK</span>
                          </div>
                          <p
                            className={`text-[10px] truncate mt-0.5 ${
                              modalFilter === 'unsent_mail' ? 'text-amber-50' : 'text-amber-700'
                            }`}
                          >
                            {unsentThankYouAccounts.length > 0
                              ? unsentThankYouAccounts.map((a) => a.fullName || a.email).join(', ')
                              : 'Tất cả thầy/cô đều đã được gửi thư'}
                          </p>
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            setModalFilter(modalFilter === 'replied_mail' ? 'all' : 'replied_mail')
                          }
                          className={`text-left rounded-lg border px-2.5 py-1.5 transition cursor-pointer ${
                            modalFilter === 'replied_mail'
                              ? 'bg-sky-600 text-white border-sky-600'
                              : 'bg-white/95 border-sky-200 text-sky-950 hover:bg-sky-50'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1 font-extrabold">
                            <span className="inline-flex items-center gap-1">
                              <Inbox className="w-3.5 h-3.5 shrink-0" />
                              <span>Đã phản hồi / Góp ý</span>
                            </span>
                            <span className="tabular-nums">{repliedAccounts.length} TK</span>
                          </div>
                          <p
                            className={`text-[10px] truncate mt-0.5 ${
                              modalFilter === 'replied_mail' ? 'text-sky-50' : 'text-sky-700'
                            }`}
                          >
                            {repliedAccounts.length > 0
                              ? repliedAccounts.map((a) => a.fullName || a.email).join(', ')
                              : lastGmailCheckedAt
                              ? 'Chưa có phản hồi mới'
                              : 'Bấm "Quét Gmail" để kiểm tra'}
                          </p>
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            setModalFilter(modalFilter === 'invalid_email' ? 'all' : 'invalid_email')
                          }
                          className={`text-left rounded-lg border px-2.5 py-1.5 transition cursor-pointer ${
                            modalFilter === 'invalid_email'
                              ? 'bg-rose-600 text-white border-rose-600'
                              : problematicEmailAccounts.length > 0
                              ? 'bg-rose-50/90 border-rose-300 text-rose-950 hover:bg-rose-100/70'
                              : 'bg-white/95 border-indigo-200 text-indigo-950 hover:bg-indigo-50'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1 font-extrabold">
                            <span className="inline-flex items-center gap-1">
                              <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                              <span>Email lỗi / nghi ảo</span>
                            </span>
                            <span className="tabular-nums">{problematicEmailAccounts.length} TK</span>
                          </div>
                          <p
                            className={`text-[10px] truncate mt-0.5 ${
                              modalFilter === 'invalid_email'
                                ? 'text-rose-50'
                                : problematicEmailAccounts.length > 0
                                ? 'text-rose-700 font-semibold'
                                : 'text-indigo-700'
                            }`}
                          >
                            {problematicEmailAccounts.length > 0
                              ? problematicEmailAccounts.map((a) => a.email).join(', ')
                              : lastEmailVerifiedAt
                              ? 'Tất cả email đã kiểm tra đều hợp lệ'
                              : 'Bấm "Quét Email MX" để kiểm tra'}
                          </p>
                        </button>
                      </div>
                    )}

                    <div className="rounded-lg bg-amber-50/90 border border-amber-200/90 px-2.5 py-1.5 text-[10.5px] text-amber-950 flex items-center gap-1.5">
                      <ShieldAlert className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                      <span className="leading-snug">
                        <strong>Nhắc dùng tài khoản thật đang bật tại Đăng nhập:</strong> khuyên dùng Email thật / Google 1 chạm và tự động chặn email ảo/không tồn tại.
                        {lastEmailVerifiedAt
                          ? ` (Quét DNS lúc ${formatShortViDateTime(lastEmailVerifiedAt)})`
                          : ''}
                        {lastGmailCheckedAt
                          ? ` · (Quét Gmail lúc ${formatShortViDateTime(lastGmailCheckedAt)})`
                          : ''}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Collapsible 1-Row Batch Mail & Verification Command Bar */}
              {layoutPrefs.showCampaignToolbar && (
                <div className="px-3.5 py-2 bg-gradient-to-r from-emerald-50/90 via-teal-50/60 to-blue-50/90 border-b border-emerald-200/80 shrink-0 space-y-2">
                  {/* Official SmartPlan Mailbox Bar (quantri@smartplan.pro.vn -> mail.smartplan.pro.vn) */}
                  <div className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-white/90 border border-emerald-200 text-[11px]">
                    <div className="flex items-center gap-2 min-w-0">
                      <Mail className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                      <span className="font-bold text-slate-800 truncate">
                        Hộp thư gửi thông báo: <span className="text-emerald-700">{mailboxStatus?.fromEmail || ADMIN_NOTIFICATION_EMAIL}</span>
                      </span>
                      {mailboxStatus?.configured ? (
                        <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 font-bold text-[10px] shrink-0">
                          SMTP Sẵn sàng ({mailboxStatus.host}:{mailboxStatus.port})
                        </span>
                      ) : (
                        <span
                          className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 font-bold text-[10px] shrink-0"
                          title="Thêm biến môi trường SMTP_PASS (mật khẩu hộp thư quantri@smartplan.pro.vn) trong Settings -> Secrets hoặc Vercel Env để kích hoạt gửi trực tiếp"
                        >
                          Chờ SMTP_PASS (dự phòng Gmail)
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={isTestingMailbox}
                        onClick={handleTestSmartPlanMailbox}
                        className="h-7 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-[11px] font-bold inline-flex items-center gap-1 transition cursor-pointer whitespace-nowrap"
                        title={`Gửi 1 thư kiểm tra kết nối từ ${mailboxStatus?.fromEmail || ADMIN_NOTIFICATION_EMAIL}`}
                      >
                        {isTestingMailbox ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <Send className="w-3 h-3" />
                        )}
                        <span>{isTestingMailbox ? 'Đang gửi thử...' : 'Gửi thư kiểm tra'}</span>
                      </button>
                      <a
                        href={mailboxStatus?.webmailUrl || SMARTPLAN_WEBMAIL_INBOX_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="h-7 px-2.5 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-[11px] font-bold inline-flex items-center gap-1 transition whitespace-nowrap"
                        title="Mở hộp thư đến quantri@smartplan.pro.vn trên Webmail"
                      >
                        <Inbox className="w-3 h-3" />
                        <span>Mở Hộp Thư Webmail</span>
                      </a>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 overflow-x-auto pb-0.5">
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="hidden lg:inline-flex items-center gap-1 text-[11px] font-extrabold text-emerald-950 pr-1.5 border-r border-emerald-300/80">
                        <MessageSquareHeart className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>Công cụ:</span>
                      </span>
                      <button
                        type="button"
                        disabled={isVerifyingEmails || nonAdminTeacherAccounts.length === 0}
                        onClick={handleVerifyAllEmails}
                        className="h-7 px-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-[11px] font-bold inline-flex items-center gap-1 transition cursor-pointer whitespace-nowrap shadow-2xs"
                        title="Kiểm tra máy chủ nhận thư (DNS MX), phát hiện email ảo, gõ sai tên miền và đối chiếu thư bị Gmail trả lại"
                      >
                        {isVerifyingEmails ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <ShieldCheck className="w-3.5 h-3.5" />
                        )}
                        <span>{isVerifyingEmails ? 'Đang quét...' : 'Quét Email MX'}</span>
                      </button>

                      <button
                        type="button"
                        disabled={isCheckingGmail || nonAdminTeacherAccounts.length === 0}
                        onClick={handleCheckGmailStatusAll}
                        className="h-7 px-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-[11px] font-bold inline-flex items-center gap-1 transition cursor-pointer whitespace-nowrap shadow-2xs"
                        title="Kiểm tra Gmail: ai đã gửi thư, ai đã phản hồi và email nào bị trả lại"
                      >
                        {isCheckingGmail ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Inbox className="w-3.5 h-3.5" />
                        )}
                        <span>{isCheckingGmail ? 'Đang quét...' : 'Quét Gmail'}</span>
                      </button>

                      <button
                        type="button"
                        disabled={Boolean(bulkSendProgress) || nonAdminTeacherAccounts.length === 0}
                        onClick={() =>
                          handleBulkSendThankYou(
                            selectedBulkEmails.length > 0
                              ? 'selected'
                              : unsentThankYouAccounts.length > 0
                              ? 'unsent'
                              : 'all'
                          )
                        }
                        className="h-7 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-[11px] font-bold inline-flex items-center gap-1 transition cursor-pointer whitespace-nowrap shadow-2xs"
                        title="Gửi thư cảm ơn & khảo sát đồng loạt qua Gmail API"
                      >
                        {bulkSendProgress ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>
                              Gửi {bulkSendProgress.current}/{bulkSendProgress.total}...
                            </span>
                          </>
                        ) : (
                          <>
                            <Send className="w-3.5 h-3.5" />
                            <span>
                              {selectedBulkEmails.length > 0
                                ? `Gửi đã chọn (${selectedBulkEmails.length})`
                                : unsentThankYouAccounts.length > 0
                                ? `Gửi chưa gửi (${unsentThankYouAccounts.length})`
                                : `Gửi tất cả (${nonAdminTeacherAccounts.length})`}
                            </span>
                          </>
                        )}
                      </button>

                      <span className="w-px h-4 bg-emerald-300/80 shrink-0 mx-0.5" />

                      <button
                        type="button"
                        onClick={() => setShowThankYouComposer((v) => !v)}
                        className={`h-7 px-2.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 transition cursor-pointer whitespace-nowrap ${
                          showThankYouComposer
                            ? 'bg-emerald-700 border-emerald-700 text-white'
                            : 'bg-white hover:bg-emerald-50 border-emerald-300 text-emerald-900'
                        }`}
                        title="Mở khung thêm lời nhắn và gửi đồng loạt trên Gmail Web"
                      >
                        <Mail className="w-3.5 h-3.5" />
                        <span>Soạn Gmail Web</span>
                        {showThankYouComposer ? (
                          <ChevronUp className="w-3 h-3" />
                        ) : (
                          <ChevronDown className="w-3 h-3" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleCopyThankYouMessage()}
                        className="h-7 px-2.5 rounded-lg bg-white hover:bg-blue-50 border border-blue-200 text-blue-800 text-[11px] font-bold inline-flex items-center gap-1 transition cursor-pointer whitespace-nowrap"
                        title="Sao chép mẫu tin gửi nhóm Zalo / Facebook"
                      >
                        {copiedThankYouEmail === '__BROADCAST__' ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>
                          {copiedThankYouEmail === '__BROADCAST__' ? 'Đã chép' : 'Chép Zalo'}
                        </span>
                      </button>
                    </div>
                  </div>

                  {showThankYouComposer && (
                    <div className="rounded-xl bg-white border border-emerald-200 p-2.5 space-y-2 text-xs">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                        <div className="space-y-1.5">
                          <label className="block text-[11px] font-bold text-slate-700">
                            Lời nhắn thêm của thầy/cô (tuỳ chọn — sẽ chèn vào email):
                          </label>
                          <textarea
                            rows={2}
                            value={thankYouCustomNote}
                            onChange={(e) => setThankYouCustomNote(e.target.value)}
                            placeholder="Ví dụ: Cảm ơn thầy/cô đã là những người đầu tiên đồng hành cùng PE SmartPlan 2.0!"
                            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs text-slate-800 focus:outline-none focus:border-emerald-500 resize-y"
                          />
                          <div className="flex flex-wrap items-center gap-1.5">
                            {unsentThankYouAccounts.length > 0 && (
                              <a
                                href={buildGmailWebComposeUrl({
                                  to: unsentThankYouAccounts.map((a) => a.email).join(','),
                                  subject: buildThankYouSurveyPlainText(buildThankYouPayloadForAccount())
                                    .subject,
                                  body: buildThankYouSurveyPlainText(buildThankYouPayloadForAccount())
                                    .body
                                })}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={() => {
                                  markManyThankYouSent(unsentThankYouAccounts, 'gmail_web');
                                  setNoticeBanner({
                                    type: 'success',
                                    text: `Đã mở Gmail gửi đồng loạt cho ${unsentThankYouAccounts.length} tài khoản CHƯA GỬI và đánh dấu đã gửi!`
                                  });
                                }}
                                className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold inline-flex items-center gap-1 transition"
                              >
                                <Mail className="w-3 h-3" />
                                <span>Mở Gmail nhóm Chưa gửi ({unsentThankYouAccounts.length})</span>
                              </a>
                            )}
                            <a
                              href={buildGmailWebComposeUrl({
                                to: nonAdminTeacherAccounts.map((a) => a.email).join(','),
                                subject: buildThankYouSurveyPlainText(buildThankYouPayloadForAccount())
                                  .subject,
                                body: buildThankYouSurveyPlainText(buildThankYouPayloadForAccount())
                                  .body
                              })}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={() => {
                                markManyThankYouSent(nonAdminTeacherAccounts, 'gmail_web');
                                setNoticeBanner({
                                  type: 'success',
                                  text: `Đã mở Gmail soạn chung cho toàn bộ ${nonAdminTeacherAccounts.length} tài khoản và đánh dấu đã gửi!`
                                });
                              }}
                              className="px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-800 text-[11px] font-bold inline-flex items-center gap-1 transition"
                            >
                              <Mail className="w-3 h-3" />
                              <span>Mở Gmail tất cả ({nonAdminTeacherAccounts.length})</span>
                            </a>
                            <a
                              href={buildGmailSearchUrl(
                                `from:(${nonAdminTeacherAccounts.map((a) => a.email).join(' OR ')})`
                              )}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-2.5 py-1 rounded-lg bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-900 text-[11px] font-bold inline-flex items-center gap-1 transition"
                            >
                              <Inbox className="w-3 h-3" />
                              <span>Xem mail phản hồi</span>
                            </a>
                            {unsentThankYouAccounts.length > 0 && (
                              <button
                                type="button"
                                onClick={() => {
                                  markManyThankYouSent(unsentThankYouAccounts, 'manual');
                                  setNoticeBanner({
                                    type: 'success',
                                    text: `Đã đánh dấu toàn bộ ${nonAdminTeacherAccounts.length} tài khoản là ĐÃ GỬI thư cảm ơn.`
                                  });
                                }}
                                className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold transition cursor-pointer"
                              >
                                Đánh dấu tất cả đã gửi
                              </button>
                            )}
                            {sentThankYouAccounts.length > 0 && (
                              <button
                                type="button"
                                disabled={Boolean(bulkSendProgress)}
                                onClick={() => handleBulkSendThankYou('all')}
                                className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold transition cursor-pointer disabled:opacity-50"
                              >
                                Gửi lại tất cả ({nonAdminTeacherAccounts.length})
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="rounded-lg bg-slate-50 border border-slate-200 p-2 space-y-1 text-[11px] text-slate-700">
                          <p className="font-extrabold text-slate-900 flex items-center gap-1">
                            <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />
                            <span>Nội dung tự động &amp; Link công khai trong thư:</span>
                          </p>
                          <ul className="space-y-0.5 list-disc pl-4 text-slate-600 leading-snug">
                            <li>Cảm ơn Quý thầy/cô đã trải nghiệm <strong>PE SmartPlan 2.0</strong>.</li>
                            <li>
                              4 câu hỏi khảo sát + nút mở thẳng <strong>Tab Góp Ý &amp; Tặng Sao</strong>:{' '}
                              <span className="text-blue-700 font-semibold break-all">
                                {getFeedbackSurveyUrl(appBaseUrl)}
                              </span>
                            </li>
                          </ul>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Compact 1-Row Filter Tabs + Bulk Selection + Search */}
              <div className="px-3.5 py-2 flex items-center justify-between gap-2 border-b border-slate-200/80 shrink-0 bg-white">
                <div className="flex items-center gap-1 overflow-x-auto pb-0.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => setModalFilter('all')}
                    className={`h-7 px-2 rounded-lg text-[11px] font-bold transition cursor-pointer whitespace-nowrap shrink-0 ${
                      modalFilter === 'all'
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-50 border border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    Tất cả ({stats?.totalLoggedInAccounts || 0})
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalFilter('unsent_mail')}
                    className={`h-7 px-2 rounded-lg text-[11px] font-bold transition cursor-pointer inline-flex items-center gap-1 whitespace-nowrap shrink-0 ${
                      modalFilter === 'unsent_mail'
                        ? 'bg-amber-600 text-white'
                        : 'bg-white border border-amber-200 text-amber-800 hover:bg-amber-50'
                    }`}
                  >
                    <MailWarning className="w-3 h-3" />
                    <span>Chưa gửi ({unsentThankYouAccounts.length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalFilter('sent_mail')}
                    className={`h-7 px-2 rounded-lg text-[11px] font-bold transition cursor-pointer inline-flex items-center gap-1 whitespace-nowrap shrink-0 ${
                      modalFilter === 'sent_mail'
                        ? 'bg-emerald-600 text-white'
                        : 'bg-white border border-emerald-200 text-emerald-800 hover:bg-emerald-50'
                    }`}
                  >
                    <MailCheck className="w-3 h-3" />
                    <span>Đã gửi ({sentThankYouAccounts.length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalFilter('replied_mail')}
                    className={`h-7 px-2 rounded-lg text-[11px] font-bold transition cursor-pointer inline-flex items-center gap-1 whitespace-nowrap shrink-0 ${
                      modalFilter === 'replied_mail'
                        ? 'bg-sky-600 text-white'
                        : 'bg-white border border-sky-200 text-sky-800 hover:bg-sky-50'
                    }`}
                  >
                    <Inbox className="w-3 h-3" />
                    <span>Phản hồi ({repliedAccounts.length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalFilter('invalid_email')}
                    className={`h-7 px-2 rounded-lg text-[11px] font-bold transition cursor-pointer inline-flex items-center gap-1 whitespace-nowrap shrink-0 ${
                      modalFilter === 'invalid_email'
                        ? 'bg-rose-600 text-white'
                        : problematicEmailAccounts.length > 0
                        ? 'bg-rose-50 border border-rose-300 text-rose-800 hover:bg-rose-100'
                        : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <ShieldAlert className="w-3 h-3" />
                    <span>Lỗi/ảo ({problematicEmailAccounts.length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalFilter('mobile')}
                    className={`h-7 px-2 rounded-lg text-[11px] font-bold transition cursor-pointer inline-flex items-center gap-1 whitespace-nowrap shrink-0 ${
                      modalFilter === 'mobile'
                        ? 'bg-blue-600 text-white'
                        : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <Smartphone className="w-3 h-3" />
                    <span>ĐT ({mobileAccountsCount})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalFilter('low_quota')}
                    className={`h-7 px-2 rounded-lg text-[11px] font-bold transition cursor-pointer inline-flex items-center gap-1 whitespace-nowrap shrink-0 ${
                      modalFilter === 'low_quota'
                        ? 'bg-rose-600 text-white'
                        : 'bg-white border border-slate-200 text-rose-700 hover:bg-rose-50'
                    }`}
                  >
                    <AlertTriangle className="w-3 h-3" />
                    <span>Sắp/Hết ({lowQuotaAccountsCount})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalFilter('today')}
                    className={`h-7 px-2 rounded-lg text-[11px] font-bold transition cursor-pointer whitespace-nowrap shrink-0 ${
                      modalFilter === 'today'
                        ? 'bg-teal-600 text-white'
                        : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    Hôm nay ({stats?.loggedInTodayCount || 0})
                  </button>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {nonAdminTeacherAccounts.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        if (selectedBulkEmails.length > 0) {
                          setSelectedBulkEmails([]);
                        } else {
                          const targetList =
                            unsentThankYouAccounts.length > 0
                              ? unsentThankYouAccounts
                              : nonAdminTeacherAccounts;
                          setSelectedBulkEmails(
                            targetList.map((a) => a.email.trim().toLowerCase())
                          );
                        }
                      }}
                      className="h-7 px-2 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[11px] font-bold text-slate-700 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                    >
                      {selectedBulkEmails.length > 0 ? (
                        <>
                          <CheckSquare className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Bỏ chọn ({selectedBulkEmails.length})</span>
                        </>
                      ) : (
                        <>
                          <Square className="w-3.5 h-3.5 text-slate-400" />
                          <span>
                            {unsentThankYouAccounts.length > 0
                              ? `Chọn ${unsentThankYouAccounts.length}`
                              : 'Chọn tất cả'}
                          </span>
                        </>
                      )}
                    </button>
                  )}
                  <div className="relative w-[150px] sm:w-[190px]">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Tìm tên, email..."
                      className="w-full h-7 pl-7 pr-2 rounded-lg border border-slate-200 bg-white text-[11px] text-slate-800 focus:outline-none focus:border-indigo-400"
                    />
                  </div>
                </div>
              </div>

              {/* Accounts List */}
              <div className="p-3.5 space-y-2.5">
                {modalAccounts.length === 0 ? (
                  <div className="py-10 text-center text-slate-500 text-sm">
                    {searchQuery.trim()
                      ? 'Không tìm thấy tài khoản nào khớp từ khóa.'
                      : modalFilter === 'unsent_mail'
                      ? 'Tuyệt vời! Tất cả tài khoản thầy/cô đều đã được gửi thư cảm ơn.'
                      : modalFilter === 'sent_mail'
                      ? 'Chưa có tài khoản nào được đánh dấu đã gửi thư. Hãy bấm "Kiểm tra Gmail" để đồng bộ thư đã gửi hoặc gửi thư ngay.'
                      : modalFilter === 'replied_mail'
                      ? 'Chưa ghi nhận phản hồi email hoặc góp ý Tab 8 nào. Hãy bấm "Kiểm tra Gmail (Đã gửi & Phản hồi)" để quét hộp thư đến.'
                      : modalFilter === 'invalid_email'
                      ? 'Chưa phát hiện email nào bị lỗi, không tồn tại hoặc nghi ảo. Bấm "Kiểm tra Email tồn tại (DNS & Bounce)" ở phía trên để quét lại toàn bộ.'
                      : modalFilter === 'mobile'
                      ? 'Chưa ghi nhận tài khoản nào đăng nhập bằng điện thoại trong dữ liệu đã đồng bộ.'
                      : modalFilter === 'low_quota'
                      ? 'Hiện chưa có tài khoản miễn phí nào sắp hết hoặc đã hết 4 tuần trải nghiệm.'
                      : modalFilter === 'today'
                      ? 'Chưa có tài khoản nào đăng nhập trong ngày hôm nay.'
                      : 'Chưa ghi nhận tài khoản nào đăng nhập.'}
                  </div>
                ) : (
                  modalAccounts.map((acc) => {
                    const tabLabel = TAB_DISPLAY_LABELS[acc.activeTab] || '';
                    const lowerEmail = acc.email.trim().toLowerCase();
                    const extraGranted = getEffectiveExtraForEmail(lowerEmail);
                    const effectiveFreeLimit = (acc.freeWeeksLimit || 4) + extraGranted;
                    const isUnlimited = acc.role === 'admin' || acc.planTier === 'paid';
                    const effectiveRemaining = isUnlimited
                      ? effectiveFreeLimit
                      : Math.max(0, effectiveFreeLimit - acc.usedFreeWeeksCount);
                    const isExhausted = !isUnlimited && effectiveRemaining <= 0;
                    const isLow = !isUnlimited && effectiveRemaining === 1;
                    const quotaInquirySentAt = quotaInquirySentByEmail[lowerEmail];
                    const plainNotice = buildFreeQuotaNoticePlainText({
                      ...buildAccountNoticePayload(acc),
                      freeWeeksLimit: effectiveFreeLimit,
                      remainingFreeWeeks: effectiveRemaining
                    });
                    const gmailComposeHref = buildGmailWebComposeUrl({
                      to: acc.email,
                      subject: plainNotice.subject,
                      body: plainNotice.body
                    });
                    const plainThankYou = buildThankYouSurveyPlainText(
                      buildThankYouPayloadForAccount(acc)
                    );
                    const thankYouGmailHref = buildGmailWebComposeUrl({
                      to: acc.email,
                      subject: plainThankYou.subject,
                      body: plainThankYou.body
                    });
                    const mailRec = mailRecords[lowerEmail];
                    const hasSentThankYou = Boolean(mailRec?.sent);
                    const hasMailReply = Boolean(mailRec?.hasReplied);
                    const tabFeedbackMatch = feedbackByEmail[lowerEmail];
                    const isSelectedForBulk = selectedBulkEmails.includes(lowerEmail);
                    const gmailThreadSearchHref = buildGmailSearchUrl(acc.email);
                    const emailCheck = getEffectiveEmailVerification(acc.email);
                    const isEmailProblematic =
                      acc.role !== 'admin' && isProblematicEmailStatus(emailCheck.status);
                    const isEmailDnsVerified =
                      acc.role !== 'admin' &&
                      emailCheck.status === 'valid' &&
                      emailCheck.source === 'dns_mx';
                    const isCheckingThisEmail = verifyingSingleEmail === lowerEmail;
                    const isDevicesOpen =
                      expandedCardDevices[lowerEmail] !== undefined
                        ? expandedCardDevices[lowerEmail]
                        : layoutPrefs.expandAllCards;
                    const isActionsOpen =
                      expandedCardActions[lowerEmail] !== undefined
                        ? expandedCardActions[lowerEmail]
                        : layoutPrefs.expandAllCards;

                    return (
                      <div
                        key={acc.email}
                        className={`rounded-xl border p-2.5 space-y-2 bg-white ${
                          isSelectedForBulk
                            ? 'border-emerald-400 ring-2 ring-emerald-200/70 bg-emerald-50/15'
                            : isEmailProblematic
                            ? 'border-rose-300 bg-rose-50/25'
                            : isExhausted
                            ? 'border-rose-300 bg-rose-50/20'
                            : isLow
                            ? 'border-amber-300 bg-amber-50/20'
                            : 'border-slate-200'
                        }`}
                      >
                        {/* Top Identity Row */}
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-1.5">
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              {acc.role !== 'admin' && (
                                <button
                                  type="button"
                                  onClick={() => toggleSelectForBulk(acc.email)}
                                  title="Chọn tài khoản này để gửi thư đồng loạt"
                                  className="text-slate-400 hover:text-emerald-600 transition cursor-pointer shrink-0"
                                >
                                  {isSelectedForBulk ? (
                                    <CheckSquare className="w-4 h-4 text-emerald-600" />
                                  ) : (
                                    <Square className="w-4 h-4" />
                                  )}
                                </button>
                              )}
                              <span
                                className={`w-2 h-2 rounded-full shrink-0 ${
                                  acc.isOnline ? 'bg-emerald-500' : 'bg-slate-300'
                                }`}
                              />
                              <span className="text-sm font-extrabold text-slate-900 truncate">
                                {acc.fullName}
                              </span>
                              {acc.role === 'admin' && (
                                <span className="px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-800 text-[10px] font-bold">
                                  Quản trị
                                </span>
                              )}
                              {acc.planTier === 'paid' && acc.role !== 'admin' && (
                                <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                                  Bản quyền
                                </span>
                              )}
                              {acc.isOnline && (
                                <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                                  Đang trực tuyến
                                </span>
                              )}
                              {acc.role !== 'admin' &&
                                (hasSentThankYou ? (
                                  <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-200 text-[10px] font-bold inline-flex items-center gap-1">
                                    <MailCheck className="w-3 h-3" />
                                    <span>
                                      Đã gửi thư
                                      {mailRec?.sentAt
                                        ? ` (${formatShortViDateTime(mailRec.sentAt)})`
                                        : ''}
                                    </span>
                                  </span>
                                ) : (
                                  <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 border border-amber-200 text-[10px] font-bold inline-flex items-center gap-1">
                                    <MailWarning className="w-3 h-3" />
                                    <span>Chưa gửi thư</span>
                                  </span>
                                ))}
                              {acc.role !== 'admin' && hasMailReply && (
                                <span className="px-1.5 py-0.5 rounded bg-sky-100 text-sky-900 border border-sky-200 text-[10px] font-bold inline-flex items-center gap-1">
                                  <Inbox className="w-3 h-3" />
                                  <span>
                                    Đã phản hồi ({mailRec?.replyCount || 1})
                                  </span>
                                </span>
                              )}
                              {acc.role !== 'admin' &&
                                !hasMailReply &&
                                Boolean(mailRec?.checkedAt) && (
                                  <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-semibold">
                                    Chưa phản hồi
                                  </span>
                                )}
                              {acc.role !== 'admin' && tabFeedbackMatch && (
                                <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-200 text-[10px] font-bold inline-flex items-center gap-1">
                                  <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
                                  <span>
                                    Góp ý ({tabFeedbackMatch.averageRating.toFixed(1)}⭐)
                                  </span>
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <p className="text-xs text-slate-700 font-medium truncate">
                                {acc.email}
                              </p>
                              {acc.role !== 'admin' && (
                                <>
                                  {isEmailDnsVerified && (
                                    <span
                                      title={emailCheck.reason}
                                      className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-bold inline-flex items-center gap-1"
                                    >
                                      <CheckCircle2 className="w-3 h-3 shrink-0" />
                                      <span>MX hợp lệ</span>
                                    </span>
                                  )}
                                  {isEmailProblematic && (
                                    <span
                                      title={emailCheck.reason}
                                      className={`px-1.5 py-0.5 rounded border text-[10px] font-extrabold inline-flex items-center gap-1 ${
                                        emailCheck.status === 'bounced_nonexistent' ||
                                        emailCheck.status === 'no_mx' ||
                                        emailCheck.status === 'invalid_syntax' ||
                                        emailCheck.status === 'disposable'
                                          ? 'bg-rose-100 text-rose-800 border-rose-300'
                                          : 'bg-amber-100 text-amber-900 border-amber-300'
                                      }`}
                                    >
                                      {emailCheck.status === 'bounced_nonexistent' ||
                                      emailCheck.status === 'no_mx' ||
                                      emailCheck.status === 'invalid_syntax' ? (
                                        <XCircle className="w-3 h-3 shrink-0" />
                                      ) : (
                                        <ShieldAlert className="w-3 h-3 shrink-0" />
                                      )}
                                      <span>{emailCheck.label}</span>
                                    </span>
                                  )}
                                  <button
                                    type="button"
                                    disabled={isCheckingThisEmail}
                                    onClick={() => handleVerifySingleEmail(acc.email)}
                                    title="Kiểm tra máy chủ nhận thư (DNS MX) cho email này"
                                    className="px-1.5 py-0.5 rounded bg-slate-100 hover:bg-indigo-100 text-slate-600 hover:text-indigo-800 text-[10px] font-bold inline-flex items-center gap-1 transition cursor-pointer disabled:opacity-50"
                                  >
                                    {isCheckingThisEmail ? (
                                      <Loader2 className="w-2.5 h-2.5 animate-spin" />
                                    ) : (
                                      <ShieldCheck className="w-2.5 h-2.5" />
                                    )}
                                    <span>{isEmailDnsVerified || isEmailProblematic ? 'Quét lại' : 'Kiểm tra email'}</span>
                                  </button>
                                </>
                              )}
                              {acc.schoolName && (
                                <span className="text-[11px] text-slate-500 truncate">
                                  · {acc.schoolName}
                                </span>
                              )}
                            </div>
                            {isEmailProblematic && (
                              <p className="text-[10.5px] font-semibold text-rose-700 bg-rose-50/90 border border-rose-200 rounded-md px-2 py-1 mt-1 leading-snug">
                                ⚠️ {emailCheck.reason}
                                {emailCheck.suggestedEmail
                                  ? ` (Gợi ý đúng: ${emailCheck.suggestedEmail})`
                                  : ''}
                              </p>
                            )}
                          </div>

                          <div className="flex sm:flex-col items-center sm:items-end justify-between gap-1 text-[10.5px] text-slate-500 shrink-0">
                            <div className="flex items-center gap-1 tabular-nums">
                              <Clock className="w-3 h-3" />
                              <span>
                                {acc.isOnline
                                  ? `Đang hoạt động${tabLabel ? ` · ${tabLabel}` : ''}`
                                  : `${formatLoginDateTimeVi(acc.lastSeenAt, stats?.serverTime)} (${formatRelativeTimeVi(
                                      acc.lastSeenAt,
                                      stats?.serverTime
                                    )})`}
                              </span>
                            </div>
                            {acc.host && (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-sky-50 text-sky-800 border border-sky-200 text-[10px] font-semibold">
                                <Globe className="w-2.5 h-2.5" />
                                <span>{acc.host}</span>
                              </span>
                            )}
                          </div>
                        </div>

                        {/* 4 Key Metrics Row: Compact Logins · Creates · Downloads · 4-Week Quota */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-[11px]">
                          <div className="rounded-lg bg-slate-50 border border-slate-200/80 px-2 py-1">
                            <div className="flex items-center gap-1 text-[10px] font-bold text-slate-500">
                              <LogIn className="w-3 h-3 text-blue-600 shrink-0" />
                              <span>Đăng nhập</span>
                            </div>
                            <p className="font-extrabold text-slate-900 tabular-nums">
                              {acc.loginCount} lần{' '}
                              <span className="text-[10px] font-semibold text-slate-500">
                                ({acc.deviceBreakdown.length || 1} TB)
                              </span>
                            </p>
                          </div>

                          <div className="rounded-lg bg-indigo-50/70 border border-indigo-200/80 px-2 py-1">
                            <div className="flex items-center gap-1 text-[10px] font-bold text-indigo-700">
                              <BookOpen className="w-3 h-3 shrink-0" />
                              <span>Lượt tạo GA</span>
                            </div>
                            <p className="font-extrabold text-indigo-900 tabular-nums truncate">
                              {acc.createCount} lượt
                              {acc.createdWeeks.length > 0 && (
                                <span className="text-[10px] font-semibold text-indigo-700 ml-1">
                                  ({acc.createdWeeks.map((w) => `T${w}`).join(', ')})
                                </span>
                              )}
                            </p>
                          </div>

                          <div className="rounded-lg bg-emerald-50/70 border border-emerald-200/80 px-2 py-1">
                            <div className="flex items-center gap-1 text-[10px] font-bold text-emerald-700">
                              <Download className="w-3 h-3 shrink-0" />
                              <span>Lượt tải về</span>
                            </div>
                            <p className="font-extrabold text-emerald-900 tabular-nums truncate">
                              {acc.downloadCount} lượt
                              {acc.downloadedWeeks.length > 0 && (
                                <span className="text-[10px] font-semibold text-emerald-700 ml-1">
                                  ({acc.downloadedWeeks.map((w) => `T${w}`).join(', ')})
                                </span>
                              )}
                            </p>
                          </div>

                          <div
                            className={`rounded-lg border px-2 py-1 ${
                              isUnlimited
                                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                                : isExhausted
                                ? 'bg-rose-50 border-rose-300 text-rose-900'
                                : isLow
                                ? 'bg-amber-50 border-amber-300 text-amber-900'
                                : 'bg-blue-50/70 border-blue-200 text-blue-950'
                            }`}
                          >
                            <div className="text-[10px] font-bold opacity-80 truncate">
                              Giới hạn {effectiveFreeLimit} tuần MP
                              {extraGranted > 0 ? ` (+${extraGranted})` : ''}
                            </div>
                            <p className="font-extrabold tabular-nums">
                              {isUnlimited
                                ? 'Không giới hạn'
                                : isExhausted
                                ? `Hết lượt (0/${effectiveFreeLimit})`
                                : `Còn ${effectiveRemaining}/${effectiveFreeLimit} lượt`}
                            </p>
                          </div>
                        </div>

                        {/* Incoming Teacher Reply Preview (Always visible when detected) */}
                        {acc.role !== 'admin' && hasMailReply && (
                          <div className="rounded-lg bg-sky-50/90 border border-sky-200 px-2.5 py-1.5 flex flex-wrap items-start justify-between gap-2 text-[11px]">
                            <div className="min-w-0 flex-1 space-y-0.5">
                              <p className="font-extrabold text-sky-950 flex items-center gap-1.5 flex-wrap">
                                <Inbox className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                                <span>
                                  Thầy/cô đã phản hồi
                                  {mailRec?.lastReplyAt
                                    ? ` lúc ${formatShortViDateTime(mailRec.lastReplyAt)}`
                                    : ''}
                                </span>
                                {mailRec?.lastReplySubject && (
                                  <span className="font-semibold text-slate-700 truncate">
                                    — {mailRec.lastReplySubject}
                                  </span>
                                )}
                              </p>
                              {mailRec?.lastReplySnippet && (
                                <p className="text-slate-600 line-clamp-1">
                                  “{mailRec.lastReplySnippet}”
                                </p>
                              )}
                            </div>
                            <a
                              href={gmailThreadSearchHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-2 py-0.5 rounded-md bg-sky-600 hover:bg-sky-700 text-white text-[10.5px] font-bold inline-flex items-center gap-1 shrink-0 transition"
                            >
                              <ExternalLink className="w-3 h-3" />
                              <span>Đọc Gmail</span>
                            </a>
                          </div>
                        )}

                        {/* SINGLE NEAT SCIENTIFIC ACTION ROW + COLLAPSIBLE TOGGLES */}
                        {(acc.role !== 'admin' || acc.deviceBreakdown.length > 0) && (
                          <div className="flex items-center justify-between gap-1.5 pt-1.5 border-t border-slate-100">
                            {/* Left: Primary 1-Click Actions in 1 Tidy Horizontal Row */}
                            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 min-w-0">
                              {acc.role !== 'admin' ? (
                                <>
                                  {/* B1: Quick Quota Notice */}
                                  <button
                                    type="button"
                                    disabled={sendingNoticeEmail === acc.email}
                                    onClick={() => handleSendQuotaNoticeViaGmail(acc)}
                                    title={
                                      isExhausted
                                        ? 'Bước 1: Gửi mail báo hết lượt & hỏi thăm nhu cầu gia hạn'
                                        : `Bước 1: Gửi mail báo còn ${effectiveRemaining}/${effectiveFreeLimit} lượt & hỏi thăm trải nghiệm`
                                    }
                                    className={`h-7 px-2.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 transition cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0 ${
                                      isExhausted
                                        ? 'bg-rose-600 hover:bg-rose-700 text-white'
                                        : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                                    }`}
                                  >
                                    {sendingNoticeEmail === acc.email ? (
                                      <Loader2 className="w-3 h-3 animate-spin" />
                                    ) : (
                                      <Send className="w-3 h-3" />
                                    )}
                                    <span>
                                      {isExhausted ? 'B1: Báo hết lượt' : `B1: Báo còn ${effectiveRemaining} lượt`}
                                    </span>
                                    {quotaInquirySentAt && (
                                      <Check className="w-3 h-3 text-emerald-200" />
                                    )}
                                  </button>

                                  {/* B2: Quick Reopen +4 Turns */}
                                  {acc.planTier !== 'paid' && (
                                    <button
                                      type="button"
                                      disabled={Boolean(reopeningQuotaKey)}
                                      onClick={() => handleReopenFreeQuota(acc, 4)}
                                      title="Bước 2: Mở lại +4 lượt tạo & tải miễn phí ngay"
                                      className="h-7 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-[11px] font-extrabold inline-flex items-center gap-1 transition cursor-pointer whitespace-nowrap shrink-0 shadow-2xs"
                                    >
                                      {reopeningQuotaKey === `${lowerEmail}_add_4` ? (
                                        <Loader2 className="w-3 h-3 animate-spin" />
                                      ) : (
                                        <Unlock className="w-3 h-3" />
                                      )}
                                      <span>
                                        B2: +4 lượt{extraGranted > 0 ? ` (đã +${extraGranted})` : ''}
                                      </span>
                                    </button>
                                  )}

                                  <span className="w-px h-4 bg-slate-200 shrink-0" />

                                  {/* B3: Quick Thank-You Mail */}
                                  <button
                                    type="button"
                                    disabled={
                                      sendingThankYouEmail === acc.email || Boolean(bulkSendProgress)
                                    }
                                    onClick={() => handleSendThankYouViaGmail(acc)}
                                    title="Gửi thư cảm ơn, khảo sát 4 câu hỏi & mời tặng sao qua Gmail"
                                    className={`h-7 px-2.5 rounded-lg disabled:opacity-50 text-[11px] font-bold inline-flex items-center gap-1 transition cursor-pointer whitespace-nowrap shrink-0 ${
                                      hasSentThankYou
                                        ? 'bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 text-emerald-800'
                                        : 'bg-teal-600 hover:bg-teal-700 text-white'
                                    }`}
                                  >
                                    {sendingThankYouEmail === acc.email ? (
                                      <Loader2 className="w-3 h-3 animate-spin" />
                                    ) : hasSentThankYou ? (
                                      <MailCheck className="w-3 h-3" />
                                    ) : (
                                      <Heart className="w-3 h-3" />
                                    )}
                                    <span>{hasSentThankYou ? 'Gửi lại Cảm ơn' : 'Gửi Cảm ơn'}</span>
                                  </button>

                                  {/* Quick Check Gmail Thread */}
                                  <a
                                    href={gmailThreadSearchHref}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    title="Mở lịch sử trao đổi email với thầy/cô này trên Gmail"
                                    className="h-7 px-2 rounded-lg bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-900 text-[11px] font-bold inline-flex items-center gap-1 transition whitespace-nowrap shrink-0"
                                  >
                                    <Inbox className="w-3 h-3 text-sky-600" />
                                    <span>Gmail</span>
                                  </a>
                                </>
                              ) : (
                                <span className="text-[11px] font-semibold text-slate-500">
                                  Tài khoản Quản trị hệ thống
                                </span>
                              )}
                            </div>

                            {/* Right: Clean Show / Hide Drawer Toggles */}
                            <div className="flex items-center gap-1 shrink-0">
                              {acc.deviceBreakdown.length > 0 && (
                                <button
                                  type="button"
                                  onClick={() => toggleCardDevices(lowerEmail)}
                                  title="Ẩn hoặc hiện danh sách chi tiết từng thiết bị đăng nhập"
                                  className={`h-7 px-2 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 transition cursor-pointer whitespace-nowrap ${
                                    isDevicesOpen
                                      ? 'bg-indigo-50 border-indigo-300 text-indigo-800'
                                      : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'
                                  }`}
                                >
                                  <Monitor className="w-3 h-3" />
                                  <span>Thiết bị ({acc.deviceBreakdown.length})</span>
                                  {isDevicesOpen ? (
                                    <ChevronUp className="w-3 h-3" />
                                  ) : (
                                    <ChevronDown className="w-3 h-3" />
                                  )}
                                </button>
                              )}

                              {acc.role !== 'admin' && (
                                <button
                                  type="button"
                                  onClick={() => toggleCardActions(lowerEmail)}
                                  title="Ẩn hoặc hiện đầy đủ các nút mở Gmail, chép Zalo, cấp/giảm lượt và đánh dấu thủ công"
                                  className={`h-7 px-2 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 transition cursor-pointer whitespace-nowrap ${
                                    isActionsOpen
                                      ? 'bg-slate-800 border-slate-800 text-white'
                                      : 'bg-white hover:bg-slate-100 border-slate-300 text-slate-700'
                                  }`}
                                >
                                  <SlidersHorizontal className="w-3 h-3" />
                                  <span>{isActionsOpen ? 'Thu gọn' : 'Thêm nút'}</span>
                                  {isActionsOpen ? (
                                    <ChevronUp className="w-3 h-3" />
                                  ) : (
                                    <ChevronDown className="w-3 h-3" />
                                  )}
                                </button>
                              )}
                            </div>
                          </div>
                        )}

                        {/* Collapsible Per-Device Breakdown */}
                        {acc.deviceBreakdown.length > 0 && isDevicesOpen && (
                          <div className="rounded-lg bg-slate-50/90 border border-slate-200/80 px-2.5 py-1.5 space-y-1">
                            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">
                              Chi tiết theo từng thiết bị đã đăng nhập
                            </p>
                            <div className="space-y-1">
                              {acc.deviceBreakdown.map((dev, idx) => (
                                <div
                                  key={`${dev.deviceType}_${dev.deviceLabel}_${idx}`}
                                  className="flex flex-wrap items-center justify-between gap-1.5 text-[11px] bg-white rounded-md px-2 py-1 border border-slate-100"
                                >
                                  <div className="flex items-center gap-1.5 min-w-0">
                                    {renderDeviceIcon(dev.deviceType, 'w-3.5 h-3.5')}
                                    <span className="font-bold text-slate-800 truncate">
                                      {dev.deviceLabel}
                                    </span>
                                    {dev.host && (
                                      <span className="text-[10px] text-slate-400 truncate">
                                        ({dev.host})
                                      </span>
                                    )}
                                  </div>
                                  <div className="flex items-center gap-2 text-[10.5px] font-bold tabular-nums shrink-0">
                                    <span className="text-blue-700">{dev.loginCount} lần ĐN</span>
                                    <span className="text-indigo-700">{dev.createCount} tạo</span>
                                    <span className="text-emerald-700">{dev.downloadCount} tải</span>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Collapsible Detailed Action Drawer (Organized cleanly into B1 · B2 · B3) */}
                        {acc.role !== 'admin' && isActionsOpen && (
                          <div className="rounded-lg bg-slate-50/90 border border-slate-200/80 p-2 space-y-1.5">
                            {/* Step 1: Quota Inquiry Sub-Row */}
                            <div className="flex flex-wrap items-center justify-between gap-1.5 bg-white rounded-md border border-slate-200/70 px-2 py-1.5">
                              <span className="text-[10.5px] text-slate-700 font-bold inline-flex items-center gap-1.5 flex-wrap">
                                <span>
                                  {isExhausted
                                    ? `B1 · Hết ${effectiveFreeLimit} tuần MP (hỏi thăm & gia hạn):`
                                    : `B1 · Báo lượt (còn ${effectiveRemaining}/${effectiveFreeLimit}) & hỏi thăm:`}
                                </span>
                                {quotaInquirySentAt && (
                                  <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-200 text-[9.5px] font-extrabold">
                                    Đã gửi ({formatShortViDateTime(quotaInquirySentAt)})
                                  </span>
                                )}
                              </span>
                              <div className="flex flex-wrap items-center gap-1">
                                <button
                                  type="button"
                                  disabled={sendingNoticeEmail === acc.email}
                                  onClick={() => handleSendQuotaNoticeViaGmail(acc)}
                                  className={`h-6 px-2 rounded-md text-[10.5px] font-bold inline-flex items-center gap-1 transition cursor-pointer disabled:opacity-50 ${
                                    isExhausted
                                      ? 'bg-rose-600 hover:bg-rose-700 text-white'
                                      : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                                  }`}
                                >
                                  {sendingNoticeEmail === acc.email ? (
                                    <Loader2 className="w-3 h-3 animate-spin" />
                                  ) : (
                                    <Send className="w-3 h-3" />
                                  )}
                                  <span>Gửi Gmail</span>
                                </button>
                                <a
                                  href={gmailComposeHref}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={() => markQuotaInquirySent(acc.email)}
                                  className="h-6 px-2 rounded-md bg-white hover:bg-slate-100 border border-slate-300 text-slate-800 text-[10.5px] font-bold inline-flex items-center gap-1 transition"
                                >
                                  <Mail className="w-3 h-3 text-blue-600" />
                                  <span>Mở Gmail</span>
                                </a>
                                <button
                                  type="button"
                                  onClick={() => handleCopyQuotaNotice(acc)}
                                  className="h-6 px-2 rounded-md bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-[10.5px] font-bold inline-flex items-center gap-1 transition cursor-pointer"
                                >
                                  {copiedNoticeEmail === acc.email ? (
                                    <Check className="w-3 h-3 text-emerald-600" />
                                  ) : (
                                    <Copy className="w-3 h-3" />
                                  )}
                                  <span>{copiedNoticeEmail === acc.email ? 'Đã chép' : 'Chép Zalo'}</span>
                                </button>
                              </div>
                            </div>

                            {/* Step 2: Grant / Reduce / Reset Extra Free Turns */}
                            {acc.planTier !== 'paid' && (
                              <div
                                className={`flex flex-wrap items-center justify-between gap-1.5 rounded-md border px-2 py-1.5 ${
                                  isExhausted
                                    ? 'bg-emerald-50/90 border-emerald-300'
                                    : 'bg-white border-teal-200/80'
                                }`}
                              >
                                <span className="text-[10.5px] font-extrabold text-emerald-950 inline-flex items-center gap-1 flex-wrap">
                                  <Gift className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                  <span>B2 · Cấp / điều chỉnh lượt:</span>
                                  {extraGranted > 0 && (
                                    <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-300 text-[9.5px] font-extrabold">
                                      Đã mở +{extraGranted}
                                    </span>
                                  )}
                                </span>
                                <div className="flex flex-wrap items-center gap-1">
                                  {[
                                    { weeks: 4, label: '+4 lượt', primary: true },
                                    { weeks: 2, label: '+2 lượt', primary: false },
                                    { weeks: 1, label: '+1 lượt', primary: false }
                                  ].map((opt) => {
                                    const busyKey = `${lowerEmail}_add_${opt.weeks}`;
                                    const isBusy = reopeningQuotaKey === busyKey;
                                    return (
                                      <button
                                        key={opt.weeks}
                                        type="button"
                                        disabled={Boolean(reopeningQuotaKey)}
                                        onClick={() => handleReopenFreeQuota(acc, opt.weeks)}
                                        className={`h-6 px-2 rounded-md text-[10.5px] font-extrabold inline-flex items-center gap-1 transition cursor-pointer disabled:opacity-50 ${
                                          opt.primary
                                            ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                                            : 'bg-white hover:bg-emerald-100 text-emerald-800 border border-emerald-300'
                                        }`}
                                      >
                                        {isBusy ? (
                                          <Loader2 className="w-3 h-3 animate-spin" />
                                        ) : opt.primary ? (
                                          <Unlock className="w-3 h-3" />
                                        ) : null}
                                        <span>{opt.label}</span>
                                      </button>
                                    );
                                  })}

                                  {extraGranted > 0 && (
                                    <>
                                      <span className="w-px h-4 bg-slate-200 mx-0.5" />
                                      <button
                                        type="button"
                                        disabled={Boolean(reopeningQuotaKey)}
                                        onClick={() =>
                                          handleAdjustExtraFreeQuota(acc, extraGranted - 1, '-1 lượt')
                                        }
                                        className="h-6 px-2 rounded-md bg-white hover:bg-amber-50 border border-amber-300 text-amber-900 text-[10.5px] font-extrabold inline-flex items-center gap-0.5 transition cursor-pointer disabled:opacity-50"
                                      >
                                        {reopeningQuotaKey ===
                                        `${lowerEmail}_set_${Math.max(0, extraGranted - 1)}` ? (
                                          <Loader2 className="w-3 h-3 animate-spin" />
                                        ) : (
                                          <Minus className="w-3 h-3" />
                                        )}
                                        <span>1</span>
                                      </button>
                                      {extraGranted >= 2 && (
                                        <button
                                          type="button"
                                          disabled={Boolean(reopeningQuotaKey)}
                                          onClick={() =>
                                            handleAdjustExtraFreeQuota(
                                              acc,
                                              Math.max(0, extraGranted - 4),
                                              '-4 lượt'
                                            )
                                          }
                                          className="h-6 px-2 rounded-md bg-white hover:bg-amber-50 border border-amber-300 text-amber-900 text-[10.5px] font-extrabold inline-flex items-center gap-0.5 transition cursor-pointer disabled:opacity-50"
                                        >
                                          {reopeningQuotaKey ===
                                          `${lowerEmail}_set_${Math.max(0, extraGranted - 4)}` ? (
                                            <Loader2 className="w-3 h-3 animate-spin" />
                                          ) : (
                                            <Minus className="w-3 h-3" />
                                          )}
                                          <span>{Math.min(4, extraGranted)}</span>
                                        </button>
                                      )}
                                      <button
                                        type="button"
                                        disabled={Boolean(reopeningQuotaKey)}
                                        onClick={() => handleAdjustExtraFreeQuota(acc, 0, 'Đặt về 0')}
                                        className="h-6 px-2 rounded-md bg-rose-50 hover:bg-rose-100 border border-rose-300 text-rose-800 text-[10.5px] font-extrabold inline-flex items-center gap-1 transition cursor-pointer disabled:opacity-50"
                                      >
                                        {reopeningQuotaKey === `${lowerEmail}_set_0` ? (
                                          <Loader2 className="w-3 h-3 animate-spin" />
                                        ) : (
                                          <RotateCcw className="w-3 h-3" />
                                        )}
                                        <span>Về 0</span>
                                      </button>
                                    </>
                                  )}
                                </div>
                              </div>
                            )}

                            {/* Step 3: Thank-You, Survey, Check Gmail & Manual Mark Sub-Row */}
                            <div className="flex flex-wrap items-center justify-between gap-1.5 bg-white rounded-md border border-emerald-200/80 px-2 py-1.5">
                              <span className="text-[10.5px] text-emerald-900 font-bold inline-flex items-center gap-1.5 flex-wrap">
                                <Heart className="w-3 h-3 text-rose-500 fill-rose-500 shrink-0" />
                                <span>
                                  {hasSentThankYou
                                    ? `B3 · Đã gửi cảm ơn${
                                        mailRec?.sentAt
                                          ? ` (${formatShortViDateTime(mailRec.sentAt)})`
                                          : ''
                                      }`
                                    : 'B3 · Thư cảm ơn & khảo sát:'}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => toggleThankYouSentManual(acc)}
                                  className="underline text-[10px] font-bold text-slate-500 hover:text-emerald-700 cursor-pointer"
                                >
                                  {hasSentThankYou ? 'Đặt lại chưa gửi' : 'Đánh dấu đã gửi'}
                                </button>
                              </span>
                              <div className="flex flex-wrap items-center gap-1">
                                <button
                                  type="button"
                                  disabled={
                                    sendingThankYouEmail === acc.email || Boolean(bulkSendProgress)
                                  }
                                  onClick={() => handleSendThankYouViaGmail(acc)}
                                  className="h-6 px-2 rounded-md bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-[10.5px] font-bold inline-flex items-center gap-1 transition cursor-pointer"
                                >
                                  {sendingThankYouEmail === acc.email ? (
                                    <Loader2 className="w-3 h-3 animate-spin" />
                                  ) : (
                                    <Send className="w-3 h-3" />
                                  )}
                                  <span>{hasSentThankYou ? 'Gửi lại' : 'Gửi Cảm ơn'}</span>
                                </button>
                                <a
                                  href={thankYouGmailHref}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={() => {
                                    markThankYouSent(
                                      acc.email,
                                      'gmail_web',
                                      Date.now(),
                                      plainThankYou.subject
                                    );
                                    setNoticeBanner({
                                      type: 'success',
                                      text: `Đã mở Gmail soạn thư cảm ơn cho ${acc.fullName} (${acc.email}) và đánh dấu đã gửi!`
                                    });
                                  }}
                                  className="h-6 px-2 rounded-md bg-white hover:bg-emerald-50 border border-emerald-300 text-emerald-900 text-[10.5px] font-bold inline-flex items-center gap-1 transition"
                                >
                                  <Mail className="w-3 h-3 text-emerald-600" />
                                  <span>Mở Gmail</span>
                                </a>
                                <a
                                  href={gmailThreadSearchHref}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="h-6 px-2 rounded-md bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-900 text-[10.5px] font-bold inline-flex items-center gap-1 transition"
                                >
                                  <Inbox className="w-3 h-3 text-sky-600" />
                                  <span>Kiểm tra Gmail</span>
                                </a>
                                <button
                                  type="button"
                                  onClick={() => handleCopyThankYouMessage(acc)}
                                  className="h-6 px-2 rounded-md bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 text-[10.5px] font-bold inline-flex items-center gap-1 transition cursor-pointer"
                                >
                                  {copiedThankYouEmail === acc.email ? (
                                    <Check className="w-3 h-3 text-emerald-600" />
                                  ) : (
                                    <Copy className="w-3 h-3" />
                                  )}
                                  <span>
                                    {copiedThankYouEmail === acc.email ? 'Đã chép' : 'Chép tin'}
                                  </span>
                                </button>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};
