import { getAppStateDB, setAppStateDB } from './db';
import type { SgkImageItem } from '../types/gdtc';

export type PosterArtStyleId =
  | 'auto'
  | 'cinematic_photo'
  | 'editorial_vector'
  | 'pixar_3d'
  | 'watercolor_ink'
  | 'visual_metaphor'
  | 'sports_editorial'
  | 'retro_vietnam'
  | 'minimal_glass_3d';

export interface PosterArtStyleMeta {
  id: PosterArtStyleId;
  label: string;
  shortLabel: string;
  shortDesc: string;
  swatch: string;
  badge: string;
}

export const POSTER_ART_STYLE_LIST: PosterArtStyleMeta[] = [
  {
    id: 'auto',
    label: 'AI Tự Chọn Phong Cách Độc Đáo Nhất',
    shortLabel: 'AI Tự Sáng Tạo',
    shortDesc: 'AI đọc bài viết và chọn phong cách nghệ thuật mới lạ, ấn tượng nhất',
    swatch: 'linear-gradient(135deg, #6366f1, #ec4899, #f59e0b)',
    badge: 'Khuyên dùng',
  },
  {
    id: 'visual_metaphor',
    label: 'Ẩn Dụ & So Sánh Sáng Tạo',
    shortLabel: 'Ẩn Dụ Sáng Tạo',
    shortDesc: 'Ý tưởng thị giác ẩn dụ độc đáo (cực hợp bài toán chi phí, giá trị, tư duy)',
    swatch: 'linear-gradient(135deg, #0f172a, #f59e0b)',
    badge: 'Ý tưởng lạ',
  },
  {
    id: 'editorial_vector',
    label: 'Minh Họa Tạp Chí Hiện Đại',
    shortLabel: 'Tạp Chí Vector',
    shortDesc: 'Phong cách The New Yorker / Monocle tinh tế, sắc nét, sang trọng',
    swatch: 'linear-gradient(135deg, #2563eb, #f97316)',
    badge: 'Sang trọng',
  },
  {
    id: 'cinematic_photo',
    label: 'Nhiếp Ảnh Điện Ảnh 35mm',
    shortLabel: 'Điện Ảnh 35mm',
    shortDesc: 'Ảnh nghệ thuật sân trường nắng vàng, xóa phông ấm áp như phim',
    swatch: 'linear-gradient(135deg, #d97706, #15803d)',
    badge: 'Cảm xúc',
  },
  {
    id: 'pixar_3d',
    label: 'Đồ Họa 3D Sáng Tạo (Pixar / Clay)',
    shortLabel: '3D Pixar / Clay',
    shortDesc: 'Mô hình 3D sống động, tươi sáng, cực hút mắt trên bảng tin Facebook',
    swatch: 'linear-gradient(135deg, #06b6d4, #8b5cf6)',
    badge: 'Thu hút',
  },
  {
    id: 'sports_editorial',
    label: 'Thể Thao Tạp Chí Bùng Nổ',
    shortLabel: 'Thể Thao Nike',
    shortDesc: 'Ánh sáng viền kịch tính, vệt chuyển động bùng nổ năng lượng sân tập',
    swatch: 'linear-gradient(135deg, #dc2626, #0ea5e9)',
    badge: 'Năng lượng',
  },
  {
    id: 'watercolor_ink',
    label: 'Màu Nước & Nét Mực Nghệ Thuật',
    shortLabel: 'Màu Nước Thơ',
    shortDesc: 'Tranh màu nước ấm áp, nên thơ cho bài tâm sự & tri ân nghề giáo',
    swatch: 'linear-gradient(135deg, #b45309, #10b981)',
    badge: 'Nghệ thuật',
  },
  {
    id: 'retro_vietnam',
    label: 'Tranh Cổ Động VN Hiện Đại',
    shortLabel: 'Cổ Động VN Mới',
    shortDesc: 'Đồ họa in lụa Việt Nam đương đại, màu sắc rực rỡ đầy khí thế',
    swatch: 'linear-gradient(135deg, #be123c, #eab308)',
    badge: 'Độc bản',
  },
  {
    id: 'minimal_glass_3d',
    label: 'Công Nghệ Ánh Sáng 3D Tối Giản',
    shortLabel: 'Ánh Sáng 3D AI',
    shortDesc: 'Khối thủy tinh 3D & tia sáng AI tinh khiết (tuyệt đối không chụp màn hình app)',
    swatch: 'linear-gradient(135deg, #1d4ed8, #14b8a6)',
    badge: 'Hiện đại',
  },
];

export const POSTER_ART_STYLE_MAP: Record<PosterArtStyleId, PosterArtStyleMeta> = POSTER_ART_STYLE_LIST.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<PosterArtStyleId, PosterArtStyleMeta>
);

export interface SavedMarketingArtworkItem {
  id: string;
  title: string;
  artStyle: PosterArtStyleId;
  artStyleLabel: string;
  artConceptVi: string;
  imageDataUrl: string;
  createdAt: number;
}

export interface AppLibraryImageOption {
  id: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  source: 'hoc_lieu_ai' | 'sgk_library' | 'tutorial_library';
  grade?: string;
  createdAt: number;
}

