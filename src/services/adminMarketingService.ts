import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import {
  auth,
  db,
  handleFirestoreError,
  isFirebaseAdminUser,
  isFirestoreQuotaExceededError,
  isFirestoreWriteQuotaExhausted,
  markFirestoreWriteQuotaExhausted,
  OperationType,
} from '../firebase';

export type MarketingEducationLevel = 'primary' | 'thcs' | 'thpt' | 'all';
export type MarketingTargetChannel = 'fanpage' | 'groups' | 'both';
export type MarketingPostStatus = 'draft' | 'pending_approval' | 'scheduled' | 'published' | 'failed';
export type MarketingFbPublishMode = 'none' | 'immediate' | 'fb_scheduled';
export type TeacherGroupCategory = 'gdtc' | 'tieu_hoc' | 'thcs' | 'thpt' | 'chung';

export interface AdminMarketingPost {
  id: string;
  title: string;
  topic: string;
  educationLevel: MarketingEducationLevel;
  week: number;
  targetChannel: MarketingTargetChannel;
  keywords: string[];
  hashtags: string[];
  fanpageContent: string;
  firstCommentCta: string;
  groupVariants: string[];
  attachLink: string;
  scheduledAtMs: number;
  status: MarketingPostStatus;
  fbPostId: string;
  fbPublishMode: MarketingFbPublishMode;
  publishedAtMs: number;
  lastError: string;
  postedGroupIds: string[];
  updatedByUid: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface AdminTeacherGroup {
  id: string;
  name: string;
  url: string;
  category: TeacherGroupCategory;
  memberCountLabel: string;
  cooldownDays: number;
  lastPostedAtMs: number;
  postCount: number;
  lastVariantIndex: number;
  notes: string;
  updatedByUid: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface GeneratedPosterPack {
  layoutStyle?:
    | 'story_editorial'
    | 'positive_energy'
    | 'warm_quote_card'
    | 'ai_edu_modern'
    | 'app_showcase';
  badge: string;
  headline: string;
  subheadline: string;
  highlights: string[];
  cta: string;
  theme:
    | 'golden_sunlight'
    | 'energy_orange'
    | 'warm_twilight'
    | 'campus_emerald'
    | 'tech_indigo'
    | 'athletic_navy';
  visualMotif:
    | 'sunny_playground'
    | 'play_together'
    | 'evening_desk'
    | 'ai_classroom'
    | 'rainy_classroom'
    | 'lesson_table'
    | 'formation_diagram'
    | 'rainy_day_tv'
    | 'multi_grade_rocket';
}

export interface GeneratedMarketingPack {
  title: string;
  keywords: string[];
  hashtags: string[];
  fanpageContent: string;
  firstCommentCta: string;
  groupVariants: string[];
  poster?: GeneratedPosterPack;
}

export interface AnalyzedPosterResult {
  analysisSummary: string;
  mentionsApp: boolean;
  poster: GeneratedPosterPack;
}

export interface AnalyzedVideoStoryboardResult {
  analysisSummary: string;
  musicMood: 'uplifting_sunlight' | 'warm_empathy' | 'modern_ai';
  accentTheme: 'golden' | 'coral' | 'twilight' | 'indigo' | 'emerald';
  footerLabel: string;
  scenes: Array<{
    id: string;
    tag: string;
    headline: string;
    caption: string;
    durationSec: number;
    sceneMotif: 'sunny_playground' | 'play_together' | 'evening_desk' | 'ai_classroom' | 'rainy_classroom';
    motion: 'zoom_in' | 'zoom_out' | 'pan_left' | 'pan_right';
  }>;
}

export interface AutoPlannedMarketingItem {
  pillarLabel: string;
  slotLabel: string;
  scheduledAtMs: number;
  title: string;
  topic: string;
  educationLevel: MarketingEducationLevel;
  week: number;
  keywords: string[];
  hashtags: string[];
  fanpageContent: string;
  firstCommentCta: string;
  groupVariants: string[];
  attachLink: string;
}

export interface TeacherGoldenSlotOption {
  id: string;
  shortLabel: string;
  fullLabel: string;
  timestampMs: number;
}

export interface FacebookServerStatus {
  hasServerCredentials: boolean;
  maskedPageId: string;
  hasAiClient: boolean;
}

export interface VerifiedFacebookPage {
  id: string;
  name: string;
  fanCount: number | null;
  followersCount: number | null;
  link: string;
}

export interface FacebookPublishResult {
  fbPostId: string;
  hasPhoto?: boolean;
  hasVideo?: boolean;
  mode: 'immediate' | 'fb_scheduled';
  scheduledAtMs: number;
  firstCommentPosted: boolean;
  firstCommentId: string;
  firstCommentError: string;
}

const POSTS_COLLECTION = 'admin_marketing_posts';
const GROUPS_COLLECTION = 'admin_teacher_groups';
const LOCAL_POSTS_CACHE_KEY = 'pe_admin_marketing_posts_v1';
const LOCAL_GROUPS_CACHE_KEY = 'pe_admin_teacher_groups_v1';

export const FACEBOOK_GROUP_URL_REGEX =
  /^https:\/\/(www\.|m\.|web\.)?facebook\.com\/groups\/[a-zA-Z0-9._\-/?=&%]+$/;

export function isValidFacebookGroupUrl(url: string): boolean {
  const cleaned = String(url || '').trim();
  return cleaned.length >= 12 && cleaned.length <= 320 && FACEBOOK_GROUP_URL_REGEX.test(cleaned);
}

export function normalizeFacebookGroupUrl(raw: string): string {
  let s = String(raw || '').trim();
  if (!s) return '';
  if (s.startsWith('http://')) {
    s = `https://${s.slice(7)}`;
  } else if (!s.startsWith('https://') && /^(www\.|m\.|web\.)?facebook\.com\/groups\//i.test(s)) {
    s = `https://${s}`;
  }
  return s.slice(0, 320);
}

export function sanitizeAttachLink(raw: string): string {
  const s = String(raw || '').trim();
  if (!s) return '';
  if (!s.startsWith('https://')) return '';
  return s.slice(0, 400);
}

export function makeSafeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 100);
}

