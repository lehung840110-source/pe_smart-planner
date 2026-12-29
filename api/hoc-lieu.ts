import { GoogleGenAI, Type } from '@google/genai';

export const maxDuration = 60;

const ALLOWED_ASPECT_RATIOS = new Set(['1:1', '3:4', '4:3', '9:16', '16:9']);
const ALLOWED_IMAGE_SIZES = new Set(['1K', '2K', '4K']);
const ALLOWED_VIDEO_DURATIONS = new Set(['5s', '6s', '8s', '10s', '12s', '15s']);
const JOB_ID_REGEX = /^[A-Za-z0-9._:-]{6,180}$/;
const MAX_DECODED_IMAGE_BYTES = 4_200_000;
const BINARY_RESPONSE_BASE64_THRESHOLD = 3_100_000;

function getAiClient(): GoogleGenAI | null {
  const apiKey = (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '').trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// Dedicated v1beta client required by gemini-omni-1.2-flash Interactions API on @google/genai >= 3.x
function getVideoAiClient(): { client: GoogleGenAI; apiKey: string } | null {
  const apiKey = (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '').trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  return {
    apiKey,
    client: new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    }),
  };
}

function extractVideoFromInteraction(interaction: any): { data?: string; uri?: string; mime_type?: string } | null {
  if (interaction?.output_video?.data || interaction?.output_video?.uri) {
    return interaction.output_video;
  }
  for (const step of interaction?.steps ?? []) {
    if (step?.type === 'model_output') {
      for (const block of step?.content ?? []) {
        if (block?.type === 'video' && (block?.data || block?.uri)) {
          return block;
        }
      }
    }
  }
  return null;
}

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

function extractSafeImageDataUrl(input: unknown): { mimeType: string; data: string } | null {
  if (typeof input !== 'string') return null;
  const trimmed = input.trim();
  const match = /^data:(image\/(?:png|jpeg|jpg|webp));base64,([A-Za-z0-9+/=\s]+)$/i.exec(trimmed);
  if (!match) return null;
  const rawMime = match[1].toLowerCase();
  const mimeType = rawMime === 'image/jpg' ? 'image/jpeg' : rawMime;
  const base64Data = match[2].replace(/\s+/g, '');
  if (base64Data.length < 24) return null;
  const estimatedBytes = Math.floor((base64Data.length * 3) / 4);
  if (estimatedBytes > MAX_DECODED_IMAGE_BYTES) return null;
  return { mimeType, data: base64Data };
}

function getEducationLevelPeContext(level: string): string {
  if (level === 'thpt') {
    return 'Vietnamese high school student/athlete (grades 10-12, age 16-18) wearing neat Vietnamese school PE sportswear (clean polo/t-shirt, athletic shorts/track pants, sports sneakers)';
  }
  if (level === 'thcs') {
    return 'Vietnamese middle school student (grades 6-9, age 12-15) wearing neat Vietnamese school PE uniform (short-sleeve PE shirt, dark athletic shorts, white sports sneakers)';
  }
  return 'Vietnamese primary school student (grades 1-5, age 7-10) wearing neat Vietnamese primary school PE uniform (clean collared PE shirt, navy athletic shorts, white sneakers)';
}

function formatGeminiErrorForClient(err: any): { status: number; message: string } {
  const rawStatus = Number(err?.status || err?.code || 500);
  const rawMsg = String(err?.message || err || 'Lỗi kết nối dịch vụ AI');
  if (rawStatus === 403 || rawMsg.includes('PERMISSION_DENIED') || rawMsg.includes('API_KEY_INVALID')) {
    return {
      status: 403,
      message:
        'Khóa GEMINI_API_KEY trên Vercel chưa hợp lệ hoặc chưa được bật quyền cho mô hình ảnh/video này. Vui lòng kiểm tra mục Environment Variables trên Vercel và redeploy.',
    };
  }
  const lowerMsg = rawMsg.toLowerCase();
  if (lowerMsg.includes('spending cap') || lowerMsg.includes('spend cap')) {
    return {
      status: 429,
      message:
        'Dự án Google Cloud / API Key hiện đã chạm hạn mức chi tiêu tháng (Monthly spending cap) nên máy chủ AI tạm khóa lượt tạo video. Thầy/cô vui lòng tăng Spend Cap trong Google AI Studio / Google Cloud Billing hoặc đổi sang API Key khác rồi thử lại.',
    };
  }
  if (
    rawStatus === 429 ||
    rawMsg.includes('RESOURCE_EXHAUSTED') ||
    lowerMsg.includes('rate exceeded') ||
    lowerMsg.includes('rate limit') ||
    lowerMsg.includes('too many requests') ||
    lowerMsg.includes('quota')
  ) {
    return {
      status: 429,
      message:
        'Đã vượt giới hạn số lượt gọi Gemini API trong phút. Vui lòng đợi 30–60 giây rồi thử lại.',
    };
  }
  if (rawStatus === 503 || rawMsg.includes('UNAVAILABLE') || lowerMsg.includes('high demand') || lowerMsg.includes('overloaded')) {
    return {
      status: 503,
      message:
        'Máy chủ mô hình AI đang quá tải tạm thời (503). Thầy/cô hãy chọn chế độ Miễn phí (Vector SGK · Gemini 4 Hydrogen) để tạo hình ngay hoặc thử lại sau 15–30 giây.',
    };
  }
  if (rawStatus === 404 || rawMsg.includes('NOT_FOUND')) {
    return {
      status: 404,
      message: `Không tìm thấy mô hình AI yêu cầu (${rawMsg.slice(0, 140)}).`,
    };
  }
  return {
    status: rawStatus >= 400 && rawStatus < 600 ? rawStatus : 500,
    message: rawMsg.slice(0, 280),
  };
}

function isAllowedGoogleMediaUri(rawUri: string): boolean {
  try {
    const parsed = new URL(rawUri);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return (
      host.endsWith('.googleapis.com') ||
      host.endsWith('.googleusercontent.com') ||
      host === 'storage.googleapis.com'
    );
  } catch {
    return false;
  }
}

function resolveRoutePath(request: Request): string {
  const url = new URL(request.url);
  const queryRoute = (url.searchParams.get('route') || '').trim().replace(/^\/+|\/+$/g, '');
  if (queryRoute) return queryRoute;
  const pathAfterPrefix = url.pathname.replace(/^\/api\/hoc-lieu\/?/, '').replace(/^\/+|\/+$/g, '');
  return pathAfterPrefix;
}

async function parseJsonBody(request: Request): Promise<Record<string, any> | null> {
  try {
    const parsed = await request.json();
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, any>;
    }
    return null;
  } catch {
    return null;
  }
}

