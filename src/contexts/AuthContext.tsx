import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import {
  isLocalSessionToken,
  localRegister,
  localLogin,
  localGetMe,
  localLogout,
  localFindAccount,
  localRequestPasswordReset,
  localResetPassword,
  localChangePassword,
  localGetRegistrationNotifications,
  localMarkNotificationSent,
  localConfirmRegistrationNotification,
  localPullWorkspace,
  localPushWorkspace,
  localPasswordlessAuth,
  localRedeemLicenseKey,
  localConsumeWeekDownload,
  localAdminGetSubscriptions,
  localAdminCreateLicenseKey,
  localAdminExtendUser
} from '../utils/localAuthFallback';
import type { PlanTier, SubscriptionPlanId } from '../utils/subscriptionPlans';
import {
  EMPTY_USER_ACCOUNT_GRANT,
  UserAccountGrantRecord,
  getCachedUserAccountGrant,
  loadCachedAppConfig,
  subscribeUserAccountGrant
} from '../services/appConfigService';
import { safeLocalStorageSet } from '../utils/db';
import { detectClientDeviceInfo, ClientDeviceType } from '../utils/deviceInfo';
import {
  pushCloudUsageEvent,
  fetchAdminCloudUsageEvents,
  aggregateCloudEvents,
  isDownloadAction,
  computeRemainingFreeWeeks,
  syncPendingAndLocalHistoryToCloud,
  markLocalHistoryIdSynced,
  type CloudDeviceUsageSummary
} from '../services/cloudActivityService';

import type { AppFeatureKey } from '../utils/featureAccess';

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  schoolName: string;
  role: 'teacher' | 'admin';
  authMethod?: 'google' | 'email_passwordless' | 'password';
  createdAt: number;
  lastLoginAt: number;
  registrationConfirmed?: boolean;
  confirmedAt?: number;
  trialStartedAt?: number;
  trialEndsAt?: number;
  paidUntil?: number;
  paidPlanId?: SubscriptionPlanId;
  paidPlanLabel?: string;
  weekDownloadQuota?: number;
  unlockedWeeks?: number[];
  unlockedFeatures?: AppFeatureKey[];
  extraFreeWeeks?: number;
  reopenGrantCount?: number;
  reopenNoticeAtMs?: number;
  reopenNoticeText?: string;
  planTier?: PlanTier;
  activeUntil?: number | null;
  daysRemaining?: number;
  hasFullAccess?: boolean;
  weeklyPaidCredits?: number;
  freeCreatedWeekCredits?: number;
  pendingBonusAfterRelogin?: number;
  createdWeeks?: number[];
  downloadedWeeks?: number[];
  downloadCount?: number;
  createCount?: number;
  loginCount?: number;
  lastDeviceLabel?: string;
  lastDeviceType?: ClientDeviceType;
  lastHost?: string;
  recentDevices?: string[];
  deviceBreakdown?: CloudDeviceUsageSummary[];
  freeWeeksLimit?: number;
  usedFreeWeeksCount?: number;
  remainingFreeWeeks?: number;
}

export type LessonActivityAction =
  | 'created'
  | 'downloaded_word'
  | 'downloaded_pdf'
  | 'downloaded_zip'
  | 'downloaded_paid_week'
  | 'downloaded_free_bonus'
  | 'downloaded_plan';

export interface LessonActivityRecord {
  id: string;
  userId?: string;
  email: string;
  fullName?: string;
  week: number;
  gradeLabel: string;
  title: string;
  source?: string;
  action: LessonActivityAction;
  createdAt: number;
  deviceLabel?: string;
  deviceType?: ClientDeviceType;
  host?: string;
  notifiedEmailSent?: boolean;
  notifiedEmailSentAt?: number;
}

export interface LicenseKeyRecord {
  code: string;
  planId: SubscriptionPlanId;
  planLabel: string;
  durationDays: number;
  priceVnd: number;
  targetEmail?: string;
  note?: string;
  createdAt: number;
  createdBy: string;
  redeemedAt?: number;
  redeemedByEmail?: string;
}

export interface RememberedAccount {
  email: string;
  fullName: string;
  schoolName: string;
  savedAt: number;
}

export interface RegistrationNotificationItem {
  id: string;
  userId: string;
  email: string;
  fullName: string;
  schoolName: string;
  notifyEmail: string;
  confirmationCode: string;
  registeredAt: number;
  emailSent: boolean;
  emailSentAt?: number;
  gmailMessageId?: string;
  sentByEmail?: string;
  confirmed: boolean;
  confirmedAt?: number;
  confirmedBy?: string;
}

export interface FoundAccountHint {
  email: string;
  maskedEmail: string;
  fullName: string;
  schoolName: string;
  createdAt: number;
}

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  isLoading: boolean;
  isSyncing: boolean;
  lastSyncedAt: number | null;
  rememberedAccounts: RememberedAccount[];
  removeRememberedAccount: (email: string) => void;
  login: (
    email: string,
    password: string,
    rememberMe?: boolean
  ) => Promise<{
    success: boolean;
    error?: string;
    user?: AuthUser;
    unlockedBonusAfterRelogin?: boolean;
  }>;
  register: (params: {
    email: string;
    password: string;
    fullName: string;
    schoolName: string;
    rememberMe?: boolean;
  }) => Promise<{
    success: boolean;
    error?: string;
    user?: AuthUser;
    registrationNotification?: RegistrationNotificationItem;
  }>;
  logout: () => Promise<void>;
  findAccount: (query: string) => Promise<{ success: boolean; accounts?: FoundAccountHint[]; error?: string }>;
  requestPasswordReset: (email: string) => Promise<{
    success: boolean;
    email?: string;
    maskedEmail?: string;
    fullName?: string;
    expiresAt?: number;
    recoveryCode?: string;
    notifyEmail?: string;
    error?: string;
  }>;
  resetPassword: (params: {
    email: string;
    code: string;
    newPassword: string;
  }) => Promise<{ success: boolean; error?: string; user?: AuthUser }>;
  changePassword: (params: {
    currentPassword: string;
    newPassword: string;
  }) => Promise<{ success: boolean; error?: string }>;
  getRegistrationNotifications: () => Promise<{
    success: boolean;
    notifyEmail?: string;
    isAdmin?: boolean;
    notifications?: RegistrationNotificationItem[];
    error?: string;
  }>;
  markNotificationSent: (
    id: string,
    payload: { gmailMessageId?: string; sentByEmail?: string }
  ) => Promise<{ success: boolean; notification?: RegistrationNotificationItem; error?: string }>;
  confirmRegistrationNotification: (
    id: string,
    confirmationCode?: string
  ) => Promise<{ success: boolean; notification?: RegistrationNotificationItem; error?: string }>;
  passwordlessSignIn: (params: {
    email: string;
    fullName?: string;
    schoolName?: string;
    provider: 'google' | 'email_passwordless';
    rememberMe?: boolean;
  }) => Promise<{
    success: boolean;
    isNewUser?: boolean;
    unlockedBonusAfterRelogin?: boolean;
    error?: string;
    user?: AuthUser;
    registrationNotification?: RegistrationNotificationItem;
  }>;
  redeemLicenseKey: (code: string) => Promise<{
    success: boolean;
    alreadyActivated?: boolean;
    planId?: SubscriptionPlanId;
    planLabel?: string;
    durationDays?: number;
    user?: AuthUser;
    error?: string;
  }>;
  consumeWeekDownload: (week: number, source?: string) => Promise<{
    success: boolean;
    allowed: boolean;
    alreadyUnlocked?: boolean;
    newlyLockedWeek?: number;
    user?: AuthUser;
    error?: string;
  }>;
  submitPaymentProof: (params: {
    planId: SubscriptionPlanId;
    scopeLabel: string;
    gradeLabel: string;
    amountVnd: number;
    transferNote: string;
    proofImageDataUrl: string;
    fullName?: string;
    schoolName?: string;
  }) => Promise<{ success: boolean; request?: PaymentProofRequest; error?: string }>;
  getMyPaymentRequests: () => Promise<{ success: boolean; requests?: PaymentProofRequest[]; error?: string }>;
  adminGetPaymentRequests: () => Promise<{ success: boolean; requests?: PaymentProofRequest[]; error?: string }>;
  adminApprovePaymentRequest: (
    id: string,
    originUrl?: string
  ) => Promise<{
    success: boolean;
    request?: PaymentProofRequest;
    key?: LicenseKeyRecord;
    activationLink?: string;
    user?: AuthUser;
    error?: string;
  }>;
  adminMarkPaymentRequestEmailed: (id: string) => Promise<{ success: boolean; error?: string }>;
  adminGetSubscriptions: () => Promise<{
    success: boolean;
    users?: AuthUser[];
    keys?: LicenseKeyRecord[];
    needsCloudAdminAuth?: boolean;
    error?: string;
  }>;
  adminCreateLicenseKey: (params: {
    planId: SubscriptionPlanId;
    targetEmail?: string;
    note?: string;
  }) => Promise<{ success: boolean; key?: LicenseKeyRecord; error?: string }>;
  adminExtendUser: (params: {
    email: string;
    durationDays: number;
  }) => Promise<{ success: boolean; user?: AuthUser; error?: string }>;
  getMyLessonHistory: () => Promise<{
    success: boolean;
    activities?: LessonActivityRecord[];
    error?: string;
  }>;
  adminGetLessonHistory: () => Promise<{
    success: boolean;
    activities?: LessonActivityRecord[];
    needsCloudAdminAuth?: boolean;
    error?: string;
  }>;
  adminMarkLessonHistoryEmailed: (id: string) => Promise<{ success: boolean; error?: string }>;
  recordCreatedWeek: (params: {
    week: number;
    gradeLabel: string;
    title: string;
    source?: string;
  }) => Promise<{
    success: boolean;
    activity?: LessonActivityRecord;
    user?: AuthUser;
    error?: string;
  }>;
  recordDownloadActivity: (params: {
    week: number;
    gradeLabel: string;
    title: string;
    source?: string;
    action?:
      | 'downloaded_word'
      | 'downloaded_pdf'
      | 'downloaded_zip'
      | 'downloaded_plan'
      | 'downloaded_paid_week'
      | 'downloaded_free_bonus';
  }) => Promise<{
    success: boolean;
    activity?: LessonActivityRecord;
    user?: AuthUser;
  }>;
  consumeWeeklyDownload: (params: {
    week: number;
    gradeLabel: string;
    title: string;
    source?: string;
  }) => Promise<{
    success: boolean;
    action?: LessonActivityAction;
    activity?: LessonActivityRecord;
    user?: AuthUser;
    error?: string;
  }>;
  refreshUser: () => Promise<void>;
  pullWorkspace: () => Promise<any | null>;
  pushWorkspace: (workspace: any) => Promise<boolean>;
}

