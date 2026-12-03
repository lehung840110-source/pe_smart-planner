import { getAppStateDB, setAppStateDB } from '../utils/db';

export type BannerMediaType = 'image' | 'gif' | 'video';

export interface CustomBannerSlide {
  id: string;
  label: string;
  imageUrl: string;
  mediaType: BannerMediaType;
}

export interface BannerSlidePosition {
  posX: number;
  posY: number;
  offsetX: number;
  offsetY: number;
  scale: number;
}

export const DEFAULT_SLIDE_POSITION: BannerSlidePosition = {
  posX: 50,
  posY: 50,
  offsetX: 0,
  offsetY: 0,
  scale: 1
};

export interface BannerCustomConfig {
  widthPercent: number;
  heightDesktop: number;
  heightMobile: number;
  footerHeightDesktop: number;
  footerHeightMobile: number;
  objectFit: 'auto' | 'cover' | 'contain';
  objectPosition: 'top' | 'center' | 'bottom';
  displayMode: 'custom_only' | 'merge_default';
  hiddenDefaultIds: string[];
  showInFooter: boolean;
  footerCaption: string;
  customSlides: CustomBannerSlide[];
  slidePositions?: Record<string, BannerSlidePosition>;
  updatedAt: number;
}

const DEFAULT_FOUR_BANNER_POSITIONS: Record<string, BannerSlidePosition> = {
  pe_smart_plan: { posX: 50, posY: 50, offsetX: 0, offsetY: 0, scale: 1 },
  xuan: { posX: 50, posY: 50, offsetX: 0, offsetY: 0, scale: 1 },
  ha: { posX: 50, posY: 50, offsetX: 0, offsetY: 0, scale: 1 },
  dong: { posX: 50, posY: 50, offsetX: 0, offsetY: 0, scale: 1 }
};

export const DEFAULT_BANNER_CONFIG: BannerCustomConfig = {
  widthPercent: 100,
  heightDesktop: 420,
  heightMobile: 220,
  footerHeightDesktop: 240,
  footerHeightMobile: 150,
  objectFit: 'auto',
  objectPosition: 'center',
  displayMode: 'merge_default',
  hiddenDefaultIds: [],
  showInFooter: true,
  footerCaption: '',
  customSlides: [],
  slidePositions: { ...DEFAULT_FOUR_BANNER_POSITIONS },
  updatedAt: 0
};

const BANNER_CONFIG_DB_KEY = 'gdtc_custom_banner_config_v4';
const VALID_DEFAULT_IDS = new Set(['pe_smart_plan', 'xuan', 'ha', 'dong']);
export const BANNER_CONFIG_EVENT = 'gdtc_banner_config_updated';