async function handleAnalyzeReference(request: Request, client: GoogleGenAI): Promise<Response> {
  const body = await parseJsonBody(request);
  if (!body) {
    return jsonResponse({ error: 'Dữ liệu gửi lên không hợp lệ.' }, 400);
  }

  const parsedImg = extractSafeImageDataUrl(body.referenceImage);
  if (!parsedImg) {
    return jsonResponse(
      { error: 'Vui lòng chọn ảnh tham chiếu hợp lệ (PNG/JPG/WebP dưới 4MB).' },
      400
    );
  }

  const educationLevel = String(body.educationLevel || 'primary').slice(0, 20);
  const sportTopic = String(body.sportTopic || '').trim().slice(0, 120);
  const levelLabel =
    educationLevel === 'thpt'
      ? 'THPT (Lớp 10–12)'
      : educationLevel === 'thcs'
        ? 'THCS (Lớp 6–9)'
        : 'Tiểu học (Lớp 1–5)';

  try {
    const analyzePayload = {
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: parsedImg.mimeType,
              data: parsedImg.data,
            },
          },
          {
            text: `Bạn là Tổng chủ biên & chuyên gia Sách Giáo Viên (SGV) Giáo dục thể chất (GDTC) phổ thông Việt Nam chuẩn Chương trình GDPT 2018 cấp ${levelLabel}${sportTopic ? `, chuyên đề ${sportTopic}` : ''}.
Hãy quan sát THẬT KỸ ảnh tham chiếu này và phân tích NGHIÊM NGẶT theo đúng luật chơi / kỹ thuật trong Sách giáo viên GDTC, quy luật vật lý thực tế, thể chất, thể lực, không gian và bối cảnh sân trường Việt Nam.

NGUYÊN TẮC BẮT BUỘC:
1. PHÂN LOẠI CHÍNH XÁC BẢN CHẤT BÀI HỌC (contentCategory):
   - "game" (Trò chơi vận động — VD: Cướp cờ, Chạy tiếp sức, Mèo đuổi chuột, Nhảy ô, Ném bóng trúng đích...):
     + Tốc độ thực hiện PHẢI NHANH NHẸN, LINH HOẠT, PHẢN XẠ CHÍNH XÁC, TỐC ĐỘ THẬT ĐÚNG LUẬT CHƠI (tuyệt đối không đi bộ chậm rãi!).
     + Chỉ vẽ đúng sân chơi, số học sinh, đội hình và dụng cụ có trong luật chơi SGV (KHÔNG thêm vạch "Đích", cọc nấm thừa hay cảnh đi vòng trụ không có trong SGV).
   - "technique" (Thị phạm kỹ thuật động tác):
     + Nếu ảnh tham chiếu có nhiều nhịp/cử động (Nhịp 1, Nhịp 2, Nhịp 3...): phân tích tách bạch từng nhịp (rõ chân nào bước, chân nào đứng yên trụ chắc, gối khuỵu hay thẳng, tay co hay dang ngang, lòng bàn tay hướng đâu). Trong videoPrompt ghi rõ: thực hiện dứt khoát từng cử động rồi dừng giữ tư thế đứng yên 3 giây (2 chân đặt sát mặt sân đứng yên hoàn toàn, không nhấp chân hay bước qua lại liên tục) trước khi chuyển sang cử động tiếp theo.
     + Cảnh 1 (role "slow_breakdown"): Thị phạm CHẬM RÃI, tách rõ từng cử động và dừng giữ tĩnh ~3 giây cuối mỗi cử động chuẩn SGV.
     + Cảnh 2 (role "realtime_flow"): Thực hiện LIỀN MẠCH, DỨT KHOÁT Ở TỐC ĐỘ THỰC TẾ trên cùng sân tập & học sinh đó.
     + Chỉ thêm Cảnh 3 (role "return_finish") NẾU bài SGV thực sự có pha vòng về vị trí cũ.
2. CHỐNG BỊA ĐẶT BỐI CẢNH & DỤNG CỤ: Liệt kê chính xác allowedEquipment và forbiddenElements (cấm khung thành bóng đá, cột bóng rổ, cọc nấm/vật cản thừa nếu không thuộc bài học).
3. LỜI KHẨU LỆNH NGẮN GỌN ĐÚNG KHUNG GIÂY: Cảnh 5s–6s tối đa 10–15 từ; Cảnh 8s tối đa 15–21 từ.

Trả về JSON gồm: contentCategory ("game"|"technique"), title, suggestedTopic, postureAnalysis, keyTeachingPoints, sgkTechnicalGuide, teacherCommandScript, imagePrompt, videoPrompt, sceneBible (settingDescription, allowedEquipment[], forbiddenElements[], charactersAndFormation, physicsAndTempo), và storyboardScenes (2–3 cảnh liên kết liền mạch trên cùng sân tập).`,
          },
        ],
      },
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            contentCategory: { type: Type.STRING },
            title: { type: Type.STRING },
            suggestedTopic: { type: Type.STRING },
            postureAnalysis: { type: Type.STRING },
            keyTeachingPoints: { type: Type.STRING },
            sgkTechnicalGuide: { type: Type.STRING },
            teacherCommandScript: { type: Type.STRING },
            imagePrompt: { type: Type.STRING },
            videoPrompt: { type: Type.STRING },
            sceneBible: {
              type: Type.OBJECT,
              properties: {
                settingDescription: { type: Type.STRING },
                allowedEquipment: { type: Type.ARRAY, items: { type: Type.STRING } },
                forbiddenElements: { type: Type.ARRAY, items: { type: Type.STRING } },
                charactersAndFormation: { type: Type.STRING },
                physicsAndTempo: { type: Type.STRING },
              },
            },
            storyboardScenes: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  role: { type: Type.STRING },
                  duration: { type: Type.STRING },
                  visualPrompt: { type: Type.STRING },
                  teacherScript: { type: Type.STRING },
                },
              },
            },
          },
        },
      },
    };

    let response: any;
    try {
      response = await client.models.generateContent({
        model: 'gemini-4-neon',
        ...analyzePayload,
      });
    } catch (neonErr: any) {
      const m = String(neonErr?.message || '').toLowerCase();
      if (m.includes('spending cap') || m.includes('spend cap')) throw neonErr;
      response = await client.models.generateContent({
        model: 'gemini-4-hydrogen',
        ...analyzePayload,
      });
    }

    const parsed = JSON.parse((response.text || '{}').trim());
    const combinedCheck = `${parsed.suggestedTopic || sportTopic || ''} ${parsed.title || ''}`.toLowerCase();
    const resolvedCategory =
      parsed.contentCategory === 'game' || parsed.contentCategory === 'technique'
        ? parsed.contentCategory
        : combinedCheck.includes('trò chơi') || combinedCheck.includes('cướp cờ') || combinedCheck.includes('tiếp sức')
          ? 'game'
          : 'technique';
    const allowedRoles = new Set([
      'slow_breakdown',
      'realtime_flow',
      'game_setup',
      'game_action',
      'game_finish',
      'intro_ready',
      'main_technique',
      'return_finish',
    ]);
    const allowedSceneDurs = new Set(['5s', '6s', '8s', '10s', '12s', '15s']);
    const rawScenes = Array.isArray(parsed.storyboardScenes) ? parsed.storyboardScenes : [];
    const normalizedScenes = rawScenes
      .slice(0, 6)
      .map((sc: any, idx: number) => ({
        title:
          String(sc?.title || '').trim() ||
          (resolvedCategory === 'game'
            ? idx === 0
              ? 'Cảnh 1: Đội hình chuẩn bị & Hiệu lệnh bắt đầu'
              : idx === 1
                ? 'Cảnh 2: Lượt chơi thực tế (Nhanh, chính xác)'
                : 'Cảnh 3: Ghi điểm & Kết thúc lượt chơi đúng luật'
            : idx === 0
              ? 'Cảnh 1: Thị phạm chậm & Phân tích kỹ thuật chuẩn SGV'
              : 'Cảnh 2: Thực hiện liền mạch nhịp nhàng tốc độ thực tế'),
        role: allowedRoles.has(String(sc?.role))
          ? String(sc.role)
          : resolvedCategory === 'game'
            ? idx === 0
              ? 'game_setup'
              : idx === 1
                ? 'game_action'
                : 'game_finish'
            : idx === 0
              ? 'slow_breakdown'
              : 'realtime_flow',
        duration: allowedSceneDurs.has(String(sc?.duration))
          ? String(sc.duration)
          : idx === 1
            ? '8s'
            : '5s',
        visualPrompt: String(sc?.visualPrompt || '').trim(),
        teacherScript: String(sc?.teacherScript || '').trim(),
      }))
      .filter((s: any) => s.visualPrompt || s.teacherScript);

    const rawBible = parsed.sceneBible && typeof parsed.sceneBible === 'object' ? parsed.sceneBible : {};

    return jsonResponse({
      success: true,
      contentCategory: resolvedCategory,
      title: String(parsed.title || '').trim(),
      suggestedTopic: String(parsed.suggestedTopic || '').trim(),
      postureAnalysis: String(parsed.postureAnalysis || '').trim(),
      keyTeachingPoints: String(parsed.keyTeachingPoints || '').trim(),
      sgkTechnicalGuide: String(parsed.sgkTechnicalGuide || '').trim(),
      teacherCommandScript: String(parsed.teacherCommandScript || '').trim(),
      imagePrompt: String(parsed.imagePrompt || '').trim(),
      videoPrompt: String(parsed.videoPrompt || '').trim(),
      sceneBible: {
        contentCategory: resolvedCategory,
        settingDescription: String(rawBible.settingDescription || '').trim(),
        allowedEquipment: Array.isArray(rawBible.allowedEquipment) ? rawBible.allowedEquipment : [],
        forbiddenElements: Array.isArray(rawBible.forbiddenElements) ? rawBible.forbiddenElements : [],
        charactersAndFormation: String(rawBible.charactersAndFormation || '').trim(),
        physicsAndTempo: String(rawBible.physicsAndTempo || '').trim(),
      },
      storyboardScenes: normalizedScenes,
    });
  } catch (err: any) {
    const formatted = formatGeminiErrorForClient(err);
    return jsonResponse({ error: formatted.message }, formatted.status);
  }
}

function resolvePeSvgDimensions(aspectRatio: string, imageSize: string): { width: number; height: number } {
  const scale = imageSize === '4K' ? 2 : imageSize === '2K' ? 1.3333 : 1;
  const baseMap: Record<string, [number, number]> = {
    '4:3': [1200, 900],
    '1:1': [1024, 1024],
    '16:9': [1280, 720],
    '3:4': [900, 1200],
    '9:16': [720, 1280],
  };
  const [bw, bh] = baseMap[aspectRatio] || baseMap['4:3'];
  return {
    width: Math.round(bw * scale),
    height: Math.round(bh * scale),
  };
}

