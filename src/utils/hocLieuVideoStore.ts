import { deleteAppStateDB, getAppStateDB, setAppStateDBPersisted } from './db';

export interface PersistableHocLieuVideoBase {
  id: string;
  videoUrl: string;
  createdAt: number;
  savedToLocalDb?: boolean;
  mimeType?: string;
  sizeBytes?: number;
  remoteVideoUrl?: string;
}

const VIDEO_BLOB_KEY_PREFIX = 'hoc_lieu_video_blob_v1_';
const DEFAULT_MAX_SAVED_VIDEOS = 12;

// Keep live blob: URLs per videoId across modal close/reopen without leaking memory.
const activeObjectUrlCache = new Map<string, string>();

function getBlobKey(videoId: string): string {
  return `${VIDEO_BLOB_KEY_PREFIX}${videoId}`;
}

function isBlobUrl(url?: string | null): boolean {
  return typeof url === 'string' && url.startsWith('blob:');
}

function registerObjectUrl(videoId: string, blob: Blob, preferredUrl?: string): string {
  const existing = activeObjectUrlCache.get(videoId);
  if (existing && (!preferredUrl || existing === preferredUrl)) {
    return existing;
  }
  if (existing && existing !== preferredUrl) {
    try {
      URL.revokeObjectURL(existing);
    } catch {
      // ignore
    }
  }
  const url =
    preferredUrl && isBlobUrl(preferredUrl) ? preferredUrl : URL.createObjectURL(blob);
  activeObjectUrlCache.set(videoId, url);
  return url;
}

function revokeObjectUrl(videoId: string): void {
  const existing = activeObjectUrlCache.get(videoId);
  if (existing) {
    try {
      URL.revokeObjectURL(existing);
    } catch {
      // ignore
    }
    activeObjectUrlCache.delete(videoId);
  }
}

async function fetchBlobFromUrl(url: string): Promise<Blob | null> {
  if (!url) return null;
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const blob = await res.blob();
    if (!blob || blob.size === 0) return null;
    return blob;
  } catch {
    return null;
  }
}

export function formatVideoFileSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * Loads persisted video metadata + restores playable local Blob URLs from IndexedDB.
 * Skips broken ephemeral `blob:` entries that no longer have a stored Blob.
 */
export async function loadSavedHocLieuVideos<T extends PersistableHocLieuVideoBase>(
  indexKey: string
): Promise<T[]> {
  try {
    const rawList = await getAppStateDB<T[]>(indexKey, []);
    if (!Array.isArray(rawList) || rawList.length === 0) {
      return [];
    }

    const restored: T[] = [];
    for (const item of rawList) {
      if (!item || !item.id) continue;

      const cachedUrl = activeObjectUrlCache.get(item.id);
      if (cachedUrl) {
        restored.push({
          ...item,
          videoUrl: cachedUrl,
          savedToLocalDb: item.savedToLocalDb ?? true,
        });
        continue;
      }

      const storedBlob = await getAppStateDB<Blob | null>(getBlobKey(item.id), null);
      if (storedBlob instanceof Blob && storedBlob.size > 0) {
        const objectUrl = registerObjectUrl(item.id, storedBlob);
        restored.push({
          ...item,
          videoUrl: objectUrl,
          savedToLocalDb: true,
          sizeBytes: item.sizeBytes || storedBlob.size,
          mimeType: item.mimeType || storedBlob.type || 'video/mp4',
        });
        continue;
      }

      // Fallback to remote/data URL if available; discard dead blob: URLs whose blob was evicted
      const fallbackUrl =
        item.remoteVideoUrl || (!isBlobUrl(item.videoUrl) ? item.videoUrl : '');
      if (fallbackUrl) {
        restored.push({
          ...item,
          videoUrl: fallbackUrl,
          savedToLocalDb: false,
        });
      }
    }

    return restored;
  } catch (err) {
    console.warn('Could not load saved Hoc Lieu videos from IndexedDB:', err);
    return [];
  }
}

