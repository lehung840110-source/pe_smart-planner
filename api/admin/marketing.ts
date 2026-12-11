import { GoogleGenAI, Type } from '@google/genai';
import firebaseConfig from '../../firebase-applet-config.json';

export const maxDuration = 60;

const ADMIN_EMAIL = 'lehung840110@gmail.com';
const VN_OFFSET_MS = 7 * 60 * 60 * 1000;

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

function getFirebaseWebApiKey(): string {
  const envKey = String(process.env.FIREBASE_WEB_API_KEY || '').trim();
  if (envKey) return envKey;
  return typeof (firebaseConfig as any)?.apiKey === 'string' ? String((firebaseConfig as any).apiKey).trim() : '';
}

async function verifyAdminRequest(request: Request): Promise<{ ok: boolean; email?: string; reason?: string }> {
  const fbIdToken = String(request.headers.get('x-firebase-id-token') || '').trim();
  const webApiKey = getFirebaseWebApiKey();

  if (!fbIdToken || fbIdToken.length > 4096) {
    return {
      ok: false,
      reason:
        'Chưa xác thực tài khoản Google Quản trị Cloud trên tên miền này. Vui lòng bấm nút "Đồng bộ Cloud" ở góc trên bên phải Phòng Truyền Thông rồi thử lại.',
    };
  }
  if (!webApiKey) {
    return { ok: false, reason: 'Thiếu cấu hình Firebase Web API Key trên máy chủ.' };
  }

  try {
    const lookupRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(webApiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: fbIdToken }),
      }
    );
    if (!lookupRes.ok) {
      return {
        ok: false,
        reason: 'Phiên Google Quản trị đã hết hạn. Vui lòng bấm "Đồng bộ Cloud" để đăng nhập lại.',
      };
    }
    const data: any = await lookupRes.json();
    const fbUser = Array.isArray(data?.users) ? data.users[0] : null;
    const email = String(fbUser?.email || '').trim().toLowerCase();
    const emailVerified = Boolean(fbUser?.emailVerified);
    if (emailVerified && email === ADMIN_EMAIL) {
      return { ok: true, email };
    }
    return {
      ok: false,
      reason: `Chỉ tài khoản Quản trị viên (${ADMIN_EMAIL}) mới có quyền sử dụng Phòng Truyền Thông.`,
    };
  } catch {
    return { ok: false, reason: 'Không thể xác thực phiên quản trị lúc này. Vui lòng thử lại.' };
  }
}

function resolveRoutePath(request: Request): string {
  const url = new URL(request.url);
  const queryRoute = (url.searchParams.get('route') || '').trim().replace(/^\/+|\/+$/g, '');
  if (queryRoute) return queryRoute;
  const pathname = url.pathname.replace(/^\/api\/admin\/marketing\/?/, '').replace(/\/+$/, '');
  return pathname;
}

function parseValidFacebookPageId(raw: unknown): string | null {
  const cleaned = String(raw || '').trim();
  if (!/^[0-9]{5,32}$/.test(cleaned)) return null;
  return cleaned;
}

function maskPageId(pageId: string): string {
  if (pageId.length <= 6) return pageId;
  return `${pageId.slice(0, 4)}••••${pageId.slice(-3)}`;
}

