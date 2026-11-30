import { SgkImageItem } from '../types/gdtc';

export interface PublishedSharedLibraryCatalog {
  version: number;
  updatedAt: number;
  fingerprint: string;
  totalCount: number;
  removedDefaultIds: string[];
  images: SgkImageItem[];
}

export interface SharedLibraryRepoStatus {
  available: boolean;
  count: number;
  fingerprint: string;
  updatedAt: number;
  existingFilesByKey: Record<string, string>;
}

export type RepoSyncPhase =
  | 'idle'
  | 'checking'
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

const RASTER_DATA_URL_RE = /^data:image\/(png|jpeg|jpg|webp|gif);base64,/i;

/**
 * Fast deterministic 32-bit FNV-1a hash (hex string) for client-side content fingerprinting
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
  // Fast signature capturing mime, exact length, head, middle, and tail of base64 payload
  const len = url.length;
  const head = url.slice(0, 64);
  const midStart = Math.max(0, Math.floor(len / 2) - 24);
  const mid = url.slice(midStart, midStart + 48);
  const tail = url.slice(Math.max(0, len - 48));
  return `data:${len}:${fnv1aHex(head + '|' + mid + '|' + tail)}`;
}

/**
 * Compute a safe, deterministic filename key for an image item so unchanged images
 * are never re-uploaded and edited images automatically get a fresh immutable URL.
 */
export function computeImageContentKey(id: string, dataUrl: string): string {
  const safeIdPart = String(id || 'img')
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 36) || 'img';
  const contentHash = fnv1aHex(`${id}|${getImgUrlSignature(dataUrl)}`).slice(0, 12);
  return `${safeIdPart}_${contentHash}`;
}

/**
 * Deterministic fingerprint across the entire image library metadata + content.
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
        getImgUrlSignature(img.imgUrl || '')
      ].join('\u001f');
    })
    .sort()
    .join('\n');

  const removedPart = [...removedDefaultIds].sort().join(',');
  return `v1_${images.length}_${fnv1aHex(normalized + '\u001e' + removedPart)}`;
}

export function computeRemovedDefaultIds(
  images: SgkImageItem[],
  defaultImages: SgkImageItem[]
): string[] {
  const presentIds = new Set(images.map((i) => i.id));
  return defaultImages
    .map((d) => d.id)
    .filter((id) => !presentIds.has(id));
}

/**
 * Fetch the static published SGK image catalog from /sgk-library/catalog.json.
 * Works identically on Vercel static deployments, AI Studio preview, and mobile browsers.
 */
export async function fetchPublishedSharedLibrary(): Promise<PublishedSharedLibraryCatalog | null> {
  try {
    const res = await fetch(`/sgk-library/catalog.json?t=${Date.now()}`, {
      method: 'GET',
      cache: 'no-store',
      headers: {
        Accept: 'application/json'
      }
    });
    if (!res.ok) return null;
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json') && !contentType.includes('text/plain')) {
      return null;
    }
    const data = await res.json();
    if (!data || !Array.isArray(data.images)) return null;
    const validImages: SgkImageItem[] = data.images.filter(
      (item: any) =>
        item &&
        typeof item.id === 'string' &&
        item.id.trim().length > 0 &&
        typeof item.imgUrl === 'string' &&
        item.imgUrl.trim().length > 0
    );
    return {
      version: Number(data.version) || 1,
      updatedAt: Number(data.updatedAt) || 0,
      fingerprint: typeof data.fingerprint === 'string' ? data.fingerprint : '',
      totalCount: validImages.length,
      removedDefaultIds: Array.isArray(data.removedDefaultIds)
        ? data.removedDefaultIds.filter((x: unknown): x is string => typeof x === 'string')
        : [],
      images: validImages.map((img) => ({ ...img, selected: false }))
    };
  } catch {
    return null;
  }
}

