import { defaultSgkImages } from '../data/defaultData';
import {
  BANNER_PE_SMART_PLAN_DONG,
  BANNER_PE_SMART_PLAN_HA,
  BANNER_PE_SMART_PLAN_MAIN,
  BANNER_PE_SMART_PLAN_XUAN
} from '../contexts/SeasonThemeContext';
import { getAllImagesDB, getStorageEstimate } from './db';

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export interface OfflineWarmupProgress {
  done: number;
  total: number;
  cachedCount: number;
  failedCount: number;
  currentLabel: string;
}

export interface OfflineReadinessStats {
  swActive: boolean;
  isPersisted: boolean;
  cachedMediaCount: number;
  usedMB: string;
  quotaMB: string;
  lastWarmedAt: number | null;
}

export const PWA_NEED_REFRESH_EVENT = 'gdtc:pwa-need-refresh';
export const PWA_OFFLINE_READY_EVENT = 'gdtc:pwa-offline-ready';
export const PWA_INSTALL_PROMPT_CHANGED_EVENT = 'gdtc:pwa-install-prompt-changed';

const LAST_WARMED_STORAGE_KEY = 'gdtc_pwa_last_warmed_at';
const USER_GUIDE_PDF_ASSET =
  '/assets/aistudio/H__ng_D_n_S__D_ng_Chi_Ti_t__ng_D_ng_PE_SmartPlan_2.0_7a0c0a6f.pdf';

let earlyDeferredPrompt: BeforeInstallPromptEvent | null = null;
let swUpdateFn: ((reloadPage?: boolean) => Promise<void>) | null = null;
let listenersInitialized = false;

export function initEarlyPwaListeners(): void {
  if (typeof window === 'undefined' || listenersInitialized) return;
  listenersInitialized = true;

  window.addEventListener('beforeinstallprompt', (e: Event) => {
    e.preventDefault();
    earlyDeferredPrompt = e as BeforeInstallPromptEvent;
    window.dispatchEvent(new Event(PWA_INSTALL_PROMPT_CHANGED_EVENT));
  });

  window.addEventListener('appinstalled', () => {
    earlyDeferredPrompt = null;
    window.dispatchEvent(new Event(PWA_INSTALL_PROMPT_CHANGED_EVENT));
  });
}

export function getCapturedInstallPrompt(): BeforeInstallPromptEvent | null {
  return earlyDeferredPrompt;
}

export function clearCapturedInstallPrompt(): void {
  earlyDeferredPrompt = null;
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(PWA_INSTALL_PROMPT_CHANGED_EVENT));
  }
}

export function setPwaUpdateHandler(fn: (reloadPage?: boolean) => Promise<void>): void {
  swUpdateFn = fn;
}

export function notifyPwaNeedRefresh(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(PWA_NEED_REFRESH_EVENT));
  }
}

export function notifyPwaOfflineReady(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(PWA_OFFLINE_READY_EVENT));
  }
}

export async function applyPwaUpdate(): Promise<void> {
  if (swUpdateFn) {
    await swUpdateFn(true);
  } else if (typeof window !== 'undefined') {
    window.location.reload();
  }
}

function getCacheNameForUrl(rawUrl: string): string {
  try {
    const u = new URL(rawUrl, window.location.origin);
    if (
      u.pathname.startsWith('/assets/sgk_chuan/') ||
      u.pathname.startsWith('/assets/extracted_sgk/')
    ) {
      return 'smartplan-sgk-core-images';
    }
    if (u.pathname.startsWith('/sgk-library/files/')) {
      return 'smartplan-sgk-library-files-cache';
    }
    if (u.pathname === '/sgk-library/catalog.json') {
      return 'smartplan-sgk-catalog-cache';
    }
    return 'smartplan-sgk-assets-cache';
  } catch {
    return 'smartplan-sgk-assets-cache';
  }
}

export async function getOfflineReadinessStats(): Promise<OfflineReadinessStats> {
  const storage = await getStorageEstimate();
  let swActive = false;
  let isPersisted = false;
  let cachedMediaCount = 0;
  let lastWarmedAt: number | null = null;

  if (typeof window !== 'undefined') {
    try {
      const saved = window.localStorage.getItem(LAST_WARMED_STORAGE_KEY);
      if (saved) {
        const parsed = Number(saved);
        if (Number.isFinite(parsed) && parsed > 0) lastWarmedAt = parsed;
      }
    } catch {}

    if ('serviceWorker' in navigator) {
      try {
        const reg = await navigator.serviceWorker.getRegistration();
        swActive = Boolean(reg?.active);
      } catch {}
    }

    if (navigator.storage && navigator.storage.persisted) {
      try {
        isPersisted = await navigator.storage.persisted();
      } catch {}
    }

    if ('caches' in window) {
      try {
        const cacheNames = [
          'smartplan-sgk-core-images',
          'smartplan-sgk-assets-cache',
          'smartplan-sgk-library-files-cache'
        ];
        for (const name of cacheNames) {
          const has = await window.caches.has(name);
          if (!has) continue;
          const cache = await window.caches.open(name);
          const keys = await cache.keys();
          cachedMediaCount += keys.length;
        }
      } catch {}
    }
  }

  return {
    swActive,
    isPersisted,
    cachedMediaCount,
    usedMB: storage.usedMB,
    quotaMB: storage.quotaMB,
    lastWarmedAt
  };
}