const MARKETING_ART_GALLERY_DB_KEY = 'pe_smartplan_marketing_art_gallery_v1';
const MARKETING_REMOVED_LIBRARY_DB_KEY = 'pe_smartplan_marketing_removed_library_imgs_v1';
const MARKETING_REMOVED_LIBRARY_LS_KEY = 'pe_smartplan_marketing_removed_library_imgs_ls_v1';
const HOC_LIEU_HISTORY_DB_KEY = 'hoc_lieu_ai_history_v1';
const MAX_GALLERY_ITEMS = 36;

export interface RemovedPosterLibraryPrefs {
  ids: string[];
  urls: string[];
  hideSgkLibrary?: boolean;
  hideHocLieuAi?: boolean;
}

const EMPTY_REMOVED_PREFS: RemovedPosterLibraryPrefs = {
  ids: [],
  urls: [],
  hideSgkLibrary: false,
  hideHocLieuAi: false,
};

function sanitizeRemovedPrefs(raw: unknown): RemovedPosterLibraryPrefs {
  if (!raw || typeof raw !== 'object') return { ...EMPTY_REMOVED_PREFS };
  const obj = raw as Partial<RemovedPosterLibraryPrefs>;
  return {
    ids: Array.isArray(obj.ids)
      ? Array.from(new Set(obj.ids.filter((x): x is string => typeof x === 'string' && x.trim().length > 0)))
      : [],
    urls: Array.isArray(obj.urls)
      ? Array.from(new Set(obj.urls.filter((x): x is string => typeof x === 'string' && x.trim().length > 0)))
      : [],
    hideSgkLibrary: Boolean(obj.hideSgkLibrary),
    hideHocLieuAi: Boolean(obj.hideHocLieuAi),
  };
}

async function persistRemovedPrefs(prefs: RemovedPosterLibraryPrefs): Promise<RemovedPosterLibraryPrefs> {
  const clean = sanitizeRemovedPrefs(prefs);
  try {
    localStorage.setItem(MARKETING_REMOVED_LIBRARY_LS_KEY, JSON.stringify(clean));
  } catch {}
  try {
    await setAppStateDB(MARKETING_REMOVED_LIBRARY_DB_KEY, clean);
  } catch {}
  return clean;
}

export async function loadRemovedPosterLibraryPrefs(): Promise<RemovedPosterLibraryPrefs> {
  try {
    const dbVal = await getAppStateDB<RemovedPosterLibraryPrefs | null>(MARKETING_REMOVED_LIBRARY_DB_KEY, null);
    if (dbVal && typeof dbVal === 'object') {
      return sanitizeRemovedPrefs(dbVal);
    }
  } catch {}
  try {
    const raw = localStorage.getItem(MARKETING_REMOVED_LIBRARY_LS_KEY);
    if (raw) return sanitizeRemovedPrefs(JSON.parse(raw));
  } catch {}
  return { ...EMPTY_REMOVED_PREFS };
}

export function isPosterLibraryImageRemoved(
  item: Pick<AppLibraryImageOption, 'id' | 'imageUrl' | 'source'>,
  prefs: RemovedPosterLibraryPrefs
): boolean {
  if (!prefs) return false;
  if (prefs.hideSgkLibrary && item.source === 'sgk_library') return true;
  if (prefs.hideHocLieuAi && item.source === 'hoc_lieu_ai') return true;
  if (prefs.ids.includes(item.id)) return true;
  if (item.imageUrl && prefs.urls.includes(item.imageUrl)) return true;
  return false;
}

export async function removePosterLibraryImages(
  items: Pick<AppLibraryImageOption, 'id' | 'imageUrl'>[]
): Promise<RemovedPosterLibraryPrefs> {
  const current = await loadRemovedPosterLibraryPrefs();
  const nextIds = new Set(current.ids);
  const nextUrls = new Set(current.urls);
  for (const item of items) {
    if (item.id) nextIds.add(item.id);
    if (item.imageUrl) nextUrls.add(item.imageUrl);
  }
  return persistRemovedPrefs({
    ...current,
    ids: Array.from(nextIds),
    urls: Array.from(nextUrls),
  });
}

export async function removePosterLibrarySourceGroup(
  group: 'sgk_library' | 'hoc_lieu_ai' | 'all',
  currentItems: AppLibraryImageOption[]
): Promise<RemovedPosterLibraryPrefs> {
  const current = await loadRemovedPosterLibraryPrefs();
  const nextIds = new Set(current.ids);
  const nextUrls = new Set(current.urls);

  if (group === 'all') {
    for (const item of currentItems) {
      if (item.source === 'tutorial_library') {
        if (item.id) nextIds.add(item.id);
        if (item.imageUrl) nextUrls.add(item.imageUrl);
      }
    }
    return persistRemovedPrefs({
      ids: Array.from(nextIds),
      urls: Array.from(nextUrls),
      hideSgkLibrary: true,
      hideHocLieuAi: true,
    });
  }

  return persistRemovedPrefs({
    ...current,
    hideSgkLibrary: group === 'sgk_library' ? true : current.hideSgkLibrary,
    hideHocLieuAi: group === 'hoc_lieu_ai' ? true : current.hideHocLieuAi,
  });
}