export function inferBannerMediaType(url: string, declared?: any): BannerMediaType {
  const lower = String(url || '').trim().toLowerCase();
  if (lower.startsWith('data:video/')) return 'video';
  if (lower.startsWith('data:image/gif')) return 'gif';
  if (lower.startsWith('data:image/')) return 'image';
  if (declared === 'video' || declared === 'gif' || declared === 'image') return declared;
  if (/\.(mp4|webm)(\?|#|$)/i.test(lower)) return 'video';
  if (/\.gif(\?|#|$)/i.test(lower)) return 'gif';
  return 'image';
}

export function isValidBannerMediaUrl(url: string): boolean {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (/^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return trimmed.length <= 2_800_000;
  }
  if (/^data:image\/gif;base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return trimmed.length <= 8_500_000;
  }
  if (/^data:video\/(mp4|webm);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return trimmed.length <= 16_000_000;
  }
  if (
    !trimmed.includes('..') &&
    /^\/assets\/[a-zA-Z0-9_./-]+\.(png|jpg|jpeg|webp|gif|mp4|webm)$/i.test(trimmed)
  ) {
    return trimmed.length <= 512;
  }
  if (trimmed.length <= 1024) {
    try {
      const parsed = new URL(trimmed);
      return parsed.protocol === 'https:';
    } catch {
      return false;
    }
  }
  return false;
}

// Keep alias for compatibility
export const isValidBannerImageUrl = isValidBannerMediaUrl;

export function normalizeBannerConfig(raw: any): BannerCustomConfig {
  const clamp = (val: any, min: number, max: number, fallback: number): number => {
    const n = Math.round(Number(val));
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, n));
  };

  const rawHidden = Array.isArray(raw?.hiddenDefaultIds) ? raw.hiddenDefaultIds : [];
  const hiddenDefaultIds = Array.from(
    new Set(
      rawHidden
        .map((id: any) => String(id || '').trim().toLowerCase())
        .filter((id: string) => VALID_DEFAULT_IDS.has(id))
    )
  ) as string[];

  const rawSlides = Array.isArray(raw?.customSlides) ? raw.customSlides : [];
  const customSlides: CustomBannerSlide[] = [];
  for (let i = 0; i < rawSlides.length && customSlides.length < 8; i++) {
    const s = rawSlides[i];
    if (!s || typeof s !== 'object') continue;
    const imageUrl = String(s.imageUrl || '').trim();
    if (!isValidBannerMediaUrl(imageUrl)) continue;
    const rawId = String(s.id || '').trim();
    const id = /^[a-zA-Z0-9_-]{3,48}$/.test(rawId)
      ? rawId
      : `custom_slide_${Date.now()}_${i}`;
    const label =
      String(s.label || `Banner ${customSlides.length + 1}`)
        .replace(/[\r\n\t]+/g, ' ')
        .trim()
        .slice(0, 60) || `Banner ${customSlides.length + 1}`;
    const mediaType = inferBannerMediaType(imageUrl, s.mediaType);
    customSlides.push({ id, label, imageUrl, mediaType });
  }

  const clampFloat = (val: any, min: number, max: number, fallback: number, decimals = 1): number => {
    const n = Number(val);
    if (!Number.isFinite(n)) return fallback;
    const clamped = Math.min(max, Math.max(min, n));
    const factor = Math.pow(10, decimals);
    return Math.round(clamped * factor) / factor;
  };

  const slidePositions: Record<string, BannerSlidePosition> = {};
  const rawPositions = raw?.slidePositions;
  if (rawPositions && typeof rawPositions === 'object' && !Array.isArray(rawPositions)) {
    const entries = Object.entries(rawPositions).slice(0, 16);
    for (const [key, val] of entries) {
      const cleanKey = String(key || '').trim();
      if (!/^[a-zA-Z0-9_-]{2,48}$/.test(cleanKey)) continue;
      if (!val || typeof val !== 'object') continue;
      const p = val as Record<string, any>;
      slidePositions[cleanKey] = {
        posX: clampFloat(p.posX, 0, 100, 50, 1),
        posY: clampFloat(p.posY, 0, 100, 50, 1),
        offsetX: clampFloat(p.offsetX, -45, 45, 0, 1),
        offsetY: clampFloat(p.offsetY, -45, 45, 0, 1),
        scale: clampFloat(p.scale, 0.5, 2, 1, 2)
      };
    }
  }

  return {
    widthPercent: clamp(raw?.widthPercent, 40, 100, DEFAULT_BANNER_CONFIG.widthPercent),
    heightDesktop: clamp(raw?.heightDesktop, 140, 560, DEFAULT_BANNER_CONFIG.heightDesktop),
    heightMobile: clamp(raw?.heightMobile, 120, 420, DEFAULT_BANNER_CONFIG.heightMobile),
    footerHeightDesktop: clamp(
      raw?.footerHeightDesktop,
      100,
      360,
      DEFAULT_BANNER_CONFIG.footerHeightDesktop
    ),
    footerHeightMobile: clamp(
      raw?.footerHeightMobile,
      90,
      260,
      DEFAULT_BANNER_CONFIG.footerHeightMobile
    ),
    objectFit:
      raw?.objectFit === 'cover' || raw?.objectFit === 'contain' ? raw.objectFit : 'auto',
    objectPosition:
      raw?.objectPosition === 'top' || raw?.objectPosition === 'bottom'
        ? raw.objectPosition
        : 'center',
    displayMode: raw?.displayMode === 'custom_only' ? 'custom_only' : 'merge_default',
    hiddenDefaultIds,
    showInFooter: raw?.showInFooter === undefined ? true : Boolean(raw.showInFooter),
    footerCaption: String(raw?.footerCaption || '')
      .replace(/[\r\n\t]+/g, ' ')
      .trim()
      .slice(0, 140),
    customSlides,
    slidePositions,
    updatedAt: Number(raw?.updatedAt) || 0
  };
}

export function getSlidePosition(
  config: BannerCustomConfig,
  slideId: string
): BannerSlidePosition {
  const saved = config.slidePositions?.[slideId];
  if (saved) {
    return {
      posX: Number.isFinite(saved.posX) ? saved.posX : 50,
      posY: Number.isFinite(saved.posY) ? saved.posY : 50,
      offsetX: Number.isFinite(saved.offsetX) ? saved.offsetX : 0,
      offsetY: Number.isFinite(saved.offsetY) ? saved.offsetY : 0,
      scale: Number.isFinite(saved.scale) ? saved.scale : 1
    };
  }
  const builtInDefault = DEFAULT_FOUR_BANNER_POSITIONS[slideId];
  if (builtInDefault && config.objectPosition === 'center') {
    return { ...builtInDefault };
  }
  const fallbackY =
    config.objectPosition === 'top' ? 0 : config.objectPosition === 'bottom' ? 100 : 50;
  return {
    posX: 50,
    posY: fallbackY,
    offsetX: 0,
    offsetY: 0,
    scale: 1
  };
}

export function hasCustomSlidePosition(pos: BannerSlidePosition): boolean {
  return (
    Math.abs(pos.posX - 50) > 0.1 ||
    Math.abs(pos.posY - 50) > 0.1 ||
    Math.abs(pos.offsetX) > 0.1 ||
    Math.abs(pos.offsetY) > 0.1 ||
    Math.abs(pos.scale - 1) > 0.01
  );
}

export function getBannerMediaTransformStyle(pos: BannerSlidePosition): {
  objectPosition: string;
  transform?: string;
  transformOrigin?: string;
} {
  const needsTransform =
    Math.abs(pos.offsetX) > 0.05 ||
    Math.abs(pos.offsetY) > 0.05 ||
    Math.abs(pos.scale - 1) > 0.005;

  return {
    objectPosition: `${pos.posX}% ${pos.posY}%`,
    ...(needsTransform
      ? {
          transform: `translate(${pos.offsetX}%, ${pos.offsetY}%) scale(${pos.scale})`,
          transformOrigin: 'center center'
        }
      : {})
  };
}

function solveAxisDrag(
  startPosPct: number,
  startOffsetPct: number,
  deltaPx: number,
  containerSize: number,
  overflowPx: number,
  scale: number,
  axisLocked: boolean
): { posPct: number; offsetPct: number } {
  if (axisLocked) {
    return { posPct: startPosPct, offsetPct: startOffsetPct };
  }
  let remPx = deltaPx;
  let offsetPct = startOffsetPct;
  let posPct = startPosPct;

  // 1. Unwind existing translate offset back toward 0 before panning focal point
  if (offsetPct !== 0 && overflowPx > 4) {
    const offsetPx = (offsetPct / 100) * containerSize;
    if (Math.sign(offsetPx) !== Math.sign(remPx)) {
      const combined = offsetPx + remPx;
      if (Math.sign(combined) === Math.sign(offsetPx) && Math.abs(combined) > 0.5) {
        return {
          posPct,
          offsetPct: Math.min(45, Math.max(-45, Math.round((combined / containerSize) * 1000) / 10))
        };
      }
      remPx = combined;
      offsetPct = 0;
    }
  }

  // 2. Consume overflow smoothly via CSS object-position (0%..100%)
  if (overflowPx > 4) {
    const effOverflow = overflowPx * scale;
    const rawPos = posPct - (remPx / effOverflow) * 100;
    if (rawPos < 0) {
      posPct = 0;
      remPx = (-rawPos / 100) * effOverflow;
    } else if (rawPos > 100) {
      posPct = 100;
      remPx = -((rawPos - 100) / 100) * effOverflow;
    } else {
      posPct = Math.round(rawPos * 10) / 10;
      remPx = 0;
    }
  }

  // 3. Apply remaining drag to translate offset so both horizontal & vertical dragging always respond
  if (Math.abs(remPx) > 0.01) {
    const maxOffset = overflowPx > 4 && scale <= 1 ? 25 : 45;
    const rawOff = offsetPct + (remPx / containerSize) * 100;
    const snapped = Math.abs(rawOff) < 1.2 ? 0 : rawOff;
    offsetPct = Math.min(maxOffset, Math.max(-maxOffset, Math.round(snapped * 10) / 10));
  }

  return { posPct, offsetPct };
}

export function computeDraggedSlidePosition(params: {
  startPos: BannerSlidePosition;
  dxPx: number;
  dyPx: number;
  containerW: number;
  containerH: number;
  mediaNaturalW: number;
  mediaNaturalH: number;
  objectFit: 'cover' | 'contain';
}): BannerSlidePosition {
  const { startPos, dxPx, dyPx, containerW, containerH, mediaNaturalW, mediaNaturalH, objectFit } =
    params;
  const cw = Math.max(1, containerW);
  const ch = Math.max(1, containerH);
  const nw = mediaNaturalW > 0 ? mediaNaturalW : cw;
  const nh = mediaNaturalH > 0 ? mediaNaturalH : ch;
  const scale = Math.min(2, Math.max(0.5, startPos.scale || 1));

  let overflowX = 0;
  let overflowY = 0;
  if (objectFit === 'cover') {
    const fitRatio = Math.max(cw / nw, ch / nh);
    overflowX = Math.max(0, nw * fitRatio - cw);
    overflowY = Math.max(0, nh * fitRatio - ch);
  }

  const lockX =
    overflowX <= 4 &&
    startPos.offsetX === 0 &&
    scale <= 1 &&
    Math.abs(dxPx) < 12 &&
    Math.abs(dyPx) > 12;
  const lockY =
    overflowY <= 4 &&
    startPos.offsetY === 0 &&
    scale <= 1 &&
    Math.abs(dyPx) < 12 &&
    Math.abs(dxPx) > 12;

  const resX = solveAxisDrag(startPos.posX, startPos.offsetX, dxPx, cw, overflowX, scale, lockX);
  const resY = solveAxisDrag(startPos.posY, startPos.offsetY, dyPx, ch, overflowY, scale, lockY);

  return {
    posX: resX.posPct,
    posY: resY.posPct,
    offsetX: resX.offsetPct,
    offsetY: resY.offsetPct,
    scale
  };
}

let cachedBannerConfigMem: BannerCustomConfig | null = null;
let cachedBannerLoadPromise: Promise<BannerCustomConfig> | null = null;
let serverBannerFetchPromise: Promise<BannerCustomConfig | null> | null = null;
let lastServerBannerFetchAt = 0;

export function broadcastBannerConfigUpdated(config: BannerCustomConfig) {
  cachedBannerConfigMem = config;
  lastServerBannerFetchAt = Date.now();
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(BANNER_CONFIG_EVENT, { detail: config }));
  }
}