function parseSafePublicHttpsUrl(raw: unknown): string | null {
  const cleaned = String(raw || '').trim();
  if (!cleaned) return '';
  if (cleaned.length > 400) return null;
  try {
    const parsed = new URL(cleaned);
    if (parsed.protocol !== 'https:') return null;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '0.0.0.0' ||
      host === '::1' ||
      host.endsWith('.local') ||
      host.endsWith('.internal') ||
      /^127\./.test(host) ||
      /^10\./.test(host) ||
      /^169\.254\./.test(host) ||
      /^192\.168\./.test(host) ||
      /^172\.(1[6-9]|2[0-9]|3[0-1])\./.test(host) ||
      /^\[?(fc|fd|fe80)/i.test(host)
    ) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

function isQuotaExhaustedError(err: any): boolean {
  const status = Number(err?.status || err?.code || 0);
  const msg = String(err?.message || err || '').toLowerCase();
  return (
    status === 429 ||
    msg.includes('resource_exhausted') ||
    msg.includes('quota') ||
    msg.includes('rate limit') ||
    msg.includes('too many requests')
  );
}

function resolveFacebookCredentials(body: any): {
  pageId: string | null;
  pageAccessToken: string;
  source: 'server_env' | 'session_input' | 'none';
} {
  const envPageId = parseValidFacebookPageId(process.env.FACEBOOK_PAGE_ID || '');
  const envToken = String(process.env.FACEBOOK_PAGE_ACCESS_TOKEN || '').trim();
  const bodyPageId = parseValidFacebookPageId(body?.pageId);
  const bodyToken = String(body?.pageAccessToken || '').trim();

  if (bodyToken) {
    return { pageId: bodyPageId || envPageId, pageAccessToken: bodyToken, source: 'session_input' };
  }
  if (envToken) {
    return { pageId: bodyPageId || envPageId, pageAccessToken: envToken, source: 'server_env' };
  }
  return { pageId: bodyPageId || envPageId, pageAccessToken: '', source: 'none' };
}

interface ResolvedFacebookPageInfo {
  id: string;
  name: string;
  fanCount: number | null;
  followersCount: number | null;
  link: string;
}

type ResolvedFacebookPageContext =
  | {
      ok: true;
      tokenType: 'page' | 'user';
      page: ResolvedFacebookPageInfo;
      effectivePageId: string;
      effectivePageToken: string;
      discoveredPages: ResolvedFacebookPageInfo[];
      notice?: string;
    }
  | {
      ok: false;
      error: string;
    };

async function resolveLiveFacebookPageContext(
  rawToken: string,
  preferredPageId: string | null
): Promise<ResolvedFacebookPageContext> {
  const meRes = await fetch('https://graph.facebook.com/v22.0/me?fields=id,name&metadata=1', {
    method: 'GET',
    headers: { Authorization: `Bearer ${rawToken}` },
  });
  const meData: any = await meRes.json().catch(() => ({}));
  if (!meRes.ok || meData?.error || !meData?.id) {
    const code = Number(meData?.error?.code || 0);
    const fbMsg = String(meData?.error?.message || `Facebook trả về mã lỗi ${meRes.status}`);
    if (code === 190) {
      return {
        ok: false,
        error:
          'Mã Access Token đã hết hạn hoặc không hợp lệ. Vui lòng mở lại Graph API Explorer để tạo mã mới rồi dán lại.',
      };
    }
    return {
      ok: false,
      error: `Không xác thực được Access Token với Facebook: ${fbMsg.slice(0, 240)}`,
    };
  }

  const nodeType = String(meData?.metadata?.type || '').toLowerCase();
  const meId = parseValidFacebookPageId(meData.id);
  const meName = String(meData.name || 'Fanpage Facebook');

  if (nodeType === 'page' && meId) {
    let fanCount: number | null = null;
    let followersCount: number | null = null;
    let link = `https://www.facebook.com/${meId}`;
    let pageName = meName;
    try {
      const detailRes = await fetch(
        `https://graph.facebook.com/v22.0/${meId}?fields=id,name,fan_count,followers_count,link`,
        {
          method: 'GET',
          headers: { Authorization: `Bearer ${rawToken}` },
        }
      );
      const detailData: any = await detailRes.json().catch(() => ({}));
      if (detailRes.ok && !detailData?.error) {
        if (typeof detailData.name === 'string' && detailData.name.trim()) pageName = detailData.name.trim();
        if (typeof detailData.fan_count === 'number') fanCount = detailData.fan_count;
        if (typeof detailData.followers_count === 'number') followersCount = detailData.followers_count;
        if (typeof detailData.link === 'string' && detailData.link.trim()) link = detailData.link.trim();
      }
    } catch {}

    const page: ResolvedFacebookPageInfo = {
      id: meId,
      name: pageName,
      fanCount,
      followersCount,
      link,
    };

    const notice =
      preferredPageId && preferredPageId !== meId
        ? `Đã tự động nhận đúng Page ID thật của Fanpage (${meId}) thay cho ID cũ (${preferredPageId}).`
        : undefined;

    return {
      ok: true,
      tokenType: 'page',
      page,
      effectivePageId: meId,
      effectivePageToken: rawToken,
      discoveredPages: [page],
      notice,
    };
  }

  try {
    const accRes = await fetch(
      'https://graph.facebook.com/v22.0/me/accounts?fields=id,name,fan_count,followers_count,link,access_token&limit=25',
      {
        method: 'GET',
        headers: { Authorization: `Bearer ${rawToken}` },
      }
    );
    const accData: any = await accRes.json().catch(() => ({}));
    const rawPages: any[] = Array.isArray(accData?.data) ? accData.data : [];
    const validPages = rawPages.filter(
      (p) => parseValidFacebookPageId(p?.id) && typeof p?.access_token === 'string' && p.access_token.trim().length > 10
    );

    if (validPages.length > 0) {
      const discoveredPages: ResolvedFacebookPageInfo[] = validPages.map((p) => {
        const pid = parseValidFacebookPageId(p.id) || String(p.id);
        return {
          id: pid,
          name: String(p.name || 'Fanpage Facebook'),
          fanCount: typeof p.fan_count === 'number' ? p.fan_count : null,
          followersCount: typeof p.followers_count === 'number' ? p.followers_count : null,
          link: typeof p.link === 'string' && p.link.trim() ? p.link.trim() : `https://www.facebook.com/${pid}`,
        };
      });

      const matchedIdx = preferredPageId
        ? validPages.findIndex((p) => parseValidFacebookPageId(p.id) === preferredPageId)
        : -1;
      const chosenRaw = matchedIdx >= 0 ? validPages[matchedIdx] : validPages[0];
      const chosenSafe = matchedIdx >= 0 ? discoveredPages[matchedIdx] : discoveredPages[0];

      return {
        ok: true,
        tokenType: 'user',
        page: chosenSafe,
        effectivePageId: chosenSafe.id,
        effectivePageToken: String(chosenRaw.access_token).trim(),
        discoveredPages,
        notice: `Đã tự động tìm thấy Fanpage "${chosenSafe.name}" (ID thật: ${chosenSafe.id}).`,
      };
    }
  } catch {}

  if (preferredPageId) {
    try {
      const directRes = await fetch(
        `https://graph.facebook.com/v22.0/${preferredPageId}?fields=id,name,fan_count,followers_count,link,access_token`,
        {
          method: 'GET',
          headers: { Authorization: `Bearer ${rawToken}` },
        }
      );
      const directData: any = await directRes.json().catch(() => ({}));
      const directId = parseValidFacebookPageId(directData?.id);
      if (directRes.ok && !directData?.error && directId && typeof directData?.access_token === 'string') {
        const page: ResolvedFacebookPageInfo = {
          id: directId,
          name: String(directData.name || 'Fanpage Facebook'),
          fanCount: typeof directData.fan_count === 'number' ? directData.fan_count : null,
          followersCount: typeof directData.followers_count === 'number' ? directData.followers_count : null,
          link:
            typeof directData.link === 'string' && directData.link.trim()
              ? directData.link.trim()
              : `https://www.facebook.com/${directId}`,
        };
        return {
          ok: true,
          tokenType: 'user',
          page,
          effectivePageId: directId,
          effectivePageToken: directData.access_token.trim(),
          discoveredPages: [page],
        };
      }
    } catch {}
  }

  return {
    ok: false,
    error: `Mã bạn dán đang là Mã cá nhân (${meName}) nhưng chưa thấy Fanpage nào được cấp quyền. Hãy vào lại Trình khám phá API Đồ thị → chọn đủ 3 quyền (pages_show_list, pages_manage_posts, pages_read_engagement) → lấy mã truy cập Trang của Fanpage rồi dán lại.`,
  };
}

function computeUpcomingTeacherGoldenSlots(count: number, occupiedTimestampsMs: number[] = []) {
  const nowMs = Date.now();
  const minValidMs = nowMs + 25 * 60 * 1000;
  const MIN_GAP_MS = 18 * 60 * 60 * 1000;

  const validOccupied = occupiedTimestampsMs
    .map((n) => Number(n))
    .filter((n) => Number.isFinite(n) && n > nowMs - 24 * 60 * 60 * 1000);

  const pillars = [
    {
      pillarKey: 'chuyen_nghe_san_tap',
      pillarLabel: 'Chuyện nghề & Sân tập',
      slotHour: 6,
      slotMin: 45,
      slotLabel: 'Sáng sớm trước giờ lên lớp (06:45)',
      isStoryOnly: true,
      pillarBrief:
        'BÀI KỂ CHUYỆN NGHỀ THUẦN TÚY (KHÔNG nhắc ứng dụng/phần mềm): Kể 1 khoảnh khắc chân thật, dễ thương của học sinh trên sân thể dục buổi sáng khiến giáo viên GDTC thấy ấm lòng.',
    },
    {
      pillarKey: 'dong_cam_soan_bai',
      pillarLabel: 'Đồng cảm chuyện soạn bài',
      slotHour: 20,
      slotMin: 0,
      slotLabel: 'Tối vàng soạn bài cuối ngày (20:00)',
      isStoryOnly: true,
      pillarBrief:
        'BÀI ĐỒNG CẢM THUẦN TÚY (KHÔNG bán hàng/KHÔNG nhắc ứng dụng): Đồng cảm nỗi mệt mỏi cuối tuần của giáo viên GDTC khi vừa dạy ngoài nắng vừa thức khuya kẻ bảng, chỉnh lề giáo án.',
    },
    {
      pillarKey: 'giai_phap_ai_day_hoc',
      pillarLabel: 'Giải pháp công nghệ AI dạy học',
      slotHour: 11,
      slotMin: 50,
      slotLabel: 'Giờ nghỉ trưa tại trường (11:50)',
      isStoryOnly: false,
      pillarBrief:
        'BÀI CHIA SẺ GIẢI PHÁP AI: Chia sẻ nhẹ nhàng cách ứng dụng AI hỗ trợ giáo viên GDTC soạn nhanh kế hoạch bài dạy và vẽ sơ đồ đội hình rõ đẹp trên PE SmartPlan 2.0 để còn thời gian nghỉ ngơi.',
    },
    {
      pillarKey: 'nang_luong_tich_cuc',
      pillarLabel: 'Năng lượng tích cực & Mẹo khởi động',
      slotHour: 6,
      slotMin: 45,
      slotLabel: 'Sáng đầu ngày tích cực (06:45)',
      isStoryOnly: true,
      pillarBrief:
        'BÀI NĂNG LƯỢNG TÍCH CỰC THUẦN TÚY (KHÔNG nhắc ứng dụng/phần mềm): Chia sẻ 1 mẹo khởi động vui nhộn 3 phút đầu giờ giúp cả sân tập rộn ràng tiếng cười.',
    },
    {
      pillarKey: 'tang_giao_an_tuan',
      pillarLabel: 'Tặng mẫu & Sơ đồ tuần mới',
      slotHour: 20,
      slotMin: 0,
      slotLabel: 'Tối cao điểm chuẩn bị tuần mới (20:00)',
      isStoryOnly: false,
      pillarBrief:
        'BÀI TẶNG MẪU GIÁO ÁN & SƠ ĐỒ: Mời thầy cô dùng thử bộ mẫu Kế hoạch bài dạy GDTC chuẩn GDPT 2018 trên PE SmartPlan 2.0 — để link dùng thử ở bình luận #1.',
    },
    {
      pillarKey: 'giai_phap_ngay_mua',
      pillarLabel: 'Xử lý tình huống trời mưa',
      slotHour: 11,
      slotMin: 50,
      slotLabel: 'Giờ nghỉ trưa tại trường (11:50)',
      isStoryOnly: false,
      pillarBrief:
        'BÀI GỠ RỐI NGÀY MƯA: Gợi ý cách xoay sở nhẹ nhàng khi trời đổ mưa bất chợt — cho học sinh vận động tại chỗ trong lớp học kết hợp Giáo viên Ảo.',
    },
    {
      pillarKey: 'hoi_tham_tuong_tac',
      pillarLabel: 'Hỏi thăm & Kết nối đồng nghiệp',
      slotHour: 20,
      slotMin: 15,
      slotLabel: 'Tối thư giãn giao lưu (20:15)',
      isStoryOnly: true,
      pillarBrief:
        'BÀI HỎI THĂM CỘNG ĐỒNG THUẦN TÚY (KHÔNG quảng cáo/KHÔNG nhắc ứng dụng): Đặt 1 câu hỏi cực gần gũi để thầy cô GDTC cùng tám chuyện cuối ngày.',
    },
  ];

  const vnNow = new Date(nowMs + VN_OFFSET_MS);
  const baseYear = vnNow.getUTCFullYear();
  const baseMonth = vnNow.getUTCMonth();
  const baseDay = vnNow.getUTCDate();

  const slots: Array<{
    scheduledAtMs: number;
    slotLabel: string;
    pillarKey: string;
    pillarLabel: string;
    pillarBrief: string;
    isStoryOnly: boolean;
  }> = [];

  const allReservedMs = [...validOccupied];
  let dayOffset = 0;

  for (let i = 0; i < count; i++) {
    const p = pillars[i % pillars.length];
    let candidateUtcMs =
      Date.UTC(baseYear, baseMonth, baseDay + dayOffset, p.slotHour, p.slotMin, 0, 0) - VN_OFFSET_MS;

    const minFromPrev = slots.length > 0 ? slots[slots.length - 1].scheduledAtMs + MIN_GAP_MS : minValidMs;
    let safetyDays = 0;
    while (
      safetyDays < 27 &&
      (candidateUtcMs < minFromPrev ||
        allReservedMs.some((occupied) => Math.abs(candidateUtcMs - occupied) < MIN_GAP_MS))
    ) {
      dayOffset += 1;
      safetyDays += 1;
      candidateUtcMs =
        Date.UTC(baseYear, baseMonth, baseDay + dayOffset, p.slotHour, p.slotMin, 0, 0) - VN_OFFSET_MS;
    }

    slots.push({
      scheduledAtMs: candidateUtcMs,
      slotLabel: p.slotLabel,
      pillarKey: p.pillarKey,
      pillarLabel: p.pillarLabel,
      pillarBrief: p.pillarBrief,
      isStoryOnly: p.isStoryOnly,
    });
    allReservedMs.push(candidateUtcMs);
    dayOffset += 1;
  }

  return slots;
}

async function handleAutoPlan(body: any, aiClient: GoogleGenAI): Promise<Response> {
  const rawCount = Math.floor(Number(body?.count) || 5);
  const count = Math.max(2, Math.min(7, rawCount));
  const educationLevelRaw = String(body?.educationLevel || 'all').trim();
  const educationLevel = ['primary', 'thcs', 'thpt', 'all'].includes(educationLevelRaw)
    ? educationLevelRaw
    : 'all';
  const weekNum = Math.max(0, Math.min(35, Math.floor(Number(body?.week) || 0)));
  const safeLink = parseSafePublicHttpsUrl(body?.attachLink ?? 'https://giaoan2018.vercel.app');
  if (safeLink === null) {
    return jsonResponse({ success: false, error: 'Đường dẫn đính kèm không hợp lệ (chỉ chấp nhận https:// công khai).' }, 400);
  }

  const occupiedTimestampsMs: number[] = Array.isArray(body?.occupiedTimestampsMs)
    ? body.occupiedTimestampsMs.map((v: unknown) => Number(v)).filter((n: number) => Number.isFinite(n) && n > 0)
    : [];

  const slots = computeUpcomingTeacherGoldenSlots(count, occupiedTimestampsMs);
  const levelLabelMap: Record<string, string> = {
    primary: 'Giáo dục thể chất Tiểu học (Lớp 1–5, chuẩn CV 2345)',
    thcs: 'Giáo dục thể chất THCS (Lớp 6–9, chuẩn CV 5512)',
    thpt: 'Giáo dục thể chất THPT (Lớp 10–12, chuẩn CV 5512)',
    all: 'Giáo dục thể chất cả 3 cấp học (Tiểu học · THCS · THPT)',
  };

  const slotPlanText = slots
    .map(
      (s, idx) =>
        `Bài ${idx + 1} [${s.pillarLabel} · Khung giờ: ${s.slotLabel} · ${s.isStoryOnly ? 'CHỈ KỂ CHUYỆN/CẢM XÚC, CẤM NHẮC APP/BỘ MẪU' : 'CÓ THỂ NHẮC GIẢI PHÁP/CÔNG CỤ'}]: ${s.pillarBrief}`
    )
    .join('\n');

  const systemInstruction = [
    'Bạn là người quản lý nội dung cộng đồng Giáo viên Giáo dục thể chất (GDTC) Việt Nam — viết bài Facebook NGẮN GỌN, CHÂN THẬT, ĐÚNG CHỦ ĐỀ để Admin duyệt trước khi lên lịch tự động.',
    '1. Mỗi bài Fanpage ngắn gọn từ 90 đến 145 từ, chia 3–4 đoạn ngắn thoáng mắt trên điện thoại.',
    '2. Tách bạch bài kể chuyện (KHÔNG nhắc ứng dụng) với bài chia sẻ giải pháp công nghệ.',
    '3. Chỉ gắn 3 đến 4 hashtag ngắn gọn, không chèn URL thô trong thân bài.',
    '4. Mỗi bài kèm 3 phiên bản ngắn (60–100 từ) cho Hội nhóm Giáo viên.',
  ].join('\n');

  const prompt = [
    `Hãy tạo đúng ${count} bài viết NGẮN GỌN (90–145 từ/bài) theo đúng lịch khung giờ vàng giáo viên Việt Nam dưới đây:`,
    slotPlanText,
    `Cấp học mục tiêu: ${levelLabelMap[educationLevel]}`,
    weekNum > 0 ? `Tuần học hiện tại: Tuần ${weekNum}` : 'Dùng linh hoạt cho năm học GDPT 2018',
    `Đường dẫn PE SmartPlan 2.0 (CHỈ dùng cho firstCommentCta của các bài giải pháp): ${safeLink || 'https://giaoan2018.vercel.app'}`,
    'Trả về đúng định dạng JSON mảng items theo schema.',
  ].join('\n\n');

  try {
    const response = await aiClient.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            items: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  keywords: { type: Type.ARRAY, items: { type: Type.STRING } },
                  hashtags: { type: Type.ARRAY, items: { type: Type.STRING } },
                  fanpageContent: { type: Type.STRING },
                  firstCommentCta: { type: Type.STRING },
                  groupVariants: { type: Type.ARRAY, items: { type: Type.STRING } },
                },
                required: ['title', 'keywords', 'hashtags', 'fanpageContent', 'firstCommentCta', 'groupVariants'],
              },
            },
          },
          required: ['items'],
        },
      },
    });

    const rawText = (response.text || '').trim();
    if (!rawText) {
      return jsonResponse({ success: false, error: 'AI chưa trả về lịch chiến dịch. Vui lòng thử lại.' }, 502);
    }
    const parsed = JSON.parse(rawText);
    const rawItems: any[] = Array.isArray(parsed?.items) ? parsed.items : [];
    if (rawItems.length === 0) {
      return jsonResponse({ success: false, error: 'AI không tạo được danh sách bài viết.' }, 502);
    }

    const plannedItems = rawItems.slice(0, count).map((item, idx) => {
      const slot = slots[idx] || slots[slots.length - 1];
      const keywords = Array.isArray(item.keywords)
        ? item.keywords.map((k: unknown) => String(k || '').trim().slice(0, 80)).filter(Boolean).slice(0, 10)
        : [];
      const hashtags = Array.isArray(item.hashtags)
        ? item.hashtags
            .map((h: unknown) => {
              const s = String(h || '').trim().replace(/\s+/g, '');
              if (!s) return '';
              return (s.startsWith('#') ? s : `#${s}`).slice(0, 50);
            })
            .filter(Boolean)
            .slice(0, 5)
        : [];
      const groupVariants = Array.isArray(item.groupVariants)
        ? item.groupVariants.map((v: unknown) => String(v || '').trim().slice(0, 4000)).filter(Boolean).slice(0, 4)
        : [];

      return {
        pillarKey: slot.pillarKey,
        pillarLabel: slot.pillarLabel,
        slotLabel: slot.slotLabel,
        scheduledAtMs: slot.scheduledAtMs,
        title: String(item.title || `${slot.pillarLabel} - Tuần ${weekNum || ''}`).trim().slice(0, 120),
        topic: `[${slot.pillarLabel} · ${slot.slotLabel}] ${String(item.title || '').trim()}`.slice(0, 240),
        educationLevel,
        week: weekNum,
        keywords,
        hashtags,
        fanpageContent: String(item.fanpageContent || '').trim().slice(0, 4000),
        firstCommentCta: String(item.firstCommentCta || '').trim().slice(0, 1000),
        groupVariants,
        attachLink: safeLink || 'https://giaoan2018.vercel.app',
      };
    });

    return jsonResponse({ success: true, items: plannedItems });
  } catch (err: any) {
    const status = isQuotaExhaustedError(err) ? 429 : 500;
    return jsonResponse(
      {
        success: false,
        error: isQuotaExhaustedError(err)
          ? 'Hạn mức AI tạm hết lượt trong phút này. Vui lòng thử lại sau ít phút.'
          : `Không thể lập lịch tự động: ${String(err?.message || 'Lỗi AI').slice(0, 240)}`,
      },
      status
    );
  }
}

