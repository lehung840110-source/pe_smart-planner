import {
  doc,
  getDoc,
  getDocFromServer,
  setDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  Timestamp,
  DocumentReference,
  DocumentSnapshot,
} from 'firebase/firestore';
import { SgkImageItem } from '../types/gdtc';
import {
  db,
  auth,
  OperationType,
  handleFirestoreError,
  isFirebaseAdminUser,
  ADMIN_CLOUD_EMAIL,
  isFirestoreQuotaExceededError,
  markFirestoreWriteQuotaExhausted,
  clearFirestoreWriteQuotaCooldown,
} from '../firebase';

export interface PublishedSharedLibraryCatalog {
  version: number;
  updatedAt: number;
  fingerprint: string;
  totalCount: number;
  removedDefaultIds: string[];
  images: SgkImageItem[];
}

export type RepoSyncPhase =
  | 'idle'
  | 'checking'
  | 'needs_admin_auth'
  | 'syncing'
  | 'synced'
  | 'vercel_synced'
  | 'error';

export interface RepoSyncState {
  phase: RepoSyncPhase;
  publishedCount: number;
  totalCount: number;
  uploadedCount: number;
  progressCurrent: number;
  progressTotal: number;
  lastPublishedAt: number;
  message?: string;
}

const CATALOG_COLLECTION = 'shared_sgk_catalog';
const CATALOG_DOC_ID = 'latest';
const CHUNKS_SUBCOLLECTION = 'chunks';
const CLOUD_FP_CACHE_KEY = 'gdtc_cloud_sgk_catalog_fp_v1';
const CLOUD_COUNT_CACHE_KEY = 'gdtc_cloud_sgk_catalog_count_v1';
const CLOUD_SYNC_LOCK_KEY = 'gdtc_cloud_sgk_sync_lock_v1';
const CLOUD_SYNC_LOCK_TTL_MS = 45_000;

function acquireCrossTabSyncLock(ownerId: string): boolean {
  try {
    const raw = localStorage.getItem(CLOUD_SYNC_LOCK_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { ownerId?: string; expiresAt?: number };
      if (
        parsed &&
        parsed.ownerId &&
        parsed.ownerId !== ownerId &&
        typeof parsed.expiresAt === 'number' &&
        parsed.expiresAt > Date.now()
      ) {
        return false;
      }
    }
    localStorage.setItem(
      CLOUD_SYNC_LOCK_KEY,
      JSON.stringify({ ownerId, expiresAt: Date.now() + CLOUD_SYNC_LOCK_TTL_MS })
    );
    return true;
  } catch {
    return true;
  }
}

function refreshCrossTabSyncLock(ownerId: string): void {
  try {
    localStorage.setItem(
      CLOUD_SYNC_LOCK_KEY,
      JSON.stringify({ ownerId, expiresAt: Date.now() + CLOUD_SYNC_LOCK_TTL_MS })
    );
  } catch {}
}

