import type { GoogleGenAI } from '@google/genai';

export type DetectedSubFolderType =
  | 'khoiDong'
  | 'troChoiKhoiDong'
  | 'kyThuat'
  | 'luyenTap'
  | 'troChoi'
  | 'vanDung';

export interface DetectFiguresRequestBody {
  imageBase64?: string;
  pageNum?: number;
  grade?: number;
  lessonName?: string;
  topicName?: string;
  movements?: string[];
  warmupGameName?: string;
  practiceGameName?: string;
}

export interface DetectedFigureBox {
  box_2d: [number, number, number, number];
  name: string;
  subFolder: DetectedSubFolderType;
  category:
    | 'khoi_dong'
    | 'tro_choi_khoi_dong'
    | 'dong_tac'
    | 'tap_luyen'
    | 'tro_choi'
    | 'van_dung';
  confidence?: number;
}

const MAX_IMAGE_BYTES = 3_500_000;

const VALID_SUBFOLDERS = new Set<DetectedSubFolderType>([
  'khoiDong',
  'troChoiKhoiDong',
  'kyThuat',
  'luyenTap',
  'troChoi',
  'vanDung',
]);

export function mapSubFolderToImageCategory(
  subFolder: DetectedSubFolderType
): DetectedFigureBox['category'] {
  switch (subFolder) {
    case 'khoiDong':
      return 'khoi_dong';
    case 'troChoiKhoiDong':
      return 'tro_choi_khoi_dong';
    case 'luyenTap':
      return 'tap_luyen';
    case 'troChoi':
      return 'tro_choi';
    case 'vanDung':
      return 'van_dung';
    case 'kyThuat':
    default:
      return 'dong_tac';
  }
}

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

function clampCoord(v: unknown): number {
  const n = Number(v);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(1000, Math.round(n)));
}

function boxIoU(
  a: [number, number, number, number],
  b: [number, number, number, number]
): number {
  const y1 = Math.max(a[0], b[0]);
  const x1 = Math.max(a[1], b[1]);
  const y2 = Math.min(a[2], b[2]);
  const x2 = Math.min(a[3], b[3]);
  const interW = Math.max(0, x2 - x1);
  const interH = Math.max(0, y2 - y1);
  const interArea = interW * interH;
  if (interArea <= 0) return 0;
  const areaA = Math.max(1, (a[2] - a[0]) * (a[3] - a[1]));
  const areaB = Math.max(1, (b[2] - b[0]) * (b[3] - b[1]));
  return interArea / (areaA + areaB - interArea);
}

/**
 * Uses Gemini Interactions API (`gemini-helium`) to automatically locate and classify
 * all PE movement illustrations and game/formation diagrams on a Vietnamese textbook page
 * (Grades 1–12: Tiểu học, THCS, THPT).
 */