export async function restoreRemovedPosterLibraryImages(): Promise<RemovedPosterLibraryPrefs> {
  return persistRemovedPrefs({ ...EMPTY_REMOVED_PREFS });
}

export async function loadMarketingArtGallery(): Promise<SavedMarketingArtworkItem[]> {
  try {
    const items = await getAppStateDB<SavedMarketingArtworkItem[]>(MARKETING_ART_GALLERY_DB_KEY, []);
    if (!Array.isArray(items)) return [];
    return items
      .filter((it) => it && typeof it.imageDataUrl === 'string' && it.imageDataUrl.length > 40)
      .sort((a, b) => (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0));
  } catch {
    return [];
  }
}

export async function saveMarketingArtworkToGallery(
  item: Omit<SavedMarketingArtworkItem, 'id' | 'createdAt'>
): Promise<SavedMarketingArtworkItem[]> {
  const current = await loadMarketingArtGallery();
  const nextItem: SavedMarketingArtworkItem = {
    ...item,
    id: `mkt_art_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    createdAt: Date.now(),
  };
  const deduped = [nextItem, ...current.filter((x) => x.imageDataUrl !== item.imageDataUrl)].slice(
    0,
    MAX_GALLERY_ITEMS
  );
  try {
    await setAppStateDB(MARKETING_ART_GALLERY_DB_KEY, deduped);
  } catch {
    // Fallback: keep smaller slice if browser quota is tight
    try {
      await setAppStateDB(MARKETING_ART_GALLERY_DB_KEY, deduped.slice(0, 14));
    } catch {}
  }
  return deduped;
}

export async function deleteMarketingArtworkFromGallery(id: string): Promise<SavedMarketingArtworkItem[]> {
  const current = await loadMarketingArtGallery();
  const next = current.filter((item) => item.id !== id);
  try {
    await setAppStateDB(MARKETING_ART_GALLERY_DB_KEY, next);
  } catch {}
  return next;
}

interface RawHocLieuHistoryItem {
  id?: string;
  title?: string;
  imageDataUrl?: string;
  sportTopic?: string;
  grade?: string | number;
  createdAt?: number;
}

export async function loadAppLibraryImagesForPoster(
  sgkImages: SgkImageItem[] = []
): Promise<AppLibraryImageOption[]> {
  const result: AppLibraryImageOption[] = [];
  const seenUrls = new Set<string>();

  // 1) AI-created images saved inside Kho Học Liệu GDTC (IndexedDB)
  try {
    const aiHistory = await getAppStateDB<RawHocLieuHistoryItem[]>(HOC_LIEU_HISTORY_DB_KEY, []);
    if (Array.isArray(aiHistory)) {
      for (const item of aiHistory) {
        const url = String(item?.imageDataUrl || '').trim();
        if (!url || seenUrls.has(url)) continue;
        seenUrls.add(url);
        result.push({
          id: `hl_${String(item.id || result.length)}`,
          title: String(item.title || item.sportTopic || 'Minh họa Học liệu GDTC').trim(),
          subtitle: item.sportTopic
            ? `Học liệu AI · ${item.sportTopic}`
            : item.grade
              ? `Học liệu AI · Khối ${item.grade}`
              : 'Học liệu GDTC AI',
          imageUrl: url,
          source: 'hoc_lieu_ai',
          grade: item.grade ? String(item.grade) : undefined,
          createdAt: Number(item.createdAt) || 0,
        });
      }
    }
  } catch {}

  // 2) Images saved in Thư viện SGK & Học liệu GDTC (App state)
  if (Array.isArray(sgkImages)) {
    for (const img of sgkImages) {
      const url = String(img?.imgUrl || '').trim();
      if (!url || seenUrls.has(url)) continue;
      seenUrls.add(url);
      result.push({
        id: `sgk_${String(img.id || result.length)}`,
        title: String(img.title || img.caption || 'Ảnh Thư viện GDTC').trim(),
        subtitle: [
          img.grade ? `Khối ${img.grade}` : '',
          img.topicTitle || img.lessonTitle || img.category || 'Thư viện GDTC',
        ]
          .filter(Boolean)
          .join(' · '),
        imageUrl: url,
        source: 'sgk_library',
        grade: img.grade ? String(img.grade) : undefined,
        createdAt: Number(img.updatedAt || img.createdAt) || 0,
      });
    }
  }

  return result.sort((a, b) => b.createdAt - a.createdAt);
}

/**
 * Safely converts an image URL (data:, blob:, same-origin, or remote URL) into a data URL
 * so the Canvas poster renderer never suffers CORS tainting on export.
 */
export async function resolveLibraryImageToDataUrl(url: string): Promise<string> {
  const trimmed = String(url || '').trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('data:image/')) return trimmed;

  try {
    const resp = await fetch(trimmed);
    if (resp.ok) {
      const blob = await resp.blob();
      return await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : trimmed);
        reader.onerror = () => resolve(trimmed);
        reader.readAsDataURL(blob);
      });
    }
  } catch {}

  return trimmed;
}