export async function loadCachedBannerConfig(): Promise<BannerCustomConfig> {
  if (cachedBannerConfigMem) return cachedBannerConfigMem;
  if (!cachedBannerLoadPromise) {
    cachedBannerLoadPromise = (async () => {
      try {
        const cached = await getAppStateDB<BannerCustomConfig | null>(BANNER_CONFIG_DB_KEY, null);
        if (cached) {
          cachedBannerConfigMem = normalizeBannerConfig(cached);
          return cachedBannerConfigMem;
        }
      } catch {}
      return { ...DEFAULT_BANNER_CONFIG };
    })().finally(() => {
      cachedBannerLoadPromise = null;
    });
  }
  return cachedBannerLoadPromise;
}

export async function fetchServerBannerConfig(): Promise<BannerCustomConfig | null> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return null;
  }
  if (cachedBannerConfigMem && Date.now() - lastServerBannerFetchAt < 30_000) {
    return cachedBannerConfigMem;
  }
  if (serverBannerFetchPromise) {
    return serverBannerFetchPromise;
  }
  serverBannerFetchPromise = (async () => {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timeoutId = controller ? setTimeout(() => controller.abort(), 4500) : null;
    try {
      const res = await fetch('/api/banner-config', {
        method: 'GET',
        credentials: 'include',
        ...(controller ? { signal: controller.signal } : {})
      });
      const contentType = (res.headers.get('content-type') || '').toLowerCase();
      if (!res.ok || !contentType.includes('application/json')) return null;
      const data = await res.json();
      if (!data?.success || !data?.config) return null;
      const normalized = normalizeBannerConfig(data.config);
      cachedBannerConfigMem = normalized;
      lastServerBannerFetchAt = Date.now();
      await setAppStateDB(BANNER_CONFIG_DB_KEY, normalized).catch(() => {});
      return normalized;
    } catch {
      return null;
    } finally {
      if (timeoutId) clearTimeout(timeoutId);
      serverBannerFetchPromise = null;
    }
  })();
  return serverBannerFetchPromise;
}