async function handleGeneratePost(body: any, aiClient: GoogleGenAI): Promise<Response> {
  const topic = String(body?.topic || '').trim().slice(0, 240);
  const educationLevelRaw = String(body?.educationLevel || 'primary').trim();
  const educationLevel = ['primary', 'thcs', 'thpt', 'all'].includes(educationLevelRaw)
    ? educationLevelRaw
    : 'primary';
  const weekNum = Math.max(0, Math.min(35, Math.floor(Number(body?.week) || 0)));
  const goal = String(body?.goal || 'chia_se_gia_tri').trim().slice(0, 80);
  const tone = String(body?.tone || 'gan_gui_dong_nghiep').trim().slice(0, 80);
  const safeLink = parseSafePublicHttpsUrl(body?.attachLink ?? 'https://giaoan2018.vercel.app');

  if (!topic) {
    return jsonResponse({ success: false, error: 'Vui lòng nhập chủ đề hoặc ý tưởng bài viết.' }, 400);
  }
  if (safeLink === null) {
    return jsonResponse({ success: false, error: 'Đường dẫn đính kèm không hợp lệ (chỉ chấp nhận https:// công khai).' }, 400);
  }

  try {
    const response = await aiClient.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: [
        `Chủ đề bài viết Facebook cho Giáo viên GDTC: ${topic}`,
        `Cấp học: ${educationLevel} | Tuần: ${weekNum || 'linh hoạt'} | Mục tiêu: ${goal} | Giọng điệu: ${tone}`,
        `Link đặt ở bình luận #1 (không dán vào thân bài): ${safeLink || 'https://giaoan2018.vercel.app'}`,
        'Viết bài Fanpage ngắn gọn (100–165 từ), tự nhiên, kèm 3–4 hashtag và 4 biến thể cho Hội nhóm Giáo viên.',
      ].join('\n'),
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            keywords: { type: Type.ARRAY, items: { type: Type.STRING } },
            hashtags: { type: Type.ARRAY, items: { type: Type.STRING } },
            fanpageContent: { type: Type.STRING },
            firstCommentCta: { type: Type.STRING },
            groupVariants: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: ['title', 'keywords', 'hashtags', 'fanpageContent', 'firstCommentCta', 'groupVariants'],
        },
      },
    });

    const parsed = JSON.parse((response.text || '{}').trim());
    return jsonResponse({
      success: true,
      result: {
        title: String(parsed.title || topic).trim().slice(0, 140),
        keywords: Array.isArray(parsed.keywords) ? parsed.keywords.slice(0, 12) : [],
        hashtags: Array.isArray(parsed.hashtags) ? parsed.hashtags.slice(0, 6) : [],
        fanpageContent: String(parsed.fanpageContent || '').trim().slice(0, 4000),
        firstCommentCta: String(parsed.firstCommentCta || '').trim().slice(0, 1000),
        groupVariants: Array.isArray(parsed.groupVariants) ? parsed.groupVariants.slice(0, 4) : [],
      },
    });
  } catch (err: any) {
    const status = isQuotaExhaustedError(err) ? 429 : 500;
    return jsonResponse(
      { success: false, error: `Không thể sinh nội dung AI: ${String(err?.message || 'Lỗi AI').slice(0, 220)}` },
      status
    );
  }
}