function releaseCrossTabSyncLock(ownerId: string): void {
  try {
    const raw = localStorage.getItem(CLOUD_SYNC_LOCK_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as { ownerId?: string };
    if (!parsed?.ownerId || parsed.ownerId === ownerId) {
      localStorage.removeItem(CLOUD_SYNC_LOCK_KEY);
    }
  } catch {}
}

function isNotFoundError(err: unknown): boolean {
  const code = typeof (err as any)?.code === 'string' ? (err as any).code.toLowerCase() : '';
  const msg = (err instanceof Error ? err.message : String(err || '')).toLowerCase();
  return code === 'not-found' || msg.includes('no document to update') || msg.includes('not-found');
}

async function readDocFromServerSafe(
  ref: DocumentReference
): Promise<DocumentSnapshot> {
  try {
    return await getDocFromServer(ref);
  } catch (firstErr) {
    if (isFirestoreQuotaExceededError(firstErr) || isPermissionError(firstErr)) {
      throw firstErr;
    }
    // Retry once against server after brief backoff before falling back to regular getDoc
    await new Promise((r) => setTimeout(r, 350));
    try {
      return await getDocFromServer(ref);
    } catch (secondErr) {
      if (isFirestoreQuotaExceededError(secondErr) || isPermissionError(secondErr)) {
        throw secondErr;
      }
      return await getDoc(ref);
    }
  }
}

const MAX_ITEMS_PER_CHUNK = 22; // Strictly <= 25 (blueprint & firestore.rules limit)
const MAX_CHUNK_BYTES = 520_000; // Compact chunk size to minimize Firestore write units
const MAX_SINGLE_DATAURL_CHARS = 42_000; // Compress to crisp ~30 KB WebP so 309 images fit well inside daily free quota
const MAX_CLOUD_IMAGE_DIM = 560;

/**
 * Fast deterministic 64-bit hex fingerprint (strictly matching ^[a-zA-Z0-9_-]+$)
 */
function fnv1aHex(input: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < input.length; i++) {
    const c = input.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= c + ((i & 0xff) << 1);
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  const p1 = (h1 >>> 0).toString(16).padStart(8, '0');
  const p2 = (h2 >>> 0).toString(16).padStart(8, '0');
  return `${p1}${p2}`;
}

function getImgUrlSignature(url: string): string {
  if (!url) return '';
  if (!url.startsWith('data:')) return url;
  const len = url.length;
  const head = url.slice(0, 64);
  const midStart = Math.max(0, Math.floor(len / 2) - 24);
  const mid = url.slice(midStart, midStart + 48);
  const tail = url.slice(Math.max(0, len - 48));
  return `data:${len}:${fnv1aHex(head + '|' + mid + '|' + tail)}`;
}

/**
 * Deterministic fingerprint across the entire image library metadata + content.
 * Strictly conforms to ^[a-zA-Z0-9_-]+$ and <= 128 chars for Firestore rules.
 */
export function computeLibraryFingerprint(
  images: SgkImageItem[],
  removedDefaultIds: string[] = []
): string {
  const normalized = images
    .map((img) => {
      const keywords = Array.isArray(img.matchKeywords)
        ? [...img.matchKeywords].sort().join(',')
        : '';
      return [
        img.id,
        img.title || '',
        img.grade || '',
        img.topicId || '',
        img.topicTitle || '',
        img.lessonId || '',
        img.lessonTitle || '',
        img.folder || '',
        img.category || '',
        img.page ?? '',
        img.sortOrder ?? '',
        img.caption || '',
        keywords,
        getImgUrlSignature(img.imgUrl || ''),
      ].join('\u001f');
    })
    .sort()
    .join('\n');

  const removedPart = [...removedDefaultIds].sort().join(',');
  return `v2_${images.length}_${fnv1aHex(normalized + '\u001e' + removedPart)}`.slice(0, 120);
}

export function computeRemovedDefaultIds(
  images: SgkImageItem[],
  defaultImages: SgkImageItem[]
): string[] {
  const presentIds = new Set(images.map((i) => i.id));
  return defaultImages
    .map((d) => d.id)
    .filter((id) => !presentIds.has(id))
    .slice(0, 150);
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

/**
 * Compress oversized raster images cleanly via offscreen canvas before storing in Firestore
 * so even 2.2 MB scans shrink to crisp ~90-150 KB WebP/JPEG without visual degradation.
 */
async function optimizeImageUrlForCloud(imgUrl: string): Promise<string> {
  if (!imgUrl || typeof imgUrl !== 'string') return '';
  const trimmed = imgUrl.trim();

  // Keep built-in static /assets/... URLs, https URLs, and small SVG diagrams as-is
  if (
    trimmed.startsWith('/assets/') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('data:image/svg+xml')
  ) {
    return trimmed;
  }

  let sourceDataUrl = trimmed;

  // If an image points to local /sgk-library/files/... (AI Studio local dev), inline it so Vercel can render it
  if (trimmed.startsWith('/sgk-library/files/')) {
    try {
      const resp = await fetch(trimmed);
      if (!resp.ok) return trimmed;
      const blob = await resp.blob();
      sourceDataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('FileReader failed'));
        reader.readAsDataURL(blob);
      });
    } catch {
      return trimmed;
    }
  }

  if (!sourceDataUrl.startsWith('data:image/')) {
    return sourceDataUrl;
  }

  // Already compact enough for Firestore chunking
  if (sourceDataUrl.length <= MAX_SINGLE_DATAURL_CHARS) {
    return sourceDataUrl;
  }

  // Resize & compress smoothly on canvas (preserves clarity for textbook illustrations & Word A4)
  if (typeof document === 'undefined') {
    return sourceDataUrl;
  }

  return new Promise<string>((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        let w = img.naturalWidth || img.width || 800;
        let h = img.naturalHeight || img.height || 600;
        const maxSide = Math.max(w, h);
        if (maxSide > MAX_CLOUD_IMAGE_DIM) {
          const scale = MAX_CLOUD_IMAGE_DIM / maxSide;
          w = Math.max(1, Math.round(w * scale));
          h = Math.max(1, Math.round(h * scale));
        }

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(sourceDataUrl);
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);

        // Try WebP first, then JPEG; step down quality if still above single-image budget
        const attempts: Array<{ mime: string; q: number }> = [
          { mime: 'image/webp', q: 0.72 },
          { mime: 'image/webp', q: 0.56 },
          { mime: 'image/webp', q: 0.42 },
          { mime: 'image/jpeg', q: 0.65 },
          { mime: 'image/jpeg', q: 0.48 },
        ];

        let best = sourceDataUrl;
        for (const { mime, q } of attempts) {
          const candidate = canvas.toDataURL(mime, q);
          if (candidate && candidate.startsWith('data:image/') && candidate.length < best.length) {
            best = candidate;
            if (best.length <= MAX_SINGLE_DATAURL_CHARS) break;
          }
        }
        resolve(best);
      } catch {
        resolve(sourceDataUrl);
      }
    };
    img.onerror = () => resolve(sourceDataUrl);
    img.src = sourceDataUrl;
  });
}