export interface PaymentProofRequest {
  id: string;
  userId: string;
  email: string;
  fullName: string;
  schoolName: string;
  planId: SubscriptionPlanId;
  scopeLabel: string;
  gradeLabel: string;
  amountVnd: number;
  transferNote: string;
  proofImageDataUrl?: string;
  viewToken?: string;
  createdAt: number;
  status: 'pending' | 'approved';
  licenseCode?: string;
  activationLink?: string;
  approvedAt?: number;
  approvedBy?: string;
  activationEmailSent?: boolean;
  activationEmailSentAt?: number;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);
const TOKEN_STORAGE_KEY = 'gdtc_auth_token_v1';
const REMEMBERED_ACCOUNTS_KEY = 'gdtc_remembered_accounts_v1';
const LESSON_HISTORY_STORAGE_KEY = 'gdtc_lesson_activity_history_v1';
const USER_WEEKLY_STATE_KEY = 'gdtc_user_weekly_state_v1';

// In-memory mirrors prevent login failure in iOS Private Mode, strict mobile WebViews, or full localStorage
let inMemoryToken: string | null = null;
let inMemoryRemembered: RememberedAccount[] | null = null;

function readLocalLessonHistory(): LessonActivityRecord[] {
  try {
    const raw = localStorage.getItem(LESSON_HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalLessonHistory(records: LessonActivityRecord[]) {
  try {
    safeLocalStorageSet(LESSON_HISTORY_STORAGE_KEY, JSON.stringify(records.slice(0, 300)));
  } catch {}
}

interface LocalUserWeeklyMeta {
  createdWeeks: number[];
  downloadedWeeks: number[];
  weeklyPaidCredits: number;
  freeCreatedWeekCredits: number;
  pendingBonusAfterRelogin: number;
  downloadCount: number;
  createCount: number;
  lastDeviceLabel?: string;
  lastDeviceType?: ClientDeviceType;
  lastHost?: string;
  recentDevices?: string[];
}

function readLocalUserWeeklyMeta(email?: string | null): LocalUserWeeklyMeta {
  const empty: LocalUserWeeklyMeta = {
    createdWeeks: [],
    downloadedWeeks: [],
    weeklyPaidCredits: 0,
    freeCreatedWeekCredits: 0,
    pendingBonusAfterRelogin: 0,
    downloadCount: 0,
    createCount: 0,
    recentDevices: []
  };
  if (!email) return empty;
  try {
    const raw = localStorage.getItem(USER_WEEKLY_STATE_KEY);
    if (!raw) return empty;
    const map = JSON.parse(raw);
    const entry = map?.[email.toLowerCase()];
    if (!entry || typeof entry !== 'object') return empty;
    return {
      createdWeeks: Array.isArray(entry.createdWeeks) ? entry.createdWeeks : [],
      downloadedWeeks: Array.isArray(entry.downloadedWeeks) ? entry.downloadedWeeks : [],
      weeklyPaidCredits: Number(entry.weeklyPaidCredits) || 0,
      freeCreatedWeekCredits: Number(entry.freeCreatedWeekCredits) || 0,
      pendingBonusAfterRelogin: Number(entry.pendingBonusAfterRelogin) || 0,
      downloadCount: Number(entry.downloadCount) || 0,
      createCount: Number(entry.createCount) || 0,
      lastDeviceLabel: typeof entry.lastDeviceLabel === 'string' ? entry.lastDeviceLabel : undefined,
      lastDeviceType:
        entry.lastDeviceType === 'mobile' || entry.lastDeviceType === 'tablet' || entry.lastDeviceType === 'desktop'
          ? entry.lastDeviceType
          : undefined,
      lastHost: typeof entry.lastHost === 'string' ? entry.lastHost : undefined,
      recentDevices: Array.isArray(entry.recentDevices) ? entry.recentDevices : []
    };
  } catch {
    return empty;
  }
}

function saveLocalUserWeeklyMeta(email: string, meta: LocalUserWeeklyMeta) {
  try {
    const raw = localStorage.getItem(USER_WEEKLY_STATE_KEY);
    const map = raw ? JSON.parse(raw) : {};
    map[email.toLowerCase()] = meta;
    safeLocalStorageSet(USER_WEEKLY_STATE_KEY, JSON.stringify(map));
  } catch {}
}

function stampCurrentDeviceMeta(email: string): LocalUserWeeklyMeta {
  const device = detectClientDeviceInfo();
  const meta = readLocalUserWeeklyMeta(email);
  const recentDevices = [
    device.deviceLabel,
    ...(meta.recentDevices || []).filter((d) => d !== device.deviceLabel)
  ].slice(0, 5);
  const updated: LocalUserWeeklyMeta = {
    ...meta,
    lastDeviceLabel: device.deviceLabel,
    lastDeviceType: device.deviceType,
    lastHost: device.host,
    recentDevices
  };
  saveLocalUserWeeklyMeta(email, updated);
  return updated;
}

function logCloudLoginOncePerSession(u: AuthUser | null, force = false) {
  if (!u || !u.email) return;
  const key = `gdtc_cloud_login_logged_v1_${u.email.toLowerCase()}`;
  if (!force) {
    try {
      if (sessionStorage.getItem(key) === '1') return;
    } catch {}
  }
  try {
    sessionStorage.setItem(key, '1');
  } catch {}
  void pushCloudUsageEvent({
    eventType: 'login',
    email: u.email,
    fullName: u.fullName,
    schoolName: u.schoolName,
    planTier: u.planTier || 'trial',
    source: force ? 'auth_login' : 'session_resume'
  });
}

function enrichUserWithWeeklyMeta(u: AuthUser | null, stampDevice = false): AuthUser | null {
  if (!u) return null;
  const localMeta = stampDevice ? stampCurrentDeviceMeta(u.email) : readLocalUserWeeklyMeta(u.email);
  const emailLower = u.email.toLowerCase();
  const localHist = readLocalLessonHistory().filter((item) => item.email.toLowerCase() === emailLower);
  const histCreatedCount = localHist.filter((item) => item.action === 'created').length;
  const histDownloadCount = localHist.filter((item) => isDownloadAction(item.action)).length;
  const histCreatedWeeks = localHist
    .filter((item) => item.action === 'created' && item.week > 0)
    .map((item) => item.week);
  const histDownloadedWeeks = localHist
    .filter((item) => isDownloadAction(item.action) && item.week > 0)
    .map((item) => item.week);

  const createdWeeks = Array.from(
    new Set([...(u.createdWeeks || []), ...localMeta.createdWeeks, ...histCreatedWeeks])
  ).sort((a, b) => a - b);
  const downloadedWeeks = Array.from(
    new Set([...(u.downloadedWeeks || []), ...localMeta.downloadedWeeks, ...histDownloadedWeeks])
  ).sort((a, b) => a - b);

  const currentDevice = stampDevice ? detectClientDeviceInfo() : null;
  const lastDeviceLabel =
    u.lastDeviceLabel || localMeta.lastDeviceLabel || currentDevice?.deviceLabel || undefined;
  const lastDeviceType =
    u.lastDeviceType || localMeta.lastDeviceType || currentDevice?.deviceType || undefined;
  const lastHost = u.lastHost || localMeta.lastHost || currentDevice?.host || undefined;
  const recentDevices = Array.from(
    new Set([
      ...(u.recentDevices || []),
      ...(localMeta.recentDevices || []),
      ...(lastDeviceLabel ? [lastDeviceLabel] : [])
    ])
  ).slice(0, 5);

  return {
    ...u,
    createdWeeks,
    downloadedWeeks,
    downloadCount: Math.max(u.downloadCount || 0, localMeta.downloadCount || 0, histDownloadCount),
    createCount: Math.max(u.createCount || 0, localMeta.createCount || 0, histCreatedCount),
    lastDeviceLabel,
    lastDeviceType,
    lastHost,
    recentDevices,
    weeklyPaidCredits: u.weeklyPaidCredits ?? localMeta.weeklyPaidCredits,
    freeCreatedWeekCredits: u.freeCreatedWeekCredits ?? localMeta.freeCreatedWeekCredits,
    pendingBonusAfterRelogin: u.pendingBonusAfterRelogin ?? localMeta.pendingBonusAfterRelogin
  };
}

function sanitizeEmailInput(raw: string): string {
  return String(raw || '')
    .replace(/[\s\u200B-\u200D\uFEFF]+/g, '')
    .trim()
    .toLowerCase();
}

function readStoredToken(): string | null {
  try {
    const stored = localStorage.getItem(TOKEN_STORAGE_KEY) || sessionStorage.getItem(TOKEN_STORAGE_KEY);
    if (stored) {
      inMemoryToken = stored;
      return stored;
    }
  } catch {}
  return inMemoryToken;
}

function saveStoredToken(token: string, rememberMe: boolean) {
  inMemoryToken = token;
  try {
    if (rememberMe) {
      const savedLocal = safeLocalStorageSet(TOKEN_STORAGE_KEY, token);
      if (savedLocal) {
        try {
          sessionStorage.removeItem(TOKEN_STORAGE_KEY);
        } catch {}
      } else {
        try {
          sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
        } catch {}
      }
    } else {
      sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
      try {
        localStorage.removeItem(TOKEN_STORAGE_KEY);
      } catch {}
    }
  } catch {}
}

function clearStoredToken() {
  inMemoryToken = null;
  try {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    sessionStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {}
}

function readRememberedAccounts(): RememberedAccount[] {
  try {
    const raw = localStorage.getItem(REMEMBERED_ACCOUNTS_KEY);
    if (!raw) return inMemoryRemembered || [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return inMemoryRemembered || [];
  }
}

type BackendApiResult<T = any> =
  | { unavailable: true }
  | { unavailable: false; ok: boolean; status: number; data: T };

/**
 * Calls the Express backend API and distinguishes legitimate API JSON responses
 * (including 400/401/403/404/409/429 validation errors) from missing/unreachable
 * backend deployments (e.g., static hosting returning HTML, 5xx cold-start/proxy errors, or network timeouts).
 */
async function tryBackendJson<T = any>(url: string, init?: RequestInit): Promise<BackendApiResult<T>> {
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timeoutId = controller ? setTimeout(() => controller.abort(), 6500) : null;
  try {
    const res = await fetch(url, {
      ...init,
      ...(controller ? { signal: controller.signal } : {})
    });
    if (res.status >= 500) {
      return { unavailable: true };
    }
    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    if (!contentType.includes('application/json')) {
      return { unavailable: true };
    }
    let data: any = null;
    try {
      data = await res.json();
    } catch {
      return { unavailable: true };
    }
    const isRecognizedApiPayload =
      data !== null &&
      typeof data === 'object' &&
      ('success' in data || 'authenticated' in data);

    if (!isRecognizedApiPayload) {
      return { unavailable: true };
    }
    return { unavailable: false, ok: res.ok, status: res.status, data };
  } catch {
    return { unavailable: true };
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(() => readStoredToken());
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(null);
  const [rememberedAccounts, setRememberedAccounts] = useState<RememberedAccount[]>(() =>
    readRememberedAccounts()
  );

  const getActiveToken = useCallback(
    (overrideToken?: string | null): string | null => {
      if (overrideToken !== undefined) return overrideToken;
      return token || readStoredToken();
    },
    [token]
  );

  const upsertRememberedAccount = useCallback((u: AuthUser) => {
    setRememberedAccounts((prev) => {
      const next: RememberedAccount[] = [
        {
          email: u.email,
          fullName: u.fullName,
          schoolName: u.schoolName,
          savedAt: Date.now()
        },
        ...prev.filter((item) => item.email.toLowerCase() !== u.email.toLowerCase())
      ].slice(0, 5);
      inMemoryRemembered = next;
      try {
        safeLocalStorageSet(REMEMBERED_ACCOUNTS_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  }, []);

  const removeRememberedAccount = useCallback((email: string) => {
    setRememberedAccounts((prev) => {
      const next = prev.filter((item) => item.email.toLowerCase() !== email.toLowerCase());
      inMemoryRemembered = next;
      try {
        safeLocalStorageSet(REMEMBERED_ACCOUNTS_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  }, []);

  const authHeaders = useCallback(
    (overrideToken?: string | null) => {
      const activeToken = getActiveToken(overrideToken);
      const headers: Record<string, string> = {
        'Content-Type': 'application/json'
      };
      if (activeToken) {
        headers.Authorization = `Bearer ${activeToken}`;
      }
      return headers;
    },
    [getActiveToken]
  );

  useEffect(() => {
    let cancelled = false;
    async function checkSession() {
      try {
        const activeToken = getActiveToken();
        if (isLocalSessionToken(activeToken)) {
          const localRes = localGetMe(activeToken);
          if (!cancelled) {
            const enriched = localRes.authenticated ? enrichUserWithWeeklyMeta(localRes.user, true) : null;
            setUser(enriched);
            if (enriched) logCloudLoginOncePerSession(enriched, false);
          }
          return;
        }

        const apiRes = await tryBackendJson<{ authenticated?: boolean; user?: AuthUser | null }>('/api/auth/me', {
          method: 'GET',
          headers: authHeaders(activeToken),
          credentials: 'include'
        });

        if (apiRes.unavailable) {
          const localRes = localGetMe(activeToken);
          if (!cancelled) {
            const enriched = localRes.authenticated ? enrichUserWithWeeklyMeta(localRes.user, true) : null;
            setUser(enriched);
            if (enriched) logCloudLoginOncePerSession(enriched, false);
          }
          return;
        }

        if (!cancelled && apiRes.data?.authenticated && apiRes.data?.user) {
          const enriched = enrichUserWithWeeklyMeta(apiRes.data.user, true);
          setUser(enriched);
          if (enriched) logCloudLoginOncePerSession(enriched, false);
        } else if (!cancelled) {
          setUser(null);
        }
      } catch {
        if (!cancelled) setUser(null);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }
    checkSession();

    let lastFocusRefresh = 0;
    const handleFocusRefresh = () => {
      if (document.visibilityState && document.visibilityState !== 'visible') return;
      const now = Date.now();
      if (now - lastFocusRefresh < 8000) return;
      lastFocusRefresh = now;
      checkSession();
    };
    window.addEventListener('focus', handleFocusRefresh);
    document.addEventListener('visibilitychange', handleFocusRefresh);

    // Automatically backfill older local create/download records & retry queued events to Cloud Firestore
    const backfillTimer = window.setTimeout(() => {
      void syncPendingAndLocalHistoryToCloud(15);
    }, 2200);
    const handleOnlineSync = () => {
      void syncPendingAndLocalHistoryToCloud(15);
    };
    window.addEventListener('online', handleOnlineSync);

    return () => {
      cancelled = true;
      window.clearTimeout(backfillTimer);
      window.removeEventListener('focus', handleFocusRefresh);
      document.removeEventListener('visibilitychange', handleFocusRefresh);
      window.removeEventListener('online', handleOnlineSync);
    };
  }, [authHeaders, getActiveToken]);

  const login = async (email: string, password: string, rememberMe = true) => {
    const apiRes = await tryBackendJson('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ email, password, rememberMe })
    });

    if (apiRes.unavailable) {
      const localRes = await localLogin(email, password, rememberMe);
      if (!localRes.success || !localRes.user) {
        return { success: false, error: localRes.error || 'Đăng nhập thất bại.' };
      }
      if (localRes.token) {
        saveStoredToken(localRes.token, rememberMe);
        setToken(localRes.token);
      }
      const enriched = enrichUserWithWeeklyMeta(localRes.user, true) || localRes.user;
      setUser(enriched);
      logCloudLoginOncePerSession(enriched, true);
      if (rememberMe) {
        upsertRememberedAccount(enriched);
      }
      return { success: true, user: enriched };
    }

    const data = apiRes.data;
    if (!apiRes.ok || !data?.success) {
      return { success: false, error: data?.error || 'Đăng nhập thất bại.' };
    }
    if (data.token) {
      saveStoredToken(data.token, rememberMe);
      setToken(data.token);
    }
    const enriched = enrichUserWithWeeklyMeta(data.user, true) || data.user;
    setUser(enriched);
    logCloudLoginOncePerSession(enriched, true);
    if (rememberMe && enriched) {
      upsertRememberedAccount(enriched);
    }
    return { success: true, user: enriched };
  };

  const register = async (params: {
    email: string;
    password: string;
    fullName: string;
    schoolName: string;
    rememberMe?: boolean;
  }) => {
    const rememberMe = params.rememberMe !== false;
    const apiRes = await tryBackendJson('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ ...params, rememberMe })
    });

    if (apiRes.unavailable) {
      const localRes = await localRegister({ ...params, rememberMe });
      if (!localRes.success || !localRes.user) {
        return { success: false, error: localRes.error || 'Đăng ký tài khoản thất bại.' };
      }
      if (localRes.token) {
        saveStoredToken(localRes.token, rememberMe);
        setToken(localRes.token);
      }
      const enriched = enrichUserWithWeeklyMeta(localRes.user, true) || localRes.user;
      setUser(enriched);
      logCloudLoginOncePerSession(enriched, true);
      if (rememberMe) {
        upsertRememberedAccount(enriched);
      }
      return {
        success: true,
        user: enriched,
        registrationNotification: localRes.registrationNotification
      };
    }

    const data = apiRes.data;
    if (!apiRes.ok || !data?.success) {
      return { success: false, error: data?.error || 'Đăng ký tài khoản thất bại.' };
    }
    if (data.token) {
      saveStoredToken(data.token, rememberMe);
      setToken(data.token);
    }
    const enriched = enrichUserWithWeeklyMeta(data.user, true) || data.user;
    setUser(enriched);
    logCloudLoginOncePerSession(enriched, true);
    if (rememberMe && enriched) {
      upsertRememberedAccount(enriched);
    }
    return {
      success: true,
      user: enriched,
      registrationNotification: data.registrationNotification
    };
  };

  const logout = async () => {
    const activeToken = getActiveToken();
    if (isLocalSessionToken(activeToken)) {
      localLogout(activeToken);
    } else {
      try {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: authHeaders(activeToken),
          credentials: 'include'
        });
      } catch {}
    }
    try {
      const { logoutGoogle } = await import('../services/googleAuth');
      await logoutGoogle();
    } catch {}
    clearStoredToken();
    setToken(null);
    setUser(null);
    setLastSyncedAt(null);
  };

  const findAccount = async (query: string) => {
    const apiRes = await tryBackendJson('/api/auth/find-account', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query })
    });

    if (apiRes.unavailable) {
      return localFindAccount(query);
    }

    const data = apiRes.data;
    if (!apiRes.ok || !data?.success) {
      return { success: false, error: data?.error || 'Không thể tra cứu tài khoản.' };
    }
    return { success: true, accounts: data.accounts || [] };
  };

  const requestPasswordReset = async (email: string) => {
    const apiRes = await tryBackendJson('/api/auth/request-reset', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email })
    });

    if (apiRes.unavailable) {
      return localRequestPasswordReset(email);
    }

    const data = apiRes.data;
    if (!apiRes.ok || !data?.success) {
      return { success: false, error: data?.error || 'Không thể tạo mã khôi phục mật khẩu.' };
    }
    return {
      success: true,
      email: data.email,
      maskedEmail: data.maskedEmail,
      fullName: data.fullName,
      expiresAt: data.expiresAt,
      recoveryCode: data.recoveryCode,
      notifyEmail: data.notifyEmail
    };
  };

  const resetPassword = async (params: { email: string; code: string; newPassword: string }) => {
    const apiRes = await tryBackendJson('/api/auth/reset-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(params)
    });

    if (apiRes.unavailable) {
      const localRes = await localResetPassword(params);
      if (!localRes.success) {
        return { success: false, error: localRes.error || 'Đặt lại mật khẩu thất bại.' };
      }
      if (localRes.token) {
        saveStoredToken(localRes.token, true);
        setToken(localRes.token);
      }
      if (localRes.user) {
        setUser(localRes.user);
        upsertRememberedAccount(localRes.user);
      }
      return { success: true, user: localRes.user };
    }

    const data = apiRes.data;
    if (!apiRes.ok || !data?.success) {
      return { success: false, error: data?.error || 'Đặt lại mật khẩu thất bại.' };
    }
    if (data.token) {
      saveStoredToken(data.token, true);
      setToken(data.token);
    }
    if (data.user) {
      setUser(data.user);
      upsertRememberedAccount(data.user);
    }
    return { success: true, user: data.user };
  };

  const changePassword = async (params: { currentPassword: string; newPassword: string }) => {
    const activeToken = getActiveToken();
    if (isLocalSessionToken(activeToken)) {
      return localChangePassword(activeToken, params);
    }

    const apiRes = await tryBackendJson('/api/auth/change-password', {
      method: 'POST',
      headers: authHeaders(activeToken),
      credentials: 'include',
      body: JSON.stringify(params)
    });

    if (apiRes.unavailable) {
      return localChangePassword(activeToken, params);
    }

    const data = apiRes.data;
    if (!apiRes.ok || !data?.success) {
      return { success: false, error: data?.error || 'Đổi mật khẩu thất bại.' };
    }
    return { success: true };
  };

  const getRegistrationNotifications = useCallback(async () => {
    const activeToken = getActiveToken();
    if (isLocalSessionToken(activeToken)) {
      return localGetRegistrationNotifications(activeToken);
    }

    const apiRes = await tryBackendJson('/api/auth/notifications', {
      method: 'GET',
      headers: authHeaders(activeToken),
      credentials: 'include'
    });

    if (apiRes.unavailable) {
      return localGetRegistrationNotifications(activeToken);
    }

    const data = apiRes.data;
    if (!apiRes.ok || !data?.success) {
      return { success: false, error: data?.error || 'Không thể tải danh sách thông báo.' };
    }
    return {
      success: true,
      notifyEmail: data.notifyEmail,
      isAdmin: data.isAdmin,
      notifications: data.notifications || []
    };
  }, [authHeaders, getActiveToken]);

  const markNotificationSent = useCallback(
    async (id: string, payload: { gmailMessageId?: string; sentByEmail?: string }) => {
      const activeToken = getActiveToken();
      if (isLocalSessionToken(activeToken)) {
        return localMarkNotificationSent(activeToken, id, payload);
      }

      const apiRes = await tryBackendJson(`/api/auth/notifications/${encodeURIComponent(id)}/mark-sent`, {
        method: 'POST',
        headers: authHeaders(activeToken),
        credentials: 'include',
        body: JSON.stringify(payload)
      });

      if (apiRes.unavailable) {
        return localMarkNotificationSent(activeToken, id, payload);
      }

      const data = apiRes.data;
      if (!apiRes.ok || !data?.success) {
        return { success: false, error: data?.error || 'Không thể cập nhật trạng thái gửi email.' };
      }
      return { success: true, notification: data.notification };
    },
    [authHeaders, getActiveToken]
  );

  const confirmRegistrationNotification = useCallback(
    async (id: string, confirmationCode?: string) => {
      const activeToken = getActiveToken();
      if (isLocalSessionToken(activeToken)) {
        const localRes = localConfirmRegistrationNotification(activeToken, id, confirmationCode);
        if (localRes.success && localRes.notification && user && localRes.notification.userId === user.id) {
          setUser((prev) => (prev ? { ...prev, registrationConfirmed: true, confirmedAt: Date.now() } : prev));
        }
        return localRes;
      }

      const apiRes = await tryBackendJson(`/api/auth/notifications/${encodeURIComponent(id)}/confirm`, {
        method: 'POST',
        headers: authHeaders(activeToken),
        credentials: 'include',
        body: JSON.stringify({ confirmationCode })
      });

      if (apiRes.unavailable) {
        const localRes = localConfirmRegistrationNotification(activeToken, id, confirmationCode);
        if (localRes.success && localRes.notification && user && localRes.notification.userId === user.id) {
          setUser((prev) => (prev ? { ...prev, registrationConfirmed: true, confirmedAt: Date.now() } : prev));
        }
        return localRes;
      }

      const data = apiRes.data;
      if (!apiRes.ok || !data?.success) {
        return { success: false, error: data?.error || 'Không thể xác nhận tài khoản.' };
      }
      if (data.notification && user && data.notification.userId === user.id) {
        setUser((prev) => (prev ? { ...prev, registrationConfirmed: true, confirmedAt: Date.now() } : prev));
      }
      return { success: true, notification: data.notification };
    },
    [authHeaders, getActiveToken, user]
  );

  const pullWorkspace = useCallback(async () => {
    const activeToken = getActiveToken();
    if (!activeToken && !user) return null;
    setIsSyncing(true);
    try {
      if (isLocalSessionToken(activeToken)) {
        const ws = await localPullWorkspace(activeToken);
        if (ws?.updatedAt) setLastSyncedAt(ws.updatedAt);
        return ws;
      }

      const apiRes = await tryBackendJson('/api/workspace', {
        method: 'GET',
        headers: authHeaders(activeToken),
        credentials: 'include'
      });

      if (apiRes.unavailable) {
        const ws = await localPullWorkspace(activeToken);
        if (ws?.updatedAt) setLastSyncedAt(ws.updatedAt);
        return ws;
      }

      if (!apiRes.ok) return null;
      if (apiRes.data?.workspace?.updatedAt) {
        setLastSyncedAt(apiRes.data.workspace.updatedAt);
      }
      return apiRes.data?.workspace || null;
    } catch {
      return null;
    } finally {
      setIsSyncing(false);
    }
  }, [getActiveToken, user, authHeaders]);

  const pushWorkspace = useCallback(
    async (workspace: any): Promise<boolean> => {
      const activeToken = getActiveToken();
      if (!activeToken && !user) return false;
      setIsSyncing(true);
      try {
        if (isLocalSessionToken(activeToken)) {
          const localRes = await localPushWorkspace(activeToken, workspace);
          if (localRes.updatedAt) setLastSyncedAt(localRes.updatedAt);
          return localRes.success;
        }

        const apiRes = await tryBackendJson('/api/workspace', {
          method: 'PUT',
          headers: authHeaders(activeToken),
          credentials: 'include',
          body: JSON.stringify({ workspace })
        });

        if (apiRes.unavailable) {
          const localRes = await localPushWorkspace(activeToken, workspace);
          if (localRes.updatedAt) setLastSyncedAt(localRes.updatedAt);
          return localRes.success;
        }

        if (!apiRes.ok) return false;
        if (apiRes.data?.updatedAt) {
          setLastSyncedAt(apiRes.data.updatedAt);
        }
        return Boolean(apiRes.data?.success);
      } catch {
        return false;
      } finally {
        setIsSyncing(false);
      }
    },
    [getActiveToken, user, authHeaders]
  );

  const passwordlessSignIn = useCallback(async (params: {
    email: string;
    fullName?: string;
    schoolName?: string;
    provider: 'google' | 'email_passwordless';
    rememberMe?: boolean;
  }) => {
    const cleanEmail = sanitizeEmailInput(params.email);
    const rememberMe = params.rememberMe !== false;
    const cleanParams = {
      ...params,
      email: cleanEmail,
      rememberMe
    };

    const apiRes = await tryBackendJson('/api/auth/passwordless', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(cleanParams)
    });

    if (apiRes.unavailable) {
      const localRes = await localPasswordlessAuth(cleanParams);
      if (!localRes.success || !localRes.user) {
        return { success: false, error: localRes.error || 'Đăng nhập thất bại.' };
      }
      if (localRes.token) {
        saveStoredToken(localRes.token, rememberMe);
        setToken(localRes.token);
      }
      const enriched = enrichUserWithWeeklyMeta(localRes.user, true) || localRes.user;
      setUser(enriched);
      logCloudLoginOncePerSession(enriched, true);
      if (rememberMe) {
        upsertRememberedAccount(enriched);
      }
      return {
        success: true,
        isNewUser: localRes.isNewUser,
        user: enriched,
        registrationNotification: localRes.registrationNotification
      };
    }

    const data = apiRes.data;
    if (!apiRes.ok || !data?.success) {
      return { success: false, error: data?.error || 'Đăng nhập thất bại.' };
    }
    if (data.token) {
      saveStoredToken(data.token, rememberMe);
      setToken(data.token);
    }
    const enriched = enrichUserWithWeeklyMeta(data.user, true) || data.user;
    setUser(enriched);
    logCloudLoginOncePerSession(enriched, true);
    if (rememberMe && enriched) {
      upsertRememberedAccount(enriched);
    }
    return {
      success: true,
      isNewUser: Boolean(data.isNewUser),
      user: enriched,
      registrationNotification: data.registrationNotification
    };
  }, [upsertRememberedAccount]);

  // Note: Google login uses signInWithPopup (no cross-origin redirect flow), avoiding eager Firebase Auth boot on startup.

  const redeemLicenseKey = useCallback(
    async (code: string) => {
      const activeToken = getActiveToken();
      if (isLocalSessionToken(activeToken)) {
        const localRes = localRedeemLicenseKey(activeToken, code);
        if (localRes.success && localRes.user) {
          setUser(localRes.user);
        }
        return localRes;
      }

      const apiRes = await tryBackendJson('/api/subscription/redeem', {
        method: 'POST',
        headers: authHeaders(activeToken),
        credentials: 'include',
        body: JSON.stringify({ code })
      });

      if (apiRes.unavailable) {
        const localRes = localRedeemLicenseKey(activeToken, code);
        if (localRes.success && localRes.user) {
          setUser(localRes.user);
        }
        return localRes;
      }

      const data = apiRes.data;
      if (!apiRes.ok || !data?.success) {
        return { success: false, error: data?.error || 'Không thể kích hoạt mã.' };
      }
      if (data.user) setUser(data.user);
      return {
        success: true,
        planId: data.planId,
        planLabel: data.planLabel,
        durationDays: data.durationDays,
        user: data.user
      };
    },
    [authHeaders, getActiveToken]
  );

  const consumeWeekDownload = useCallback(
    async (week: number, source?: string) => {
      const cachedCfg = loadCachedAppConfig();
      const isLibrarySource =
        source === 'weekly_library' || source === 'oer_search' || source === 'oer_upload_prep';
      const isPaidOrAdmin = Boolean(
        user &&
          (user.planTier === 'admin_lifetime' ||
            (user.planTier === 'paid' && user.hasFullAccess !== false))
      );

      if (user && !isPaidOrAdmin) {
        if (isLibrarySource) {
          if (!cachedCfg.allowFreeLibraryDownload) {
            return {
              success: false,
              allowed: false,
              user,
              error:
                'Tải giáo án trực tiếp từ Thư viện đang khóa cho tài khoản miễn phí. Vui lòng chờ Quản trị viên cho phép mở hoặc nâng cấp gói.'
            };
          }
          if (!cachedCfg.allowFreeAllWeeksDownload) {
            const meta = readLocalUserWeeklyMeta(user.email);
            const freeLimit = cachedCfg.allowFreeConsecutiveWeeksDownload
              ? Math.max(1, Number(cachedCfg.freeConsecutiveWeeksCount) || 4)
              : cachedCfg.allowFreeCurrentWeekDownload
              ? 1
              : Math.max(1, Number(cachedCfg.freeConsecutiveWeeksCount) || 4);
            const usedWeeks = Array.from(
              new Set(
                [
                  ...(Array.isArray(user.createdWeeks) ? user.createdWeeks : []),
                  ...(Array.isArray(user.downloadedWeeks) ? user.downloadedWeeks : []),
                  ...(Array.isArray(meta.createdWeeks) ? meta.createdWeeks : []),
                  ...(Array.isArray(meta.downloadedWeeks) ? meta.downloadedWeeks : [])
                ].filter((w) => Number.isInteger(w) && w >= 1 && w <= 35)
              )
            );
            if (!usedWeeks.includes(week) && usedWeeks.length >= freeLimit) {
              return {
                success: false,
                allowed: false,
                user,
                error: `Tài khoản miễn phí đã dùng hết ${usedWeeks.length}/${freeLimit} tuần theo chính sách trải nghiệm miễn phí. Vui lòng liên hệ Quản trị viên hoặc nâng cấp gói để tải thêm.`
              };
            }
          }
          return {
            success: true,
            allowed: true,
            user
          };
        }

        if (
          cachedCfg.allowFreeAllWeeksDownload ||
          cachedCfg.allowFreeCurrentWeekDownload ||
          cachedCfg.allowFreeConsecutiveWeeksDownload
        ) {
          return {
            success: true,
            allowed: true,
            user
          };
        }
      }

      const activeToken = getActiveToken();
      const extraUsedWeeks = user
        ? [
            ...readLocalUserWeeklyMeta(user.email).createdWeeks,
            ...readLocalUserWeeklyMeta(user.email).downloadedWeeks
          ]
        : [];
      if (isLocalSessionToken(activeToken)) {
        const localRes = localConsumeWeekDownload(activeToken, week, source, extraUsedWeeks);
        if (localRes.user) setUser(localRes.user);
        return localRes;
      }

      const apiRes = await tryBackendJson('/api/subscription/consume-week', {
        method: 'POST',
        headers: authHeaders(activeToken),
        credentials: 'include',
        body: JSON.stringify({ week, source })
      });

      if (apiRes.unavailable) {
        const localRes = localConsumeWeekDownload(activeToken, week, source, extraUsedWeeks);
        if (localRes.user) setUser(localRes.user);
        return localRes;
      }

      const data = apiRes.data;
      if (data?.user) setUser(data.user);
      if (!apiRes.ok || !data?.allowed) {
        return {
          success: false,
          allowed: false,
          user: data?.user,
          error: data?.error || 'Không thể mở khóa tải tuần này.'
        };
      }
      return {
        success: true,
        allowed: true,
        alreadyUnlocked: Boolean(data.alreadyUnlocked),
        newlyLockedWeek: data.newlyLockedWeek,
        user: data.user
      };
    },
    [authHeaders, getActiveToken, user]
  );

  const adminGetSubscriptions = useCallback(async () => {
    const activeToken = getActiveToken();
    let baseUsers: AuthUser[] = [];
    let baseKeys: LicenseKeyRecord[] = [];
    let baseSuccess = false;
    let baseError: string | undefined;

    if (isLocalSessionToken(activeToken)) {
      const localRes = localAdminGetSubscriptions(activeToken);
      baseSuccess = localRes.success;
      baseUsers = localRes.users || [];
      baseKeys = localRes.keys || [];
      baseError = localRes.error;
    } else {
      const apiRes = await tryBackendJson('/api/admin/subscriptions', {
        method: 'GET',
        headers: authHeaders(activeToken),
        credentials: 'include'
      });

      if (apiRes.unavailable) {
        const localRes = localAdminGetSubscriptions(activeToken);
        baseSuccess = localRes.success;
        baseUsers = localRes.users || [];
        baseKeys = localRes.keys || [];
        baseError = localRes.error;
      } else {
        const data = apiRes.data;
        if (!apiRes.ok || !data?.success) {
          baseSuccess = false;
          baseError = data?.error || 'Không thể tải danh sách quản trị.';
        } else {
          baseSuccess = true;
          baseUsers = data.users || [];
          baseKeys = data.keys || [];
        }
      }
    }

    // Merge cross-origin Cloud Firestore telemetry (Vercel + AI Studio users, devices, login/create/download counts)
    const cloudRes = await fetchAdminCloudUsageEvents(500);
    const { accountsByEmail } = aggregateCloudEvents(cloudRes.events);

    const mergedByEmail = new Map<string, AuthUser>();
    for (const u of baseUsers) {
      const enriched = enrichUserWithWeeklyMeta(u, false) || u;
      const q = computeRemainingFreeWeeks({
        planTier: enriched.planTier,
        createdWeeks: enriched.createdWeeks,
        downloadedWeeks: enriched.downloadedWeeks,
        createCount: enriched.createCount,
        downloadCount: enriched.downloadCount
      });
      mergedByEmail.set(enriched.email.toLowerCase(), {
        ...enriched,
        loginCount: enriched.loginCount || 1,
        freeWeeksLimit: q.freeWeeksLimit,
        usedFreeWeeksCount: q.usedFreeWeeksCount,
        remainingFreeWeeks: q.remainingFreeWeeks
      });
    }

    for (const [emailKey, cloudAcc] of accountsByEmail.entries()) {
      const existing = mergedByEmail.get(emailKey);
      if (existing) {
        const createdWeeks = Array.from(
          new Set([...(existing.createdWeeks || []), ...cloudAcc.createdWeeks])
        ).sort((a, b) => a - b);
        const downloadedWeeks = Array.from(
          new Set([...(existing.downloadedWeeks || []), ...cloudAcc.downloadedWeeks])
        ).sort((a, b) => a - b);
        const recentDevices = Array.from(
          new Set([...(cloudAcc.recentDevices || []), ...(existing.recentDevices || [])])
        ).slice(0, 8);
        const createCount = Math.max(existing.createCount || 0, cloudAcc.createCount || 0);
        const downloadCount = Math.max(existing.downloadCount || 0, cloudAcc.downloadCount || 0);
        const q = computeRemainingFreeWeeks({
          planTier: existing.planTier || cloudAcc.planTier,
          createdWeeks,
          downloadedWeeks,
          createCount,
          downloadCount
        });

        mergedByEmail.set(emailKey, {
          ...existing,
          fullName: existing.fullName || cloudAcc.fullName,
          schoolName: existing.schoolName || cloudAcc.schoolName,
          lastLoginAt: Math.max(existing.lastLoginAt || 0, cloudAcc.lastLoginAt || 0),
          lastDeviceLabel: cloudAcc.lastDeviceLabel || existing.lastDeviceLabel,
          lastDeviceType: cloudAcc.lastDeviceType || existing.lastDeviceType,
          lastHost: cloudAcc.lastHost || existing.lastHost,
          recentDevices,
          deviceBreakdown: cloudAcc.deviceBreakdown,
          loginCount: Math.max(existing.loginCount || 0, cloudAcc.loginCount || 1),
          downloadCount,
          createCount,
          createdWeeks,
          downloadedWeeks,
          freeWeeksLimit: q.freeWeeksLimit,
          usedFreeWeeksCount: q.usedFreeWeeksCount,
          remainingFreeWeeks: q.remainingFreeWeeks
        });
      } else {
        const now = Date.now();
        const isCloudAdmin = cloudAcc.planTier === 'admin_lifetime';
        const resolvedPlanTier: PlanTier =
          cloudAcc.planTier === 'admin_lifetime' ||
          cloudAcc.planTier === 'paid' ||
          cloudAcc.planTier === 'expired'
            ? (cloudAcc.planTier as PlanTier)
            : 'trial';
        const q = computeRemainingFreeWeeks({
          planTier: resolvedPlanTier,
          createdWeeks: cloudAcc.createdWeeks,
          downloadedWeeks: cloudAcc.downloadedWeeks,
          createCount: cloudAcc.createCount,
          downloadCount: cloudAcc.downloadCount
        });
        mergedByEmail.set(emailKey, {
          id: `cloud_${emailKey}`,
          email: cloudAcc.email,
          fullName: cloudAcc.fullName || cloudAcc.email.split('@')[0],
          schoolName: cloudAcc.schoolName || '',
          role: isCloudAdmin ? 'admin' : 'teacher',
          authMethod: 'email_passwordless',
          createdAt: cloudAcc.firstSeenAt || cloudAcc.lastLoginAt || now,
          lastLoginAt: cloudAcc.lastLoginAt || now,
          planTier: resolvedPlanTier,
          daysRemaining: resolvedPlanTier === 'trial' ? 120 : resolvedPlanTier === 'paid' ? 30 : 0,
          hasFullAccess: resolvedPlanTier !== 'expired',
          loginCount: cloudAcc.loginCount,
          downloadCount: cloudAcc.downloadCount,
          createCount: cloudAcc.createCount,
          createdWeeks: cloudAcc.createdWeeks,
          downloadedWeeks: cloudAcc.downloadedWeeks,
          lastDeviceLabel: cloudAcc.lastDeviceLabel,
          lastDeviceType: cloudAcc.lastDeviceType,
          lastHost: cloudAcc.lastHost,
          recentDevices: cloudAcc.recentDevices,
          deviceBreakdown: cloudAcc.deviceBreakdown,
          freeWeeksLimit: q.freeWeeksLimit,
          usedFreeWeeksCount: q.usedFreeWeeksCount,
          remainingFreeWeeks: q.remainingFreeWeeks
        });
      }
    }

    if (!baseSuccess && mergedByEmail.size === 0) {
      return {
        success: false,
        needsCloudAdminAuth: cloudRes.needsAdminAuth,
        error: baseError || 'Không thể tải danh sách quản trị.'
      };
    }

    const mergedUsers = Array.from(mergedByEmail.values()).sort(
      (a, b) => (b.lastLoginAt || 0) - (a.lastLoginAt || 0)
    );

    return {
      success: true,
      users: mergedUsers,
      keys: baseKeys,
      needsCloudAdminAuth: cloudRes.needsAdminAuth
    };
  }, [authHeaders, getActiveToken]);

  const adminCreateLicenseKey = useCallback(
    async (params: { planId: SubscriptionPlanId; targetEmail?: string; note?: string }) => {
      const activeToken = getActiveToken();
      if (isLocalSessionToken(activeToken)) {
        return localAdminCreateLicenseKey(activeToken, params);
      }

      const apiRes = await tryBackendJson('/api/admin/license-keys', {
        method: 'POST',
        headers: authHeaders(activeToken),
        credentials: 'include',
        body: JSON.stringify(params)
      });

      if (apiRes.unavailable) {
        return localAdminCreateLicenseKey(activeToken, params);
      }

      const data = apiRes.data;
      if (!apiRes.ok || !data?.success) {
        return { success: false, error: data?.error || 'Không thể tạo mã kích hoạt.' };
      }
      return { success: true, key: data.key };
    },
    [authHeaders, getActiveToken]
  );

  const adminExtendUser = useCallback(
    async (params: { email: string; durationDays: number }) => {
      const activeToken = getActiveToken();
      if (isLocalSessionToken(activeToken)) {
        const localRes = localAdminExtendUser(activeToken, params);
        if (localRes.success && localRes.user && user && localRes.user.email === user.email) {
          setUser(localRes.user);
        }
        return localRes;
      }

      const apiRes = await tryBackendJson('/api/admin/extend-user', {
        method: 'POST',
        headers: authHeaders(activeToken),
        credentials: 'include',
        body: JSON.stringify(params)
      });

      if (apiRes.unavailable) {
        const localRes = localAdminExtendUser(activeToken, params);
        if (localRes.success && localRes.user && user && localRes.user.email === user.email) {
          setUser(localRes.user);
        }
        return localRes;
      }

      const data = apiRes.data;
      if (!apiRes.ok || !data?.success) {
        return { success: false, error: data?.error || 'Không thể gia hạn tài khoản.' };
      }
      if (data.user && user && data.user.email === user.email) {
        setUser(data.user);
      }
      return { success: true, user: data.user };
    },
    [authHeaders, getActiveToken, user]
  );

  const submitPaymentProof = useCallback(
    async (params: {
      planId: SubscriptionPlanId;
      scopeLabel: string;
      gradeLabel: string;
      amountVnd: number;
      transferNote: string;
      proofImageDataUrl: string;
      fullName?: string;
      schoolName?: string;
    }) => {
      const activeToken = getActiveToken();
      const apiRes = await tryBackendJson('/api/payment-requests', {
        method: 'POST',
        headers: authHeaders(activeToken),
        credentials: 'include',
        body: JSON.stringify({
          ...params,
          email: user?.email || ''
        })
      });
      if (apiRes.unavailable) {
        return {
          success: false,
          error: 'Máy chủ đang bận, vui lòng thử gửi lại sau vài giây.'
        };
      }
      const data = apiRes.data;
      if (!apiRes.ok || !data?.success) {
        return { success: false, error: data?.error || 'Không thể tải ảnh chuyển khoản lên hệ thống.' };
      }
      return { success: true, request: data.request as PaymentProofRequest };
    },
    [authHeaders, getActiveToken, user?.email]
  );

  const getMyPaymentRequests = useCallback(async () => {
    const activeToken = getActiveToken();
    if (!activeToken) return { success: true, requests: [] as PaymentProofRequest[] };
    const apiRes = await tryBackendJson('/api/payment-requests/mine', {
      method: 'GET',
      headers: authHeaders(activeToken),
      credentials: 'include'
    });
    if (apiRes.unavailable || !apiRes.ok || !apiRes.data?.success) {
      return { success: false, requests: [] as PaymentProofRequest[] };
    }
    return { success: true, requests: (apiRes.data.requests || []) as PaymentProofRequest[] };
  }, [authHeaders, getActiveToken]);

  const adminGetPaymentRequests = useCallback(async () => {
    const activeToken = getActiveToken();
    const apiRes = await tryBackendJson('/api/admin/payment-requests', {
      method: 'GET',
      headers: authHeaders(activeToken),
      credentials: 'include'
    });
    if (apiRes.unavailable) {
      return { success: false, error: 'Không kết nối được máy chủ.' };
    }
    const data = apiRes.data;
    if (!apiRes.ok || !data?.success) {
      return { success: false, error: data?.error || 'Không thể tải danh sách ảnh chuyển khoản.' };
    }
    return { success: true, requests: (data.requests || []) as PaymentProofRequest[] };
  }, [authHeaders, getActiveToken]);

  const adminApprovePaymentRequest = useCallback(
    async (id: string, originUrl?: string) => {
      const activeToken = getActiveToken();
      const apiRes = await tryBackendJson(`/api/admin/payment-requests/${encodeURIComponent(id)}/approve`, {
        method: 'POST',
        headers: authHeaders(activeToken),
        credentials: 'include',
        body: JSON.stringify({
          originUrl: originUrl || (typeof window !== 'undefined' ? window.location.origin : '')
        })
      });
      if (apiRes.unavailable) {
        return { success: false, error: 'Không kết nối được máy chủ.' };
      }
      const data = apiRes.data;
      if (!apiRes.ok || !data?.success) {
        return { success: false, error: data?.error || 'Không thể duyệt yêu cầu thanh toán.' };
      }
      return {
        success: true,
        request: data.request as PaymentProofRequest,
        key: data.key as LicenseKeyRecord,
        activationLink: data.activationLink as string,
        user: data.user as AuthUser
      };
    },
    [authHeaders, getActiveToken]
  );

  const adminMarkPaymentRequestEmailed = useCallback(
    async (id: string) => {
      const activeToken = getActiveToken();
      const apiRes = await tryBackendJson(`/api/admin/payment-requests/${encodeURIComponent(id)}/mark-emailed`, {
        method: 'POST',
        headers: authHeaders(activeToken),
        credentials: 'include'
      });
      if (apiRes.unavailable || !apiRes.ok || !apiRes.data?.success) {
        return { success: false, error: 'Không cập nhật được trạng thái gửi email.' };
      }
      return { success: true };
    },
    [authHeaders, getActiveToken]
  );

  const getMyLessonHistory = useCallback(async () => {
    const activeToken = getActiveToken();
    const userEmail = user?.email?.toLowerCase();
    if (!userEmail) return { success: true, activities: [] as LessonActivityRecord[] };

    if (activeToken && !isLocalSessionToken(activeToken)) {
      const apiRes = await tryBackendJson<{ success?: boolean; activities?: LessonActivityRecord[] }>(
        '/api/lesson-history/mine',
        {
          method: 'GET',
          headers: authHeaders(activeToken),
          credentials: 'include'
        }
      );
      if (!apiRes.unavailable && apiRes.ok && apiRes.data?.success && Array.isArray(apiRes.data.activities)) {
        return { success: true, activities: apiRes.data.activities };
      }
    }

    const local = readLocalLessonHistory()
      .filter((item) => item.email.toLowerCase() === userEmail)
      .sort((a, b) => b.createdAt - a.createdAt);
    return { success: true, activities: local };
  }, [authHeaders, getActiveToken, user?.email]);

  const adminGetLessonHistory = useCallback(async () => {
    const activeToken = getActiveToken();
    let localAndApiActivities: LessonActivityRecord[] = readLocalLessonHistory();

    if (activeToken && !isLocalSessionToken(activeToken)) {
      const apiRes = await tryBackendJson<{ success?: boolean; activities?: LessonActivityRecord[] }>(
        '/api/admin/lesson-history',
        {
          method: 'GET',
          headers: authHeaders(activeToken),
          credentials: 'include'
        }
      );
      if (!apiRes.unavailable && apiRes.ok && apiRes.data?.success && Array.isArray(apiRes.data.activities)) {
        localAndApiActivities = [...apiRes.data.activities, ...localAndApiActivities];
      }
    }

    const cloudRes = await fetchAdminCloudUsageEvents(500);
    const { lessonActivities: cloudActivities } = aggregateCloudEvents(cloudRes.events);

    // Deduplicate local + cloud records cleanly (prefer cloud record since it carries verified timestamp & host)
    const merged: LessonActivityRecord[] = [];
    const seenIds = new Set<string>();
    const seenFingerprints = new Set<string>();

    for (const item of [...cloudActivities, ...localAndApiActivities]) {
      if (!item || !item.email) continue;
      if (seenIds.has(item.id)) continue;
      const bucket = Math.floor((item.createdAt || 0) / 5000);
      const fp = `${item.email.toLowerCase()}|${item.action}|${item.week}|${bucket}`;
      if (seenFingerprints.has(fp)) continue;
      seenIds.add(item.id);
      seenFingerprints.add(fp);
      merged.push(item);
    }

    merged.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    return {
      success: true,
      activities: merged,
      needsCloudAdminAuth: cloudRes.needsAdminAuth
    };
  }, [authHeaders, getActiveToken]);

  const adminMarkLessonHistoryEmailed = useCallback(
    async (id: string) => {
      const activeToken = getActiveToken();
      if (activeToken && !isLocalSessionToken(activeToken)) {
        const apiRes = await tryBackendJson(`/api/admin/lesson-history/${encodeURIComponent(id)}/mark-emailed`, {
          method: 'POST',
          headers: authHeaders(activeToken),
          credentials: 'include'
        });
        if (!apiRes.unavailable && apiRes.ok && apiRes.data?.success) {
          return { success: true };
        }
      }

      const records = readLocalLessonHistory();
      const updated = records.map((r) =>
        r.id === id ? { ...r, notifiedEmailSent: true, notifiedEmailSentAt: Date.now() } : r
      );
      saveLocalLessonHistory(updated);
      return { success: true };
    },
    [authHeaders, getActiveToken]
  );

  const recordCreatedWeek = useCallback(
    async (params: { week: number; gradeLabel: string; title: string; source?: string }) => {
      if (!user) {
        return { success: false, error: 'Vui lòng đăng nhập để lưu lịch sử tạo giáo án tuần.' };
      }
      const device = detectClientDeviceInfo();
      const now = Date.now();

      const activity: LessonActivityRecord = {
        id: `act_${now}_${Math.random().toString(36).slice(2, 8)}`,
        userId: user.id,
        email: user.email,
        fullName: user.fullName,
        week: params.week,
        gradeLabel: params.gradeLabel,
        title: params.title,
        source: params.source || 'app',
        action: 'created',
        createdAt: now,
        deviceLabel: device.deviceLabel,
        deviceType: device.deviceType,
        host: device.host
      };
      saveLocalLessonHistory([activity, ...readLocalLessonHistory()]);

      const meta = readLocalUserWeeklyMeta(user.email);
      const nextCreated = Array.from(new Set([...(user.createdWeeks || []), ...meta.createdWeeks, params.week])).sort(
        (a, b) => a - b
      );
      const nextCreateCount = Math.max(user.createCount || 0, meta.createCount || 0) + 1;
      const recentDevices = [
        device.deviceLabel,
        ...(meta.recentDevices || []).filter((d) => d !== device.deviceLabel)
      ].slice(0, 5);
      saveLocalUserWeeklyMeta(user.email, {
        ...meta,
        createdWeeks: nextCreated,
        createCount: nextCreateCount,
        lastDeviceLabel: device.deviceLabel,
        lastDeviceType: device.deviceType,
        lastHost: device.host,
        recentDevices
      });

      const nextUser: AuthUser = {
        ...user,
        createdWeeks: nextCreated,
        createCount: nextCreateCount,
        lastDeviceLabel: device.deviceLabel,
        lastDeviceType: device.deviceType,
        lastHost: device.host,
        recentDevices
      };
      setUser(nextUser);

      // Push live telemetry to Cloud Firestore so Admin sees creation history from Vercel & AI Studio
      void pushCloudUsageEvent({
        eventId: `loc_${activity.id}`,
        eventType: 'created',
        email: user.email,
        fullName: user.fullName,
        schoolName: user.schoolName,
        planTier: user.planTier || 'trial',
        week: params.week,
        gradeLabel: params.gradeLabel,
        title: params.title,
        source: params.source || 'app'
      }).then((ok) => {
        if (ok) markLocalHistoryIdSynced(activity.id);
      });

      return { success: true, activity, user: nextUser };
    },
    [user]
  );

  const recordDownloadActivity = useCallback(
    async (params: {
      week: number;
      gradeLabel: string;
      title: string;
      source?: string;
      action?:
        | 'downloaded_word'
        | 'downloaded_pdf'
        | 'downloaded_zip'
        | 'downloaded_plan'
        | 'downloaded_paid_week'
        | 'downloaded_free_bonus';
    }) => {
      if (!user) {
        return { success: false };
      }
      const device = detectClientDeviceInfo();
      const now = Date.now();
      const resolvedAction: LessonActivityAction = params.action || 'downloaded_word';

      const activity: LessonActivityRecord = {
        id: `dl_${now}_${Math.random().toString(36).slice(2, 8)}`,
        userId: user.id,
        email: user.email,
        fullName: user.fullName,
        week: params.week,
        gradeLabel: params.gradeLabel,
        title: params.title,
        source: params.source || 'export',
        action: resolvedAction,
        createdAt: now,
        deviceLabel: device.deviceLabel,
        deviceType: device.deviceType,
        host: device.host
      };
      saveLocalLessonHistory([activity, ...readLocalLessonHistory()]);

      const meta = readLocalUserWeeklyMeta(user.email);
      const nextDownloaded = Array.from(
        new Set([...(user.downloadedWeeks || []), ...meta.downloadedWeeks, ...(params.week > 0 ? [params.week] : [])])
      ).sort((a, b) => a - b);
      const nextDownloadCount = Math.max(user.downloadCount || 0, meta.downloadCount || 0) + 1;
      const recentDevices = [
        device.deviceLabel,
        ...(meta.recentDevices || []).filter((d) => d !== device.deviceLabel)
      ].slice(0, 5);

      saveLocalUserWeeklyMeta(user.email, {
        ...meta,
        downloadedWeeks: nextDownloaded,
        downloadCount: nextDownloadCount,
        lastDeviceLabel: device.deviceLabel,
        lastDeviceType: device.deviceType,
        lastHost: device.host,
        recentDevices
      });

      const nextUser: AuthUser = {
        ...user,
        downloadedWeeks: nextDownloaded,
        downloadCount: nextDownloadCount,
        lastDeviceLabel: device.deviceLabel,
        lastDeviceType: device.deviceType,
        lastHost: device.host,
        recentDevices
      };
      setUser(nextUser);

      // Push live telemetry to Cloud Firestore so Admin sees every download & device from Vercel + AI Studio
      void pushCloudUsageEvent({
        eventId: `loc_${activity.id}`,
        eventType: resolvedAction,
        email: user.email,
        fullName: user.fullName,
        schoolName: user.schoolName,
        planTier: user.planTier || 'trial',
        week: params.week,
        gradeLabel: params.gradeLabel,
        title: params.title,
        source: params.source || 'export'
      }).then((ok) => {
        if (ok) markLocalHistoryIdSynced(activity.id);
      });

      return { success: true, activity, user: nextUser };
    },
    [user]
  );

  const consumeWeeklyDownload = useCallback(
    async (params: { week: number; gradeLabel: string; title: string; source?: string }) => {
      if (!user) {
        return { success: false, error: 'Vui lòng đăng nhập trước khi tải giáo án tuần.' };
      }

      const device = detectClientDeviceInfo();
      const quotaRes = await consumeWeekDownload(params.week, params.source || 'weekly_library');
      if (!quotaRes.allowed && user.planTier !== 'admin_lifetime') {
        const meta = readLocalUserWeeklyMeta(user.email);
        const freeCredits = user.freeCreatedWeekCredits ?? meta.freeCreatedWeekCredits;
        const createdSet = new Set([...(user.createdWeeks || []), ...meta.createdWeeks]);
        if (freeCredits > 0 && createdSet.has(params.week)) {
          const nextFree = Math.max(0, freeCredits - 1);
          const nextDownloaded = Array.from(
            new Set([...(user.downloadedWeeks || []), ...meta.downloadedWeeks, params.week])
          ).sort((a, b) => a - b);
          const nextDownloadCount = Math.max(user.downloadCount || 0, meta.downloadCount || 0) + 1;
          const recentDevices = [
            device.deviceLabel,
            ...(meta.recentDevices || []).filter((d) => d !== device.deviceLabel)
          ].slice(0, 5);
          saveLocalUserWeeklyMeta(user.email, {
            ...meta,
            freeCreatedWeekCredits: nextFree,
            downloadedWeeks: nextDownloaded,
            downloadCount: nextDownloadCount,
            lastDeviceLabel: device.deviceLabel,
            lastDeviceType: device.deviceType,
            lastHost: device.host,
            recentDevices
          });
          const activity: LessonActivityRecord = {
            id: `act_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
            userId: user.id,
            email: user.email,
            fullName: user.fullName,
            week: params.week,
            gradeLabel: params.gradeLabel,
            title: params.title,
            source: params.source || 'weekly_library',
            action: 'downloaded_free_bonus',
            createdAt: Date.now(),
            deviceLabel: device.deviceLabel,
            deviceType: device.deviceType,
            host: device.host
          };
          saveLocalLessonHistory([activity, ...readLocalLessonHistory()]);
          const nextUser: AuthUser = {
            ...user,
            freeCreatedWeekCredits: nextFree,
            downloadedWeeks: nextDownloaded,
            downloadCount: nextDownloadCount,
            lastDeviceLabel: device.deviceLabel,
            lastDeviceType: device.deviceType,
            lastHost: device.host,
            recentDevices
          };
          setUser(nextUser);
          void pushCloudUsageEvent({
            eventId: `loc_${activity.id}`,
            eventType: 'downloaded_free_bonus',
            email: user.email,
            fullName: user.fullName,
            schoolName: user.schoolName,
            planTier: user.planTier || 'trial',
            week: params.week,
            gradeLabel: params.gradeLabel,
            title: params.title,
            source: params.source || 'weekly_library'
          }).then((ok) => {
            if (ok) markLocalHistoryIdSynced(activity.id);
          });
          return { success: true, action: 'downloaded_free_bonus' as LessonActivityAction, activity, user: nextUser };
        }
        return { success: false, error: quotaRes.error || 'Tính năng tải giáo án tuần đang bị khóa.' };
      }

      const isSingleWeekPaid = user.planTier === 'paid' && (user.paidPlanId || 'week_1') === 'week_1';
      const resolvedAction: LessonActivityAction = isSingleWeekPaid ? 'downloaded_paid_week' : 'downloaded_word';
      const activity: LessonActivityRecord = {
        id: `act_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        userId: user.id,
        email: user.email,
        fullName: user.fullName,
        week: params.week,
        gradeLabel: params.gradeLabel,
        title: params.title,
        source: params.source || 'weekly_library',
        action: resolvedAction,
        createdAt: Date.now(),
        deviceLabel: device.deviceLabel,
        deviceType: device.deviceType,
        host: device.host
      };
      saveLocalLessonHistory([activity, ...readLocalLessonHistory()]);

      const meta = readLocalUserWeeklyMeta(user.email);
      const nextDownloaded = Array.from(
        new Set([...(user.downloadedWeeks || []), ...meta.downloadedWeeks, params.week])
      ).sort((a, b) => a - b);
      const nextDownloadCount = Math.max(user.downloadCount || 0, meta.downloadCount || 0) + 1;
      const recentDevices = [
        device.deviceLabel,
        ...(meta.recentDevices || []).filter((d) => d !== device.deviceLabel)
      ].slice(0, 5);
      saveLocalUserWeeklyMeta(user.email, {
        ...meta,
        downloadedWeeks: nextDownloaded,
        downloadCount: nextDownloadCount,
        lastDeviceLabel: device.deviceLabel,
        lastDeviceType: device.deviceType,
        lastHost: device.host,
        recentDevices
      });
      const baseUser = quotaRes.user || user;
      const nextUser: AuthUser = {
        ...baseUser,
        downloadedWeeks: nextDownloaded,
        downloadCount: nextDownloadCount,
        lastDeviceLabel: device.deviceLabel,
        lastDeviceType: device.deviceType,
        lastHost: device.host,
        recentDevices
      };
      setUser(nextUser);
      void pushCloudUsageEvent({
        eventId: `loc_${activity.id}`,
        eventType: resolvedAction,
        email: user.email,
        fullName: user.fullName,
        schoolName: user.schoolName,
        planTier: user.planTier || 'trial',
        week: params.week,
        gradeLabel: params.gradeLabel,
        title: params.title,
        source: params.source || 'weekly_library'
      }).then((ok) => {
        if (ok) markLocalHistoryIdSynced(activity.id);
      });
      return { success: true, action: resolvedAction, activity, user: nextUser };
    },
    [consumeWeekDownload, user]
  );

  const refreshUser = useCallback(async () => {
    const activeToken = getActiveToken();
    if (!activeToken) return;
    if (isLocalSessionToken(activeToken)) {
      const localRes = localGetMe(activeToken);
      if (localRes.authenticated && localRes.user) setUser(enrichUserWithWeeklyMeta(localRes.user, true));
      return;
    }
    const apiRes = await tryBackendJson<{ authenticated?: boolean; user?: AuthUser | null }>('/api/auth/me', {
      method: 'GET',
      headers: authHeaders(activeToken),
      credentials: 'include'
    });
    if (!apiRes.unavailable && apiRes.data?.authenticated && apiRes.data?.user) {
      setUser(enrichUserWithWeeklyMeta(apiRes.data.user, true));
    }
  }, [authHeaders, getActiveToken]);

  const [liveAccountGrant, setLiveAccountGrant] = useState<UserAccountGrantRecord>(
    EMPTY_USER_ACCOUNT_GRANT
  );

  useEffect(() => {
    const email = user?.email;
    if (!email) {
      setLiveAccountGrant(EMPTY_USER_ACCOUNT_GRANT);
      return;
    }
    setLiveAccountGrant(getCachedUserAccountGrant(email));
    return subscribeUserAccountGrant(email, (grant) => {
      setLiveAccountGrant(grant);
    });
  }, [user?.email]);

  const effectiveUser = useMemo<AuthUser | null>(() => {
    if (!user) return null;
    const mergedFeatures = Array.from(
      new Set([...(user.unlockedFeatures || []), ...(liveAccountGrant.features || [])])
    );
    const mergedExtraFreeWeeks = Math.max(
      Number(user.extraFreeWeeks) || 0,
      Number(liveAccountGrant.extraFreeWeeks) || 0
    );
    const mergedReopenCount = Math.max(
      Number(user.reopenGrantCount) || 0,
      Number(liveAccountGrant.reopenGrantCount) || 0
    );
    const serverNoticeAt = Number(user.reopenNoticeAtMs) || 0;
    const cloudNoticeAt = Number(liveAccountGrant.reopenNoticeAtMs) || 0;
    const useCloudNotice = cloudNoticeAt >= serverNoticeAt;
    const mergedNoticeAt = useCloudNotice ? cloudNoticeAt : serverNoticeAt;
    const mergedNoticeText = useCloudNotice
      ? liveAccountGrant.reopenNoticeText || user.reopenNoticeText || ''
      : user.reopenNoticeText || liveAccountGrant.reopenNoticeText || '';

    const baseLimit = Math.max(1, Number(user.freeWeeksLimit) || 4);
    const usedCount = Math.max(
      0,
      Number(user.usedFreeWeeksCount) ||
        new Set([...(user.createdWeeks || []), ...(user.downloadedWeeks || [])]).size
    );
    const nextLimit = baseLimit + mergedExtraFreeWeeks;
    const nextRemaining =
      user.planTier === 'admin_lifetime' || user.planTier === 'paid'
        ? nextLimit
        : Math.max(0, nextLimit - usedCount);

    return {
      ...user,
      unlockedFeatures: mergedFeatures,
      extraFreeWeeks: mergedExtraFreeWeeks,
      reopenGrantCount: mergedReopenCount,
      reopenNoticeAtMs: mergedNoticeAt,
      reopenNoticeText: mergedNoticeText,
      freeWeeksLimit: nextLimit,
      remainingFreeWeeks: nextRemaining
    };
  }, [user, liveAccountGrant]);

  const contextValue = useMemo<AuthContextValue>(
    () => ({
      user: effectiveUser,
      token,
      isLoading,
      isSyncing,
      lastSyncedAt,
      rememberedAccounts,
      removeRememberedAccount,
      login,
      register,
      passwordlessSignIn,
      redeemLicenseKey,
      consumeWeekDownload,
      submitPaymentProof,
      getMyPaymentRequests,
      adminGetPaymentRequests,
      adminApprovePaymentRequest,
      adminMarkPaymentRequestEmailed,
      adminGetSubscriptions,
      adminCreateLicenseKey,
      adminExtendUser,
      getMyLessonHistory,
      adminGetLessonHistory,
      adminMarkLessonHistoryEmailed,
      recordCreatedWeek,
      recordDownloadActivity,
      consumeWeeklyDownload,
      refreshUser,
      logout,
      findAccount,
      requestPasswordReset,
      resetPassword,
      changePassword,
      getRegistrationNotifications,
      markNotificationSent,
      confirmRegistrationNotification,
      pullWorkspace,
      pushWorkspace
    }),
    // Only recompute provider value when reactive auth state changes (methods read fresh closure values via those same deps)
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [effectiveUser, token, isLoading, isSyncing, lastSyncedAt, rememberedAccounts]
  );

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
