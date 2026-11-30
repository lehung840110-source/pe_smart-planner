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

export interface CloudAccountSummary {
  email: string;
  fullName: string;
  schoolName: string;
  planTier: string;
  lastLoginAt: number;
  lastDeviceLabel: string;
  lastDeviceType: ClientDeviceType;
  lastHost: string;
  recentDevices: string[];
  downloadCount: number;
  createCount: number;
  createdWeeks: number[];
  downloadedWeeks: number[];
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
 */
export async function fetchAdminCloudUsageEvents(maxEvents = 300): Promise<{
  needsAdminAuth: boolean;
  events: CloudUsageEventRecord[];
  error?: string;
}> {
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

export function aggregateCloudEvents(events: CloudUsageEventRecord[]): {
  accountsByEmail: Map<string, CloudAccountSummary>;
  lessonActivities: LessonActivityRecord[];
} {
  const accountsByEmail = new Map<string, CloudAccountSummary>();
  const lessonActivities: LessonActivityRecord[] = [];

  for (const ev of events) {
    const emailKey = ev.email.toLowerCase();
    let acc = accountsByEmail.get(emailKey);
    if (!acc) {
      acc = {
        email: emailKey,
        fullName: ev.fullName || emailKey.split('@')[0],
        schoolName: ev.schoolName || '',
        planTier: ev.planTier || 'trial',
        lastLoginAt: ev.createdAt,
        lastDeviceLabel: ev.deviceLabel,
        lastDeviceType: ev.deviceType,
        lastHost: ev.host,
        recentDevices: ev.deviceLabel ? [ev.deviceLabel] : [],
        downloadCount: 0,
        createCount: 0,
        createdWeeks: [],
        downloadedWeeks: [],
      };
      accountsByEmail.set(emailKey, acc);
    } else {
      if (!acc.fullName && ev.fullName) acc.fullName = ev.fullName;
      if (!acc.schoolName && ev.schoolName) acc.schoolName = ev.schoolName;
      if (ev.createdAt > acc.lastLoginAt) {
        acc.lastLoginAt = ev.createdAt;
        if (ev.deviceLabel) acc.lastDeviceLabel = ev.deviceLabel;
        acc.lastDeviceType = ev.deviceType;
        if (ev.host) acc.lastHost = ev.host;
      }
      if (ev.deviceLabel && !acc.recentDevices.includes(ev.deviceLabel) && acc.recentDevices.length < 5) {
        acc.recentDevices.push(ev.deviceLabel);
      }
    }

    if (ev.eventType === 'created') {
      acc.createCount++;
      if (ev.week > 0 && !acc.createdWeeks.includes(ev.week)) {
        acc.createdWeeks.push(ev.week);
      }
    } else if (isDownloadAction(ev.eventType)) {
      acc.downloadCount++;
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
        deviceLabel: ev.deviceLabel,
        deviceType: ev.deviceType,
        host: ev.host,
      });
    }
  }

  for (const acc of accountsByEmail.values()) {
    acc.createdWeeks.sort((a, b) => a - b);
    acc.downloadedWeeks.sort((a, b) => a - b);
  }

  return { accountsByEmail, lessonActivities };
}