function extractAndSanitizeSvgMarkup(rawText: string, width: number, height: number): string | null {
  if (!rawText) return null;
  const cleaned = rawText
    .replace(/```(?:svg|xml|html)?/gi, '')
    .replace(/```/g, '')
    .trim();
  const svgMatch = /<svg\b[\s\S]*?<\/svg>/i.exec(cleaned);
  if (!svgMatch) return null;
  let svg = svgMatch[0]
    .replace(/<script\b[\s\S]*?<\/script>/gi, '')
    .replace(/<foreignObject\b[\s\S]*?<\/foreignObject>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/(?:xlink:)?href\s*=\s*(?:"(?:javascript:|https?:|\/\/)[^"]*"|'(?:javascript:|https?:|\/\/)[^']*')/gi, '');

  const openTagMatch = /^<svg\b([^>]*)>/i.exec(svg);
  if (!openTagMatch) return null;
  let attrs = openTagMatch[1];
  if (!/\bxmlns\s*=/i.test(attrs)) {
    attrs += ' xmlns="http://www.w3.org/2000/svg"';
  }
  if (!/\bviewBox\s*=/i.test(attrs)) {
    attrs += ` viewBox="0 0 ${width} ${height}"`;
  }
  if (/\bwidth\s*=/i.test(attrs)) {
    attrs = attrs.replace(/\bwidth\s*=\s*(?:"[^"]*"|'[^']*')/i, `width="${width}"`);
  } else {
    attrs += ` width="${width}"`;
  }
  if (/\bheight\s*=/i.test(attrs)) {
    attrs = attrs.replace(/\bheight\s*=\s*(?:"[^"]*"|'[^']*')/i, `height="${height}"`);
  } else {
    attrs += ` height="${height}"`;
  }
  svg = `<svg${attrs}>${svg.slice(openTagMatch[0].length)}`;
  return svg;
}

async function handleGenerateImage(request: Request, client: GoogleGenAI): Promise<Response> {
  const body = await parseJsonBody(request);
  if (!body) {
    return jsonResponse({ error: 'Dữ liệu yêu cầu tạo ảnh không hợp lệ.' }, 400);
  }

  const parsedImg = body.referenceImage ? extractSafeImageDataUrl(body.referenceImage) : null;
  const prompt = String(body.prompt || '').trim().slice(0, 4000);
  const isEnLang = String(body.language || 'vi').toLowerCase() === 'en';
  const resolvedEngine = String(body.imageEngine || 'free_vector') === 'lite_image' ? 'lite_image' : 'free_vector';

  if (!parsedImg && !prompt) {
    return jsonResponse(
      {
        error: isEnLang
          ? 'Please upload a reference image or describe the PE exercise.'
          : 'Vui lòng chọn ảnh tham chiếu hoặc nhập mô tả động tác GDTC.',
      },
      400
    );
  }

  const stylePreset = String(body.stylePreset || 'sgk_vector').slice(0, 40);
  const educationLevel = String(body.educationLevel || 'primary').slice(0, 20);
  const sportTopic = String(body.sportTopic || '').trim().slice(0, 120);
  const safeRatio = ALLOWED_ASPECT_RATIOS.has(String(body.aspectRatio))
    ? String(body.aspectRatio)
    : '4:3';
  const safeSize = ALLOWED_IMAGE_SIZES.has(String(body.imageSize))
    ? String(body.imageSize)
    : '2K';

  const subjectDesc = getEducationLevelPeContext(educationLevel);
  const styleInstructions: Record<string, string> = {
    sgk_vector:
      'Clean, crisp Vietnamese Physical Education textbook educational illustration (chuẩn tranh SGK GDPT 2018), pure bright white background (#FFFFFF), ultra-sharp clean vector-like ink outlines, vibrant flat-shaded colors, anatomically accurate limb angles, clear subtle directional arrows if helpful, zero watermarks, print-ready 300 DPI clarity.',
    photo_court:
      'Crisp educational sports illustration on a clean sunny school sports courtyard / gymnasium with painted court lines, sharp focus on exact body posture and technique, natural daylight, authentic athletic proportions, clean uncluttered background, zero watermarks.',
    sequence_4beat:
      'Clean educational Physical Education 4-step movement breakdown sheet on pure white background, arranged left-to-right in 4 clear sequential poses showing the exact biomechanical progression of the exercise, subtle curved red/blue motion arrows showing limb trajectory, crisp textbook illustration style.',
    poster_print:
      'High-contrast large-format printable PE wall chart illustration (40x60cm poster quality, 300 DPI crispness), pure clean studio background, bold clear silhouette and accurate joint/limb alignment, vivid colors.',
  };

  const selectedStyle = styleInstructions[stylePreset] || styleInstructions.sgk_vector;
  const fullPrompt = [
    parsedImg
      ? 'Strictly preserve the exact physical education exercise posture, body geometry, limb angles, equipment, and ALL painted ground/court markings (starting line "XP", straight/zigzag/curved path lines, lanes, cones, obstacles, baskets, finish/turnaround line "Đích") shown in the attached reference image, while upgrading visual quality into a professional Physical Education (GDTC) digital teaching visual.'
      : 'Create a professional, anatomically accurate Physical Education (GDTC) teaching illustration with crisp, clearly visible painted white court lines and exercise markings on the ground when applicable.',
    `Subject: ${subjectDesc}.`,
    sportTopic ? `Sport / PE topic: ${sportTopic}.` : '',
    prompt ? `Specific movement, court markings & details: ${prompt}.` : '',
    'Court & spatial accuracy: If the exercise uses a track, course, starting line, path line, or obstacles, draw crisp painted court lines and clear markers directly on the ground so students can follow the exact path.',
    `Visual style & quality: ${selectedStyle}`,
  ]
    .filter(Boolean)
    .join('\n');

  try {
    // ENGINE 1 (DEFAULT · 100% FREE TIER): Gemini 4 Hydrogen Vector Textbook Illustration
    if (resolvedEngine === 'free_vector') {
      const dims = resolvePeSvgDimensions(safeRatio, safeSize);
      const svgSystemInstruction = [
        'You are an award-winning Physical Education textbook vector illustrator (chuyên gia vẽ tranh minh họa SGK GDTC chuẩn 300 DPI).',
        'Your job is to output ONLY one complete, self-contained, richly detailed SVG illustration (<svg xmlns="http://www.w3.org/2000/svg" ...>...</svg>).',
        'QUALITY STANDARDS:',
        '- NEVER draw crude stick figures! Draw expressive, well-proportioned illustrated human characters using layered smooth <path>, <ellipse>, <circle>, <rect>, and <linearGradient> shapes: head, neat hair, friendly face, collared PE sports shirt, athletic shorts, distinct upper/lower arms & legs with natural knee/elbow bends, hands, athletic sneakers, and soft elliptical ground shadows.',
        '- Accurately depict the exact exercise posture, relay game formation, equipment (balls, hoops, cones, boxes, flags, batons, nets), and court ground lines ("XP", "Đích", lanes, circles) matching the prompt and any attached reference image.',
        '- Include clean curved directional motion arrows (with <defs><marker> arrowheads) in vibrant red/blue when showing movement trajectory or relay paths.',
        '- If stylePreset is "sequence_4beat", organize the canvas into 4 neat left-to-right framed panels (1, 2, 3, 4) showing the exact 4-step sequence.',
        '- Return ONLY valid raw <svg>...</svg> markup with zero markdown explanations or extra text.',
      ].join('\n');

      const svgPrompt = [
        `Canvas viewBox: "0 0 ${dims.width} ${dims.height}" (aspect ratio ${safeRatio}, crisp ${safeSize} vector export).`,
        `Style preset: ${stylePreset}.`,
        fullPrompt,
        'Output ONLY the complete <svg ...>...</svg> markup now.',
      ].join('\n\n');

      const interactionInput: Array<any> = [];
      if (parsedImg) {
        interactionInput.push({
          type: 'image',
          mime_type: parsedImg.mimeType,
          data: parsedImg.data,
        });
      }
      interactionInput.push({ type: 'text', text: svgPrompt });

      const interaction = await client.interactions.create({
        model: 'gemini-4-hydrogen',
        system_instruction: svgSystemInstruction,
        input: interactionInput,
        store: false,
      });

      const sanitizedSvg = extractAndSanitizeSvgMarkup(interaction.output_text || '', dims.width, dims.height);
      if (!sanitizedSvg) {
        return jsonResponse(
          {
            error: isEnLang
              ? 'Free Vector AI did not return a valid illustration. Please adjust the description and try again.'
              : 'Mô hình vẽ miễn phí chưa trả về đồ họa hợp lệ ở lượt này. Thầy/cô vui lòng thử bấm tạo lại nhé.',
          },
          502
        );
      }

      const svgBase64 = Buffer.from(sanitizedSvg, 'utf-8').toString('base64');
      return jsonResponse({
        success: true,
        imageDataUrl: `data:image/svg+xml;base64,${svgBase64}`,
        mimeType: 'image/svg+xml',
        model: 'gemini-4-hydrogen (Miễn phí · Vector SGK)',
        engine: 'free_vector',
        resolution: safeSize,
        aspectRatio: safeRatio,
        notes: isEnLang
          ? 'Generated with Free-Tier Gemini 4 Hydrogen Vector Engine.'
          : 'Đã tạo bằng mô hình Miễn phí 0đ (Gemini 4 Hydrogen Vector SGK — sắc nét chuẩn in 2K/4K).',
      });
    }

    // ENGINE 2 (OPTIONAL): Lightweight Raster AI via gemini-3.1-flash-lite-image
    const interactionInput: Array<any> = [];
    if (parsedImg) {
      interactionInput.push({
        type: 'image',
        mime_type: parsedImg.mimeType,
        data: parsedImg.data,
      });
    }
    interactionInput.push({ type: 'text', text: fullPrompt });

    let interaction: any = null;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        interaction = await client.interactions.create({
          model: 'gemini-3.1-flash-lite-image',
          input: interactionInput,
          response_format: {
            type: 'image',
            aspect_ratio: safeRatio as any,
          },
          store: false,
        });
        break;
      } catch (e: any) {
        const status = Number(e?.status || e?.code || 0);
        const msg = String(e?.message || '').toLowerCase();
        if (attempt === 0 && (status === 503 || msg.includes('unavailable') || msg.includes('high demand'))) {
          await new Promise((r) => setTimeout(r, 1600));
          continue;
        }
        throw e;
      }
    }

    let rawBase64 = '';
    let mimeType = 'image/png';
    let notes = '';

    const outImg = interaction?.output_image;
    if (outImg?.data) {
      mimeType = outImg.mime_type || 'image/png';
      rawBase64 = outImg.data;
    } else {
      for (const step of interaction?.steps ?? []) {
        if (step?.type === 'model_output') {
          for (const block of step?.content ?? []) {
            if (block?.type === 'image' && block?.data && !rawBase64) {
              mimeType = block.mime_type || 'image/png';
              rawBase64 = block.data;
            } else if (block?.type === 'text' && block?.text) {
              notes += block.text;
            }
          }
        }
      }
    }

    if (!rawBase64) {
      return jsonResponse(
        {
          error:
            'Mô hình AI không trả về dữ liệu hình ảnh. Vui lòng điều chỉnh mô tả động tác hoặc chuyển sang chế độ Miễn phí (Vector SGK) và thử lại.',
        },
        502
      );
    }

    if (rawBase64.length >= BINARY_RESPONSE_BASE64_THRESHOLD) {
      const binBuf = Buffer.from(rawBase64, 'base64');
      return new Response(new Uint8Array(binBuf), {
        status: 200,
        headers: {
          'Content-Type': mimeType,
          'Content-Length': String(binBuf.length),
          'Cache-Control': 'no-store',
          'X-Content-Type-Options': 'nosniff',
          'X-HocLieu-Binary': '1',
          'X-HocLieu-Model': 'gemini-3.1-flash-lite-image',
          'X-HocLieu-Resolution': safeSize,
          'X-HocLieu-AspectRatio': safeRatio,
        },
      });
    }

    return jsonResponse({
      success: true,
      imageDataUrl: `data:${mimeType};base64,${rawBase64}`,
      mimeType,
      model: 'gemini-3.1-flash-lite-image',
      engine: 'lite_image',
      resolution: safeSize,
      aspectRatio: safeRatio,
      notes: notes.trim(),
    });
  } catch (err: any) {
    const formatted = formatGeminiErrorForClient(err);
    return jsonResponse({ error: formatted.message }, formatted.status);
  }
}

async function handleGenerateFreeVideo(request: Request, client: GoogleGenAI): Promise<Response> {
  const body = await parseJsonBody(request);
  if (!body) {
    return jsonResponse({ error: 'Dữ liệu yêu cầu tạo video miễn phí không hợp lệ.' }, 400);
  }

  const isEnLang = String(body.language || 'vi').toLowerCase() === 'en';
  const parsedImg = body.referenceImage ? extractSafeImageDataUrl(body.referenceImage) : null;
  const prompt = String(body.prompt || '').trim().slice(0, 3000);
  const title = String(body.title || '').trim().slice(0, 180);
  const sportTopic = String(body.sportTopic || '').trim().slice(0, 120);
  const educationLevel = String(body.educationLevel || 'primary').slice(0, 20);
  if (!parsedImg && !prompt && !title) {
    return jsonResponse(
      {
        error: isEnLang
          ? 'Please upload a reference image or describe the PE exercise.'
          : 'Vui lòng chọn ảnh tham chiếu hoặc nhập mô tả động tác GDTC.',
      },
      400
    );
  }

  const safeRatio: '16:9' | '9:16' = String(body.aspectRatio) === '9:16' ? '9:16' : '16:9';
  const dims = safeRatio === '9:16' ? { width: 720, height: 1280 } : { width: 1280, height: 720 };
  const parsedDur = parseInt(String(body.duration || '10'), 10);
  const safeDurationSec = Number.isFinite(parsedDur) ? Math.max(8, Math.min(16, parsedDur)) : 10;
  const subjectDesc = getEducationLevelPeContext(educationLevel);

  const systemInstruction = [
    'You are an expert Physical Education motion-storyboard illustrator creating a 4-keyframe animated instructional video sequence.',
    'Return ONLY a valid JSON object matching the schema with EXACTLY 4 sequential keyframes (stepNumber 1, 2, 3, 4).',
    `Each keyframe MUST contain a complete, self-contained, richly illustrated <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${dims.width} ${dims.height}" width="${dims.width}" height="${dims.height}">...</svg> showing progressive motion across 4 beats:`,
    '- Step 1: Starting/Ready stance with clean court lines and equipment.',
    '- Step 2: Initiation / Mid-action with curved red/blue directional arrows.',
    '- Step 3: Peak execution / Key technical checkpoint.',
    '- Step 4: Follow-through / Finish & recovery stance.',
    'Keep character identity, uniform colors, and court background CONSISTENT across all 4 frames. NEVER draw stick figures — draw smooth illustrated figures.',
    isEnLang
      ? 'Write concise English step labels (<= 34 chars) and clear coaching cues (<= 88 chars).'
      : 'Viết nhãn nhịp tiếng Việt ngắn gọn (<= 34 ký tự) và phụ đề hướng dẫn kỹ thuật tiếng Việt rõ ràng (<= 88 ký tự).',
  ].join('\n');

  const userText = [
    `Exercise / Game Title: ${title || sportTopic || 'PE Demonstration'}`,
    `Topic: ${sportTopic || 'General PE'}`,
    `Subject: ${subjectDesc}`,
    `Canvas: ${dims.width}x${dims.height} (${safeRatio})`,
    `Movement Details: ${prompt || title}`,
    'Generate the 4 sequential SVG keyframes + step labels + coaching cues in JSON now.',
  ].join('\n');

  const interactionInput: Array<any> = [];
  if (parsedImg) {
    interactionInput.push({
      type: 'image',
      mime_type: parsedImg.mimeType,
      data: parsedImg.data,
    });
  }
  interactionInput.push({ type: 'text', text: userText });

  try {
    const interaction = await client.interactions.create({
      model: 'gemini-4-hydrogen',
      system_instruction: systemInstruction,
      input: interactionInput,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            videoTitle: { type: 'string' },
            frames: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  stepNumber: { type: 'integer' },
                  label: { type: 'string' },
                  cue: { type: 'string' },
                  svgMarkup: { type: 'string' },
                },
                required: ['stepNumber', 'label', 'cue', 'svgMarkup'],
              },
            },
          },
          required: ['videoTitle', 'frames'],
        },
      },
    });

    const parsed = JSON.parse((interaction.output_text || '{}').trim());
    const rawFrames = Array.isArray(parsed?.frames) ? parsed.frames.slice(0, 4) : [];
    const frames = rawFrames
      .map((f: any, idx: number) => {
        const cleanSvg = extractAndSanitizeSvgMarkup(String(f?.svgMarkup || ''), dims.width, dims.height);
        if (!cleanSvg) return null;
        return {
          stepNumber: Number(f?.stepNumber) || idx + 1,
          label: String(f?.label || (isEnLang ? `Step ${idx + 1}` : `Nhịp ${idx + 1}`)).trim().slice(0, 48),
          cue: String(f?.cue || '').trim().slice(0, 120),
          svgDataUrl: `data:image/svg+xml;base64,${Buffer.from(cleanSvg, 'utf-8').toString('base64')}`,
        };
      })
      .filter(Boolean);

    if (frames.length === 0) {
      return jsonResponse(
        {
          error: isEnLang
            ? 'Free Video AI did not return valid animation frames. Please try again.'
            : 'Mô hình Video miễn phí chưa dựng được khung hình hợp lệ. Thầy/cô vui lòng bấm thử lại nhé.',
        },
        502
      );
    }

    return jsonResponse({
      success: true,
      videoTitle: String(parsed?.videoTitle || title || sportTopic || 'Video Thị Phạm GDTC').trim(),
      frames,
      aspectRatio: safeRatio,
      durationSec: safeDurationSec,
      model: 'gemini-4-hydrogen (Miễn phí · Video 4 Nhịp)',
      engine: 'free_anim',
    });
  } catch (err: any) {
    const formatted = formatGeminiErrorForClient(err);
    return jsonResponse({ error: formatted.message }, formatted.status);
  }
}

