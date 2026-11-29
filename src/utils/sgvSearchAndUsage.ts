import {
  SgvLessonUnit,
  SgvGameSpec,
  SgvMovementSpec,
  getAllSgvLessons,
  findOfficialSgvLesson,
  formatSgvMovementSteps,
  formatSgvPracticeGameContent,
  formatSgvWarmupGameLine
} from '../data/sgvOfficialData';
import { defaultAllPpctData, getStoredPpctData } from '../data/defaultPpctData';
import { PpctItem, SgkImageItem } from '../types/gdtc';
import {
  findSgkLessonByTopicOrTitle,
  doesImageBelongToSgkLesson
} from '../data/sgkCurriculumTree';
import {
  resolveAccurateGameImage,
  getImageEffectiveSubFolder,
  isSvgImageUrl
} from './planAutoMatcher';
import {
  detectLessonContextDomain,
  isCalisthenicsImage
} from './keywordImageMatcher';
import {
  inferPedagogicalPurpose,
  sanitizeColumn1Content,
  sanitizeColumn3Teacher,
  sanitizeColumn4Student
} from './columnSeparationSanitizer';

export interface SgvMatchedImage {
  url: string;
  title: string;
  caption?: string;
  grade?: string;
  page?: number;
  sourceLabel?: string;
}

export type SgvInsertTarget =
  | 'warmup_game'
  | 'warmup_full'
  | 'movements'
  | 'practice_org'
  | 'practice_game'
  | 'application';

export interface SgvPpctUsageEntry {
  week: number;
  period: number;
  lessonTitle: string;
  topic: string;
}

export interface SgvPpctUsageInfo {
  grade: number;
  weeks: number[];
  periods: number[];
  entries: SgvPpctUsageEntry[];
  weekLabel: string;
  periodLabel: string;
  summaryBadge: string;
}

export interface SgvInsertPayload {
  lesson: SgvLessonUnit;
  target: SgvInsertTarget;
  targetLabel: string;
  contentCol1: string;
  gvCol3: string;
  hsCol4: string;
  copyText: string;
  usage: SgvPpctUsageInfo;
  matchedImages?: SgvMatchedImage[];
}

export type SgvSearchCategory =
  | 'warmup_game'
  | 'practice_game'
  | 'movement'
  | 'practice_org'
  | 'application';

export interface SgvTeachingSearchResult {
  id: string;
  category: SgvSearchCategory;
  categoryLabel: string;
  title: string;
  subtitle: string;
  lesson: SgvLessonUnit;
  usage: SgvPpctUsageInfo;
  score: number;
  // Detailed structured blocks for display
  gameSpec?: SgvGameSpec;
  movementSpec?: SgvMovementSpec;
  movementIndex?: number;
  allMovements?: SgvMovementSpec[];
  introQuestions?: string;
  formationSteps?: string;
  practiceOrg?: string;
  fitnessExercises?: string[];
  applicationGuide?: string;
  // Matched real SGK library images displayed beside movement / game / application
  matchedImages?: SgvMatchedImage[];
  // Ready-to-use insert payloads (e.g. a game can be inserted as 3.4 or 1.3)
  primaryPayload: SgvInsertPayload;
  alternatePayload?: SgvInsertPayload;
}