export async function saveAdminBannerConfig(
  config: BannerCustomConfig,
  authToken?: string | null
): Promise<{ success: boolean; config: BannerCustomConfig; syncedToServer: boolean; error?: string }> {
  const normalized = normalizeBannerConfig({ ...config, updatedAt: Date.now() });

  await setAppStateDB(BANNER_CONFIG_DB_KEY, normalized).catch(() => {});
  broadcastBannerConfigUpdated(normalized);

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return { success: true, config: normalized, syncedToServer: false };
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json'
  };
  if (authToken && !authToken.startsWith('local_sess_')) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timeoutId = controller ? setTimeout(() => controller.abort(), 12_000) : null;
  try {
    const res = await fetch('/api/admin/banner-config', {
      method: 'PUT',
      headers,
      credentials: 'include',
      body: JSON.stringify({ config: normalized }),
      ...(controller ? { signal: controller.signal } : {})
    });
    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    if (res.status === 403) {
      const errData = contentType.includes('application/json') ? await res.json().catch(() => null) : null;
      return {
        success: false,
        config: normalized,
        syncedToServer: false,
        error: errData?.error || 'Chỉ quản trị viên mới có quyền lưu cấu hình banner.'
      };
    }
    if (!res.ok || !contentType.includes('application/json')) {
      return { success: true, config: normalized, syncedToServer: false };
    }
    const data = await res.json();
    if (data?.success && data?.config) {
      const serverConfig = normalizeBannerConfig(data.config);
      await setAppStateDB(BANNER_CONFIG_DB_KEY, serverConfig).catch(() => {});
      broadcastBannerConfigUpdated(serverConfig);
      return { success: true, config: serverConfig, syncedToServer: true };
    }
    return { success: true, config: normalized, syncedToServer: false };
  } catch {
    return { success: true, config: normalized, syncedToServer: false };
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Không thể đọc tệp vừa chọn.'));
    reader.onload = () => resolve(String(reader.result || ''));
    reader.readAsDataURL(file);
  });
}

