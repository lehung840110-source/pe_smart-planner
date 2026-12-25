import { SgkImageItem, SubFolderType } from '../types/gdtc';
import { SgkLessonFolder } from '../data/sgkCurriculumTree';
import { FormationDiagram } from '../data/formationDiagrams';
import {
  detectImageContextDomain,
  detectLessonContextDomain,
  normalizeViSearch
} from './keywordImageMatcher';

export const ASSET_BINDINGS_STORAGE_KEY = 'gdtc_asset_binding_registry_v1';
export const ASSET_BINDINGS_EVENT = 'gdtc-asset-bindings-updated';

export interface LessonSlotBinding {
  key: string; // `${grade}::${lessonId}::${slot}`
  grade: number;
  lessonId: string;
  lessonName: string;
  slot: SubFolderType;
  imageId: string;
  imageUrl: string;
  imageTitle: string;
  keywords: string[];
  updatedAt: number;
}

export interface FormationPhaseBinding {
  key: string; // `${grade}::${phase}`
  grade: number;
  phase: FormationDiagram['phase'];
  diagramId: string;
  diagramName: string;
  svgDataUrl: string;
  disabled?: boolean;
  updatedAt: number;
}

export interface AssetBindingRegistry {
  version: 1;
  lessonSlots: Record<string, LessonSlotBinding>;
  formations: Record<string, FormationPhaseBinding>;
}

const EMPTY_REGISTRY: AssetBindingRegistry = {
  version: 1,
  lessonSlots: {},
  formations: {}
};

function dispatchBindingsUpdated(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(ASSET_BINDINGS_EVENT));
  }
}

export function getLessonSlotBindingKey(grade: number, lessonId: string, slot: SubFolderType): string {
  return `${grade}::${lessonId}::${slot}`;
}

export function getFormationPhaseBindingKey(grade: number, phase: FormationDiagram['phase']): string {
  return `${grade}::${phase}`;
}

let memoryRegistryCache: AssetBindingRegistry | null = null;
let memoryRegistryRaw: string | null | undefined = undefined;

export function invalidateAssetBindingCache(): void {
  memoryRegistryCache = null;
  memoryRegistryRaw = undefined;
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === ASSET_BINDINGS_STORAGE_KEY || e.key === null) {
      invalidateAssetBindingCache();
    }
  });
}

export function getAssetBindingRegistry(): AssetBindingRegistry {
  if (typeof window === 'undefined') return EMPTY_REGISTRY;
  try {
    const raw = window.localStorage.getItem(ASSET_BINDINGS_STORAGE_KEY);
    if (memoryRegistryCache !== null && raw === memoryRegistryRaw) {
      return memoryRegistryCache;
    }
    memoryRegistryRaw = raw;
    if (!raw) {
      memoryRegistryCache = EMPTY_REGISTRY;
      return EMPTY_REGISTRY;
    }
    const parsed = JSON.parse(raw);
    memoryRegistryCache = {
      version: 1,
      lessonSlots: parsed?.lessonSlots && typeof parsed.lessonSlots === 'object' ? parsed.lessonSlots : {},
      formations: parsed?.formations && typeof parsed.formations === 'object' ? parsed.formations : {}
    };
    return memoryRegistryCache;
  } catch {
    return EMPTY_REGISTRY;
  }
}

function persistRegistry(reg: AssetBindingRegistry): void {
  if (typeof window === 'undefined') return;
  try {
    const serialized = JSON.stringify(reg);
    memoryRegistryCache = reg;
    memoryRegistryRaw = serialized;
    window.localStorage.setItem(ASSET_BINDINGS_STORAGE_KEY, serialized);
    dispatchBindingsUpdated();
  } catch (err) {
    console.warn('Could not persist asset binding registry:', err);
  }
}

export function saveLessonSlotBinding(params: {
  grade: number;
  lessonId: string;
  lessonName: string;
  slot: SubFolderType;
  imageId: string;
  imageUrl: string;
  imageTitle: string;
  keywords?: string[];
}): LessonSlotBinding {
  const reg = getAssetBindingRegistry();
  const key = getLessonSlotBindingKey(params.grade, params.lessonId, params.slot);
  const cleanKeywords = Array.from(
    new Set(
      (params.keywords || [])
        .map((k) => k.trim())
        .filter((k) => k.length >= 2)
    )
  );
  const entry: LessonSlotBinding = {
    key,
    grade: params.grade,
    lessonId: params.lessonId,
    lessonName: params.lessonName,
    slot: params.slot,
    imageId: params.imageId,
    imageUrl: params.imageUrl,
    imageTitle: params.imageTitle,
    keywords: cleanKeywords,
    updatedAt: Date.now()
  };
  const next: AssetBindingRegistry = {
    ...reg,
    lessonSlots: {
      ...reg.lessonSlots,
      [key]: entry
    }
  };
  persistRegistry(next);
  return entry;
}