function sanitizeImageForFirestore(img: SgkImageItem, imgUrl: string): Record<string, unknown> {
  const clean: Record<string, unknown> = {
    id: String(img.id).trim().slice(0, 120),
    title: String(img.title || 'Ảnh SGK GDTC').trim().slice(0, 260),
    grade: /^[1-5]$/.test(String(img.grade || '').trim()) ? String(img.grade).trim() : '1',
    category: img.category || 'dong_tac',
    imgUrl,
    caption: String(img.caption || '').trim().slice(0, 800),
    selected: false,
  };
  if (img.topicId) clean.topicId = String(img.topicId).trim().slice(0, 120);
  if (img.topicTitle) clean.topicTitle = String(img.topicTitle).trim().slice(0, 220);
  if (img.lessonId) clean.lessonId = String(img.lessonId).trim().slice(0, 120);
  if (img.lessonTitle) clean.lessonTitle = String(img.lessonTitle).trim().slice(0, 260);
  if (img.folder) clean.folder = img.folder;
  if (typeof img.page === 'number' && Number.isFinite(img.page)) clean.page = Math.round(img.page);
  if (typeof img.sortOrder === 'number' && Number.isFinite(img.sortOrder)) {
    clean.sortOrder = Math.round(img.sortOrder);
  }
  if (Array.isArray(img.matchKeywords) && img.matchKeywords.length > 0) {
    clean.matchKeywords = img.matchKeywords
      .filter((k): k is string => typeof k === 'string' && k.trim().length > 0)
      .map((k) => k.trim().slice(0, 80))
      .slice(0, 24);
  }
  if (typeof img.createdAt === 'number' && Number.isFinite(img.createdAt)) {
    clean.createdAt = Math.round(img.createdAt);
  }
  if (typeof img.updatedAt === 'number' && Number.isFinite(img.updatedAt)) {
    clean.updatedAt = Math.round(img.updatedAt);
  }
  return clean;
}

function estimateUtf8Bytes(obj: unknown): number {
  const str = JSON.stringify(obj);
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(str).length;
  }
  return str.length * 2;
}

/**
 * Fetch the live shared SGK image catalog from Cloud Firestore.
 * Works directly on giaoan2018.vercel.app, AI Studio, and mobile browsers with ZERO login required!
 * Returning visitors only use 1 single Firestore read when already up-to-date.
 */
export async function fetchCloudSharedLibrary(options?: {
  localImageCount?: number;
  forceDownload?: boolean;
}): Promise<{
  catalog: PublishedSharedLibraryCatalog | null;
  upToDate: boolean;
  cloudCount: number;
  cloudUpdatedAt: number;
  cloudFingerprint: string;
}> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return {
      catalog: null,
      upToDate: false,
      cloudCount: 0,
      cloudUpdatedAt: 0,
      cloudFingerprint: '',
    };
  }
  const metaPath = `${CATALOG_COLLECTION}/${CATALOG_DOC_ID}`;
  try {
    const metaRef = doc(db, CATALOG_COLLECTION, CATALOG_DOC_ID);
    const metaSnap = await getDoc(metaRef);
    if (!metaSnap.exists()) {
      return {
        catalog: null,
        upToDate: false,
        cloudCount: 0,
        cloudUpdatedAt: 0,
        cloudFingerprint: '',
      };
    }

    const meta = metaSnap.data() as Record<string, any>;
    const cloudFingerprint = typeof meta.fingerprint === 'string' ? meta.fingerprint : '';
    const cloudCount = Number(meta.totalCount) || 0;
    const chunkCount = Number(meta.chunkCount) || 0;
    const cloudUpdatedAt = timestampToMs(meta.updatedAt);
    const removedDefaultIds = Array.isArray(meta.removedDefaultIds)
      ? meta.removedDefaultIds.filter((x: unknown): x is string => typeof x === 'string')
      : [];

    if (cloudCount <= 0 || chunkCount <= 0) {
      return {
        catalog: null,
        upToDate: false,
        cloudCount: 0,
        cloudUpdatedAt,
        cloudFingerprint,
      };
    }

    // Fast path: if this browser already downloaded this exact fingerprint AND still holds all images in IndexedDB
    let cachedFp = '';
    try {
      cachedFp = localStorage.getItem(CLOUD_FP_CACHE_KEY) || '';
    } catch {}

    const localCount = options?.localImageCount ?? 0;
    if (
      !options?.forceDownload &&
      cachedFp &&
      cachedFp === cloudFingerprint &&
      localCount >= cloudCount
    ) {
      return {
        catalog: null,
        upToDate: true,
        cloudCount,
        cloudUpdatedAt,
        cloudFingerprint,
      };
    }

    // Download all chunks in parallel batches of 6 via direct getDoc (zero list queries)
    const allItems: SgkImageItem[] = [];
    const PARALLEL_READS = 6;
    for (let start = 0; start < chunkCount; start += PARALLEL_READS) {
      const batchIndices: number[] = [];
      for (let i = start; i < Math.min(start + PARALLEL_READS, chunkCount); i++) {
        batchIndices.push(i);
      }
      const snaps = await Promise.all(
        batchIndices.map(async (idx) => {
          const chunkPath = `${CATALOG_COLLECTION}/${CATALOG_DOC_ID}/${CHUNKS_SUBCOLLECTION}/chunk_${idx}`;
          try {
            return await getDoc(
              doc(db, CATALOG_COLLECTION, CATALOG_DOC_ID, CHUNKS_SUBCOLLECTION, `chunk_${idx}`)
            );
          } catch (err) {
            if (isPermissionError(err)) {
              handleFirestoreError(err, OperationType.GET, chunkPath);
            }
            return null;
          }
        })
      );

      for (const snap of snaps) {
        if (!snap || !snap.exists()) continue;
        const data = snap.data() as Record<string, any>;
        if (!Array.isArray(data.items)) continue;
        for (const item of data.items) {
          if (
            item &&
            typeof item.id === 'string' &&
            item.id.trim().length > 0 &&
            typeof item.imgUrl === 'string' &&
            item.imgUrl.trim().length > 0
          ) {
            allItems.push({ ...item, selected: false } as SgkImageItem);
          }
        }
      }
    }

    if (allItems.length > 0) {
      try {
        localStorage.setItem(CLOUD_FP_CACHE_KEY, cloudFingerprint);
        localStorage.setItem(CLOUD_COUNT_CACHE_KEY, String(allItems.length));
      } catch {}
    }

    return {
      catalog: {
        version: Number(meta.version) || 1,
        updatedAt: cloudUpdatedAt,
        fingerprint: cloudFingerprint,
        totalCount: allItems.length,
        removedDefaultIds,
        images: allItems,
      },
      upToDate: false,
      cloudCount: allItems.length,
      cloudUpdatedAt,
      cloudFingerprint,
    };
  } catch (err) {
    if (isPermissionError(err)) {
      handleFirestoreError(err, OperationType.GET, metaPath);
    }
    // Gracefully fall back offline without breaking the app
    return {
      catalog: null,
      upToDate: false,
      cloudCount: 0,
      cloudUpdatedAt: 0,
      cloudFingerprint: '',
    };
  }
}

