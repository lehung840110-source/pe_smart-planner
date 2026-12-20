import { GradeLevel, PpctItem } from '../types/gdtc';
import { formatIntegrationForScheduleCell } from './integrationAddressesData';
import {
  NGHIA_HIEP_K1_ROWS,
  NGHIA_HIEP_K3_ROWS,
  NGHIA_HIEP_K5_ROWS,
  NghiaHiepPeriodTuple
} from './nghiaHiepK135Curriculum';

/**
 * KẾ HOẠCH DẠY HỌC MÔN GIÁO DỤC THỂ CHẤT ĐÃ TÍCH HỢP (NĂM HỌC 2026 – 2027)
 * Trường Tiểu học & THCS Nghĩa Hiệp – Tổ GDTC – NT
 *
 * - Khối 1, Khối 3, Khối 5: Đồng bộ 100% từng tuần (Tuần 1 – 35), từng tiết (Tiết 1 – 70),
 *   tên chủ đề, tên bài học và nội dung tích hợp (NLS/AI theo TT 02/2025/TT-BGDĐT,
 *   GDQPAN, ATGT, KNS, BVMT) từ 3 file KHGD chính thức năm học 2026 – 2027.
 * - Khối 2, Khối 4: Chuẩn phân phối chương trình GDPT 2018 (Kết nối tri thức – 70 tiết/khối).
 */

export const OFFICIAL_PPCT_SOURCE_LABEL =
  'Kế hoạch dạy học GDTC tích hợp 2026 – 2027 (TH & THCS Nghĩa Hiệp · Khối 1, 3, 5)';

export const OFFICIAL_GENERAL_KNOWLEDGE_NOTE =
  'Kiến thức chung về GDTC (Vệ sinh sân tập, vệ sinh cá nhân; chuẩn bị đồ dùng, dụng cụ tập luyện; dinh dưỡng trong tập luyện): Được hướng dẫn lồng ghép tích hợp xuyên suốt vào tất cả các giờ học một cách phù hợp (NLS & AI theo TT 02/2025/TT-BGDĐT, GDQPAN, ATGT, KNS, BVMT và phòng chống tai nạn thương tích).';

export const DEFAULT_GENERAL_PERIOD_INTEGRATION =
  'An toàn tập luyện, giữ vệ sinh sân bãi.';

const EQ_BASIC = 'SGK, Tranh ảnh, còi, dụng cụ TL';

function buildExactPpctList(
  grade: GradeLevel,
  rows: NghiaHiepPeriodTuple[],
  defaultEquipment: string
): PpctItem[] {
  return rows.map(([period, topic, lessonTitle, integrationNotes, equipment]) => {
    const week = Math.ceil(period / 2);
    return {
      id: `ppct_k${grade}_p${period}`,
      grade,
      week,
      period,
      topic,
      lessonTitle,
      integrationNotes: integrationNotes.trim(),
      equipment: equipment || defaultEquipment
    };
  });
}

// ============================================================================
// 1. KHỐI LỚP 1 — KẾ HOẠCH DẠY HỌC MÔN GDTC LỚP 1 (NĂM HỌC 2026 – 2027 · 70 TIẾT)
// ============================================================================
export const defaultGrade1Ppct: PpctItem[] = buildExactPpctList(1, NGHIA_HIEP_K1_ROWS, EQ_BASIC);

// ============================================================================
// 2. KHỐI LỚP 3 — KẾ HOẠCH GIÁO DỤC MÔN GDTC LỚP 3 (NĂM HỌC 2026 – 2027 · 70 TIẾT)
// ============================================================================
export const defaultGrade3Ppct: PpctItem[] = buildExactPpctList(3, NGHIA_HIEP_K3_ROWS, EQ_BASIC);

// ============================================================================
// 3. KHỐI LỚP 5 — KẾ HOẠCH GIÁO DỤC MÔN GDTC LỚP 5 (NĂM HỌC 2026 – 2027 · 70 TIẾT)
// ============================================================================
export const defaultGrade5Ppct: PpctItem[] = buildExactPpctList(5, NGHIA_HIEP_K5_ROWS, EQ_BASIC);

