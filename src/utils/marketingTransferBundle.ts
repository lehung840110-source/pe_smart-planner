import firebaseConfig from '../../firebase-applet-config.json';
import type {
  AdminMarketingPost,
  AdminTeacherGroup,
  MarketingEducationLevel,
  MarketingFbPublishMode,
  MarketingPostStatus,
  MarketingTargetChannel,
  TeacherGroupCategory,
} from '../services/adminMarketingService';
import {
  isValidFacebookGroupUrl,
  makeSafeDocId,
  normalizeFacebookGroupUrl,
  sanitizeAttachLink,
} from '../services/adminMarketingService';
import {
  MARKETING_30DAY_STORAGE_KEY,
  MARKETING_30DAY_UPDATED_EVENT,
} from './marketing30DayPlan';
import { PARTNER_OUTREACH_UPDATED_EVENT } from './partnerOutreachPlan';
import { ADMIN_CLOUD_EMAIL, FIREBASE_AUTHORIZED_DOMAINS_URL } from '../firebase';

export const MARKETING_BUNDLE_SCHEMA_VERSION = 'pe_smartplan_marketing_bundle_v1' as const;
export const PARTNER_OUTREACH_STORAGE_KEY = 'gdtc_partner_outreach_plan_v1';
export const LIBRARY_POSTED_IDS_STORAGE_KEY = 'pe_smartplan_marketing_library_posted_v1';
export const EXTERNAL_COMPANION_APP_STORAGE_KEY = 'pe_smartplan_marketing_companion_app_v1';
const COMPANION_CLEARED_SENTINEL = '__cleared__';

export const DEFAULT_EXTERNAL_COMPANION_APP: ExternalCompanionAppConfig = {
  name: 'App Truyền Thông Độc Lập',
  url: 'https://aistudio.google.com/apps/fead587f-5b86-48bf-b85d-1a44485c2dd2?showPreview=true&showAssistant=true',
  updatedAtMs: 0,
};

export interface ExternalCompanionAppConfig {
  name: string;
  url: string;
  updatedAtMs: number;
}

export interface MarketingTransferBundle {
  schemaVersion: typeof MARKETING_BUNDLE_SCHEMA_VERSION;
  exportedAtIso: string;
  sourceOrigin: string;
  firestore: {
    projectId: string;
    databaseId: string;
    collections: string[];
  };
  counts: {
    posts: number;
    groups: number;
    plan30Slots: number;
    partners: number;
    libraryPostedIds: number;
  };
  data: {
    posts: AdminMarketingPost[];
    groups: AdminTeacherGroup[];
    plan30: unknown | null;
    partnerOutreach: unknown | null;
    libraryPostedIds: string[];
  };
}

export interface ParsedMarketingBundlePreview {
  valid: boolean;
  error?: string;
  exportedAtIso?: string;
  sourceOrigin?: string;
  posts: AdminMarketingPost[];
  groups: AdminTeacherGroup[];
  plan30: Record<string, unknown> | null;
  partnerOutreach: Record<string, unknown> | null;
  libraryPostedIds: string[];
}

const VALID_EDUCATION_LEVELS: ReadonlySet<string> = new Set(['primary', 'thcs', 'thpt', 'all']);
const VALID_TARGET_CHANNELS: ReadonlySet<string> = new Set(['fanpage', 'groups', 'both']);
const VALID_POST_STATUSES: ReadonlySet<string> = new Set([
  'draft',
  'pending_approval',
  'scheduled',
  'published',
  'failed',
]);
const VALID_PUBLISH_MODES: ReadonlySet<string> = new Set(['none', 'immediate', 'fb_scheduled']);
const VALID_GROUP_CATEGORIES: ReadonlySet<string> = new Set([
  'gdtc',
  'tieu_hoc',
  'thcs',
  'thpt',
  'chung',
]);

const MAX_IMPORT_POSTS = 200;
const MAX_IMPORT_GROUPS = 150;
const MAX_IMPORT_POSTED_IDS = 500;
const MAX_BUNDLE_BYTES = 2 * 1024 * 1024; // 2 MB cap

/**
 * Strictly validates an external companion app URL.
 * Allows https:// URLs (and http://localhost for local developer dashboards),
 * rejecting javascript:, data:, file:, and cloud metadata/private IPs.
 */
