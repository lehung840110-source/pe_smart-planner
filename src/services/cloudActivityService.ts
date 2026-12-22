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
const PENDING_CLOUD_EVENTS_KEY = 'gdtc_cloud_pending_events_v1';
const SYNCED_LOCAL_HISTORY_IDS_KEY = 'gdtc_cloud_synced_history_ids_v1';
const LOCAL_HISTORY_STORAGE_KEY = 'gdtc_lesson_history_v1';
const MAX_PENDING_QUEUE_SIZE = 40;

interface QueuedCloudEventPayload {
  eventId: string;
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
}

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

function sanitizeEventId(raw: string): string {
  const cleaned = String(raw || '')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .replace(/_+/g, '_')
    .slice(0, 118);
  return cleaned.length >= 2 ? cleaned : makeEventId();
}

function makeEventId(): string {
  const rand = Math.random().toString(36).replace(/[^a-z0-9]/g, '').slice(0, 8) || 'evt';
  return `evt_${Date.now()}_${rand}`;
}

function readPendingQueue(): QueuedCloudEventPayload[] {
  try {
    const raw = localStorage.getItem(PENDING_CLOUD_EVENTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writePendingQueue(items: QueuedCloudEventPayload[]): void {
  try {
    if (items.length === 0) {
      localStorage.removeItem(PENDING_CLOUD_EVENTS_KEY);
    } else {
      localStorage.setItem(PENDING_CLOUD_EVENTS_KEY, JSON.stringify(items.slice(-MAX_PENDING_QUEUE_SIZE)));
    }
  } catch {}
}

function enqueuePendingCloudEvent(payload: QueuedCloudEventPayload): void {
  const current = readPendingQueue();
  if (current.some((x) => x.eventId === payload.eventId)) return;
  current.push(payload);
  writePendingQueue(current);
}

function readSyncedHistoryIds(): Set<string> {
  try {
    const raw = localStorage.getItem(SYNCED_LOCAL_HISTORY_IDS_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return new Set(Array.isArray(parsed) ? parsed.map(String) : []);
  } catch {
    return new Set();
  }
}

function saveSyncedHistoryIds(ids: Set<string>): void {
  try {
    const arr = Array.from(ids).slice(-400);
    localStorage.setItem(SYNCED_LOCAL_HISTORY_IDS_KEY, JSON.stringify(arr));
  } catch {}
}

export function markLocalHistoryIdSynced(rawId: string): void {
  if (!rawId) return;
  const ids = readSyncedHistoryIds();
  if (ids.has(rawId)) return;
  ids.add(rawId);
  saveSyncedHistoryIds(ids);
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

async function writeSingleUsageEventDoc(
  payload: QueuedCloudEventPayload
): Promise<'ok' | 'already_exists' | 'quota' | 'failed'> {
  if (isFirestoreWriteQuotaExhausted()) return 'quota';
  try {
    await setDoc(doc(db, USAGE_EVENTS_COLLECTION, sanitizeEventId(payload.eventId)), {
      eventType: payload.eventType,
      email: payload.email,
      fullName: payload.fullName,
      schoolName: payload.schoolName,
      planTier: payload.planTier,
      week: clampWeek(payload.week),
      gradeLabel: payload.gradeLabel,
      title: payload.title,
      source: payload.source,
      deviceType: payload.deviceType,
      deviceLabel: payload.deviceLabel,
      host: payload.host,
      createdAt: serverTimestamp(),
    });
    return 'ok';
  } catch (err: any) {
    if (isFirestoreQuotaExceededError(err)) {
      markFirestoreWriteQuotaExhausted();
      return 'quota';
    }
    const code = String(err?.code || '').toLowerCase();
    const msg = String(err?.message || '').toLowerCase();
    // Append-only rule (allow update: if false) rejects overwriting an already-uploaded deterministic backfill ID
    if (
      payload.eventId.startsWith('loc_') &&
      (code === 'permission-denied' || msg.includes('permission-denied') || msg.includes('insufficient permissions'))
    ) {
      return 'already_exists';
    }
    return 'failed';
  }
}

/**
 * Append a strictly validated login, create, or download event to Cloud Firestore.
 * Automatically queues to retry later if the mobile/desktop device is briefly offline or quota-limited.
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
  eventId?: string;
}): Promise<boolean> {
  const cleanEmail = String(params.email || '').trim().toLowerCase().slice(0, 160);
  if (cleanEmail.length < 3) return false;

  const eventType: CloudUsageEventType = ALLOWED_EVENT_TYPES.has(params.eventType)
    ? params.eventType
    : 'downloaded_plan';

  const device = detectClientDeviceInfo();
  const payload: QueuedCloudEventPayload = {
    eventId: params.eventId ? sanitizeEventId(params.eventId) : makeEventId(),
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
  };

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    enqueuePendingCloudEvent(payload);
    return false;
  }

  const res = await writeSingleUsageEventDoc(payload);
  if (res === 'ok' || res === 'already_exists') {
    return true;
  }
  enqueuePendingCloudEvent(payload);
  return false;
}

/**
 * Count how many local create/download events on this device have not yet been uploaded to Cloud Firestore.
 */
export function getUnsyncedLocalEventsCount(): number {
  let count = readPendingQueue().length;
  try {
    const syncedIds = readSyncedHistoryIds();
    const raw = localStorage.getItem(LOCAL_HISTORY_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        for (const item of parsed) {
          if (item?.id && item?.email && !syncedIds.has(String(item.id))) {
            count++;
          }
        }
      }
    }
  } catch {}
  return count;
}

let isFlushingLocalToCloud = false;

/**
 * Flush queued offline events AND backfill older localStorage create/download records on this device
 * (Phone or PC) up to shared Cloud Firestore so Admin can see every device's history from ANY device.
 */
export async function syncPendingAndLocalHistoryToCloud(maxBatch = 15): Promise<{
  uploaded: number;
  remaining: number;
  quotaHit: boolean;
}> {
  if (isFlushingLocalToCloud) {
    return { uploaded: 0, remaining: getUnsyncedLocalEventsCount(), quotaHit: false };
  }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return { uploaded: 0, remaining: getUnsyncedLocalEventsCount(), quotaHit: false };
  }
  if (isFirestoreWriteQuotaExhausted()) {
    return { uploaded: 0, remaining: getUnsyncedLocalEventsCount(), quotaHit: true };
  }

  isFlushingLocalToCloud = true;
  let uploaded = 0;
  let quotaHit = false;

  try {
    // 1. Flush retry queue first
    const pending = readPendingQueue();
    if (pending.length > 0) {
      const stillPending: QueuedCloudEventPayload[] = [];
      for (const item of pending) {
        if (uploaded >= maxBatch || quotaHit) {
          stillPending.push(item);
          continue;
        }
        const status = await writeSingleUsageEventDoc(item);
        if (status === 'ok' || status === 'already_exists') {
          uploaded++;
        } else if (status === 'quota') {
          quotaHit = true;
          stillPending.push(item);
        } else {
          stillPending.push(item);
        }
      }
      writePendingQueue(stillPending);
    }

    // 2. Backfill unsynced local history records (gdtc_lesson_history_v1) from this device
    if (!quotaHit && uploaded < maxBatch) {
      const syncedIds = readSyncedHistoryIds();
      let localHistory: LessonActivityRecord[] = [];
      try {
        const raw = localStorage.getItem(LOCAL_HISTORY_STORAGE_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        if (Array.isArray(parsed)) localHistory = parsed;
      } catch {}

      const currentDevice = detectClientDeviceInfo();
      let changedSyncedSet = false;

      for (const item of localHistory) {
        if (uploaded >= maxBatch || quotaHit) break;
        if (!item || !item.id || !item.email) continue;
        const rawId = String(item.id);
        if (syncedIds.has(rawId)) continue;

        const cleanEmail = String(item.email).trim().toLowerCase().slice(0, 160);
        if (cleanEmail.length < 3) {
          syncedIds.add(rawId);
          changedSyncedSet = true;
          continue;
        }

        const eventType: CloudUsageEventType = ALLOWED_EVENT_TYPES.has(item.action as CloudUsageEventType)
          ? (item.action as CloudUsageEventType)
          : 'downloaded_plan';
        const dt: ClientDeviceType =
          item.deviceType === 'mobile' || item.deviceType === 'tablet' || item.deviceType === 'desktop'
            ? item.deviceType
            : currentDevice.deviceType;
        const dl = String(item.deviceLabel || currentDevice.deviceLabel || 'Thiết bị').slice(0, 120);
        const host = String(item.host || currentDevice.host || 'app').slice(0, 120);

        const payload: QueuedCloudEventPayload = {
          eventId: sanitizeEventId(`loc_${rawId}`),
          eventType,
          email: cleanEmail,
          fullName: String(item.fullName || cleanEmail.split('@')[0] || 'Giáo viên')
            .trim()
            .slice(0, 120),
          schoolName: '',
          planTier: cleanEmail === 'lehung840110@gmail.com' ? 'admin_lifetime' : 'trial',
          week: clampWeek(item.week),
          gradeLabel: String(item.gradeLabel || 'Khối 1').trim().slice(0, 64),
          title: String(item.title || `Tuần ${item.week || 0}`).trim().slice(0, 240),
          source: 'backfill',
          deviceType: dt,
          deviceLabel: dl,
          host,
        };

        const status = await writeSingleUsageEventDoc(payload);
        if (status === 'ok' || status === 'already_exists') {
          syncedIds.add(rawId);
          changedSyncedSet = true;
          if (status === 'ok') uploaded++;
        } else if (status === 'quota') {
          quotaHit = true;
          break;
        }
      }

      if (changedSyncedSet) {
        saveSyncedHistoryIds(syncedIds);
      }
    }
  } finally {
    isFlushingLocalToCloud = false;
  }

  return {
    uploaded,
    remaining: getUnsyncedLocalEventsCount(),
    quotaHit,
  };
}

const ADMIN_CLOUD_EVENTS_CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes in-memory cache to avoid redundant 500-doc reads
const ADMIN_READ_QUOTA_COOLDOWN_KEY = 'gdtc_firestore_read_quota_cooldown_v1';
const ADMIN_READ_QUOTA_COOLDOWN_MS = 10 * 60 * 1000; // 10 minutes pause after hitting daily read quota

let cachedAdminCloudEvents: {
  fetchedAt: number;
  events: CloudUsageEventRecord[];
  maxEvents: number;
} | null = null;

function isFirestoreReadQuotaExhausted(): boolean {
  try {
    const raw = localStorage.getItem(ADMIN_READ_QUOTA_COOLDOWN_KEY);
    if (!raw) return false;
    const until = Number(raw);
    if (!Number.isFinite(until) || Date.now() >= until) {
      localStorage.removeItem(ADMIN_READ_QUOTA_COOLDOWN_KEY);
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

function markFirestoreReadQuotaExhausted(): void {
  try {
    localStorage.setItem(
      ADMIN_READ_QUOTA_COOLDOWN_KEY,
      String(Date.now() + ADMIN_READ_QUOTA_COOLDOWN_MS)
    );
  } catch {}
}

function clearFirestoreReadQuotaCooldown(): void {
  try {
    localStorage.removeItem(ADMIN_READ_QUOTA_COOLDOWN_KEY);
  } catch {}
}

/**
 * Admin-only query of all recent cross-origin teacher events (Vercel + AI Studio).
 * Waits for Firebase Auth persistence hydration first so Vercel reloads never misreport needsAdminAuth.
 * Uses a 5-minute cache and read-quota cooldown to stay well within Firestore's 50k free daily read units.
 */
export async function fetchAdminCloudUsageEvents(
  maxEvents = 500,
  options?: { force?: boolean }
): Promise<{
  needsAdminAuth: boolean;
  events: CloudUsageEventRecord[];
  error?: string;
}> {
  const force = Boolean(options?.force);

  if (force) {
    clearFirestoreReadQuotaCooldown();
  }

  try {
    if (typeof (auth as any).authStateReady === 'function') {
      await (auth as any).authStateReady();
    }
  } catch {}

  if (!isFirebaseAdminUser(auth.currentUser)) {
    return { needsAdminAuth: true, events: [] };
  }

  if (
    !force &&
    cachedAdminCloudEvents &&
    Date.now() - cachedAdminCloudEvents.fetchedAt < ADMIN_CLOUD_EVENTS_CACHE_TTL_MS &&
    cachedAdminCloudEvents.maxEvents >= maxEvents
  ) {
    return { needsAdminAuth: false, events: cachedAdminCloudEvents.events };
  }

  if (!force && isFirestoreReadQuotaExhausted()) {
    return {
      needsAdminAuth: false,
      events: [],
      error: 'Quota exceeded (resource-exhausted): Free daily read units limit reached.',
    };
  }

  try {
    const boundedLimit = Math.min(500, Math.max(50, maxEvents));
    const q = query(
      collection(db, USAGE_EVENTS_COLLECTION),
      orderBy('createdAt', 'desc'),
      limit(boundedLimit)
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
    clearFirestoreReadQuotaCooldown();
    cachedAdminCloudEvents = {
      fetchedAt: Date.now(),
      events,
      maxEvents: boundedLimit,
    };
    return { needsAdminAuth: false, events };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (isFirestoreQuotaExceededError(err)) {
      markFirestoreReadQuotaExhausted();
      return { needsAdminAuth: false, events: [], error: msg };
    }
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
  extraFreeWeeks?: number;
}): {
  freeWeeksLimit: number;
  usedFreeWeeks: number[];
  usedFreeWeeksCount: number;
  remainingFreeWeeks: number;
} {
  const baseLimit = Math.max(1, params.freeWeeksLimit || getFreeExperienceWeeksLimit());
  const extraWeeks = Math.max(0, Math.round(Number(params.extraFreeWeeks) || 0));
  const freeWeeksLimit = baseLimit + extraWeeks;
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
