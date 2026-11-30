import {
  collection,
  doc,
  setDoc,
  getDocs,
  query,
  orderBy,
  limit,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import {
  db,
  auth,
  OperationType,
  handleFirestoreError,
  isFirebaseAdminUser,
  isFirestoreQuotaExceededError,
  isFirestoreWriteQuotaExhausted,
  markFirestoreWriteQuotaExhausted,
} from '../firebase';
import { detectClientDeviceInfo, ClientDeviceType } from '../utils/deviceInfo';
import type { LessonActivityAction, LessonActivityRecord } from '../contexts/AuthContext';
import { loadCachedAppConfig } from './appConfigService';

export type CloudUsageEventType = 'login' | LessonActivityAction;

export interface CloudUsageEventRecord {
  id: string;
  eventType: CloudUsageEventType;
  email: string;
  fullName: string;
  schoolName: string;
  planTier: string;
  week: number;
  gradeLabel: string;
  title: string;
  source: string;
  deviceType: ClientDeviceType;
  deviceLabel: string;
  host: string;
  createdAt: number;
}

export interface CloudDeviceUsageSummary {
  deviceLabel: string;
  deviceType: ClientDeviceType;
  host: string;
  loginCount: number;
  createCount: number;
  downloadCount: number;
  lastSeenAt: number;
}

export interface CloudAccountSummary {
  email: string;
  fullName: string;
  schoolName: string;
  planTier: string;
  lastLoginAt: number;
  firstSeenAt: number;
  lastDeviceLabel: string;
  lastDeviceType: ClientDeviceType;
  lastHost: string;
  recentDevices: string[];
  deviceBreakdown: CloudDeviceUsageSummary[];
  loginCount: number;
  downloadCount: number;
  createCount: number;
  createdWeeks: number[];
  downloadedWeeks: number[];
  usedFreeWeeks: number[];
  freeWeeksLimit: number;
  remainingFreeWeeks: number;
}

const USAGE_EVENTS_COLLECTION = 'usage_events';

function timestampToMs(val: unknown): number {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (val instanceof Timestamp) return val.toMillis();
  if (val && typeof (val as any).toMillis === 'function') {
    try {
      return (val as any).toMillis();
    } catch {}
  }
  return Date.now();
}

function clampWeek(w: number | undefined): number {
  const n = Math.round(Number(w) || 0);
  return Math.max(0, Math.min(35, n));
}

function makeEventId(): string {
  const rand = Math.random().toString(36).replace(/[^a-z0-9]/g, '').slice(0, 8) || 'evt';
  return `evt_${Date.now()}_${rand}`;
}

const ALLOWED_EVENT_TYPES = new Set<CloudUsageEventType>([
  'login',
  'created',
  'downloaded_word',
  'downloaded_pdf',
  'downloaded_zip',
  'downloaded_plan',
  'downloaded_paid_week',
  'downloaded_free_bonus',
]);

/**
 * Append a strictly validated login, create, or download event to Cloud Firestore.
 * Works directly from giaoan2018.vercel.app & AI Studio (fire-and-forget, never blocks UX).
 */
export async function pushCloudUsageEvent(params: {
  eventType: CloudUsageEventType;
  email: string;
  fullName?: string;
  schoolName?: string;
  planTier?: string;
  week?: number;
  gradeLabel?: string;
  title?: string;
  source?: string;
}): Promise<boolean> {
  const cleanEmail = String(params.email || '').trim().toLowerCase().slice(0, 160);
  if (cleanEmail.length < 3) return false;

  // Circuit breaker: avoid sending writes & triggering Firestore SDK backoff loops when daily quota is exhausted
  if (isFirestoreWriteQuotaExhausted()) return false;

  const eventType: CloudUsageEventType = ALLOWED_EVENT_TYPES.has(params.eventType)
    ? params.eventType
    : 'downloaded_plan';

  const device = detectClientDeviceInfo();
  const eventId = makeEventId();

  try {
    await setDoc(doc(db, USAGE_EVENTS_COLLECTION, eventId), {
      eventType,
      email: cleanEmail,
      fullName: String(params.fullName || cleanEmail.split('@')[0] || 'Giáo viên')
        .trim()
        .slice(0, 120),
      schoolName: String(params.schoolName || '').trim().slice(0, 180),
      planTier: String(params.planTier || 'trial').trim().slice(0, 40),
      week: clampWeek(params.week),
      gradeLabel: String(params.gradeLabel || '').trim().slice(0, 64),
      title: String(params.title || '').trim().slice(0, 240),
      source: String(params.source || 'app').trim().slice(0, 64),
      deviceType: device.deviceType,
      deviceLabel: device.deviceLabel.slice(0, 120),
      host: device.host.slice(0, 120),
      createdAt: serverTimestamp(),
    });
    return true;
  } catch (err) {
    if (isFirestoreQuotaExceededError(err)) {
      markFirestoreWriteQuotaExhausted();
    }
    // Never interrupt user downloads or login when offline or quota-limited
    return false;
  }
}

/**
 * Admin-only query of all recent cross-origin teacher events (Vercel + AI Studio).
 * Waits for Firebase Auth persistence hydration first so Vercel reloads never misreport needsAdminAuth.
 */
export async function fetchAdminCloudUsageEvents(maxEvents = 500): Promise<{
  needsAdminAuth: boolean;
  events: CloudUsageEventRecord[];
  error?: string;
}> {
  try {
    if (typeof (auth as any).authStateReady === 'function') {
      await (auth as any).authStateReady();
    }
  } catch {}

  if (!isFirebaseAdminUser(auth.currentUser)) {
    return { needsAdminAuth: true, events: [] };
  }

  try {
    const q = query(
      collection(db, USAGE_EVENTS_COLLECTION),
      orderBy('createdAt', 'desc'),
      limit(Math.min(500, Math.max(50, maxEvents)))
    );
    const snap = await getDocs(q);
    const events: CloudUsageEventRecord[] = [];
    snap.forEach((docSnap) => {
      const d = docSnap.data() as Record<string, any>;
      if (!d || typeof d.email !== 'string') return;
      events.push({
        id: docSnap.id,
        eventType: ALLOWED_EVENT_TYPES.has(d.eventType) ? d.eventType : 'downloaded_plan',
        email: String(d.email).toLowerCase(),
        fullName: String(d.fullName || ''),
        schoolName: String(d.schoolName || ''),
        planTier: String(d.planTier || 'trial'),
        week: Number(d.week) || 0,
        gradeLabel: String(d.gradeLabel || ''),
        title: String(d.title || ''),
        source: String(d.source || 'app'),
        deviceType:
          d.deviceType === 'mobile' || d.deviceType === 'tablet' ? d.deviceType : 'desktop',
        deviceLabel: String(d.deviceLabel || 'Máy tính'),
        host: String(d.host || ''),
        createdAt: timestampToMs(d.createdAt),
      });
    });
    return { needsAdminAuth: false, events };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (
      msg.includes('Missing or insufficient permissions') ||
      msg.includes('permission-denied')
    ) {
      handleFirestoreError(err, OperationType.LIST, USAGE_EVENTS_COLLECTION);
    }
    return { needsAdminAuth: false, events: [], error: msg };
  }
}

export function isDownloadAction(action: string): boolean {
  return action !== 'created' && action !== 'login';
}

export function getFreeExperienceWeeksLimit(): number {
  try {
    const cfg = loadCachedAppConfig();
    return Math.max(1, Number(cfg.freeConsecutiveWeeksCount) || 4);
  } catch {
    return 4;
  }
}

export function computeRemainingFreeWeeks(params: {
  planTier?: string;
  createdWeeks?: number[];
  downloadedWeeks?: number[];
  createCount?: number;
  downloadCount?: number;
  freeWeeksLimit?: number;
}): {
  freeWeeksLimit: number;
  usedFreeWeeks: number[];
  usedFreeWeeksCount: number;
  remainingFreeWeeks: number;
} {
  const freeWeeksLimit = Math.max(1, params.freeWeeksLimit || getFreeExperienceWeeksLimit());
  const usedFreeWeeks = Array.from(
    new Set([...(params.createdWeeks || []), ...(params.downloadedWeeks || [])].filter((w) => w > 0))
  ).sort((a, b) => a - b);

  // If teacher created/downloaded plans without a recorded week number, count at least 1 used unit up to limit
  const usedFreeWeeksCount =
    usedFreeWeeks.length > 0
      ? usedFreeWeeks.length
      : (params.createCount || 0) > 0 || (params.downloadCount || 0) > 0
      ? Math.min(freeWeeksLimit, Math.max(params.createCount || 0, params.downloadCount || 0))
      : 0;

  if (params.planTier === 'admin_lifetime' || params.planTier === 'paid') {
    return {
      freeWeeksLimit,
      usedFreeWeeks,
      usedFreeWeeksCount,
      remainingFreeWeeks: freeWeeksLimit,
    };
  }

  return {
    freeWeeksLimit,
    usedFreeWeeks,
    usedFreeWeeksCount,
    remainingFreeWeeks: Math.max(0, freeWeeksLimit - usedFreeWeeksCount),
  };
}

export function aggregateCloudEvents(events: CloudUsageEventRecord[]): {
  accountsByEmail: Map<string, CloudAccountSummary>;
  lessonActivities: LessonActivityRecord[];
} {
  const accountsByEmail = new Map<string, CloudAccountSummary>();
  const deviceMapsByEmail = new Map<string, Map<string, CloudDeviceUsageSummary>>();
  const lessonActivities: LessonActivityRecord[] = [];
  const freeWeeksLimit = getFreeExperienceWeeksLimit();

  for (const ev of events) {
    const emailKey = ev.email.toLowerCase();
    const deviceLabel =
      ev.deviceLabel ||
      (ev.deviceType === 'mobile'
        ? 'Điện thoại'
        : ev.deviceType === 'tablet'
        ? 'Máy tính bảng'
        : 'Máy tính');

    let acc = accountsByEmail.get(emailKey);
    if (!acc) {
      acc = {
        email: emailKey,
        fullName: ev.fullName || emailKey.split('@')[0],
        schoolName: ev.schoolName || '',
        planTier: ev.planTier || 'trial',
        lastLoginAt: ev.createdAt,
        firstSeenAt: ev.createdAt,
        lastDeviceLabel: deviceLabel,
        lastDeviceType: ev.deviceType,
        lastHost: ev.host,
        recentDevices: [deviceLabel],
        deviceBreakdown: [],
        loginCount: 0,
        downloadCount: 0,
        createCount: 0,
        createdWeeks: [],
        downloadedWeeks: [],
        usedFreeWeeks: [],
        freeWeeksLimit,
        remainingFreeWeeks: freeWeeksLimit,
      };
      accountsByEmail.set(emailKey, acc);
    } else {
      if (!acc.fullName && ev.fullName) acc.fullName = ev.fullName;
      if (!acc.schoolName && ev.schoolName) acc.schoolName = ev.schoolName;
      if (ev.createdAt > acc.lastLoginAt) {
        acc.lastLoginAt = ev.createdAt;
        acc.lastDeviceLabel = deviceLabel;
        acc.lastDeviceType = ev.deviceType;
        if (ev.host) acc.lastHost = ev.host;
        if (ev.planTier) acc.planTier = ev.planTier;
      }
      if (ev.createdAt < acc.firstSeenAt) {
        acc.firstSeenAt = ev.createdAt;
      }
      if (!acc.recentDevices.includes(deviceLabel) && acc.recentDevices.length < 8) {
        acc.recentDevices.push(deviceLabel);
      }
    }

    // Track per-device breakdown (logins, creates, downloads on the exact same device)
    let devMap = deviceMapsByEmail.get(emailKey);
    if (!devMap) {
      devMap = new Map<string, CloudDeviceUsageSummary>();
      deviceMapsByEmail.set(emailKey, devMap);
    }
    const devKey = `${ev.deviceType}::${deviceLabel}`;
    let devEntry = devMap.get(devKey);
    if (!devEntry) {
      devEntry = {
        deviceLabel,
        deviceType: ev.deviceType,
        host: ev.host || '',
        loginCount: 0,
        createCount: 0,
        downloadCount: 0,
        lastSeenAt: ev.createdAt,
      };
      devMap.set(devKey, devEntry);
    } else {
      if (ev.createdAt > devEntry.lastSeenAt) {
        devEntry.lastSeenAt = ev.createdAt;
        if (ev.host) devEntry.host = ev.host;
      }
    }

    if (ev.eventType === 'login') {
      acc.loginCount++;
      devEntry.loginCount++;
    } else if (ev.eventType === 'created') {
      acc.createCount++;
      devEntry.createCount++;
      if (ev.week > 0 && !acc.createdWeeks.includes(ev.week)) {
        acc.createdWeeks.push(ev.week);
      }
    } else if (isDownloadAction(ev.eventType)) {
      acc.downloadCount++;
      devEntry.downloadCount++;
      if (ev.week > 0 && !acc.downloadedWeeks.includes(ev.week)) {
        acc.downloadedWeeks.push(ev.week);
      }
    }

    if (ev.eventType !== 'login') {
      lessonActivities.push({
        id: ev.id,
        email: emailKey,
        fullName: ev.fullName || acc.fullName,
        week: ev.week,
        gradeLabel: ev.gradeLabel || 'Khối 1',
        title: ev.title || `Tuần ${ev.week}`,
        source: ev.source || 'app',
        action: ev.eventType as LessonActivityAction,
        createdAt: ev.createdAt,
        deviceLabel,
        deviceType: ev.deviceType,
        host: ev.host,
      });
    }
  }

  for (const [emailKey, acc] of accountsByEmail.entries()) {
    acc.createdWeeks.sort((a, b) => a - b);
    acc.downloadedWeeks.sort((a, b) => a - b);
    const devMap = deviceMapsByEmail.get(emailKey);
    if (devMap) {
      acc.deviceBreakdown = Array.from(devMap.values())
        .map((d) => ({
          ...d,
          // If a device created/downloaded lessons inside the query window before its login event, count at least 1 login
          loginCount: Math.max(d.loginCount, d.createCount > 0 || d.downloadCount > 0 ? 1 : 0),
        }))
        .sort((a, b) => b.lastSeenAt - a.lastSeenAt);
    }
    const sumDeviceLogins = acc.deviceBreakdown.reduce((s, d) => s + d.loginCount, 0);
    acc.loginCount = Math.max(acc.loginCount, sumDeviceLogins, 1);

    const quota = computeRemainingFreeWeeks({
      planTier: acc.planTier,
      createdWeeks: acc.createdWeeks,
      downloadedWeeks: acc.downloadedWeeks,
      createCount: acc.createCount,
      downloadCount: acc.downloadCount,
      freeWeeksLimit,
    });
    acc.usedFreeWeeks = quota.usedFreeWeeks;
    acc.freeWeeksLimit = quota.freeWeeksLimit;
    acc.remainingFreeWeeks = quota.remainingFreeWeeks;
  }

  return { accountsByEmail, lessonActivities };
}