export function sanitizeExternalCompanionUrl(raw: string): string {
  const cleaned = String(raw || '').trim();
  if (!cleaned || cleaned.length > 350) return '';
  try {
    const parsed = new URL(cleaned);
    const host = parsed.hostname.toLowerCase();
    const isLocalDev = parsed.protocol === 'http:' && (host === 'localhost' || host === '127.0.0.1');
    if (parsed.protocol !== 'https:' && !isLocalDev) return '';
    if (
      !isLocalDev &&
      (host === '0.0.0.0' ||
        host === '::1' ||
        host.endsWith('.internal') ||
        /^169\.254\./.test(host) ||
        /^10\./.test(host) ||
        /^192\.168\./.test(host) ||
        /^172\.(1[6-9]|2[0-9]|3[0-1])\./.test(host))
    ) {
      return '';
    }
    return parsed.toString();
  } catch {
    return '';
  }
}

export function loadExternalCompanionAppConfig(): ExternalCompanionAppConfig | null {
  try {
    const raw = localStorage.getItem(EXTERNAL_COMPANION_APP_STORAGE_KEY);
    if (raw === null) return DEFAULT_EXTERNAL_COMPANION_APP;
    if (raw === COMPANION_CLEARED_SENTINEL) return null;
    const parsed = JSON.parse(raw);
    const safeUrl = sanitizeExternalCompanionUrl(parsed?.url || '');
    if (!safeUrl) return DEFAULT_EXTERNAL_COMPANION_APP;
    return {
      name: String(parsed?.name || 'Ứng dụng Quản trị Ngoài').trim().slice(0, 60) || 'Ứng dụng Quản trị Ngoài',
      url: safeUrl,
      updatedAtMs: Number(parsed?.updatedAtMs) || Date.now(),
    };
  } catch {
    return DEFAULT_EXTERNAL_COMPANION_APP;
  }
}

export function saveExternalCompanionAppConfig(
  config: { name: string; url: string } | null
): ExternalCompanionAppConfig | null {
  try {
    if (!config || !config.url.trim()) {
      localStorage.setItem(EXTERNAL_COMPANION_APP_STORAGE_KEY, COMPANION_CLEARED_SENTINEL);
      return null;
    }
    const safeUrl = sanitizeExternalCompanionUrl(config.url);
    if (!safeUrl) return null;
    const saved: ExternalCompanionAppConfig = {
      name: config.name.trim().slice(0, 60) || 'Ứng dụng Quản trị Ngoài',
      url: safeUrl,
      updatedAtMs: Date.now(),
    };
    localStorage.setItem(EXTERNAL_COMPANION_APP_STORAGE_KEY, JSON.stringify(saved));
    return saved;
  } catch {
    return null;
  }
}

function readSafeJsonFromLocalStorage<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function buildStandaloneMarketingUrl(tab?: string): string {
  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://giaoan2018.vercel.app';
  const url = new URL('/truyen-thong', origin);
  if (tab && /^[a-z0-9_]+$/i.test(tab)) {
    url.searchParams.set('tab', tab);
  }
  return url.toString();
}

export function buildMarketingTransferBundle(
  posts: AdminMarketingPost[],
  groups: AdminTeacherGroup[]
): MarketingTransferBundle {
  const plan30 = readSafeJsonFromLocalStorage<Record<string, unknown>>(MARKETING_30DAY_STORAGE_KEY);
  const partnerOutreach = readSafeJsonFromLocalStorage<Record<string, unknown>>(
    PARTNER_OUTREACH_STORAGE_KEY
  );
  const rawPostedIds = readSafeJsonFromLocalStorage<unknown>(LIBRARY_POSTED_IDS_STORAGE_KEY);
  const libraryPostedIds = Array.isArray(rawPostedIds)
    ? rawPostedIds
        .map((id) => String(id || '').trim().slice(0, 80))
        .filter(Boolean)
        .slice(0, MAX_IMPORT_POSTED_IDS)
    : [];

  const plan30Slots =
    plan30 && Array.isArray((plan30 as any).slots) ? (plan30 as any).slots.length : 0;
  const partnersCount =
    partnerOutreach && Array.isArray((partnerOutreach as any).partners)
      ? (partnerOutreach as any).partners.length
      : 0;

  return {
    schemaVersion: MARKETING_BUNDLE_SCHEMA_VERSION,
    exportedAtIso: new Date().toISOString(),
    sourceOrigin: typeof window !== 'undefined' ? window.location.origin : '',
    firestore: {
      projectId: String((firebaseConfig as any)?.projectId || ''),
      databaseId: String((firebaseConfig as any)?.firestoreDatabaseId || ''),
      collections: ['admin_marketing_posts', 'admin_teacher_groups'],
    },
    counts: {
      posts: posts.length,
      groups: groups.length,
      plan30Slots,
      partners: partnersCount,
      libraryPostedIds: libraryPostedIds.length,
    },
    data: {
      posts: posts.slice(0, MAX_IMPORT_POSTS),
      groups: groups.slice(0, MAX_IMPORT_GROUPS),
      plan30,
      partnerOutreach,
      libraryPostedIds,
    },
  };
}

