import type { SgkEducationLevel, SgkGradeLevel, ImportedSgkBookMeta } from '../types/gdtc';
import type { SgkLessonFolder } from '../data/sgkCurriculumTree';

export interface ParsedSgkMovementItem {
  name: string;
  page?: number;
  desc?: string;
}

export interface ParsedSgkLessonRaw {
  topicName: string;
  topicShortLabel?: string;
  lessonNumber?: number;
  lessonName: string;
  startPage: number;
  endPage: number;
  warmupDesc?: string;
  warmupGameName?: string;
  movements?: ParsedSgkMovementItem[];
  practiceItems?: ParsedSgkMovementItem[];
  practiceGameName?: string;
  applicationQuestion?: string;
}

export interface ParsedSgkStructurePayload {
  grade: SgkGradeLevel;
  educationLevel: SgkEducationLevel;
  bookTitle: string;
  bookSeries: string;
  pdfPageOffset: number;
  lessons: ParsedSgkLessonRaw[];
}

export interface PdfOutlineItemSignal {
  title: string;
  page: number | null;
  level: number;
}

export interface PdfPageTextSignal {
  page: number;
  text: string;
}

export interface ExtractedSgkPdfSignals {
  fileName: string;
  totalPages: number;
  outline: PdfOutlineItemSignal[];
  pageTexts: PdfPageTextSignal[];
  pageImages: Array<{ page: number; dataUrl: string }>;
}

export interface AnalyzeSgkPdfResult {
  meta: ImportedSgkBookMeta;
  lessons: SgkLessonFolder[];
  warning?: string;
}

export function getEducationLevelForGrade(grade: number): SgkEducationLevel {
  if (grade >= 10) return 'thpt';
  if (grade >= 6) return 'thcs';
  return 'primary';
}

export function getEducationLevelLabel(level: SgkEducationLevel): string {
  if (level === 'thpt') return 'THPT (Cấp 3)';
  if (level === 'thcs') return 'THCS (Cấp 2)';
  return 'Tiểu học (Cấp 1)';
}

export function getEducationLevelShortBadge(grade: number): 'TH' | 'THCS' | 'THPT' {
  if (grade >= 10) return 'THPT';
  if (grade >= 6) return 'THCS';
  return 'TH';
}

export function clampSgkGrade(raw: unknown): SgkGradeLevel | null {
  const n = typeof raw === 'number' ? raw : parseInt(String(raw || '').trim(), 10);
  if (Number.isFinite(n) && n >= 1 && n <= 12) {
    return n as SgkGradeLevel;
  }
  return null;
}

function slugifyId(input: string): string {
  return (input || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 32);
}

export function detectGradeFromText(text: string): SgkGradeLevel | null {
  const source = String(text || '');
  if (!source.trim()) return null;

  const patterns = [
    /(?:giáo\s*dục\s*thể\s*chất|giao\s*duc\s*the\s*chat|gdtc|sgk[\s\-_]*gdtc|the[\s\-_]*chat)\s*(?:lớp|lop)?\s*(1[0-2]|[1-9])\b/i,
    /\b(?:lớp|lop|khối|khoi|grade)\s*(1[0-2]|[1-9])\b/i,
    /(?:^|[\s\-_([/])(1[0-2]|[6-9])(?:[\s\-_.)\]/]|$)/i,
  ];

  for (const re of patterns) {
    const m = source.match(re);
    if (m && m[1]) {
      const g = clampSgkGrade(m[1]);
      if (g) return g;
    }
  }
  return null;
}