/**
 * Smartly merges the published shared library (from /sgk-library/catalog.json on Vercel/AI Studio)
 * with the browser's IndexedDB library and built-in default images.
 *
 * Guarantees:
 * - Returning Vercel visitors who cached 55 default images automatically upgrade to all 309+ published images.
 * - Admin-deleted default images stay deleted on Vercel (via removedDefaultIds).
 * - Local custom images added by the current teacher are preserved.
 * - Existing images in AI Studio whose data URLs are already in IndexedDB keep working seamlessly.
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

  // 1. Start with local IndexedDB images (excluding defaults that Admin explicitly removed in published catalog)
  for (const img of localImages) {
    if (!img?.id) continue;
    if (publishedImages.length > 0 && defaultIdSet.has(img.id) && removedDefaultSet.has(img.id)) {
      continue;
    }
    resultMap.set(img.id, { ...img, selected: false });
  }

  // 2. Hydrate / upgrade from published shared catalog (authoritative synced library for Vercel & all devices)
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
    const existingIsSyncedFile =
      typeof existing.imgUrl === 'string' && existing.imgUrl.startsWith('/sgk-library/files/');
    const pubIsSyncedFile =
      typeof pub.imgUrl === 'string' && pub.imgUrl.startsWith('/sgk-library/files/');
    const metadataOrFileChanged =
      pub.imgUrl !== existing.imgUrl ||
      pub.title !== existing.title ||
      pub.folder !== existing.folder ||
      pub.lessonId !== existing.lessonId ||
      pub.caption !== existing.caption ||
      pub.sortOrder !== existing.sortOrder;

    // Upgrade local entry if published entry is newer, replaces an old default image,
    // or updates a previously synced Vercel CDN entry.
    if (
      pubUpdatedAt > existingUpdatedAt ||
      (existingIsStaticDefault && (pubIsSyncedFile || metadataOrFileChanged)) ||
      (existingIsSyncedFile && metadataOrFileChanged) ||
      (!existing.imgUrl && Boolean(pub.imgUrl))
    ) {
      resultMap.set(pub.id, {
        ...existing,
        ...pub,
        selected: false
      });
      updatedCount++;
    }
  }

  // 3. Ensure any missing built-in defaults (that were NOT explicitly deleted by Admin) are present
  for (const def of defaultImages) {
    if (removedDefaultSet.has(def.id)) continue;
    if (!resultMap.has(def.id)) {
      resultMap.set(def.id, { ...def, selected: false });
      addedCount++;
    }
  }

  const mergedImages = Array.from(resultMap.values());
  const changed =
    addedCount > 0 ||
    updatedCount > 0 ||
    mergedImages.length !== localImages.length;

  return {
    mergedImages,
    changed,
    addedCount,
    updatedCount
  };
}

/**
 * Checks whether the current environment has the writable workspace backend
 * (AI Studio Express server). On Vercel static hosting, this cleanly returns null.
 */
export async function getSharedLibraryRepoStatus(): Promise<SharedLibraryRepoStatus | null> {
  try {
    const res = await fetch('/api/shared-library/status', {
      method: 'GET',
      cache: 'no-store',
      headers: { Accept: 'application/json' }
    });
    if (!res.ok) return null;
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) return null;
    const data = await res.json();
    if (!data || data.available !== true) return null;
    return {
      available: true,
      count: Number(data.count) || 0,
      fingerprint: typeof data.fingerprint === 'string' ? data.fingerprint : '',
      updatedAt: Number(data.updatedAt) || 0,
      existingFilesByKey:
        data.existingFilesByKey && typeof data.existingFilesByKey === 'object'
          ? data.existingFilesByKey
          : {}
    };
  } catch {
    return null;
  }
}

export interface PublishToRepoResult {
  supported: boolean;
  alreadySynced?: boolean;
  syncedCount: number;
  uploadedCount: number;
  updatedAt: number;
  fingerprint: string;
  error?: string;
}

/**
 * Incrementally saves the Admin's entire IndexedDB image library into
 * `/public/sgk-library/files/*` and `/public/sgk-library/catalog.json`
 * so pushing to GitHub → Vercel automatically deploys 100% of images.
 */
