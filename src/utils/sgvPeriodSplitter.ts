/**
 * Pedagogical Multi-Period PPCT Splitter for Official SGV Lesson Units
 *
 * Chia 1 bài học nhiều tiết trong Sách Giáo Viên (VD: bài 3 tiết, 4 tiết, 5 tiết, 6 tiết...)
 * thành lộ trình từng tiết học cụ thể (Tiết 1/N ... Tiết N/N) theo đúng PPCT và nguyên tắc sư phạm GDTC:
 *  - Mỗi tiết chỉ dạy 1–2 nội dung động tác mới (không đổ dồn cả bài vào 1 tiết).
 *  - Đan xen 1 tiết học mới + 1 tiết ôn tập củng cố (hoặc tối đa 2 tiết liên tiếp có động tác mới)
 *    kèm ôn tập các động tác đã học ở tiết trước.
 *  - Tiết cuối cùng dành cho ôn tập phối hợp tổng hợp toàn bài & đánh giá theo TT27.
 *  - Áp dụng tiến trình phân hóa đồng bộ cho cả 4 hoạt động:
 *    1. Mở đầu & Trò chơi khởi động
 *    2. Kiến thức mới / Ôn tập kỹ thuật
 *    3. Luyện tập (3.1 Đồng loạt, 3.2 Tổ/nhóm & Trình diễn, 3.3 Cặp đôi sửa sai) & 3.4 Trò chơi vận động
 *    4. Vận dụng & Hồi tĩnh
 */

import {
  SgvLessonUnit,
  SgvMovementSpec,
  SgvGameSpec,
  findOfficialSgvLesson,
  formatSgvWarmupGameLine,
  formatSgvPracticeGameContent
} from '../data/sgvOfficialData';
import { defaultAllPpctData, getStoredPpctData } from '../data/defaultPpctData';
import { PpctItem } from '../types/gdtc';
import {
  inferPedagogicalPurpose,
  sanitizeColumn1Content,
  sanitizeColumn3Teacher,
  sanitizeColumn4Student,
  buildBalancedGdpt2018TeacherText,
  buildBalancedGdpt2018StudentText
} from './columnSeparationSanitizer';

export type SgvPeriodPhaseType =
  | 'intro'
  | 'new_and_review'
  | 'review_consolidate'
  | 'synthesis_assessment';

export interface SgvPeriodPpctSlot {
  week: number;
  period: number;
  lessonTitle: string;
}

export interface SgvPeriodSlice {
  unitId: string;
  periodIndex: number; // 1-based index within the SGV unit (1..totalPeriods)
  totalPeriods: number;
  ppctSlot?: SgvPeriodPpctSlot;
  phaseType: SgvPeriodPhaseType;
  phaseShortLabel: string; // e.g. "Học mới" | "Ôn cũ + Học mới" | "Ôn tập củng cố" | "Ôn tổng hợp & Đánh giá"
  phaseLabel: string; // e.g. "Tiết 2/6 · Ôn tập củng cố"
  newMovements: SgvMovementSpec[];
  reviewMovements: SgvMovementSpec[];
  /** Movements to prioritize when matching SGK illustrations for Column 1 */
  visualTargetMovements: SgvMovementSpec[];
  /** Concise readable name of the movements practiced in this period */
  focusMovementSummary: string;
  /** Row 1: Mở đầu & Trò chơi khởi động */
  warmup: {
    contentCol1: string;
    gvCol3: string;
    hsCol4: string;
    note: string;
  };
  /** Row 2: Kiến thức mới / Ôn tập kỹ thuật */
  knowledge: {
    headingCol1: string;
    stepsCol1: string;
    contentCol1: string;
    gvCol3: string;
    hsCol4: string;
  };
  /** Rows 3, 4, 5: Luyện tập (3.1, 3.2, 3.3) */
  practice: {
    row31Content: string;
    row31Gv: string;
    row31Hs: string;
    row32Content: string;
    row32Gv: string;
    row32Hs: string;
    row33Content: string;
    row33Gv: string;
    row33Hs: string;
    summaryNote: string;
  };
  /** Row 6: 3.4 Trò chơi vận động */
  practiceGame: {
    contentCol1: string;
    gvCol3: string;
    hsCol4: string;
    note: string;
  };
  /** Row 7: 3.5 Bài tập phát triển thể lực (chia theo tiết PPCT đồng bộ SGV) */
  fitness: SgvFitnessPeriodSlice;
  /** Row 8: 4. Vận dụng & Hồi tĩnh */
  application: {
    contentCol1: string;
    gvCol3: string;
    hsCol4: string;
    note: string;
  };
}