async function handleGenerateVideo(request: Request, client: GoogleGenAI): Promise<Response> {
  const body = await parseJsonBody(request);
  if (!body) {
    return jsonResponse({ error: 'Dữ liệu yêu cầu tạo video không hợp lệ.' }, 400);
  }

  const parsedImg = body.referenceImage ? extractSafeImageDataUrl(body.referenceImage) : null;
  const prompt = String(body.prompt || '').trim().slice(0, 4000);
  if (!parsedImg && !prompt) {
    return jsonResponse(
      { error: 'Vui lòng chọn ảnh tham chiếu hoặc nhập mô tả động tác GDTC để tạo video.' },
      400
    );
  }

  const motionPreset = String(body.motionPreset || 'step_hold_3s').slice(0, 40);
  const safeHoldSec = Number.isFinite(Number(body.stepHoldSeconds))
    ? Math.max(1.5, Math.min(5, Number(body.stepHoldSeconds)))
    : 3;
  const educationLevel = String(body.educationLevel || 'primary').slice(0, 20);
  const sportTopic = String(body.sportTopic || '').trim().slice(0, 120);
  const safeRatio = body.aspectRatio === '9:16' ? '9:16' : '16:9';
  const rawDur = String(body.duration || '10s');
  const safeDuration = ALLOWED_VIDEO_DURATIONS.has(rawDur)
    ? rawDur
    : rawDur === '20s' || rawDur === '25s' || rawDur === '30s'
      ? '15s'
      : '10s';
  const safeDurationSec = parseInt(safeDuration, 10) || 10;
  const safeResolution =
    body.resolution === '4k' ? '4k' : body.resolution === '1080p' ? '1080p' : '720p';

  const subjectDesc = getEducationLevelPeContext(educationLevel);
  const motionInstructions: Record<string, string> = {
    step_hold_3s:
      'Rock-solid locked-off straight-front fixed tripod camera capturing full body head-to-toe (including both sneakers clearly planted on the concrete ground) in crisp bright daylight Vietnamese schoolyard. ZERO camera pan, ZERO zoom so every decisive pose snap and static hold is unmistakably clear.',
    standard_demo:
      'Steady, full-body Physical Education instructional demonstration at clear teaching pace, elevated wide-angle locked tripod camera so students can observe the entire marked court, grounded footwork, torso posture, and full path clearly, bright daylight Vietnamese school sports yard, crisp realistic biomechanics.',
    slow_motion:
      'Educational slow-motion technique analysis video of the exact Physical Education movement on a clearly marked school sports court, crisp sharp detail of joint angles, grounded foot placement along the painted lines, and balance transition, stable fixed wide camera.',
    school_practice:
      'Authentic lively Vietnamese school Physical Education class demonstration on a sunlit marked schoolyard concrete/asphalt court, clear full-body wide framing showing the entire marked track and obstacles from start to finish and back, natural realistic motion.',
    front_side_clear:
      'Clean bright instructional sports demonstration with unobstructed full-body wide framing, clearly painted white court lines on the floor, controlled decisive athletic rhythm, exact technical execution matching the reference pose, zero sudden camera cuts, no distorted limbs.',
  };

  const isGame =
    body.contentCategory === 'game' ||
    `${sportTopic} ${prompt}`.toLowerCase().includes('trò chơi') ||
    `${sportTopic} ${prompt}`.toLowerCase().includes('cướp cờ') ||
    `${sportTopic} ${prompt}`.toLowerCase().includes('tiếp sức');
  const isStepHoldMode = !isGame && motionPreset === 'step_hold_3s';
  const holdStr = Number.isInteger(safeHoldSec) ? `${safeHoldSec}.0` : safeHoldSec.toFixed(1);
  const targetBeatsInClip = Math.max(
    2,
    Math.min(8, Math.floor(Math.max(3, safeDurationSec - 1.0) / (safeHoldSec + 0.7)))
  );
  const stepHoldDirective = isStepHoldMode
    ? [
        `MANDATORY CRISP STEP-AND-HOLD PEDAGOGICAL CADENCE (DỨT KHOÁT TỪNG CỬ ĐỘNG · DỪNG GIỮ TĨNH ${holdStr}s MỖI NHỊP):`,
        `- Execute ~${targetBeatsInClip} crystal-clear sequential textbook beats within ${safeDurationSec}s (DO NOT cram or rush): start motionless in ready stance (~1.0s), SNAP decisively (~0.6s) into Beat 1, then FREEZE THE ENTIRE BODY COMPLETELY STILL for a full ${holdStr} seconds like a live pause-frame, then SNAP decisively (~0.6s) into Beat 2 and FREEZE for ${holdStr} seconds, repeating sequentially until the clip ends.`,
        `- ZERO CONTINUOUS FOOT SHUFFLING OR BOUNCING (CRITICAL): During EVERY ${holdStr}-second hold, BOTH sneaker soles MUST remain planted 100% flat and dead-still on the concrete ground. STRICTLY FORBID marching in place, stepping back and forth, knee bobbing, or swaying. Move ONLY the exact foot required by the textbook during the brisk 0.6s transition, then immediately plant and lock both feet motionless.`,
        `- Lock elbows, wrists/palms, knees, and shoulders at exact textbook angles so every movement is immediately recognizable even without viewing the textbook diagram.`,
      ].join('\n')
    : '';
  const bible = body.sceneBible && typeof body.sceneBible === 'object' ? body.sceneBible : null;
  const selectedMotion = motionInstructions[motionPreset] || motionInstructions.step_hold_3s;
  const fullVideoPrompt = [
    parsedImg
      ? 'Transform the attached Vietnamese Physical Education (SGV/SGK) reference image into a realistic, SGV-accurate, full-frame instructional video on a clean sunlit Vietnamese schoolyard. Strictly preserve the exact number of students, formation, uniforms, court markings, and ONLY the equipment shown in the reference image.'
      : 'Create a realistic, SGV-accurate Vietnamese Physical Education (GDTC) instructional video on a clean sunlit Vietnamese schoolyard.',
    `FULL-BLEED EDGE-TO-EDGE ${safeRatio} FRAMING: Fill 100% of the ${safeRatio} video frame edge-to-edge. STRICTLY NO black pillarbox sidebars, NO letterboxing, NO white borders.`,
    bible?.settingDescription ? `LOCKED SETTING: ${bible.settingDescription}` : '',
    bible?.charactersAndFormation ? `LOCKED STUDENTS & FORMATION: ${bible.charactersAndFormation}` : `Subject: ${subjectDesc}.`,
    bible?.allowedEquipment?.length
      ? `STRICT EQUIPMENT WHITELIST (ONLY RENDER THESE): ${bible.allowedEquipment.join('; ')}.`
      : 'STRICT EQUIPMENT WHITELIST: Render ONLY court markings and equipment required by this exact SGV lesson.',
    'STRICTLY FORBIDDEN PROPS: NEVER hallucinate soccer goals, basketball hoops, extra orange cones, plastic stools, or unrequested "XP"/"Đích" labels that do not belong to this SGV lesson.',
    'SOLID-BODY PHYSICS: Every physical object is 100% solid and impenetrable. Students NEVER clip or walk through objects or through each other.',
    isGame
      ? 'MOVEMENT GAME AUTHENTICITY (REAL FAST SPEED): Perform at authentic, fast, agile, competitive real-world game speed with quick sprinting, sharp reflexes, and exact SGV rules. STRICTLY FORBID slow-motion walking or invented cone detours.'
      : 'TEXTBOOK PE TECHNIQUE FORM: Perform strictly according to SGV biomechanics with crisp decisive posture, firmly planted footwork (zero idle shuffling), natural athletic physics, and zero fabricated steps outside SGV.',
    stepHoldDirective,
    sportTopic ? `PE topic: ${sportTopic}.` : '',
    prompt ? `Exact SGV movement & rules: ${prompt}.` : '',
    `Camera & stability: ${selectedMotion}`,
    'Do NOT add AI-generated gibberish text overlays or fake watermarks.',
  ]
    .filter(Boolean)
    .join('\n');

  try {
    const inputPayload: any = parsedImg
      ? [
          {
            type: 'image',
            mime_type: parsedImg.mimeType,
            data: parsedImg.data,
          },
          {
            type: 'text',
            text: fullVideoPrompt,
          },
        ]
      : fullVideoPrompt;

    // Stateless background execution on Google servers: returns interaction.id immediately so Vercel never times out
    const interaction: any = await client.interactions.create({
      model: 'gemini-omni-1.2-flash',
      input: inputPayload,
      background: true,
      store: true,
      stream: false,
      response_format: {
        type: 'video',
        aspect_ratio: safeRatio,
        duration: safeDuration,
        resolution: safeResolution,
      },
    } as any);

    const jobId = String(interaction?.id || '').trim();
    if (!jobId) {
      return jsonResponse({ error: 'Không nhận được mã tác vụ dựng video từ máy chủ AI.' }, 502);
    }

    return jsonResponse(
      {
        success: true,
        jobId,
        status: interaction?.status === 'completed' ? 'completed' : 'running',
        model: 'gemini-omni-1.2-flash',
      },
      202
    );
  } catch (err: any) {
    const formatted = formatGeminiErrorForClient(err);
    return jsonResponse({ error: formatted.message }, formatted.status);
  }
}

