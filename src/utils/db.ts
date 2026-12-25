import { SgkImageItem, ScenarioItem } from '../types/gdtc';

const DB_NAME = 'SmartPlanGDTC_DB';
const DB_VERSION = 1;

export const STORES = {
  IMAGES: 'images',
  SCENARIOS: 'scenarios',
  APP_STATE: 'app_state',
};

let cachedDbPromise: Promise<IDBDatabase> | null = null;
let idbDisabledUntilMs = 0;
let storageWarningLogged = false;
let lowDiskCheckPromise: Promise<boolean> | null = null;

const IDB_NO_SPACE_COOLDOWN_MS = 10 * 60 * 1000; // 10 minutes cooldown after FILE_ERROR_NO_SPACE / AbortError / quota failure
const MIN_FREE_BYTES_FOR_IDB_WRITE = 12 * 1024 * 1024; // 12 MB safety headroom before attempting LevelDB writes

// In-memory fallbacks so the app keeps working seamlessly even when the user's disk / browser storage is full
const memoryImagesCache = new Map<string, SgkImageItem>();
let memoryScenariosCache: ScenarioItem[] | null = null;
const memoryAppStateCache = new Map<string, unknown>();

function suppressIdbEvent(ev?: Event | null): void {
  if (!ev) return;
  try {
    ev.preventDefault();
    ev.stopPropagation();
  } catch {
    // ignore
  }
}

function attachSilentRequestError(req: IDBRequest): void {
  req.onerror = (ev) => {
    suppressIdbEvent(ev);
  };
}

export function isIndexedDbStorageError(error: unknown): boolean {
  if (!error) return false;
  const name =
    typeof (error as { name?: unknown })?.name === 'string'
      ? String((error as { name?: unknown }).name)
      : '';
  const msg =
    error instanceof Error
      ? error.message
      : typeof (error as { message?: unknown })?.message === 'string'
        ? String((error as { message?: unknown }).message)
        : String(error);
  return (
    name === 'QuotaExceededError' ||
    name === 'InvalidStateError' ||
    name === 'UnknownError' ||
    name === 'AbortError' ||
    /FILE_ERROR_NO_SPACE|Connection is closing|IO error|indexeddb\.leveldb|QuotaExceeded|backing store|database connection is closing|WritableFileAppend|AbortError|Transaction aborted/i.test(
      msg
    )
  );
}

function handleIdbStorageFailure(error: unknown): void {
  cachedDbPromise = null;
  if (!error || isIndexedDbStorageError(error)) {
    idbDisabledUntilMs = Date.now() + IDB_NO_SPACE_COOLDOWN_MS;
    if (!storageWarningLogged) {
      storageWarningLogged = true;
      console.warn(
        'IndexedDB storage is full or aborted (FILE_ERROR_NO_SPACE / AbortError). Switching temporarily to in-memory cache so the app keeps running smoothly.'
      );
    }
  }
}

function isIdbTemporarilyDisabled(): boolean {
  return Date.now() < idbDisabledUntilMs;
}

async function hasEnoughDiskSpaceForWrite(): Promise<boolean> {
  if (isIdbTemporarilyDisabled()) return false;
  if (typeof navigator === 'undefined' || !navigator.storage?.estimate) {
    return true;
  }
  if (!lowDiskCheckPromise) {
    lowDiskCheckPromise = navigator.storage
      .estimate()
      .then((est) => {
        const quota = Number(est?.quota || 0);
        const usage = Number(est?.usage || 0);
        if (quota > 0 && quota - usage < MIN_FREE_BYTES_FOR_IDB_WRITE) {
          handleIdbStorageFailure(new Error('FILE_ERROR_NO_SPACE: low browser storage headroom'));
          return false;
        }
        return true;
      })
      .catch(() => true)
      .finally(() => {
        window.setTimeout(() => {
          lowDiskCheckPromise = null;
        }, 60_000);
      });
  }
  return lowDiskCheckPromise;
}