/**
 * Persists a generated video (both its binary Blob and metadata index) into IndexedDB.
 * Automatically trims old entries beyond `maxItems` and cleans up evicted Blobs.
 */
export async function saveHocLieuVideoToDB<T extends PersistableHocLieuVideoBase>(
  indexKey: string,
  asset: T,
  options?: {
    blob?: Blob | null;
    maxItems?: number;
  }
): Promise<{
  savedBlob: boolean;
  savedMetadata: boolean;
  resolvedVideoUrl: string;
  sizeBytes?: number;
  mimeType?: string;
}> {
  const maxItems = options?.maxItems ?? DEFAULT_MAX_SAVED_VIDEOS;
  const remoteVideoUrl =
    asset.remoteVideoUrl || (!isBlobUrl(asset.videoUrl) ? asset.videoUrl : undefined);

  let blob: Blob | null = options?.blob instanceof Blob && options.blob.size > 0 ? options.blob : null;
  if (!blob && asset.videoUrl) {
    blob = await fetchBlobFromUrl(asset.videoUrl);
  }

  let savedBlob = false;
  let resolvedVideoUrl = asset.videoUrl;
  let sizeBytes = asset.sizeBytes;
  let mimeType = asset.mimeType;

  if (blob && blob.size > 0) {
    sizeBytes = blob.size;
    mimeType = blob.type || mimeType || 'video/webm';
    resolvedVideoUrl = registerObjectUrl(asset.id, blob, asset.videoUrl);
    savedBlob = await setAppStateDBPersisted<Blob>(getBlobKey(asset.id), blob);
  }

  const existing = await getAppStateDB<T[]>(indexKey, []);
  const safeExisting = Array.isArray(existing) ? existing : [];

  const recordToStore: T = {
    ...asset,
    // Store remote URL if present, or empty string if only local blob (rehydrated on load from IndexedDB blob)
    videoUrl: remoteVideoUrl || '',
    remoteVideoUrl,
    savedToLocalDb: savedBlob,
    sizeBytes,
    mimeType,
  };

  const merged = [recordToStore, ...safeExisting.filter((v) => v && v.id !== asset.id)];
  const kept = merged.slice(0, maxItems);
  const evicted = merged.slice(maxItems);

  const savedMetadata = await setAppStateDBPersisted<T[]>(indexKey, kept);

  // Clean up evicted blobs to keep IndexedDB lean
  for (const old of evicted) {
    if (!old?.id) continue;
    revokeObjectUrl(old.id);
    await deleteAppStateDB(getBlobKey(old.id));
  }

  return {
    savedBlob,
    savedMetadata,
    resolvedVideoUrl,
    sizeBytes,
    mimeType,
  };
}

/**
 * Deletes a single saved video (both metadata record and binary Blob) from IndexedDB.
 */
export async function deleteHocLieuVideoFromDB<T extends PersistableHocLieuVideoBase>(
  indexKey: string,
  videoId: string
): Promise<void> {
  revokeObjectUrl(videoId);
  await deleteAppStateDB(getBlobKey(videoId));

  const existing = await getAppStateDB<T[]>(indexKey, []);
  if (Array.isArray(existing)) {
    const next = existing.filter((item) => item && item.id !== videoId);
    await setAppStateDBPersisted<T[]>(indexKey, next);
  }
}

/**
 * Clears all saved videos for a given studio index key.
 */
export async function clearAllHocLieuVideosFromDB<T extends PersistableHocLieuVideoBase>(
  indexKey: string
): Promise<void> {
  const existing = await getAppStateDB<T[]>(indexKey, []);
  if (Array.isArray(existing)) {
    for (const item of existing) {
      if (!item?.id) continue;
      revokeObjectUrl(item.id);
      await deleteAppStateDB(getBlobKey(item.id));
    }
  }
  await setAppStateDBPersisted<T[]>(indexKey, []);
}