// ============================================================================
// Helper for Grades 2 & 4 (kept intact from GDPT 2018 Kết nối tri thức)
// ============================================================================
function createPpctRange(
  grade: GradeLevel,
  startWeek: number,
  endWeek: number,
  topic: string,
  lessonTitleGen: (period: number, week: number, subPeriod: 1 | 2) => string,
  _legacyIntegrationGen?: (week: number) => string,
  equipment: string = 'SGK, Tranh ảnh, còi, dụng cụ TL'
): PpctItem[] {
  const items: PpctItem[] = [];
  for (let w = startWeek; w <= endWeek; w++) {
    const p1 = (w - 1) * 2 + 1;
    const p2 = (w - 1) * 2 + 2;

    const title1 = lessonTitleGen(p1, w, 1);
    const title2 = lessonTitleGen(p2, w, 2);
    const integ1 = formatIntegrationForScheduleCell(grade, w, p1, title1);
    const integ2 = formatIntegrationForScheduleCell(grade, w, p2, title2);

    items.push({
      id: `ppct_k${grade}_p${p1}`,
      grade,
      week: w,
      period: p1,
      topic,
      lessonTitle: title1,
      integrationNotes: integ1,
      equipment
    });

    items.push({
      id: `ppct_k${grade}_p${p2}`,
      grade,
      week: w,
      period: p2,
      topic,
      lessonTitle: title2,
      integrationNotes: integ2,
      equipment
    });
  }
  return items;
}

// 4. GRADE 2 PPCT (70 Periods, Weeks 1-35) - SGK GDTC Lớp 2 Kết nối tri thức
export const defaultGrade2Ppct: PpctItem[] = [
  ...createPpctRange(2, 1, 2, 'CHỦ ĐỀ 1: ĐỘI HÌNH ĐỘI NGŨ', (p, w, sub) =>
    `Bài 1: Chuyển đội hình hàng dọc thành đội hình vòng tròn và ngược lại (tiết ${sub})`
  ),
  ...createPpctRange(2, 3, 4, 'CHỦ ĐỀ 1: ĐỘI HÌNH ĐỘI NGŨ', (p, w, sub) =>
    `Bài 2: Chuyển đội hình hàng ngang thành đội hình vòng tròn và ngược lại (tiết ${sub})`
  ),
  ...createPpctRange(2, 5, 6, 'CHỦ ĐỀ 1: ĐỘI HÌNH ĐỘI NGŨ', (p, w, sub) =>
    `Bài 3: Giậm chân tại chỗ, đứng lại (tiết ${sub})`
  ),
  ...createPpctRange(2, 7, 8, 'CHỦ ĐỀ 2: BÀI TẬP THỂ DỤC', (p, w, sub) =>
    `Bài 1: Động tác vươn thở, động tác tay (tiết ${sub})`
  ),
  ...createPpctRange(2, 9, 10, 'CHỦ ĐỀ 2: BÀI TẬP THỂ DỤC', (p, w, sub) =>
    `Bài 2: Động tác chân, động tác lườn, động tác bụng (tiết ${sub})`
  ),
  ...createPpctRange(2, 11, 14, 'CHỦ ĐỀ 2: BÀI TẬP THỂ DỤC', (p, w, sub) =>
    `Bài 3: Động tác phối hợp, động tác nhảy, động tác điều hoà (tiết ${sub})`
  ),
  ...createPpctRange(2, 15, 16, 'CHỦ ĐỀ 3: TƯ THẾ VÀ KĨ NĂNG VẬN ĐỘNG CƠ BẢN', (p, w, sub) =>
    `Bài 1: Bài tập di chuyển theo vạch kẻ thẳng (tiết ${sub})`
  ),
  ...createPpctRange(2, 17, 18, 'ĐÁNH GIÁ VÀ TỔNG KẾT HỌC KỲ I', (p, w, sub) =>
    `Kiểm tra, đánh giá bài tập thể dục 8 động tác và di chuyển cơ bản HK I (tiết ${sub})`
  ),
  ...createPpctRange(2, 19, 20, 'CHỦ ĐỀ 3: TƯ THẾ VÀ KĨ NĂNG VẬN ĐỘNG CƠ BẢN', (p, w, sub) =>
    `Bài 2: Bài tập phối hợp di chuyển vòng trái, vòng phải (tiết ${sub})`
  ),
  ...createPpctRange(2, 21, 22, 'CHỦ ĐỀ 3: TƯ THẾ VÀ KĨ NĂNG VẬN ĐỘNG CƠ BẢN', (p, w, sub) =>
    `Bài 3: Bài tập phối hợp di chuyển nhanh dần theo vạch kẻ thẳng (tiết ${sub})`
  ),
  ...createPpctRange(2, 23, 24, 'CHỦ ĐỀ 3: TƯ THẾ VÀ KĨ NĂNG VẬN ĐỘNG CƠ BẢN', (p, w, sub) =>
    `Bài 4: Bài tập phối hợp di chuyển nhanh dần theo vạch kẻ sang trái và sang phải (tiết ${sub})`
  ),
  ...createPpctRange(2, 25, 26, 'CHỦ ĐỀ 3: TƯ THẾ VÀ KĨ NĂNG VẬN ĐỘNG CƠ BẢN', (p, w, sub) =>
    w === 25
      ? `Bài 5: Các động tác quỳ, ngồi cơ bản (tiết ${sub})`
      : `Bài 6: Bài tập phối hợp các tư thế quỳ, ngồi cơ bản (tiết ${sub})`
  ),
  ...createPpctRange(2, 27, 30, 'THỂ THAO TỰ CHỌN: BÓNG RỔ / MÔN BƠI', (p, w, sub) =>
    w <= 28
      ? `Bài 1-2: Động tác di chuyển không bóng & Động tác dẫn bóng (tiết ${sub})`
      : `Bài 3-4: Động tác tung – bắt bóng bằng hai tay & Ném rổ hai tay trước ngực (tiết ${sub})`
  ),
  ...createPpctRange(2, 31, 32, 'THỂ THAO TỰ CHỌN: MÔN BƠI / TRÒ CHƠI VẬN ĐỘNG', (p, w, sub) =>
    `Thực hành kĩ năng làm quen nước / Ôn tập trò chơi vận động phát triển thể lực (tiết ${sub})`
  ),
  ...createPpctRange(2, 33, 35, 'ĐÁNH GIÁ VÀ TỔNG KẾT NĂM HỌC', (p, w, sub) =>
    `Kiểm tra, đánh giá thể lực và năng lực vận động cuối năm học (tiết ${sub})`
  )
];