function isPermissionError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err || '');
  return (
    msg.includes('Missing or insufficient permissions') ||
    msg.includes('permission-denied') ||
    msg.includes('PERMISSION_DENIED')
  );
}

/**
 * Fallback reader for static /sgk-library/catalog.json if present on host.
 */
export async function fetchPublishedSharedLibrary(): Promise<PublishedSharedLibraryCatalog | null> {
  try {
    const res = await fetch(`/sgk-library/catalog.json?t=${Date.now()}`, {
      method: 'GET',
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return null;
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json') && !contentType.includes('text/plain')) {
      return null;
    }
    const data = await res.json();
    if (!data || !Array.isArray(data.images) || data.images.length === 0) return null;
    const validImages: SgkImageItem[] = data.images.filter(
      (item: any) =>
        item &&
        typeof item.id === 'string' &&
        item.id.trim().length > 0 &&
        typeof item.imgUrl === 'string' &&
        item.imgUrl.trim().length > 0
    );
    if (validImages.length === 0) return null;
    return {
      version: Number(data.version) || 1,
      updatedAt: Number(data.updatedAt) || 0,
      fingerprint: typeof data.fingerprint === 'string' ? data.fingerprint : '',
      totalCount: validImages.length,
      removedDefaultIds: Array.isArray(data.removedDefaultIds)
        ? data.removedDefaultIds.filter((x: unknown): x is string => typeof x === 'string')
        : [],
      images: validImages.map((img) => ({ ...img, selected: false })),
    };
  } catch {
    return null;
  }
}

/**
 * Smartly merges the Cloud Firestore shared library with local IndexedDB images
 * and built-in default images.
 */
export function mergePublishedLibraryWithLocal(
  localImages: SgkImageItem[],
  publishedCatalog: PublishedSharedLibraryCatalog | null,
  defaultImages: SgkImageItem[]
): {
  mergedImages: SgkImageItem[];
  changed: boolean;
  addedCount: number;
  updatedCount: number;
} {
  const defaultIdSet = new Set(defaultImages.map((d) => d.id));
  const removedDefaultSet = new Set(publishedCatalog?.removedDefaultIds || []);
  const publishedImages = publishedCatalog?.images || [];

  const resultMap = new Map<string, SgkImageItem>();
  let addedCount = 0;
  let updatedCount = 0;

  // 1. Keep local IndexedDB images (skipping defaults that Admin explicitly deleted in cloud catalog)
  for (const img of localImages) {
    if (!img?.id) continue;
    if (publishedImages.length > 0 && defaultIdSet.has(img.id) && removedDefaultSet.has(img.id)) {
      continue;
    }
    resultMap.set(img.id, { ...img, selected: false });
  }

  // 2. Hydrate / upgrade from cloud shared catalog
  for (const pub of publishedImages) {
    const existing = resultMap.get(pub.id);
    if (!existing) {
      resultMap.set(pub.id, { ...pub, selected: false });
      addedCount++;
      continue;
    }

    const existingUpdatedAt = Number(existing.updatedAt || 0);
    const pubUpdatedAt = Number(pub.updatedAt || 0);
    const existingIsStaticDefault =
      typeof existing.imgUrl === 'string' && existing.imgUrl.startsWith('/assets/');
    const existingIsBrokenLocalFile =
      typeof existing.imgUrl === 'string' && existing.imgUrl.startsWith('/sgk-library/files/');
    const metadataChanged =
      pub.title !== existing.title ||
      pub.folder !== existing.folder ||
      pub.lessonId !== existing.lessonId ||
      pub.caption !== existing.caption ||
      pub.sortOrder !== existing.sortOrder;

    if (
      pubUpdatedAt > existingUpdatedAt ||
      existingIsBrokenLocalFile ||
      (existingIsStaticDefault && (pub.imgUrl !== existing.imgUrl || metadataChanged)) ||
      (!existing.imgUrl && Boolean(pub.imgUrl))
    ) {
      resultMap.set(pub.id, {
        ...existing,
        ...pub,
        selected: false,
      });
      updatedCount++;
    }
  }

  // 3. Ensure any missing built-in defaults (NOT removed by Admin) are present
  for (const def of defaultImages) {
    if (removedDefaultSet.has(def.id)) continue;
    if (!resultMap.has(def.id)) {
      resultMap.set(def.id, { ...def, selected: false });
      addedCount++;
    }
  }

  const mergedImages = Array.from(resultMap.values());
  const changed =
    addedCount > 0 || updatedCount > 0 || mergedImages.length !== localImages.length;

  return {
    mergedImages,
    changed,
    addedCount,
    updatedCount,
  };
}

export interface PublishToCloudResult {
  needsAdminAuth?: boolean;
  alreadySynced?: boolean;
  syncedCount: number;
  chunkCount: number;
  updatedAt: number;
  fingerprint: string;
  error?: string;
}

/**
 * Publishes the Admin's full SGK image library (e.g., all 309+ images) directly to
 * Cloud Firestore (`shared_sgk_catalog/latest` + `chunks/chunk_0..N`) so every user
 * on giaoan2018.vercel.app (PC & mobile) immediately receives all images live!
 */
export async function publishImagesToCloudFirestore(
  images: SgkImageItem[],
  defaultImages: SgkImageItem[],
  onProgress?: (info: { current: number; total: number; stage: 'prepare' | 'upload' }) => void,
  options?: { force?: boolean }
): Promise<PublishToCloudResult> {
  const fbUser = auth.currentUser;
  if (!isFirebaseAdminUser(fbUser)) {
    return {
      needsAdminAuth: true,
      syncedCount: 0,
      chunkCount: 0,
      updatedAt: 0,
      fingerprint: '',
      error: `Cần xác nhận tài khoản Google Admin (${ADMIN_CLOUD_EMAIL}) để đồng bộ lên đám mây Vercel.`,
    };
  }

  const adminUid = fbUser!.uid;
  const syncOwnerId = `${adminUid}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

  // Avoid concurrent multi-tab admin writes racing on the same chunk documents
  if (!acquireCrossTabSyncLock(syncOwnerId)) {
    return {
      alreadySynced: true,
      syncedCount: images.length,
      chunkCount: 0,
      updatedAt: Date.now(),
      fingerprint: computeLibraryFingerprint(images, computeRemovedDefaultIds(images, defaultImages)),
    };
  }

  try {
    // Ensure fresh Firebase Auth ID token before writing protected admin paths
    try {
      await fbUser!.getIdToken();
    } catch {}

    const removedDefaultIds = computeRemovedDefaultIds(images, defaultImages);
    const fingerprint = computeLibraryFingerprint(images, removedDefaultIds);

    const metaRef = doc(db, CATALOG_COLLECTION, CATALOG_DOC_ID);
    const metaPath = `${CATALOG_COLLECTION}/${CATALOG_DOC_ID}`;

    const QUOTA_ERROR_MSG =
      'Hạn mức ghi miễn phí trong ngày của Cloud Firestore đã hết (tự động cấp lại vào ngày mai). Kho ảnh hiện tại vẫn được lưu an toàn trên máy này; vui lòng thử đồng bộ lại sau khi hạn mức được đặt lại.';

    let existingMetaExists = false;
    let existingMetaData: Record<string, any> | null = null;
    try {
      const snap = await readDocFromServerSafe(metaRef);
      if (snap.exists()) {
        existingMetaExists = true;
        existingMetaData = snap.data() as Record<string, any>;
      }
    } catch (err) {
      if (isFirestoreQuotaExceededError(err)) {
        markFirestoreWriteQuotaExhausted();
        return {
          syncedCount: 0,
          chunkCount: 0,
          updatedAt: 0,
          fingerprint,
          error: QUOTA_ERROR_MSG,
        };
      }
      handleFirestoreError(err, OperationType.GET, metaPath);
    }

    if (
      !options?.force &&
      existingMetaData &&
      existingMetaData.fingerprint === fingerprint &&
      Number(existingMetaData.totalCount) === images.length &&
      Number(existingMetaData.chunkCount) > 0
    ) {
      try {
        localStorage.setItem(CLOUD_FP_CACHE_KEY, fingerprint);
        localStorage.setItem(CLOUD_COUNT_CACHE_KEY, String(images.length));
      } catch {}
      return {
        alreadySynced: true,
        syncedCount: Number(existingMetaData.totalCount) || images.length,
        chunkCount: Number(existingMetaData.chunkCount) || 0,
        updatedAt: timestampToMs(existingMetaData.updatedAt),
        fingerprint,
      };
    }

    // Step 1: Optimize oversized images and pack into byte-safe chunks (<= 22 items & <= 520 KB each)
    const validSourceImages = images.filter((img) => Boolean(img?.id && img?.imgUrl));
    const chunks: Array<Record<string, unknown>[]> = [];
    let currentChunk: Record<string, unknown>[] = [];
    let currentBytes = 0;

    for (let i = 0; i < validSourceImages.length; i++) {
      const img = validSourceImages[i];
      if (i % 10 === 0 || i === validSourceImages.length - 1) {
        refreshCrossTabSyncLock(syncOwnerId);
        onProgress?.({ current: i + 1, total: validSourceImages.length, stage: 'prepare' });
      }
      const optimizedUrl = await optimizeImageUrlForCloud(img.imgUrl);
      if (!optimizedUrl) continue;
      const cleanItem = sanitizeImageForFirestore(img, optimizedUrl);
      const itemBytes = estimateUtf8Bytes(cleanItem) + 64;

      // Skip single corrupt/massive item if still somehow above Firestore document limit
      if (itemBytes > MAX_CHUNK_BYTES) {
        console.warn('Skipping oversized image item for Firestore:', img.id, itemBytes);
        continue;
      }

      if (
        currentChunk.length >= MAX_ITEMS_PER_CHUNK ||
        (currentChunk.length > 0 && currentBytes + itemBytes > MAX_CHUNK_BYTES)
      ) {
        chunks.push(currentChunk);
        currentChunk = [];
        currentBytes = 0;
      }

      currentChunk.push(cleanItem);
      currentBytes += itemBytes;
    }
    if (currentChunk.length > 0) {
      chunks.push(currentChunk);
    }

    if (chunks.length > 120) {
      return {
        syncedCount: 0,
        chunkCount: chunks.length,
        updatedAt: 0,
        fingerprint,
        error: 'Thư viện ảnh vượt quá giới hạn 120 gói dữ liệu đám mây.',
      };
    }

    const totalPackedItems = chunks.reduce((acc, c) => acc + c.length, 0);

    const ensureParentMetaExists = async (): Promise<boolean> => {
      if (existingMetaExists) return true;
      try {
        await setDoc(metaRef, {
          version: 1,
          fingerprint: 'initializing',
          totalCount: 0,
          chunkCount: 0,
          removedDefaultIds: [],
          updatedByUid: adminUid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        existingMetaExists = true;
        return true;
      } catch (err) {
        if (isFirestoreQuotaExceededError(err)) {
          markFirestoreWriteQuotaExhausted();
          return false;
        }
        // If another tab created `latest` concurrently, setDoc triggers `allow update` and fails immutable `createdAt`.
        if (isPermissionError(err)) {
          try {
            const recheck = await readDocFromServerSafe(metaRef);
            if (recheck.exists()) {
              existingMetaExists = true;
              existingMetaData = recheck.data() as Record<string, any>;
              return true;
            }
          } catch {}
        }
        handleFirestoreError(err, OperationType.CREATE, metaPath);
      }
    };

    // Step 2: Ensure parent catalog document exists FIRST (satisfies Master Gate in firestore.rules)
    if (!existingMetaExists) {
      const parentOk = await ensureParentMetaExists();
      if (!parentOk) {
        return {
          syncedCount: 0,
          chunkCount: chunks.length,
          updatedAt: 0,
          fingerprint,
          error: QUOTA_ERROR_MSG,
        };
      }
    }

    // Step 3: Write chunks sequentially with server-authoritative existence check & create/update reconciliation
    const prevChunkCount = Number(existingMetaData?.chunkCount) || 0;
    let completedChunks = 0;
    onProgress?.({ current: 0, total: chunks.length, stage: 'upload' });

    for (let chunkIndex = 0; chunkIndex < chunks.length; chunkIndex++) {
      refreshCrossTabSyncLock(syncOwnerId);
      const items = chunks[chunkIndex];
      const chunkId = `chunk_${chunkIndex}`;
      const chunkPath = `${CATALOG_COLLECTION}/${CATALOG_DOC_ID}/${CHUNKS_SUBCOLLECTION}/${chunkId}`;
      const chunkRef = doc(
        db,
        CATALOG_COLLECTION,
        CATALOG_DOC_ID,
        CHUNKS_SUBCOLLECTION,
        chunkId
      );

      let chunkExists = false;
      let existingChunkItemsJson = '';
      try {
        const snap = await readDocFromServerSafe(chunkRef);
        if (snap.exists()) {
          chunkExists = true;
          const existingData = snap.data() as Record<string, any>;
          if (Array.isArray(existingData?.items)) {
            existingChunkItemsJson = JSON.stringify(existingData.items);
          }
        }
      } catch (readErr) {
        if (isFirestoreQuotaExceededError(readErr)) {
          markFirestoreWriteQuotaExhausted();
          return {
            syncedCount: 0,
            chunkCount: chunks.length,
            updatedAt: 0,
            fingerprint,
            error: QUOTA_ERROR_MSG,
          };
        }
        // Do not silently swallow read failures; try reconciling on write below
        chunkExists = false;
      }

      // Zero-write optimization: skip chunk if identical to what is already stored in Firestore
      const nextItemsJson = JSON.stringify(items);
      if (chunkExists && existingChunkItemsJson && existingChunkItemsJson === nextItemsJson) {
        completedChunks++;
        onProgress?.({ current: completedChunks, total: chunks.length, stage: 'upload' });
        continue;
      }

      const createPayload = {
        catalogId: CATALOG_DOC_ID,
        chunkIndex,
        fingerprint,
        items,
        updatedByUid: adminUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      const updatePayload = {
        chunkIndex,
        fingerprint,
        items,
        updatedByUid: adminUid,
        updatedAt: serverTimestamp(),
      };

      const healExistingChunk = async (): Promise<'ok' | 'quota'> => {
        try {
          await deleteDoc(chunkRef);
          await setDoc(chunkRef, createPayload);
          return 'ok';
        } catch (healErr) {
          if (isFirestoreQuotaExceededError(healErr)) {
            markFirestoreWriteQuotaExhausted();
            return 'quota';
          }
          handleFirestoreError(healErr, OperationType.WRITE, chunkPath);
        }
      };

      if (chunkExists) {
        try {
          await updateDoc(chunkRef, updatePayload);
        } catch (err) {
          if (isFirestoreQuotaExceededError(err)) {
            markFirestoreWriteQuotaExhausted();
            return {
              syncedCount: 0,
              chunkCount: chunks.length,
              updatedAt: 0,
              fingerprint,
              error: QUOTA_ERROR_MSG,
            };
          }
          if (isNotFoundError(err)) {
            try {
              await setDoc(chunkRef, createPayload);
            } catch (createErr) {
              if (isFirestoreQuotaExceededError(createErr)) {
                markFirestoreWriteQuotaExhausted();
                return {
                  syncedCount: 0,
                  chunkCount: chunks.length,
                  updatedAt: 0,
                  fingerprint,
                  error: QUOTA_ERROR_MSG,
                };
              }
              handleFirestoreError(createErr, OperationType.CREATE, chunkPath);
            }
          } else if (isPermissionError(err)) {
            // Re-verify token, parent existence, and legacy chunk schema before failing
            try {
              await fbUser!.getIdToken(true);
            } catch {}
            const recheck = await readDocFromServerSafe(chunkRef).catch(() => null);
            if (recheck && !recheck.exists()) {
              existingMetaExists = false;
              const parentOk = await ensureParentMetaExists();
              if (!parentOk) {
                return {
                  syncedCount: 0,
                  chunkCount: chunks.length,
                  updatedAt: 0,
                  fingerprint,
                  error: QUOTA_ERROR_MSG,
                };
              }
              await setDoc(chunkRef, createPayload);
            } else {
              const healed = await healExistingChunk();
              if (healed === 'quota') {
                return {
                  syncedCount: 0,
                  chunkCount: chunks.length,
                  updatedAt: 0,
                  fingerprint,
                  error: QUOTA_ERROR_MSG,
                };
              }
            }
          } else {
            handleFirestoreError(err, OperationType.UPDATE, chunkPath);
          }
        }
      } else {
        try {
          await setDoc(chunkRef, createPayload);
        } catch (err) {
          if (isFirestoreQuotaExceededError(err)) {
            markFirestoreWriteQuotaExhausted();
            return {
              syncedCount: 0,
              chunkCount: chunks.length,
              updatedAt: 0,
              fingerprint,
              error: QUOTA_ERROR_MSG,
            };
          }
          if (isPermissionError(err)) {
            // Common cause: chunk ALREADY existed on server (stale/failed getDoc or concurrent tab write),
            // so setDoc triggered `allow update` and violated immutable `createdAt`. Reconcile cleanly!
            try {
              await fbUser!.getIdToken(true);
            } catch {}

            let serverSnap: DocumentSnapshot | null = null;
            try {
              serverSnap = await readDocFromServerSafe(chunkRef);
            } catch (reReadErr) {
              if (isFirestoreQuotaExceededError(reReadErr)) {
                markFirestoreWriteQuotaExhausted();
                return {
                  syncedCount: 0,
                  chunkCount: chunks.length,
                  updatedAt: 0,
                  fingerprint,
                  error: QUOTA_ERROR_MSG,
                };
              }
            }

            if (serverSnap?.exists()) {
              try {
                await updateDoc(chunkRef, updatePayload);
              } catch (updErr) {
                if (isFirestoreQuotaExceededError(updErr)) {
                  markFirestoreWriteQuotaExhausted();
                  return {
                    syncedCount: 0,
                    chunkCount: chunks.length,
                    updatedAt: 0,
                    fingerprint,
                    error: QUOTA_ERROR_MSG,
                  };
                }
                if (isPermissionError(updErr)) {
                  const healed = await healExistingChunk();
                  if (healed === 'quota') {
                    return {
                      syncedCount: 0,
                      chunkCount: chunks.length,
                      updatedAt: 0,
                      fingerprint,
                      error: QUOTA_ERROR_MSG,
                    };
                  }
                } else {
                  handleFirestoreError(updErr, OperationType.UPDATE, chunkPath);
                }
              }
            } else {
              // Ensure parent catalog document exists on server, then retry create once
              const metaRecheck = await readDocFromServerSafe(metaRef).catch(() => null);
              if (!metaRecheck || !metaRecheck.exists()) {
                existingMetaExists = false;
                const parentOk = await ensureParentMetaExists();
                if (!parentOk) {
                  return {
                    syncedCount: 0,
                    chunkCount: chunks.length,
                    updatedAt: 0,
                    fingerprint,
                    error: QUOTA_ERROR_MSG,
                  };
                }
              }
              try {
                await setDoc(chunkRef, createPayload);
              } catch (retryErr) {
                if (isFirestoreQuotaExceededError(retryErr)) {
                  markFirestoreWriteQuotaExhausted();
                  return {
                    syncedCount: 0,
                    chunkCount: chunks.length,
                    updatedAt: 0,
                    fingerprint,
                    error: QUOTA_ERROR_MSG,
                  };
                }
                handleFirestoreError(retryErr, OperationType.CREATE, chunkPath);
              }
            }
          } else {
            handleFirestoreError(err, OperationType.CREATE, chunkPath);
          }
        }
      }

      completedChunks++;
      onProgress?.({ current: completedChunks, total: chunks.length, stage: 'upload' });
    }

    // Step 4: Atomically update catalog metadata with the new fingerprint, totalCount & chunkCount
    try {
      await updateDoc(metaRef, {
        version: 1,
        fingerprint,
        totalCount: totalPackedItems,
        chunkCount: chunks.length,
        removedDefaultIds,
        updatedByUid: adminUid,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      if (isFirestoreQuotaExceededError(err)) {
        markFirestoreWriteQuotaExhausted();
        return {
          syncedCount: 0,
          chunkCount: chunks.length,
          updatedAt: 0,
          fingerprint,
          error: QUOTA_ERROR_MSG,
        };
      }
      if (isNotFoundError(err)) {
        await setDoc(metaRef, {
          version: 1,
          fingerprint,
          totalCount: totalPackedItems,
          chunkCount: chunks.length,
          removedDefaultIds,
          updatedByUid: adminUid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        handleFirestoreError(err, OperationType.UPDATE, metaPath);
      }
    }

    // Step 5: Clean up any stale trailing chunks from a previous larger library
    if (prevChunkCount > chunks.length) {
      for (let idx = chunks.length; idx < prevChunkCount; idx++) {
        const chunkId = `chunk_${idx}`;
        const chunkPath = `${CATALOG_COLLECTION}/${CATALOG_DOC_ID}/${CHUNKS_SUBCOLLECTION}/${chunkId}`;
        try {
          await deleteDoc(
            doc(db, CATALOG_COLLECTION, CATALOG_DOC_ID, CHUNKS_SUBCOLLECTION, chunkId)
          );
        } catch (err) {
          if (isFirestoreQuotaExceededError(err)) {
            markFirestoreWriteQuotaExhausted();
            break;
          }
          if (isPermissionError(err)) {
            handleFirestoreError(err, OperationType.DELETE, chunkPath);
          }
        }
      }
    }

    clearFirestoreWriteQuotaCooldown();
    try {
      localStorage.setItem(CLOUD_FP_CACHE_KEY, fingerprint);
      localStorage.setItem(CLOUD_COUNT_CACHE_KEY, String(totalPackedItems));
    } catch {}

    return {
      alreadySynced: false,
      syncedCount: totalPackedItems,
      chunkCount: chunks.length,
      updatedAt: Date.now(),
      fingerprint,
    };
  } finally {
    releaseCrossTabSyncLock(syncOwnerId);
  }
}
