import { invalidateFormationCaches } from '../data/formationDiagrams';
import { invalidateAssetBindingCache } from './assetBindingRegistry';
import { clearSmartFormationCache, getSmartFormationCacheStats } from './smartFormationEngine';
import type { PlanVersionStore } from './planVersionHistory';

export type PerformanceMode = 'standard' | 'turbo';

export const PERFORMANCE_MODE_STORAGE_KEY = 'pe_smartplan_perf_mode';
export const PERFORMANCE_MODE_CHANGED_EVENT = 'pe_smartplan_perf_mode_changed';

export interface DevicePerformanceProfile {
  deviceType: 'mobile' | 'tablet' | 'desktop';
  deviceLabel: string;
  cores: number | null;
  memoryGb: number | null;
  isLowSpecRecommended: boolean;
}

export interface PerformanceDiagnostics {
  device: DevicePerformanceProfile;
  mode: PerformanceMode;
  localStorageTotalBytes: number;
  disposableLocalStorageBytes: number;
  disposableLocalStorageKeysCount: number;
  indexedDbUsedMB: number;
  storageQuotaLabel: string;
  formationRamEntries: number;
  formationRamBytes: number;
  prunableVersionsCount: number;
  prunableVersionsBytes: number;
  pwaCacheBucketsCount: number;
  pwaCacheEntriesCount: number;
  domNodesCount: number;
  domImagesCount: number;
  estimatedReclaimableBytes: number;
  healthLevel: 'fast' | 'moderate' | 'heavy';
}

export interface SafeCleanupOptions {
  enableTurboMode?: boolean;
  pruneOldDrafts?: boolean;
  clearBrowserAssetCache?: boolean;
  onPruneVersions?: () => { removedCount: number; freedBytesApprox: number } | null;
}

export interface SafeCleanupResult {
  freedLocalStorageBytes: number;
  clearedLocalStorageKeys: number;
  freedRamEntries: number;
  freedRamBytes: number;
  prunedVersionsCount: number;
  prunedVersionsBytes: number;
  clearedCacheBuckets: number;
  turboEnabled: boolean;
  totalFreedBytesApprox: number;
  durationMs: number;
}

/**
 * Runs a non-urgent persistence or maintenance task during browser idle periods
 * so typing, clicking, and scrolling remain instant on both desktop and mobile.
 */
export function scheduleIdleTask(task: () => void, timeoutMs = 1200): () => void {
  if (typeof window === 'undefined') {
    task();
    return () => {};
  }
  const w = window as unknown as {
    requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
    cancelIdleCallback?: (id: number) => void;
  };
  if (typeof w.requestIdleCallback === 'function') {
    const id = w.requestIdleCallback(task, { timeout: timeoutMs });
    return () => w.cancelIdleCallback?.(id);
  }
  const timer = window.setTimeout(task, Math.min(timeoutMs, 180));
  return () => window.clearTimeout(timer);
}

export function detectDeviceProfile(): DevicePerformanceProfile {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return {
      deviceType: 'desktop',
      deviceLabel: 'Máy tính',
      cores: null,
      memoryGb: null,
      isLowSpecRecommended: false
    };
  }
  const width = window.innerWidth || 1280;
  const ua = navigator.userAgent || '';
  const isTouch =
    (typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches) ||
    navigator.maxTouchPoints > 0;
  const isPhoneUa = /Android.+Mobile|iPhone|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua);
  const isTabletUa = /iPad|Tablet|PlayBook|Silk/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua));

  let deviceType: 'mobile' | 'tablet' | 'desktop' = 'desktop';
  if (isPhoneUa || (isTouch && width < 768)) {
    deviceType = 'mobile';
  } else if (isTabletUa || (isTouch && width <= 1180)) {
    deviceType = 'tablet';
  }

  const navAny = navigator as Navigator & { deviceMemory?: number };
  const cores = typeof navigator.hardwareConcurrency === 'number' ? navigator.hardwareConcurrency : null;
  const memoryGb = typeof navAny.deviceMemory === 'number' ? navAny.deviceMemory : null;

  const isLowSpecRecommended =
    deviceType === 'mobile' ||
    (memoryGb !== null && memoryGb <= 4) ||
    (cores !== null && cores <= 4);

  return {
    deviceType,
    deviceLabel:
      deviceType === 'mobile' ? 'Điện thoại' : deviceType === 'tablet' ? 'Máy tính bảng' : 'Máy tính',
    cores,
    memoryGb,
    isLowSpecRecommended
  };
}