// 5. GRADE 4 PPCT (70 Periods, Weeks 1-35) - SGK GDTC Lớp 4 Kết nối tri thức
export const defaultGrade4Ppct: PpctItem[] = [
  ...createPpctRange(4, 1, 2, 'CHỦ ĐỀ 1: ĐỘI HÌNH ĐỘI NGŨ', (p, w, sub) =>
    `Bài 1: Đi đều vòng bên phải (tiết ${sub})`
  ),
  ...createPpctRange(4, 3, 4, 'CHỦ ĐỀ 1: ĐỘI HÌNH ĐỘI NGŨ', (p, w, sub) =>
    `Bài 2: Đi đều vòng bên trái (tiết ${sub})`
  ),
  ...createPpctRange(4, 5, 6, 'CHỦ ĐỀ 1: ĐỘI HÌNH ĐỘI NGŨ', (p, w, sub) =>
    `Bài 3: Đi đều vòng sau (tiết ${sub})`
  ),
  ...createPpctRange(
    4,
    7,
    9,
    'CHỦ ĐỀ 2: BÀI TẬP THỂ DỤC VỚI VÒNG',
    (p, w, sub) => `Bài 1: Động tác vươn thở, động tác tay, động tác chân với vòng (tiết ${sub})`,
    undefined,
    'SGK, Vòng thể dục, tranh ảnh, còi, dụng cụ TL'
  ),
  ...createPpctRange(
    4,
    10,
    12,
    'CHỦ ĐỀ 2: BÀI TẬP THỂ DỤC VỚI VÒNG',
    (p, w, sub) => `Bài 2: Động tác lườn, động tác lưng – bụng, động tác toàn thân với vòng (tiết ${sub})`,
    undefined,
    'SGK, Vòng thể dục, tranh ảnh, còi, dụng cụ TL'
  ),
  ...createPpctRange(
    4,
    13,
    14,
    'CHỦ ĐỀ 2: BÀI TẬP THỂ DỤC VỚI VÒNG',
    (p, w, sub) => `Bài 3: Động tác nhảy, động tác điều hoà với vòng (tiết ${sub})`,
    undefined,
    'SGK, Vòng thể dục, tranh ảnh, còi, dụng cụ TL'
  ),
  ...createPpctRange(4, 15, 16, 'CHỦ ĐỀ 3: TƯ THẾ VÀ KĨ NĂNG VẬN ĐỘNG CƠ BẢN', (p, w, sub) =>
    `Bài 1: Bài tập rèn luyện kĩ năng thăng bằng (tiết ${sub})`
  ),
  ...createPpctRange(4, 17, 18, 'ĐÁNH GIÁ VÀ TỔNG KẾT HỌC KỲ I', (p, w, sub) =>
    `Kiểm tra, đánh giá bài thể dục với vòng và kĩ năng thăng bằng HK I (tiết ${sub})`
  ),
  ...createPpctRange(4, 19, 21, 'CHỦ ĐỀ 3: TƯ THẾ VÀ KĨ NĂNG VẬN ĐỘNG CƠ BẢN', (p, w, sub) =>
    `Bài 2: Bài tập rèn luyện kĩ năng bật xa (tiết ${sub})`
  ),
  ...createPpctRange(4, 22, 23, 'CHỦ ĐỀ 3: TƯ THẾ VÀ KĨ NĂNG VẬN ĐỘNG CƠ BẢN', (p, w, sub) =>
    `Bài 3: Bài tập rèn luyện kĩ năng bật cao (tiết ${sub})`
  ),
  ...createPpctRange(
    4,
    24,
    26,
    'CHỦ ĐỀ 3: TƯ THẾ VÀ KĨ NĂNG VẬN ĐỘNG CƠ BẢN',
    (p, w, sub) => `Bài 4: Nhảy dây (tiết ${sub})`,
    undefined,
    'SGK, Dây nhảy cá nhân, vạch kẻ, còi, dụng cụ TL'
  ),
  ...createPpctRange(
    4,
    27,
    30,
    'THỂ THAO TỰ CHỌN: BÓNG RỔ / MÔN BƠI',
    (p, w, sub) =>
      w <= 28
        ? `Bài 1-2: Điều khiển bóng & Tại chỗ dẫn bóng chữ V, vượt chướng ngại vật (tiết ${sub})`
        : `Bài 3-4: Chuyền, bắt bóng bật đất & Ném rổ bằng một tay trên vai (tiết ${sub})`,
    undefined,
    'SGK, Bóng rổ thiếu nhi, cọc tiêu, còi'
  ),
  ...createPpctRange(4, 31, 32, 'THỂ THAO TỰ CHỌN: MÔN BƠI / TRÒ CHƠI VẬN ĐỘNG', (p, w, sub) =>
    `Kĩ thuật chân, tay, phối hợp bơi ếch / Ôn tập trò chơi vận động bóng rổ (tiết ${sub})`
  ),
  ...createPpctRange(4, 33, 35, 'ĐÁNH GIÁ VÀ TỔNG KẾT NĂM HỌC', (p, w, sub) =>
    `Kiểm tra, đánh giá tiêu chuẩn thể lực và năng lực vận động cuối năm (tiết ${sub})`
  )
];