function openDatabase(): Promise<IDBDatabase> {
  if (isIdbTemporarilyDisabled()) {
    return Promise.reject(new Error('IndexedDB temporarily paused due to low disk space'));
  }
  if (cachedDbPromise) return cachedDbPromise;

  cachedDbPromise = new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      cachedDbPromise = null;
      return reject(new Error('IndexedDB is not supported in this browser'));
    }

    let request: IDBOpenDBRequest;
    try {
      request = window.indexedDB.open(DB_NAME, DB_VERSION);
    } catch (err) {
      handleIdbStorageFailure(err);
      return reject(err);
    }

    request.onupgradeneeded = (event: IDBVersionChangeEvent) => {
      const db = (event.target as IDBOpenDBRequest).result;

      if (!db.objectStoreNames.contains(STORES.IMAGES)) {
        db.createObjectStore(STORES.IMAGES, { keyPath: 'id' });
      }

      if (!db.objectStoreNames.contains(STORES.SCENARIOS)) {
        db.createObjectStore(STORES.SCENARIOS, { keyPath: 'id' });
      }

      if (!db.objectStoreNames.contains(STORES.APP_STATE)) {
        db.createObjectStore(STORES.APP_STATE, { keyPath: 'key' });
      }
    };

    request.onsuccess = (event: Event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      db.onversionchange = () => {
        try {
          db.close();
        } catch {}
        cachedDbPromise = null;
      };
      db.onclose = () => {
        cachedDbPromise = null;
      };
      db.onerror = (ev) => {
        suppressIdbEvent(ev);
        const targetErr = (ev.target as { error?: unknown } | null)?.error;
        handleIdbStorageFailure(targetErr || new Error('IndexedDB error'));
      };
      db.onabort = (ev) => {
        suppressIdbEvent(ev);
        const targetErr = (ev.target as { error?: unknown } | null)?.error;
        handleIdbStorageFailure(targetErr || new Error('IndexedDB abort'));
      };
      resolve(db);
    };

    request.onerror = (event: Event) => {
      suppressIdbEvent(event);
      const err = (event.target as IDBOpenDBRequest).error;
      handleIdbStorageFailure(err);
      reject(err);
    };

    request.onblocked = (event: Event) => {
      suppressIdbEvent(event);
      cachedDbPromise = null;
      reject(new Error('IndexedDB open blocked'));
    };
  });

  return cachedDbPromise;
}

const lastPersistedImagesMap = new Map<string, SgkImageItem>();
const lastPersistedAppStateRefs = new Map<string, unknown>();

const MAX_LS_MIRROR_CHARS = 350_000;

export function pruneDisposableLocalStorageCaches(): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    localStorage.removeItem('gdtc_user_custom_images');
    localStorage.removeItem('gdtc_sgk_images');
    const draftIdxRaw = localStorage.getItem('gdtc_draft_index');
    if (draftIdxRaw) {
      const keys: string[] = JSON.parse(draftIdxRaw);
      if (Array.isArray(keys)) {
        // Keep only the 3 smallest/most recent draft keys when reclaiming quota
        while (keys.length > 3) {
          const oldKey = keys.pop();
          if (oldKey) localStorage.removeItem(`gdtc_v1_draft_${oldKey}`);
        }
        localStorage.setItem('gdtc_draft_index', JSON.stringify(keys));
      }
    }
  } catch {
    // ignore storage access errors
  }
}

export function safeLocalStorageSet(key: string, value: string): boolean {
  if (typeof window === 'undefined' || !window.localStorage) return false;
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    pruneDisposableLocalStorageCaches();
    try {
      localStorage.setItem(key, value);
      return true;
    } catch {
      return false;
    }
  }
}

function mirrorLightweightCustomImages(images: SgkImageItem[]): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const customImages = images.filter(isUserCustomImage);
    if (customImages.length === 0) return;

    // Only keep lightweight entries in localStorage mirror; IndexedDB holds full high-res base64 images
    const compact: SgkImageItem[] = [];
    let approxBytes = 2;
    for (const img of customImages.slice(0, 40)) {
      const urlLen = img.imgUrl?.length || 0;
      if (urlLen > 80_000) continue;
      const serialized = JSON.stringify(img);
      if (approxBytes + serialized.length + 1 > MAX_LS_MIRROR_CHARS) break;
      compact.push(img);
      approxBytes += serialized.length + 1;
    }

    if (compact.length > 0) {
      safeLocalStorageSet('gdtc_user_custom_images', JSON.stringify(compact));
    } else {
      // Remove stale bloated mirror key so small settings never hit QuotaExceededError
      localStorage.removeItem('gdtc_user_custom_images');
    }
  } catch {
    // IndexedDB already persisted all images cleanly
  }
}