export function normalizeQueryVi(str: string): string {
  return (str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function getSafePpctList(): PpctItem[] {
  if (typeof window === 'undefined') return defaultAllPpctData;
  try {
    const stored = getStoredPpctData();
    return stored && stored.length > 0 ? stored : defaultAllPpctData;
  } catch {
    return defaultAllPpctData;
  }
}

function formatWeeksCompact(weeks: number[]): string {
  if (weeks.length === 0) return 'Tự chọn theo PPCT trường';
  if (weeks.length === 1) return `Tuần ${weeks[0]}`;
  // Group contiguous runs (e.g. [1,2,3] -> "Tuần 1 – 3", [1,2,13,14] -> "Tuần 1 – 2, Tuần 13 – 14")
  const ranges: string[] = [];
  let start = weeks[0];
  let prev = weeks[0];
  for (let i = 1; i < weeks.length; i++) {
    if (weeks[i] === prev + 1) {
      prev = weeks[i];
    } else {
      ranges.push(start === prev ? `Tuần ${start}` : `Tuần ${start} – ${prev}`);
      start = weeks[i];
      prev = weeks[i];
    }
  }
  ranges.push(start === prev ? `Tuần ${start}` : `Tuần ${start} – ${prev}`);
  return ranges.join(', ');
}

function formatPeriodsCompact(periods: number[]): string {
  if (periods.length === 0) return '';
  if (periods.length === 1) return `Tiết ${periods[0]}`;
  return `Tiết ${periods.join(', ')}`;
}

/**
 * Resolves exact PPCT Weeks & Periods ("Tuần mấy, Tiết mấy, Bài mấy") where a given SGV lesson is taught.
 */
export function getSgvLessonPpctUsage(lesson: SgvLessonUnit): SgvPpctUsageInfo {
  const allPpct = getSafePpctList();
  const gradePpct = allPpct.filter((p) => Number(p.grade) === Number(lesson.grade));

  const entries: SgvPpctUsageEntry[] = [];
  for (const item of gradePpct) {
    const matched = findOfficialSgvLesson(item.grade, item.lessonTitle, item.topic);
    if (matched && matched.id === lesson.id) {
      entries.push({
        week: item.week,
        period: item.period,
        lessonTitle: item.lessonTitle,
        topic: item.topic
      });
    }
  }

  const weeks = Array.from(new Set(entries.map((e) => e.week))).sort((a, b) => a - b);
  const periods = Array.from(new Set(entries.map((e) => e.period))).sort((a, b) => a - b);
  const weekLabel = formatWeeksCompact(weeks);
  const periodLabel = formatPeriodsCompact(periods);

  const summaryBadge =
    weeks.length > 0
      ? `Lớp ${lesson.grade} · ${weekLabel} (${periodLabel}) · Bài ${lesson.lessonNumber}`
      : `Lớp ${lesson.grade} · ${lesson.topic} · Bài ${lesson.lessonNumber} (${lesson.periods} tiết · Tự chọn)`;

  return {
    grade: lesson.grade,
    weeks,
    periods,
    entries,
    weekLabel,
    periodLabel,
    summaryBadge
  };
}

const MOVEMENT_GENERIC_WORDS = new Set([
  'dong', 'tac', 'tu', 'the', 'bai', 'tap', 'cac', 'cua', 'va', 'voi', 'cho', 'khi',
  'sang', 'mot', 'vong', 'tu', 'ban', 'co', 'so', 'nhu', 'tren', 'duoi', 'trong', 'ngoai'
]);

function extractCleanMovementCore(rawName: string): { phrase: string; tokens: string[] } {
  const stripped = (rawName || '')
    .replace(/^\s*\d+(?:\.\d+)*\.?\s*/g, '')
    .replace(/\([^)]*\)/g, ' ')
    .trim();
  const norm = normalizeQueryVi(stripped)
    .replace(/^(dong tac|tu the|bai tap)\s+/g, '')
    .trim();
  const tokens = norm
    .split(' ')
    .filter((w) => w.length >= 2 && !MOVEMENT_GENERIC_WORDS.has(w));
  return { phrase: norm, tokens };
}

function toMatchedImage(img: SgkImageItem, sourceLabel?: string): SgvMatchedImage {
  return {
    url: img.imgUrl,
    title: img.title,
    caption: img.caption,
    grade: img.grade,
    page: img.page,
    sourceLabel: sourceLabel || (img.page ? `SGK Lớp ${img.grade} · Tr.${img.page}` : `SGK Lớp ${img.grade}`)
  };
}

/**
 * Resolves the exact matching raster SGK image from the library for a given SGV game.
 * Uses the same canonical game matcher as lesson plan generation (never returns fake SVGs).
 */
export function resolveSgvGameVisual(
  lesson: SgvLessonUnit,
  gameName: string,
  category: 'tro_choi_kd' | 'tro_choi_vd',
  images: SgkImageItem[] = []
): SgvMatchedImage | null {
  if (!gameName || !images || images.length === 0) return null;
  const targetLesson = findSgkLessonByTopicOrTitle(lesson.grade, lesson.title, lesson.topic);
  const resolved = resolveAccurateGameImage(gameName, lesson.grade, category, images, targetLesson);
  if (!resolved?.url || isSvgImageUrl(resolved.url)) return null;

  const found = images.find((im) => im.imgUrl === resolved.url);
  if (found) {
    return toMatchedImage(
      found,
      found.page ? `SGK Lớp ${found.grade} · Tr.${found.page}` : `Thư viện Lớp ${found.grade}`
    );
  }
  return {
    url: resolved.url,
    title: resolved.title || gameName,
    grade: resolved.sourceGrade || String(lesson.grade),
    sourceLabel: `Thư viện Lớp ${resolved.sourceGrade || lesson.grade}`
  };
}

/**
 * Resolves accurate raster SGK image(s) from the library for a specific SGV movement.
 * Strictly stays within the same grade & avoids cross-direction or cross-lesson mismatches.
 */
export function resolveSgvMovementVisuals(
  lesson: SgvLessonUnit,
  movement: SgvMovementSpec,
  images: SgkImageItem[] = [],
  maxImages: number = 1
): SgvMatchedImage[] {
  if (!images || images.length === 0) return [];
  const targetLesson = findSgkLessonByTopicOrTitle(lesson.grade, lesson.title, lesson.topic);
  const lessonDomain = detectLessonContextDomain(lesson.title, lesson.topic, targetLesson);
  const { phrase: mvPhrase, tokens: mvTokens } = extractCleanMovementCore(movement.name);
  const mvNormFull = normalizeQueryVi(movement.name);
  const wantsLeft = /\btrai\b/.test(mvNormFull) && !/\bphai\b/.test(mvNormFull);
  const wantsRight = /\bphai\b/.test(mvNormFull) && !/\btrai\b/.test(mvNormFull);
  const wantsCui = /\bcui\b/.test(mvNormFull) && !/\bngua\b/.test(mvNormFull);
  const wantsNgua = /\bngua\b/.test(mvNormFull) && !/\bcui\b/.test(mvNormFull);
  const wantsNghieng = /\bnghieng\b/.test(mvNormFull) && !/\bquay\b/.test(mvNormFull) && !/\bxoay\b/.test(mvNormFull);
  const wantsQuay = /\bquay\b/.test(mvNormFull) && !/\bnghieng\b/.test(mvNormFull) && !/\bxoay\b/.test(mvNormFull);
  const wantsXoay = /\bxoay\b/.test(mvNormFull);

  const sameGradePool = images.filter((img) => {
    if (!img.imgUrl || isSvgImageUrl(img.imgUrl)) return false;
    if (String(img.grade) !== String(lesson.grade)) return false;
    const effFolder = getImageEffectiveSubFolder(img);
    if (effFolder === 'troChoi' || effFolder === 'troChoiKhoiDong' || effFolder === 'vanDung' || effFolder === 'khoiDong') {
      return false;
    }
    // Strict pedagogical domain guard: NEVER let Chủ đề 2 Bài thể dục images bleed into Chủ đề 1/3/TTTC or vice-versa
    const imgIsCalisthenics = isCalisthenicsImage(img);
    if (lessonDomain !== 'bai_the_duc' && imgIsCalisthenics) return false;
    if (lessonDomain === 'bai_the_duc' && !imgIsCalisthenics) {
      if (!targetLesson || !doesImageBelongToSgkLesson(img, targetLesson)) return false;
    }
    // If image declares an explicit topic that conflicts with this lesson's domain, exclude it
    const imgTopicNorm = normalizeQueryVi(`${img.topicTitle || ''} ${img.topicId || ''}`);
    if (imgTopicNorm) {
      if (lessonDomain === 'tu_the_vdcb' && (imgTopicNorm.includes('doi hinh') || imgTopicNorm.includes('cd1') || imgTopicNorm.includes('bong ro') || imgTopicNorm.includes('mon boi'))) {
        return false;
      }
      if (lessonDomain === 'dhdn' && (imgTopicNorm.includes('tu the') || imgTopicNorm.includes('cd3') || imgTopicNorm.includes('bong ro') || imgTopicNorm.includes('mon boi'))) {
        return false;
      }
      if (lessonDomain === 'tttc' && (imgTopicNorm.includes('doi hinh') || imgTopicNorm.includes('cd1') || imgTopicNorm.includes('cd2'))) {
        return false;
      }
    }
    return true;
  });

  if (sameGradePool.length === 0) return [];

  const scored: Array<{ img: SgkImageItem; score: number; sameLesson: boolean; titleHits: number }> = [];

  for (const img of sameGradePool) {
    const effFolder = getImageEffectiveSubFolder(img);
    const sameLesson = targetLesson ? doesImageBelongToSgkLesson(img, targetLesson) : false;
    const imgTitleNorm = normalizeQueryVi(img.title || '');
    const imgCapNorm = normalizeQueryVi(img.caption || '');
    const imgKwNorm = normalizeQueryVi((img.matchKeywords || []).join(' '));
    const imgAll = `${imgTitleNorm} ${imgCapNorm} ${imgKwNorm} ${normalizeQueryVi(img.lessonTitle || '')}`;

    let score = 0;
    if (sameLesson) score += 115;
    if (effFolder === 'kyThuat') score += 35;
    else if (effFolder === 'luyenTap') score += 15;

    let phraseMatchedInTitle = false;
    if (mvPhrase.length >= 4) {
      if (imgTitleNorm.includes(mvPhrase) || imgKwNorm.includes(mvPhrase)) {
        score += 240;
        phraseMatchedInTitle = true;
      } else if (imgCapNorm.includes(mvPhrase)) {
        score += 140;
      }
    }

    let titleHits = 0;
    if (mvTokens.length > 0) {
      let allHits = 0;
      for (const tok of mvTokens) {
        if (imgTitleNorm.includes(tok) || imgKwNorm.includes(tok)) titleHits++;
        if (imgAll.includes(tok)) allHits++;
      }
      if (titleHits === mvTokens.length) score += 160;
      else if (titleHits > 0) score += Math.round((titleHits / mvTokens.length) * 95);

      if (allHits === mvTokens.length) score += 55;
      else if (allHits > 0) score += Math.round((allHits / mvTokens.length) * 25);
    }

    // Penalize explicit directional/action mismatches so e.g. "cúi đầu" never picks "ngửa đầu"
    const imgHasLeft = /\btrai\b/.test(imgTitleNorm);
    const imgHasRight = /\bphai\b/.test(imgTitleNorm);
    if (wantsLeft && imgHasRight && !imgHasLeft) score -= 200;
    if (wantsRight && imgHasLeft && !imgHasRight) score -= 200;
    if (wantsCui && /\bngua\b/.test(imgTitleNorm) && !/\bcui\b/.test(imgTitleNorm)) score -= 200;
    if (wantsNgua && /\bcui\b/.test(imgTitleNorm) && !/\bngua\b/.test(imgTitleNorm)) score -= 200;
    if (wantsNghieng && (/\bquay\b/.test(imgTitleNorm) || /\bxoay\b/.test(imgTitleNorm)) && !/\bnghieng\b/.test(imgTitleNorm)) score -= 180;
    if (wantsQuay && (/\bnghieng\b/.test(imgTitleNorm) || /\bxoay\b/.test(imgTitleNorm)) && !/\bquay\b/.test(imgTitleNorm)) score -= 180;
    if (wantsXoay && (/\bcui\b/.test(imgTitleNorm) || /\bngua\b/.test(imgTitleNorm)) && !/\bxoay\b/.test(imgTitleNorm)) score -= 180;

    // Require genuine title/keyword relevance or confirmed sameLesson membership
    const hasTitleRelevance =
      phraseMatchedInTitle ||
      (mvTokens.length > 0 && titleHits >= Math.max(1, Math.ceil(mvTokens.length * 0.5)));

    if (!sameLesson && !hasTitleRelevance) continue;

    scored.push({ img, score, sameLesson, titleHits });
  }

  scored.sort((a, b) => b.score - a.score);

  // Prefer strong exact/keyword matches
  const strong = scored.filter((s) => s.score >= 175 && (s.titleHits > 0 || s.sameLesson));
  if (strong.length > 0) {
    return strong.slice(0, maxImages).map((s) => toMatchedImage(s.img));
  }

  // Safe fallback: ONLY images that explicitly belong to this exact same SGK lesson's kyThuat folder
  const lessonFallback = scored.filter(
    (s) => s.sameLesson && getImageEffectiveSubFolder(s.img) === 'kyThuat' && s.score >= 130
  );
  if (lessonFallback.length > 0) {
    return lessonFallback.slice(0, maxImages).map((s) => toMatchedImage(s.img));
  }

  return [];
}

/**
 * Resolves the exact matching raster SGK Vận dụng image from the library for a given SGV lesson.
 */
export function resolveSgvApplicationVisual(
  lesson: SgvLessonUnit,
  images: SgkImageItem[] = []
): SgvMatchedImage | null {
  if (!images || images.length === 0) return null;
  const targetLesson = findSgkLessonByTopicOrTitle(lesson.grade, lesson.title, lesson.topic);
  const { tokens: lessonTokens } = extractCleanMovementCore(
    lesson.title.replace(/^Bài\s*\d+\s*[:.-]?\s*/i, '')
  );

  const candidates = images.filter((img) => {
    if (!img.imgUrl || isSvgImageUrl(img.imgUrl)) return false;
    if (String(img.grade) !== String(lesson.grade)) return false;
    const effFolder = getImageEffectiveSubFolder(img);
    const txt = normalizeQueryVi(`${img.title || ''} ${(img.matchKeywords || []).join(' ')}`);
    return effFolder === 'vanDung' || img.category === 'van_dung' || txt.includes('van dung');
  });

  if (candidates.length === 0) return null;

  let best: { img: SgkImageItem; score: number } | null = null;

  for (const img of candidates) {
    let score = 0;
    if (targetLesson && doesImageBelongToSgkLesson(img, targetLesson)) score += 220;

    const hay = normalizeQueryVi(
      `${img.title || ''} ${img.caption || ''} ${img.lessonTitle || ''} ${(img.matchKeywords || []).join(' ')}`
    );

    if (lessonTokens.length > 0) {
      const hits = lessonTokens.filter((t) => hay.includes(t)).length;
      if (hits === lessonTokens.length) score += 160;
      else if (hits > 0) score += Math.round((hits / lessonTokens.length) * 110);
    }

    if (lesson.keywords && lesson.keywords.length > 0) {
      for (const kw of lesson.keywords) {
        const nk = normalizeQueryVi(kw);
        if (nk.length >= 4 && hay.includes(nk)) {
          score += 55;
        }
      }
    }

    if (!best || score > best.score) {
      best = { img, score };
    }
  }

  if (best && best.score >= 120) {
    return toMatchedImage(best.img);
  }
  return null;
}

/**
 * Builds structured Column 1 (Content), Column 3 (GV Organization), Column 4 (HS Execution)
 * and formatted clipboard copy text for any section of an SGV lesson.
 */
export function buildSgvSectionPayload(
  lesson: SgvLessonUnit,
  target: SgvInsertTarget,
  movementIndex?: number,
  customGameOverride?: SgvGameSpec,
  images: SgkImageItem[] = []
): SgvInsertPayload {
  const usage = getSgvLessonPpctUsage(lesson);
  const headerRef = `[SGV GDTC Lớp ${lesson.grade} · ${lesson.sgvPages} · ${lesson.title}${
    usage.weeks.length > 0 ? ` · ${usage.weekLabel} (${usage.periodLabel})` : ''
  }]`;

  if (target === 'warmup_game') {
    const game = customGameOverride || lesson.warmupGame;
    const contentCol1 = formatSgvWarmupGameLine(game);
    const gvCol3 = [
      `- Nêu tên trò chơi bổ trợ khởi động "${game.name}", phổ biến mục đích, cách chơi và tổ chức cho HS chơi thử 1 lượt.`,
      game.preparation ? `- Hướng dẫn chuẩn bị: ${game.preparation}` : '',
      `- Điều hành trò chơi nhịp nhàng, tạo không khí hào hứng; quan sát đảm bảo an toàn và nhận xét kịp thời.`
    ]
      .filter(Boolean)
      .join('\n');
    const hsCol4 = [
      `- Tập hợp đội hình nhanh theo yêu cầu của trò chơi "${game.name}".`,
      `- Lắng nghe GV phổ biến cách chơi, tham gia chơi tích cực, đúng hiệu lệnh và giữ an toàn cùng bạn.`
    ].join('\n');

    const copyText = [
      headerRef,
      `1.2. Trò chơi bổ trợ khởi động: "${game.name}"`,
      game.purpose ? `- Mục đích: ${game.purpose}` : '',
      game.preparation ? `- Chuẩn bị: ${game.preparation}` : '',
      game.rules ? `- Cách chơi: ${game.rules}` : '',
      `\n[Hoạt động của GV]\n${gvCol3}`,
      `\n[Hoạt động của HS]\n${hsCol4}`
    ]
      .filter(Boolean)
      .join('\n');

    const matchedGameImg = resolveSgvGameVisual(lesson, game.name, 'tro_choi_kd', images);

    return {
      lesson,
      target,
      targetLabel: 'Mục 1.3 · Trò chơi bổ trợ khởi động',
      contentCol1: sanitizeColumn1Content(
        /mục đích\s*:/i.test(contentCol1)
          ? contentCol1
          : `${contentCol1}\n- Mục đích: ${game.purpose || inferPedagogicalPurpose(game.name, 'warmup_game')}`
      ),
      gvCol3: sanitizeColumn3Teacher(gvCol3),
      hsCol4: sanitizeColumn4Student(hsCol4),
      copyText,
      usage,
      matchedImages: matchedGameImg ? [matchedGameImg] : undefined
    };
  }

  if (target === 'warmup_full') {
    const warmupLine = lesson.warmupExercises
      ? `- ${lesson.warmupExercises}`
      : '- Xoay các khớp cổ tay, cổ chân, vai, hông, gối giúp làm nóng cơ thể.';
    const wGameBlock = lesson.warmupGame?.name ? formatSgvWarmupGameLine(lesson.warmupGame) : '';
    const contentCol1 = wGameBlock
      ? `1. HOẠT ĐỘNG MỞ ĐẦU\n1.1. Nhận lớp:\n- Kiểm tra vệ sinh sân tập, trang phục, sức khỏe HS; phổ biến mục tiêu bài học.\n1.2. Khởi động:\n${warmupLine}\n${wGameBlock}`
      : `1. HOẠT ĐỘNG MỞ ĐẦU\n1.1. Nhận lớp:\n- Kiểm tra vệ sinh sân tập, trang phục, sức khỏe HS; phổ biến mục tiêu bài học.\n1.2. Khởi động:\n${warmupLine}`;

    const gvCol3 = [
      `- Nhận lớp, kiểm tra sĩ số, sức khoẻ, trang phục, vệ sinh sân tập và phổ biến mục tiêu bài "${lesson.title}".`,
      `- Điều hành HS thực hiện khởi động xoay các khớp (${lesson.warmupExercises}).`,
      lesson.warmupGame?.name
        ? `- Tổ chức trò chơi bổ trợ khởi động "${lesson.warmupGame.name}": phổ biến luật chơi, điều khiển chơi hào hứng và nhận xét.`
        : ''
    ]
      .filter(Boolean)
      .join('\n');

    const hsCol4 = [
      `- Tập hợp 4 hàng ngang ngay ngắn, cán sự báo cáo sĩ số.`,
      `- Đội hình giãn cách 1 sải tay, tích cực xoay các khớp khởi động theo nhịp hô.`,
      lesson.warmupGame?.name
        ? `- Hào hứng tham gia trò chơi khởi động "${lesson.warmupGame.name}" đúng hiệu lệnh, an toàn.`
        : ''
    ]
      .filter(Boolean)
      .join('\n');

    const copyText = [
      headerRef,
      `1. HOẠT ĐỘNG MỞ ĐẦU`,
      `1.1. Khởi động: ${lesson.warmupExercises}`,
      lesson.warmupGame?.name
        ? `1.2. Trò chơi bổ trợ khởi động: "${lesson.warmupGame.name}"\n- Mục đích: ${lesson.warmupGame.purpose}\n${
            lesson.warmupGame.preparation ? `- Chuẩn bị: ${lesson.warmupGame.preparation}\n` : ''
          }- Cách chơi: ${lesson.warmupGame.rules}`
        : '',
      `\n[Hoạt động của GV]\n${gvCol3}`,
      `\n[Hoạt động của HS]\n${hsCol4}`
    ]
      .filter(Boolean)
      .join('\n');

    return {
      lesson,
      target,
      targetLabel: 'Mục 1 · Hoạt động Mở đầu',
      contentCol1: sanitizeColumn1Content(contentCol1),
      gvCol3: sanitizeColumn3Teacher(gvCol3),
      hsCol4: sanitizeColumn4Student(hsCol4),
      copyText,
      usage
    };
  }

  if (target === 'movements') {
    const pickedMovements =
      typeof movementIndex === 'number' && lesson.movements[movementIndex]
        ? [lesson.movements[movementIndex]]
        : lesson.movements;

    const movementBlock =
      typeof movementIndex === 'number' && pickedMovements.length === 1
        ? (() => {
            const m = pickedMovements[0];
            const ls: string[] = [`* ${m.name}:`];
            if (m.ttcb) ls.push(`- TTCB: ${m.ttcb}`);
            if (m.command) ls.push(`- ${m.command}`);
            m.execution
              .split('\n')
              .map((x) => x.trim())
              .filter(Boolean)
              .forEach((x) => ls.push(x.startsWith('-') || x.startsWith('+') || x.startsWith('*') ? x : `- ${x}`));
            return ls.join('\n');
          })()
        : formatSgvMovementSteps(lesson, '');

    const contentCol1 = `2. HOẠT ĐỘNG HÌNH THÀNH KIẾN THỨC MỚI\n2.1. Khám phá & Làm quen động tác:\n${movementBlock}`;

    const gvLines: string[] = [
      `- GV cho HS quan sát tranh ảnh SGK và làm mẫu 2 – 3 lần kết hợp mô tả, phân tích kỹ thuật động tác.`
    ];
    if (lesson.introQuestions) {
      gvLines.push(`* Làm quen, giới thiệu động tác:\n${lesson.introQuestions}`);
    }
    if (lesson.formationSteps) {
      gvLines.push(`* Hình thành động tác mới:\n${lesson.formationSteps}`);
    } else {
      gvLines.push(`- Hô nhịp chậm cho cả lớp tập thử 2 – 4 lần, gọi 1 tổ/nhóm lên thực hiện để biểu dương và sửa sai kịp thời.`);
    }
    const gvCol3 = gvLines.join('\n');

    const hsCol4 = [
      `- Đội hình 4 hàng ngang đứng so le, giãn cách 1 sải tay an toàn.`,
      `- Quan sát tranh ảnh SGK, động tác làm mẫu của GV và trả lời câu hỏi làm quen.`,
      `- Xung phong thực hiện thử động tác; cả lớp tập mô phỏng theo nhịp hô của GV và cán sự lớp, lắng nghe nhận xét sửa sai.`
    ].join('\n');

    const copyText = [
      headerRef,
      `2. KIẾN THỨC MỚI — KỸ THUẬT ĐỘNG TÁC & TỔ CHỨC DẠY HỌC`,
      movementBlock,
      lesson.introQuestions ? `\n2.2. Làm quen, giới thiệu động tác (GV tổ chức):\n${lesson.introQuestions}` : '',
      lesson.formationSteps ? `\n2.3. Hình thành động tác mới (GV & HS thực hiện):\n${lesson.formationSteps}` : '',
      `\n[Hoạt động của HS]\n${hsCol4}`
    ]
      .filter(Boolean)
      .join('\n');

    const mvMatchedImgs: SgvMatchedImage[] = [];
    const seenUrls = new Set<string>();
    for (const mv of pickedMovements) {
      for (const mImg of resolveSgvMovementVisuals(lesson, mv, images, 1)) {
        if (!seenUrls.has(mImg.url)) {
          seenUrls.add(mImg.url);
          mvMatchedImgs.push(mImg);
        }
      }
      if (mvMatchedImgs.length >= 3) break;
    }

    return {
      lesson,
      target,
      targetLabel:
        typeof movementIndex === 'number' && pickedMovements[0]
          ? `Mục 2.1 · Kiến thức mới (${pickedMovements[0].name})`
          : 'Mục 2.1 · Hình thành kiến thức mới',
      contentCol1: sanitizeColumn1Content(
        `${contentCol1}\n- Mục đích: ${inferPedagogicalPurpose(`${lesson.topic} ${lesson.title}`, 'knowledge')}`
      ),
      gvCol3: sanitizeColumn3Teacher(gvCol3),
      hsCol4: sanitizeColumn4Student(hsCol4),
      copyText,
      usage,
      matchedImages: mvMatchedImgs.length > 0 ? mvMatchedImgs : undefined
    };
  }

  if (target === 'practice_org') {
    const contentCol1 = [
      `3. HOẠT ĐỘNG LUYỆN TẬP`,
      `3.1. Luyện tập đồng loạt & theo nhóm/tổ (${lesson.title}):`,
      `- Tập luyện các động tác theo hình thức đồng loạt, chia nhóm/tổ tự điều khiển và sửa sai cho nhau, sau đó cử nhóm lên trình diễn nhận xét.`
    ].join('\n');

    const gvCol3 = [
      lesson.practiceOrg,
      lesson.fitnessExercises.length > 0
        ? `* Bài tập phát triển thể lực tham khảo:\n${lesson.fitnessExercises.map((x) => `- ${x}`).join('\n')}`
        : ''
    ]
      .filter(Boolean)
      .join('\n');

    const hsCol4 = [
      `- Tập luyện đồng loạt theo nhịp hô của GV và cán sự lớp.`,
      `- Chia thành các tổ/nhóm theo hướng dẫn của GV, tự điều khiển nhau tập luyện và kèm cặp, sửa sai cho bạn trong nhóm.`,
      `- Đại diện từng nhóm/tổ lên trình diễn động tác trước lớp; các nhóm khác quan sát, cổ vũ và nhận xét.`
    ].join('\n');

    const copyText = [
      headerRef,
      `3.1. TỔ CHỨC LUYỆN TẬP ĐỘNG TÁC (GV TỔ CHỨC & HS THỰC HIỆN)`,
      lesson.practiceOrg,
      lesson.fitnessExercises.length > 0
        ? `\n3.3. Bài tập phát triển thể lực tham khảo:\n${lesson.fitnessExercises.map((x) => `- ${x}`).join('\n')}`
        : '',
      `\n[Hoạt động của HS]\n${hsCol4}`
    ]
      .filter(Boolean)
      .join('\n');

    return {
      lesson,
      target,
      targetLabel: 'Mục 3.1–3.3 · Tổ chức luyện tập',
      contentCol1: sanitizeColumn1Content(
        `3. HOẠT ĐỘNG LUYỆN TẬP\n3.1. Luyện tập đồng loạt, theo tổ, nhóm & cặp đôi (${lesson.title}):\n- Nội dung: Thực hiện đúng kỹ thuật, biên độ và nhịp điệu các động tác của bài học.\n- Mục đích: ${inferPedagogicalPurpose(lesson.title, 'practice_31')}`
      ),
      gvCol3: sanitizeColumn3Teacher(gvCol3),
      hsCol4: sanitizeColumn4Student(hsCol4),
      copyText,
      usage
    };
  }

  if (target === 'practice_game') {
    const game = customGameOverride || lesson.practiceGame;
    const contentCol1 = formatSgvPracticeGameContent(game);
    const gvCol3 = [
      `- Phổ biến tên trò chơi "${game.name}", mục đích, cách chơi${game.fouls ? ' và các trường hợp phạm quy' : ''}.`,
      game.preparation ? `- Tổ chức chuẩn bị sân bãi/đội hình: ${game.preparation}` : '',
      `- Cho HS chơi thử 1 lượt nắm luật rồi điều hành các đội thi đấu công bằng, an toàn; nhận xét và tuyên dương đội thắng cuộc.`
    ]
      .filter(Boolean)
      .join('\n');

    const hsCol4 = [
      `- Xếp đội hình theo hướng dẫn của GV, lắng nghe phổ biến luật chơi "${game.name}".`,
      `- Chơi thử 1 lượt, sau đó tham gia thi đấu tích cực, trung thực, đoàn kết, đúng luật và cổ vũ bạn văn minh.`
    ].join('\n');

    const copyText = [
      headerRef,
      `3.2. TRÒ CHƠI VẬN ĐỘNG: "${game.name}"`,
      game.purpose ? `- Mục đích: ${game.purpose}` : '',
      game.preparation ? `- Chuẩn bị: ${game.preparation}` : '',
      game.rules ? `- Cách chơi: ${game.rules}` : '',
      game.fouls ? `- Phạm quy: ${game.fouls}` : '',
      `\n[Hoạt động của GV]\n${gvCol3}`,
      `\n[Hoạt động của HS]\n${hsCol4}`
    ]
      .filter(Boolean)
      .join('\n');

    const matchedGameImg = resolveSgvGameVisual(lesson, game.name, 'tro_choi_vd', images);

    return {
      lesson,
      target,
      targetLabel: 'Mục 3.4 · Trò chơi vận động',
      contentCol1: sanitizeColumn1Content(
        /mục đích\s*:/i.test(contentCol1)
          ? contentCol1
          : `${contentCol1}\n- Mục đích: ${game.purpose || inferPedagogicalPurpose(game.name, 'practice_game')}`
      ),
      gvCol3: sanitizeColumn3Teacher(gvCol3),
      hsCol4: sanitizeColumn4Student(hsCol4),
      copyText,
      usage,
      matchedImages: matchedGameImg ? [matchedGameImg] : undefined
    };
  }

  // target === 'application'
  const contentCol1 = [
    `4. HOẠT ĐỘNG VẬN DỤNG & HỒI TĨNH`,
    `4.1. Hồi tĩnh:`,
    `- Thả lỏng toàn thân, rũ tay chân, hít thở sâu đều nhịp.`,
    `4.2. Vận dụng (SGK & SGV):`,
    `- ${lesson.applicationGuide}`,
    `- Thu dọn dụng cụ, giữ vệ sinh sân bãi; nhắc HS lau mồ hôi, rửa tay và uống nước sau giờ tập.`,
    `4.3. Nhận xét & Xuống lớp.`
  ].join('\n');

  const gvCol3 = [
    `- Điều hành lớp thả lỏng toàn thân, hít thở sâu hồi phục.`,
    `- Hướng dẫn HS trả lời câu hỏi/bài tập Vận dụng trong SGK và liên hệ thực tiễn:\n${lesson.applicationGuide}`,
    `- Đánh giá thường xuyên tiết học (HTT: ${lesson.evaluationRubric.htt}; HT: ${lesson.evaluationRubric.ht}), tuyên dương HS tích cực; nhắc vệ sinh sân tập và dặn dò.`
  ].join('\n');

  const hsCol4 = [
    `- Đội hình giãn cách/vòng tròn, thả lỏng toàn thân, hít thở sâu theo hướng dẫn GV.`,
    `- Quan sát tranh SGK, trả lời câu hỏi/bài tập Vận dụng và thực hành động tác liên hệ thực tiễn hằng ngày.`,
    `- Lắng nghe nhận xét, thu dọn dụng cụ và vệ sinh cá nhân sau giờ học.`
  ].join('\n');

  const copyText = [
    headerRef,
    `4. VẬN DỤNG & ĐÁP ÁN SGK`,
    lesson.applicationGuide,
    `\nIV. GỢI Ý ĐÁNH GIÁ (TT 27):`,
    `- Hoàn thành tốt (HTT): ${lesson.evaluationRubric.htt}`,
    `- Hoàn thành (HT): ${lesson.evaluationRubric.ht}`,
    `- Chưa hoàn thành (CHT): ${lesson.evaluationRubric.cht}`,
    `\n[Hoạt động của GV]\n${gvCol3}`,
    `\n[Hoạt động của HS]\n${hsCol4}`
  ].join('\n');

  const matchedAppImg = resolveSgvApplicationVisual(lesson, images);

  return {
    lesson,
    target: 'application',
    targetLabel: 'Mục 4 · Vận dụng & Hồi tĩnh',
    contentCol1: sanitizeColumn1Content(
      [
        `4. HOẠT ĐỘNG VẬN DỤNG & HỒI TĨNH`,
        `4.1. Hồi tĩnh:`,
        `- Thả lỏng toàn thân, rũ tay chân, hít thở sâu đều nhịp.`,
        `- Mục đích: ${inferPedagogicalPurpose('', 'cooldown')}`,
        `4.2. Bài tập vận dụng (SGK & SGV):`,
        `- ${lesson.applicationGuide}`,
        `- Mục đích: ${inferPedagogicalPurpose(lesson.title, 'application')}`,
        `4.3. Nhận xét & Xuống lớp.`
      ].join('\n')
    ),
    gvCol3: sanitizeColumn3Teacher(gvCol3),
    hsCol4: sanitizeColumn4Student(hsCol4),
    copyText,
    usage,
    matchedImages: matchedAppImg ? [matchedAppImg] : undefined
  };
}

// Filler phrases commonly typed in natural Vietnamese queries like
// "hãy tìm cho tôi hướng dẫn trò chơi làm theo hiệu lệnh"
const QUERY_STOP_PHRASES = [
  'hay tim cho toi',
  'tim cho toi',
  'cho toi xem',
  'hay tim',
  'tim kiem',
  'huong dan day hoc',
  'huong dan to chuc',
  'huong dan cach choi',
  'huong dan tro choi',
  'huong dan',
  'cach choi',
  'cach to chuc',
  'to chuc',
  'tro choi van dong',
  'tro choi bo tro khoi dong',
  'tro choi khoi dong',
  'tro choi',
  'ky thuat dong tac',
  'ki thuat dong tac',
  'ky thuat',
  'ki thuat',
  'dong tac',
  'kien thuc moi',
  'luyen tap',
  'van dung',
  'giao an',
  'cho toi',
  've',
  'cua'
];

/**
 * Intelligent natural-language search across all SGV teaching guides:
 * Games (warmup & practice), Movement Techniques + GV/HS Teaching Steps, Practice Organization, Application & Answers.
 */
export function searchSgvTeachingGuides(
  rawQuery: string,
  gradeFilter: 'all' | 1 | 2 | 3 | 4 | 5 = 'all',
  images: SgkImageItem[] = []
): SgvTeachingSearchResult[] {
  const normRaw = normalizeQueryVi(rawQuery);
  if (!normRaw || normRaw.length < 2) return [];

  // Detect optional user intent filter from natural query
  const wantsGame = /tro choi|cach choi|luat choi/.test(normRaw);
  const wantsMovement = /ky thuat|ki thuat|dong tac|ttcb|khau lenh|nhip|kien thuc moi/.test(normRaw);
  const wantsPractice = /luyen tap|chia nhom|the luc/.test(normRaw);
  const wantsApplication = /van dung|dap an|danh gia/.test(normRaw);

  // Extract core search phrase by stripping conversational filler words
  let corePhrase = ` ${normRaw} `;
  for (const phrase of QUERY_STOP_PHRASES) {
    corePhrase = corePhrase.replace(new RegExp(`\\b${phrase}\\b`, 'g'), ' ');
  }
  corePhrase = corePhrase.replace(/\s+/g, ' ').trim();
  const effectivePhrase = corePhrase.length >= 2 ? corePhrase : normRaw;
  const tokens = effectivePhrase.split(' ').filter((t) => t.length >= 2);

  const lessons = getAllSgvLessons().filter((l) => (gradeFilter === 'all' ? true : l.grade === gradeFilter));
  const results: SgvTeachingSearchResult[] = [];

  // Cache PPCT usage per lesson
  const usageCache = new Map<string, SgvPpctUsageInfo>();
  const getUsage = (lesson: SgvLessonUnit) => {
    let u = usageCache.get(lesson.id);
    if (!u) {
      u = getSgvLessonPpctUsage(lesson);
      usageCache.set(lesson.id, u);
    }
    return u;
  };

  const scoreTextMatch = (primaryTitle: string, bodyText: string): number => {
    const pNorm = normalizeQueryVi(primaryTitle);
    const bNorm = normalizeQueryVi(bodyText);
    let score = 0;

    if (pNorm === effectivePhrase) score += 200;
    else if (pNorm.includes(effectivePhrase)) score += 130;
    else if (effectivePhrase.includes(pNorm) && pNorm.length >= 4) score += 90;

    if (bNorm.includes(effectivePhrase)) score += 60;

    if (tokens.length > 0) {
      let titleHits = 0;
      let bodyHits = 0;
      for (const tok of tokens) {
        if (pNorm.includes(tok)) titleHits++;
        if (bNorm.includes(tok)) bodyHits++;
      }
      if (titleHits === tokens.length) score += 75;
      else if (titleHits > 0) score += Math.round((titleHits / tokens.length) * 40);

      if (bodyHits === tokens.length) score += 45;
      else if (bodyHits > 0) score += Math.round((bodyHits / tokens.length) * 20);
    }
    return score;
  };

  for (const lesson of lessons) {
    const lessonMeta = `lop ${lesson.grade} ${lesson.topic} ${lesson.title}`;

    // 1. Warmup Game
    if (lesson.warmupGame?.name) {
      const wg = lesson.warmupGame;
      let sc = scoreTextMatch(
        wg.name,
        `${wg.name} ${wg.purpose} ${wg.preparation} ${wg.rules} ${lessonMeta}`
      );
      if (wantsGame && sc > 0) sc += 35;
      if (sc >= 65) {
        const usage = getUsage(lesson);
        const primaryPayload = buildSgvSectionPayload(lesson, 'warmup_game', undefined, wg, images);
        const alternatePayload = buildSgvSectionPayload(lesson, 'practice_game', undefined, wg, images);
        results.push({
          id: `${lesson.id}__wg`,
          category: 'warmup_game',
          categoryLabel: '1.2. Trò chơi bổ trợ khởi động',
          title: `Trò chơi: ${wg.name}`,
          subtitle: `Lớp ${lesson.grade} · ${lesson.title}`,
          lesson,
          usage,
          score: sc,
          gameSpec: wg,
          matchedImages: primaryPayload.matchedImages,
          primaryPayload,
          alternatePayload
        });
      }
    }

    // 2. Practice Game
    if (lesson.practiceGame?.name) {
      const pg = lesson.practiceGame;
      let sc = scoreTextMatch(
        pg.name,
        `${pg.name} ${pg.purpose} ${pg.preparation} ${pg.rules} ${pg.fouls || ''} ${lessonMeta}`
      );
      if (wantsGame && sc > 0) sc += 40;
      if (sc >= 65) {
        const usage = getUsage(lesson);
        const primaryPayload = buildSgvSectionPayload(lesson, 'practice_game', undefined, pg, images);
        const alternatePayload = buildSgvSectionPayload(lesson, 'warmup_game', undefined, pg, images);
        results.push({
          id: `${lesson.id}__pg`,
          category: 'practice_game',
          categoryLabel: '3.2. Trò chơi vận động',
          title: `Trò chơi: ${pg.name}`,
          subtitle: `Lớp ${lesson.grade} · ${lesson.title}`,
          lesson,
          usage,
          score: sc,
          gameSpec: pg,
          matchedImages: primaryPayload.matchedImages,
          primaryPayload,
          alternatePayload
        });
      }
    }

    // 3. Individual Movements + Teaching Steps (2.1, 2.2, 2.3)
    lesson.movements.forEach((mv, idx) => {
      let sc = scoreTextMatch(
        mv.name,
        `${mv.name} ${mv.ttcb || ''} ${mv.command || ''} ${mv.execution} ${lessonMeta}`
      );
      if (wantsMovement && sc > 0) sc += 30;
      if (sc >= 70) {
        const usage = getUsage(lesson);
        const primaryPayload = buildSgvSectionPayload(lesson, 'movements', idx, undefined, images);
        const alternatePayload = buildSgvSectionPayload(lesson, 'movements', undefined, undefined, images);
        results.push({
          id: `${lesson.id}__mv_${idx}`,
          category: 'movement',
          categoryLabel: '2. Kiến thức mới · Kỹ thuật & Tổ chức dạy học',
          title: mv.name,
          subtitle: `Lớp ${lesson.grade} · ${lesson.title}`,
          lesson,
          usage,
          score: sc,
          movementSpec: mv,
          movementIndex: idx,
          introQuestions: lesson.introQuestions,
          formationSteps: lesson.formationSteps,
          matchedImages: primaryPayload.matchedImages,
          primaryPayload,
          alternatePayload
        });
      }
    });

    // 4. Practice Organization & Fitness (3.1 & 3.3)
    {
      const pBody = `${lesson.practiceOrg} ${lesson.fitnessExercises.join(' ')} ${lessonMeta}`;
      let sc = scoreTextMatch(`Tổ chức luyện tập ${lesson.title}`, pBody);
      if (wantsPractice && sc > 0) sc += 40;
      if ((wantsPractice && sc >= 65) || (!wantsGame && !wantsMovement && !wantsApplication && sc >= 115)) {
        const usage = getUsage(lesson);
        results.push({
          id: `${lesson.id}__prac`,
          category: 'practice_org',
          categoryLabel: '3.1. Tổ chức luyện tập & Thể lực',
          title: `Tổ chức luyện tập: ${lesson.title}`,
          subtitle: `Lớp ${lesson.grade} · ${lesson.topic}`,
          lesson,
          usage,
          score: sc,
          practiceOrg: lesson.practiceOrg,
          fitnessExercises: lesson.fitnessExercises,
          primaryPayload: buildSgvSectionPayload(lesson, 'practice_org', undefined, undefined, images)
        });
      }
    }

    // 5. Application & SGK Answers (4. Vận dụng & Đáp án)
    {
      const aBody = `${lesson.applicationGuide} ${lessonMeta}`;
      let sc = scoreTextMatch(`Vận dụng & Đáp án ${lesson.title}`, aBody);
      if (wantsApplication && sc > 0) sc += 45;
      if ((wantsApplication && sc >= 65) || (!wantsGame && !wantsMovement && !wantsPractice && sc >= 115)) {
        const usage = getUsage(lesson);
        const primaryPayload = buildSgvSectionPayload(lesson, 'application', undefined, undefined, images);
        results.push({
          id: `${lesson.id}__app`,
          category: 'application',
          categoryLabel: '4. Vận dụng & Đáp án SGK',
          title: `Vận dụng & Đáp án: ${lesson.title}`,
          subtitle: `Lớp ${lesson.grade} · ${lesson.topic}`,
          lesson,
          usage,
          score: sc,
          applicationGuide: lesson.applicationGuide,
          matchedImages: primaryPayload.matchedImages,
          primaryPayload
        });
      }
    }
  }

  // Sort by highest match score, then by grade ascending
  results.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (a.lesson.grade !== b.lesson.grade) return a.lesson.grade - b.lesson.grade;
    return a.lesson.lessonNumber - b.lesson.lessonNumber;
  });

  // Keep results crisp when strong exact matches exist
  const topScore = results[0]?.score || 0;
  const filtered =
    topScore >= 250
      ? results.filter((r) => r.score >= 105)
      : topScore >= 140
      ? results.filter((r) => r.score >= 80)
      : results;

  return filtered.slice(0, 20);
}
