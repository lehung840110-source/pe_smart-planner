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
     + Cảnh 1 (role "slow_breakdown"): Thị phạm CHẬM RÃI, tách rõ từng pha kỹ thuật chuẩn SGV.
     + Cảnh 2 (role "realtime_flow"): Thực hiện LIỀN MẠCH, NHỊP NHÀNG Ở TỐC ĐỘ THỰC TẾ trên cùng sân tập & học sinh đó.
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

async function handleGenerateImage(request: Request, client: GoogleGenAI): Promise<Response> {
  const body = await parseJsonBody(request);
  if (!body) {
    return jsonResponse({ error: 'Dữ liệu yêu cầu tạo ảnh không hợp lệ.' }, 400);
  }

  const parsedImg = body.referenceImage ? extractSafeImageDataUrl(body.referenceImage) : null;
  const prompt = String(body.prompt || '').trim().slice(0, 4000);
  if (!parsedImg && !prompt) {
    return jsonResponse(
      { error: 'Vui lòng chọn ảnh tham chiếu hoặc nhập mô tả động tác GDTC.' },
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
      'Clean, crisp Vietnamese Physical Education textbook educational illustration (chuẩn tranh SGK GDPT 2018), pure bright white background (#FFFFFF), ultra-sharp clean vector-like ink outlines, vibrant flat-shaded colors, anatomically accurate limb angles, clear subtle directional arrows if helpful, zero watermarks, zero gibberish text, print-ready 300 DPI clarity.',
    photo_court:
      'Photorealistic, crisp high-resolution educational sports photography on a clean sunny Vietnamese school sports courtyard / gymnasium, sharp focus on exact body posture and technique, natural daylight, authentic athletic proportions, clean uncluttered background, zero watermarks, zero text overlays.',
    sequence_4beat:
      'Clean educational Physical Education 4-step movement breakdown sheet on pure white background, arranged left-to-right in 4 clear sequential poses showing the exact biomechanical progression of the exercise, subtle curved red/blue motion arrows showing limb trajectory, crisp textbook illustration style, zero garbled text, print-ready clarity.',
    poster_print:
      'High-contrast large-format printable PE wall chart illustration (40x60cm poster quality, 300 DPI crispness), pure clean studio background, bold clear silhouette and accurate joint/limb alignment, vivid colors, professional Vietnamese PE visual aid style, no watermarks or distorted text.',
  };

  const selectedStyle = styleInstructions[stylePreset] || styleInstructions.sgk_vector;
  const fullPrompt = [
    parsedImg
      ? 'Strictly preserve the exact physical education exercise posture, body geometry, limb angles, equipment, and ALL painted ground/court markings (starting line "XP", straight/zigzag/curved path lines, lanes, cones, obstacles, baskets, finish/turnaround line "Đích") shown in the attached reference image, while upgrading visual quality into a professional Vietnamese Physical Education (GDTC) digital teaching visual.'
      : 'Create a professional, anatomically accurate Vietnamese Physical Education (GDTC) teaching illustration with crisp, clearly visible painted white court lines and exercise markings on the ground when applicable.',
    `Subject: ${subjectDesc}.`,
    sportTopic ? `Sport / PE topic: ${sportTopic}.` : '',
    prompt ? `Specific movement, court markings & details: ${prompt}.` : '',
    'Court & spatial accuracy: If the exercise uses a track, course, starting line, path line, or obstacles, draw crisp white painted court lines and clear markers directly on the ground so students can follow the exact path.',
    `Visual style & quality: ${selectedStyle}`,
  ]
    .filter(Boolean)
    .join('\n');

  const parts: Array<any> = [];
  if (parsedImg) {
    parts.push({
      inlineData: {
        mimeType: parsedImg.mimeType,
        data: parsedImg.data,
      },
    });
  }
  parts.push({ text: fullPrompt });

  try {
    const response = await client.models.generateContent({
      model: 'gemini-nano-banana-3',
      contents: { parts },
      config: {
        imageConfig: {
          aspectRatio: safeRatio,
          imageSize: safeSize,
        },
      },
    });

    let rawBase64 = '';
    let mimeType = 'image/png';
    let notes = '';

    for (const part of response.candidates?.[0]?.content?.parts ?? []) {
      if ((part as any).thought) continue;
      if (part.inlineData?.data && !rawBase64) {
        mimeType = part.inlineData.mimeType || 'image/png';
        rawBase64 = part.inlineData.data;
      } else if (part.text) {
        notes += part.text;
      }
    }

    if (!rawBase64) {
      return jsonResponse(
        {
          error:
            'Mô hình AI không trả về dữ liệu hình ảnh. Vui lòng điều chỉnh mô tả động tác và thử lại.',
        },
        502
      );
    }

    // If base64 JSON would approach Vercel's 4.5MB response limit, return raw binary image to save 33% overhead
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
          'X-HocLieu-Model': 'gemini-nano-banana-3',
          'X-HocLieu-Resolution': safeSize,
          'X-HocLieu-AspectRatio': safeRatio,
        },
      });
    }

    return jsonResponse({
      success: true,
      imageDataUrl: `data:${mimeType};base64,${rawBase64}`,
      mimeType,
      model: 'gemini-nano-banana-3',
      resolution: safeSize,
      aspectRatio: safeRatio,
      notes: notes.trim(),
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

  const motionPreset = String(body.motionPreset || 'standard_demo').slice(0, 40);
  const educationLevel = String(body.educationLevel || 'primary').slice(0, 20);
  const sportTopic = String(body.sportTopic || '').trim().slice(0, 120);
  const safeRatio = body.aspectRatio === '9:16' ? '9:16' : '16:9';
  const rawDur = String(body.duration || '10s');
  const safeDuration = ALLOWED_VIDEO_DURATIONS.has(rawDur)
    ? rawDur
    : rawDur === '20s' || rawDur === '25s' || rawDur === '30s'
      ? '15s'
      : '10s';
  const safeResolution =
    body.resolution === '4k' ? '4k' : body.resolution === '1080p' ? '1080p' : '720p';
  const includeFullCourseReturn = body.fullCourseReturn !== false;

  const subjectDesc = getEducationLevelPeContext(educationLevel);
  const motionInstructions: Record<string, string> = {
    standard_demo:
      'Smooth, steady, full-body Physical Education instructional demonstration at clear teaching pace, elevated wide-angle locked tripod camera so students can observe the entire marked court, footwork on the painted lines, torso posture, and full path clearly, bright daylight Vietnamese school sports yard, crisp realistic biomechanics.',
    slow_motion:
      'Educational slow-motion technique analysis video of the exact Physical Education movement on a clearly marked school sports court, crisp sharp detail of joint angles, foot placement along the painted lines, and balance transition, stable fixed wide camera.',
    school_practice:
      'Authentic lively Vietnamese school Physical Education class demonstration on a sunlit marked schoolyard concrete/asphalt court, clear full-body wide framing showing the entire marked track and obstacles from start to finish and back, natural realistic motion.',
    front_side_clear:
      'Clean bright instructional sports demonstration with unobstructed full-body wide framing, clearly painted white court lines on the floor, smooth controlled athletic rhythm, exact technical execution matching the reference pose, zero sudden camera cuts, no distorted limbs.',
  };

  const isGame =
    body.contentCategory === 'game' ||
    `${sportTopic} ${prompt}`.toLowerCase().includes('trò chơi') ||
    `${sportTopic} ${prompt}`.toLowerCase().includes('cướp cờ') ||
    `${sportTopic} ${prompt}`.toLowerCase().includes('tiếp sức');
  const bible = body.sceneBible && typeof body.sceneBible === 'object' ? body.sceneBible : null;
  const selectedMotion = motionInstructions[motionPreset] || motionInstructions.standard_demo;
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
      : 'TEXTBOOK PE TECHNIQUE FORM: Perform strictly according to SGV biomechanics with crisp posture, natural athletic physics, and zero fabricated steps outside SGV.',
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
  if (method === 'POST' && route === 'generate-image') {
    return handleGenerateImage(request, client);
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