function sanitizeImportedPost(raw: any): AdminMarketingPost | null {
  if (!raw || typeof raw !== 'object') return null;
  const title = String(raw.title || '').trim().slice(0, 180);
  const topic = String(raw.topic || title).trim().slice(0, 240);
  if (!title) return null;

  const now = Date.now();
  const safeId =
    typeof raw.id === 'string' && /^[a-zA-Z0-9_-]{1,120}$/.test(raw.id.trim())
      ? raw.id.trim()
      : makeSafeDocId('post');

  const educationLevel = (
    VALID_EDUCATION_LEVELS.has(String(raw.educationLevel))
      ? String(raw.educationLevel)
      : 'primary'
  ) as MarketingEducationLevel;

  const targetChannel = (
    VALID_TARGET_CHANNELS.has(String(raw.targetChannel)) ? String(raw.targetChannel) : 'both'
  ) as MarketingTargetChannel;

  const status = (
    VALID_POST_STATUSES.has(String(raw.status)) ? String(raw.status) : 'draft'
  ) as MarketingPostStatus;

  const fbPublishMode = (
    VALID_PUBLISH_MODES.has(String(raw.fbPublishMode)) ? String(raw.fbPublishMode) : 'none'
  ) as MarketingFbPublishMode;

  const weekNum = Number(raw.week);
  const week = Number.isFinite(weekNum) ? Math.max(0, Math.min(35, Math.round(weekNum))) : 0;

  return {
    id: safeId,
    title,
    topic: topic || title,
    educationLevel,
    week,
    targetChannel,
    keywords: Array.isArray(raw.keywords)
      ? raw.keywords.map((k: unknown) => String(k || '').trim().slice(0, 80)).filter(Boolean).slice(0, 20)
      : [],
    hashtags: Array.isArray(raw.hashtags)
      ? raw.hashtags.map((h: unknown) => String(h || '').trim().slice(0, 60)).filter(Boolean).slice(0, 20)
      : [],
    fanpageContent: String(raw.fanpageContent || '').slice(0, 8000),
    firstCommentCta: String(raw.firstCommentCta || '').slice(0, 2000),
    groupVariants: Array.isArray(raw.groupVariants)
      ? raw.groupVariants.map((v: unknown) => String(v || '').slice(0, 6000)).filter(Boolean).slice(0, 5)
      : [],
    attachLink: sanitizeAttachLink(String(raw.attachLink || '')),
    scheduledAtMs: Math.max(0, Math.round(Number(raw.scheduledAtMs) || 0)),
    status,
    fbPostId: String(raw.fbPostId || '').trim().slice(0, 128),
    fbPublishMode,
    publishedAtMs: Math.max(0, Math.round(Number(raw.publishedAtMs) || 0)),
    lastError: String(raw.lastError || '').slice(0, 400),
    postedGroupIds: Array.isArray(raw.postedGroupIds)
      ? raw.postedGroupIds
          .map((g: unknown) => String(g || '').trim().slice(0, 128))
          .filter(Boolean)
          .slice(0, 60)
      : [],
    updatedByUid: String(raw.updatedByUid || 'imported').slice(0, 128),
    createdAtMs: Math.max(0, Math.round(Number(raw.createdAtMs) || now)),
    updatedAtMs: Math.max(0, Math.round(Number(raw.updatedAtMs) || now)),
  };
}

