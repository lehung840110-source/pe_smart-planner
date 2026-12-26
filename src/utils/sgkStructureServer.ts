import type { GoogleGenAI } from '@google/genai';

export interface ParseSgkStructureRequestBody {
  fileName?: string;
  totalPages?: number;
  outline?: Array<{ title?: string; page?: number | null; level?: number }>;
  pageTexts?: Array<{ page?: number; text?: string }>;
  pageImages?: Array<{ page?: number; dataUrl?: string }>;
}

const MAX_IMAGE_BYTES = 2_400_000;

function extractInlineImage(dataUrl: unknown): { mimeType: string; data: string } | null {
  if (typeof dataUrl !== 'string') return null;
  const trimmed = dataUrl.trim();
  const m = /^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=\s]+)$/i.exec(trimmed);
  if (!m) return null;
  const mimeType = m[1].toLowerCase() === 'image/jpg' ? 'image/jpeg' : m[1].toLowerCase();
  const data = m[2].replace(/\s+/g, '');
  if (data.length < 32) return null;
  const approxBytes = Math.floor((data.length * 3) / 4);
  if (approxBytes > MAX_IMAGE_BYTES) return null;
  return { mimeType, data };
}

/**
 * Uses Gemini Interactions API (`gemini-helium`) to read Cover + Table of Contents (text + page images)
 * of any Vietnamese PE textbook PDF (Grades 1–12: Tiểu học, THCS, THPT) and extract a complete,
 * authentic curriculum tree structure with accurate PDF page numbers.
 */