export async function publishImagesToProjectRepo(
  images: SgkImageItem[],
  defaultImages: SgkImageItem[],
  authToken: string,
  onProgress?: (info: { current: number; total: number; uploadedCount: number }) => void,
  options?: { force?: boolean }
): Promise<PublishToRepoResult> {
  const status = await getSharedLibraryRepoStatus();
  if (!status || !status.available) {
    return {
      supported: false,
      syncedCount: images.length,
      uploadedCount: 0,
      updatedAt: Date.now(),
      fingerprint: ''
    };
  }

  const removedDefaultIds = computeRemovedDefaultIds(images, defaultImages);
  const fingerprint = computeLibraryFingerprint(images, removedDefaultIds);

  if (
    !options?.force &&
    status.fingerprint &&
    status.fingerprint === fingerprint &&
    status.count === images.length
  ) {
    return {
      supported: true,
      alreadySynced: true,
      syncedCount: status.count,
      uploadedCount: 0,
      updatedAt: status.updatedAt || Date.now(),
      fingerprint
    };
  }

  const existingFilesByKey = { ...status.existingFilesByKey };
  const resolvedUrlById = new Map<string, string>();
  const uploadQueue: Array<{ id: string; fileKey: string; dataUrl: string }> = [];

  for (const img of images) {
    if (!img?.id || !img.imgUrl) continue;
    if (RASTER_DATA_URL_RE.test(img.imgUrl)) {
      const fileKey = computeImageContentKey(img.id, img.imgUrl);
      const existingStaticUrl = existingFilesByKey[fileKey];
      if (existingStaticUrl) {
        resolvedUrlById.set(img.id, existingStaticUrl);
      } else {
        uploadQueue.push({
          id: img.id,
          fileKey,
          dataUrl: img.imgUrl
        });
      }
    } else {
      resolvedUrlById.set(img.id, img.imgUrl);
    }
  }

  const totalToProcess = Math.max(uploadQueue.length, 1);
  let uploadedCount = 0;

  onProgress?.({
    current: 0,
    total: uploadQueue.length,
    uploadedCount: 0
  });

  // Upload missing/changed raster images in compact batches (8 images/request) to stay fast & well under body limits
  const BATCH_SIZE = 8;
  for (let i = 0; i < uploadQueue.length; i += BATCH_SIZE) {
    const chunk = uploadQueue.slice(i, i + BATCH_SIZE);
    const res = await fetch('/api/admin/shared-library/upload-batch', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`
      },
      body: JSON.stringify({ items: chunk })
    });

    if (!res.ok) {
      let errMsg = `Lỗi tải lên lô ảnh (${res.status})`;
      try {
        const errData = await res.json();
        if (errData?.error) errMsg = errData.error;
      } catch {}
      return {
        supported: true,
        syncedCount: status.count,
        uploadedCount,
        updatedAt: status.updatedAt,
        fingerprint,
        error: errMsg
      };
    }

    const data = await res.json();
    const savedMap: Record<string, string> = data?.savedUrls || {};
    for (const item of chunk) {
      if (savedMap[item.id]) {
        resolvedUrlById.set(item.id, savedMap[item.id]);
        uploadedCount++;
      } else {
        // Fallback: keep original dataUrl if server skipped
        resolvedUrlById.set(item.id, item.dataUrl);
      }
    }

    onProgress?.({
      current: Math.min(i + chunk.length, totalToProcess),
      total: uploadQueue.length,
      uploadedCount
    });
  }

  // Build clean lightweight catalog entries referencing static /sgk-library/files/... URLs
  const catalogImages: SgkImageItem[] = images
    .filter((img) => Boolean(img?.id && img?.imgUrl))
    .map((img) => ({
      id: img.id,
      title: img.title || 'Ảnh SGK GDTC',
      grade: String(img.grade || '1'),
      ...(img.topicId ? { topicId: img.topicId } : {}),
      ...(img.topicTitle ? { topicTitle: img.topicTitle } : {}),
      ...(img.lessonId ? { lessonId: img.lessonId } : {}),
      ...(img.lessonTitle ? { lessonTitle: img.lessonTitle } : {}),
      ...(img.folder ? { folder: img.folder } : {}),
      ...(typeof img.page === 'number' ? { page: img.page } : {}),
      category: img.category || 'dong_tac',
      imgUrl: resolvedUrlById.get(img.id) || img.imgUrl,
      caption: img.caption || '',
      selected: false,
      ...(typeof img.sortOrder === 'number' ? { sortOrder: img.sortOrder } : {}),
      ...(Array.isArray(img.matchKeywords) && img.matchKeywords.length > 0
        ? { matchKeywords: img.matchKeywords }
        : {}),
      ...(typeof img.createdAt === 'number' ? { createdAt: img.createdAt } : {}),
      ...(typeof img.updatedAt === 'number' ? { updatedAt: img.updatedAt } : {})
    }));

  const commitRes = await fetch('/api/admin/shared-library/commit', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${authToken}`
    },
    body: JSON.stringify({
      fingerprint,
      removedDefaultIds,
      images: catalogImages
    })
  });

  if (!commitRes.ok) {
    let errMsg = `Lỗi lưu danh mục ảnh (${commitRes.status})`;
    try {
      const errData = await commitRes.json();
      if (errData?.error) errMsg = errData.error;
    } catch {}
    return {
      supported: true,
      syncedCount: status.count,
      uploadedCount,
      updatedAt: status.updatedAt,
      fingerprint,
      error: errMsg
    };
  }

  const commitData = await commitRes.json();
  return {
    supported: true,
    alreadySynced: false,
    syncedCount: Number(commitData?.count ?? catalogImages.length),
    uploadedCount,
    updatedAt: Number(commitData?.updatedAt) || Date.now(),
    fingerprint
  };
}