async function handleVideoJobStatus(jobId: string, client: GoogleGenAI): Promise<Response> {
  if (!JOB_ID_REGEX.test(jobId)) {
    return jsonResponse({ error: 'Mã tác vụ video không hợp lệ.' }, 400);
  }

  try {
    const result: any = await client.interactions.get(jobId);
    const status = String(result?.status || 'running').toLowerCase();

    if (status === 'completed') {
      const videoPart = extractVideoFromInteraction(result);
      if (!videoPart?.data && !videoPart?.uri) {
        return jsonResponse({
          status: 'failed',
          error: 'Mô hình video hoàn tất nhưng không trả về tệp MP4.',
        });
      }
      return jsonResponse({
        status: 'completed',
        model: 'gemini-omni-1.2-flash',
        mimeType: videoPart?.mime_type || 'video/mp4',
        watermarked: false,
        canExtend: true,
        videoUrl: `/api/hoc-lieu/video-file/${encodeURIComponent(jobId)}`,
      });
    }

    if (status === 'failed' || status === 'cancelled') {
      const errDetail =
        typeof result?.error === 'string'
          ? result.error
          : result?.error?.message || 'Tạo video thị phạm thất bại.';
      return jsonResponse({
        status: 'failed',
        error: String(errDetail).slice(0, 260),
      });
    }

    return jsonResponse({
      status: 'running',
      model: 'gemini-omni-1.2-flash',
    });
  } catch (err: any) {
    const formatted = formatGeminiErrorForClient(err);
    return jsonResponse({ error: formatted.message }, formatted.status);
  }
}