export async function analyzeSgkStructureWithGemini(
  ai: GoogleGenAI,
  body: ParseSgkStructureRequestBody
): Promise<{
  success: boolean;
  status: number;
  structure?: {
    grade: number;
    educationLevel: 'primary' | 'thcs' | 'thpt';
    bookTitle: string;
    bookSeries: string;
    pdfPageOffset: number;
    lessons: Array<{
      topicName: string;
      lessonNumber: number;
      lessonName: string;
      startPage: number;
      endPage: number;
      warmupDesc?: string;
      warmupGameName?: string;
      movements?: Array<{ name: string; page?: number; desc?: string }>;
      practiceItems?: Array<{ name: string; page?: number; desc?: string }>;
      practiceGameName?: string;
      applicationQuestion?: string;
    }>;
  };
  error?: string;
}> {
  const fileName = String(body?.fileName || 'SGK_GDTC.pdf').trim().slice(0, 180);
  const totalPages = Math.max(1, Math.min(600, Math.round(Number(body?.totalPages || 100))));

  const outlineList = Array.isArray(body?.outline) ? body.outline.slice(0, 60) : [];
  const pageTexts = Array.isArray(body?.pageTexts) ? body.pageTexts.slice(0, 12) : [];
  const pageImagesRaw = Array.isArray(body?.pageImages) ? body.pageImages.slice(0, 7) : [];

  const imageBlocks: Array<{ type: 'image'; mime_type: string; data: string; page: number }> = [];
  for (const item of pageImagesRaw) {
    const parsedImg = extractInlineImage(item?.dataUrl);
    if (parsedImg) {
      imageBlocks.push({
        type: 'image',
        mime_type: parsedImg.mimeType,
        data: parsedImg.data,
        page: Number(item?.page || 1),
      });
    }
  }

  if (imageBlocks.length === 0 && pageTexts.length === 0 && outlineList.length === 0) {
    return {
      success: false,
      status: 400,
      error: 'Thiếu dữ liệu trang bìa hoặc mục lục PDF để phân tích cấu trúc SGK.',
    };
  }

  const outlineText =
    outlineList.length > 0
      ? outlineList
          .map((o) => `${'  '.repeat(Math.min(3, Number(o.level || 0)))}- ${String(o.title || '').trim()}${o.page ? ` [PDF Tr.${o.page}]` : ''}`)
          .join('\n')
      : '(Không có bookmark PDF)';

  const extractedPagesText =
    pageTexts.length > 0
      ? pageTexts
          .map((p) => `--- PDF TRANG ${p.page} ---\n${String(p.text || '').slice(0, 2200)}`)
          .join('\n\n')
      : '(PDF dạng ảnh quét — vui lòng đọc trực tiếp từ các ảnh trang bìa & mục lục đính kèm)';

  const imagePageIndexNote =
    imageBlocks.length > 0
      ? `Các ảnh đính kèm theo thứ tự là các trang PDF: ${imageBlocks.map((b) => `PDF Tr.${b.page}`).join(', ')}.`
      : '';

  const promptText = `Bạn là chuyên gia số hóa Sách Giáo Khoa (SGK) môn Giáo dục Thể chất tại Việt Nam (Chương trình GDPT 2018 — đủ 3 cấp: Tiểu học Lớp 1–5, THCS Lớp 6–9, THPT Lớp 10–12; các bộ Kết nối tri thức với cuộc sống, Cánh Diều, Chân trời sáng tạo).

NHIỆM VỤ: Đọc CHÍNH XÁC bìa sách và MỤC LỤC từ ảnh/văn bản dưới đây để phân tích toàn bộ cấu trúc cuốn SGK thành JSON chuẩn cho Cây Thư Viện SGK.

THÔNG TIN TỆP PDF:
- Tên tệp: ${fileName}
- Tổng số trang PDF: ${totalPages}
- ${imagePageIndexNote}

BOOKMARK PDF (nếu có):
${outlineText}

VĂN BẢN TRÍCH TỪ CÁC TRANG ĐẦU/CUỐI:
${extractedPagesText}

QUY TẮC BẮT BUỘC:
1. Nhận diện đúng KHỐI LỚP (grade từ 1 đến 12) từ trang bìa (ví dụ: số "6" to trên bìa "GIÁO DỤC THỂ CHẤT 6" -> grade = 6, educationLevel = "thcs"; lớp 10–12 -> "thpt"; lớp 1–5 -> "primary").
2. Nhận diện đúng tên bộ sách (bookSeries: "Kết nối tri thức với cuộc sống", "Cánh Diều", "Chân trời sáng tạo"...) và tên sách (bookTitle: VD "SGK Giáo dục thể chất 6").
3. Trích xuất ĐẦY ĐỦ TẤT CẢ các Chủ đề / Phần (topicName) và TẤT CẢ các Bài học (lessonName) có trong Mục lục theo đúng thứ tự từ đầu đến cuối cuốn sách (bao gồm cả Phần Kiến thức chung, Phần Vận động cơ bản, và Phần Thể thao tự chọn như Bóng đá, Bóng rổ, Cầu lông, Đá cầu, Bóng chuyền, Bơi lội, Thể dục nhịp điệu...). KHÔNG bỏ sót bài nào trong Mục lục!
4. Tính số trang PDF chính xác (startPage, endPage trong khoảng 1..${totalPages}):
   - Lưu ý: Số trang in trong Mục lục thường lệch so với số trang PDF từ 0 đến +2 trang (do trang bìa). Hãy ước lượng pdfPageOffset hợp lý (thường 0 hoặc 1) và cộng vào startPage/endPage để nhảy đúng trang PDF.
   - endPage của bài i = startPage của bài i+1 trừ 1 (hoặc startPage + 3 nếu là bài cuối).
5. Với mỗi bài học, điền ngắn gọn, chuẩn sư phạm GDTC cho:
   - movements (2–3 kỹ thuật/động tác trọng tâm bám sát tên bài học, có page nằm trong [startPage, endPage]),
   - warmupGameName (tên trò chơi bổ trợ khởi động phù hợp bài học),
   - practiceGameName (tên trò chơi vận động hoặc thi đấu tập phù hợp bài học),
   - applicationQuestion (gợi ý mục Vận dụng ngắn gọn).
6. Tuyệt đối KHÔNG tự bịa tên môn học khác không có trong Mục lục sách.`;

  const inputPayload: Array<
    { type: 'image'; mime_type: string; data: string } | { type: 'text'; text: string }
  > = [
    ...imageBlocks.map(({ type, mime_type, data }) => ({ type, mime_type, data })),
    { type: 'text', text: promptText },
  ];

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction:
        'Bạn là công cụ phân tích cấu trúc Mục lục Sách Giáo Khoa Giáo dục Thể chất Việt Nam (Lớp 1–12). Luôn trả về JSON hợp lệ theo schema yêu cầu, trích xuất đầy đủ các chủ đề và bài học theo đúng Mục lục trong sách.',
      input: inputPayload,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            grade: { type: 'integer', description: 'Khối lớp từ 1 đến 12' },
            educationLevel: {
              type: 'string',
              enum: ['primary', 'thcs', 'thpt'],
            },
            bookTitle: { type: 'string' },
            bookSeries: { type: 'string' },
            pdfPageOffset: { type: 'integer' },
            lessons: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  topicName: { type: 'string' },
                  lessonNumber: { type: 'integer' },
                  lessonName: { type: 'string' },
                  startPage: { type: 'integer' },
                  endPage: { type: 'integer' },
                  warmupDesc: { type: 'string' },
                  warmupGameName: { type: 'string' },
                  practiceGameName: { type: 'string' },
                  applicationQuestion: { type: 'string' },
                  movements: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        name: { type: 'string' },
                        page: { type: 'integer' },
                        desc: { type: 'string' },
                      },
                      required: ['name'],
                    },
                  },
                },
                required: ['topicName', 'lessonName', 'startPage', 'endPage'],
              },
            },
          },
          required: ['grade', 'educationLevel', 'bookTitle', 'bookSeries', 'lessons'],
        },
      },
    });

    const rawText = interaction.output_text?.trim() || '';
    if (!rawText) {
      return {
        success: false,
        status: 502,
        error: 'Gemini không trả về nội dung cấu trúc SGK.',
      };
    }

    const parsed = JSON.parse(rawText);
    const gradeNum = Math.max(1, Math.min(12, Math.round(Number(parsed.grade || 6))));
    const eduLevel: 'primary' | 'thcs' | 'thpt' =
      gradeNum >= 10 ? 'thpt' : gradeNum >= 6 ? 'thcs' : 'primary';

    const rawLessons = Array.isArray(parsed.lessons) ? parsed.lessons : [];
    const cleanedLessons = rawLessons
      .filter((l: any) => l && typeof l.lessonName === 'string' && l.lessonName.trim().length > 0)
      .slice(0, 60)
      .map((l: any, idx: number) => {
        const sp = Math.max(1, Math.min(totalPages, Math.round(Number(l.startPage || 1))));
        const ep = Math.max(sp, Math.min(totalPages, Math.round(Number(l.endPage || sp + 3))));
        return {
          topicName: String(l.topicName || 'CHỦ ĐỀ CHUNG').trim(),
          lessonNumber: Number.isFinite(Number(l.lessonNumber)) && Number(l.lessonNumber) > 0
            ? Math.round(Number(l.lessonNumber))
            : idx + 1,
          lessonName: String(l.lessonName).trim(),
          startPage: sp,
          endPage: ep,
          warmupDesc: typeof l.warmupDesc === 'string' ? l.warmupDesc.trim() : undefined,
          warmupGameName: typeof l.warmupGameName === 'string' ? l.warmupGameName.trim() : undefined,
          practiceGameName: typeof l.practiceGameName === 'string' ? l.practiceGameName.trim() : undefined,
          applicationQuestion: typeof l.applicationQuestion === 'string' ? l.applicationQuestion.trim() : undefined,
          movements: Array.isArray(l.movements)
            ? l.movements
                .filter((m: any) => m && typeof m.name === 'string' && m.name.trim())
                .slice(0, 6)
                .map((m: any) => ({
                  name: String(m.name).trim(),
                  page: Number.isFinite(Number(m.page)) ? Math.round(Number(m.page)) : undefined,
                  desc: typeof m.desc === 'string' ? m.desc.trim() : undefined,
                }))
            : undefined,
        };
      });

    if (cleanedLessons.length === 0) {
      return {
        success: false,
        status: 502,
        error: 'Chưa nhận diện được danh sách bài học từ các trang Mục lục.',
      };
    }

    return {
      success: true,
      status: 200,
      structure: {
        grade: gradeNum,
        educationLevel: eduLevel,
        bookTitle: String(parsed.bookTitle || `SGK Giáo dục thể chất ${gradeNum}`).trim(),
        bookSeries: String(parsed.bookSeries || 'Chương trình GDPT 2018').trim(),
        pdfPageOffset: Number.isFinite(Number(parsed.pdfPageOffset))
          ? Math.round(Number(parsed.pdfPageOffset))
          : 0,
        lessons: cleanedLessons,
      },
    };
  } catch (err: any) {
    return {
      success: false,
      status: 502,
      error: `Không thể phân tích cấu trúc SGK bằng AI lúc này: ${String(err?.message || 'Lỗi kết nối').slice(0, 180)}`,
    };
  }
}