export function getPerformanceMode(): PerformanceMode {
  if (typeof window === 'undefined') return 'standard';
  try {
    const saved = window.localStorage.getItem(PERFORMANCE_MODE_STORAGE_KEY);
    if (saved === 'turbo' || saved === 'standard') return saved;
  } catch {
    // ignore storage access errors
  }
  return 'standard';
}

export function applyPerformanceModeToDocument(mode: PerformanceMode): void {
  if (typeof document === 'undefined') return;
  document.documentElement.dataset.perfMode = mode;
}

export function setPerformanceMode(mode: PerformanceMode): PerformanceMode {
  applyPerformanceModeToDocument(mode);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(PERFORMANCE_MODE_STORAGE_KEY, mode);
    } catch {
      // ignore quota errors
    }
    try {
      window.dispatchEvent(new CustomEvent(PERFORMANCE_MODE_CHANGED_EVENT, { detail: { mode } }));
    } catch {
      // ignore event errors
    }
  }
  return mode;
}

/**
 * Lists localStorage keys that are strictly disposable mirrors/caches
 * (full authoritative data is always preserved in IndexedDB & primary keys).
 */
function findDisposableLocalStorageEntries(): Array<{ key: string; bytes: number }> {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  const disposable: Array<{ key: string; bytes: number }> = [];
  const seenKeys = new Set<string>();

  const pushIfPresent = (key: string) => {
    if (seenKeys.has(key)) return;
    try {
      const val = window.localStorage.getItem(key);
      if (val !== null) {
        seenKeys.add(key);
        disposable.push({ key, bytes: (key.length + val.length) * 2 });
      }
    } catch {
      // ignore
    }
  };

  // Redundant legacy/mirror caches (primary data safely resides in IndexedDB)
  pushIfPresent('gdtc_user_custom_images');
  pushIfPresent('gdtc_sgk_images');
  pushIfPresent('gdtc_scenarios');

  // Excess localStorage draft mirrors beyond the single most recent draft (IndexedDB holds full version store)
  try {
    const rawIdx = window.localStorage.getItem('gdtc_draft_index');
    const draftKeys: string[] = rawIdx ? JSON.parse(rawIdx) : [];
    if (Array.isArray(draftKeys) && draftKeys.length > 1) {
      draftKeys.slice(1).forEach((planKey) => {
        pushIfPresent(`gdtc_v1_draft_${planKey}`);
      });
    }
  } catch {
    // ignore
  }

  // Also detect any orphaned gdtc_v1_draft_* keys not referenced as the #1 active draft
  try {
    const rawIdx = window.localStorage.getItem('gdtc_draft_index');
    const draftKeys: string[] = rawIdx ? JSON.parse(rawIdx) : [];
    const activeTopKey = Array.isArray(draftKeys) && draftKeys[0] ? `gdtc_v1_draft_${draftKeys[0]}` : '';
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (!k) continue;
      if (k.startsWith('gdtc_v1_draft_') && k !== activeTopKey) {
        pushIfPresent(k);
      }
    }
  } catch {
    // ignore
  }

  return disposable;
}

function measureLocalStorageTotalBytes(): number {
  if (typeof window === 'undefined' || !window.localStorage) return 0;
  let total = 0;
  try {
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (!k) continue;
      const v = window.localStorage.getItem(k) || '';
      total += (k.length + v.length) * 2;
    }
  } catch {
    // ignore
  }
  return total;
}

function estimatePrunablePlanVersions(
  store?: PlanVersionStore | null,
  keepLatest = 2
): { count: number; bytes: number } {
  if (!store || !store.versionsByPlanKey) return { count: 0, bytes: 0 };
  let count = 0;
  let bytes = 0;
  for (const [planKey, list] of Object.entries(store.versionsByPlanKey)) {
    if (!Array.isArray(list) || list.length <= keepLatest) continue;
    const activeId = store.activeVersionIdByPlanKey?.[planKey];
    const sorted = [...list].sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    let keptNonProtected = 0;
    for (const v of sorted) {
      const isProtected = v.isStarredBest || v.versionId === activeId;
      if (isProtected) continue;
      if (keptNonProtected < keepLatest) {
        keptNonProtected++;
        continue;
      }
      count++;
      // Lightweight estimate without full JSON.stringify overhead
      const rowsCount = v.snapshot?.rows?.length || 6;
      bytes += rowsCount * 4200 + 2048;
    }
  }
  return { count, bytes };
}