export function removeLessonSlotBinding(grade: number, lessonId: string, slot: SubFolderType): void {
  const reg = getAssetBindingRegistry();
  const key = getLessonSlotBindingKey(grade, lessonId, slot);
  if (!reg.lessonSlots[key]) return;
  const nextSlots = { ...reg.lessonSlots };
  delete nextSlots[key];
  persistRegistry({ ...reg, lessonSlots: nextSlots });
}

export function saveFormationPhaseBinding(params: {
  grade: number;
  phase: FormationDiagram['phase'];
  diagramId: string;
  diagramName: string;
  svgDataUrl: string;
  disabled?: boolean;
}): FormationPhaseBinding {
  const reg = getAssetBindingRegistry();
  const key = getFormationPhaseBindingKey(params.grade, params.phase);
  const entry: FormationPhaseBinding = {
    key,
    grade: params.grade,
    phase: params.phase,
    diagramId: params.diagramId,
    diagramName: params.diagramName,
    svgDataUrl: params.svgDataUrl,
    disabled: Boolean(params.disabled),
    updatedAt: Date.now()
  };
  const next: AssetBindingRegistry = {
    ...reg,
    formations: {
      ...reg.formations,
      [key]: entry
    }
  };
  persistRegistry(next);
  return entry;
}

export function removeFormationPhaseBinding(grade: number, phase: FormationDiagram['phase']): void {
  const reg = getAssetBindingRegistry();
  const key = getFormationPhaseBindingKey(grade, phase);
  if (!reg.formations[key]) return;
  const nextFormations = { ...reg.formations };
  delete nextFormations[key];
  persistRegistry({ ...reg, formations: nextFormations });
}

/**
 * Resolves a teacher-pinned image for (grade, targetLesson, slot) with 100% deterministic priority.
 * Looks up:
 * 1. Exact lessonId + slot binding in AssetBindingRegistry
 * 2. Keyword-based binding matching targetLesson / lessonTitle / movements within the same grade + slot
 */
export function resolveBoundImageForSlot(
  grade: number,
  targetLesson: SgkLessonFolder | undefined,
  slot: SubFolderType,
  userImages: SgkImageItem[] = [],
  lessonTitleHint: string = ''
): { url: string; title: string; imageId: string; source: 'pinned_lesson' | 'pinned_keyword' } | null {
  const reg = getAssetBindingRegistry();
  const findLiveImage = (imageId: string, fallbackUrl: string, fallbackTitle: string) => {
    const live = userImages.find((img) => img.id === imageId);
    if (live?.imgUrl) {
      return { url: live.imgUrl, title: live.title || fallbackTitle, imageId: live.id };
    }
    if (fallbackUrl) {
      return { url: fallbackUrl, title: fallbackTitle, imageId };
    }
    return null;
  };

  const targetDomain = detectLessonContextDomain(
    lessonTitleHint || targetLesson?.lessonName || '',
    targetLesson?.topicName || '',
    targetLesson
  );

  // Orientation / assessment / semester summary periods never pull pinned topic-specific images (except generic khoiDong)
  if (slot !== 'khoiDong' && (targetDomain === 'danh_gia' || targetDomain === 'other')) {
    return null;
  }

  const isBindingDomainCompatible = (
    binding: LessonSlotBinding,
    liveImg?: SgkImageItem
  ): boolean => {
    if (slot === 'khoiDong') return true;
    // Reject explicit topicId mismatch
    if (liveImg?.topicId && targetLesson?.topicId && liveImg.topicId !== targetLesson.topicId && liveImg.topicId !== targetLesson.id) {
      return false;
    }
    const imgDomain = liveImg
      ? detectImageContextDomain(liveImg)
      : detectLessonContextDomain(`${binding.imageTitle || ''} ${binding.lessonName || ''}`, '');
    if (targetDomain !== 'other' && imgDomain !== 'other' && imgDomain !== targetDomain) {
      return false;
    }
    return true;
  };

  // 1. Exact (grade, full folder id like "k1_cd3_b1", slot) pin
  if (targetLesson) {
    const exactByFullId = reg.lessonSlots[getLessonSlotBindingKey(grade, targetLesson.id, slot)];
    if (exactByFullId) {
      const live = userImages.find((img) => img.id === exactByFullId.imageId);
      if (isBindingDomainCompatible(exactByFullId, live)) {
        const resolved = findLiveImage(exactByFullId.imageId, exactByFullId.imageUrl, exactByFullId.imageTitle);
        if (resolved) return { ...resolved, source: 'pinned_lesson' };
      }
    }
    // Legacy bare lessonId (e.g. "b1") lookup ONLY if domain is strictly compatible AND full lessonId matches topic
    const exactByLessonId = reg.lessonSlots[getLessonSlotBindingKey(grade, targetLesson.lessonId, slot)];
    if (exactByLessonId) {
      const live = userImages.find((img) => img.id === exactByLessonId.imageId);
      const liveTopicOk = !live?.topicId || !targetLesson.topicId || live.topicId === targetLesson.topicId;
      if (liveTopicOk && isBindingDomainCompatible(exactByLessonId, live)) {
        const resolved = findLiveImage(exactByLessonId.imageId, exactByLessonId.imageUrl, exactByLessonId.imageTitle);
        if (resolved) return { ...resolved, source: 'pinned_lesson' };
      }
    }
  }

  // 2. Keyword match among pinned bindings for the same grade & slot (with strict domain barrier & generic-word filter)
  const GENERIC_PIN_KEYWORDS = new Set([
    'van dung', 'luyen tap', 'khoi dong', 'tro choi', 'dong tac', 'ky thuat', 'ki thuat',
    'tu the', 'co ban', 'van dong', 'phoi hop', 'bai tap', 'bai 1', 'bai 2', 'bai 3', 'bai 4'
  ]);
  const targetCorpus = normalizeViSearch(
    `${lessonTitleHint || ''} ${targetLesson?.lessonName || ''} ${(targetLesson?.movements || []).join(' ')}`
  );
  if (targetCorpus) {
    const sameGradeSlotBindings = Object.values(reg.lessonSlots).filter(
      (b) => b.grade === grade && b.slot === slot && b.keywords && b.keywords.length > 0
    );
    for (const b of sameGradeSlotBindings) {
      const live = userImages.find((img) => img.id === b.imageId);
      if (!isBindingDomainCompatible(b, live)) continue;
      const hit = b.keywords.some((kw) => {
        const kwNorm = normalizeViSearch(kw);
        if (kwNorm.length < 4 || GENERIC_PIN_KEYWORDS.has(kwNorm)) return false;
        // Strip slot prefix like "van dung" when comparing against lesson title
        const coreKw = kwNorm.replace(/^(van dung|khoi dong|luyen tap|tro choi|dong tac|ky thuat|ki thuat)\s+/, '').trim();
        if (!coreKw || coreKw.length < 4 || GENERIC_PIN_KEYWORDS.has(coreKw)) return false;
        return targetCorpus.includes(kwNorm) || targetCorpus.includes(coreKw);
      });
      if (hit) {
        const resolved = findLiveImage(b.imageId, b.imageUrl, b.imageTitle);
        if (resolved) return { ...resolved, source: 'pinned_keyword' };
      }
    }
  }

  return null;
}

