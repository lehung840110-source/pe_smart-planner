import type { AuthUser } from '../contexts/AuthContext';
import { safeLocalStorageSet } from '../utils/db';
import { LOCAL_ADMIN_NOTIFICATION_EMAIL } from '../utils/localAuthFallback';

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
  deviceType: 'mobile' | 'desktop';
  activeTab: string;
  lastSeenAt: number;
  createdAt: number;
  visitsCount: number;
  isOnline: boolean;
}

export interface AdminUsageStats {
  totalVisits: number;
  todayVisits: number;
  last7DaysVisits: number;
  last7DaysSeries: DailyVisitPoint[];
  uniqueDevices: number;
  onlineAccountsCount: number;
  onlineGuestsCount: number;
  totalRegisteredAccounts: number;
  totalLoggedInAccounts: number;
  loggedInTodayCount: number;
  loggedIn7DaysCount: number;
  activeAccounts: UsageAccountSnapshot[];
  recentAccounts: UsageAccountSnapshot[];
  serverTime: number;
  source: 'server' | 'offline-cache' | 'local';
  cachedAt?: number;
}

const DAY_MS = 24 * 60 * 60 * 1000;
const CLIENT_ID_KEY = 'gdtc_usage_client_id_v1';
const SESSION_VISIT_MARK_KEY = 'gdtc_usage_session_visited_v1';
const LOCAL_VISITS_KEY = 'gdtc_local_usage_visits_v1';
const ADMIN_STATS_CACHE_KEY = 'gdtc_admin_usage_stats_cache_v1';
const LOCAL_USERS_KEY = 'gdtc_local_users_v1';

let inMemoryClientId: string | null = null;