// Combined full dataset (All 5 Elementary Grades: 1, 2, 3, 4, 5)
export const defaultAllPpctData: PpctItem[] = [
  ...defaultGrade1Ppct,
  ...defaultGrade2Ppct,
  ...defaultGrade3Ppct,
  ...defaultGrade4Ppct,
  ...defaultGrade5Ppct
];

// LocalStorage & Schema Version Helpers
const STORAGE_KEY_PPCT = 'gdtc_official_ppct_data';
const STORAGE_KEY_PPCT_VERSION = 'gdtc_official_ppct_schema_version';
export const CURRENT_PPCT_SCHEMA_VERSION = 'nghia_hiep_2026_2027_k135_v2';

export function getStoredPpctData(): PpctItem[] {
  try {
    const storedVersion = localStorage.getItem(STORAGE_KEY_PPCT_VERSION);
    const raw = localStorage.getItem(STORAGE_KEY_PPCT);

    // Auto-migrate to official 2026-2027 Nghĩa Hiệp integrated plan for Grades 1, 3, 5
    if (storedVersion !== CURRENT_PPCT_SCHEMA_VERSION) {
      let upgraded: PpctItem[] = [...defaultAllPpctData];
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length > 0) {
            // Preserve any Grade 2 & Grade 4 entries while replacing Grades 1, 3, 5 with official 2026-2027 plan
            const existingG2 = parsed.filter((item: PpctItem) => Number(item.grade) === 2);
            const existingG4 = parsed.filter((item: PpctItem) => Number(item.grade) === 4);
            upgraded = [
              ...defaultGrade1Ppct,
              ...(existingG2.length === 70 ? existingG2 : defaultGrade2Ppct),
              ...defaultGrade3Ppct,
              ...(existingG4.length === 70 ? existingG4 : defaultGrade4Ppct),
              ...defaultGrade5Ppct
            ];
          }
        } catch {
          upgraded = [...defaultAllPpctData];
        }
      }

      // Clear stale cached weekly schedules & themes generated from the pre-PDF curriculum
      try {
        for (let w = 1; w <= 35; w++) {
          localStorage.removeItem(`gdtc_schedule_w${w}`);
          localStorage.removeItem(`gdtc_themes_w${w}`);
        }
      } catch {
        // ignore storage restrictions
      }

      saveStoredPpctData(upgraded);
      return upgraded;
    }

    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        let needsSave = false;
        let sanitized: PpctItem[] = parsed;

        const hasGrade2 = sanitized.some((item) => Number(item.grade) === 2);
        const hasGrade4 = sanitized.some((item) => Number(item.grade) === 4);
        if (!hasGrade2) {
          sanitized = [...sanitized, ...defaultGrade2Ppct];
          needsSave = true;
        }
        if (!hasGrade4) {
          sanitized = [...sanitized, ...defaultGrade4Ppct];
          needsSave = true;
        }

        if (needsSave) {
          saveStoredPpctData(sanitized);
        }
        return sanitized;
      }
    }
  } catch {
    // ignore corrupt PPCT storage
  }
  return defaultAllPpctData;
}

