import type { AuthUser, LessonActivityRecord } from '../contexts/AuthContext';
import { safeLocalStorageSet } from '../utils/db';
import { LOCAL_ADMIN_NOTIFICATION_EMAIL } from '../utils/localAuthFallback';
import { detectClientDeviceInfo, type ClientDeviceType } from '../utils/deviceInfo';
import {
  fetchAdminCloudUsageEvents,
  aggregateCloudEvents,
  computeRemainingFreeWeeks,
  getFreeExperienceWeeksLimit,
  isDownloadAction,
  type CloudDeviceUsageSummary,
  type CloudUsageEventRecord
} from './cloudActivityService';

export interface DailyVisitPoint {
  dateKey: string;
  label: string;
  visits: number;
}

export interface UsageAccountSnapshot {
  id: string;
  email: string;
  fullName: string;
  schoolName: string;
  role: 'teacher' | 'admin';
  planTier: string;
  deviceType: ClientDeviceType;
  deviceLabel: string;
  host: string;
  activeTab: string;
  lastSeenAt: number;
  createdAt: number;
  visitsCount: number;
  loginCount: number;
  createCount: number;
  downloadCount: number;
  createdWeeks: number[];
  downloadedWeeks: number[];
  usedFreeWeeksCount: number;
  freeWeeksLimit: number;
  remainingFreeWeeks: number;
  deviceBreakdown: CloudDeviceUsageSummary[];
  isOnline: boolean;
}

export interface AdminUsageStats {
  totalVisits: number;
  todayVisits: number;
  last7DaysVisits: number;
  last7DaysSeries: DailyVisitPoint[];
  uniqueDevices: number;
  mobileDevicesCount: number;
  tabletDevicesCount: number;
  desktopDevicesCount: number;
  totalCreates: number;
  totalDownloads: number;
  onlineAccountsCount: number;
  onlineGuestsCount: number;
  totalRegisteredAccounts: number;
  totalLoggedInAccounts: number;
  loggedInTodayCount: number;
  loggedIn7DaysCount: number;
  activeAccounts: UsageAccountSnapshot[];
  recentAccounts: UsageAccountSnapshot[];
  serverTime: number;
  source: 'cloud-firestore' | 'server' | 'offline-cache' | 'local';
  needsCloudAdminAuth?: boolean;
  cloudError?: string;
  cloudEventsCount?: number;
  cachedAt?: number;
}

const DAY_MS = 24 * 60 * 60 * 1000;
const ONLINE_WINDOW_MS = 5 * 60 * 1000;
const CLIENT_ID_KEY = 'gdtc_usage_client_id_v1';
const SESSION_VISIT_MARK_KEY = 'gdtc_usage_session_visited_v1';
const LOCAL_VISITS_KEY = 'gdtc_local_usage_visits_v1';
const ADMIN_STATS_CACHE_KEY = 'gdtc_admin_usage_stats_cache_v1';
const LOCAL_USERS_KEY = 'gdtc_local_users_v1';
const LOCAL_HISTORY_KEY = 'gdtc_lesson_history_v1';

let inMemoryClientId: string | null = null;

function isAdminEmail(email: string | null | undefined): boolean {
  const clean = String(email || '').trim().toLowerCase();
  return clean === LOCAL_ADMIN_NOTIFICATION_EMAIL || clean === 'quantri@smartplan.pro.vn';
}

export function isAdminUser(user?: AuthUser | null): boolean {
  if (!user) return false;
  return user.role === 'admin' || isAdminEmail(user.email);
}