export async function warmOfflineResources(
  onProgress?: (p: OfflineWarmupProgress) => void,
  signal?: AbortSignal
): Promise<{ cachedCount: number; failedCount: number; total: number; isPersisted: boolean }> {
  let isPersisted = false;
  if (typeof navigator !== 'undefined' && navigator.storage?.persist) {
    try {
      isPersisted = await navigator.storage.persist();
    } catch {}
  }

  const urlSet = new Set<string>([
    BANNER_PE_SMART_PLAN_MAIN,
    BANNER_PE_SMART_PLAN_XUAN,
    BANNER_PE_SMART_PLAN_HA,
    BANNER_PE_SMART_PLAN_DONG,
    USER_GUIDE_PDF_ASSET,
    '/sgk-library/catalog.json',
    '/icon.svg',
    '/pwa-192x192.png',
    '/pwa-512x512.png'
  ]);

  const addLocalUrl = (u?: string) => {
    if (!u || typeof u !== 'string') return;
    if (u.startsWith('data:') || u.startsWith('blob:')) return;
    if (u.startsWith('/')) {
      urlSet.add(u);
    }
  };

  for (const img of defaultSgkImages) {
    addLocalUrl(img.imgUrl);
  }

  try {
    const dbImages = await getAllImagesDB();
    for (const img of dbImages) {
      addLocalUrl(img.imgUrl);
    }
  } catch {
    // ignore IDB read failure
  }

  // Also include any shared catalog files if published
  try {
    const catResp = await fetch('/sgk-library/catalog.json', { signal });
    if (catResp.ok) {
      const catJson = await catResp.json();
      if (Array.isArray(catJson?.images)) {
        for (const item of catJson.images) {
          addLocalUrl(item?.imgUrl || item?.filePath);
        }
      }
    }
  } catch {
    // ignore catalog fetch failure
  }

  const urls = Array.from(urlSet);
  const total = urls.length;
  let done = 0;
  let cachedCount = 0;
  let failedCount = 0;

  onProgress?.({
    done: 0,
    total,
    cachedCount: 0,
    failedCount: 0,
    currentLabel: 'Đang kiểm tra kho ảnh & học liệu...'
  });

  if (typeof window === 'undefined' || !('caches' in window)) {
    return { cachedCount: 0, failedCount: total, total, isPersisted };
  }

  const openCacheMap = new Map<string, Cache>();
  const getCache = async (cacheName: string): Promise<Cache> => {
    const existing = openCacheMap.get(cacheName);
    if (existing) return existing;
    const opened = await window.caches.open(cacheName);
    openCacheMap.set(cacheName, opened);
    return opened;
  };

  const BATCH_SIZE = 6;
  for (let i = 0; i < urls.length; i += BATCH_SIZE) {
    if (signal?.aborted) break;
    const batch = urls.slice(i, i + BATCH_SIZE);

    await Promise.all(
      batch.map(async (rawUrl) => {
        if (signal?.aborted) return;
        const cacheName = getCacheNameForUrl(rawUrl);
        try {
          const cache = await getCache(cacheName);
          const already = await cache.match(rawUrl);
          if (already) {
            cachedCount += 1;
          } else {
            const resp = await fetch(rawUrl, { signal, credentials: 'same-origin' });
            if (resp.ok) {
              await cache.put(rawUrl, resp.clone());
              cachedCount += 1;
            } else {
              failedCount += 1;
            }
          }
        } catch {
          failedCount += 1;
        } finally {
          done += 1;
        }
      })
    );

    onProgress?.({
      done,
      total,
      cachedCount,
      failedCount,
      currentLabel:
        done >= total
          ? 'Hoàn tất đồng bộ gói học liệu Offline!'
          : `Đang tải sẵn ${done}/${total} tệp ảnh & học liệu SGK...`
    });
  }

  if (!signal?.aborted && cachedCount > 0) {
    try {
      window.localStorage.setItem(LAST_WARMED_STORAGE_KEY, String(Date.now()));
    } catch {}
  }

  return { cachedCount, failedCount, total, isPersisted };
}