async function handleVideoFile(jobId: string, client: GoogleGenAI, apiKey: string): Promise<Response> {
  if (!JOB_ID_REGEX.test(jobId)) {
    return jsonResponse({ error: 'Mã tệp video không hợp lệ.' }, 400);
  }

  try {
    const result: any = await client.interactions.get(jobId);
    const videoPart = extractVideoFromInteraction(result);
    const mimeType = videoPart?.mime_type || 'video/mp4';

    if (videoPart?.uri && typeof videoPart.uri === 'string') {
      if (!isAllowedGoogleMediaUri(videoPart.uri)) {
        return jsonResponse({ error: 'Nguồn video không hợp lệ.' }, 403);
      }
      const fetchHeaders: Record<string, string> = {};
      if (videoPart.uri.startsWith('https://generativelanguage.googleapis.com/')) {
        fetchHeaders['x-goog-api-key'] = apiKey;
      }
      const upstream = await fetch(videoPart.uri, { headers: fetchHeaders });
      if (!upstream.ok || !upstream.body) {
        return jsonResponse({ error: `Không tải được luồng video (HTTP ${upstream.status}).` }, 502);
      }
      const headers = new Headers({
        'Content-Type': upstream.headers.get('content-type') || mimeType,
        'Cache-Control': 'private, max-age=1800',
        'X-Content-Type-Options': 'nosniff',
        'X-SmartPlan-Watermarked': '0',
      });
      const contentLength = upstream.headers.get('content-length');
      if (contentLength) headers.set('Content-Length', contentLength);
      return new Response(upstream.body, { status: 200, headers });
    }

    if (videoPart?.data && typeof videoPart.data === 'string') {
      const buf = Buffer.from(videoPart.data, 'base64');
      return new Response(new Uint8Array(buf), {
        status: 200,
        headers: {
          'Content-Type': mimeType,
          'Content-Length': String(buf.length),
          'Accept-Ranges': 'bytes',
          'Cache-Control': 'private, max-age=1800',
          'X-Content-Type-Options': 'nosniff',
          'X-SmartPlan-Watermarked': '0',
        },
      });
    }

    return jsonResponse({ error: 'Không tìm thấy dữ liệu video.' }, 404);
  } catch (err: any) {
    const formatted = formatGeminiErrorForClient(err);
    return jsonResponse({ error: formatted.message }, formatted.status);
  }
}

function wrapPcm16ToWavBuffer(pcmData: Buffer, sampleRate = 24000, channels = 1): Buffer {
  const header = Buffer.alloc(44);
  const byteRate = sampleRate * channels * 2;
  const blockAlign = channels * 2;
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + pcmData.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(pcmData.length, 40);
  return Buffer.concat([header, pcmData]);
}

function ensureWavAudioBuffer(rawBuf: Buffer, mimeType?: string): Buffer {
  if (rawBuf.length >= 12 && rawBuf.subarray(0, 4).toString('ascii') === 'RIFF') {
    return rawBuf;
  }
  const mime = String(mimeType || '').toLowerCase();
  const rateMatch = mime.match(/rate=(\d+)/);
  const sampleRate = rateMatch ? Number(rateMatch[1]) || 24000 : 24000;
  return wrapPcm16ToWavBuffer(rawBuf, sampleRate, 1);
}

async function handlePreviewVoice(request: Request, v1betaClient: GoogleGenAI): Promise<Response> {
  try {
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    const cleanText = String(body.text || '').trim().slice(0, 1200);
    if (!cleanText) {
      return jsonResponse({ error: 'Vui lòng nhập lời khẩu lệnh / hướng dẫn để nghe thử.' }, 400);
    }
    const voiceGender: 'male' | 'female' = body.teacherVoice === 'male' ? 'male' : 'female';
    const educationLevel = String(body.educationLevel || 'primary');
    const isFemale = voiceGender === 'female';
    const voiceName = isFemale ? 'Kore' : 'Puck';
    const levelHint =
      educationLevel === 'thpt'
        ? 'high school students'
        : educationLevel === 'thcs'
          ? 'middle school students'
          : 'primary school children';

    const stylePrompt = isFemale
      ? `Clear, warm, bright, energetic Vietnamese FEMALE Physical Education teacher (Cô giáo GDTC) speaking briskly and clearly to ${levelHint} on a school sports yard. Crisp natural Vietnamese pronunciation, confident PE command cadence.`
      : `Clear, resonant, confident, energetic Vietnamese MALE Physical Education teacher (Thầy giáo GDTC) speaking briskly and clearly to ${levelHint} on a school sports yard. Crisp natural Vietnamese pronunciation, authoritative yet encouraging PE command cadence.`;

    let wavBuf: Buffer | null = null;

    // 1. Primary: v1beta Interactions API
    try {
      const interaction: any = await v1betaClient.interactions.create({
        model: 'gemini-3.8-flash-lite-tts',
        input: [
          {
            type: 'text',
            text: cleanText,
            annotations: [{ type: 'speech_metadata', style: stylePrompt }],
          },
        ],
        response_format: { type: 'audio' },
        generation_config: {
          speech_config: [{ language: 'vi-VN', voice: voiceName }],
        },
      } as any);

      const candidates: Array<{ data?: string; mime_type?: string; mimeType?: string }> = [];
      if (interaction?.output_audio?.data) candidates.push(interaction.output_audio);
      for (const out of interaction?.outputs ?? []) {
        if (out?.type === 'audio' && out?.data) candidates.push(out);
      }
      for (const step of interaction?.steps ?? []) {
        for (const block of step?.content ?? []) {
          if (block?.type === 'audio' && block?.data) candidates.push(block);
        }
      }
      if (candidates[0]?.data) {
        const raw = Buffer.from(candidates[0].data, 'base64');
        if (raw.length > 100) {
          wavBuf = ensureWavAudioBuffer(raw, candidates[0].mime_type || candidates[0].mimeType);
        }
      }
    } catch {
      // Fall through to generateContent fallback
    }

    // 2. Fallback: generateContent with AUDIO modality
    if (!wavBuf) {
      const resp: any = await v1betaClient.models.generateContent({
        model: 'gemini-3.8-flash-lite-tts',
        contents: [
          {
            role: 'user',
            parts: [{ text: cleanText, speechMetadata: { style: stylePrompt } }],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName },
            },
          },
        },
      } as any);
      const parts = resp?.candidates?.[0]?.content?.parts ?? [];
      for (const part of parts) {
        if (part?.inlineData?.data) {
          const raw = Buffer.from(part.inlineData.data, 'base64');
          if (raw.length > 100) {
            wavBuf = ensureWavAudioBuffer(raw, part.inlineData.mimeType);
            break;
          }
        }
      }
    }

    if (!wavBuf) {
      return jsonResponse({ error: 'Không thể tạo giọng đọc AI lúc này. Vui lòng thử lại sau vài giây.' }, 502);
    }

    return jsonResponse({
      success: true,
      audioDataUrl: `data:audio/wav;base64,${wavBuf.toString('base64')}`,
    });
  } catch (err: any) {
    const formatted = formatGeminiErrorForClient(err);
    return jsonResponse({ error: formatted.message }, formatted.status);
  }
}