export function detectBookSeriesFromText(text: string): string {
  const norm = (text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .toLowerCase();

  if (norm.includes('ket noi tri thuc') || norm.includes('kntt')) {
    return 'Kết nối tri thức với cuộc sống';
  }
  if (norm.includes('canh dieu')) {
    return 'Cánh Diều';
  }
  if (norm.includes('chan troi sang tao') || norm.includes('ctst')) {
    return 'Chân trời sáng tạo';
  }
  return 'Chương trình GDPT 2018';
}

export function buildShortTopicChipLabel(topicName: string, fallbackIndex: number): string {
  const cleaned = (topicName || '')
    .replace(/^(?:phần|phan|chủ\s*đề|chu\s*de|chương|chuong)\s*[0-9ivx]+\s*[:.\-–]?\s*/i, '')
    .replace(/^thể\s*thao\s*tự\s*chọn\s*[:.\-–]?\s*/i, '')
    .trim();
  if (!cleaned) return `Chủ đề ${fallbackIndex}`;
  if (cleaned.length <= 20) return cleaned;
  const words = cleaned.split(/\s+/);
  let acc = '';
  for (const w of words) {
    const next = acc ? `${acc} ${w}` : w;
    if (next.length > 20 && acc) break;
    acc = next;
  }
  return acc || cleaned.slice(0, 20);
}

/**
 * Converts parsed raw topics & lessons into full 6-subfolder SgkLessonFolder[]
 * identical in structure to Primary SGK curriculum folders so Tab 1 & Tab 2 work identically.
 */
export function buildSgkLessonFoldersFromParsed(
  parsed: ParsedSgkStructurePayload,
  totalPages: number,
  pdfFileName = ''
): SgkLessonFolder[] {
  const grade = parsed.grade;
  const safeTotal = Math.max(1, totalPages || 120);
  const rawLessons = Array.isArray(parsed.lessons) ? parsed.lessons : [];
  if (rawLessons.length === 0) return [];

  // Assign deterministic topicIds per distinct normalized topicName
  const topicIdMap = new Map<string, string>();
  let topicCounter = 0;

  const normalized = rawLessons
    .map((item, idx) => {
      const topicName = String(item.topicName || 'CHỦ ĐỀ CHUNG').trim();
      const topicNormKey = slugifyId(topicName) || `cd_${idx + 1}`;
      let topicId = topicIdMap.get(topicNormKey);
      if (!topicId) {
        topicCounter += 1;
        topicId = `k${grade}_cd${topicCounter}_${topicNormKey.slice(0, 14)}`;
        topicIdMap.set(topicNormKey, topicId);
      }

      const rawStart = Number(item.startPage);
      const startPage = Number.isFinite(rawStart) && rawStart >= 1 ? Math.min(safeTotal, Math.round(rawStart)) : 1;
      const rawEnd = Number(item.endPage);
      const endPage =
        Number.isFinite(rawEnd) && rawEnd >= startPage
          ? Math.min(safeTotal, Math.round(rawEnd))
          : Math.min(safeTotal, startPage + 3);

      return {
        item,
        topicName: topicName.toUpperCase().startsWith('CHỦ ĐỀ') || topicName.toUpperCase().startsWith('PHẦN')
          ? topicName
          : `CHỦ ĐỀ ${topicCounter}: ${topicName.toUpperCase()}`,
        topicId,
        startPage,
        endPage,
        idx,
      };
    })
    .sort((a, b) => a.startPage - b.startPage || a.idx - b.idx);

  // Refine endPage where consecutive lessons overlap or have single-page guesses
  for (let i = 0; i < normalized.length; i++) {
    const curr = normalized[i];
    const next = normalized[i + 1];
    if (next && next.startPage > curr.startPage && curr.endPage >= next.startPage) {
      curr.endPage = Math.max(curr.startPage, next.startPage - 1);
    }
  }

  const perTopicLessonCounter = new Map<string, number>();

  return normalized.map((entry, globalIdx) => {
    const { item, topicName, topicId, startPage, endPage } = entry;
    const countInTopic = (perTopicLessonCounter.get(topicId) || 0) + 1;
    perTopicLessonCounter.set(topicId, countInTopic);

    const lessonNum =
      typeof item.lessonNumber === 'number' && Number.isFinite(item.lessonNumber) && item.lessonNumber > 0
        ? Math.round(item.lessonNumber)
        : countInTopic;

    const rawName = String(item.lessonName || `Bài ${lessonNum}`).trim();
    const lessonName = /^bài\s*\d+/i.test(rawName) ? rawName : `Bài ${lessonNum}: ${rawName}`;
    const coreTitle = lessonName.replace(/^bài\s*\d+\s*[:.\-–]?\s*/i, '').trim() || lessonName;

    const lessonId = `b${lessonNum}_${globalIdx + 1}`;
    const folderId = `${topicId}_b${lessonNum}_${globalIdx + 1}`;

    const span = Math.max(0, endPage - startPage);
    const kdPage = startPage;
    const ktPage = startPage;
    const ltPage = Math.min(endPage, startPage + Math.max(1, Math.floor(span * 0.6)));
    const tcPage = Math.min(endPage, startPage + Math.max(1, Math.floor(span * 0.75)));
    const vdPage = endPage;

    const rawMovements = Array.isArray(item.movements)
      ? item.movements.filter((m) => m && String(m.name || '').trim().length > 0)
      : [];

    const kyThuatItems =
      rawMovements.length > 0
        ? rawMovements.slice(0, 6).map((m, mIdx) => {
            const mPage =
              typeof m.page === 'number' && Number.isFinite(m.page) && m.page >= startPage && m.page <= endPage
                ? Math.round(m.page)
                : Math.min(endPage, ktPage + Math.min(mIdx, Math.max(0, span - 1)));
            return {
              name: String(m.name).trim(),
              page: mPage,
              desc: String(m.desc || `Kỹ thuật trọng tâm "${String(m.name).trim()}" trong SGK GDTC Lớp ${grade}.`).trim(),
            };
          })
        : [
            {
              name: `Kỹ thuật ${coreTitle}`,
              page: ktPage,
              desc: `Hình thành kiến thức mới & kỹ thuật động tác bài "${coreTitle}" (SGK GDTC Lớp ${grade}, Tr.${startPage}–${endPage}).`,
            },
          ];

    const rawPractice = Array.isArray(item.practiceItems)
      ? item.practiceItems.filter((p) => p && String(p.name || '').trim().length > 0)
      : [];

    const luyenTapItems =
      rawPractice.length > 0
        ? rawPractice.slice(0, 4).map((p) => ({
            name: String(p.name).trim(),
            page:
              typeof p.page === 'number' && Number.isFinite(p.page) && p.page >= startPage && p.page <= endPage
                ? Math.round(p.page)
                : ltPage,
            desc: String(p.desc || `Luyện tập cá nhân, cặp đôi và theo nhóm bài "${coreTitle}".`).trim(),
          }))
        : [
            {
              name: `Luyện tập cá nhân / cặp đôi / nhóm - ${coreTitle}`,
              page: ltPage,
              desc: `Tổ chức luyện tập đồng loạt, cặp đôi và nhóm theo SGK GDTC Lớp ${grade}.`,
            },
          ];

    const warmupGameName = String(item.warmupGameName || '').trim() || `Trò chơi bổ trợ khởi động (${coreTitle})`;
    const practiceGameName = String(item.practiceGameName || '').trim() || `Trò chơi vận động / Thi đấu tập (${coreTitle})`;
    const warmupDesc =
      String(item.warmupDesc || '').trim() ||
      `Khởi động chung (xoay khớp, căng cơ) và khởi động chuyên môn cho bài "${coreTitle}".`;
    const applicationQuestion =
      String(item.applicationQuestion || '').trim() ||
      'Câu hỏi & bài tập vận dụng kiến thức, kỹ thuật vào tập luyện hằng ngày trong SGK.';

    const movementsList = Array.from(
      new Set([
        ...kyThuatItems.map((k) => k.name),
        coreTitle,
      ])
    ).filter(Boolean);

    return {
      id: folderId,
      grade,
      topicId,
      topicName,
      lessonId,
      lessonName,
      pdfFile: pdfFileName || parsed.bookTitle || `SGK_GDTC_${grade}.pdf`,
      startPage,
      endPage,
      movements: movementsList,
      subFolders: {
        khoiDong: {
          name: '1. Khởi động chung & chuyên môn',
          suggestedPage: kdPage,
          description: warmupDesc,
        },
        troChoiKhoiDong: {
          name: '2. Trò chơi bổ trợ khởi động',
          suggestedPage: kdPage,
          description: `Trò chơi bổ trợ khởi động "${warmupGameName}" (Trang ${kdPage} SGK).`,
          items: [
            {
              name: `Trò chơi khởi động: ${warmupGameName}`,
              gameName: warmupGameName,
              page: kdPage,
              desc: `Trò chơi bổ trợ khởi động bài "${coreTitle}" (SGK Lớp ${grade}).`,
            },
          ],
        },
        kyThuat: {
          name: '3. Kiến thức mới & Kỹ thuật động tác',
          items: kyThuatItems,
        },
        luyenTap: {
          name: '4. Luyện tập (Cá nhân / Cặp đôi / Nhóm)',
          items: luyenTapItems,
        },
        troChoi: {
          name: '5. Trò chơi vận động & Phát triển thể lực',
          suggestedPage: tcPage,
          description: `Trò chơi vận động / Bài tập phát triển thể lực "${practiceGameName}" (Trang ${tcPage} SGK).`,
          items: [
            {
              name: `Trò chơi vận động: ${practiceGameName}`,
              gameName: practiceGameName,
              page: tcPage,
              desc: `Trò chơi vận động hoặc thi đấu tập củng cố kỹ thuật bài "${coreTitle}".`,
            },
          ],
        },
        vanDung: {
          name: '6. Vận dụng & Câu hỏi SGK',
          description: `Câu hỏi và bài tập vận dụng thực tiễn bài "${coreTitle}" (Trang ${vdPage} SGK).`,
          suggestedPage: vdPage,
          question: applicationQuestion,
          answerGuide: '',
        },
      },
    };
  });
}

/**
 * Deterministic local parser for Vietnamese GDTC textbooks (Grades 1–12).
 * Parses PDF outline bookmarks or extracted TOC ("Mục lục") text when AI is unavailable/offline.
 */
export function parseSgkStructureLocally(params: {
  fileName: string;
  totalPages: number;
  outline?: PdfOutlineItemSignal[];
  pageTexts?: PdfPageTextSignal[];
}): ParsedSgkStructurePayload {
  const { fileName, totalPages, outline = [], pageTexts = [] } = params;
  const combinedFrontText = [
    fileName,
    ...pageTexts.slice(0, 6).map((p) => p.text),
  ].join('\n');

  const detectedGrade = detectGradeFromText(combinedFrontText) || 6;
  const educationLevel = getEducationLevelForGrade(detectedGrade);
  const bookSeries = detectBookSeriesFromText(combinedFrontText);
  const bookTitle = `SGK Giáo dục thể chất ${detectedGrade}`;

  const parsedLessons: ParsedSgkLessonRaw[] = [];
  let currentTopic = `CHỦ ĐỀ 1: NỘI DUNG SGK LỚP ${detectedGrade}`;
  let estimatedOffset = 1;

  // 1. Try PDF outline bookmarks first if rich
  if (outline.length >= 3) {
    for (const item of outline) {
      const title = String(item.title || '').trim();
      if (!title) continue;
      if (/^(?:phần|chủ\s*đề|chương|thể\s*thao\s*tự\s*chọn)/i.test(title)) {
        currentTopic = title.toUpperCase();
        continue;
      }
      if (/^bài\s*\d+/i.test(title) && item.page && item.page > 0) {
        const numMatch = title.match(/^bài\s*(\d+)/i);
        parsedLessons.push({
          topicName: currentTopic,
          lessonNumber: numMatch ? parseInt(numMatch[1], 10) : undefined,
          lessonName: title,
          startPage: item.page,
          endPage: Math.min(totalPages, item.page + 4),
        });
      }
    }
  }

  // 2. Otherwise parse "Mục lục" lines from extracted pageTexts
  if (parsedLessons.length === 0 && pageTexts.length > 0) {
    const tocPages = pageTexts.filter((p) =>
      /mục\s*lục|muc\s*luc|chủ\s*đề|chu\s*de|bài\s*1\b/i.test(p.text)
    );
    const searchPages = tocPages.length > 0 ? tocPages : pageTexts;

    const allLines = searchPages
      .flatMap((p) => p.text.split(/\r?\n/))
      .map((l) => l.replace(/\s+/g, ' ').trim())
      .filter((l) => l.length >= 4);

    for (const line of allLines) {
      if (/^(?:phần|phan|chủ\s*đề|chu\s*de|chương|chuong)\s*[0-9ivx]+/i.test(line)) {
        const cleanedTopic = line.replace(/[\s.·…_]+(\d{1,3})\s*$/, '').trim();
        if (cleanedTopic.length >= 6) {
          currentTopic = cleanedTopic.toUpperCase();
        }
        continue;
      }

      const lessonMatch = line.match(/^(bài\s*(\d+)\s*[:.\-–]?\s*.+?)(?:[\s.·…_]+|trang\s*)(\d{1,3})\s*$/i);
      if (lessonMatch) {
        const rawTitle = lessonMatch[1].replace(/[\s.·…_]+$/, '').trim();
        const num = parseInt(lessonMatch[2], 10);
        const printedPage = parseInt(lessonMatch[3], 10);
        if (rawTitle.length >= 6 && printedPage >= 1 && printedPage <= totalPages + 10) {
          const pdfPage = Math.min(totalPages, printedPage + estimatedOffset);
          parsedLessons.push({
            topicName: currentTopic,
            lessonNumber: Number.isFinite(num) ? num : undefined,
            lessonName: rawTitle,
            startPage: pdfPage,
            endPage: Math.min(totalPages, pdfPage + 4),
          });
        }
      }
    }
  }

  // 3. Last-resort structured starter template by education level (so scanned PDFs offline still yield a usable tree)
  if (parsedLessons.length === 0) {
    const starterTopics =
      educationLevel === 'thpt'
        ? [
            { topic: 'CHỦ ĐỀ 1: KIẾN THỨC CHUNG & PHƯƠNG PHÁP TẬP LUYỆN', lesson: 'Bài 1: Sử dụng yếu tố tự nhiên & dinh dưỡng trong tập luyện' },
            { topic: 'CHỦ ĐỀ 2: THỂ THAO TỰ CHỌN - KỸ THUẬT CƠ BẢN', lesson: 'Bài 1: Kỹ thuật di chuyển & tư thế cơ bản' },
            { topic: 'CHỦ ĐỀ 2: THỂ THAO TỰ CHỌN - KỸ THUẬT CƠ BẢN', lesson: 'Bài 2: Kỹ thuật tấn công & phối hợp' },
            { topic: 'CHỦ ĐỀ 3: CHIẾN THUẬT & THI ĐẤU TẬP', lesson: 'Bài 1: Phối hợp chiến thuật & luật thi đấu' },
          ]
        : educationLevel === 'thcs'
          ? [
              { topic: 'PHẦN 1: KIẾN THỨC CHUNG', lesson: 'Bài 1: Yếu tố tự nhiên & chăm sóc sức khỏe trong tập luyện TDTT' },
              { topic: 'CHỦ ĐỀ 1: CHẠY CỰ LY NGẮN', lesson: 'Bài 1: Các động tác bổ trợ & xuất phát' },
              { topic: 'CHỦ ĐỀ 2: NÉM BÓNG / BẬT NHẢY', lesson: 'Bài 1: Kỹ thuật cơ bản & đà' },
              { topic: 'CHỦ ĐỀ 3: BÀI TẬP THỂ DỤC', lesson: 'Bài 1: Bài thể dục phát triển chung' },
              { topic: 'CHỦ ĐỀ 4: THỂ THAO TỰ CHỌN (BÓNG RỔ / CẦU LÔNG / ĐÁ CẦU / BÓNG ĐÁ)', lesson: 'Bài 1: Làm quen & kỹ thuật cơ bản' },
            ]
          : [
              { topic: 'CHỦ ĐỀ 1: ĐỘI HÌNH ĐỘI NGŨ', lesson: 'Bài 1: Đội hình đội ngũ cơ bản' },
              { topic: 'CHỦ ĐỀ 2: BÀI TẬP THỂ DỤC', lesson: 'Bài 1: Các động tác bài thể dục' },
              { topic: 'CHỦ ĐỀ 3: TƯ THẾ & KỸ NĂNG VẬN ĐỘNG CƠ BẢN', lesson: 'Bài 1: Kỹ năng vận động cơ bản' },
            ];

    const usableStart = Math.min(totalPages, 6);
    const step = Math.max(2, Math.floor((Math.max(totalPages, usableStart + 10) - usableStart) / starterTopics.length));
    starterTopics.forEach((st, idx) => {
      const sp = Math.min(totalPages, usableStart + idx * step);
      const ep = Math.min(totalPages, sp + step - 1);
      parsedLessons.push({
        topicName: st.topic,
        lessonNumber: idx + 1,
        lessonName: st.lesson,
        startPage: sp,
        endPage: Math.max(sp, ep),
      });
    });
    estimatedOffset = 0;
  }

  return {
    grade: detectedGrade,
    educationLevel,
    bookTitle,
    bookSeries,
    pdfPageOffset: estimatedOffset,
    lessons: parsedLessons,
  };
}

/**
 * Extracts outline bookmarks, front/back page text, and compact JPEG snapshots of Cover + TOC pages
 * directly from a loaded pdf.js document in the browser.
 */
export async function extractSgkPdfSignals(
  pdfDoc: any,
  fileName: string,
  onProgress?: (status: string) => void
): Promise<ExtractedSgkPdfSignals> {
  const totalPages = Number(pdfDoc?.numPages || 1);
  const outline: PdfOutlineItemSignal[] = [];

  // 1. Read embedded PDF bookmarks/outline if present
  try {
    const rawOutline = await pdfDoc.getOutline?.();
    const walkOutline = async (items: any[], level: number) => {
      if (!Array.isArray(items) || outline.length >= 80) return;
      for (const node of items) {
        if (outline.length >= 80) break;
        let pageNum: number | null = null;
        try {
          let dest = node.dest;
          if (typeof dest === 'string') {
            dest = await pdfDoc.getDestination(dest);
          }
          if (Array.isArray(dest) && dest[0]) {
            const pageIdx = await pdfDoc.getPageIndex(dest[0]);
            if (Number.isFinite(pageIdx)) pageNum = pageIdx + 1;
          }
        } catch {
          pageNum = null;
        }
        outline.push({
          title: String(node.title || '').trim(),
          page: pageNum,
          level,
        });
        if (Array.isArray(node.items) && node.items.length > 0) {
          await walkOutline(node.items, level + 1);
        }
      }
    };
    if (Array.isArray(rawOutline) && rawOutline.length > 0) {
      await walkOutline(rawOutline, 0);
    }
  } catch {
    // Some PDFs have no outline
  }

  // 2. Determine candidate pages for Cover + Mục lục (first 10 pages + last 3 pages)
  const frontLimit = Math.min(totalPages, 10);
  const candidatePagesSet = new Set<number>();
  for (let p = 1; p <= frontLimit; p++) candidatePagesSet.add(p);
  if (totalPages > 12) {
    for (let p = Math.max(frontLimit + 1, totalPages - 2); p <= totalPages; p++) {
      candidatePagesSet.add(p);
    }
  }
  const candidatePages = Array.from(candidatePagesSet).sort((a, b) => a - b);

  const pageTexts: PdfPageTextSignal[] = [];
  let totalExtractedChars = 0;
  const tocHintPages: number[] = [];

  onProgress?.('Đang đọc văn bản trang bìa & mục lục SGK...');
  for (const pageNum of candidatePages) {
    try {
      const page = await pdfDoc.getPage(pageNum);
      const textContent = await page.getTextContent();
      const lines: string[] = [];
      let currentLine = '';
      let lastY: number | null = null;

      for (const rawItem of textContent.items || []) {
        const str = typeof rawItem?.str === 'string' ? rawItem.str : '';
        const y = Array.isArray(rawItem?.transform) ? Math.round(rawItem.transform[5]) : null;
        if (lastY !== null && y !== null && Math.abs(y - lastY) > 4) {
          if (currentLine.trim()) lines.push(currentLine.trim());
          currentLine = str;
        } else {
          currentLine += (currentLine && str && !currentLine.endsWith(' ') ? ' ' : '') + str;
        }
        lastY = y;
      }
      if (currentLine.trim()) lines.push(currentLine.trim());

      const text = lines.join('\n').trim();
      totalExtractedChars += text.length;
      if (text) {
        pageTexts.push({ page: pageNum, text: text.slice(0, 2800) });
        if (/mục\s*lục|muc\s*luc|chủ\s*đề|bài\s*1\b/i.test(text)) {
          tocHintPages.push(pageNum);
        }
      }
    } catch {
      // Skip unreadable text page
    }
  }

  // 3. Render compact JPEGs of Cover + TOC pages so Vision AI reads even 100% scanned PDFs accurately
  const pagesToRender = new Set<number>([1]);
  if (tocHintPages.length > 0) {
    tocHintPages.slice(0, 4).forEach((p) => pagesToRender.add(p));
    // Also add the next page after first TOC page in case Mục lục spans 2 pages
    const firstToc = tocHintPages[0];
    if (firstToc + 1 <= totalPages) pagesToRender.add(firstToc + 1);
  } else if (totalExtractedChars < 450) {
    // Scanned image PDF: capture Cover (p1), front TOC pages (p2..p6), and back TOC candidate (last 2 pages)
    [2, 3, 4, 5, 6].forEach((p) => {
      if (p <= totalPages) pagesToRender.add(p);
    });
    if (totalPages >= 8) {
      pagesToRender.add(totalPages - 1);
      pagesToRender.add(totalPages);
    }
  } else {
    // Text-rich PDF without explicit "Mục lục" keyword hit: capture pages 2–5
    [2, 3, 4, 5].forEach((p) => {
      if (p <= totalPages) pagesToRender.add(p);
    });
  }

  const orderedRenderPages = Array.from(pagesToRender)
    .filter((p) => p >= 1 && p <= totalPages)
    .sort((a, b) => a - b)
    .slice(0, 7);

  const pageImages: Array<{ page: number; dataUrl: string }> = [];
  if (typeof document !== 'undefined') {
    onProgress?.(`Đang chụp ${orderedRenderPages.length} trang bìa & mục lục chất lượng cao cho AI phân tích...`);
    for (const pNum of orderedRenderPages) {
      try {
        const page = await pdfDoc.getPage(pNum);
        const baseViewport = page.getViewport({ scale: 1 });
        const targetWidth = 1150;
        const scale = Math.min(2.0, Math.max(0.9, targetWidth / Math.max(1, baseViewport.width)));
        const viewport = page.getViewport({ scale });
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(viewport.width);
        canvas.height = Math.round(viewport.height);
        const ctx = canvas.getContext('2d', { alpha: false });
        if (ctx) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          await page.render({ canvasContext: ctx, viewport, intent: 'display' } as any).promise;
          const dataUrl = canvas.toDataURL('image/jpeg', 0.84);
          pageImages.push({ page: pNum, dataUrl });
        }
      } catch {
        // Ignore single-page render error
      }
    }
  }

  return {
    fileName,
    totalPages,
    outline,
    pageTexts,
    pageImages,
  };
}