function sanitizeImportedGroup(raw: any): AdminTeacherGroup | null {
  if (!raw || typeof raw !== 'object') return null;
  const name = String(raw.name || '').trim().slice(0, 160);
  const url = normalizeFacebookGroupUrl(String(raw.url || ''));
  if (!name || !isValidFacebookGroupUrl(url)) return null;

  const now = Date.now();
  const safeId =
    typeof raw.id === 'string' && /^[a-zA-Z0-9_-]{1,120}$/.test(raw.id.trim())
      ? raw.id.trim()
      : makeSafeDocId('grp');

  const category = (
    VALID_GROUP_CATEGORIES.has(String(raw.category)) ? String(raw.category) : 'gdtc'
  ) as TeacherGroupCategory;

  const cooldownNum = Number(raw.cooldownDays);
  const cooldownDays = Number.isFinite(cooldownNum)
    ? Math.max(1, Math.min(60, Math.round(cooldownNum)))
    : 5;

  const postCountNum = Number(raw.postCount);
  const postCount = Number.isFinite(postCountNum)
    ? Math.max(0, Math.min(10000, Math.round(postCountNum)))
    : 0;

  const lastVarNum = Number(raw.lastVariantIndex);
  const lastVariantIndex = Number.isFinite(lastVarNum)
    ? Math.max(0, Math.min(10, Math.round(lastVarNum)))
    : 0;

  return {
    id: safeId,
    name,
    url,
    category,
    memberCountLabel: String(raw.memberCountLabel || '').trim().slice(0, 40),
    cooldownDays,
    lastPostedAtMs: Math.max(0, Math.round(Number(raw.lastPostedAtMs) || 0)),
    postCount,
    lastVariantIndex,
    notes: String(raw.notes || '').trim().slice(0, 300),
    updatedByUid: String(raw.updatedByUid || 'imported').slice(0, 128),
    createdAtMs: Math.max(0, Math.round(Number(raw.createdAtMs) || now)),
    updatedAtMs: Math.max(0, Math.round(Number(raw.updatedAtMs) || now)),
  };
}

export function parseMarketingTransferBundleJson(rawText: string): ParsedMarketingBundlePreview {
  if (!rawText || typeof rawText !== 'string') {
    return { valid: false, error: 'Chưa có dữ liệu JSON để nhập.', posts: [], groups: [], plan30: null, partnerOutreach: null, libraryPostedIds: [] };
  }
  if (rawText.length > MAX_BUNDLE_BYTES) {
    return {
      valid: false,
      error: 'Tệp dữ liệu vượt quá giới hạn an toàn (2 MB).',
      posts: [],
      groups: [],
      plan30: null,
      partnerOutreach: null,
      libraryPostedIds: [],
    };
  }

  let parsed: any;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return {
      valid: false,
      error: 'Định dạng JSON không hợp lệ. Vui lòng chọn đúng tệp xuất từ Phòng Truyền Thông.',
      posts: [],
      groups: [],
      plan30: null,
      partnerOutreach: null,
      libraryPostedIds: [],
    };
  }

  if (!parsed || typeof parsed !== 'object') {
    return {
      valid: false,
      error: 'Cấu trúc tệp không đúng chuẩn Phòng Truyền Thông.',
      posts: [],
      groups: [],
      plan30: null,
      partnerOutreach: null,
      libraryPostedIds: [],
    };
  }

  const container = parsed.data && typeof parsed.data === 'object' ? parsed.data : parsed;
  const rawPosts = Array.isArray(container.posts) ? container.posts.slice(0, MAX_IMPORT_POSTS) : [];
  const rawGroups = Array.isArray(container.groups) ? container.groups.slice(0, MAX_IMPORT_GROUPS) : [];

  const posts: AdminMarketingPost[] = [];
  for (const item of rawPosts) {
    const clean = sanitizeImportedPost(item);
    if (clean) posts.push(clean);
  }

  const groups: AdminTeacherGroup[] = [];
  for (const item of rawGroups) {
    const clean = sanitizeImportedGroup(item);
    if (clean) groups.push(clean);
  }

  const plan30 =
    container.plan30 &&
    typeof container.plan30 === 'object' &&
    Array.isArray((container.plan30 as any).slots)
      ? (container.plan30 as Record<string, unknown>)
      : null;

  const partnerOutreach =
    container.partnerOutreach &&
    typeof container.partnerOutreach === 'object' &&
    Array.isArray((container.partnerOutreach as any).partners)
      ? (container.partnerOutreach as Record<string, unknown>)
      : null;

  const libraryPostedIds = Array.isArray(container.libraryPostedIds)
    ? container.libraryPostedIds
        .map((id: unknown) => String(id || '').trim().slice(0, 80))
        .filter(Boolean)
        .slice(0, MAX_IMPORT_POSTED_IDS)
    : [];

  if (
    posts.length === 0 &&
    groups.length === 0 &&
    !plan30 &&
    !partnerOutreach &&
    libraryPostedIds.length === 0
  ) {
    return {
      valid: false,
      error: 'Tệp không chứa bài viết, hội nhóm, kế hoạch 30 ngày hay danh sách đối tác hợp lệ nào.',
      posts: [],
      groups: [],
      plan30: null,
      partnerOutreach: null,
      libraryPostedIds: [],
    };
  }

  return {
    valid: true,
    exportedAtIso: typeof parsed.exportedAtIso === 'string' ? parsed.exportedAtIso : undefined,
    sourceOrigin: typeof parsed.sourceOrigin === 'string' ? parsed.sourceOrigin : undefined,
    posts,
    groups,
    plan30,
    partnerOutreach,
    libraryPostedIds,
  };
}