function probeVideoDurationSec(dataUrl: string): Promise<number | null> {
  return new Promise((resolve) => {
    const video = document.createElement('video');
    video.preload = 'metadata';
    const done = (val: number | null) => {
      video.src = '';
      resolve(val);
    };
    const timer = window.setTimeout(() => done(null), 2500);
    video.onloadedmetadata = () => {
      window.clearTimeout(timer);
      done(Number.isFinite(video.duration) ? video.duration : null);
    };
    video.onerror = () => {
      window.clearTimeout(timer);
      done(null);
    };
    video.src = dataUrl;
  });
}

/**
 * Processes an uploaded banner file:
 * - Static images (JPG/PNG/WebP): resizes & compresses via canvas (<= 1600px wide)
 * - Animated GIFs: preserves full animation without flattening (<= 6MB)
 * - Short looping videos (MP4/WebM ~5s): preserves video intact (<= 11MB) & returns duration hint
 */
export async function processBannerMediaFile(file: File): Promise<{
  dataUrl: string;
  mediaType: BannerMediaType;
  warning?: string;
}> {
  const mime = (file.type || '').toLowerCase();

  // 1. Short Video (MP4 / WebM)
  if (mime === 'video/mp4' || mime === 'video/webm') {
    if (file.size > 11 * 1024 * 1024) {
      throw new Error(
        'Video vượt quá 11MB. Nên chọn video ngắn khoảng 5 giây (MP4/WebM, 720p) để tải mượt trên điện thoại.'
      );
    }
    const dataUrl = await readFileAsDataUrl(file);
    const duration = await probeVideoDurationSec(dataUrl);
    const warning =
      duration && duration > 12
        ? `Video dài ${Math.round(duration)} giây — vẫn dùng được, nhưng video khoảng 5 giây sẽ nhẹ và mượt nhất.`
        : undefined;
    return { dataUrl, mediaType: 'video', warning };
  }

  // 2. Animated GIF (do NOT draw through canvas so animation stays intact!)
  if (mime === 'image/gif') {
    if (file.size > 6 * 1024 * 1024) {
      throw new Error('Ảnh động GIF vượt quá 6MB. Nên dùng ảnh GIF dưới 6MB để hiển thị mượt trên điện thoại.');
    }
    const dataUrl = await readFileAsDataUrl(file);
    return { dataUrl, mediaType: 'gif' };
  }

  // 3. Static Raster Image (JPG / PNG / WebP)
  if (!mime.startsWith('image/') || mime === 'image/svg+xml') {
    throw new Error('Chỉ hỗ trợ ảnh JPG, PNG, WebP, ảnh động GIF hoặc video ngắn MP4/WebM.');
  }

  const rawDataUrl = await readFileAsDataUrl(file);
  const compressed = await new Promise<string>((resolve, reject) => {
    const img = new Image();
    img.onerror = () => reject(new Error('Ảnh không hợp lệ hoặc bị lỗi định dạng.'));
    img.onload = () => {
      const maxWidth = 1600;
      const maxHeight = 900;
      let { width, height } = img;
      if (width > maxWidth || height > maxHeight) {
        const ratio = Math.min(maxWidth / width, maxHeight / height);
        width = Math.max(1, Math.round(width * ratio));
        height = Math.max(1, Math.round(height * ratio));
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Trình duyệt không hỗ trợ xử lý ảnh.'));
        return;
      }
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);

      let out = canvas.toDataURL('image/jpeg', 0.86);
      if (out.length > 1_800_000) {
        out = canvas.toDataURL('image/jpeg', 0.74);
      }
      resolve(out);
    };
    img.src = rawDataUrl;
  });

  return { dataUrl: compressed, mediaType: 'image' };
}