async function handleAnalyzePoster(body: any, aiClient: GoogleGenAI): Promise<Response> {
  const title = String(body?.title || '').trim().slice(0, 180);
  const topic = String(body?.topic || '').trim().slice(0, 260);
  const fanpageContent = String(body?.fanpageContent || '').trim().slice(0, 4500);

  if (!fanpageContent && !title && !topic) {
    return jsonResponse({ success: false, error: 'Cần có nội dung hoặc tiêu đề bài viết để phân tích ảnh.' }, 400);
  }

  try {
    const response = await aiClient.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Phân tích bài viết Facebook sau cho giáo viên GDTC và đề xuất cấu hình Poster phù hợp (layoutStyle, badge, headline, subheadline, highlights 2-3 dòng ngắn, cta, theme, visualMotif):\nTiêu đề: ${title}\nChủ đề: ${topic}\nNội dung:\n${fanpageContent}`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            analysisSummary: { type: Type.STRING },
            mentionsApp: { type: Type.BOOLEAN },
            poster: {
              type: Type.OBJECT,
              properties: {
                layoutStyle: { type: Type.STRING },
                badge: { type: Type.STRING },
                headline: { type: Type.STRING },
                subheadline: { type: Type.STRING },
                highlights: { type: Type.ARRAY, items: { type: Type.STRING } },
                cta: { type: Type.STRING },
                theme: { type: Type.STRING },
                visualMotif: { type: Type.STRING },
              },
              required: ['layoutStyle', 'badge', 'headline', 'subheadline', 'highlights', 'cta', 'theme', 'visualMotif'],
            },
          },
          required: ['analysisSummary', 'mentionsApp', 'poster'],
        },
      },
    });
    const parsed = JSON.parse((response.text || '{}').trim());
    return jsonResponse({ success: true, result: parsed });
  } catch (err: any) {
    return jsonResponse(
      { success: false, error: `Không thể phân tích Poster: ${String(err?.message || 'Lỗi AI').slice(0, 200)}` },
      isQuotaExhaustedError(err) ? 429 : 500
    );
  }
}

async function handleAnalyzeVideo(body: any, aiClient: GoogleGenAI): Promise<Response> {
  const title = String(body?.title || '').trim().slice(0, 180);
  const topic = String(body?.topic || '').trim().slice(0, 260);
  const fanpageContent = String(body?.fanpageContent || '').trim().slice(0, 4500);

  if (!fanpageContent && !title && !topic) {
    return jsonResponse({ success: false, error: 'Cần có nội dung bài viết để dựng kịch bản Video.' }, 400);
  }

  try {
    const response = await aiClient.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Phân tích bài viết sau và tạo kịch bản Video Reels 4 phân cảnh (3-4s/cảnh) cho giáo viên GDTC:\nTiêu đề: ${title}\nChủ đề: ${topic}\nNội dung:\n${fanpageContent}`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            analysisSummary: { type: Type.STRING },
            musicMood: { type: Type.STRING },
            accentTheme: { type: Type.STRING },
            footerLabel: { type: Type.STRING },
            scenes: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  tag: { type: Type.STRING },
                  headline: { type: Type.STRING },
                  caption: { type: Type.STRING },
                  durationSec: { type: Type.NUMBER },
                  sceneMotif: { type: Type.STRING },
                  motion: { type: Type.STRING },
                },
                required: ['id', 'tag', 'headline', 'caption', 'durationSec', 'sceneMotif', 'motion'],
              },
            },
          },
          required: ['analysisSummary', 'musicMood', 'accentTheme', 'footerLabel', 'scenes'],
        },
      },
    });
    const parsed = JSON.parse((response.text || '{}').trim());
    return jsonResponse({ success: true, result: parsed });
  } catch (err: any) {
    return jsonResponse(
      { success: false, error: `Không thể phân tích kịch bản video: ${String(err?.message || 'Lỗi AI').slice(0, 200)}` },
      isQuotaExhaustedError(err) ? 429 : 500
    );
  }
}