export function applyLocalBundleSections(preview: ParsedMarketingBundlePreview): {
  plan30Applied: boolean;
  partnersApplied: boolean;
  libraryPostedMergedCount: number;
} {
  let plan30Applied = false;
  let partnersApplied = false;
  let libraryPostedMergedCount = 0;

  try {
    if (preview.plan30) {
      localStorage.setItem(MARKETING_30DAY_STORAGE_KEY, JSON.stringify(preview.plan30));
      plan30Applied = true;
      window.dispatchEvent(new CustomEvent(MARKETING_30DAY_UPDATED_EVENT));
    }
  } catch {}

  try {
    if (preview.partnerOutreach) {
      localStorage.setItem(PARTNER_OUTREACH_STORAGE_KEY, JSON.stringify(preview.partnerOutreach));
      partnersApplied = true;
      window.dispatchEvent(new CustomEvent(PARTNER_OUTREACH_UPDATED_EVENT));
    }
  } catch {}

  try {
    if (preview.libraryPostedIds.length > 0) {
      const current = readSafeJsonFromLocalStorage<unknown>(LIBRARY_POSTED_IDS_STORAGE_KEY);
      const existing = Array.isArray(current) ? current.map((v) => String(v)) : [];
      const merged = Array.from(new Set([...existing, ...preview.libraryPostedIds])).slice(
        0,
        MAX_IMPORT_POSTED_IDS
      );
      localStorage.setItem(LIBRARY_POSTED_IDS_STORAGE_KEY, JSON.stringify(merged));
      libraryPostedMergedCount = merged.length;
    }
  } catch {}

  return { plan30Applied, partnersApplied, libraryPostedMergedCount };
}

export function getPublicFirebaseBridgeDescriptor() {
  return {
    projectId: String((firebaseConfig as any)?.projectId || ''),
    appId: String((firebaseConfig as any)?.appId || ''),
    apiKey: String((firebaseConfig as any)?.apiKey || ''),
    authDomain: String((firebaseConfig as any)?.authDomain || ''),
    firestoreDatabaseId: String((firebaseConfig as any)?.firestoreDatabaseId || ''),
    storageBucket: String((firebaseConfig as any)?.storageBucket || ''),
    messagingSenderId: String((firebaseConfig as any)?.messagingSenderId || ''),
    adminEmail: ADMIN_CLOUD_EMAIL,
    authorizedDomainsUrl: FIREBASE_AUTHORIZED_DOMAINS_URL,
    collections: {
      posts: 'admin_marketing_posts',
      groups: 'admin_teacher_groups',
      usageEvents: 'usage_events',
    },
  };
}

export function buildSharedFirebaseSnippet(): string {
  const cfg = getPublicFirebaseBridgeDescriptor();
  return `// Kết nối ứng dụng ngoài tới CHUNG kho Cloud Firestore của Phòng Truyền Thông PE SmartPlan 2.0
// Lưu ý: Thêm tên miền ứng dụng mới vào Firebase Console -> Authentication -> Authorized domains
// và đăng nhập Google bằng tài khoản Quản trị (${cfg.adminEmail}).
import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import { getFirestore, collection, query, orderBy, limit, getDocs } from 'firebase/firestore';

export const sharedMarketingFirebaseConfig = {
  projectId: ${JSON.stringify(cfg.projectId)},
  appId: ${JSON.stringify(cfg.appId)},
  apiKey: ${JSON.stringify(cfg.apiKey)},
  authDomain: ${JSON.stringify(cfg.authDomain)},
  firestoreDatabaseId: ${JSON.stringify(cfg.firestoreDatabaseId)},
  storageBucket: ${JSON.stringify(cfg.storageBucket)},
  messagingSenderId: ${JSON.stringify(cfg.messagingSenderId)},
};

const app = initializeApp(sharedMarketingFirebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app, sharedMarketingFirebaseConfig.firestoreDatabaseId);

export async function signInMarketingAdmin() {
  return signInWithPopup(auth, new GoogleAuthProvider());
}

export async function fetchSharedMarketingPosts() {
  const q = query(collection(db, 'admin_marketing_posts'), orderBy('updatedAt', 'desc'), limit(100));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function fetchSharedTeacherGroups() {
  const q = query(collection(db, 'admin_teacher_groups'), orderBy('updatedAt', 'desc'), limit(120));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}`;
}