export async function detectSgkFiguresWithGemini(
  ai: GoogleGenAI,
  body: DetectFiguresRequestBody
): Promise<{
  success: boolean;
  status: number;
  figures?: DetectedFigureBox[];
  source?: string;
  error?: string;
}> {
  const parsedImg = extractInlineImage(body?.imageBase64);
  if (!parsedImg) {
    return {
      success: false,
      status: 400,
      error: 'Thiếu hoặc sai định dạng ảnh trang SGK (cần PNG/JPEG/WebP base64).',
    };
  }

  const pageNum = Math.max(1, Math.round(Number(body?.pageNum || 1)));
  const grade = Math.max(1, Math.min(12, Math.round(Number(body?.grade || 1))));
  const lessonName = String(body?.lessonName || '').trim().slice(0, 160);
  const topicName = String(body?.topicName || '').trim().slice(0, 140);
  const warmupGameName = String(body?.warmupGameName || '').trim().slice(0, 120);
  const practiceGameName = String(body?.practiceGameName || '').trim().slice(0, 120);
  const movements = Array.isArray(body?.movements)
    ? body.movements.map((m) => String(m || '').trim()).filter(Boolean).slice(0, 8)
    : [];

  const contextLines = [
    `- Khối lớp: Lớp ${grade} · Trang PDF: ${pageNum}`,
    topicName ? `- Chủ đề: ${topicName}` : '',
    lessonName ? `- Bài học: ${lessonName}` : '',
    movements.length > 0 ? `- Các kỹ thuật/động tác trọng tâm: ${movements.join('; ')}` : '',
    warmupGameName ? `- Trò chơi khởi động của bài: ${warmupGameName}` : '',
    practiceGameName ? `- Trò chơi vận động của bài: ${practiceGameName}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const promptText = `Bạn là hệ thống thị giác máy tính chuyên bóc tách hình ảnh minh họa từ Sách Giáo Khoa môn Giáo dục Thể chất Việt Nam (GDPT 2018 — Lớp 1 đến Lớp 12: Kết nối tri thức, Cánh Diều, Chân trời sáng tạo).

NGỮ CẢNH TRANG SÁCH:
${contextLines}

NHIỆM VỤ:
Phát hiện CHÍNH XÁC tọa độ khung bao [ymin, xmin, ymax, xmax] (tỉ lệ chuẩn hóa 0–1000) của TẤT CẢ các hình minh họa thực sự có trên trang sách này để tự động cắt đưa vào Thư viện ảnh giáo án.

QUY TẮC BẮT BUỘC ĐỂ CẮT ĐẸP, KHÔNG RÁC:
1. NGUYÊN VẸN NHÂN VẬT & SƠ ĐỒ:
   - Mỗi box phải bao TRỌN VẸN toàn bộ cơ thể học sinh (từ đỉnh đầu, tay vươn, gậy/vòng/bóng/cầu, mũi tên hướng dẫn xuống tận hết bàn chân, giày và vạch sân).
   - TUYỆT ĐỐI không cắt đứt đầu, tay, chân hoặc dụng cụ.
   - Nếu một "Hình X" gồm chuỗi 2–4 tư thế đứng nối tiếp nhau theo hàng ngang minh họa cùng 1 động tác (ví dụ: nhịp 1-2-3-4 hoặc Hình 2 có 3 học sinh tập cùng 1 kỹ thuật), hãy GOM CHUNG thành 1 box ngang hoàn chỉnh cho cả Hình đó. Nếu có nhiều Hình tách biệt trên cùng 1 trang (ví dụ Hình 1 ở trên và Hình 2 ở dưới), trả về từng box riêng cho từng Hình.
2. LOẠI BỎ TRIỆT ĐỂ PHẦN CHỮ & RÁC:
   - KHÔNG cắt các đoạn văn bản lý thuyết, gạch đầu dòng hướng dẫn, tiêu đề mục lớn ("1 Khởi động", "2 Kiến thức mới", "3 Luyện tập", "4 Vận dụng").
   - KHÔNG cắt dòng chú thích "Hình 1. ..." phía dưới nếu dễ tách, chỉ lấy phần tranh minh họa (nhưng hãy ĐỌC dòng chú thích "Hình 1. ..." đó để đặt làm tên "name" thật chuẩn xác!).
   - KHÔNG cắt số trang, tiêu đề đầu trang, logo NXB, hình chìm mờ ở giữa trang ("KẾT NỐI TRI THỨC VỚI CUỘC SỐNG"), khung mẹo/ghi chú chỉ có chữ, hay các biểu tượng tròn số 1, 2, 3 nhỏ ở lề.
   - Nếu trang này là trang bìa chữ, mục lục, lời nói đầu hoặc trang CHỈ CÓ CHỮ không có hình minh họa động tác/trò chơi/vận dụng -> BẮT BUỘC trả về mảng rỗng "figures": [].
3. PHÂN LOẠI ĐÚNG 1 TRONG 6 THƯ MỤC CON ("subFolder"):
   - "khoiDong": hình khởi động chung, xoay khớp, căng cơ.
   - "troChoiKhoiDong": hình trò chơi bổ trợ khởi động (mục 1 Khởi động).
   - "kyThuat": hình kỹ thuật động tác chính, tư thế chuẩn bị, kiến thức mới (mục 2 Kiến thức mới).
   - "luyenTap": hình luyện tập cá nhân, cặp đôi, tổ nhóm, đội hình tập (mục 3 Luyện tập).
   - "troChoi": hình trò chơi vận động hoặc thi đấu tập trong phần Luyện tập.
   - "vanDung": hình minh họa hoặc tình huống trong mục 4 Vận dụng.
4. ĐẶT TÊN ("name"):
   - Ngắn gọn, chuẩn tiếng Việt, ưu tiên đọc đúng tên từ chú thích "Hình X..." hoặc mục gần nhất trên trang (VD: "Trò chơi Bật nhảy theo ô", "Xuất phát vai hướng chạy và lưng hướng chạy", "Động tác Vươn thở"). Không thêm từ thừa.`;

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction:
        'Bạn là bộ nhận diện tọa độ hình minh họa Sách Giáo Khoa GDTC Việt Nam chính xác cao. Chỉ trả về JSON đúng schema; không bao giờ tạo khung giả trên trang chỉ có chữ.',
      input: [
        {
          type: 'image',
          mime_type: parsedImg.mimeType,
          data: parsedImg.data,
        },
        {
          type: 'text',
          text: promptText,
        },
      ],
      generation_config: {
        thinking_level: 'low',
      },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            figures: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  box_2d: {
                    type: 'array',
                    items: { type: 'integer' },
                    description: '[ymin, xmin, ymax, xmax] normalized 0..1000',
                  },
                  name: { type: 'string' },
                  subFolder: {
                    type: 'string',
                    enum: [
                      'khoiDong',
                      'troChoiKhoiDong',
                      'kyThuat',
                      'luyenTap',
                      'troChoi',
                      'vanDung',
                    ],
                  },
                },
                required: ['box_2d', 'name', 'subFolder'],
              },
            },
          },
          required: ['figures'],
        },
      },
    });

    const rawText = interaction.output_text?.trim() || '{"figures":[]}';
    const parsed = JSON.parse(rawText);
    const rawList = Array.isArray(parsed?.figures) ? parsed.figures : [];

    const cleaned: DetectedFigureBox[] = [];
    for (const item of rawList.slice(0, 12)) {
      if (!item || !Array.isArray(item.box_2d) || item.box_2d.length < 4) continue;
      let ymin = clampCoord(item.box_2d[0]);
      let xmin = clampCoord(item.box_2d[1]);
      let ymax = clampCoord(item.box_2d[2]);
      let xmax = clampCoord(item.box_2d[3]);
      if (ymin > ymax) [ymin, ymax] = [ymax, ymin];
      if (xmin > xmax) [xmin, xmax] = [xmax, xmin];

      const w = xmax - xmin;
      const h = ymax - ymin;
      // Filter out tiny noise/icons (< 7.5% width or < 6% height) or accidental full-page wrapper (> 94% area)
      if (w < 75 || h < 60) continue;
      if (w > 965 && h > 940) continue;

      const box: [number, number, number, number] = [ymin, xmin, ymax, xmax];
      // Deduplicate heavily overlapping boxes (IoU > 0.72)
      if (cleaned.some((existing) => boxIoU(existing.box_2d, box) > 0.72)) continue;

      const rawSub = String(item.subFolder || 'kyThuat') as DetectedSubFolderType;
      const subFolder: DetectedSubFolderType = VALID_SUBFOLDERS.has(rawSub)
        ? rawSub
        : 'kyThuat';
      const cleanName =
        String(item.name || '').trim().slice(0, 120) ||
        `Hình minh họa SGK Lớp ${grade} (Trang ${pageNum})`;

      cleaned.push({
        box_2d: box,
        name: cleanName,
        subFolder,
        category: mapSubFolderToImageCategory(subFolder),
        confidence: 0.95,
      });
    }

    // Sort top-to-bottom, then left-to-right
    cleaned.sort((a, b) => {
      const rowDiff = a.box_2d[0] - b.box_2d[0];
      if (Math.abs(rowDiff) > 55) return rowDiff;
      return a.box_2d[1] - b.box_2d[1];
    });

    return {
      success: true,
      status: 200,
      source: 'gemini-helium-vision',
      figures: cleaned,
    };
  } catch (err: any) {
    return {
      success: false,
      status: 502,
      error: `Không thể nhận diện hình ảnh trang ${pageNum} bằng AI: ${String(err?.message || 'Lỗi kết nối').slice(0, 180)}`,
    };
  }
}