// --- Images Store Operations ---
export async function getAllImagesDB(): Promise<SgkImageItem[]> {
  let idbImages: SgkImageItem[] = [];
  if (!isIdbTemporarilyDisabled()) {
    try {
      const db = await openDatabase();
      idbImages = await new Promise<SgkImageItem[]>((resolve, reject) => {
        try {
          const tx = db.transaction(STORES.IMAGES, 'readonly');
          const store = tx.objectStore(STORES.IMAGES);
          const req = store.getAll();
          req.onsuccess = () => resolve(req.result || []);
          req.onerror = (ev) => {
            suppressIdbEvent(ev);
            reject(req.error);
          };
          tx.onerror = (ev) => {
            suppressIdbEvent(ev);
            reject(tx.error);
          };
          tx.onabort = (ev) => {
            suppressIdbEvent(ev);
            reject(tx.error || new Error('Transaction aborted'));
          };
        } catch (err) {
          reject(err);
        }
      });
    } catch (err) {
      handleIdbStorageFailure(err);
      // Fallback to in-memory + localStorage mirror silently
    }
  }

  // Also check localStorage mirror for any user custom / scanned images
  let customMirror: SgkImageItem[] = [];
  try {
    const raw = localStorage.getItem('gdtc_user_custom_images');
    if (raw) {
      customMirror = JSON.parse(raw);
      // Clean up legacy multi-megabyte mirror key once IndexedDB already holds images
      if (idbImages.length > 0 && raw.length > MAX_LS_MIRROR_CHARS) {
        localStorage.removeItem('gdtc_user_custom_images');
      }
    }
  } catch {
    // ignore JSON error
  }

  // Merge unique by ID
  const map = new Map<string, SgkImageItem>();
  memoryImagesCache.forEach((img, id) => {
    map.set(id, img);
  });
  idbImages.forEach((img) => {
    map.set(img.id, img);
    lastPersistedImagesMap.set(img.id, img);
    memoryImagesCache.set(img.id, img);
  });
  customMirror.forEach((img) => {
    if (!map.has(img.id)) {
      map.set(img.id, img);
    }
  });

  return Array.from(map.values());
}

// Helper to determine if an image is user-created (scanned, uploaded, or generated) vs factory default
export function isUserCustomImage(image: SgkImageItem): boolean {
  if (!image || !image.id) return false;
  // Factory default images begin with 'img_sgk_' or 'img_default_'
  if (image.id.startsWith('img_sgk_') || image.id.startsWith('img_default_')) {
    return false;
  }
  return (
    image.id.startsWith('crop_') ||
    image.id.startsWith('img_user_') ||
    image.id.startsWith('img_ai_') ||
    image.id.startsWith('hoclieu_') ||
    image.id.startsWith('zip_') ||
    image.id.startsWith('custom_') ||
    Boolean(image.createdAt && image.createdAt > 1700000000000)
  );
}

export async function saveImageDB(image: SgkImageItem): Promise<void> {
  memoryImagesCache.set(image.id, image);
  if (await hasEnoughDiskSpaceForWrite()) {
    try {
      const db = await openDatabase();
      await new Promise<void>((resolve, reject) => {
        try {
          const tx = db.transaction(STORES.IMAGES, 'readwrite');
          const store = tx.objectStore(STORES.IMAGES);
          const req = store.put(image);
          req.onerror = (ev) => {
            suppressIdbEvent(ev);
          };
          tx.oncomplete = () => resolve();
          tx.onerror = (ev) => {
            suppressIdbEvent(ev);
            reject(tx.error || req.error);
          };
          tx.onabort = (ev) => {
            suppressIdbEvent(ev);
            reject(tx.error || new Error('Transaction aborted'));
          };
        } catch (err) {
          reject(err);
        }
      });
      lastPersistedImagesMap.set(image.id, image);
    } catch (err) {
      handleIdbStorageFailure(err);
      // Keep running smoothly with in-memory + lightweight localStorage fallback
    }
  }

  if (isUserCustomImage(image) && (image.imgUrl?.length || 0) <= 80_000) {
    try {
      const raw = localStorage.getItem('gdtc_user_custom_images');
      const list: SgkImageItem[] = raw ? JSON.parse(raw) : [];
      const updated = [image, ...list.filter((it) => it.id !== image.id)];
      mirrorLightweightCustomImages(updated);
    } catch {
      // Ignore storage error
    }
  }
}