export function buildCompanionAppAiStudioPrompt(): string {
  const cfg = getPublicFirebaseBridgeDescriptor();
  const standaloneUrl = buildStandaloneMarketingUrl('calendar');
  return `Hãy xây dựng trọn bộ "Phòng Truyền Thông & Quản Trị Fanpage PE SmartPlan 2.0" trong ứng dụng này, kết nối đồng bộ 2 chiều trực tiếp với kho Cloud Firestore đang chạy của ứng dụng Soạn Giáo Án GDTC:

1. KẾT NỐI FIREBASE DÙNG CHUNG (dùng client SDK có sẵn này, KHÔNG tạo Firebase project mới):
   - projectId: "${cfg.projectId}"
   - appId: "${cfg.appId}"
   - apiKey: "${cfg.apiKey}"
   - authDomain: "${cfg.authDomain}"
   - firestoreDatabaseId: "${cfg.firestoreDatabaseId}"
   - storageBucket: "${cfg.storageBucket}"
   - messagingSenderId: "${cfg.messagingSenderId}"
   * Bắt buộc khởi tạo Firestore đúng databaseId: getFirestore(app, "${cfg.firestoreDatabaseId}").
   * Đăng nhập Google (signInWithPopup) và chỉ cho phép tài khoản Quản trị ${cfg.adminEmail} truy cập dữ liệu.

2. ĐỒNG BỘ 3 BẢNG DỮ LIỆU CHUNG TRÊN FIRESTORE:
   - Collection "admin_marketing_posts": bài viết Fanpage (id, title, topic, educationLevel, week, targetChannel, keywords, hashtags, fanpageContent, firstCommentCta, groupVariants[], attachLink, scheduledAtMs, status: draft|pending_approval|scheduled|published|failed, fbPostId, fbPublishMode, publishedAtMs, postedGroupIds, createdAtMs, updatedAtMs).
   - Collection "admin_teacher_groups": danh sách hội nhóm giáo viên Facebook (id, name, url, category, memberCountLabel, cooldownDays, lastPostedAtMs, postCount, lastVariantIndex, notes, createdAtMs, updatedAtMs).
   - Collection "usage_events" (chỉ đọc): thống kê lượt truy cập, tạo giáo án và tải giáo án từ ứng dụng chính.

3. CÁC MÀN HÌNH QUẢN TRỊ CẦN CÓ (giao diện tiếng Việt, chữ to rõ dễ đọc, có nút chỉnh cỡ chữ A-/A+):
   - Tổng quan nhanh: số bài chờ duyệt, bài hẹn giờ, bài đã đăng, hội nhóm sẵn sàng đăng (hết cooldown) và thống kê lượt dùng từ usage_events.
   - Trình soạn & duyệt bài AI (dùng Gemini API tạo bài Fanpage, bình luận #1, 4 biến thể Hội nhóm chống spam và lưu thẳng lên admin_marketing_posts).
   - Kho bài & Lịch đăng Fanpage: lọc theo trạng thái, duyệt bài, chỉnh sửa, copy nhanh và đánh dấu đã đăng.
   - Quản lý Hội nhóm Giáo viên Facebook: thêm/sửa/xóa nhóm, tự tính ngày hết cooldownDays, copy luân phiên biến thể bài viết & mở link nhóm.
   - Lộ trình 30 ngày & Danh sách Đối tác tài trợ GDTC (lưu localStorage và hỗ trợ Nhập/Xuất tệp JSON chuẩn "${MARKETING_BUNDLE_SCHEMA_VERSION}" tương thích 100% với tệp xuất từ ứng dụng Soạn Giáo Án).
   - Kết nối Meta Graph API (nhập Page ID & Page Access Token theo phiên trong bộ nhớ để kiểm tra Fanpage & đăng bài) + nút mở nhanh Phòng Truyền Thông gốc (${standaloneUrl}).`;
}