function toMs(ts: unknown, fallback: number): number {
  if (ts instanceof Timestamp) return ts.toMillis();
  if (ts && typeof (ts as { toMillis?: () => number }).toMillis === 'function') {
    return (ts as { toMillis: () => number }).toMillis();
  }
  const n = Number(ts);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

function loadLocalCache<T>(key: string): T[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function saveLocalCache<T>(key: string, items: T[]): void {
  try {
    localStorage.setItem(key, JSON.stringify(items.slice(0, 60)));
  } catch {}
}

async function buildAdminRequestHeaders(authToken?: string | null): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (authToken && !authToken.startsWith('local_')) {
    headers.Authorization = `Bearer ${authToken}`;
  }
  try {
    const fbUser = auth.currentUser;
    if (fbUser) {
      const idToken = await fbUser.getIdToken();
      if (idToken) {
        headers['X-Firebase-Id-Token'] = idToken;
      }
    }
  } catch {}
  return headers;
}

// ============================================================================
// SERVER API CALLS (AI Generation + Official Facebook Fanpage Graph API)
// ============================================================================

export async function fetchFacebookServerStatus(
  authToken?: string | null
): Promise<FacebookServerStatus> {
  const headers = await buildAdminRequestHeaders(authToken);
  const res = await fetch('/api/admin/marketing/facebook/status', {
    method: 'GET',
    headers,
    credentials: 'include',
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.success) {
    throw new Error(data?.error || 'Không kiểm tra được trạng thái máy chủ truyền thông.');
  }
  return {
    hasServerCredentials: Boolean(data.hasServerCredentials),
    maskedPageId: String(data.maskedPageId || ''),
    hasAiClient: Boolean(data.hasAiClient),
  };
}

export async function generateMarketingPackWithAI(
  params: {
    topic: string;
    educationLevel: MarketingEducationLevel;
    week: number;
    goal: string;
    tone: string;
    attachLink: string;
  },
  authToken?: string | null
): Promise<GeneratedMarketingPack> {
  const headers = await buildAdminRequestHeaders(authToken);
  const res = await fetch('/api/admin/marketing/generate', {
    method: 'POST',
    headers,
    credentials: 'include',
    body: JSON.stringify(params),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.success || !data?.result) {
    throw new Error(data?.error || 'Không thể sinh nội dung AI lúc này.');
  }
  return data.result as GeneratedMarketingPack;
}

export async function analyzePostAndBuildPosterWithAI(
  params: {
    title: string;
    topic: string;
    fanpageContent: string;
    goal: string;
    educationLevel: MarketingEducationLevel;
    week: number;
  },
  authToken?: string | null
): Promise<AnalyzedPosterResult> {
  const headers = await buildAdminRequestHeaders(authToken);
  const res = await fetch('/api/admin/marketing/analyze-poster', {
    method: 'POST',
    headers,
    credentials: 'include',
    body: JSON.stringify(params),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.success || !data?.result) {
    throw new Error(data?.error || 'Không thể phân tích bài viết để tạo ảnh lúc này.');
  }
  return data.result as AnalyzedPosterResult;
}

export async function analyzePostAndBuildVideoStoryboardWithAI(
  params: {
    title: string;
    topic: string;
    fanpageContent: string;
    goal: string;
    educationLevel: MarketingEducationLevel;
    week: number;
  },
  authToken?: string | null
): Promise<AnalyzedVideoStoryboardResult> {
  const headers = await buildAdminRequestHeaders(authToken);
  const res = await fetch('/api/admin/marketing/analyze-video', {
    method: 'POST',
    headers,
    credentials: 'include',
    body: JSON.stringify(params),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.success || !data?.result) {
    throw new Error(data?.error || 'Không thể phân tích bài viết để dựng kịch bản video lúc này.');
  }
  return data.result as AnalyzedVideoStoryboardResult;
}

export async function generateAutoWeeklyPlanWithAI(
  params: {
    count: number;
    educationLevel: MarketingEducationLevel;
    week: number;
    attachLink: string;
  },
  authToken?: string | null
): Promise<AutoPlannedMarketingItem[]> {
  const headers = await buildAdminRequestHeaders(authToken);
  const res = await fetch('/api/admin/marketing/auto-plan', {
    method: 'POST',
    headers,
    credentials: 'include',
    body: JSON.stringify(params),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.success || !Array.isArray(data?.items)) {
    throw new Error(data?.error || 'Không thể tự động lập lịch chiến dịch lúc này.');
  }
  return data.items as AutoPlannedMarketingItem[];
}

/**
 * Returns upcoming optimal Vietnam (UTC+7) Teacher Golden Time Slots
 * (always guaranteed at least 20 minutes ahead for native Facebook scheduling).
 */
export function getQuickTeacherGoldenSlots(): TeacherGoldenSlotOption[] {
  const VN_OFFSET_MS = 7 * 60 * 60 * 1000;
  const nowMs = Date.now();
  const minValidMs = nowMs + 20 * 60 * 1000;
  const vnNow = new Date(nowMs + VN_OFFSET_MS);
  const y = vnNow.getUTCFullYear();
  const m = vnNow.getUTCMonth();
  const d = vnNow.getUTCDate();

  const buildNextVnTime = (hour: number, minute: number, preferDayOfWeek?: number): number => {
    for (let offset = 0; offset <= 10; offset++) {
      const candidateUtc = Date.UTC(y, m, d + offset, hour, minute, 0, 0) - VN_OFFSET_MS;
      if (candidateUtc < minValidMs) continue;
      if (typeof preferDayOfWeek === 'number') {
        const vnDate = new Date(candidateUtc + VN_OFFSET_MS);
        if (vnDate.getUTCDay() !== preferDayOfWeek) continue;
      }
      return candidateUtc;
    }
    return minValidMs + 60 * 60 * 1000;
  };

  return [
    {
      id: 'evening_20',
      shortLabel: 'Tối vàng 20:00',
      fullLabel: 'Tối vàng giáo viên soạn bài (20:00)',
      timestampMs: buildNextVnTime(20, 0),
    },
    {
      id: 'noon_1150',
      shortLabel: 'Nghỉ trưa 11:50',
      fullLabel: 'Giờ nghỉ trưa tại trường (11:50)',
      timestampMs: buildNextVnTime(11, 50),
    },
    {
      id: 'morning_0645',
      shortLabel: 'Sáng sớm 06:45',
      fullLabel: 'Sáng sớm trước giờ lên lớp (06:45)',
      timestampMs: buildNextVnTime(6, 45),
    },
    {
      id: 'sunday_2015',
      shortLabel: 'CN tuần mới 20:15',
      fullLabel: 'Tối Chủ nhật chuẩn bị giáo án tuần mới (20:15)',
      timestampMs: buildNextVnTime(20, 15, 0),
    },
  ];
}

export function getCachedPendingMarketingApprovalCount(): number {
  const cached = loadLocalCache<AdminMarketingPost>(LOCAL_POSTS_CACHE_KEY);
  return cached.filter((p) => p.status === 'pending_approval').length;
}

export async function verifyFacebookFanpageConnection(
  params: { pageId?: string; pageAccessToken?: string },
  authToken?: string | null
): Promise<{
  page: VerifiedFacebookPage;
  source: 'server_env' | 'session_input';
  tokenType: 'page' | 'user';
  discoveredPages: VerifiedFacebookPage[];
  notice: string;
}> {
  const headers = await buildAdminRequestHeaders(authToken);
  const res = await fetch('/api/admin/marketing/facebook/verify', {
    method: 'POST',
    headers,
    credentials: 'include',
    body: JSON.stringify(params),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.success || !data?.page) {
    throw new Error(data?.error || 'Kiểm tra kết nối Fanpage thất bại.');
  }
  const page = data.page as VerifiedFacebookPage;
  const discoveredPages = Array.isArray(data.discoveredPages)
    ? (data.discoveredPages as VerifiedFacebookPage[])
    : [page];
  return {
    page,
    source: data.source === 'server_env' ? 'server_env' : 'session_input',
    tokenType: data.tokenType === 'user' ? 'user' : 'page',
    discoveredPages,
    notice: String(data.notice || ''),
  };
}

export async function publishToFacebookFanpage(
  params: {
    pageId?: string;
    pageAccessToken?: string;
    message: string;
    link?: string;
    includeLinkInPost?: boolean;
    firstComment?: string;
    scheduledAtMs?: number;
    imageBase64?: string;
    videoBase64?: string;
    videoTitle?: string;
  },
  authToken?: string | null
): Promise<FacebookPublishResult> {
  const headers = await buildAdminRequestHeaders(authToken);
  const res = await fetch('/api/admin/marketing/facebook/publish', {
    method: 'POST',
    headers,
    credentials: 'include',
    body: JSON.stringify(params),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.success) {
    throw new Error(data?.error || 'Không thể đăng bài lên Fanpage.');
  }
  return {
    fbPostId: String(data.fbPostId || ''),
    hasPhoto: Boolean(data.hasPhoto),
    hasVideo: Boolean(data.hasVideo),
    mode: data.mode === 'fb_scheduled' ? 'fb_scheduled' : 'immediate',
    scheduledAtMs: Number(data.scheduledAtMs) || 0,
    firstCommentPosted: Boolean(data.firstCommentPosted),
    firstCommentId: String(data.firstCommentId || ''),
    firstCommentError: String(data.firstCommentError || ''),
  };
}

// ============================================================================
// FIRESTORE PERSISTENCE (Strictly Admin-only, Bounded Queries, Local Fallback)
// ============================================================================

function clampMarketingPostPayload(
  post: Omit<AdminMarketingPost, 'createdAtMs' | 'updatedAtMs' | 'updatedByUid'>,
  uid: string
) {
  const keywords = (Array.isArray(post.keywords) ? post.keywords : [])
    .map((k) => String(k || '').trim().slice(0, 80))
    .filter(Boolean)
    .slice(0, 20);
  const hashtags = (Array.isArray(post.hashtags) ? post.hashtags : [])
    .map((h) => String(h || '').trim().slice(0, 60))
    .filter(Boolean)
    .slice(0, 20);
  const groupVariants = (Array.isArray(post.groupVariants) ? post.groupVariants : [])
    .map((v) => String(v || '').trim().slice(0, 6000))
    .filter(Boolean)
    .slice(0, 5);
  const postedGroupIds = (Array.isArray(post.postedGroupIds) ? post.postedGroupIds : [])
    .map((id) => String(id || '').trim().slice(0, 128))
    .filter(Boolean)
    .slice(0, 60);

  return {
    title: String(post.title || 'Chiến dịch GDTC').trim().slice(0, 180) || 'Chiến dịch GDTC',
    topic: String(post.topic || post.title || 'Soạn giáo án GDTC').trim().slice(0, 240) || 'Soạn giáo án GDTC',
    educationLevel: (['primary', 'thcs', 'thpt', 'all'].includes(post.educationLevel)
      ? post.educationLevel
      : 'primary') as MarketingEducationLevel,
    week: Math.max(0, Math.min(35, Math.floor(Number(post.week) || 0))),
    targetChannel: (['fanpage', 'groups', 'both'].includes(post.targetChannel)
      ? post.targetChannel
      : 'both') as MarketingTargetChannel,
    keywords,
    hashtags,
    fanpageContent: String(post.fanpageContent || '').slice(0, 8000),
    firstCommentCta: String(post.firstCommentCta || '').slice(0, 2000),
    groupVariants,
    attachLink: sanitizeAttachLink(post.attachLink),
    scheduledAtMs: Math.max(0, Math.floor(Number(post.scheduledAtMs) || 0)),
    status: (['draft', 'pending_approval', 'scheduled', 'published', 'failed'].includes(post.status)
      ? post.status
      : 'draft') as MarketingPostStatus,
    fbPostId: String(post.fbPostId || '').trim().slice(0, 128),
    fbPublishMode: (['none', 'immediate', 'fb_scheduled'].includes(post.fbPublishMode)
      ? post.fbPublishMode
      : 'none') as MarketingFbPublishMode,
    publishedAtMs: Math.max(0, Math.floor(Number(post.publishedAtMs) || 0)),
    lastError: String(post.lastError || '').slice(0, 400),
    postedGroupIds,
    updatedByUid: uid,
  };
}

function clampTeacherGroupPayload(
  group: Omit<AdminTeacherGroup, 'createdAtMs' | 'updatedAtMs' | 'updatedByUid'>,
  uid: string
) {
  const normalizedUrl = normalizeFacebookGroupUrl(group.url);
  if (!isValidFacebookGroupUrl(normalizedUrl)) {
    throw new Error('Link hội nhóm phải đúng định dạng https://www.facebook.com/groups/...');
  }
  return {
    name: String(group.name || '').trim().slice(0, 160),
    url: normalizedUrl,
    category: (['gdtc', 'tieu_hoc', 'thcs', 'thpt', 'chung'].includes(group.category)
      ? group.category
      : 'gdtc') as TeacherGroupCategory,
    memberCountLabel: String(group.memberCountLabel || '').trim().slice(0, 40),
    cooldownDays: Math.max(1, Math.min(60, Math.floor(Number(group.cooldownDays) || 5))),
    lastPostedAtMs: Math.max(0, Math.floor(Number(group.lastPostedAtMs) || 0)),
    postCount: Math.max(0, Math.min(10000, Math.floor(Number(group.postCount) || 0))),
    lastVariantIndex: Math.max(0, Math.min(10, Math.floor(Number(group.lastVariantIndex) || 0))),
    notes: String(group.notes || '').trim().slice(0, 300),
    updatedByUid: uid,
  };
}

export async function loadAdminMarketingPosts(): Promise<{
  posts: AdminMarketingPost[];
  source: 'cloud' | 'local';
}> {
  const fbUser = auth.currentUser;
  if (!isFirebaseAdminUser(fbUser)) {
    return { posts: loadLocalCache<AdminMarketingPost>(LOCAL_POSTS_CACHE_KEY), source: 'local' };
  }
  try {
    const q = query(collection(db, POSTS_COLLECTION), orderBy('updatedAt', 'desc'), limit(50));
    const snap = await getDocs(q);
    const now = Date.now();
    const posts: AdminMarketingPost[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        title: String(data.title || ''),
        topic: String(data.topic || ''),
        educationLevel: (data.educationLevel || 'primary') as MarketingEducationLevel,
        week: Number(data.week) || 0,
        targetChannel: (data.targetChannel || 'both') as MarketingTargetChannel,
        keywords: Array.isArray(data.keywords) ? data.keywords.map(String) : [],
        hashtags: Array.isArray(data.hashtags) ? data.hashtags.map(String) : [],
        fanpageContent: String(data.fanpageContent || ''),
        firstCommentCta: String(data.firstCommentCta || ''),
        groupVariants: Array.isArray(data.groupVariants) ? data.groupVariants.map(String) : [],
        attachLink: String(data.attachLink || ''),
        scheduledAtMs: Number(data.scheduledAtMs) || 0,
        status: (data.status || 'draft') as MarketingPostStatus,
        fbPostId: String(data.fbPostId || ''),
        fbPublishMode: (data.fbPublishMode || 'none') as MarketingFbPublishMode,
        publishedAtMs: Number(data.publishedAtMs) || 0,
        lastError: String(data.lastError || ''),
        postedGroupIds: Array.isArray(data.postedGroupIds) ? data.postedGroupIds.map(String) : [],
        updatedByUid: String(data.updatedByUid || ''),
        createdAtMs: toMs(data.createdAt, now),
        updatedAtMs: toMs(data.updatedAt, now),
      };
    });
    saveLocalCache(LOCAL_POSTS_CACHE_KEY, posts);
    return { posts, source: 'cloud' };
  } catch (error) {
    if (isFirestoreQuotaExceededError(error)) {
      return { posts: loadLocalCache<AdminMarketingPost>(LOCAL_POSTS_CACHE_KEY), source: 'local' };
    }
    handleFirestoreError(error, OperationType.LIST, POSTS_COLLECTION);
  }
}

export async function saveAdminMarketingPost(
  postInput: Omit<AdminMarketingPost, 'createdAtMs' | 'updatedAtMs' | 'updatedByUid'>,
  isExisting: boolean
): Promise<{ post: AdminMarketingPost; syncedCloud: boolean }> {
  const now = Date.now();
  const fbUser = auth.currentUser;
  const uid = fbUser?.uid || 'local_admin';
  const clamped = clampMarketingPostPayload(postInput, uid);
  const fullRecord: AdminMarketingPost = {
    id: postInput.id,
    ...clamped,
    createdAtMs: now,
    updatedAtMs: now,
  };

  // Always update local cache immediately so UI stays responsive
  const existingLocal = loadLocalCache<AdminMarketingPost>(LOCAL_POSTS_CACHE_KEY);
  const idx = existingLocal.findIndex((p) => p.id === fullRecord.id);
  const nextLocal =
    idx >= 0
      ? existingLocal.map((p) =>
          p.id === fullRecord.id ? { ...fullRecord, createdAtMs: p.createdAtMs || now } : p
        )
      : [fullRecord, ...existingLocal];
  saveLocalCache(LOCAL_POSTS_CACHE_KEY, nextLocal);

  if (!isFirebaseAdminUser(fbUser) || isFirestoreWriteQuotaExhausted()) {
    return { post: fullRecord, syncedCloud: false };
  }

  const docPath = `${POSTS_COLLECTION}/${postInput.id}`;
  const ref = doc(db, POSTS_COLLECTION, postInput.id);
  try {
    if (isExisting) {
      await updateDoc(ref, {
        ...clamped,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ...clamped,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return { post: fullRecord, syncedCloud: true };
  } catch (error) {
    if (isFirestoreQuotaExceededError(error)) {
      markFirestoreWriteQuotaExhausted();
      return { post: fullRecord, syncedCloud: false };
    }
    handleFirestoreError(error, isExisting ? OperationType.UPDATE : OperationType.CREATE, docPath);
  }
}

export async function deleteAdminMarketingPost(postId: string): Promise<void> {
  const existingLocal = loadLocalCache<AdminMarketingPost>(LOCAL_POSTS_CACHE_KEY);
  saveLocalCache(
    LOCAL_POSTS_CACHE_KEY,
    existingLocal.filter((p) => p.id !== postId)
  );
  const fbUser = auth.currentUser;
  if (!isFirebaseAdminUser(fbUser) || isFirestoreWriteQuotaExhausted()) return;
  const docPath = `${POSTS_COLLECTION}/${postId}`;
  try {
    await deleteDoc(doc(db, POSTS_COLLECTION, postId));
  } catch (error) {
    if (isFirestoreQuotaExceededError(error)) {
      markFirestoreWriteQuotaExhausted();
      return;
    }
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

export async function loadAdminTeacherGroups(): Promise<{
  groups: AdminTeacherGroup[];
  source: 'cloud' | 'local';
}> {
  const fbUser = auth.currentUser;
  if (!isFirebaseAdminUser(fbUser)) {
    return { groups: loadLocalCache<AdminTeacherGroup>(LOCAL_GROUPS_CACHE_KEY), source: 'local' };
  }
  try {
    const q = query(collection(db, GROUPS_COLLECTION), orderBy('updatedAt', 'desc'), limit(50));
    const snap = await getDocs(q);
    const now = Date.now();
    const groups: AdminTeacherGroup[] = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        name: String(data.name || ''),
        url: String(data.url || ''),
        category: (data.category || 'gdtc') as TeacherGroupCategory,
        memberCountLabel: String(data.memberCountLabel || ''),
        cooldownDays: Math.max(1, Number(data.cooldownDays) || 5),
        lastPostedAtMs: Number(data.lastPostedAtMs) || 0,
        postCount: Number(data.postCount) || 0,
        lastVariantIndex: Number(data.lastVariantIndex) || 0,
        notes: String(data.notes || ''),
        updatedByUid: String(data.updatedByUid || ''),
        createdAtMs: toMs(data.createdAt, now),
        updatedAtMs: toMs(data.updatedAt, now),
      };
    });
    saveLocalCache(LOCAL_GROUPS_CACHE_KEY, groups);
    return { groups, source: 'cloud' };
  } catch (error) {
    if (isFirestoreQuotaExceededError(error)) {
      return { groups: loadLocalCache<AdminTeacherGroup>(LOCAL_GROUPS_CACHE_KEY), source: 'local' };
    }
    handleFirestoreError(error, OperationType.LIST, GROUPS_COLLECTION);
  }
}

export async function saveAdminTeacherGroup(
  groupInput: Omit<AdminTeacherGroup, 'createdAtMs' | 'updatedAtMs' | 'updatedByUid'>,
  isExisting: boolean
): Promise<{ group: AdminTeacherGroup; syncedCloud: boolean }> {
  const now = Date.now();
  const fbUser = auth.currentUser;
  const uid = fbUser?.uid || 'local_admin';
  const clamped = clampTeacherGroupPayload(groupInput, uid);
  const fullRecord: AdminTeacherGroup = {
    id: groupInput.id,
    ...clamped,
    createdAtMs: now,
    updatedAtMs: now,
  };

  const existingLocal = loadLocalCache<AdminTeacherGroup>(LOCAL_GROUPS_CACHE_KEY);
  const idx = existingLocal.findIndex((g) => g.id === fullRecord.id);
  const nextLocal =
    idx >= 0
      ? existingLocal.map((g) =>
          g.id === fullRecord.id ? { ...fullRecord, createdAtMs: g.createdAtMs || now } : g
        )
      : [fullRecord, ...existingLocal];
  saveLocalCache(LOCAL_GROUPS_CACHE_KEY, nextLocal);

  if (!isFirebaseAdminUser(fbUser) || isFirestoreWriteQuotaExhausted()) {
    return { group: fullRecord, syncedCloud: false };
  }

  const docPath = `${GROUPS_COLLECTION}/${groupInput.id}`;
  const ref = doc(db, GROUPS_COLLECTION, groupInput.id);
  try {
    if (isExisting) {
      await updateDoc(ref, {
        ...clamped,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ...clamped,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return { group: fullRecord, syncedCloud: true };
  } catch (error) {
    if (isFirestoreQuotaExceededError(error)) {
      markFirestoreWriteQuotaExhausted();
      return { group: fullRecord, syncedCloud: false };
    }
    handleFirestoreError(error, isExisting ? OperationType.UPDATE : OperationType.CREATE, docPath);
  }
}

export async function deleteAdminTeacherGroup(groupId: string): Promise<void> {
  const existingLocal = loadLocalCache<AdminTeacherGroup>(LOCAL_GROUPS_CACHE_KEY);
  saveLocalCache(
    LOCAL_GROUPS_CACHE_KEY,
    existingLocal.filter((g) => g.id !== groupId)
  );
  const fbUser = auth.currentUser;
  if (!isFirebaseAdminUser(fbUser) || isFirestoreWriteQuotaExhausted()) return;
  const docPath = `${GROUPS_COLLECTION}/${groupId}`;
  try {
    await deleteDoc(doc(db, GROUPS_COLLECTION, groupId));
  } catch (error) {
    if (isFirestoreQuotaExceededError(error)) {
      markFirestoreWriteQuotaExhausted();
      return;
    }
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}