const DISPOSABLE_PWA_CACHE_NAMES = [
  'smartplan-sgk-assets-cache',
  'smartplan-sgk-library-files-cache',
  'smartplan-saved-audio-wav-cache',
  'smartplan-sgk-core-images',
  'smartplan-sgk-catalog-cache',
  'smartplan-audio-manifest-cache'
];

export function formatBytesVi(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export async function getPerformanceDiagnostics(
  planVersionStore?: PlanVersionStore | null
): Promise<PerformanceDiagnostics> {
  const device = detectDeviceProfile();
  const mode = getPerformanceMode();
  const localStorageTotalBytes = measureLocalStorageTotalBytes();
  const disposableEntries = findDisposableLocalStorageEntries();
  const disposableLocalStorageBytes = disposableEntries.reduce((sum, item) => sum + item.bytes, 0);

  const ramStats = getSmartFormationCacheStats();
  const prunable = estimatePrunablePlanVersions(planVersionStore, 2);

  let indexedDbUsedMB = 0;
  let storageQuotaLabel = 'Chuẩn trình duyệt';
  if (typeof navigator !== 'undefined' && navigator.storage && navigator.storage.estimate) {
    try {
      const est = await navigator.storage.estimate();
      indexedDbUsedMB = Number((((est.usage || 0) / (1024 * 1024))).toFixed(2));
      const quotaMB = (est.quota || 0) / (1024 * 1024);
      if (quotaMB > 0) {
        storageQuotaLabel =
          quotaMB >= 1024 ? `${(quotaMB / 1024).toFixed(1)} GB` : `${Math.round(quotaMB)} MB`;
      }
    } catch {
      // ignore
    }
  }

  let pwaCacheBucketsCount = 0;
  let pwaCacheEntriesCount = 0;
  if (typeof window !== 'undefined' && 'caches' in window) {
    try {
      const names = await window.caches.keys();
      const targetBuckets = names.filter((n) => DISPOSABLE_PWA_CACHE_NAMES.includes(n));
      pwaCacheBucketsCount = targetBuckets.length;
      const counts = await Promise.all(
        targetBuckets.map(async (name) => {
          try {
            const c = await window.caches.open(name);
            const keys = await c.keys();
            return keys.length;
          } catch {
            return 0;
          }
        })
      );
      pwaCacheEntriesCount = counts.reduce((a, b) => a + b, 0);
    } catch {
      // ignore
    }
  }

  const domNodesCount = typeof document !== 'undefined' ? document.getElementsByTagName('*').length : 0;
  const domImagesCount = typeof document !== 'undefined' ? document.images.length : 0;

  const estimatedReclaimableBytes =
    disposableLocalStorageBytes + ramStats.approxBytes + prunable.bytes;

  let healthLevel: 'fast' | 'moderate' | 'heavy' = 'fast';
  if (
    estimatedReclaimableBytes > 1.5 * 1024 * 1024 ||
    localStorageTotalBytes > 2.2 * 1024 * 1024 ||
    prunable.count >= 12 ||
    domNodesCount > 4500 ||
    (device.deviceType === 'mobile' && mode !== 'turbo')
  ) {
    healthLevel = 'heavy';
  } else if (
    estimatedReclaimableBytes > 250 * 1024 ||
    ramStats.entries > 80 ||
    prunable.count >= 4 ||
    domNodesCount > 2500
  ) {
    healthLevel = 'moderate';
  }

  return {
    device,
    mode,
    localStorageTotalBytes,
    disposableLocalStorageBytes,
    disposableLocalStorageKeysCount: disposableEntries.length,
    indexedDbUsedMB,
    storageQuotaLabel,
    formationRamEntries: ramStats.entries,
    formationRamBytes: ramStats.approxBytes,
    prunableVersionsCount: prunable.count,
    prunableVersionsBytes: prunable.bytes,
    pwaCacheBucketsCount,
    pwaCacheEntriesCount,
    domNodesCount,
    domImagesCount,
    estimatedReclaimableBytes,
    healthLevel
  };
}

/**
 * Executes a 100% safe cleanup & speed boost:
 * - Never deletes saved lesson plans, PPCT, custom formations, school settings, or user account.
 * - Releases RAM SVG/binding caches, trims redundant localStorage mirrors, prunes excess old drafts,
 *   optionally clears runtime image/audio asset caches, and optionally activates Turbo Mode.
 */
export async function runSafeCleanupAndBoost(
  options: SafeCleanupOptions = {}
): Promise<SafeCleanupResult> {
  const startedAt = typeof performance !== 'undefined' ? performance.now() : Date.now();

  // 1. Measure & flush RAM caches (SVG formations, custom diagram parse cache, binding cache)
  const ramBefore = getSmartFormationCacheStats();
  const freedRamEntries = clearSmartFormationCache();
  invalidateFormationCaches();
  invalidateAssetBindingCache();

  // 2. Purge strictly disposable localStorage caches (mirrors already backed by IndexedDB)
  const disposable = findDisposableLocalStorageEntries();
  let freedLocalStorageBytes = 0;
  let clearedLocalStorageKeys = 0;
  if (typeof window !== 'undefined' && window.localStorage) {
    for (const item of disposable) {
      try {
        window.localStorage.removeItem(item.key);
        freedLocalStorageBytes += item.bytes;
        clearedLocalStorageKeys++;
      } catch {
        // ignore
      }
    }
    // Compact gdtc_draft_index down to the single latest entry
    try {
      const rawIdx = window.localStorage.getItem('gdtc_draft_index');
      if (rawIdx) {
        const parsed: string[] = JSON.parse(rawIdx);
        if (Array.isArray(parsed) && parsed.length > 1) {
          window.localStorage.setItem('gdtc_draft_index', JSON.stringify(parsed.slice(0, 1)));
        }
      }
    } catch {
      // ignore
    }
  }

  // 3. Safely prune excess old auto-draft / history versions (keeps starred best, active, and 2 newest)
  let prunedVersionsCount = 0;
  let prunedVersionsBytes = 0;
  if (options.pruneOldDrafts !== false && typeof options.onPruneVersions === 'function') {
    try {
      const pruneRes = options.onPruneVersions();
      if (pruneRes) {
        prunedVersionsCount = pruneRes.removedCount || 0;
        prunedVersionsBytes = pruneRes.freedBytesApprox || 0;
      }
    } catch {
      // ignore
    }
  }

  // 4. Optional deep clear of runtime asset Cache Storage buckets (preserves offline app shell)
  let clearedCacheBuckets = 0;
  if (options.clearBrowserAssetCache && typeof window !== 'undefined' && 'caches' in window) {
    try {
      const names = await window.caches.keys();
      for (const name of names) {
        if (DISPOSABLE_PWA_CACHE_NAMES.includes(name)) {
          const ok = await window.caches.delete(name);
          if (ok) clearedCacheBuckets++;
        }
      }
    } catch {
      // ignore
    }
  }

  // 5. Optional Turbo Mode activation (kills heavy backdrop-blur, particles, radial gradients, banner slide timers)
  let turboEnabled = getPerformanceMode() === 'turbo';
  if (options.enableTurboMode === true) {
    setPerformanceMode('turbo');
    turboEnabled = true;
  } else if (options.enableTurboMode === false) {
    setPerformanceMode('standard');
    turboEnabled = false;
  }

  const finishedAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const totalFreedBytesApprox =
    freedLocalStorageBytes + ramBefore.approxBytes + prunedVersionsBytes;

  return {
    freedLocalStorageBytes,
    clearedLocalStorageKeys,
    freedRamEntries,
    freedRamBytes: ramBefore.approxBytes,
    prunedVersionsCount,
    prunedVersionsBytes,
    clearedCacheBuckets,
    turboEnabled,
    totalFreedBytesApprox,
    durationMs: Math.max(1, Math.round(finishedAt - startedAt))
  };
}