export interface SgvFitnessPeriodSlice {
  periodIndex: number;
  totalPeriods: number;
  source: 'official-sgv' | 'kntt-grade-bank';
  phaseType: SgvPeriodPhaseType;
  phaseActionLabel: string;
  newExercises: string[];
  reviewExercises: string[];
  contentCol1: string;
  lvdCol2: string;
  gvCol3: string;
  hsCol4: string;
  note: string;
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

export function getPpctSlotsForSgvLesson(sgvLesson: SgvLessonUnit): SgvPeriodPpctSlot[] {
  const allPpct = getSafePpctList();
  const gradePpct = allPpct.filter((p) => Number(p.grade) === Number(sgvLesson.grade));
  const slots: SgvPeriodPpctSlot[] = [];

  for (const item of gradePpct) {
    const matched = findOfficialSgvLesson(item.grade, item.lessonTitle, item.topic);
    if (matched && matched.id === sgvLesson.id) {
      slots.push({
        week: item.week,
        period: item.period,
        lessonTitle: item.lessonTitle
      });
    }
  }

  return slots.sort((a, b) => a.period - b.period || a.week - b.week);
}

/** Strips leading numbering like "2.1.1. " for clean inline prose references */
function cleanMovementShortName(name: string): string {
  return (name || '')
    .replace(/^\s*\d+(?:\.\d+)*\.?\s*/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function joinMovementNames(list: SgvMovementSpec[]): string {
  return list.map((m) => cleanMovementShortName(m.name)).filter(Boolean).join(', ');
}

function isCombinedSynthesisMovement(m: SgvMovementSpec, totalMovements: number): boolean {
  if (totalMovements < 3) return false;
  return /phối hợp|tổng hợp|liên hoàn|cả bài/i.test(m.name || '');
}

/** Formats verbatim SGV steps for a specific subset of movements (NO fabrication). */
export function formatSgvMovementSubsetVerbatim(movements: SgvMovementSpec[]): string {
  if (!movements || movements.length === 0) return '';
  return movements
    .map((m) => {
      const lines: string[] = [`* ${m.name}:`];
      if (m.ttcb) lines.push(`- TTCB: ${m.ttcb}`);
      if (m.command) lines.push(`- ${m.command}`);
      const execLines = (m.execution || '')
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean)
        .map((l) => (l.startsWith('-') ? l : `- ${l}`));
      lines.push(...execLines);
      return lines.join('\n');
    })
    .join('\n');
}

/** Concise review list for movements on a review/consolidation period (NO repeated technique details). */
function formatSgvMovementReviewRecap(movements: SgvMovementSpec[]): string {
  if (!movements || movements.length === 0) return '';
  const names = joinMovementNames(movements);
  return names ? `* Ôn tập: ${names}.` : '';
}

function trimSentencesConcise(text: string = '', maxSentences: number = 2, maxChars: number = 220): string {
  const cleaned = (text || '').replace(/\s+/g, ' ').trim();
  if (!cleaned) return '';
  const sentences = cleaned.split(/(?<=[.!?])\s+/).filter(Boolean);
  let out = sentences.slice(0, maxSentences).join(' ').trim();
  if (out.length > maxChars) {
    out = out.slice(0, maxChars).replace(/[,;:\s]+\S*$/, '').trim() + '…';
  }
  return out;
}

function formatCompactWarmupGame(game: SgvGameSpec, phaseType: SgvPeriodPhaseType, periodIndex: number, totalPeriods: number): string {
  // Tiết ôn tập / tập luyện (tiết 2 trở đi): KHÔNG mô tả lại chi tiết cách chơi, luật chơi
  if (periodIndex > 1) {
    const modeCue =
      phaseType === 'synthesis_assessment'
        ? 'Chơi thi đua khởi động giữa các tổ (cách chơi, luật chơi như tiết 1).'
        : 'Chơi ôn luyện, nâng tốc độ phản xạ và bảo đảm an toàn (cách chơi, luật chơi như tiết 1).';
    return sanitizeColumn1Content(
      `1.3. Trò chơi bổ trợ khởi động: "${game.name}"${totalPeriods > 1 ? ` (Tiết ${periodIndex}/${totalPeriods})` : ''}:\n- ${modeCue}`
    );
  }

  const purposeText = game.purpose || inferPedagogicalPurpose(game.name, 'warmup_game');
  const shortRules = trimSentencesConcise(game.rules || '', 2, 190);
  const lines: string[] = [
    `1.3. Trò chơi bổ trợ khởi động: "${game.name}"${totalPeriods > 1 ? ` (Tiết ${periodIndex}/${totalPeriods})` : ''}:`,
    `- Mục đích: ${purposeText}`
  ];
  if (shortRules) lines.push(`- Cách chơi: ${shortRules}`);
  if (game.fouls) lines.push(`- Luật chơi: ${trimSentencesConcise(game.fouls, 1, 130)}`);
  return sanitizeColumn1Content(lines.join('\n'));
}

function formatCompactPracticeGame(
  game: SgvGameSpec,
  phaseType: SgvPeriodPhaseType,
  periodIndex: number,
  totalPeriods: number
): string {
  // Tiết ôn tập / tập luyện (tiết 2 trở đi): KHÔNG mô tả lại chi tiết chuẩn bị, cách chơi, luật chơi
  if (periodIndex > 1) {
    const modeCue =
      phaseType === 'synthesis_assessment'
        ? 'Tổ chức chơi thi đấu tổng kết giữa các tổ (chuẩn bị, cách chơi, luật chơi như tiết 1).'
        : 'Chơi ôn luyện, thi đua nâng nhịp độ và giữ an toàn (chuẩn bị, cách chơi, luật chơi như tiết 1).';
    return sanitizeColumn1Content(
      `3.4. Trò chơi vận động: "${game.name}"${totalPeriods > 1 ? ` (Tiết ${periodIndex}/${totalPeriods})` : ''}:\n- ${modeCue}`
    );
  }

  const purposeText = game.purpose || inferPedagogicalPurpose(game.name, 'practice_game');
  const shortPrep = trimSentencesConcise(game.preparation || '', 1, 130);
  const shortRules = trimSentencesConcise(game.rules || '', 2, 220);
  const lines: string[] = [
    `3.4. Trò chơi vận động: "${game.name}"${totalPeriods > 1 ? ` (Tiết ${periodIndex}/${totalPeriods})` : ''}:`,
    `- Mục đích: ${purposeText}`
  ];
  if (shortPrep) lines.push(`- Chuẩn bị: ${shortPrep}`);
  if (shortRules) lines.push(`- Cách chơi: ${shortRules}`);
  if (game.fouls) lines.push(`- Luật chơi: ${trimSentencesConcise(game.fouls, 1, 140)}`);
  return sanitizeColumn1Content(lines.join('\n'));
}

type FitnessDomainKey = 'doi_hinh' | 'bai_the_duc' | 'tu_the_knvd' | 'bong_ro' | 'boi' | 'on_tap';

/**
 * Age-calibrated GDPT 2018 KNTT Fitness Development exercises by Grade (1–5) & PE domain.
 * Used as official fallback for Grades 2 & 4 (where SGV PDFs aren't uploaded yet) and Review/Assessment weeks.
 * For Grades 1, 3, 5 lessons present in SGV, verbatim `sgvLesson.fitnessExercises` ALWAYS takes precedence!
 */
const GRADE_TOPIC_FITNESS_BANK: Record<1 | 2 | 3 | 4 | 5, Record<FitnessDomainKey, string[]>> = {
  1: {
    doi_hinh: [
      'Bài tập 1: Giậm chân tại chỗ, hai tay vung tự nhiên 10 – 15 lần, lặp lại 2 lần (nghỉ 1 phút).',
      'Bài tập 2: Chạy bước nhỏ tại chỗ đánh tay tự nhiên 10 – 15 lần, lặp lại 2 lần (nghỉ 1 phút).',
      'Bài tập 3: Chạy con thoi cự li 4 × 5 m, lặp lại 2 lần (nghỉ 1 phút).'
    ],
    bai_the_duc: [
      'Bài tập 1: Đứng lên ngồi xuống, hai tay duỗi thẳng vung tự nhiên 10 – 15 lần × 2 lần (nghỉ 1 phút).',
      'Bài tập 2: Bật cao tại chỗ, hai tay chống hông 5 – 10 lần × 2 lần (nghỉ 1 phút).',
      'Bài tập 3: Chạy tại chỗ đánh gót chân ra sau, đánh tay tự nhiên 10 – 15 lần × 2 lần (nghỉ 1 phút).'
    ],
    tu_the_knvd: [
      'Bài tập 1: Chạy lăng gót sau 10 – 15 lần × 2 lần; sau mỗi lần đi lại hít thở sâu 1 phút.',
      'Bài tập 2: Bật nhảy chụm chân di chuyển 10 m × 2 lần (nghỉ 1 phút).',
      'Bài tập 3: Đi bộ thể thao 10 m sau đó chạy nhanh về vị trí ban đầu × 2 lần (nghỉ 1 phút).'
    ],
    bong_ro: [
      'Bài tập 1: Đứng nhún gót (kiễng – hạ gót), hai tay chống hông 10 – 15 lần × 2 lần (nghỉ 1 phút).',
      'Bài tập 2: Chạy xuất phát cao 10 m × 2 lần (nghỉ 1 phút).',
      'Bài tập 3: Chạy tại chỗ nâng cao đùi 10 – 15 lần × 2 lần (nghỉ 1 phút).'
    ],
    boi: [
      'Bài tập 1: Bật cao tại chỗ, hai tay vung tự nhiên 10 – 15 lần × 2 lần (nghỉ 1 phút).',
      'Bài tập 2: Tại chỗ bật chụm chân và bật tách chân 10 – 15 lần × 2 lần (nghỉ 1 phút).',
      'Bài tập 3: Chạy xuất phát cao 15 – 20 m × 2 lần (nghỉ 1 phút).'
    ],
    on_tap: [
      'Bài tập 1: Giậm chân kết hợp chạy bước nhỏ tại chỗ 15 lần × 2 lần (nghỉ 1 phút).',
      'Bài tập 2: Đứng lên ngồi xuống vung tay tự nhiên 10 lần × 2 lần (nghỉ 1 phút).',
      'Bài tập 3: Đi bộ nhanh 10 m chuyển sang chạy nhẹ về đích × 2 lần (nghỉ 1 phút).'
    ]
  },
  2: {
    doi_hinh: [
      'Bài tập 1: Chạy bước nhỏ tại chỗ kết hợp đánh tay tự nhiên 15 – 20 lần × 2 lần (nghỉ 1 phút).',
      'Bài tập 2: Bật nhảy chụm – tách chân tại chỗ 10 – 15 lần × 2 lần (nghỉ 1 phút).',
      'Bài tập 3: Chạy con thoi cự li 2 × 5 m, lặp lại 2 lần; đi lại hít thở sâu 1 phút.'
    ],
    bai_the_duc: [
      'Bài tập 1: Đứng lên ngồi xuống, hai tay đưa ra trước 10 – 15 lần × 2 lần (nghỉ 1 phút).',
      'Bài tập 2: Bật cao tại chỗ hai tay chống hông 10 – 12 lần × 2 lần (nghỉ 1 phút).',
      'Bài tập 3: Chạy nâng cao đùi tại chỗ đánh tay tự nhiên 15 – 20 lần × 2 lần (nghỉ 1 phút).'
    ],
    tu_the_knvd: [
      'Bài tập 1: Đi nhanh 10 m chuyển sang chạy tăng tốc 10 m × 2 lần (nghỉ 1 phút).',
      'Bài tập 2: Bật cóc cự li 6 – 8 m (hoặc bật nhảy chụm chân 10 lần) × 2 lần (nghỉ 1 phút).',
      'Bài tập 3: Nhảy lò cò 8 – 10 m (đổi chân giữa quãng) × 2 lần (nghỉ 1 phút).'
    ],
    bong_ro: [
      'Bài tập 1: Chạy xuất phát cao 10 – 12 m × 2 lần (nghỉ 1 phút).',
      'Bài tập 2: Di chuyển bước trượt ngang qua lại cự li 4 – 5 m × 2 lần (nghỉ 1 phút).',
      'Bài tập 3: Bật nhảy tại chỗ vung tay với cao 8 – 10 lần × 2 lần (nghỉ 1 phút).'
    ],
    boi: [
      'Bài tập 1: Nằm sấp trên thảm/ghế mô phỏng đập chân thẳng gối 15 – 20 lần × 2 lần (nghỉ 1 phút).',
      'Bài tập 2: Đứng lên ngồi xuống kết hợp hít thở đều 10 – 15 lần × 2 lần (nghỉ 1 phút).',
      'Bài tập 3: Bật chụm – tách chân tại chỗ 12 – 15 lần × 2 lần (nghỉ 1 phút).'
    ],
    on_tap: [
      'Bài tập 1: Chạy bước nhỏ tại chỗ 15 – 20 lần × 2 lần (nghỉ 1 phút).',
      'Bài tập 2: Đứng lên ngồi xuống vung tay tự nhiên 10 – 12 lần × 2 lần (nghỉ 1 phút).',
      'Bài tập 3: Chạy con thoi 2 × 5 m nhẹ nhàng × 2 lần (nghỉ 1 phút).'
    ]
  },
  3: {
    doi_hinh: [
      'Bài tập 1: Chạy bước nhỏ tại chỗ, đánh tay tự nhiên 20 – 25 lần × 2 lần (nghỉ 1 phút).',
      'Bài tập 2: Bật cao tại chỗ, hai tay chống hông 15 – 20 lần × 2 lần (nghỉ 1 phút).',
      'Bài tập 3: Chạy con thoi 2 × 10 m × 2 lần (nghỉ 1 phút).'
    ],
    bai_the_duc: [
      'Bài tập 1: Đá lăng trước, hai tay chống hông 20 – 25 lần × 2 lần (nghỉ 1 phút).',
      'Bài tập 2: Bật cao tại chỗ, hai tay chống hông 20 – 25 lần × 2 lần (nghỉ 1 phút).',
      'Bài tập 3: Chạy bước nhỏ tại chỗ, đánh tay tự nhiên 20 – 25 lần × 2 lần (nghỉ 1 phút).'
    ],
    tu_the_knvd: [
      'Bài tập 1: Đi nhanh chuyển sang chạy 10 – 15 m × 2 lần (nghỉ 1 phút).',
      'Bài tập 2: Hai tay chống hông ngồi xuống, đứng lên 10 lần × 2 lần (nghỉ 1 phút).',
      'Bài tập 3: Chạy lăng gót sau di chuyển khoảng 10 m × 2 lần (nghỉ 1 phút).'
    ],
    bong_ro: [
      'Bài tập 1: Chạy con thoi 2 × 10 m × 2 lần (nghỉ 1 phút).',
      'Bài tập 2: Di chuyển ngang 5 × 5 m × 2 lần (nghỉ 1 phút).',
      'Bài tập 3: Tại chỗ bật nhảy chụm – tách chân 15 – 20 lần × 2 lần (nghỉ 1 phút).'
    ],
    boi: [
      'Bài tập 1: Bật nhảy chụm chân di chuyển 12 – 15 m × 2 lần (nghỉ 1 phút).',
      'Bài tập 2: Nâng cao đùi 5 nhịp rồi chạy nhanh 10 m × 2 lần (nghỉ 1 phút).',
      'Bài tập 3: Đứng lên ngồi xuống 10 – 15 lần × 2 lần (nghỉ 1 phút).'
    ],
    on_tap: [
      'Bài tập 1: Chạy bước nhỏ tại chỗ 20 lần × 2 lần (nghỉ 1 phút).',
      'Bài tập 2: Đứng lên ngồi xuống tay chống hông 12 – 15 lần × 2 lần (nghỉ 1 phút).',
      'Bài tập 3: Chạy nhẹ quanh sân kết hợp hít thở đều 1 phút.'
    ]
  },
  4: {
    doi_hinh: [
      'Bài tập 1: Chạy nâng cao đùi tại chỗ kết hợp đánh tay 20 – 25 lần × 2 lần (nghỉ 45 giây).',
      'Bài tập 2: Chạy con thoi 2 × 10 m × 2 lần (nghỉ 1 phút).',
      'Bài tập 3: Di chuyển bước trượt ngang 5 m qua lại 2 lượt × 2 lần (nghỉ 1 phút).'
    ],
    bai_the_duc: [
      'Bài tập 1: Bật cao tại chỗ vung tay (hoặc bật chụm – tách chân) 15 – 20 lần × 2 lần (nghỉ 45 giây).',
      'Bài tập 2: Đứng lên ngồi xuống liên tục 15 – 20 lần × 2 lần (nghỉ 1 phút).',
      'Bài tập 3: Chạy gót chạm mông tại chỗ 20 giây × 2 lần (nghỉ 45 giây).'
    ],
    tu_the_knvd: [
      'Bài tập 1: Nằm sấp chống hai tay giữ tư thế thẳng thân 20 – 30 giây × 2 lần (nghỉ 1 phút).',
      'Bài tập 2: Chạy dích dắc 15 – 20 m qua cọc tiêu × 2 lần (nghỉ 1 phút).',
      'Bài tập 3: Nhảy dây chụm hai chân liên tục 30 – 45 giây (hoặc bật đổi chân 20 lần) × 2 lần (nghỉ 1 phút).'
    ],
    bong_ro: [
      'Bài tập 1: Chạy đổi hướng nhanh 15 m × 2 lần (nghỉ 1 phút).',
      'Bài tập 2: Nằm ngửa gập bụng liên tục 12 – 15 lần × 2 lần (nghỉ 1 phút).',
      'Bài tập 3: Bật nhảy tiến – lùi qua vạch kẻ liên tục 15 lần × 2 lần (nghỉ 45 giây).'
    ],
    boi: [
      'Bài tập 1: Nằm sấp trên cạn đập chân trườn sấp 25 giây × 2 lần (nghỉ 45 giây).',
      'Bài tập 2: Chống đẩy nghiêng/thẳng phù hợp sức 8 – 10 lần × 2 lần (nghỉ 1 phút).',
      'Bài tập 3: Chạy xuất phát cao 20 m × 2 lần (nghỉ 1 phút).'
    ],
    on_tap: [
      'Bài tập 1: Chạy nâng cao đùi tại chỗ 20 lần × 2 lần (nghỉ 45 giây).',
      'Bài tập 2: Đứng lên ngồi xuống đúng kỹ thuật 15 lần × 2 lần (nghỉ 1 phút).',
      'Bài tập 3: Nhảy dây nhẹ 30 giây (hoặc chạy thả lỏng quanh sân) × 2 lần.'
    ]
  },
  5: {
    doi_hinh: [
      'Bài tập 1: Chạy tại chỗ nâng cao đùi 25 – 30 lần × 2 lần (nghỉ 30 giây).',
      'Bài tập 2: Chạy bước nhỏ tại chỗ kết hợp bật cao 25 – 30 lần × 2 lần (nghỉ 30 giây).',
      'Bài tập 3: Nhảy lò cò 10 m (đổi chân) × 2 lần (nghỉ 1 phút).'
    ],
    bai_the_duc: [
      'Bài tập 1: Tại chỗ bật chùng gối tách và chụm chân 20 – 25 lần × 2 lần (nghỉ 45 giây).',
      'Bài tập 2: Chạy tại chỗ gót chạm mông 20 giây × 2 lần (nghỉ 45 giây).',
      'Bài tập 3: Ngồi xuống đứng lên 25 – 30 lần × 2 lần (nghỉ 1 phút).'
    ],
    tu_the_knvd: [
      'Bài tập 1: Nằm sấp chống tay giữ tư thế hoặc chống đẩy tuỳ sức 8 – 10 lần × 2 lần (nghỉ 1 phút).',
      'Bài tập 2: Chạy địa hình tự nhiên quanh sân (2 – 3 phút nhẹ nhàng).',
      'Bài tập 3: Nhảy dây qua từng chân/chụm chân 1 phút × 2 lần (nghỉ 1 phút).'
    ],
    bong_ro: [
      'Bài tập 1: Chạy dích dắc 20 m × 2 lần (nghỉ 1 phút).',
      'Bài tập 2: Nằm ngửa gập bụng 15 lần × 2 lần (nghỉ 1 phút).',
      'Bài tập 3: Bật nhảy tiến lùi qua vật cản thấp 20 giây × 2 lần (nghỉ 1 phút).'
    ],
    boi: [
      'Bài tập 1: Nằm sấp trên cạn đập chân trườn sấp 30 giây × 2 lần (nghỉ 1 phút).',
      'Bài tập 2: Chống đẩy tư thế nghiêng/thẳng 10 lần × 2 lần (nghỉ 1 phút).',
      'Bài tập 3: Đứng lên ngồi xuống 20 lần × 2 lần (nghỉ 1 phút).'
    ],
    on_tap: [
      'Bài tập 1: Chạy bước nhỏ kết hợp nâng cao đùi tại chỗ 25 lần × 2 lần (nghỉ 30 giây).',
      'Bài tập 2: Ngồi xuống đứng lên 20 lần × 2 lần (nghỉ 1 phút).',
      'Bài tập 3: Chạy bền nhẹ quanh sân kết hợp điều hòa nhịp thở.'
    ]
  }
};

function detectFitnessDomain(title: string = '', topic: string = ''): FitnessDomainKey {
  const combined = `${title} ${topic}`.toLowerCase();
  const topicLower = (topic || '').toLowerCase();
  if (/kiểm tra|đánh giá|tổng kết|tiêu chuẩn rèn luyện|ôn tập/i.test(combined)) return 'on_tap';
  if (/\bbơi\b|trong nước|trườn sấp|thành bể|đáy bể|lặn|nhịn thở/i.test(combined)) return 'boi';
  if (/bóng rổ|dẫn bóng|ném rổ|chuyền bóng|làm quen với bóng|bổ trợ với bóng/i.test(combined)) return 'bong_ro';
  if (/chủ đề\s*3\b|tư thế\s*(?:và\s*k[ĩỹ]\s*năng\s*)?vận động cơ bản|k[ĩỹ]\s*năng\s*vận động cơ bản/i.test(topicLower)) return 'tu_the_knvd';
  if (/bài tập thể dục|bài thể dục|vươn thở|vặn mình|điều hoà|điều hòa|với gậy|với vòng/i.test(combined)) return 'bai_the_duc';
  if (/đội hình|đội ngũ|hàng dọc|hàng ngang|vòng tròn|đứng nghiêm|đứng nghỉ|đi đều|quay các hướng/i.test(combined)) return 'doi_hinh';
  return 'tu_the_knvd';
}

function getGradeFallbackFitnessExercises(grade: number, title: string = '', topic: string = ''): string[] {
  const g = Math.min(5, Math.max(1, Math.round(grade || 1))) as 1 | 2 | 3 | 4 | 5;
  const domain = detectFitnessDomain(title, topic);
  return GRADE_TOPIC_FITNESS_BANK[g][domain] || GRADE_TOPIC_FITNESS_BANK[g].on_tap;
}

/**
 * Distributes `exercises` (typically 2–3 SGV fitness exercises) across `totalPeriods` using
 * the EXACT same PPCT principle as movements:
 * - Each period focuses on 1 new fitness exercise (interleaved with 1 review/consolidation period
 *   when `F <= N - 1`, max 2 consecutive new-exercise periods).
 * - Final period `N` performs synthesis/combined fitness (or final exercise + wrap-up).
 */
function distributeFitnessAcrossPeriods(
  exercises: string[],
  totalPeriods: number
): Array<{ newExercises: string[]; reviewExercises: string[] }> {
  const N = Math.max(1, totalPeriods);
  const list = (exercises || []).map((x) => x.trim()).filter(Boolean);
  const F = list.length;
  const buckets: string[][] = Array.from({ length: N }, () => []);

  if (F === 0) {
    return buckets.map(() => ({ newExercises: [], reviewExercises: [] }));
  }

  if (N === 1) {
    buckets[0] = list.slice(0, 2);
  } else if (F === 1) {
    buckets[0] = [list[0]];
  } else if (F <= N - 1) {
    list.forEach((ex, idx) => {
      const slot = Math.min(N - 2, Math.floor((idx * N) / F));
      buckets[slot].push(ex);
    });
  } else if (F === N) {
    list.forEach((ex, idx) => {
      buckets[idx].push(ex);
    });
  } else {
    // F > N (e.g. 3 exercises across 2 periods -> T1 gets 1–2, T2 gets remainder)
    let cursor = 0;
    for (let s = 0; s < N; s++) {
      const remItems = F - cursor;
      const remSlots = N - s;
      const take = Math.ceil(remItems / remSlots);
      buckets[s] = list.slice(cursor, cursor + take);
      cursor += take;
    }
  }

  const cumulative: string[] = [];
  return buckets.map((newEx) => {
    const revEx = [...cumulative];
    cumulative.push(...newEx);
    return {
      newExercises: newEx,
      reviewExercises: revEx
    };
  });
}

function buildFitnessSliceForPeriod(params: {
  grade: number;
  periodIndex: number;
  totalPeriods: number;
  source: 'official-sgv' | 'kntt-grade-bank';
  sgvPages?: string;
  newExercises: string[];
  reviewExercises: string[];
  allExercises: string[];
  isAssessment?: boolean;
}): SgvFitnessPeriodSlice {
  const {
    grade,
    periodIndex,
    totalPeriods,
    source,
    sgvPages,
    newExercises,
    reviewExercises,
    allExercises,
    isAssessment
  } = params;

  const sourceTag =
    source === 'official-sgv'
      ? `SGV Lớp ${grade}${sgvPages ? `, ${sgvPages}` : ''}`
      : `Chuẩn KNTT Lớp ${grade}`;

  if (isAssessment) {
    const lightEx =
      allExercises[0] ||
      'Đi bộ nhẹ nhàng kết hợp đánh tay tự nhiên và hít thở sâu (1 – 2 phút).';
    return {
      periodIndex,
      totalPeriods,
      source,
      phaseType: 'synthesis_assessment',
      phaseActionLabel: 'Bổ trợ thể lực nhẹ (Tiết kiểm tra)',
      newExercises: [lightEx],
      reviewExercises: [],
      contentCol1: sanitizeColumn1Content(
        `3.5. Bài tập phát triển thể lực nhẹ (Tiết kiểm tra):\n- ${lightEx}\n- Mục đích: Duy trì độ dẻo dai, hồi phục thể lực nhẹ nhàng và rèn ý thức giữ gìn sức khỏe.`
      ),
      lvdCol2: `1 - 2 lần\nnghỉ 60s`,
      gvCol3: buildBalancedGdpt2018TeacherText('fitness', 'assessment', lightEx, grade),
      hsCol4: buildBalancedGdpt2018StudentText('fitness', 'assessment', lightEx, grade),
      note: `Bổ trợ thể lực nhẹ phù hợp sức khỏe sau kiểm tra.`
    };
  }

  let phaseType: SgvPeriodPhaseType;
  let phaseActionLabel: string;
  if (periodIndex === 1) {
    phaseType = 'intro';
    phaseActionLabel = 'Làm quen bài tập thể lực mới';
  } else if (periodIndex === totalPeriods) {
    phaseType = 'synthesis_assessment';
    phaseActionLabel =
      newExercises.length > 0 ? 'Bài tập mới + Tổng hợp thể lực' : 'Phối hợp tổng hợp thể lực';
  } else if (newExercises.length > 0) {
    phaseType = 'new_and_review';
    phaseActionLabel = 'Ôn cũ + Bài tập thể lực mới';
  } else {
    phaseType = 'review_consolidate';
    phaseActionLabel = 'Ôn tập & Nâng dần lượng vận động';
  }

  const label = `Tiết ${periodIndex}/${totalPeriods}`;
  const lastReviewed = reviewExercises[reviewExercises.length - 1] || allExercises[0] || '';
  const lvdCol2 = grade <= 2 ? `2 lần\nnghỉ 60s` : `2 lần\nnghỉ 45-60s`;

  if (phaseType === 'intro') {
    const primaryLines = newExercises.map((e) => `- ${e}`).join('\n');
    const shortName = (newExercises[0] || '').slice(0, 95);
    const introContent = sanitizeColumn1Content(
      `3.5. Bài tập phát triển thể lực (${label} · Làm quen — ${sourceTag}):\n${primaryLines}`
    );
    return {
      periodIndex,
      totalPeriods,
      source,
      phaseType,
      phaseActionLabel,
      newExercises,
      reviewExercises,
      contentCol1: introContent,
      lvdCol2,
      gvCol3: buildBalancedGdpt2018TeacherText('fitness', 'intro', introContent, grade),
      hsCol4: buildBalancedGdpt2018StudentText('fitness', 'intro', introContent, grade),
      note: `Làm quen: ${shortName}${shortName.length >= 95 ? '…' : ''}`
    };
  }

  if (phaseType === 'new_and_review') {
    const primaryLines = newExercises.map((e) => `- Mới: ${e}`).join('\n');
    const reviewHint = lastReviewed
      ? `\n- Ôn nhanh: ${lastReviewed.replace(/^Bài tập \d+:\s*/i, '')} (1 lần nhẹ).`
      : '';
    const shortName = (newExercises[0] || '').slice(0, 90);
    const nrContent = sanitizeColumn1Content(
      `3.5. Bài tập phát triển thể lực (${label} · Ôn cũ + Mới — ${sourceTag}):\n${primaryLines}${reviewHint}`
    );
    return {
      periodIndex,
      totalPeriods,
      source,
      phaseType,
      phaseActionLabel,
      newExercises,
      reviewExercises,
      contentCol1: nrContent,
      lvdCol2,
      gvCol3: buildBalancedGdpt2018TeacherText('fitness', 'new_and_review', nrContent, grade),
      hsCol4: buildBalancedGdpt2018StudentText('fitness', 'new_and_review', nrContent, grade),
      note: `Mới: ${shortName}${shortName.length >= 90 ? '…' : ''}`
    };
  }

  if (phaseType === 'review_consolidate') {
    const targetEx = lastReviewed || allExercises[0] || '';
    const shortName = targetEx.slice(0, 90);
    const rcContent = sanitizeColumn1Content(
      `3.5. Bài tập phát triển thể lực (${label} · Ôn củng cố — ${sourceTag}):\n- ${targetEx}`
    );
    return {
      periodIndex,
      totalPeriods,
      source,
      phaseType,
      phaseActionLabel,
      newExercises: [],
      reviewExercises: targetEx ? [targetEx] : [],
      contentCol1: rcContent,
      lvdCol2,
      gvCol3: buildBalancedGdpt2018TeacherText('fitness', 'review_consolidate', rcContent, grade),
      hsCol4: buildBalancedGdpt2018StudentText('fitness', 'review_consolidate', rcContent, grade),
      note: `Ôn củng cố: ${shortName}${shortName.length >= 90 ? '…' : ''}`
    };
  }

  // synthesis_assessment (Final period N/N)
  const finalLines =
    newExercises.length > 0
      ? `${newExercises.map((e) => `- ${e}`).join('\n')}\n- Phối hợp thêm 1 bài tập thể lực đã học ở tiết trước.`
      : `${allExercises.slice(0, 2).map((e) => `- ${e}`).join('\n')}`;
  const shortSummary =
    newExercises.length > 0
      ? `${newExercises[0].slice(0, 80)} + tổng hợp`
      : `Phối hợp ${Math.min(2, allExercises.length)} bài tập thể lực cuối bài`;
  const synContent = sanitizeColumn1Content(
    `3.5. Bài tập phát triển thể lực (${label} · Tổng hợp — ${sourceTag}):\n${finalLines}`
  );

  return {
    periodIndex,
    totalPeriods,
    source,
    phaseType,
    phaseActionLabel,
    newExercises,
    reviewExercises: allExercises,
    contentCol1: synContent,
    lvdCol2,
    gvCol3: buildBalancedGdpt2018TeacherText('fitness', 'synthesis_assessment', synContent, grade),
    hsCol4: buildBalancedGdpt2018StudentText('fitness', 'synthesis_assessment', synContent, grade),
    note: shortSummary
  };
}

/**
 * Splits `applicationGuide` cleanly into natural sentences so middle vs final periods don't repeat walls of text.
 */
function extractApplicationSnippet(guide: string): string {
  const cleaned = (guide || '')
    .replace(/\s+/g, ' ')
    .replace(/^[-•*+]+\s*/, '')
    .replace(/^(?:GV|Giáo viên)\s+hướng dẫn\s+(?:HS|học sinh)?\s*làm\s+/i, 'Thực hành ')
    .trim();
  if (!cleaned) return '';
  if (cleaned.length <= 180) return cleaned;
  const sentences = cleaned.split(/(?<=[.!?])\s+/).filter(Boolean);
  if (sentences.length <= 2) return cleaned;
  return sentences.slice(0, 2).join(' ');
}

/**
 * Core deterministic distribution of `movements` across `1..totalPeriods` slots:
 * - Guarantees 1–2 new movements per teaching slot whenever possible (never dumps all movements into Tiết 1).
 * - When `M <= N - 1`: spreads movements via `Math.floor((i * N) / M)` across `0 .. N-2`,
 *   naturally interleaving 1 học mới + 1 ôn tập (or max 2 consecutive new-movement periods)
 *   and reserving the final period `N` for Ôn tổng hợp & Đánh giá.
 * - When the last movement is a `Bài tập phối hợp` synthesis exercise (e.g. G1 Đầu cổ `2.1.9` in 3 periods):
 *   reserves that synthesis exercise for the final period `N`, and splits preceding elementary movements
 *   cleanly across periods `1 .. N-1`.
 */
function distributeMovementsAcrossPeriods(
  movements: SgvMovementSpec[],
  totalPeriods: number
): Array<{ newMovements: SgvMovementSpec[]; reviewMovements: SgvMovementSpec[] }> {
  const N = Math.max(1, totalPeriods);
  const M = movements.length;
  const buckets: SgvMovementSpec[][] = Array.from({ length: N }, () => []);

  if (M === 0) {
    return buckets.map(() => ({ newMovements: [], reviewMovements: [] }));
  }

  if (N === 1) {
    buckets[0] = [...movements];
  } else if (M === 1) {
    // 1 core skill taught in Tiết 1, then progressively consolidated & assessed across Tiết 2..N
    buckets[0] = [movements[0]];
  } else if (M <= N - 1) {
    // Spread 1 movement per intro slot across 0..N-2, leaving slot N-1 for synthesis & assessment
    const lastIsSynthesis = isCombinedSynthesisMovement(movements[M - 1], M);
    if (lastIsSynthesis && M >= 3 && N >= 4) {
      // Spread base movements across 0..N-3, put synthesis movement at N-2, keep N-1 for full synthesis/assessment
      const base = movements.slice(0, M - 1);
      const baseSlots = N - 2;
      base.forEach((mv, idx) => {
        const slot = Math.min(baseSlots - 1, Math.floor((idx * baseSlots) / base.length));
        buckets[slot].push(mv);
      });
      buckets[N - 2].push(movements[M - 1]);
    } else {
      movements.forEach((mv, idx) => {
        const slot = Math.min(N - 2, Math.floor((idx * N) / M));
        buckets[slot].push(mv);
      });
    }
  } else if (M === N) {
    // Exactly 1 new movement per period (reviewing all prior movements in Tiết 2..N)
    movements.forEach((mv, idx) => {
      buckets[idx].push(mv);
    });
  } else {
    // M > N: e.g., 3 movements in 2 periods (2 + 1), or 9 movements in 3 periods (4 + 4 + 1 synthesis)
    const lastIsSynthesis = isCombinedSynthesisMovement(movements[M - 1], M);
    if (lastIsSynthesis) {
      const base = movements.slice(0, M - 1);
      const teachingSlots = N - 1;
      let cursor = 0;
      for (let s = 0; s < teachingSlots; s++) {
        const remainingItems = base.length - cursor;
        const remainingSlots = teachingSlots - s;
        const take = Math.ceil(remainingItems / remainingSlots);
        buckets[s] = base.slice(cursor, cursor + take);
        cursor += take;
      }
      buckets[N - 1] = [movements[M - 1]];
    } else {
      let cursor = 0;
      for (let s = 0; s < N; s++) {
        const remainingItems = M - cursor;
        const remainingSlots = N - s;
        const take = Math.ceil(remainingItems / remainingSlots);
        buckets[s] = movements.slice(cursor, cursor + take);
        cursor += take;
      }
    }
  }

  const cumulative: SgvMovementSpec[] = [];
  return buckets.map((newMvs) => {
    const reviewMvs = [...cumulative];
    cumulative.push(...newMvs);
    return {
      newMovements: newMvs,
      reviewMovements: reviewMvs
    };
  });
}

/**
 * Builds the complete period-by-period roadmap (Tiết 1/N .. Tiết N/N) for an SGV lesson unit.
 */
export function buildSgvUnitPeriodPlan(sgvLesson: SgvLessonUnit): SgvPeriodSlice[] {
  const ppctSlots = getPpctSlotsForSgvLesson(sgvLesson);
  const totalPeriods = Math.max(1, ppctSlots.length > 0 ? ppctSlots.length : sgvLesson.periods || 1);
  const movements = sgvLesson.movements || [];
  const distributed = distributeMovementsAcrossPeriods(movements, totalPeriods);

  const warmupExerciseLine = sgvLesson.warmupExercises
    ? `- ${sgvLesson.warmupExercises}`
    : '- Xoay kỹ các khớp cổ tay, cổ chân, vai, hông, gối; ép dọc, ép ngang.';
  const wGame = sgvLesson.warmupGame;
  const pGame = sgvLesson.practiceGame;
  const rawFitnessList =
    sgvLesson.fitnessExercises && sgvLesson.fitnessExercises.length > 0
      ? sgvLesson.fitnessExercises
      : getGradeFallbackFitnessExercises(sgvLesson.grade, sgvLesson.title, sgvLesson.topic);
  const fitnessSource: 'official-sgv' | 'kntt-grade-bank' =
    sgvLesson.fitnessExercises && sgvLesson.fitnessExercises.length > 0
      ? 'official-sgv'
      : 'kntt-grade-bank';
  const distributedFitness = distributeFitnessAcrossPeriods(rawFitnessList, totalPeriods);
  const lessonShortTitle = sgvLesson.title.replace(/^Bài\s*\d+\s*[:.\-]?\s*/i, '').trim() || sgvLesson.title;

  let reviewOrdinalCounter = 0;

  return distributed.map((bucket, idx) => {
    const periodIndex = idx + 1;
    const ppctSlot = ppctSlots[idx];
    const { newMovements, reviewMovements } = bucket;

    let phaseType: SgvPeriodPhaseType;
    let phaseShortLabel: string;
    let reviewStage: 1 | 2 | 3 = 1;
    if (periodIndex === 1) {
      phaseType = 'intro';
      phaseShortLabel = 'Học mới';
    } else if (periodIndex === totalPeriods) {
      phaseType = 'synthesis_assessment';
      phaseShortLabel =
        newMovements.length > 0 ? 'Học mới + Ôn tổng hợp & Đánh giá' : 'Ôn tổng hợp & Đánh giá';
    } else if (newMovements.length > 0) {
      phaseType = 'new_and_review';
      phaseShortLabel = 'Ôn cũ + Học mới';
    } else {
      phaseType = 'review_consolidate';
      reviewOrdinalCounter += 1;
      reviewStage = ((reviewOrdinalCounter - 1) % 3 + 1) as 1 | 2 | 3;
      phaseShortLabel =
        reviewStage === 1
          ? 'Ôn củng cố · Chuẩn hóa kỹ thuật'
          : reviewStage === 2
          ? 'Ôn củng cố · Ghép nối & Nâng nhịp'
          : 'Ôn nâng cao · Trình diễn & Tự đánh giá';
    }

    const phaseLabel = `Tiết ${periodIndex}/${totalPeriods} · ${phaseShortLabel}`;
    const compactJoin = (list: SgvMovementSpec[]): string =>
      list
        .map((m, i) => {
          const clean = (m.name || '').replace(/^\d+\.\d+(?:\.\d+)?\.?\s*/, '').trim();
          return i > 0 ? clean.replace(/^Động tác\s+/i, '') : clean;
        })
        .filter(Boolean)
        .join(', ');
    const newNames = compactJoin(newMovements);
    const reviewNames = compactJoin(reviewMovements);
    const allSoFarNames = compactJoin([...reviewMovements, ...newMovements]) || lessonShortTitle;
    const focusMovementSummary =
      newNames && reviewNames
        ? `${newNames} (ôn ${reviewNames})`
        : newNames || reviewNames || lessonShortTitle;

    const visualTargetMovements =
      newMovements.length > 0
        ? newMovements
        : reviewMovements.length > 0
        ? reviewMovements
        : movements;

    // ------------------------------------------------------------------------
    // 1. MỞ ĐẦU & TRÒ CHƠI BỔ TRỢ KHỞI ĐỘNG
    // ------------------------------------------------------------------------
    const wGameBlock = wGame?.name
      ? formatCompactWarmupGame(wGame, phaseType, periodIndex, totalPeriods)
      : '';
    const warmupContentCol1 = sanitizeColumn1Content(
      wGameBlock
        ? `1. HOẠT ĐỘNG MỞ ĐẦU\n1.1. Nhận lớp:\n- Mục tiêu, nội dung và yêu cầu ${phaseLabel}: ${focusMovementSummary}.\n1.2. Khởi động:\n${warmupExerciseLine}\n- Mục đích: Làm nóng cơ thể, tăng độ linh hoạt khớp, phòng tránh chấn thương.\n${wGameBlock}`
        : `1. HOẠT ĐỘNG MỞ ĐẦU\n1.1. Nhận lớp:\n- Mục tiêu, nội dung và yêu cầu ${phaseLabel}: ${focusMovementSummary}.\n1.2. Khởi động:\n${warmupExerciseLine}\n- Mục đích: Làm nóng cơ thể, tăng độ linh hoạt khớp, phòng tránh chấn thương.`
    );

    let warmupNote = 'Khởi động xoay các khớp theo SGV.';
    if (wGame?.name) {
      if (phaseType === 'intro') {
        warmupNote = `Làm quen luật & chơi thử "${wGame.name}".`;
      } else if (phaseType === 'synthesis_assessment') {
        warmupNote = `Thi đua khởi động sôi nổi "${wGame.name}".`;
      } else {
        warmupNote = `Nhắc nhanh luật & tăng tốc độ phản xạ "${wGame.name}".`;
      }
    }

    const warmupGvCol3 = buildBalancedGdpt2018TeacherText('opening', phaseType, warmupContentCol1, sgvLesson.grade, sgvLesson.topic);
    const warmupHsCol4 = buildBalancedGdpt2018StudentText('opening', phaseType, warmupContentCol1, sgvLesson.grade, sgvLesson.topic);

    // ------------------------------------------------------------------------
    // 2. KIẾN THỨC MỚI / ÔN TẬP KỸ THUẬT (CỘT 1 CHỈ GỒM TÊN, KỸ THUẬT & MỤC ĐÍCH)
    // ------------------------------------------------------------------------
    let knowledgeSectionTitle = '2. HOẠT ĐỘNG HÌNH THÀNH KIẾN THỨC MỚI';
    let knowledgeHeading = `2.1. Khám phá & Học mới động tác (${phaseLabel}):`;
    let stepsCol1 = '';

    if (phaseType === 'intro') {
      knowledgeHeading = `2.1. Khám phá & Học mới động tác (${phaseLabel}):`;
      stepsCol1 = `${formatSgvMovementSubsetVerbatim(newMovements)}`;
    } else if (phaseType === 'new_and_review') {
      knowledgeHeading = `2.1. Ôn tập nội dung cũ & Học mới (${phaseLabel}):`;
      const reviewBrief = `* Ôn tập nhanh (tiết trước): ${reviewNames}.`;
      const newVerbatim = formatSgvMovementSubsetVerbatim(newMovements);
      stepsCol1 = `${reviewBrief}\n${newVerbatim}`;
    } else if (phaseType === 'review_consolidate') {
      knowledgeSectionTitle = '2. HOẠT ĐỘNG ÔN TẬP & CỦNG CỐ KỸ THUẬT';
      knowledgeHeading = `2.1. Ôn tập & Củng cố (${phaseLabel}):`;
      const focusCue =
        reviewStage === 1
          ? 'Chuẩn hóa tư thế, biên độ và sửa lỗi sai thường gặp (không mô tả lại chi tiết kỹ thuật).'
          : reviewStage === 2
          ? 'Ghép nối liên hoàn các động tác đã học, giữ đều nhịp điệu và chuyển nhịp mượt.'
          : 'Nâng độ thuần thục, dứt khoát khi thực hiện toàn bài và tự đánh giá chéo.';
      stepsCol1 = `${formatSgvMovementReviewRecap(reviewMovements)}\n- Trọng tâm: ${focusCue}`;
    } else {
      if (newMovements.length > 0) {
        knowledgeHeading = `2.1. Học mới & Ôn tập phối hợp tổng hợp (${phaseLabel}):`;
        const reviewLine = reviewNames ? `* Ôn tập nhanh: ${reviewNames}.\n` : '';
        stepsCol1 = `${reviewLine}${formatSgvMovementSubsetVerbatim(newMovements)}`;
      } else {
        knowledgeSectionTitle = '2. HOẠT ĐỘNG ÔN TẬP & CỦNG CỐ KỸ THUẬT';
        knowledgeHeading = `2.1. Ôn tập tổng hợp & Tiêu chí đánh giá (${phaseLabel}):`;
        stepsCol1 = `${formatSgvMovementReviewRecap(reviewMovements)}\n- Trọng tâm: Phối hợp liên hoàn toàn bài (${lessonShortTitle}), đều nhịp, đúng kỹ thuật và đánh giá theo tiêu chí.`;
      }
    }

    const knowledgeContentCol1 = sanitizeColumn1Content(
      `${knowledgeSectionTitle}\n${knowledgeHeading}\n${stepsCol1}`
    );
    const knowledgeGvLines = [buildBalancedGdpt2018TeacherText('knowledge', phaseType, knowledgeContentCol1, sgvLesson.grade, sgvLesson.topic)];
    const knowledgeHsLines = [buildBalancedGdpt2018StudentText('knowledge', phaseType, knowledgeContentCol1, sgvLesson.grade, sgvLesson.topic)];

    // ------------------------------------------------------------------------
    // 3. HOẠT ĐỘNG LUYỆN TẬP (3.1 Đồng loạt, 3.2 Tổ/nhóm & Trình diễn, 3.3 Cặp đôi)
    // ------------------------------------------------------------------------
    let row31Content = '';
    let row32Content = '';
    let row33Content = '';
    let practiceSummaryNote = '';

    if (phaseType === 'intro') {
      practiceSummaryNote = `Tập chậm nắm kỹ thuật ${newNames || lessonShortTitle} (đồng loạt → tổ/nhóm → cặp đôi).`;
      row31Content = `3. HOẠT ĐỘNG LUYỆN TẬP\n3.1. Luyện tập đồng loạt (${phaseLabel}):\n- Tập chậm ${newNames || lessonShortTitle}, đúng TTCB và biên độ.`;
      row32Content = `3.2. Luyện tập theo tổ, nhóm & Trình diễn:\n- Tập nhóm ${newNames || lessonShortTitle} và trình diễn động tác mới.`;
      row33Content = `3.3. Luyện tập cặp đôi & cá nhân:\n- Tập cặp đôi ${newNames || lessonShortTitle}, kiểm tra chéo TTCB và hướng động tác.`;
    } else if (phaseType === 'new_and_review') {
      practiceSummaryNote = `Ôn nhanh ${reviewNames} + luyện thuần thục ${newNames} và ghép liên hoàn.`;
      row31Content = `3. HOẠT ĐỘNG LUYỆN TẬP\n3.1. Luyện tập đồng loạt (${phaseLabel}):\n- Ôn nhanh ${reviewNames}, tập ${newNames} và ghép liên hoàn.`;
      row32Content = `3.2. Luyện tập theo tổ, nhóm & Trình diễn:\n- Tập nhóm ${reviewNames}, ${newNames} và trình diễn thi đua.`;
      row33Content = `3.3. Luyện tập cặp đôi & cá nhân:\n- Kiểm tra chéo ${newNames} và nhịp chuyển nối từ ${reviewNames}.`;
    } else if (phaseType === 'review_consolidate') {
      if (reviewStage === 1) {
        practiceSummaryNote = `Ôn củng cố ${reviewNames}, chuẩn hóa tư thế – biên độ và sửa lỗi gốc.`;
        row31Content = `3. HOẠT ĐỘNG LUYỆN TẬP\n3.1. Luyện tập đồng loạt (${phaseLabel}):\n- Ôn chậm chuẩn hóa TTCB, biên độ ${reviewNames}, sửa lỗi phổ biến.`;
        row32Content = `3.2. Luyện tập theo tổ, nhóm & Sửa lỗi (${phaseLabel}):\n- Tập nhóm ${reviewNames}, sửa lỗi từng động tác và hỗ trợ bạn.`;
        row33Content = `3.3. Luyện tập cặp đôi & cá nhân (${phaseLabel}):\n- Kiểm tra chéo tư thế ${reviewNames}, tự phát hiện và sửa lỗi ngay.`;
      } else if (reviewStage === 2) {
        practiceSummaryNote = `Ghép nối liên hoàn ${reviewNames}, nâng nhịp điệu đều đẹp theo tổ.`;
        row31Content = `3. HOẠT ĐỘNG LUYỆN TẬP\n3.1. Luyện tập đồng loạt (${phaseLabel}):\n- Ghép liên hoàn ${reviewNames} đều nhịp, chuyển tiếp mượt.`;
        row32Content = `3.2. Luyện tập theo tổ, nhóm & Nhịp điệu (${phaseLabel}):\n- Tổ tự quản tập ghép ${reviewNames}, thi đua đồng đều giữa các tổ.`;
        row33Content = `3.3. Luyện tập cặp đôi & cá nhân (${phaseLabel}):\n- Luân phiên ghép liên hoàn ${reviewNames}, góp ý nhịp chuyển.`;
      } else {
        practiceSummaryNote = `Nâng độ thuần thục ${reviewNames}, trình diễn thi đua và tự đánh giá chéo.`;
        row31Content = `3. HOẠT ĐỘNG LUYỆN TẬP\n3.1. Luyện tập đồng loạt (${phaseLabel}):\n- Thực hiện thuần thục, dứt khoát ${reviewNames} ở tốc độ chuẩn.`;
        row32Content = `3.2. Luyện tập theo tổ, nhóm & Đánh giá chéo (${phaseLabel}):\n- Hoàn thiện ${reviewNames}, trình diễn thi đua và nhận xét theo tiêu chí.`;
        row33Content = `3.3. Luyện tập cặp đôi & cá nhân (${phaseLabel}):\n- Tự đối chiếu mức đạt được (CHT – HT – HTT) với ${reviewNames}.`;
      }
    } else {
      practiceSummaryNote = `Ghép liên hoàn toàn bài ${allSoFarNames}, trình diễn tổng kết & đánh giá TT27.`;
      row31Content = `3. HOẠT ĐỘNG LUYỆN TẬP\n3.1. Luyện tập đồng loạt (${phaseLabel}):\n- Ghép liên hoàn toàn bài (${allSoFarNames}) đúng nhịp điệu, kỹ thuật.`;
      row32Content = `3.2. Luyện tập theo tổ, nhóm & Trình diễn:\n- Hoàn thiện phối hợp ${allSoFarNames} và trình diễn tổng kết.`;
      row33Content = `3.3. Luyện tập cặp đôi & cá nhân:\n- Hoàn thiện kỹ thuật cuối bài (${allSoFarNames}) theo tiêu chí TT27.`;
    }

    const row31Gv = buildBalancedGdpt2018TeacherText('practice_31', phaseType, row31Content, sgvLesson.grade, sgvLesson.topic);
    const row31Hs = buildBalancedGdpt2018StudentText('practice_31', phaseType, row31Content, sgvLesson.grade, sgvLesson.topic);
    const row32Gv = buildBalancedGdpt2018TeacherText('practice_32', phaseType, row32Content, sgvLesson.grade, sgvLesson.topic);
    const row32Hs = buildBalancedGdpt2018StudentText('practice_32', phaseType, row32Content, sgvLesson.grade, sgvLesson.topic);
    const row33Gv = buildBalancedGdpt2018TeacherText('practice_33', phaseType, row33Content, sgvLesson.grade, sgvLesson.topic);
    const row33Hs = buildBalancedGdpt2018StudentText('practice_33', phaseType, row33Content, sgvLesson.grade, sgvLesson.topic);

    // ------------------------------------------------------------------------
    // 4. TRÒ CHƠI VẬN ĐỘNG (3.4)
    // ------------------------------------------------------------------------
    let pgContent = '';
    let pgGv = '';
    let pgHs = '';
    let pgNote = '';

    if (pGame?.name) {
      pgContent = formatCompactPracticeGame(pGame, phaseType, periodIndex, totalPeriods);
      pgGv = buildBalancedGdpt2018TeacherText('practice_game', phaseType, pgContent, sgvLesson.grade, sgvLesson.topic);
      pgHs = buildBalancedGdpt2018StudentText('practice_game', phaseType, pgContent, sgvLesson.grade, sgvLesson.topic);
      if (phaseType === 'intro') {
        pgNote = `Phổ biến luật, làm mẫu, chơi thử & làm quen "${pGame.name}".`;
      } else if (phaseType === 'synthesis_assessment') {
        pgNote = `Thi đấu tổng kết tính điểm "${pGame.name}".`;
      } else {
        pgNote = `Nhắc lỗi phạm quy & thi đấu nâng nhịp độ "${pGame.name}".`;
      }
    } else {
      pgNote = 'Không có trò chơi vận động riêng trong SGV cho bài này.';
    }

    // ------------------------------------------------------------------------
    // 4.5. BÀI TẬP PHÁT TRIỂN THỂ LỰC (3.5 — CHIA THEO TIẾT PPCT ĐỒNG BỘ SGV)
    // ------------------------------------------------------------------------
    const fitBucket = distributedFitness[idx] || { newExercises: [], reviewExercises: [] };
    const fitnessSlice = buildFitnessSliceForPeriod({
      grade: sgvLesson.grade,
      periodIndex,
      totalPeriods,
      source: fitnessSource,
      sgvPages: sgvLesson.sgvPages,
      newExercises: fitBucket.newExercises,
      reviewExercises: fitBucket.reviewExercises,
      allExercises: rawFitnessList
    });

    // ------------------------------------------------------------------------
    // 5. HOẠT ĐỘNG VẬN DỤNG & HỒI TĨNH (4)
    // ------------------------------------------------------------------------
    const fullAppGuide = (sgvLesson.applicationGuide || '').trim();
    const shortAppSnippet = extractApplicationSnippet(fullAppGuide);

    let appContentCol1 = '';
    let appNote = '';

    if (phaseType === 'intro') {
      appNote = `Vận dụng SGK cho ${newNames || lessonShortTitle}.`;
      appContentCol1 = `4. HOẠT ĐỘNG VẬN DỤNG & HỒI TĨNH\n4.1. Hồi tĩnh: Thả lỏng toàn thân, hít thở sâu.\n4.2. Vận dụng (${phaseLabel}): ${shortAppSnippet || `Nhận biết tư thế đúng ${newNames || lessonShortTitle} qua tranh SGK và vận dụng tự tập hằng ngày.`}\n4.3. Nhận xét & Xuống lớp.`;
    } else if (phaseType === 'new_and_review') {
      appNote = `Vận dụng ${newNames || focusMovementSummary} vào sinh hoạt hằng ngày.`;
      appContentCol1 = `4. HOẠT ĐỘNG VẬN DỤNG & HỒI TĨNH\n4.1. Hồi tĩnh: Thả lỏng toàn thân, hít thở sâu.\n4.2. Vận dụng (${phaseLabel}): Vận dụng ${newNames || focusMovementSummary} vào tự tập hằng ngày (như hướng dẫn tiết 1).\n4.3. Nhận xét & Xuống lớp.`;
    } else if (phaseType === 'synthesis_assessment' && periodIndex === 1) {
      appNote = `Hoàn thành bài tập vận dụng SGV & đánh giá cuối bài theo TT27.`;
      appContentCol1 = `4. HOẠT ĐỘNG VẬN DỤNG & HỒI TĨNH\n4.1. Hồi tĩnh: Thả lỏng toàn thân, hít thở sâu.\n4.2. Vận dụng (${phaseLabel}): ${shortAppSnippet || `Tập ${lessonShortTitle} buổi sáng và sinh hoạt hằng ngày.`}\n4.3. Nhận xét & Xuống lớp.`;
    } else {
      // Tiết ôn tập / tập luyện / tổng hợp từ tiết 2 trở đi: viết ngắn gọn, không mô tả lặp lại chi tiết vận dụng
      appNote = `Tiếp tục vận dụng ${focusMovementSummary} hằng ngày.`;
      appContentCol1 = `4. HOẠT ĐỘNG VẬN DỤNG & HỒI TĨNH\n4.1. Hồi tĩnh: Thả lỏng toàn thân, hít thở sâu.\n4.2. Vận dụng (${phaseLabel}): Tiếp tục vận dụng ${focusMovementSummary} vào tự tập hằng ngày và sinh hoạt tập thể.\n4.3. Nhận xét & Xuống lớp.`;
    }

    const appGvCol3 = buildBalancedGdpt2018TeacherText('application', phaseType, appContentCol1, sgvLesson.grade, sgvLesson.topic);
    const appHsCol4 = buildBalancedGdpt2018StudentText('application', phaseType, appContentCol1, sgvLesson.grade, sgvLesson.topic);

    return {
      unitId: sgvLesson.id,
      periodIndex,
      totalPeriods,
      ppctSlot,
      phaseType,
      phaseShortLabel,
      phaseLabel,
      newMovements,
      reviewMovements,
      visualTargetMovements,
      focusMovementSummary,
      warmup: {
        contentCol1: sanitizeColumn1Content(warmupContentCol1),
        gvCol3: sanitizeColumn3Teacher(warmupGvCol3),
        hsCol4: sanitizeColumn4Student(warmupHsCol4),
        note: warmupNote
      },
      knowledge: {
        headingCol1: knowledgeHeading,
        stepsCol1: sanitizeColumn1Content(stepsCol1),
        contentCol1: knowledgeContentCol1,
        gvCol3: sanitizeColumn3Teacher(knowledgeGvLines.join('\n')),
        hsCol4: sanitizeColumn4Student(knowledgeHsLines.join('\n'))
      },
      practice: {
        row31Content: sanitizeColumn1Content(row31Content),
        row31Gv: sanitizeColumn3Teacher(row31Gv),
        row31Hs: sanitizeColumn4Student(row31Hs),
        row32Content: sanitizeColumn1Content(row32Content),
        row32Gv: sanitizeColumn3Teacher(row32Gv),
        row32Hs: sanitizeColumn4Student(row32Hs),
        row33Content: sanitizeColumn1Content(row33Content),
        row33Gv: sanitizeColumn3Teacher(row33Gv),
        row33Hs: sanitizeColumn4Student(row33Hs),
        summaryNote: practiceSummaryNote
      },
      practiceGame: {
        contentCol1: sanitizeColumn1Content(pgContent),
        gvCol3: sanitizeColumn3Teacher(pgGv),
        hsCol4: sanitizeColumn4Student(pgHs),
        note: pgNote
      },
      fitness: fitnessSlice,
      application: {
        contentCol1: sanitizeColumn1Content(appContentCol1),
        gvCol3: sanitizeColumn3Teacher(appGvCol3),
        hsCol4: sanitizeColumn4Student(appHsCol4),
        note: appNote
      }
    };
  });
}

/**
 * Resolves which 1-based period index (`1..totalPeriods`) within an SGV lesson unit
 * corresponds to the given PPCT period, week, or period title (e.g. "(Tiết 2)").
 */
export function resolvePeriodIndexWithinSgvUnit(
  sgvLesson: SgvLessonUnit,
  opts?: {
    ppctPeriod?: number;
    week?: number;
    title?: string;
    explicitUnitPeriodIndex?: number;
  }
): number {
  const ppctSlots = getPpctSlotsForSgvLesson(sgvLesson);
  const totalPeriods = Math.max(1, ppctSlots.length > 0 ? ppctSlots.length : sgvLesson.periods || 1);

  if (
    typeof opts?.explicitUnitPeriodIndex === 'number' &&
    Number.isFinite(opts.explicitUnitPeriodIndex) &&
    opts.explicitUnitPeriodIndex >= 1
  ) {
    return Math.min(totalPeriods, Math.max(1, Math.round(opts.explicitUnitPeriodIndex)));
  }

  // 1. Exact PPCT period match (most reliable — distinguishes Tiết 25 vs Tiết 26 in the same week!)
  if (typeof opts?.ppctPeriod === 'number' && ppctSlots.length > 0) {
    const exactIdx = ppctSlots.findIndex((s) => s.period === opts.ppctPeriod);
    if (exactIdx >= 0) return exactIdx + 1;
  }

  // 2. Explicit "(Tiết X)" or "Tiết X" inside title (if within 1..totalPeriods)
  if (opts?.title) {
    const m = opts.title.match(/(?:\(|[-–·,]\s*)?tiết\s*(\d+)\s*\)?/i);
    if (m) {
      const parsed = Number(m[1]);
      if (parsed >= 1 && parsed <= totalPeriods) {
        return parsed;
      }
    }
  }

  // 3. Fallback: match by PPCT week (returns first period of that week in this unit)
  if (typeof opts?.week === 'number' && ppctSlots.length > 0) {
    const weekIdx = ppctSlots.findIndex((s) => s.week === opts.week);
    if (weekIdx >= 0) return weekIdx + 1;
  }

  return 1;
}

/**
 * Returns the exact pedagogical period slice (Tiết k/N) for a specific lesson plan slot.
 */
export function getSgvPeriodSlice(
  sgvLesson: SgvLessonUnit,
  opts?: {
    ppctPeriod?: number;
    week?: number;
    title?: string;
    explicitUnitPeriodIndex?: number;
  }
): SgvPeriodSlice {
  const plan = buildSgvUnitPeriodPlan(sgvLesson);
  const idx = resolvePeriodIndexWithinSgvUnit(sgvLesson, opts);
  return plan[Math.min(plan.length - 1, Math.max(0, idx - 1))];
}

function normalizeBaseLessonKey(title: string = ''): string {
  return (title || '')
    .toLowerCase()
    .replace(/\(\s*tiết\s*\d+\s*\)/gi, '')
    .replace(/[-–·,]\s*tiết\s*\d+/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Resolves the exact PPCT-divided Fitness Development slice (`3.5. Bài tập phát triển thể lực`)
 * for ANY grade (1–5) and ANY week/period:
 * - Grades 1, 3, 5 (and uploaded SGV PDFs): 100% verbatim SGV `fitnessExercises`, divided by exact PPCT period `k/N`.
 * - Grades 2, 4 & Review/Assessment lessons: automatically detects the unit's total periods in PPCT (`N`)
 *   and exact slot (`k/N`), then divides the age-calibrated KNTT fitness exercises with the exact same rule.
 */
export function buildWeeklyFitnessForAnyPlan(opts: {
  grade: number;
  title?: string;
  topic?: string;
  week?: number;
  period?: number;
  sgvLesson?: SgvLessonUnit;
  explicitUnitPeriodIndex?: number;
}): SgvFitnessPeriodSlice {
  const { grade, title = '', topic = '', week, period, explicitUnitPeriodIndex } = opts;
  const isAssessment = /kiểm tra|đánh giá|tổng kết|xếp loại|tiêu chuẩn rèn luyện/i.test(title);
  const matchedSgv = opts.sgvLesson || (!isAssessment ? findOfficialSgvLesson(grade, title, topic) : undefined);

  if (matchedSgv && !isAssessment) {
    const slice = getSgvPeriodSlice(matchedSgv, {
      ppctPeriod: period,
      week,
      title,
      explicitUnitPeriodIndex
    });
    return slice.fitness;
  }

  // Fallback for Grades 2, 4 or Review / Assessment weeks: detect exact PPCT unit length & slot
  const allPpct = getSafePpctList().filter((p) => Number(p.grade) === Number(grade));
  let resolvedBaseKey = normalizeBaseLessonKey(title);
  let resolvedTopic = topic;

  if ((!resolvedBaseKey || !resolvedTopic) && typeof period === 'number') {
    const exactPpct = allPpct.find((p) => p.period === period);
    if (exactPpct) {
      if (!resolvedBaseKey) resolvedBaseKey = normalizeBaseLessonKey(exactPpct.lessonTitle);
      if (!resolvedTopic) resolvedTopic = exactPpct.topic;
    }
  }

  const unitSlots = resolvedBaseKey
    ? allPpct
        .filter((p) => normalizeBaseLessonKey(p.lessonTitle) === resolvedBaseKey)
        .sort((a, b) => a.period - b.period)
    : [];

  const totalPeriods = Math.max(1, unitSlots.length || 2);
  let periodIndex = 1;
  if (typeof explicitUnitPeriodIndex === 'number' && explicitUnitPeriodIndex >= 1) {
    periodIndex = Math.min(totalPeriods, Math.round(explicitUnitPeriodIndex));
  } else if (typeof period === 'number' && unitSlots.length > 0) {
    const idx = unitSlots.findIndex((s) => s.period === period);
    if (idx >= 0) periodIndex = idx + 1;
  } else {
    const m = title.match(/(?:\(|[-–·,]\s*)?tiết\s*(\d+)\s*\)?/i);
    if (m) {
      const parsed = Number(m[1]);
      if (parsed >= 1 && parsed <= totalPeriods) periodIndex = parsed;
    } else if (typeof period === 'number') {
      periodIndex = period % 2 === 0 ? Math.min(totalPeriods, 2) : 1;
    }
  }

  const bankExercises = getGradeFallbackFitnessExercises(grade, title, resolvedTopic);
  // Vary starting exercise deterministically per unit (anchored to first period of the unit)
  // so all periods within the same unit share a consistent 1..N sequence, while consecutive units vary.
  const unitAnchor = unitSlots[0]?.period ?? (typeof week === 'number' ? week : 1);
  const unitOffset = bankExercises.length > 1 ? Math.floor(Math.max(0, unitAnchor - 1) / 4) % bankExercises.length : 0;
  const rawRotated =
    unitOffset > 0
      ? [...bankExercises.slice(unitOffset), ...bankExercises.slice(0, unitOffset)]
      : bankExercises;
  const rotatedExercises = rawRotated.map((ex, idx) => {
    const body = ex.replace(/^Bài tập\s*\d+\s*:\s*/i, '').trim();
    return `Bài tập ${idx + 1}: ${body}`;
  });

  const distributed = distributeFitnessAcrossPeriods(rotatedExercises, totalPeriods);
  const bucket = distributed[Math.min(distributed.length - 1, Math.max(0, periodIndex - 1))] || {
    newExercises: rotatedExercises.slice(0, 1),
    reviewExercises: []
  };

  return buildFitnessSliceForPeriod({
    grade,
    periodIndex,
    totalPeriods,
    source: 'kntt-grade-bank',
    newExercises: bucket.newExercises,
    reviewExercises: bucket.reviewExercises,
    allExercises: rotatedExercises,
    isAssessment
  });
}