export async function saveImagesDB(images: SgkImageItem[]): Promise<void> {
  const incomingById = new Map<string, SgkImageItem>();
  memoryImagesCache.clear();
  images.forEach((img) => {
    const id = String(img.id);
    incomingById.set(id, img);
    memoryImagesCache.set(id, img);
  });

  const changedImages: SgkImageItem[] = [];
  let hasCustomChanges = false;

  images.forEach((img) => {
    const prevRef = lastPersistedImagesMap.get(img.id);
    if (prevRef !== img) {
      changedImages.push(img);
      if (isUserCustomImage(img)) hasCustomChanges = true;
    }
  });

  const removedIds: string[] = [];
  lastPersistedImagesMap.forEach((prevImg, id) => {
    if (!incomingById.has(id)) {
      removedIds.push(id);
      if (isUserCustomImage(prevImg)) hasCustomChanges = true;
    }
  });

  // Fast path: nothing changed since last DB sync
  if (lastPersistedImagesMap.size > 0 && changedImages.length === 0 && removedIds.length === 0) {
    return;
  }

  if (await hasEnoughDiskSpaceForWrite()) {
    try {
      const db = await openDatabase();
      await new Promise<void>((resolve, reject) => {
        try {
          const tx = db.transaction(STORES.IMAGES, 'readwrite');
          const store = tx.objectStore(STORES.IMAGES);

          if (lastPersistedImagesMap.size === 0) {
            const getKeysReq = store.getAllKeys();
            getKeysReq.onsuccess = () => {
              try {
                const existingKeys = new Set((getKeysReq.result || []).map(String));
                existingKeys.forEach((key) => {
                  if (!incomingById.has(key)) {
                    attachSilentRequestError(store.delete(key));
                  }
                });
                images.forEach((img) => {
                  attachSilentRequestError(store.put(img));
                });
              } catch (err) {
                reject(err);
              }
            };
            getKeysReq.onerror = (ev) => {
              suppressIdbEvent(ev);
              reject(getKeysReq.error);
            };
          } else {
            removedIds.forEach((key) => attachSilentRequestError(store.delete(key)));
            changedImages.forEach((img) => attachSilentRequestError(store.put(img)));
          }

          tx.oncomplete = () => resolve();
          tx.onerror = (ev) => {
            suppressIdbEvent(ev);
            reject(tx.error);
          };
          tx.onabort = (ev) => {
            suppressIdbEvent(ev);
            reject(tx.error || new Error('Transaction aborted'));
          };
        } catch (err) {
          reject(err);
        }
      });

      lastPersistedImagesMap.clear();
      images.forEach((img) => lastPersistedImagesMap.set(img.id, img));
    } catch (err) {
      handleIdbStorageFailure(err);
      // Do not crash app on FILE_ERROR_NO_SPACE or AbortError
    }
  }

  if (
    hasCustomChanges ||
    (lastPersistedImagesMap.size === images.length && changedImages.length === images.length)
  ) {
    mirrorLightweightCustomImages(images);
  }
}

export async function deleteImageDB(id: string): Promise<void> {
  lastPersistedImagesMap.delete(id);
  memoryImagesCache.delete(id);
  if (!isIdbTemporarilyDisabled()) {
    try {
      const db = await openDatabase();
      await new Promise<void>((resolve, reject) => {
        try {
          const tx = db.transaction(STORES.IMAGES, 'readwrite');
          const store = tx.objectStore(STORES.IMAGES);
          const req = store.delete(id);
          req.onerror = (ev) => {
            suppressIdbEvent(ev);
          };
          tx.oncomplete = () => resolve();
          tx.onerror = (ev) => {
            suppressIdbEvent(ev);
            reject(tx.error || req.error);
          };
          tx.onabort = (ev) => {
            suppressIdbEvent(ev);
            reject(tx.error || new Error('Transaction aborted'));
          };
        } catch (err) {
          reject(err);
        }
      });
    } catch (err) {
      handleIdbStorageFailure(err);
    }
  }

  // Remove from localStorage mirror as well
  try {
    const raw = localStorage.getItem('gdtc_user_custom_images');
    if (raw) {
      const list: SgkImageItem[] = JSON.parse(raw);
      const filtered = list.filter((item) => item.id !== id);
      safeLocalStorageSet('gdtc_user_custom_images', JSON.stringify(filtered));
    }
  } catch {}
}