export function getVietnamDayKey(ts: number = Date.now()): string {
  const vnTime = new Date(ts + 7 * 60 * 60 * 1000);
  const y = vnTime.getUTCFullYear();
  const m = String(vnTime.getUTCMonth() + 1).padStart(2, '0');
  const d = String(vnTime.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function build7DaySeriesFromMap(
  dailyVisits: Record<string, number>,
  now: number = Date.now()
): { series: DailyVisitPoint[]; total7Days: number; keysSet: Set<string> } {
  const series: DailyVisitPoint[] = [];
  const keysSet = new Set<string>();
  let total7Days = 0;
  for (let i = 6; i >= 0; i--) {
    const dateKey = getVietnamDayKey(now - i * DAY_MS);
    const [, mm, dd] = dateKey.split('-');
    const visits = Math.max(0, Number(dailyVisits[dateKey]) || 0);
    keysSet.add(dateKey);
    total7Days += visits;
    series.push({ dateKey, label: `${dd}/${mm}`, visits });
  }
  return { series, total7Days, keysSet };
}

export function getOrCreateClientId(): string {
  if (inMemoryClientId) return inMemoryClientId;
  try {
    const existing = localStorage.getItem(CLIENT_ID_KEY);
    if (existing && /^[a-zA-Z0-9_-]{4,64}$/.test(existing)) {
      inMemoryClientId = existing;
      return existing;
    }
  } catch {}
  const randomPart =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
      : `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  const created = `dev_${randomPart}`;
  inMemoryClientId = created;
  try {
    safeLocalStorageSet(CLIENT_ID_KEY, created);
  } catch {}
  return created;
}

export function detectDeviceType(): ClientDeviceType {
  return detectClientDeviceInfo().deviceType;
}

interface LocalVisitsRecord {
  totalVisits: number;
  dailyVisits: Record<string, number>;
}

function readLocalVisits(): LocalVisitsRecord {
  try {
    const raw = localStorage.getItem(LOCAL_VISITS_KEY);
    if (!raw) return { totalVisits: 0, dailyVisits: {} };
    const parsed = JSON.parse(raw);
    return {
      totalVisits: Math.max(0, Number(parsed?.totalVisits) || 0),
      dailyVisits:
        parsed?.dailyVisits && typeof parsed.dailyVisits === 'object' ? parsed.dailyVisits : {}
    };
  } catch {
    return { totalVisits: 0, dailyVisits: {} };
  }
}

function readLocalLessonHistorySafe(): LessonActivityRecord[] {
  try {
    const raw = localStorage.getItem(LOCAL_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function recordLocalVisitCounter(): boolean {
  try {
    if (sessionStorage.getItem(SESSION_VISIT_MARK_KEY) === '1') {
      return false;
    }
    sessionStorage.setItem(SESSION_VISIT_MARK_KEY, '1');
  } catch {}
  const current = readLocalVisits();
  const today = getVietnamDayKey();
  current.totalVisits += 1;
  current.dailyVisits[today] = (current.dailyVisits[today] || 0) + 1;
  try {
    safeLocalStorageSet(LOCAL_VISITS_KEY, JSON.stringify(current));
  } catch {}
  return true;
}

export function consumeNewVisitFlag(): boolean {
  return recordLocalVisitCounter();
}

export async function pingUsageSession(params: {
  token?: string | null;
  activeTab: string;
  isNewVisit?: boolean;
}): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return false;
  }
  const clientId = getOrCreateClientId();
  const deviceType = detectDeviceType();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json'
  };
  if (params.token && !params.token.startsWith('local_sess_')) {
    headers.Authorization = `Bearer ${params.token}`;
  }

  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timeoutId = controller ? setTimeout(() => controller.abort(), 4500) : null;
  try {
    const res = await fetch('/api/analytics/ping', {
      method: 'POST',
      headers,
      credentials: 'include',
      body: JSON.stringify({
        clientId,
        deviceType,
        activeTab: params.activeTab || 'tab-generator',
        isNewVisit: Boolean(params.isNewVisit)
      }),
      ...(controller ? { signal: controller.signal } : {})
    });
    return res.ok;
  } catch {
    return false;
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
}

function normalizeAccountSnapshot(raw: any): UsageAccountSnapshot {
  const email = String(raw?.email || '').trim().toLowerCase();
  const role: 'teacher' | 'admin' =
    raw?.role === 'admin' || isAdminEmail(email) ? 'admin' : 'teacher';
  const planTier =
    typeof raw?.planTier === 'string' && raw.planTier
      ? raw.planTier
      : role === 'admin'
      ? 'admin_lifetime'
      : 'trial';
  const deviceType: ClientDeviceType =
    raw?.deviceType === 'mobile' || raw?.deviceType === 'tablet' ? raw.deviceType : 'desktop';
  const deviceLabel =
    String(raw?.deviceLabel || '').trim() ||
    (deviceType === 'mobile'
      ? 'Điện thoại'
      : deviceType === 'tablet'
      ? 'Máy tính bảng'
      : 'Máy tính');
  const createdWeeks: number[] = Array.isArray(raw?.createdWeeks)
    ? raw.createdWeeks.map((n: any) => Number(n)).filter((n: number) => n > 0)
    : [];
  const downloadedWeeks: number[] = Array.isArray(raw?.downloadedWeeks)
    ? raw.downloadedWeeks.map((n: any) => Number(n)).filter((n: number) => n > 0)
    : [];
  const createCount = Math.max(0, Number(raw?.createCount) || 0);
  const downloadCount = Math.max(0, Number(raw?.downloadCount) || 0);
  const loginCount = Math.max(1, Number(raw?.loginCount) || Number(raw?.visitsCount) || 1);
  const quota = computeRemainingFreeWeeks({
    planTier,
    createdWeeks,
    downloadedWeeks,
    createCount,
    downloadCount,
    freeWeeksLimit: Number(raw?.freeWeeksLimit) || getFreeExperienceWeeksLimit()
  });
  const deviceBreakdown: CloudDeviceUsageSummary[] = Array.isArray(raw?.deviceBreakdown)
    ? raw.deviceBreakdown
    : [
        {
          deviceLabel,
          deviceType,
          host: String(raw?.host || ''),
          loginCount,
          createCount,
          downloadCount,
          lastSeenAt: Number(raw?.lastSeenAt) || Date.now()
        }
      ];

  return {
    id: String(raw?.id || email),
    email,
    fullName: String(raw?.fullName || email.split('@')[0] || 'Giáo viên'),
    schoolName: String(raw?.schoolName || ''),
    role,
    planTier,
    deviceType,
    deviceLabel,
    host: String(raw?.host || ''),
    activeTab: String(raw?.activeTab || ''),
    lastSeenAt: Number(raw?.lastSeenAt) || Date.now(),
    createdAt: Number(raw?.createdAt) || Number(raw?.lastSeenAt) || Date.now(),
    visitsCount: Math.max(loginCount, Number(raw?.visitsCount) || 1),
    loginCount,
    createCount,
    downloadCount,
    createdWeeks,
    downloadedWeeks,
    usedFreeWeeksCount: quota.usedFreeWeeksCount,
    freeWeeksLimit: quota.freeWeeksLimit,
    remainingFreeWeeks: quota.remainingFreeWeeks,
    deviceBreakdown,
    isOnline: Boolean(raw?.isOnline)
  };
}

function summarizeDeviceTotals(accounts: UsageAccountSnapshot[]): {
  uniqueDevices: number;
  mobileDevicesCount: number;
  tabletDevicesCount: number;
  desktopDevicesCount: number;
} {
  const seen = new Map<string, ClientDeviceType>();
  for (const acc of accounts) {
    if (acc.deviceBreakdown && acc.deviceBreakdown.length > 0) {
      for (const d of acc.deviceBreakdown) {
        const key = `${acc.email}::${d.deviceType}::${d.deviceLabel}`;
        seen.set(key, d.deviceType);
      }
    } else {
      const key = `${acc.email}::${acc.deviceType}::${acc.deviceLabel}`;
      seen.set(key, acc.deviceType);
    }
  }
  let mobileDevicesCount = 0;
  let tabletDevicesCount = 0;
  let desktopDevicesCount = 0;
  for (const dt of seen.values()) {
    if (dt === 'mobile') mobileDevicesCount++;
    else if (dt === 'tablet') tabletDevicesCount++;
    else desktopDevicesCount++;
  }
  return {
    uniqueDevices: seen.size,
    mobileDevicesCount,
    tabletDevicesCount,
    desktopDevicesCount
  };
}

function normalizeStatsPayload(raw: any, source: AdminUsageStats['source']): AdminUsageStats {
  const now = Number(raw?.serverTime) || Date.now();
  const todayKey = getVietnamDayKey(now);
  const recentAccounts: UsageAccountSnapshot[] = Array.isArray(raw?.recentAccounts)
    ? raw.recentAccounts.map(normalizeAccountSnapshot)
    : [];
  const activeAccounts: UsageAccountSnapshot[] = Array.isArray(raw?.activeAccounts)
    ? raw.activeAccounts.map(normalizeAccountSnapshot)
    : recentAccounts.filter((a) => a.isOnline);
  const todayVisits = Math.max(0, Number(raw?.todayVisits) || 0);
  const fallbackSeries = build7DaySeriesFromMap({ [todayKey]: todayVisits }, now);
  const last7DaysSeries: DailyVisitPoint[] =
    Array.isArray(raw?.last7DaysSeries) && raw.last7DaysSeries.length === 7
      ? raw.last7DaysSeries
      : fallbackSeries.series;
  const last7DaysVisits =
    typeof raw?.last7DaysVisits === 'number'
      ? Math.max(0, raw.last7DaysVisits)
      : last7DaysSeries.reduce((sum, item) => sum + (Number(item.visits) || 0), 0);
  const totalLoggedInAccounts =
    typeof raw?.totalLoggedInAccounts === 'number'
      ? raw.totalLoggedInAccounts
      : typeof raw?.totalRegisteredAccounts === 'number'
      ? raw.totalRegisteredAccounts
      : recentAccounts.length;
  const loggedInTodayCount =
    typeof raw?.loggedInTodayCount === 'number'
      ? raw.loggedInTodayCount
      : recentAccounts.filter(
          (a) => a.isOnline || (a.lastSeenAt > 0 && getVietnamDayKey(a.lastSeenAt) === todayKey)
        ).length;
  const loggedIn7DaysCount =
    typeof raw?.loggedIn7DaysCount === 'number'
      ? raw.loggedIn7DaysCount
      : recentAccounts.filter(
          (a) =>
            a.isOnline ||
            (a.lastSeenAt > 0 && fallbackSeries.keysSet.has(getVietnamDayKey(a.lastSeenAt)))
        ).length;

  const devTotals = summarizeDeviceTotals(recentAccounts);
  const totalCreates =
    typeof raw?.totalCreates === 'number'
      ? raw.totalCreates
      : recentAccounts.reduce((s, a) => s + a.createCount, 0);
  const totalDownloads =
    typeof raw?.totalDownloads === 'number'
      ? raw.totalDownloads
      : recentAccounts.reduce((s, a) => s + a.downloadCount, 0);

  return {
    totalVisits: Math.max(0, Number(raw?.totalVisits) || 0),
    todayVisits,
    last7DaysVisits,
    last7DaysSeries,
    uniqueDevices: Math.max(Number(raw?.uniqueDevices) || 0, devTotals.uniqueDevices),
    mobileDevicesCount:
      typeof raw?.mobileDevicesCount === 'number'
        ? raw.mobileDevicesCount
        : devTotals.mobileDevicesCount,
    tabletDevicesCount:
      typeof raw?.tabletDevicesCount === 'number'
        ? raw.tabletDevicesCount
        : devTotals.tabletDevicesCount,
    desktopDevicesCount:
      typeof raw?.desktopDevicesCount === 'number'
        ? raw.desktopDevicesCount
        : devTotals.desktopDevicesCount,
    totalCreates,
    totalDownloads,
    onlineAccountsCount:
      typeof raw?.onlineAccountsCount === 'number'
        ? raw.onlineAccountsCount
        : activeAccounts.length,
    onlineGuestsCount: Math.max(0, Number(raw?.onlineGuestsCount) || 0),
    totalRegisteredAccounts: totalLoggedInAccounts,
    totalLoggedInAccounts,
    loggedInTodayCount,
    loggedIn7DaysCount,
    activeAccounts,
    recentAccounts,
    serverTime: now,
    source,
    needsCloudAdminAuth: Boolean(raw?.needsCloudAdminAuth),
    cloudEventsCount: Number(raw?.cloudEventsCount) || undefined,
    cachedAt: Number(raw?.cachedAt) || Date.now()
  };
}

function readCachedAdminStats(): AdminUsageStats | null {
  try {
    const raw = localStorage.getItem(ADMIN_STATS_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || typeof parsed.totalVisits !== 'number') {
      return null;
    }
    return normalizeStatsPayload(parsed, 'offline-cache');
  } catch {
    return null;
  }
}

function buildLocalFallbackStats(
  currentUser: AuthUser | null,
  activeTab: string,
  needsCloudAdminAuth = false
): AdminUsageStats {
  const localVisits = readLocalVisits();
  const localHistory = readLocalLessonHistorySafe();
  const now = Date.now();
  const todayKey = getVietnamDayKey(now);
  const currentDevice = detectClientDeviceInfo();
  const freeWeeksLimit = getFreeExperienceWeeksLimit();
  const { series: last7DaysSeries, total7Days, keysSet } = build7DaySeriesFromMap(
    localVisits.dailyVisits,
    now
  );
  const accountsMap = new Map<string, UsageAccountSnapshot>();

  const enrichCountsFromHistory = (emailLower: string) => {
    const mine = localHistory.filter((h) => String(h.email || '').toLowerCase() === emailLower);
    let createCount = 0;
    let downloadCount = 0;
    const createdWeeks: number[] = [];
    const downloadedWeeks: number[] = [];
    const devMap = new Map<string, CloudDeviceUsageSummary>();

    for (const item of mine) {
      const dt: ClientDeviceType =
        item.deviceType === 'mobile' || item.deviceType === 'tablet'
          ? item.deviceType
          : currentDevice.deviceType;
      const dl = item.deviceLabel || currentDevice.deviceLabel;
      const key = `${dt}::${dl}`;
      let d = devMap.get(key);
      if (!d) {
        d = {
          deviceLabel: dl,
          deviceType: dt,
          host: item.host || currentDevice.host,
          loginCount: 1,
          createCount: 0,
          downloadCount: 0,
          lastSeenAt: item.createdAt || now
        };
        devMap.set(key, d);
      }
      if (item.action === 'created') {
        createCount++;
        d.createCount++;
        if (item.week > 0 && !createdWeeks.includes(item.week)) createdWeeks.push(item.week);
      } else if (isDownloadAction(item.action)) {
        downloadCount++;
        d.downloadCount++;
        if (item.week > 0 && !downloadedWeeks.includes(item.week)) downloadedWeeks.push(item.week);
      }
      if ((item.createdAt || 0) > d.lastSeenAt) d.lastSeenAt = item.createdAt;
    }

    return {
      createCount,
      downloadCount,
      createdWeeks: createdWeeks.sort((a, b) => a - b),
      downloadedWeeks: downloadedWeeks.sort((a, b) => a - b),
      deviceBreakdown: Array.from(devMap.values())
    };
  };

  try {
    const rawUsers = localStorage.getItem(LOCAL_USERS_KEY);
    const parsed = rawUsers ? JSON.parse(rawUsers) : [];
    if (Array.isArray(parsed)) {
      for (const u of parsed) {
        if (!u?.email) continue;
        const emailKey = String(u.email).toLowerCase();
        const isCurrent = Boolean(currentUser && currentUser.email.toLowerCase() === emailKey);
        const role: 'teacher' | 'admin' =
          isAdminEmail(emailKey) || u.role === 'admin' ? 'admin' : 'teacher';
        const planTier = u.planTier || (role === 'admin' ? 'admin_lifetime' : 'trial');
        const hist = enrichCountsFromHistory(emailKey);
        const quota = computeRemainingFreeWeeks({
          planTier,
          createdWeeks: hist.createdWeeks,
          downloadedWeeks: hist.downloadedWeeks,
          createCount: hist.createCount,
          downloadCount: hist.downloadCount,
          freeWeeksLimit
        });
        const deviceBreakdown: CloudDeviceUsageSummary[] =
          hist.deviceBreakdown.length > 0
            ? hist.deviceBreakdown
            : [
                {
                  deviceLabel: currentDevice.deviceLabel,
                  deviceType: currentDevice.deviceType,
                  host: currentDevice.host,
                  loginCount: 1,
                  createCount: hist.createCount,
                  downloadCount: hist.downloadCount,
                  lastSeenAt: isCurrent ? now : Number(u.lastLoginAt || u.createdAt || now)
                }
              ];

        accountsMap.set(emailKey, {
          id: String(u.id || emailKey),
          email: String(u.email),
          fullName: String(u.fullName || emailKey.split('@')[0]),
          schoolName: String(u.schoolName || ''),
          role,
          planTier,
          deviceType: deviceBreakdown[0].deviceType,
          deviceLabel: deviceBreakdown[0].deviceLabel,
          host: deviceBreakdown[0].host,
          activeTab: isCurrent ? activeTab : '',
          lastSeenAt: isCurrent ? now : Number(u.lastLoginAt || u.createdAt || now),
          createdAt: Number(u.createdAt || now),
          visitsCount: 1,
          loginCount: 1,
          createCount: hist.createCount,
          downloadCount: hist.downloadCount,
          createdWeeks: hist.createdWeeks,
          downloadedWeeks: hist.downloadedWeeks,
          usedFreeWeeksCount: quota.usedFreeWeeksCount,
          freeWeeksLimit: quota.freeWeeksLimit,
          remainingFreeWeeks: quota.remainingFreeWeeks,
          deviceBreakdown,
          isOnline: isCurrent
        });
      }
    }
  } catch {}

  if (currentUser) {
    const emailKey = currentUser.email.toLowerCase();
    const hist = enrichCountsFromHistory(emailKey);
    const planTier =
      currentUser.planTier || (currentUser.role === 'admin' ? 'admin_lifetime' : 'trial');
    const createCount = Math.max(currentUser.createCount || 0, hist.createCount);
    const downloadCount = Math.max(currentUser.downloadCount || 0, hist.downloadCount);
    const createdWeeks = Array.from(
      new Set([...(currentUser.createdWeeks || []), ...hist.createdWeeks])
    ).sort((a, b) => a - b);
    const downloadedWeeks = Array.from(
      new Set([...(currentUser.downloadedWeeks || []), ...hist.downloadedWeeks])
    ).sort((a, b) => a - b);
    const quota = computeRemainingFreeWeeks({
      planTier,
      createdWeeks,
      downloadedWeeks,
      createCount,
      downloadCount,
      freeWeeksLimit
    });
    const loginCount = Math.max(1, localVisits.totalVisits);

    accountsMap.set(emailKey, {
      id: currentUser.id,
      email: currentUser.email,
      fullName: currentUser.fullName,
      schoolName: currentUser.schoolName || '',
      role: currentUser.role,
      planTier,
      deviceType: currentDevice.deviceType,
      deviceLabel: currentDevice.deviceLabel,
      host: currentDevice.host,
      activeTab,
      lastSeenAt: now,
      createdAt: currentUser.createdAt || now,
      visitsCount: loginCount,
      loginCount,
      createCount,
      downloadCount,
      createdWeeks,
      downloadedWeeks,
      usedFreeWeeksCount: quota.usedFreeWeeksCount,
      freeWeeksLimit: quota.freeWeeksLimit,
      remainingFreeWeeks: quota.remainingFreeWeeks,
      deviceBreakdown: [
        {
          deviceLabel: currentDevice.deviceLabel,
          deviceType: currentDevice.deviceType,
          host: currentDevice.host,
          loginCount,
          createCount,
          downloadCount,
          lastSeenAt: now
        }
      ],
      isOnline: true
    });
  }

  const recentAccounts = Array.from(accountsMap.values()).sort((a, b) => {
    if (a.isOnline !== b.isOnline) return a.isOnline ? -1 : 1;
    return b.lastSeenAt - a.lastSeenAt;
  });
  const activeAccounts = recentAccounts.filter((a) => a.isOnline);
  const loggedInTodayCount = recentAccounts.filter(
    (a) => a.isOnline || getVietnamDayKey(a.lastSeenAt) === todayKey
  ).length;
  const loggedIn7DaysCount = recentAccounts.filter(
    (a) => a.isOnline || keysSet.has(getVietnamDayKey(a.lastSeenAt))
  ).length;
  const devTotals = summarizeDeviceTotals(recentAccounts);

  return {
    totalVisits: Math.max(1, localVisits.totalVisits),
    todayVisits: Math.max(1, localVisits.dailyVisits[todayKey] || 0),
    last7DaysVisits: Math.max(1, total7Days),
    last7DaysSeries,
    uniqueDevices: Math.max(1, devTotals.uniqueDevices),
    mobileDevicesCount: devTotals.mobileDevicesCount,
    tabletDevicesCount: devTotals.tabletDevicesCount,
    desktopDevicesCount: Math.max(
      devTotals.desktopDevicesCount,
      currentDevice.deviceType === 'desktop' ? 1 : 0
    ),
    totalCreates: recentAccounts.reduce((s, a) => s + a.createCount, 0),
    totalDownloads: recentAccounts.reduce((s, a) => s + a.downloadCount, 0),
    onlineAccountsCount: activeAccounts.length,
    onlineGuestsCount: 0,
    totalRegisteredAccounts: recentAccounts.length,
    totalLoggedInAccounts: recentAccounts.length,
    loggedInTodayCount,
    loggedIn7DaysCount,
    activeAccounts,
    recentAccounts,
    serverTime: now,
    source: 'local',
    needsCloudAdminAuth,
    cachedAt: now
  };
}

/**
 * Build comprehensive cross-device stats directly from Cloud Firestore `usage_events`
 * (captures every mobile, tablet, and desktop login/create/download on Vercel & AI Studio).
 */
function buildCloudFirestoreStats(
  events: CloudUsageEventRecord[],
  currentUser: AuthUser | null,
  activeTab: string,
  serverStats: AdminUsageStats | null
): AdminUsageStats {
  const now = Date.now();
  const todayKey = getVietnamDayKey(now);
  const { accountsByEmail } = aggregateCloudEvents(events);
  const currentDevice = detectClientDeviceInfo();
  const freeWeeksLimit = getFreeExperienceWeeksLimit();

  // Compute daily visits from real login events (or first activity per email+day if no login event in window)
  const dailyVisits: Record<string, number> = {};
  const seenActivityDaysWithoutLogin = new Set<string>();
  let totalLoginEvents = 0;

  for (const ev of events) {
    const dk = getVietnamDayKey(ev.createdAt);
    if (ev.eventType === 'login') {
      dailyVisits[dk] = (dailyVisits[dk] || 0) + 1;
      totalLoginEvents++;
    } else {
      const marker = `${ev.email}::${dk}`;
      if (!seenActivityDaysWithoutLogin.has(marker)) {
        seenActivityDaysWithoutLogin.add(marker);
      }
    }
  }

  // If older events only had creates/downloads without login rows, ensure those days still show up cleanly
  for (const marker of seenActivityDaysWithoutLogin) {
    const dk = marker.split('::')[1];
    if (!dailyVisits[dk]) {
      dailyVisits[dk] = 1;
    }
  }

  const { series: last7DaysSeries, total7Days, keysSet } = build7DaySeriesFromMap(dailyVisits, now);
  const accountsMap = new Map<string, UsageAccountSnapshot>();

  // Seed with serverStats accounts if Express server also responded
  if (serverStats) {
    for (const acc of serverStats.recentAccounts) {
      accountsMap.set(acc.email.toLowerCase(), acc);
    }
  }

  // Merge all Cloud Firestore accounts (source of truth for Vercel mobile + desktop!)
  for (const [emailKey, cloudAcc] of accountsByEmail.entries()) {
    const existing = accountsMap.get(emailKey);
    const isCurrentAdmin = Boolean(currentUser && currentUser.email.toLowerCase() === emailKey);
    const lastSeenAt = Math.max(
      cloudAcc.lastLoginAt,
      existing?.lastSeenAt || 0,
      isCurrentAdmin ? now : 0
    );
    const isOnline = isCurrentAdmin || now - lastSeenAt <= ONLINE_WINDOW_MS;
    const role: 'teacher' | 'admin' =
      isAdminEmail(emailKey) ||
      cloudAcc.planTier === 'admin_lifetime' ||
      existing?.role === 'admin'
        ? 'admin'
        : 'teacher';
    const planTier =
      role === 'admin'
        ? 'admin_lifetime'
        : cloudAcc.planTier || existing?.planTier || 'trial';
    const createdWeeks = Array.from(
      new Set([...(existing?.createdWeeks || []), ...cloudAcc.createdWeeks])
    ).sort((a, b) => a - b);
    const downloadedWeeks = Array.from(
      new Set([...(existing?.downloadedWeeks || []), ...cloudAcc.downloadedWeeks])
    ).sort((a, b) => a - b);
    const createCount = Math.max(existing?.createCount || 0, cloudAcc.createCount);
    const downloadCount = Math.max(existing?.downloadCount || 0, cloudAcc.downloadCount);
    const loginCount = Math.max(existing?.loginCount || 0, cloudAcc.loginCount);
    const quota = computeRemainingFreeWeeks({
      planTier,
      createdWeeks,
      downloadedWeeks,
      createCount,
      downloadCount,
      freeWeeksLimit
    });

    accountsMap.set(emailKey, {
      id: existing?.id || `cloud_${emailKey}`,
      email: cloudAcc.email,
      fullName: cloudAcc.fullName || existing?.fullName || emailKey.split('@')[0],
      schoolName: cloudAcc.schoolName || existing?.schoolName || '',
      role,
      planTier,
      deviceType: cloudAcc.lastDeviceType,
      deviceLabel: cloudAcc.lastDeviceLabel,
      host: cloudAcc.lastHost || existing?.host || '',
      activeTab: isCurrentAdmin ? activeTab : existing?.activeTab || '',
      lastSeenAt,
      createdAt: Math.min(cloudAcc.firstSeenAt, existing?.createdAt || cloudAcc.firstSeenAt),
      visitsCount: loginCount,
      loginCount,
      createCount,
      downloadCount,
      createdWeeks,
      downloadedWeeks,
      usedFreeWeeksCount: quota.usedFreeWeeksCount,
      freeWeeksLimit: quota.freeWeeksLimit,
      remainingFreeWeeks: quota.remainingFreeWeeks,
      deviceBreakdown: cloudAcc.deviceBreakdown,
      isOnline
    });
  }

  // Ensure current logged-in Admin always appears online
  if (currentUser) {
    const emailKey = currentUser.email.toLowerCase();
    if (!accountsMap.has(emailKey)) {
      accountsMap.set(emailKey, {
        id: currentUser.id,
        email: currentUser.email,
        fullName: currentUser.fullName,
        schoolName: currentUser.schoolName || '',
        role: currentUser.role,
        planTier: currentUser.planTier || 'admin_lifetime',
        deviceType: currentDevice.deviceType,
        deviceLabel: currentDevice.deviceLabel,
        host: currentDevice.host,
        activeTab,
        lastSeenAt: now,
        createdAt: currentUser.createdAt || now,
        visitsCount: 1,
        loginCount: 1,
        createCount: currentUser.createCount || 0,
        downloadCount: currentUser.downloadCount || 0,
        createdWeeks: currentUser.createdWeeks || [],
        downloadedWeeks: currentUser.downloadedWeeks || [],
        usedFreeWeeksCount: 0,
        freeWeeksLimit,
        remainingFreeWeeks: freeWeeksLimit,
        deviceBreakdown: [
          {
            deviceLabel: currentDevice.deviceLabel,
            deviceType: currentDevice.deviceType,
            host: currentDevice.host,
            loginCount: 1,
            createCount: currentUser.createCount || 0,
            downloadCount: currentUser.downloadCount || 0,
            lastSeenAt: now
          }
        ],
        isOnline: true
      });
    }
  }

  const recentAccounts = Array.from(accountsMap.values()).sort((a, b) => {
    if (a.isOnline !== b.isOnline) return a.isOnline ? -1 : 1;
    return b.lastSeenAt - a.lastSeenAt;
  });
  const activeAccounts = recentAccounts.filter((a) => a.isOnline);
  const loggedInTodayCount = recentAccounts.filter(
    (a) => a.isOnline || getVietnamDayKey(a.lastSeenAt) === todayKey
  ).length;
  const loggedIn7DaysCount = recentAccounts.filter(
    (a) => a.isOnline || keysSet.has(getVietnamDayKey(a.lastSeenAt))
  ).length;

  const devTotals = summarizeDeviceTotals(recentAccounts);
  const totalCreates = recentAccounts.reduce((s, a) => s + a.createCount, 0);
  const totalDownloads = recentAccounts.reduce((s, a) => s + a.downloadCount, 0);
  const totalLoginsSum = recentAccounts.reduce((s, a) => s + a.loginCount, 0);

  return {
    totalVisits: Math.max(totalLoginEvents, totalLoginsSum, serverStats?.totalVisits || 0),
    todayVisits: Math.max(dailyVisits[todayKey] || 0, serverStats?.todayVisits || 0),
    last7DaysVisits: Math.max(total7Days, serverStats?.last7DaysVisits || 0),
    last7DaysSeries,
    uniqueDevices: Math.max(devTotals.uniqueDevices, 1),
    mobileDevicesCount: devTotals.mobileDevicesCount,
    tabletDevicesCount: devTotals.tabletDevicesCount,
    desktopDevicesCount: devTotals.desktopDevicesCount,
    totalCreates,
    totalDownloads,
    onlineAccountsCount: activeAccounts.length,
    onlineGuestsCount: serverStats?.onlineGuestsCount || 0,
    totalRegisteredAccounts: recentAccounts.length,
    totalLoggedInAccounts: recentAccounts.length,
    loggedInTodayCount,
    loggedIn7DaysCount,
    activeAccounts,
    recentAccounts,
    serverTime: now,
    source: 'cloud-firestore',
    needsCloudAdminAuth: false,
    cloudEventsCount: events.length,
    cachedAt: now
  };
}

let inflightAdminStatsPromise: Promise<AdminUsageStats | null> | null = null;

export async function fetchAdminUsageStats(params: {
  token?: string | null;
  authUser: AuthUser | null;
  activeTab: string;
  forceRefresh?: boolean;
}): Promise<AdminUsageStats | null> {
  if (!isAdminUser(params.authUser)) return null;
  if (inflightAdminStatsPromise && !params.forceRefresh) return inflightAdminStatsPromise;

  const run = async (): Promise<AdminUsageStats | null> => {
    const offlineFallback = (
      needsCloudAdminAuth = false,
      cloudError?: string
    ): AdminUsageStats => {
      const cached = readCachedAdminStats();
      if (cached) return { ...cached, needsCloudAdminAuth, cloudError };
      return {
        ...buildLocalFallbackStats(params.authUser, params.activeTab, needsCloudAdminAuth),
        cloudError
      };
    };

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      return offlineFallback(false, 'offline');
    }

    // 1. Query Cloud Firestore (works directly on Vercel across all phones & PCs!)
    const cloudPromise = fetchAdminCloudUsageEvents(500, { force: params.forceRefresh }).catch((err) => {
      const rawMsg = err instanceof Error ? err.message : String(err || 'cloud_error');
      const isPermErr = /permission-denied|insufficient permissions|unauthenticated/i.test(rawMsg);
      return {
        needsAdminAuth: isPermErr,
        events: [] as CloudUsageEventRecord[],
        error: rawMsg
      };
    });

    // 2. Optionally query local Express API in parallel (succeeds on AI Studio dev server, 404s fast on Vercel)
    const serverPromise = (async (): Promise<AdminUsageStats | null> => {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (params.token && !params.token.startsWith('local_sess_')) {
        headers.Authorization = `Bearer ${params.token}`;
      }
      const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timeoutId = controller ? setTimeout(() => controller.abort(), 3200) : null;
      try {
        const res = await fetch('/api/admin/usage-stats', {
          method: 'GET',
          headers,
          credentials: 'include',
          ...(controller ? { signal: controller.signal } : {})
        });
        const contentType = (res.headers.get('content-type') || '').toLowerCase();
        if (!res.ok || !contentType.includes('application/json')) return null;
        const data = await res.json();
        if (!data?.success || !data?.stats) return null;
        return normalizeStatsPayload({ ...data.stats, cachedAt: Date.now() }, 'server');
      } catch {
        return null;
      } finally {
        if (timeoutId) clearTimeout(timeoutId);
      }
    })();

    const [cloudRes, serverStats] = await Promise.all([cloudPromise, serverPromise]);

    // If Cloud Firestore Admin auth is active, ALWAYS use Cloud Firestore merged with serverStats!
    if (!cloudRes.needsAdminAuth && !cloudRes.error) {
      const stats = buildCloudFirestoreStats(
        cloudRes.events,
        params.authUser,
        params.activeTab,
        serverStats
      );
      try {
        safeLocalStorageSet(ADMIN_STATS_CACHE_KEY, JSON.stringify(stats));
      } catch {}
      return stats;
    }

    // If Express server succeeded (AI Studio), return server stats with needsCloudAdminAuth & cloudError flags
    if (serverStats) {
      const merged: AdminUsageStats = {
        ...serverStats,
        needsCloudAdminAuth: cloudRes.needsAdminAuth,
        cloudError: cloudRes.error
      };
      // Only overwrite local cache if server has richer data or no cache exists
      try {
        const prevCache = readCachedAdminStats();
        if (!prevCache || merged.totalVisits >= prevCache.totalVisits) {
          safeLocalStorageSet(ADMIN_STATS_CACHE_KEY, JSON.stringify(merged));
        }
      } catch {}
      return merged;
    }

    // Static Vercel deployment where Admin hasn't connected Cloud Admin yet or Cloud read temporarily failed
    const needsAuthFromErr =
      cloudRes.needsAdminAuth ||
      /permission-denied|insufficient permissions|unauthenticated/i.test(cloudRes.error || '');
    return offlineFallback(needsAuthFromErr, cloudRes.error);
  };

  inflightAdminStatsPromise = run().finally(() => {
    inflightAdminStatsPromise = null;
  });
  return inflightAdminStatsPromise;
}

export const TAB_DISPLAY_LABELS: Record<string, string> = {
  'tab-scan': 'Quét SGK',
  'tab-library': 'Thư viện ảnh',
  'tab-sample': 'Giáo án mẫu',
  'tab-scenario': 'Kịch bản',
  'tab-generator': 'Sinh Giáo Án',
  'tab-export': 'Xem & In Word',
  'tab-template-lab': 'Thử mẫu riêng',
  'tab-about': 'Giới thiệu',
  'tab-feedback': 'Góp ý'
};

export function formatRelativeTimeVi(ts?: number, referenceNow?: number): string {
  if (!ts) return 'Chưa rõ';
  const diffSec = Math.max(0, Math.floor(((referenceNow || Date.now()) - ts) / 1000));
  if (diffSec < 60) return 'Vừa xong';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} phút trước`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour} giờ trước`;
  const diffDay = Math.floor(diffHour / 24);
  if (diffDay < 30) return `${diffDay} ngày trước`;
  return new Date(ts).toLocaleDateString('vi-VN');
}

export function formatLoginDateTimeVi(ts?: number, referenceNow?: number): string {
  if (!ts) return 'Chưa rõ';
  const now = referenceNow || Date.now();
  const d = new Date(ts);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  if (getVietnamDayKey(ts) === getVietnamDayKey(now)) {
    return `Hôm nay ${hh}:${mm}`;
  }
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  return `${day}/${month} · ${hh}:${mm}`;
}