export function isAdminUser(user?: AuthUser | null): boolean {
  if (!user) return false;
  return (
    user.role === 'admin' ||
    String(user.email || '').trim().toLowerCase() === LOCAL_ADMIN_NOTIFICATION_EMAIL
  );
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

export function detectDeviceType(): 'mobile' | 'desktop' {
  if (typeof window === 'undefined') return 'desktop';
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent || '' : '';
  if (/Android|iPhone|iPad|iPod|Mobile|Opera Mini|IEMobile/i.test(ua)) return 'mobile';
  return window.innerWidth < 768 ? 'mobile' : 'desktop';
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
      dailyVisits: parsed?.dailyVisits && typeof parsed.dailyVisits === 'object' ? parsed.dailyVisits : {}
    };
  } catch {
    return { totalVisits: 0, dailyVisits: {} };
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
  const timeoutId = controller ? setTimeout(() => controller.abort(), 5000) : null;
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

function normalizeStatsPayload(raw: any, source: AdminUsageStats['source']): AdminUsageStats {
  const now = Number(raw?.serverTime) || Date.now();
  const todayKey = getVietnamDayKey(now);
  const recentAccounts: UsageAccountSnapshot[] = Array.isArray(raw?.recentAccounts) ? raw.recentAccounts : [];
  const activeAccounts: UsageAccountSnapshot[] = Array.isArray(raw?.activeAccounts)
    ? raw.activeAccounts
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
          (a) => a.isOnline || (a.lastSeenAt > 0 && fallbackSeries.keysSet.has(getVietnamDayKey(a.lastSeenAt)))
        ).length;

  return {
    totalVisits: Math.max(0, Number(raw?.totalVisits) || 0),
    todayVisits,
    last7DaysVisits,
    last7DaysSeries,
    uniqueDevices: Math.max(0, Number(raw?.uniqueDevices) || 0),
    onlineAccountsCount:
      typeof raw?.onlineAccountsCount === 'number' ? raw.onlineAccountsCount : activeAccounts.length,
    onlineGuestsCount: Math.max(0, Number(raw?.onlineGuestsCount) || 0),
    totalRegisteredAccounts: totalLoggedInAccounts,
    totalLoggedInAccounts,
    loggedInTodayCount,
    loggedIn7DaysCount,
    activeAccounts,
    recentAccounts,
    serverTime: now,
    source,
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

function buildLocalFallbackStats(currentUser: AuthUser | null, activeTab: string): AdminUsageStats {
  const localVisits = readLocalVisits();
  const now = Date.now();
  const todayKey = getVietnamDayKey(now);
  const { series: last7DaysSeries, total7Days, keysSet } = build7DaySeriesFromMap(
    localVisits.dailyVisits,
    now
  );
  const accountsMap = new Map<string, UsageAccountSnapshot>();

  try {
    const rawUsers = localStorage.getItem(LOCAL_USERS_KEY);
    const parsed = rawUsers ? JSON.parse(rawUsers) : [];
    if (Array.isArray(parsed)) {
      for (const u of parsed) {
        if (!u?.email) continue;
        const emailKey = String(u.email).toLowerCase();
        const isCurrent = currentUser && currentUser.email.toLowerCase() === emailKey;
        accountsMap.set(emailKey, {
          id: String(u.id || emailKey),
          email: String(u.email),
          fullName: String(u.fullName || emailKey.split('@')[0]),
          schoolName: String(u.schoolName || ''),
          role: emailKey === LOCAL_ADMIN_NOTIFICATION_EMAIL || u.role === 'admin' ? 'admin' : 'teacher',
          deviceType: detectDeviceType(),
          activeTab: isCurrent ? activeTab : '',
          lastSeenAt: isCurrent ? now : Number(u.lastLoginAt || u.createdAt || now),
          createdAt: Number(u.createdAt || now),
          visitsCount: 1,
          isOnline: Boolean(isCurrent)
        });
      }
    }
  } catch {}

  if (currentUser) {
    const emailKey = currentUser.email.toLowerCase();
    accountsMap.set(emailKey, {
      id: currentUser.id,
      email: currentUser.email,
      fullName: currentUser.fullName,
      schoolName: currentUser.schoolName || '',
      role: currentUser.role,
      deviceType: detectDeviceType(),
      activeTab,
      lastSeenAt: now,
      createdAt: currentUser.createdAt || now,
      visitsCount: Math.max(1, localVisits.totalVisits),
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

  return {
    totalVisits: Math.max(1, localVisits.totalVisits),
    todayVisits: Math.max(1, localVisits.dailyVisits[todayKey] || 0),
    last7DaysVisits: Math.max(1, total7Days),
    last7DaysSeries,
    uniqueDevices: 1,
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
    cachedAt: now
  };
}

let inflightAdminStatsPromise: Promise<AdminUsageStats | null> | null = null;

export async function fetchAdminUsageStats(params: {
  token?: string | null;
  authUser: AuthUser | null;
  activeTab: string;
}): Promise<AdminUsageStats | null> {
  if (!isAdminUser(params.authUser)) return null;
  if (inflightAdminStatsPromise) return inflightAdminStatsPromise;

  const run = async (): Promise<AdminUsageStats | null> => {
    const offlineFallback = (): AdminUsageStats => {
      const cached = readCachedAdminStats();
      if (cached) return cached;
      return buildLocalFallbackStats(params.authUser, params.activeTab);
    };

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      return offlineFallback();
    }

    const headers: Record<string, string> = {
      'Content-Type': 'application/json'
    };
    if (params.token && !params.token.startsWith('local_sess_')) {
      headers.Authorization = `Bearer ${params.token}`;
    }

    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timeoutId = controller ? setTimeout(() => controller.abort(), 5500) : null;
    try {
      const res = await fetch('/api/admin/usage-stats', {
        method: 'GET',
        headers,
        credentials: 'include',
        ...(controller ? { signal: controller.signal } : {})
      });
      const contentType = (res.headers.get('content-type') || '').toLowerCase();
      if (!res.ok || !contentType.includes('application/json')) {
        return offlineFallback();
      }
      const data = await res.json();
      if (!data?.success || !data?.stats) {
        return offlineFallback();
      }
      const stats = normalizeStatsPayload(
        { ...data.stats, cachedAt: Date.now() },
        'server'
      );
      try {
        safeLocalStorageSet(ADMIN_STATS_CACHE_KEY, JSON.stringify(stats));
      } catch {}
      return stats;
    } catch {
      return offlineFallback();
    } finally {
      if (timeoutId) clearTimeout(timeoutId);
    }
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