export async function clearImagesDB(): Promise<void> {
  lastPersistedImagesMap.clear();
  memoryImagesCache.clear();
  if (!isIdbTemporarilyDisabled()) {
    try {
      const db = await openDatabase();
      await new Promise<void>((resolve, reject) => {
        try {
          const tx = db.transaction(STORES.IMAGES, 'readwrite');
          const store = tx.objectStore(STORES.IMAGES);
          const req = store.clear();
          req.onerror = (ev) => {
            suppressIdbEvent(ev);
          };
          tx.oncomplete = () => resolve();
          tx.onerror = (ev) => {
            suppressIdbEvent(ev);
            reject(tx.error || req.error);
          };
          tx.onabort = (ev) => {
            suppressIdbEvent(ev);
            reject(tx.error || new Error('Transaction aborted'));
          };
        } catch (err) {
          reject(err);
        }
      });
    } catch (err) {
      handleIdbStorageFailure(err);
    }
  }

  try {
    localStorage.removeItem('gdtc_user_custom_images');
  } catch {}
}

// --- Scenarios Store Operations ---
export async function getAllScenariosDB(): Promise<ScenarioItem[]> {
  if (isIdbTemporarilyDisabled()) {
    return memoryScenariosCache ? [...memoryScenariosCache] : [];
  }
  try {
    const db = await openDatabase();
    const list = await new Promise<ScenarioItem[]>((resolve, reject) => {
      try {
        const tx = db.transaction(STORES.SCENARIOS, 'readonly');
        const store = tx.objectStore(STORES.SCENARIOS);
        const req = store.getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = (ev) => {
          suppressIdbEvent(ev);
          reject(req.error);
        };
        tx.onerror = (ev) => {
          suppressIdbEvent(ev);
          reject(tx.error);
        };
        tx.onabort = (ev) => {
          suppressIdbEvent(ev);
          reject(tx.error || new Error('Transaction aborted'));
        };
      } catch (err) {
        reject(err);
      }
    });
    memoryScenariosCache = list;
    return list;
  } catch (err) {
    handleIdbStorageFailure(err);
    return memoryScenariosCache ? [...memoryScenariosCache] : [];
  }
}

export async function saveScenariosDB(scenarios: ScenarioItem[]): Promise<void> {
  memoryScenariosCache = [...scenarios];
  if (!(await hasEnoughDiskSpaceForWrite())) return;
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      try {
        const tx = db.transaction(STORES.SCENARIOS, 'readwrite');
        const store = tx.objectStore(STORES.SCENARIOS);
        scenarios.forEach((sc) => attachSilentRequestError(store.put(sc)));
        tx.oncomplete = () => resolve();
        tx.onerror = (ev) => {
          suppressIdbEvent(ev);
          reject(tx.error);
        };
        tx.onabort = (ev) => {
          suppressIdbEvent(ev);
          reject(tx.error || new Error('Transaction aborted'));
        };
      } catch (err) {
        reject(err);
      }
    });
  } catch (err) {
    handleIdbStorageFailure(err);
  }
}

export async function deleteScenarioDB(id: string): Promise<void> {
  if (memoryScenariosCache) {
    memoryScenariosCache = memoryScenariosCache.filter((s) => s.id !== id);
  }
  if (isIdbTemporarilyDisabled()) return;
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      try {
        const tx = db.transaction(STORES.SCENARIOS, 'readwrite');
        const store = tx.objectStore(STORES.SCENARIOS);
        const req = store.delete(id);
        req.onerror = (ev) => {
          suppressIdbEvent(ev);
        };
        tx.oncomplete = () => resolve();
        tx.onerror = (ev) => {
          suppressIdbEvent(ev);
          reject(tx.error || req.error);
        };
        tx.onabort = (ev) => {
          suppressIdbEvent(ev);
          reject(tx.error || new Error('Transaction aborted'));
        };
      } catch (err) {
        reject(err);
      }
    });
  } catch (err) {
    handleIdbStorageFailure(err);
  }
}