async function handleFacebookVerify(body: any): Promise<Response> {
  const creds = resolveFacebookCredentials(body);
  if (!creds.pageAccessToken) {
    return jsonResponse(
      {
        success: false,
        error: 'Thiếu Page Access Token. Bạn chỉ cần dán mã Token (Page ID sẽ được tự động nhận diện từ Facebook).',
      },
      400
    );
  }

  try {
    const resolved = await resolveLiveFacebookPageContext(creds.pageAccessToken, creds.pageId);
    if (!resolved.ok) {
      return jsonResponse({ success: false, error: resolved.error }, 400);
    }
    return jsonResponse({
      success: true,
      source: creds.source,
      tokenType: resolved.tokenType,
      page: resolved.page,
      discoveredPages: resolved.discoveredPages,
      notice: resolved.notice || '',
    });
  } catch (err: any) {
    return jsonResponse(
      {
        success: false,
        error: `Không kết nối được tới máy chủ Facebook: ${String(err?.message || 'Lỗi mạng').slice(0, 200)}`,
      },
      502
    );
  }
}

async function handleFacebookPublish(body: any): Promise<Response> {
  const creds = resolveFacebookCredentials(body);
  if (!creds.pageAccessToken) {
    return jsonResponse(
      {
        success: false,
        error: 'Chưa có Page Access Token của Fanpage. Vui lòng thiết lập ở tab Kết nối Fanpage trước.',
      },
      400
    );
  }

  const message = String(body?.message || '').trim();
  if (!message || message.length > 7800) {
    return jsonResponse(
      { success: false, error: 'Nội dung bài đăng không hợp lệ (cần từ 1 đến 7.800 ký tự).' },
      400
    );
  }

  const includeLinkInPost = Boolean(body?.includeLinkInPost);
  const safeLink = includeLinkInPost ? parseSafePublicHttpsUrl(body?.link) : '';
  if (includeLinkInPost && safeLink === null) {
    return jsonResponse(
      { success: false, error: 'Đường dẫn đính kèm không hợp lệ (chỉ chấp nhận URL https:// công khai).' },
      400
    );
  }

  const firstComment = String(body?.firstComment || '').trim().slice(0, 2000);
  const videoTitle = String(body?.videoTitle || '').trim().slice(0, 160);
  const rawVideoDataUrl = typeof body?.videoBase64 === 'string' ? body.videoBase64.trim() : '';
  let videoBuffer: Buffer | null = null;
  let videoMimeType: 'video/mp4' | 'video/webm' = 'video/webm';

  if (rawVideoDataUrl) {
    const vidMatch = rawVideoDataUrl.match(/^data:(video\/(?:mp4|webm))(?:;[^,]+)?;base64,([A-Za-z0-9+/=\s]+)$/);
    if (!vidMatch) {
      return jsonResponse(
        { success: false, error: 'Video đính kèm không đúng định dạng (chỉ hỗ trợ MP4 hoặc WebM).' },
        400
      );
    }
    videoMimeType = vidMatch[1] === 'video/mp4' ? 'video/mp4' : 'video/webm';
    const b64Clean = vidMatch[2].replace(/\s+/g, '');
    videoBuffer = Buffer.from(b64Clean, 'base64');
    if (videoBuffer.byteLength < 1000 || videoBuffer.byteLength > 16 * 1024 * 1024) {
      return jsonResponse({ success: false, error: 'File Video không hợp lệ hoặc vượt quá 16MB.' }, 400);
    }
  }

  const rawImageDataUrl = !videoBuffer && typeof body?.imageBase64 === 'string' ? body.imageBase64.trim() : '';
  let photoBuffer: Buffer | null = null;
  let photoMimeType: 'image/png' | 'image/jpeg' = 'image/png';

  if (rawImageDataUrl) {
    const imgMatch = rawImageDataUrl.match(/^data:(image\/(?:png|jpeg|jpg));base64,([A-Za-z0-9+/=\s]+)$/);
    if (!imgMatch) {
      return jsonResponse(
        { success: false, error: 'Ảnh Poster đính kèm không đúng định dạng (chỉ hỗ trợ PNG hoặc JPG).' },
        400
      );
    }
    photoMimeType = imgMatch[1] === 'image/png' ? 'image/png' : 'image/jpeg';
    const b64Clean = imgMatch[2].replace(/\s+/g, '');
    photoBuffer = Buffer.from(b64Clean, 'base64');
    if (photoBuffer.byteLength < 100 || photoBuffer.byteLength > 6 * 1024 * 1024) {
      return jsonResponse({ success: false, error: 'Ảnh Poster không hợp lệ hoặc vượt quá giới hạn 6MB.' }, 400);
    }
  }

  const scheduledMsRaw = Number(body?.scheduledAtMs || 0);
  const isScheduled = Number.isFinite(scheduledMsRaw) && scheduledMsRaw > 0;
  let scheduledPublishTimeSec = 0;

  if (isScheduled) {
    scheduledPublishTimeSec = Math.floor(scheduledMsRaw / 1000);
    const nowSec = Math.floor(Date.now() / 1000);
    const minSec = nowSec + 11 * 60;
    const maxSec = nowSec + 29 * 24 * 60 * 60;
    if (scheduledPublishTimeSec < minSec || scheduledPublishTimeSec > maxSec) {
      return jsonResponse(
        {
          success: false,
          error: 'Facebook yêu cầu giờ hẹn đăng tự động phải cách hiện tại tối thiểu 11 phút và tối đa 29 ngày.',
        },
        400
      );
    }
  }

  try {
    const resolved = await resolveLiveFacebookPageContext(creds.pageAccessToken, creds.pageId);
    if (!resolved.ok) {
      return jsonResponse({ success: false, error: resolved.error }, 400);
    }

    let fbRes: globalThis.Response;
    if (videoBuffer) {
      const formData = new FormData();
      const blob = new Blob([new Uint8Array(videoBuffer)], { type: videoMimeType });
      formData.append(
        'source',
        blob,
        videoMimeType === 'video/mp4' ? 'pe-smartplan-reels.mp4' : 'pe-smartplan-reels.webm'
      );
      formData.append('description', safeLink ? `${message}\n\n${safeLink}` : message);
      if (videoTitle) formData.append('title', videoTitle);
      if (isScheduled) {
        formData.append('published', 'false');
        formData.append('scheduled_publish_time', String(scheduledPublishTimeSec));
        formData.append('unpublished_content_type', 'SCHEDULED');
      } else {
        formData.append('published', 'true');
      }

      fbRes = await fetch(`https://graph-video.facebook.com/v22.0/${resolved.effectivePageId}/videos`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${resolved.effectivePageToken}` },
        body: formData,
      });
    } else if (photoBuffer) {
      const formData = new FormData();
      const blob = new Blob([new Uint8Array(photoBuffer)], { type: photoMimeType });
      formData.append(
        'source',
        blob,
        photoMimeType === 'image/png' ? 'pe-smartplan-poster.png' : 'pe-smartplan-poster.jpg'
      );
      formData.append('caption', safeLink ? `${message}\n\n${safeLink}` : message);
      if (isScheduled) {
        formData.append('published', 'false');
        formData.append('scheduled_publish_time', String(scheduledPublishTimeSec));
        formData.append('unpublished_content_type', 'SCHEDULED');
      } else {
        formData.append('published', 'true');
      }

      fbRes = await fetch(`https://graph.facebook.com/v22.0/${resolved.effectivePageId}/photos`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${resolved.effectivePageToken}` },
        body: formData,
      });
    } else {
      const form = new URLSearchParams();
      form.set('message', message);
      if (safeLink) form.set('link', safeLink);
      if (isScheduled) {
        form.set('published', 'false');
        form.set('scheduled_publish_time', String(scheduledPublishTimeSec));
        form.set('unpublished_content_type', 'SCHEDULED');
      }

      fbRes = await fetch(`https://graph.facebook.com/v22.0/${resolved.effectivePageId}/feed`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resolved.effectivePageToken}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: form.toString(),
      });
    }

    const fbData: any = await fbRes.json().catch(() => ({}));
    const rawPostId = String(fbData?.post_id || fbData?.id || '').trim();
    if (!fbRes.ok || fbData?.error || !rawPostId) {
      const fbErr = fbData?.error?.message || `Facebook trả về mã lỗi ${fbRes.status}`;
      return jsonResponse({ success: false, error: `Facebook từ chối đăng bài: ${String(fbErr).slice(0, 280)}` }, 400);
    }

    let firstCommentPosted = false;
    let firstCommentId = '';
    let firstCommentError = '';

    if (!isScheduled && firstComment && /^[0-9_]+$/.test(rawPostId)) {
      try {
        const cForm = new URLSearchParams();
        cForm.set('message', firstComment);
        const cRes = await fetch(`https://graph.facebook.com/v22.0/${rawPostId}/comments`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${resolved.effectivePageToken}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: cForm.toString(),
        });
        const cData: any = await cRes.json().catch(() => ({}));
        if (cRes.ok && cData?.id) {
          firstCommentPosted = true;
          firstCommentId = String(cData.id);
        } else {
          firstCommentError = String(cData?.error?.message || 'Chưa tự động thêm được bình luận đầu tiên.').slice(0, 200);
        }
      } catch (cErr: any) {
        firstCommentError = String(cErr?.message || 'Lỗi mạng khi gửi bình luận đầu tiên.').slice(0, 200);
      }
    }

    return jsonResponse({
      success: true,
      fbPostId: rawPostId,
      hasPhoto: Boolean(photoBuffer),
      hasVideo: Boolean(videoBuffer),
      mode: isScheduled ? 'fb_scheduled' : 'immediate',
      scheduledAtMs: isScheduled ? scheduledPublishTimeSec * 1000 : 0,
      firstCommentPosted,
      firstCommentId,
      firstCommentError,
    });
  } catch (err: any) {
    return jsonResponse(
      {
        success: false,
        error: `Không thể gửi bài tới Facebook Graph API: ${String(err?.message || 'Lỗi mạng').slice(0, 200)}`,
      },
      502
    );
  }
}