/**
 * Resolves a teacher-pinned formation diagram (or explicit disable) for (grade, phase).
 */
export function resolveBoundFormationForPhase(
  grade: number,
  phase: FormationDiagram['phase']
): FormationPhaseBinding | null {
  const reg = getAssetBindingRegistry();
  return reg.formations[getFormationPhaseBindingKey(grade, phase)] || null;
}

/**
 * Merges an imported AssetBindingRegistry into localStorage without erasing existing pins
 * (keeps whichever entry has a newer updatedAt timestamp, or fills missing slots).
 */
export function mergeAssetBindingRegistry(
  incoming?: Partial<AssetBindingRegistry> | null
): { addedSlots: number; addedFormations: number } {
  if (!incoming || typeof incoming !== 'object') {
    return { addedSlots: 0, addedFormations: 0 };
  }
  const current = getAssetBindingRegistry();
  const nextSlots: Record<string, LessonSlotBinding> = { ...current.lessonSlots };
  const nextFormations: Record<string, FormationPhaseBinding> = { ...current.formations };
  let addedSlots = 0;
  let addedFormations = 0;

  if (incoming.lessonSlots && typeof incoming.lessonSlots === 'object') {
    for (const [k, item] of Object.entries(incoming.lessonSlots)) {
      if (!item || typeof item !== 'object' || !item.imageId) continue;
      const existing = nextSlots[k];
      if (!existing) {
        nextSlots[k] = item;
        addedSlots++;
      } else if ((item.updatedAt || 0) > (existing.updatedAt || 0)) {
        nextSlots[k] = item;
      }
    }
  }

  if (incoming.formations && typeof incoming.formations === 'object') {
    for (const [k, item] of Object.entries(incoming.formations)) {
      if (!item || typeof item !== 'object' || !item.diagramId) continue;
      const existing = nextFormations[k];
      if (!existing) {
        nextFormations[k] = item;
        addedFormations++;
      } else if ((item.updatedAt || 0) > (existing.updatedAt || 0)) {
        nextFormations[k] = item;
      }
    }
  }

  persistRegistry({
    version: 1,
    lessonSlots: nextSlots,
    formations: nextFormations
  });

  return { addedSlots, addedFormations };
}