// --- App State Store Operations (key-value) ---
export async function getAppStateDB<T>(key: string, defaultValue: T): Promise<T> {
  if (isIdbTemporarilyDisabled()) {
    return memoryAppStateCache.has(key) ? (memoryAppStateCache.get(key) as T) : defaultValue;
  }
  try {
    const db = await openDatabase();
    return await new Promise<T>((resolve) => {
      try {
        const tx = db.transaction(STORES.APP_STATE, 'readonly');
        const store = tx.objectStore(STORES.APP_STATE);
        const req = store.get(key);
        req.onsuccess = () => {
          if (req.result && req.result.value !== undefined) {
            memoryAppStateCache.set(key, req.result.value);
            resolve(req.result.value);
          } else if (memoryAppStateCache.has(key)) {
            resolve(memoryAppStateCache.get(key) as T);
          } else {
            resolve(defaultValue);
          }
        };
        req.onerror = (ev) => {
          suppressIdbEvent(ev);
          handleIdbStorageFailure(req.error);
          resolve(
            memoryAppStateCache.has(key) ? (memoryAppStateCache.get(key) as T) : defaultValue
          );
        };
        tx.onerror = (ev) => {
          suppressIdbEvent(ev);
          handleIdbStorageFailure(tx.error);
          resolve(
            memoryAppStateCache.has(key) ? (memoryAppStateCache.get(key) as T) : defaultValue
          );
        };
        tx.onabort = (ev) => {
          suppressIdbEvent(ev);
          handleIdbStorageFailure(tx.error);
          resolve(
            memoryAppStateCache.has(key) ? (memoryAppStateCache.get(key) as T) : defaultValue
          );
        };
      } catch (err) {
        handleIdbStorageFailure(err);
        resolve(
          memoryAppStateCache.has(key) ? (memoryAppStateCache.get(key) as T) : defaultValue
        );
      }
    });
  } catch (err) {
    handleIdbStorageFailure(err);
    return memoryAppStateCache.has(key) ? (memoryAppStateCache.get(key) as T) : defaultValue;
  }
}

export async function setAppStateDB<T>(key: string, value: T): Promise<void> {
  await setAppStateDBPersisted(key, value);
}

export async function setAppStateDBPersisted<T>(key: string, value: T): Promise<boolean> {
  memoryAppStateCache.set(key, value);
  if (lastPersistedAppStateRefs.has(key) && lastPersistedAppStateRefs.get(key) === value) {
    return !isIdbTemporarilyDisabled();
  }
  if (!(await hasEnoughDiskSpaceForWrite())) {
    lastPersistedAppStateRefs.set(key, value);
    return false;
  }
  try {
    const db = await openDatabase();
    const persisted = await new Promise<boolean>((resolve) => {
      try {
        const tx = db.transaction(STORES.APP_STATE, 'readwrite');
        const store = tx.objectStore(STORES.APP_STATE);
        const req = store.put({ key, value });
        req.onerror = (ev) => {
          suppressIdbEvent(ev);
        };
        tx.oncomplete = () => resolve(true);
        tx.onerror = (ev) => {
          suppressIdbEvent(ev);
          handleIdbStorageFailure(tx.error || req.error);
          resolve(false);
        };
        tx.onabort = (ev) => {
          suppressIdbEvent(ev);
          handleIdbStorageFailure(tx.error);
          resolve(false);
        };
      } catch (err) {
        handleIdbStorageFailure(err);
        resolve(false);
      }
    });
    lastPersistedAppStateRefs.set(key, value);
    return persisted;
  } catch (err) {
    handleIdbStorageFailure(err);
    return false;
  }
}

export async function deleteAppStateDB(key: string): Promise<void> {
  memoryAppStateCache.delete(key);
  lastPersistedAppStateRefs.delete(key);
  if (isIdbTemporarilyDisabled()) return;
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(STORES.APP_STATE, 'readwrite');
        const store = tx.objectStore(STORES.APP_STATE);
        const req = store.delete(key);
        req.onerror = (ev) => {
          suppressIdbEvent(ev);
        };
        tx.oncomplete = () => resolve();
        tx.onerror = (ev) => {
          suppressIdbEvent(ev);
          handleIdbStorageFailure(tx.error || req.error);
          resolve();
        };
        tx.onabort = (ev) => {
          suppressIdbEvent(ev);
          handleIdbStorageFailure(tx.error);
          resolve();
        };
      } catch (err) {
        handleIdbStorageFailure(err);
        resolve();
      }
    });
  } catch (err) {
    handleIdbStorageFailure(err);
  }
}

// Estimate storage size currently used in IndexedDB
export async function getStorageEstimate(): Promise<{ usedMB: string; quotaMB: string }> {
  if (navigator.storage && navigator.storage.estimate) {
    try {
      const estimate = await navigator.storage.estimate();
      const used = (estimate.usage || 0) / (1024 * 1024);
      const quota = (estimate.quota || 0) / (1024 * 1024);
      return {
        usedMB: used.toFixed(2),
        quotaMB:
          quota > 0
            ? quota > 1024
              ? `${(quota / 1024).toFixed(1)} GB`
              : `${quota.toFixed(0)} MB`
            : 'Không giới hạn',
      };
    } catch {
      // fallback
    }
  }
  return { usedMB: '0.00', quotaMB: 'Chuẩn IndexedDB' };
}