async function handleGenerateComments(body: any, aiClient: GoogleGenAI): Promise<Response> {
  const title = String(body?.title || '').trim().slice(0, 200);
  const fanpageContent = String(body?.fanpageContent || '').trim().slice(0, 4500);
  const safeLink =
    parseSafePublicHttpsUrl(body?.attachLink ?? 'https://pe-smart-planner.vercel.app/') ||
    'https://pe-smart-planner.vercel.app/';

  if (!title && !fanpageContent) {
    return jsonResponse(
      { success: false, error: 'Vui lòng chọn bài viết hoặc dán nội dung bài đăng trước khi tạo bình luận.' },
      400
    );
  }

  const systemInstruction = [
    'Bạn là chuyên gia truyền thông cộng đồng Giáo viên Giáo dục thể chất (GDTC) Việt Nam.',
    'Nhiệm vụ: Tạo bộ BÌNH LUẬN MỞ RỘNG BÊN DƯỚI BÀI ĐĂNG FACEBOOK để kích thích tương tác (Like, Thả tim, Chia sẻ, Bình luận thật).',
    '1. Viết đúng giọng thật của giáo viên Việt Nam trên Facebook (ngắn gọn 2–4 câu, tự nhiên).',
    '2. Tạo 6 cặp Hỏi–Đáp đa góc nhìn: 2 câu kiểm chứng ("Có đúng như bài đăng không?", "Có vỡ bảng/thu phí ẩn không?") [skeptic_verify], 2 câu hỏi tính năng ("Ứng dụng làm được những gì?") [features_deep], 1 câu GV lớn tuổi/bận rộn [older_busy_teacher], 1 câu khảo sát kích Like/Thả tim/Chia sẻ [engagement_poll].',
    '3. Tạo thêm 2 bình luận ghim mở rộng (pinnedComments) dành cho Fanpage đăng trực tiếp dưới bài.',
  ].join('\n');

  try {
    const response = await aiClient.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Tiêu đề bài đã đăng: ${title || '(Không tiêu đề)'}\n\nNội dung bài:\n${fanpageContent || title}\n\nLink dùng thử miễn phí 120 ngày: ${safeLink}\n\nTrả về đúng JSON theo schema.`,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            pairs: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  angle: { type: Type.STRING },
                  title: { type: Type.STRING },
                  teacherPersona: { type: Type.STRING },
                  teacherQuestion: { type: Type.STRING },
                  pageReply: { type: Type.STRING },
                },
                required: ['angle', 'title', 'teacherPersona', 'teacherQuestion', 'pageReply'],
              },
            },
            pinnedComments: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  content: { type: Type.STRING },
                },
                required: ['title', 'content'],
              },
            },
          },
          required: ['pairs', 'pinnedComments'],
        },
      },
    });

    const parsed = JSON.parse((response.text || '{}').trim());
    const validAngles = new Set(['skeptic_verify', 'features_deep', 'older_busy_teacher', 'engagement_poll', 'cost_comparison']);
    const pairs = (Array.isArray(parsed?.pairs) ? parsed.pairs : [])
      .slice(0, 8)
      .map((p: any, idx: number) => ({
        id: `ai_cmt_${Date.now()}_${idx}`,
        angle: validAngles.has(String(p?.angle)) ? String(p.angle) : 'features_deep',
        title: String(p?.title || `Câu hỏi tương tác #${idx + 1}`).trim().slice(0, 160),
        teacherPersona: String(p?.teacherPersona || 'Giáo viên GDTC').trim().slice(0, 120),
        teacherQuestion: String(p?.teacherQuestion || '').trim().slice(0, 1800),
        pageReply: String(p?.pageReply || '').trim().slice(0, 2200),
      }))
      .filter((p: any) => p.teacherQuestion && p.pageReply);

    const pinnedComments = (Array.isArray(parsed?.pinnedComments) ? parsed.pinnedComments : [])
      .slice(0, 4)
      .map((c: any, idx: number) => ({
        id: `ai_pin_${Date.now()}_${idx}`,
        title: String(c?.title || `Bình luận ghim mở rộng #${idx + 1}`).trim().slice(0, 140),
        content: String(c?.content || '').trim().slice(0, 2500),
      }))
      .filter((c: any) => c.content);

    return jsonResponse({ success: true, pairs, pinnedComments });
  } catch (err: any) {
    return jsonResponse(
      { success: false, error: `Không thể sinh bộ bình luận AI: ${String(err?.message || 'Lỗi AI').slice(0, 220)}` },
      isQuotaExhaustedError(err) ? 429 : 500
    );
  }
}