async function handleAnalyzeGameDiagram(request: Request, client: GoogleGenAI): Promise<Response> {
  try {
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    const cleanGameName = String(body.gameName || '').trim().slice(0, 200);
    const cleanInstructions = String(body.instructions || '').trim().slice(0, 3000);
    if (!cleanGameName && !cleanInstructions) {
      return jsonResponse(
        { error: 'Vui lòng nhập tên trò chơi hoặc mô tả cách chơi để AI phân tích và dựng sơ đồ.' },
        400
      );
    }

    const safeLevel: 'primary' | 'thcs' | 'thpt' =
      body.educationLevel === 'thpt' ? 'thpt' : body.educationLevel === 'thcs' ? 'thcs' : 'primary';
    const safeRatio: '9:16' | '16:9' = body.aspectRatio === '16:9' ? '16:9' : '9:16';
    const levelLabel =
      safeLevel === 'thpt'
        ? 'THPT (lớp 10–12)'
        : safeLevel === 'thcs'
          ? 'THCS (lớp 6–9)'
          : 'Tiểu học (lớp 1–5)';

    const prompt = [
      'Bạn là chuyên gia Giáo dục thể chất (GDTC) Việt Nam và đạo diễn đồ họa sơ đồ chiến thuật Broadcast 2D.',
      `Hãy phân tích trò chơi vận động sau cho cấp học ${levelLabel} và thiết kế sơ đồ chuyển động 2D tỷ lệ ${safeRatio}:`,
      `Tên trò chơi: ${cleanGameName || '(Tự đặt tên phù hợp theo hướng dẫn)'}`,
      `Hướng dẫn / Luật chơi giáo viên cung cấp:\n${cleanInstructions || 'Thiết kế theo chuẩn GDTC phổ thông Việt Nam.'}`,
      '',
      'Yêu cầu bắt buộc:',
      '1. Phân tích sư phạm đầy đủ bằng tiếng Việt: objective, preparation, rulesSummary, safetyNote, và stepCues (đúng 4 bước ngắn gọn <= 85 ký tự/bước để hiển thị phụ đề trực tiếp trên video).',
      '2. Viết narrationScript (lời thoại tiếng Việt tự nhiên, hào hứng, 75–125 từ) như giáo viên GDTC hướng dẫn học sinh ngoài sân và kết thúc bằng khẩu lệnh "Chuẩn bị... Bắt đầu!".',
      '3. Thiết kế bố cục sân 2D rõ ràng trong tọa độ chuẩn hóa x: 8..92, y: 10..90: surface ("turf_pro"|"schoolyard"|"wood_court"|"track_pro"), markers (5–16 điểm), measurements (1–3 đo cự ly), routes (1–3 tuyến di chuyển >= 2 điểm), actors (2–6 học sinh gắn đúng routeId), metrics (đúng 4 thẻ định lượng), durationSec (15|20|25).',
    ].join('\n');

    const response = await client.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            subtitle: { type: Type.STRING },
            surface: { type: Type.STRING },
            durationSec: { type: Type.INTEGER },
            intensityPct: { type: Type.INTEGER },
            intensityZone: { type: Type.INTEGER },
            gameAnalysis: {
              type: Type.OBJECT,
              properties: {
                objective: { type: Type.STRING },
                preparation: { type: Type.STRING },
                rulesSummary: { type: Type.STRING },
                safetyNote: { type: Type.STRING },
                stepCues: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
              required: ['objective', 'preparation', 'rulesSummary', 'safetyNote', 'stepCues'],
            },
            narrationScript: { type: Type.STRING },
            markers: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  kind: { type: Type.STRING },
                  x: { type: Type.NUMBER },
                  y: { type: Type.NUMBER },
                  label: { type: Type.STRING },
                  orientation: { type: Type.STRING },
                },
                required: ['id', 'kind', 'x', 'y'],
              },
            },
            measurements: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  x1: { type: Type.NUMBER },
                  y1: { type: Type.NUMBER },
                  x2: { type: Type.NUMBER },
                  y2: { type: Type.NUMBER },
                  label: { type: Type.STRING },
                },
                required: ['id', 'x1', 'y1', 'x2', 'y2', 'label'],
              },
            },
            routes: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  name: { type: Type.STRING },
                  color: { type: Type.STRING },
                  style: { type: Type.STRING },
                  closed: { type: Type.BOOLEAN },
                  showArrows: { type: Type.BOOLEAN },
                  width: { type: Type.NUMBER },
                  points: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        x: { type: Type.NUMBER },
                        y: { type: Type.NUMBER },
                      },
                      required: ['x', 'y'],
                    },
                  },
                },
                required: ['id', 'name', 'color', 'style', 'points'],
              },
            },
            actors: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  label: { type: Type.STRING },
                  routeId: { type: Type.STRING },
                  color: { type: Type.STRING },
                  phaseOffset: { type: Type.NUMBER },
                  speedCyclesPerMin: { type: Type.NUMBER },
                  prop: { type: Type.STRING },
                  showTrail: { type: Type.BOOLEAN },
                },
                required: ['id', 'label', 'routeId', 'color', 'phaseOffset', 'speedCyclesPerMin', 'prop'],
              },
            },
            metrics: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  value: { type: Type.STRING },
                  label: { type: Type.STRING },
                },
                required: ['id', 'value', 'label'],
              },
            },
          },
          required: [
            'title',
            'subtitle',
            'surface',
            'durationSec',
            'intensityPct',
            'intensityZone',
            'gameAnalysis',
            'narrationScript',
            'markers',
            'measurements',
            'routes',
            'actors',
            'metrics',
          ],
        },
      },
    });

    const parsed = JSON.parse((response.text || '{}').trim());
    const clampCoord = (v: unknown, fallback = 50): number => {
      const n = Number(v);
      if (!Number.isFinite(n)) return fallback;
      return Number(Math.max(6, Math.min(94, n)).toFixed(1));
    };

    const allowedSurfaces = new Set(['turf_pro', 'schoolyard', 'wood_court', 'track_pro']);
    const allowedKinds = new Set(['station', 'cone', 'gate', 'flag', 'line_label']);
    const allowedStyles = new Set(['solid', 'dashed', 'dotted']);
    const allowedProps = new Set(['none', 'soccer_ball', 'basketball', 'baton_blue', 'baton_orange']);

    const safeSurface = allowedSurfaces.has(parsed?.surface) ? parsed.surface : 'schoolyard';
    const rawDuration = Number(parsed?.durationSec);
    const safeDuration = Number.isFinite(rawDuration) ? Math.max(10, Math.min(35, Math.round(rawDuration))) : 20;
    const rawIntensity = Number(parsed?.intensityPct);
    const safeIntensity = Number.isFinite(rawIntensity) ? Math.max(65, Math.min(96, Math.round(rawIntensity))) : 86;
    const rawZone = Number(parsed?.intensityZone);
    const safeZone = (Number.isFinite(rawZone) ? Math.max(1, Math.min(5, Math.round(rawZone))) : 4) as
      | 1
      | 2
      | 3
      | 4
      | 5;

    const markers = Array.isArray(parsed?.markers)
      ? parsed.markers.slice(0, 24).map((m: any, idx: number) => ({
          id: String(m?.id || `mk_${idx + 1}`),
          kind: allowedKinds.has(m?.kind) ? m.kind : 'station',
          x: clampCoord(m?.x, 50),
          y: clampCoord(m?.y, 50),
          label: m?.label ? String(m.label).trim().slice(0, 14) : undefined,
          orientation: m?.orientation === 'v' ? 'v' : 'h',
        }))
      : [];

    const measurements = Array.isArray(parsed?.measurements)
      ? parsed.measurements.slice(0, 4).map((m: any, idx: number) => ({
          id: String(m?.id || `ms_${idx + 1}`),
          x1: clampCoord(m?.x1, 15),
          y1: clampCoord(m?.y1, 88),
          x2: clampCoord(m?.x2, 85),
          y2: clampCoord(m?.y2, 88),
          label: String(m?.label || '15 m').trim().slice(0, 20),
        }))
      : [];

    let routes = Array.isArray(parsed?.routes)
      ? parsed.routes
          .slice(0, 4)
          .map((r: any, idx: number) => ({
            id: String(r?.id || `route_${idx + 1}`),
            name: String(r?.name || `Tuyến ${idx + 1}`).trim().slice(0, 60),
            color: typeof r?.color === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(r.color) ? r.color : '#38bdf8',
            style: allowedStyles.has(r?.style) ? r.style : 'solid',
            closed: Boolean(r?.closed),
            showArrows: r?.showArrows !== false,
            width: Number.isFinite(Number(r?.width)) ? Math.max(2, Math.min(5, Number(r.width))) : 3.2,
            points: Array.isArray(r?.points)
              ? r.points.slice(0, 20).map((p: any) => ({
                  x: clampCoord(p?.x, 50),
                  y: clampCoord(p?.y, 50),
                }))
              : [],
          }))
          .filter((r: any) => r.points.length >= 2)
      : [];

    if (routes.length === 0) {
      routes = [
        {
          id: 'route_main',
          name: 'Tuyến di chuyển chính',
          color: '#38bdf8',
          style: 'solid',
          closed: true,
          showArrows: true,
          width: 3.4,
          points: [
            { x: 25, y: 80 },
            { x: 25, y: 20 },
            { x: 75, y: 20 },
            { x: 75, y: 80 },
          ],
        },
      ];
    }

    const validRouteIds = new Set(routes.map((r: any) => r.id));
    const fallbackRouteId = routes[0].id;
    const defaultColors = ['#0284c7', '#ef4444', '#f59e0b', '#10b981', '#8b5cf6', '#ec4899'];

    let actors = Array.isArray(parsed?.actors)
      ? parsed.actors.slice(0, 8).map((a: any, idx: number) => {
          const phase = Number(a?.phaseOffset);
          const speed = Number(a?.speedCyclesPerMin);
          return {
            id: String(a?.id || `actor_${idx + 1}`),
            label: String(a?.label || idx + 1).trim().slice(0, 3) || String(idx + 1),
            routeId: validRouteIds.has(a?.routeId) ? a.routeId : fallbackRouteId,
            color:
              typeof a?.color === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(a.color)
                ? a.color
                : defaultColors[idx % defaultColors.length],
            phaseOffset: Number.isFinite(phase)
              ? Number((((phase % 1) + 1) % 1).toFixed(2))
              : Number(((idx * 0.22) % 1).toFixed(2)),
            speedCyclesPerMin: Number.isFinite(speed) ? Number(Math.max(1.5, Math.min(8, speed)).toFixed(1)) : 3.8,
            prop: allowedProps.has(a?.prop) ? a.prop : 'none',
            showTrail: a?.showTrail !== false,
          };
        })
      : [];

    if (actors.length === 0) {
      actors = [
        {
          id: 'actor_1',
          label: '1',
          routeId: fallbackRouteId,
          color: '#0284c7',
          phaseOffset: 0,
          speedCyclesPerMin: 3.8,
          prop: 'none',
          showTrail: true,
        },
        {
          id: 'actor_2',
          label: '2',
          routeId: fallbackRouteId,
          color: '#ef4444',
          phaseOffset: 0.5,
          speedCyclesPerMin: 3.8,
          prop: 'none',
          showTrail: true,
        },
      ];
    }

    const rawMetrics = Array.isArray(parsed?.metrics) ? parsed.metrics : [];
    const defaultMetrics = [
      { id: 'm1', value: '15 m', label: 'Cự ly' },
      { id: 'm2', value: '2 ĐỘI', label: 'Đội hình' },
      { id: 'm3', value: '8–10 P', label: 'Thời lượng' },
      {
        id: 'm4',
        value: safeLevel === 'thpt' ? 'LỚP 10–12' : safeLevel === 'thcs' ? 'LỚP 6–9' : 'LỚP 1–5',
        label: 'Đối tượng',
      },
    ];
    const metrics = [0, 1, 2, 3].map((i) => ({
      id: String(rawMetrics[i]?.id || defaultMetrics[i].id),
      value: String(rawMetrics[i]?.value || defaultMetrics[i].value).trim().slice(0, 14),
      label: String(rawMetrics[i]?.label || defaultMetrics[i].label).trim().slice(0, 16),
    }));

    const rawCues = Array.isArray(parsed?.gameAnalysis?.stepCues)
      ? parsed.gameAnalysis.stepCues
          .map((c: unknown) => String(c || '').trim().slice(0, 110))
          .filter(Boolean)
          .slice(0, 5)
      : [];
    const stepCues =
      rawCues.length >= 2
        ? rawCues
        : [
            'Chuẩn bị: Chia đội và đứng đúng vị trí vạch xuất phát trên sân.',
            'Xuất phát: Nghe tiếng còi giáo viên, thực hiện di chuyển theo mũi tên.',
            'Phối hợp: Hoàn thành nhiệm vụ kỹ thuật và vòng về trao lượt cho đồng đội.',
            'Kết thúc: Tập hợp an toàn, tính điểm và tuyên dương đội hoàn thành tốt.',
          ];

    const finalTitle = String(parsed?.title || cleanGameName || 'TRÒ CHƠI VẬN ĐỘNG GDTC')
      .trim()
      .toUpperCase()
      .slice(0, 80);

    return jsonResponse({
      success: true,
      spec: {
        id: `ai_game_${Date.now()}`,
        name: cleanGameName || finalTitle,
        title: finalTitle,
        subtitle: String(parsed?.subtitle || `Trò chơi vận động ${levelLabel}`).trim().slice(0, 110),
        surface: safeSurface,
        aspectRatio: safeRatio,
        durationSec: safeDuration,
        intensityPct: safeIntensity,
        intensityZone: safeZone,
        brandLabel: 'PE SMARTPLAN 2.0',
        markers,
        measurements,
        routes,
        actors,
        metrics,
        gameAnalysis: {
          objective:
            String(parsed?.gameAnalysis?.objective || '').trim() ||
            'Phát triển thể lực, sự nhanh nhẹn và tinh thần đồng đội.',
          preparation:
            String(parsed?.gameAnalysis?.preparation || '').trim() ||
            'Sân tập bằng phẳng, chóp nón, còi điều khiển và dụng cụ theo sơ đồ.',
          rulesSummary:
            String(parsed?.gameAnalysis?.rulesSummary || '').trim() ||
            'Học sinh nghe còi xuất phát và di chuyển theo đúng hướng mũi tên.',
          safetyNote:
            String(parsed?.gameAnalysis?.safetyNote || '').trim() ||
            'Khởi động kỹ trước khi chơi, chạy đúng làn và giữ khoảng cách an toàn.',
          stepCues,
        },
        narrationScript:
          String(parsed?.narrationScript || '').trim().slice(0, 1200) ||
          `Xin chào các em! Hôm nay chúng ta cùng chơi trò chơi ${cleanGameName || finalTitle}. Khi nghe tiếng còi, các em di chuyển theo đúng mũi tên trên sơ đồ và cổ vũ đồng đội nhé. Chuẩn bị, bắt đầu!`,
        showStepBanner: true,
        isCustom: true,
        updatedAtMs: Date.now(),
      },
    });
  } catch (err: any) {
    const formatted = formatGeminiErrorForClient(err);
    return jsonResponse({ error: formatted.message }, formatted.status);
  }
}