export function saveStoredPpctData(items: PpctItem[]): void {
  const payload = JSON.stringify(items);
  try {
    localStorage.setItem(STORAGE_KEY_PPCT, payload);
    localStorage.setItem(STORAGE_KEY_PPCT_VERSION, CURRENT_PPCT_SCHEMA_VERSION);
  } catch {
    try {
      localStorage.removeItem('gdtc_user_custom_images');
      localStorage.removeItem('gdtc_inline_images_registry');
      localStorage.setItem(STORAGE_KEY_PPCT, payload);
      localStorage.setItem(STORAGE_KEY_PPCT_VERSION, CURRENT_PPCT_SCHEMA_VERSION);
    } catch {
      // ignore storage quota limits
    }
  }
}

/**
 * Exact lookup for a single (grade, period) item from the active PPCT (1..70).
 */
export function getPpctPeriodItem(
  grade: GradeLevel,
  period: number,
  customList?: PpctItem[]
): PpctItem | undefined {
  const source = customList && customList.length > 0 ? customList : getStoredPpctData();
  const safePeriod = Math.min(70, Math.max(1, Math.round(period || 1)));
  return (
    source.find((item) => Number(item.grade) === Number(grade) && Number(item.period) === safePeriod) ||
    defaultAllPpctData.find((item) => Number(item.grade) === Number(grade) && Number(item.period) === safePeriod)
  );
}

/**
 * Exact lookup for both periods of a given (grade, week) pair.
 */
export function getPpctWeekItems(
  grade: GradeLevel,
  week: number,
  customList?: PpctItem[]
): PpctItem[] {
  const safeWeek = Math.min(35, Math.max(1, Math.round(week || 1)));
  const p1 = (safeWeek - 1) * 2 + 1;
  const p2 = (safeWeek - 1) * 2 + 2;
  return [
    getPpctPeriodItem(grade, p1, customList),
    getPpctPeriodItem(grade, p2, customList)
  ].filter((item): item is PpctItem => Boolean(item));
}