async function handleFacebookComment(body: any): Promise<Response> {
  const creds = resolveFacebookCredentials(body);
  if (!creds.pageAccessToken) {
    return jsonResponse(
      {
        success: false,
        error: 'Chưa có Page Access Token của Fanpage. Vui lòng thiết lập ở tab Kết nối Fanpage trước.',
      },
      400
    );
  }

  const fbPostId = String(body?.fbPostId || '').trim();
  const parentCommentId = String(body?.parentCommentId || '').trim();
  const targetObjectId = parentCommentId || fbPostId;
  if (!/^[0-9_]{5,80}$/.test(targetObjectId)) {
    return jsonResponse(
      {
        success: false,
        error: 'Mã bài đăng Facebook (Post ID) hoặc Comment ID không hợp lệ (chỉ gồm chữ số và dấu _).',
      },
      400
    );
  }

  const message = String(body?.message || '').trim();
  if (!message || message.length > 3000) {
    return jsonResponse(
      { success: false, error: 'Nội dung bình luận không hợp lệ (cần từ 1 đến 3.000 ký tự).' },
      400
    );
  }

  try {
    const resolved = await resolveLiveFacebookPageContext(creds.pageAccessToken, creds.pageId);
    if (!resolved.ok) {
      return jsonResponse({ success: false, error: resolved.error }, 400);
    }

    const postCommentToTarget = async (idToUse: string) => {
      const cForm = new URLSearchParams();
      cForm.set('message', message);
      const r = await fetch(`https://graph.facebook.com/v22.0/${idToUse}/comments`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resolved.effectivePageToken}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: cForm.toString(),
      });
      const d: any = await r.json().catch(() => ({}));
      return { res: r, data: d, usedId: idToUse };
    };

    let attempt = await postCommentToTarget(targetObjectId);
    if (
      (!attempt.res.ok || attempt.data?.error || !attempt.data?.id) &&
      !parentCommentId &&
      !targetObjectId.includes('_') &&
      resolved.effectivePageId
    ) {
      const prefixed = `${resolved.effectivePageId}_${targetObjectId}`;
      const retryAttempt = await postCommentToTarget(prefixed);
      if (retryAttempt.res.ok && !retryAttempt.data?.error && retryAttempt.data?.id) {
        attempt = retryAttempt;
      }
    }

    const commentId = String(attempt.data?.id || '').trim();
    if (!attempt.res.ok || attempt.data?.error || !commentId) {
      const fbCode = Number(attempt.data?.error?.code || 0);
      const fbErr = String(attempt.data?.error?.message || `Facebook trả về mã lỗi ${attempt.res.status}`);
      if (fbCode === 200 || /sufficient permissions|pages_manage_engagement/i.test(fbErr)) {
        return jsonResponse(
          {
            success: false,
            code: 'MISSING_COMMENT_PERMISSION',
            error:
              'Mã Token Fanpage hiện tại mới có quyền đăng bài (pages_manage_posts) nhưng CHƯA có quyền đăng bình luận (pages_manage_engagement). Bạn hãy mở Trình khám phá API Đồ thị → mục "Thêm quyền" chọn thêm "pages_manage_engagement" → bấm "Generate Access Token" → chọn lại tên Fanpage → copy mã mới dán vào tab "Fanpage · Đã kết nối" (hoặc bấm "Copy & Mở bài FB" để dán bình luận ngay trong 2 giây).',
          },
          400
        );
      }
      return jsonResponse({ success: false, error: `Facebook từ chối đăng bình luận: ${fbErr.slice(0, 260)}` }, 400);
    }

    return jsonResponse({
      success: true,
      commentId,
      targetObjectId: attempt.usedId,
      permalink: `https://www.facebook.com/${commentId}`,
    });
  } catch (err: any) {
    return jsonResponse(
      {
        success: false,
        error: `Không thể gửi bình luận tới Facebook Graph API: ${String(err?.message || 'Lỗi mạng').slice(0, 200)}`,
      },
      502
    );
  }
}

async function handleGenerateGroupReply(body: any, aiClient: GoogleGenAI): Promise<Response> {
  const memberPost = String(body?.memberPost || '').trim().slice(0, 3500);
  const platform = String(body?.platform || 'facebook').trim() === 'zalo' ? 'zalo' : 'facebook';
  const safeAppLink =
    parseSafePublicHttpsUrl(body?.attachLink ?? 'https://pe-smart-planner.vercel.app/') ||
    'https://pe-smart-planner.vercel.app/';
  const safePageLink = parseSafePublicHttpsUrl(body?.fanpageLink ?? '') || '';

  if (!memberPost) {
    return jsonResponse(
      { success: false, error: 'Vui lòng dán nội dung bài đăng/câu hỏi của thành viên trong nhóm.' },
      400
    );
  }

  const systemInstruction = [
    'Bạn là một Giáo viên Giáo dục thể chất (GDTC) nhiệt tình, giàu kinh nghiệm và thân thiện trong các nhóm Facebook & Zalo giáo viên Việt Nam.',
    'Nhiệm vụ: Đọc bài đăng/câu hỏi của một thành viên trong nhóm và viết 3 kiểu bình luận phản hồi CHÂN THẬT, TỰ NHIÊN, HỮU ÍCH, KHÔNG mang giọng quảng cáo thô hay spam.',
    'QUY TẮC BẮT BUỘC:',
    '1. "pureHelpful" (Giúp thật 100%, TUYỆT ĐỐI KHÔNG chèn link, KHÔNG nhắc tên phần mềm): Cho lời khuyên chuyên môn GDTC thực tế, đồng cảm ấm áp và đặt 1 câu hỏi nhỏ mở rộng để tăng sự hiện diện tự nhiên & uy tín trong nhóm (3–4 câu ngắn).',
    '2. "valueWithLink" (Hữu ích + Gắn link lợi ích tự nhiên): Trước hết giải quyết đúng nỗi khó của thành viên, sau đó giới thiệu nhẹ nhàng quyền lợi dùng thử miễn phí 120 ngày trên PE SmartPlan 2.0 (chuẩn CV 2345/5512, xuất Word không vỡ bảng, có sơ đồ & học liệu) kèm link trải nghiệm tự nhiên để thành viên thấy có lợi thật sự (3–5 câu).',
    '3. "zaloShort" (Bản gọn ấm áp cho nhóm Zalo): Ngắn 2–3 câu thân thiện, dễ đọc trên điện thoại, lịch sự, kèm link lợi ích nếu phù hợp.',
    '4. Không dùng từ ngữ quảng cáo phản cảm ("siêu phẩm", "mua ngay", "cam kết 100%"). Xưng hô gần gũi kiểu đồng nghiệp giáo viên (mình/em/thầy/cô).',
  ].join('\n');

  const prompt = [
    `Kênh thành viên đang hỏi: ${platform === 'zalo' ? 'Nhóm Zalo Giáo viên' : 'Nhóm Facebook Giáo viên'}`,
    `Nội dung bài đăng / câu hỏi của thành viên:\n"""\n${memberPost}\n"""`,
    `Đường dẫn lợi ích (PE SmartPlan 2.0 miễn phí 120 ngày): ${safeAppLink}`,
    safePageLink ? `Đường dẫn Fanpage (tùy chọn nhắc nếu hợp ngữ cảnh): ${safePageLink}` : '',
    'Trả về đúng định dạng JSON theo schema.',
  ]
    .filter(Boolean)
    .join('\n\n');

  try {
    const response = await aiClient.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            scenarioTitle: { type: Type.STRING, description: 'Tóm tắt ngắn 5-10 từ về nhu cầu của thành viên' },
            pureHelpful: { type: Type.STRING },
            valueWithLink: { type: Type.STRING },
            zaloShort: { type: Type.STRING },
          },
          required: ['scenarioTitle', 'pureHelpful', 'valueWithLink', 'zaloShort'],
        },
      },
    });

    const parsed = JSON.parse((response.text || '{}').trim());
    const result = {
      scenarioTitle: String(parsed?.scenarioTitle || 'Phản hồi bài thành viên nhóm').trim().slice(0, 140),
      pureHelpful: String(parsed?.pureHelpful || '').trim().slice(0, 2000),
      valueWithLink: String(parsed?.valueWithLink || '').trim().slice(0, 2200),
      zaloShort: String(parsed?.zaloShort || '').trim().slice(0, 1400),
    };

    if (!result.pureHelpful && !result.valueWithLink) {
      return jsonResponse({ success: false, error: 'AI chưa sinh được bình luận phù hợp. Vui lòng thử lại.' }, 502);
    }

    return jsonResponse({ success: true, result });
  } catch (err: any) {
    return jsonResponse(
      {
        success: false,
        error: `Không thể tạo bình luận nhóm bằng AI: ${String(err?.message || 'Lỗi AI').slice(0, 220)}`,
      },
      isQuotaExhaustedError(err) ? 429 : 500
    );
  }
}

