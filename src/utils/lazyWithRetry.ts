import React, { lazy } from 'react';

const CHUNK_RELOAD_TS_KEY = 'gdtc_chunk_reload_ts';

export function isDynamicChunkLoadError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error || '');
  return /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|Unable to preload CSS|ChunkLoadError/i.test(
    msg
  );
}

/**
 * Safely reloads the page once (guarded by a 10-second cooldown in sessionStorage)
 * when a newly built bundle replaces previously hashed lazy-loaded chunks.
 * Returns true if a reload was initiated.
 */
export function triggerSingleChunkReload(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const lastReload = Number(window.sessionStorage.getItem(CHUNK_RELOAD_TS_KEY) || '0');
    if (Date.now() - lastReload > 10_000) {
      window.sessionStorage.setItem(CHUNK_RELOAD_TS_KEY, String(Date.now()));
      window.location.reload();
      return true;
    }
  } catch {
    // ignore storage restrictions
  }
  return false;
}

/**
 * Resilient React.lazy wrapper that retries transient network blips and seamlessly
 * reloads the page once when a stale chunk hash 404s after a fresh build/deploy.
 */
export function lazyWithRetry<T extends React.ComponentType<any>>(
  loader: () => Promise<{ default: T }>,
  retries = 1
) {
  return lazy(async () => {
    let lastError: unknown;
    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        return await loader();
      } catch (err) {
        lastError = err;
        if (isDynamicChunkLoadError(err) && triggerSingleChunkReload()) {
          return new Promise<{ default: T }>(() => {});
        }
        if (attempt < retries) {
          await new Promise((resolve) => setTimeout(resolve, 400));
        }
      }
    }
    if (isDynamicChunkLoadError(lastError) && triggerSingleChunkReload()) {
      return new Promise<{ default: T }>(() => {});
    }
    throw lastError;
  });
}