async function handleRequest(request: Request): Promise<Response> {
  const client = getAiClient();
  if (!client) {
    return jsonResponse(
      {
        error:
          'Chưa tìm thấy biến môi trường GEMINI_API_KEY trên Vercel. Hãy vào Vercel Project Settings > Environment Variables, thêm GEMINI_API_KEY và Redeploy.',
      },
      503
    );
  }

  const route = resolveRoutePath(request);
  const method = request.method.toUpperCase();

  if (method === 'POST' && route === 'analyze-reference') {
    return handleAnalyzeReference(request, client);
  }
  if (method === 'POST' && route === 'analyze-game-diagram') {
    return handleAnalyzeGameDiagram(request, client);
  }
  if (method === 'POST' && route === 'preview-voice') {
    const videoCtx = getVideoAiClient();
    if (!videoCtx) return jsonResponse({ error: 'Chưa cấu hình GEMINI_API_KEY.' }, 503);
    return handlePreviewVoice(request, videoCtx.client);
  }
  if (method === 'POST' && route === 'generate-image') {
    return handleGenerateImage(request, client);
  }
  if (method === 'POST' && route === 'generate-free-video') {
    return handleGenerateFreeVideo(request, client);
  }
  if (method === 'POST' && route === 'generate-video') {
    const videoCtx = getVideoAiClient();
    if (!videoCtx) return jsonResponse({ error: 'Chưa cấu hình GEMINI_API_KEY.' }, 503);
    return handleGenerateVideo(request, videoCtx.client);
  }
  if (method === 'GET' && route.startsWith('video-job/')) {
    const videoCtx = getVideoAiClient();
    if (!videoCtx) return jsonResponse({ error: 'Chưa cấu hình GEMINI_API_KEY.' }, 503);
    const jobId = decodeURIComponent(route.slice('video-job/'.length));
    return handleVideoJobStatus(jobId, videoCtx.client);
  }
  if (method === 'GET' && route.startsWith('video-file/')) {
    const videoCtx = getVideoAiClient();
    if (!videoCtx) return jsonResponse({ error: 'Chưa cấu hình GEMINI_API_KEY.' }, 503);
    const jobId = decodeURIComponent(route.slice('video-file/'.length));
    return handleVideoFile(jobId, videoCtx.client, videoCtx.apiKey);
  }

  return jsonResponse({ error: `Đường dẫn API không tồn tại (${method} /api/hoc-lieu/${route}).` }, 404);
}

export async function GET(request: Request): Promise<Response> {
  return handleRequest(request);
}

export async function POST(request: Request): Promise<Response> {
  return handleRequest(request);
}