/**
 * Full end-to-end uploaded SGK analyzer:
 * Extracts PDF signals -> calls /api/ai/parse-sgk-structure -> falls back to local TOC parser if needed.
 */
export async function analyzeUploadedSgkPdf(
  pdfDoc: any,
  fileName: string,
  onProgress?: (status: string) => void
): Promise<AnalyzeSgkPdfResult> {
  const signals = await extractSgkPdfSignals(pdfDoc, fileName, onProgress);

  onProgress?.('AI đang nhận diện khối lớp, chủ đề & cấu trúc bài học SGK...');
  try {
    const resp = await fetch('/api/ai/parse-sgk-structure', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fileName: signals.fileName,
        totalPages: signals.totalPages,
        outline: signals.outline.slice(0, 60),
        pageTexts: signals.pageTexts.slice(0, 12),
        pageImages: signals.pageImages.slice(0, 7),
      }),
    });

    const data = await resp.json().catch(() => null);
    if (resp.ok && data?.success && data?.structure && Array.isArray(data.structure.lessons) && data.structure.lessons.length > 0) {
      const grade = clampSgkGrade(data.structure.grade) || detectGradeFromText(fileName) || 6;
      const educationLevel = getEducationLevelForGrade(grade);
      const parsed: ParsedSgkStructurePayload = {
        grade,
        educationLevel,
        bookTitle: String(data.structure.bookTitle || `SGK Giáo dục thể chất ${grade}`).trim(),
        bookSeries: String(data.structure.bookSeries || detectBookSeriesFromText(fileName)).trim(),
        pdfPageOffset: Number.isFinite(Number(data.structure.pdfPageOffset))
          ? Math.round(Number(data.structure.pdfPageOffset))
          : 0,
        lessons: data.structure.lessons,
      };
      const lessons = buildSgkLessonFoldersFromParsed(parsed, signals.totalPages, signals.fileName);
      if (lessons.length > 0) {
        const uniqueTopics = new Set(lessons.map((l) => l.topicId)).size;
        return {
          meta: {
            grade,
            educationLevel,
            bookTitle: parsed.bookTitle,
            bookSeries: parsed.bookSeries,
            fileName: signals.fileName,
            totalPages: signals.totalPages,
            pdfPageOffset: parsed.pdfPageOffset,
            topicCount: uniqueTopics,
            lessonCount: lessons.length,
            analyzedBy: 'gemini-ai',
            analyzedAt: Date.now(),
          },
          lessons,
        };
      }
    }

    // Fall back to local TOC parser with visible note
    const localParsed = parseSgkStructureLocally({
      fileName: signals.fileName,
      totalPages: signals.totalPages,
      outline: signals.outline,
      pageTexts: signals.pageTexts,
    });
    const lessons = buildSgkLessonFoldersFromParsed(localParsed, signals.totalPages, signals.fileName);
    const uniqueTopics = new Set(lessons.map((l) => l.topicId)).size;
    return {
      meta: {
        grade: localParsed.grade,
        educationLevel: localParsed.educationLevel,
        bookTitle: localParsed.bookTitle,
        bookSeries: localParsed.bookSeries,
        fileName: signals.fileName,
        totalPages: signals.totalPages,
        pdfPageOffset: localParsed.pdfPageOffset,
        topicCount: uniqueTopics,
        lessonCount: lessons.length,
        analyzedBy: 'local-toc',
        analyzedAt: Date.now(),
      },
      lessons,
      warning: data?.error || 'Đã dùng bộ phân tích mục lục cục bộ (có thể bấm Phân tích lại AI hoặc sửa tên trực tiếp trên cây).',
    };
  } catch (err: any) {
    const localParsed = parseSgkStructureLocally({
      fileName: signals.fileName,
      totalPages: signals.totalPages,
      outline: signals.outline,
      pageTexts: signals.pageTexts,
    });
    const lessons = buildSgkLessonFoldersFromParsed(localParsed, signals.totalPages, signals.fileName);
    const uniqueTopics = new Set(lessons.map((l) => l.topicId)).size;
    return {
      meta: {
        grade: localParsed.grade,
        educationLevel: localParsed.educationLevel,
        bookTitle: localParsed.bookTitle,
        bookSeries: localParsed.bookSeries,
        fileName: signals.fileName,
        totalPages: signals.totalPages,
        pdfPageOffset: localParsed.pdfPageOffset,
        topicCount: uniqueTopics,
        lessonCount: lessons.length,
        analyzedBy: 'local-toc',
        analyzedAt: Date.now(),
      },
      lessons,
      warning: `Không kết nối được AI (${String(err?.message || 'offline')}), đã tạm dựng cấu trúc cục bộ.`,
    };
  }
}