async function handleAnalyzeGroupFeed(body: any, aiClient: GoogleGenAI): Promise<Response> {
  const rawItems: any[] = Array.isArray(body?.items) ? body.items.slice(0, 12) : [];
  const items = rawItems
    .map((it, idx) => ({
      index: idx,
      authorName: String(it?.authorName || `Thành viên #${idx + 1}`).trim().slice(0, 80),
      schoolOrGroupHint: String(it?.schoolOrGroupHint || '').trim().slice(0, 80),
      rawContent: String(it?.rawContent || '').trim().slice(0, 1800),
    }))
    .filter((it) => it.rawContent.length >= 8);

  if (items.length === 0) {
    return jsonResponse(
      { success: false, error: 'Vui lòng dán ít nhất 1 tin bài từ nhóm Facebook/Zalo để phân tích.' },
      400
    );
  }

  const systemInstruction = [
    'Bạn là chuyên gia phân tích cộng đồng Giáo viên Giáo dục thể chất (GDTC) Việt Nam.',
    'Nhiệm vụ: Đọc danh sách các bài đăng trong nhóm Facebook/Zalo giáo viên để:',
    '1. PHÁT HIỆN CHÍNH XÁC bài của GIÁO VIÊN GDTC THẬT đang công tác tại trường học vs. thành viên BÁN HÀNG / QUẢNG CÁO / MÔI GIỚI / SPAM.',
    '   - "real_teacher_life": Giáo viên GDTC thật chia sẻ đời sống sân tập, học sinh, trường học, Hội khỏe Phù Đổng, hội thao, ngày mưa nắng, cảm xúc nghề.',
    '   - "real_teacher_pro": Giáo viên GDTC thật hỏi hoặc chia sẻ chuyên môn (giáo án CV 2345/5512, động tác, sơ đồ, khởi động, đánh giá TT27/TT22, thi GVDG, SKKN).',
    '   - "seller_spam": Tài khoản bán hàng (quần áo thể thao, còi, dụng cụ, giá sỉ/lẻ, ship COD, inbox giá, tuyển CTV, vay vốn, bảo hiểm, viết thuê, bán chứng chỉ, quảng cáo).',
    '   - "uncertain": Bài quá ngắn hoặc chưa đủ căn cứ.',
    '2. Chấm điểm "teacherConfidence" từ 0 đến 100 (bán hàng <= 20, GV thật >= 75).',
    '3. Với MỌI bài của GIÁO VIÊN THẬT ("real_teacher_life" hoặc "real_teacher_pro"), soạn 2 câu bình luận XÂY DỰNG MỐI QUAN HỆ CHÂN THÀNH:',
    '   - "thankYouReply": 2–3 câu ấm áp, cảm ơn bài chia sẻ/câu hỏi của thầy cô, đồng cảm nghề giáo viên GDTC. TUYỆT ĐỐI KHÔNG BÁN HÀNG, KHÔNG CHÈN LINK, KHÔNG NHẮC PHẦN MỀM.',
    '   - "deepenRelationReply": 2–3 câu hỏi thăm chuyên môn hoặc sân tập trường thầy cô để gợi mở cuộc trò chuyện thân thiết giữa đồng nghiệp (KHÔNG bán hàng, KHÔNG link).',
    '4. Với bài "seller_spam", để trống thankYouReply và deepenRelationReply ("").',
  ].join('\n');

  const prompt = [
    'Phân tích danh sách bài đăng sau và trả về đúng JSON mảng results khớp theo index:',
    JSON.stringify(items, null, 2),
  ].join('\n\n');

  try {
    const response = await aiClient.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            results: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  index: { type: Type.INTEGER },
                  classification: {
                    type: Type.STRING,
                    description: 'real_teacher_life | real_teacher_pro | seller_spam | uncertain',
                  },
                  teacherConfidence: { type: Type.INTEGER },
                  topicTag: { type: Type.STRING },
                  signals: { type: Type.ARRAY, items: { type: Type.STRING } },
                  thankYouReply: { type: Type.STRING },
                  deepenRelationReply: { type: Type.STRING },
                },
                required: [
                  'index',
                  'classification',
                  'teacherConfidence',
                  'topicTag',
                  'signals',
                  'thankYouReply',
                  'deepenRelationReply',
                ],
              },
            },
          },
          required: ['results'],
        },
      },
    });

    const parsed = JSON.parse((response.text || '{}').trim());
    const validClass = new Set(['real_teacher_life', 'real_teacher_pro', 'seller_spam', 'uncertain']);
    const results = (Array.isArray(parsed?.results) ? parsed.results : []).map((r: any) => ({
      index: Math.max(0, Math.min(items.length - 1, Math.floor(Number(r?.index) || 0))),
      classification: validClass.has(String(r?.classification)) ? String(r.classification) : 'uncertain',
      teacherConfidence: Math.max(0, Math.min(100, Math.round(Number(r?.teacherConfidence) || 50))),
      topicTag: String(r?.topicTag || 'Trao đổi nhóm GV').trim().slice(0, 80),
      signals: Array.isArray(r?.signals)
        ? r.signals.map((s: unknown) => String(s || '').trim().slice(0, 140)).filter(Boolean).slice(0, 4)
        : [],
      thankYouReply: String(r?.thankYouReply || '').trim().slice(0, 1200),
      deepenRelationReply: String(r?.deepenRelationReply || '').trim().slice(0, 1200),
    }));

    return jsonResponse({ success: true, results });
  } catch (err: any) {
    return jsonResponse(
      {
        success: false,
        error: `Không thể phân tích danh sách tin bài bằng AI: ${String(err?.message || 'Lỗi AI').slice(0, 220)}`,
      },
      isQuotaExhaustedError(err) ? 429 : 500
    );
  }
}

async function handleRequest(request: Request): Promise<Response> {
  const adminCheck = await verifyAdminRequest(request);
  if (!adminCheck.ok) {
    return jsonResponse(
      {
        success: false,
        error: adminCheck.reason || 'Chỉ quản trị viên mới có quyền truy cập Phòng Truyền thông.',
      },
      403
    );
  }

  const route = resolveRoutePath(request);
  const method = request.method.toUpperCase();

  if (method === 'GET' && route === 'facebook/status') {
    const envPageId = parseValidFacebookPageId(process.env.FACEBOOK_PAGE_ID || '');
    const envToken = String(process.env.FACEBOOK_PAGE_ACCESS_TOKEN || '').trim();
    return jsonResponse({
      success: true,
      hasServerCredentials: Boolean(envToken),
      maskedPageId: envPageId ? maskPageId(envPageId) : '',
      hasAiClient: Boolean(getAiClient()),
    });
  }

  if (method !== 'POST') {
    return jsonResponse({ success: false, error: `Phương thức không được hỗ trợ (${method}).` }, 405);
  }

  const body = await request.json().catch(() => ({}));

  if (route === 'facebook/verify') {
    return handleFacebookVerify(body);
  }
  if (route === 'facebook/publish') {
    return handleFacebookPublish(body);
  }
  if (route === 'facebook/comment') {
    return handleFacebookComment(body);
  }

  const aiClient = getAiClient();
  if (!aiClient) {
    return jsonResponse(
      {
        success: false,
        error: 'Chưa có GEMINI_API_KEY trên Vercel. Vui lòng kiểm tra mục Project Settings > Environment Variables rồi Redeploy.',
      },
      503
    );
  }

  if (route === 'auto-plan') {
    return handleAutoPlan(body, aiClient);
  }
  if (route === 'generate') {
    return handleGeneratePost(body, aiClient);
  }
  if (route === 'generate-comments') {
    return handleGenerateComments(body, aiClient);
  }
  if (route === 'generate-group-reply') {
    return handleGenerateGroupReply(body, aiClient);
  }
  if (route === 'analyze-group-feed') {
    return handleAnalyzeGroupFeed(body, aiClient);
  }
  if (route === 'analyze-poster') {
    return handleAnalyzePoster(body, aiClient);
  }
  if (route === 'analyze-video') {
    return handleAnalyzeVideo(body, aiClient);
  }

  return jsonResponse({ success: false, error: `Đường dẫn API không tồn tại (${method} /api/admin/marketing/${route}).` }, 404);
}

export async function GET(request: Request): Promise<Response> {
  return handleRequest(request);
}

export async function POST(request: Request): Promise<Response> {
  return handleRequest(request);
}
