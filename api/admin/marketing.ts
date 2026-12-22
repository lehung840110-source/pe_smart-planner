import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, Type } from '@google/genai';

export const maxDuration = 60;

const ADMIN_EMAIL = 'lehung840110@gmail.com';
const VN_OFFSET_MS = 7 * 60 * 60 * 1000;

let cachedFirebaseAppletConfig: Record<string, unknown> | null = null;

function getFirebaseAppletConfig(): Record<string, unknown> {
  if (cachedFirebaseAppletConfig !== null) return cachedFirebaseAppletConfig;
  const candidatePaths: string[] = [
    path.resolve(process.cwd(), 'firebase-applet-config.json'),
  ];
  try {
    const currentDir = path.dirname(fileURLToPath(import.meta.url));
    candidatePaths.push(path.resolve(currentDir, '../../firebase-applet-config.json'));
    candidatePaths.push(path.resolve(currentDir, '../firebase-applet-config.json'));
  } catch {}

  for (const cfgPath of candidatePaths) {
    try {
      if (fs.existsSync(cfgPath)) {
        const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          cachedFirebaseAppletConfig = parsed as Record<string, unknown>;
          return cachedFirebaseAppletConfig;
        }
      }
    } catch {}
  }

  cachedFirebaseAppletConfig = {};
  return cachedFirebaseAppletConfig;
}

function readBundledTutorialMediaManifest(): unknown[] {
  const candidatePaths: string[] = [
    path.resolve(process.cwd(), 'public', 'assets', 'tutorial_library', 'manifest.json'),
  ];
  try {
    const currentDir = path.dirname(fileURLToPath(import.meta.url));
    candidatePaths.push(
      path.resolve(currentDir, '../../public/assets/tutorial_library/manifest.json')
    );
  } catch {}
  for (const manifestPath of candidatePaths) {
    try {
      if (fs.existsSync(manifestPath)) {
        const parsed = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
  }
  return [];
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

function getFirebaseWebApiKey(): string {
  const envKey = String(process.env.FIREBASE_WEB_API_KEY || process.env.VITE_FIREBASE_API_KEY || '').trim();
  if (envKey) return envKey;
  const cfg = getFirebaseAppletConfig();
  return typeof cfg.apiKey === 'string' ? cfg.apiKey.trim() : '';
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
    if (emailVerified && (email === ADMIN_EMAIL || email === 'quantri@smartplan.pro.vn')) {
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
  const queryRoutes = url.searchParams
    .getAll('route')
    .map((segment) => segment.trim().replace(/^\/+|\/+$/g, ''))
    .filter(Boolean);
  if (queryRoutes.length > 0) return queryRoutes.join('/');
  const pathname = url.pathname.replace(/^\/api\/admin\/marketing\/?/, '').replace(/^\/+|\/+$/g, '');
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
        'Viết bài Fanpage ngắn gọn (100–165 từ), tự nhiên, kèm 6–8 hashtag tìm giáo viên Thể dục Đông Nam Á đúng cấp học (phối hợp tiếng Anh quốc tế + ASEAN + Việt Nam như #PrimaryPE #MiddleSchoolPE #HighSchoolPE #SEAPETeachers #PETeacher #MAPEHTeacher #GuruPJOK #CikguPJK #GDTC) và 4 biến thể cho Hội nhóm Giáo viên.',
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
        hashtags: Array.isArray(parsed.hashtags) ? parsed.hashtags.slice(0, 10) : [],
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
      contents: `Phân tích bài viết Facebook sau cho giáo viên GDTC và đề xuất cấu hình Poster sáng tạo, chuyên nghiệp (KHÔNG dùng app_showcase hay giao diện app cũ; chỉ chọn layoutStyle trong: story_editorial, positive_energy, warm_quote_card, ai_edu_modern, sports_impact, editorial_poster; kèm badge, headline, subheadline, highlights 2-3 dòng ngắn, cta, theme, visualMotif):\nTiêu đề: ${title}\nChủ đề: ${topic}\nNội dung:\n${fanpageContent}`,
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
    if (parsed?.poster?.layoutStyle === 'app_showcase') {
      parsed.poster.layoutStyle = 'ai_edu_modern';
    }
    return jsonResponse({ success: true, result: parsed });
  } catch (err: any) {
    return jsonResponse(
      { success: false, error: `Không thể phân tích Poster: ${String(err?.message || 'Lỗi AI').slice(0, 200)}` },
      isQuotaExhaustedError(err) ? 429 : 500
    );
  }
}

async function handleGeneratePosterArt(body: any, aiClient: GoogleGenAI): Promise<Response> {
  const title = String(body?.title || '').trim().slice(0, 200);
  const topic = String(body?.topic || '').trim().slice(0, 300);
  const fanpageContent = String(body?.fanpageContent || '').trim().slice(0, 8000);
  const goal = String(body?.goal || '').trim().slice(0, 80);
  const educationLevel = String(body?.educationLevel || 'all').trim().slice(0, 30);
  const requestedArtStyle = String(body?.artStyle || 'auto').trim().slice(0, 40);
  const requestedLayout = String(body?.layoutStyle || 'auto').trim().slice(0, 40);
  const aspectRatioRaw = String(body?.aspectRatio || '4:5').trim();
  const aspectRatio: '4:5' | '1:1' | '16:9' =
    aspectRatioRaw === '1:1' || aspectRatioRaw === '16:9' ? aspectRatioRaw : '4:5';
  const variationSeed = Math.max(1, Math.floor(Number(body?.variationSeed) || Date.now() % 10000));
  const customArtNote = String(body?.customArtNote || '').trim().slice(0, 300);

  if (!fanpageContent && !title && !topic) {
    return jsonResponse(
      { success: false, error: 'Vui lòng nhập hoặc chọn bài viết trước khi vẽ minh họa Poster mới.' },
      400
    );
  }

  const ART_STYLE_DIRECTIVES: Record<string, { labelVi: string; promptDirective: string }> = {
    cinematic_photo: {
      labelVi: 'Nhiếp ảnh điện ảnh 35mm',
      promptDirective:
        'Award-winning 35mm documentary editorial photography, authentic Vietnamese school & physical education atmosphere, golden-hour sunlit bokeh, shallow depth of field, Kodak Portra 400 film grain, magazine-cover composition.',
    },
    editorial_vector: {
      labelVi: 'Minh họa tạp chí hiện đại',
      promptDirective:
        'High-craft modern editorial vector illustration in the style of The New Yorker & Monocle magazine, bold expressive silhouettes, warm harmonious color blocking, subtle risograph paper texture, imaginative storytelling scene.',
    },
    pixar_3d: {
      labelVi: 'Đồ họa 3D sáng tạo (Pixar / Clay)',
      promptDirective:
        'Charming stylized 3D miniature diorama art (Pixar meets tactile handcrafted claymorphism), soft global illumination, volumetric warm sunbeams, expressive character & sports/teaching props, ultra-clean studio finish.',
    },
    watercolor_ink: {
      labelVi: 'Màu nước & nét mực nghệ thuật',
      promptDirective:
        'Poetic contemporary Vietnamese watercolor and fine sepia ink illustration on textured cold-press cotton paper, luminous amber sunlight washes, delicate schoolyard foliage, lyrical warmth.',
    },
    visual_metaphor: {
      labelVi: 'Ẩn dụ & So sánh sáng tạo',
      promptDirective:
        'Clever conceptual studio visual metaphor (inspired by Harvard Business Review & Pentagram posters): symbolic sculptural objects telling the exact core insight of the article, dramatic sculptural lighting, ultra-memorable single focal idea.',
    },
    sports_editorial: {
      labelVi: 'Thể thao tạp chí bùng nổ',
      promptDirective:
        'Dynamic high-energy Nike/ESPN editorial sports photography & graphic motion art, dramatic golden-cyan rim lighting, crisp athletic action freeze-frame, subtle luminous kinetic motion arcs, heroic low-angle perspective.',
    },
    retro_vietnam: {
      labelVi: 'Tranh cổ động VN hiện đại',
      promptDirective:
        'Contemporary Neo-Vintage Vietnamese fine-art silkscreen poster illustration, bold optimistic geometric composition, rich vermilion red, sunlit ochre gold, deep emerald teal and warm ivory palette, museum print quality (strictly NO text).',
    },
    minimal_glass_3d: {
      labelVi: 'Công nghệ ánh sáng 3D tối giản',
      promptDirective:
        'Sleek futuristic abstract 3D translucent glass & brushed-gold sculptural art with warm aurora light beams, floating crystal spheres and athletic track curves. Luxury minimalism, strictly NO screens, NO UI, NO text.',
    },
  };

  const CREATIVE_ANGLE_SEEDS = [
    'Use an unexpected low-angle heroic perspective with luminous rim light and clean negative space.',
    'Use an artistic overhead / isometric storytelling composition with rich depth and warm highlights.',
    'Use a poetic symbolic close-up focal object paired with a softly glowing atmospheric background.',
    'Use a dynamic diagonal visual rhythm leading the eye gracefully across the frame.',
    'Use an intimate golden-hour silhouette and warm atmospheric rays for deep emotional resonance.',
    'Use a playful bold color-contrast spotlight framing one unforgettable creative visual metaphor.',
  ];
  const angleHint = CREATIVE_ANGLE_SEEDS[variationSeed % CREATIVE_ANGLE_SEEDS.length];
  const validArtStyleIds = Object.keys(ART_STYLE_DIRECTIVES);
  const isSpecificStyle = validArtStyleIds.includes(requestedArtStyle);

  try {
    const dirResponse = await aiClient.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: [
        `Tiêu đề: ${title || '(chưa đặt)'}`,
        `Chủ đề: ${topic || '(chưa đặt)'} · Mục tiêu: ${goal || 'auto'} · Cấp học: ${educationLevel}`,
        `Tỷ lệ: ${aspectRatio} · Biến thể #${variationSeed}: ${angleHint}`,
        isSpecificStyle
          ? `BẮT BUỘC dùng phong cách: ${requestedArtStyle} (${ART_STYLE_DIRECTIVES[requestedArtStyle].promptDirective})`
          : `Chọn 1 trong 8 phong cách sáng tạo nhất: ${validArtStyleIds.join(', ')}`,
        customArtNote ? `Yêu cầu thêm: ${customArtNote}` : '',
        `Nội dung bài viết:\n${fanpageContent || title || topic}`,
        'Trả JSON gồm chosenArtStyle, artConceptVi, imagePromptEn (tiếng Anh 70-120 từ, TUYỆT ĐỐI KHÔNG chữ viết, KHÔNG số, KHÔNG logo, KHÔNG màn hình/giao diện phần mềm), layoutStyle (story_editorial | positive_energy | warm_quote_card | ai_edu_modern | sports_impact | editorial_poster), theme, badge, headline, subheadline, highlights (3 ý ngắn), cta.',
      ]
        .filter(Boolean)
        .join('\n'),
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            chosenArtStyle: { type: Type.STRING },
            artConceptVi: { type: Type.STRING },
            imagePromptEn: { type: Type.STRING },
            layoutStyle: { type: Type.STRING },
            theme: { type: Type.STRING },
            badge: { type: Type.STRING },
            headline: { type: Type.STRING },
            subheadline: { type: Type.STRING },
            highlights: { type: Type.ARRAY, items: { type: Type.STRING } },
            cta: { type: Type.STRING },
          },
          required: [
            'chosenArtStyle',
            'artConceptVi',
            'imagePromptEn',
            'layoutStyle',
            'theme',
            'badge',
            'headline',
            'subheadline',
            'highlights',
            'cta',
          ],
        },
      },
    });

    const dir = JSON.parse((dirResponse.text || '{}').trim());
    const resolvedArtStyle = isSpecificStyle
      ? requestedArtStyle
      : validArtStyleIds.includes(String(dir.chosenArtStyle || ''))
        ? String(dir.chosenArtStyle)
        : 'editorial_vector';
    const styleSpec = ART_STYLE_DIRECTIVES[resolvedArtStyle] || ART_STYLE_DIRECTIVES.editorial_vector;
    const validLayouts = [
      'story_editorial',
      'positive_energy',
      'warm_quote_card',
      'ai_edu_modern',
      'sports_impact',
      'editorial_poster',
    ];
    const resolvedLayout =
      requestedLayout !== 'auto' && validLayouts.includes(requestedLayout)
        ? requestedLayout
        : validLayouts.includes(String(dir.layoutStyle || ''))
          ? String(dir.layoutStyle)
          : 'story_editorial';
    const validThemes = [
      'golden_sunlight',
      'energy_orange',
      'warm_twilight',
      'campus_emerald',
      'tech_indigo',
      'athletic_navy',
    ];
    const resolvedTheme = validThemes.includes(String(dir.theme || '')) ? String(dir.theme) : 'golden_sunlight';

    const baseImagePrompt = String(dir.imagePromptEn || '').trim();
    const finalImagePrompt = [
      baseImagePrompt,
      `Art direction style: ${styleSpec.promptDirective}`,
      `Composition note: ${angleHint}`,
      'CRITICAL CONSTRAINTS: Strictly NO text, NO letters, NO words, NO numbers, NO captions, NO watermarks, NO logos, NO software UI, NO spreadsheets, NO computer/phone screens. Pure visual art illustration with crisp editorial composition and breathing room for typography overlay.',
    ].join(' ');

    const imgResponse = await aiClient.models.generateContent({
      model: 'gemini-3.1-flash-lite-image',
      contents: finalImagePrompt,
      config: {
        imageConfig: { aspectRatio },
      },
    });

    const parts = imgResponse.candidates?.[0]?.content?.parts || [];
    let generatedBase64 = '';
    let generatedMime = 'image/png';
    for (const part of parts) {
      if ((part as any).thought) continue;
      if (part.inlineData?.data) {
        generatedBase64 = part.inlineData.data;
        generatedMime = part.inlineData.mimeType || 'image/png';
        break;
      }
    }

    if (!generatedBase64) {
      return jsonResponse(
        { success: false, error: 'AI chưa tạo được hình minh họa ở lượt này. Vui lòng thử lại.' },
        502
      );
    }

    const posterHighlights = Array.isArray(dir.highlights)
      ? dir.highlights.map((h: unknown) => String(h || '').trim().slice(0, 58)).filter(Boolean).slice(0, 3)
      : [];

    return jsonResponse({
      success: true,
      result: {
        imageDataUrl: `data:${generatedMime};base64,${generatedBase64}`,
        artStyle: resolvedArtStyle,
        artStyleLabel: styleSpec.labelVi,
        artConceptVi: String(dir.artConceptVi || 'Đã vẽ minh họa độc bản hoàn toàn mới dành riêng cho bài viết này.')
          .trim()
          .slice(0, 320),
        imagePromptEn: baseImagePrompt.slice(0, 600),
        poster: {
          layoutStyle: resolvedLayout,
          theme: resolvedTheme,
          badge: String(dir.badge || 'SÁNG TẠO GDTC').trim().slice(0, 44),
          headline: String(dir.headline || title || topic || 'GIỜ HỌC SÁNG TẠO ĐẦY CẢM HỨNG').trim().slice(0, 68),
          subheadline: String(dir.subheadline || 'Lan tỏa giá trị thiết thực và năng lượng tích cực tới cộng đồng thầy cô GDTC.')
            .trim()
            .slice(0, 110),
          highlights: posterHighlights,
          cta: String(dir.cta || 'Lưu lại & chia sẻ cùng đồng nghiệp GDTC nhé!').trim().slice(0, 56),
        },
      },
    });
  } catch (err: any) {
    return jsonResponse(
      { success: false, error: `Không thể tạo minh họa AI cho Poster: ${String(err?.message || 'Lỗi AI').slice(0, 220)}` },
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
  const marketingVideoJobId = typeof body?.marketingVideoJobId === 'string' ? body.marketingVideoJobId.trim() : '';
  const rawVideoDataUrl = typeof body?.videoBase64 === 'string' ? body.videoBase64.trim() : '';
  let videoBuffer: Buffer | null = null;
  let videoMimeType: 'video/mp4' | 'video/webm' = 'video/mp4';

  if (marketingVideoJobId) {
    const videoCtx = getVideoAiClient();
    if (!videoCtx) {
      return jsonResponse({ success: false, error: 'Chưa cấu hình GEMINI_API_KEY để tải phim AI.' }, 503);
    }
    try {
      const interaction: any = await videoCtx.client.interactions.get(marketingVideoJobId);
      const videoPart = extractVideoFromInteraction(interaction);
      if (videoPart?.data && typeof videoPart.data === 'string') {
        videoBuffer = Buffer.from(videoPart.data, 'base64');
        videoMimeType = 'video/mp4';
      } else if (videoPart?.uri && typeof videoPart.uri === 'string') {
        const fetchHeaders: Record<string, string> = {};
        if (videoPart.uri.startsWith('https://generativelanguage.googleapis.com/')) {
          fetchHeaders['x-goog-api-key'] = videoCtx.apiKey;
        }
        const upstream = await fetch(videoPart.uri, { headers: fetchHeaders });
        if (!upstream.ok) {
          return jsonResponse({ success: false, error: 'Không tải được phim AI để đăng lên Fanpage.' }, 502);
        }
        videoBuffer = Buffer.from(await upstream.arrayBuffer());
        videoMimeType = 'video/mp4';
      } else {
        return jsonResponse({ success: false, error: 'Phim AI chưa hoàn tất hoặc đã hết hạn lưu trữ.' }, 404);
      }
    } catch (err: any) {
      return jsonResponse(
        { success: false, error: `Không thể lấy phim AI để đăng Fanpage: ${String(err?.message || 'Lỗi')}` },
        502
      );
    }
  } else if (rawVideoDataUrl) {
    // Robust data-URL parser handling MediaRecorder codecs with commas (e.g. data:video/mp4;codecs=avc1.42E01E,mp4a.40.2;base64,...)
    const base64Marker = ';base64,';
    const markerIdx = rawVideoDataUrl.indexOf(base64Marker);
    const headerPart = markerIdx > 0 ? rawVideoDataUrl.slice(0, markerIdx).toLowerCase() : '';
    const mimeMatch = headerPart.match(/^data:(video\/(?:mp4|webm|quicktime|x-matroska))(?:;.*)?$/);
    if (!mimeMatch || markerIdx < 0) {
      return jsonResponse(
        { success: false, error: 'Video đính kèm không đúng định dạng (chỉ hỗ trợ MP4 hoặc WebM).' },
        400
      );
    }
    videoMimeType = mimeMatch[1] === 'video/webm' ? 'video/webm' : 'video/mp4';
    const b64Clean = rawVideoDataUrl.slice(markerIdx + base64Marker.length).replace(/\s+/g, '');
    videoBuffer = Buffer.from(b64Clean, 'base64');
    if (videoBuffer.byteLength < 1000 || videoBuffer.byteLength > 24 * 1024 * 1024) {
      return jsonResponse({ success: false, error: 'File Video không hợp lệ hoặc vượt quá 24MB.' }, 400);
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

const FB_GRAPH_OBJECT_ID_REGEX = /^[0-9]{5,40}(_[0-9]{5,40})?$/;

function toSafeHttpsFacebookUrl(raw: unknown, fallback = ''): string {
  const s = String(raw || '').trim();
  if (!s) return fallback;
  try {
    const u = new URL(s);
    if (u.protocol !== 'https:') return fallback;
    return u.toString().slice(0, 500);
  } catch {
    return fallback;
  }
}

async function handleFacebookFeed(body: any): Promise<Response> {
  const creds = resolveFacebookCredentials(body);
  if (!creds.pageAccessToken) {
    return jsonResponse(
      {
        success: false,
        code: 'MISSING_TOKEN',
        error: 'Chưa kết nối Page Access Token của Fanpage. Vui lòng thiết lập ở tab "Kết Nối Fanpage" trước.',
      },
      400
    );
  }

  const limitNum = Math.max(5, Math.min(25, Math.floor(Number(body?.limit) || 12)));

  try {
    const resolved = await resolveLiveFacebookPageContext(creds.pageAccessToken, creds.pageId);
    if (!resolved.ok) {
      return jsonResponse({ success: false, error: resolved.error }, 400);
    }

    const richFields = [
      'id',
      'message',
      'story',
      'created_time',
      'permalink_url',
      'full_picture',
      'from{id,name}',
      'likes.summary(true).limit(0)',
      'comments.order(reverse_chronological).limit(20).summary(true){id,message,created_time,like_count,user_likes,from{id,name},comments.limit(5){id,message,created_time,from{id,name}}}',
    ].join(',');

    const fallbackFields = [
      'id',
      'message',
      'story',
      'created_time',
      'permalink_url',
      'full_picture',
      'likes.summary(true).limit(0)',
      'comments.order(reverse_chronological).limit(20).summary(true){id,message,created_time,like_count,comments.limit(5){id,message,created_time}}',
    ].join(',');

    const fetchFeed = async (fields: string) => {
      const url = `https://graph.facebook.com/v22.0/${resolved.effectivePageId}/feed?fields=${encodeURIComponent(fields)}&limit=${limitNum}`;
      const r = await fetch(url, {
        method: 'GET',
        headers: { Authorization: `Bearer ${resolved.effectivePageToken}` },
      });
      const d: any = await r.json().catch(() => ({}));
      return { res: r, data: d };
    };

    let permissionHint = '';
    let attempt = await fetchFeed(richFields);
    if (!attempt.res.ok || attempt.data?.error) {
      const firstErrMsg = String(attempt.data?.error?.message || '');
      const firstCode = Number(attempt.data?.error?.code || 0);
      if (firstCode !== 190) {
        const fallbackAttempt = await fetchFeed(fallbackFields);
        if (fallbackAttempt.res.ok && !fallbackAttempt.data?.error) {
          attempt = fallbackAttempt;
          permissionHint =
            'Đang đọc bài viết & bình luận ở chế độ cơ bản. Nếu muốn hiển thị đầy đủ tên người bình luận và bài khách đăng lên Trang, hãy cấp thêm quyền "pages_read_user_content" khi tạo Token.';
        } else if (firstErrMsg) {
          attempt = fallbackAttempt;
        }
      }
    }

    if (!attempt.res.ok || attempt.data?.error) {
      const fbCode = Number(attempt.data?.error?.code || 0);
      const fbErr = String(attempt.data?.error?.message || `Facebook trả về mã lỗi ${attempt.res.status}`);
      if (fbCode === 190) {
        return jsonResponse(
          {
            success: false,
            code: 'TOKEN_EXPIRED',
            error: 'Mã Page Access Token đã hết hạn hoặc bị thu hồi. Vui lòng vào tab "Kết Nối Fanpage" để lấy mã mới.',
          },
          401
        );
      }
      if (fbCode === 10 || fbCode === 200 || /pages_read_engagement|pages_read_user_content|permission/i.test(fbErr)) {
        return jsonResponse(
          {
            success: false,
            code: 'MISSING_READ_PERMISSION',
            error:
              'Mã Token Fanpage chưa đủ quyền đọc bài viết & bình luận. Hãy vào Graph API Explorer → chọn thêm quyền "pages_read_engagement", "pages_read_user_content" và "pages_manage_engagement" → Generate Access Token → chọn lại Fanpage và dán vào tab "Kết Nối Fanpage".',
          },
          400
        );
      }
      return jsonResponse(
        { success: false, error: `Facebook không trả về danh sách bài đăng: ${fbErr.slice(0, 260)}` },
        400
      );
    }

    const rawPosts: any[] = Array.isArray(attempt.data?.data) ? attempt.data.data : [];
    const pageId = resolved.effectivePageId;
    const pageName = resolved.page.name;

    let visitorPostsCount = 0;
    let totalComments = 0;
    let unansweredCommentsCount = 0;

    const posts = rawPosts
      .filter((p) => p && typeof p.id === 'string' && FB_GRAPH_OBJECT_ID_REGEX.test(p.id.trim()))
      .map((p) => {
        const postId = String(p.id).trim();
        const authorId = String(p.from?.id || '').trim();
        const authorName = String(p.from?.name || (authorId && authorId !== pageId ? 'Giáo viên / Khách truy cập' : pageName)).trim();
        const isFromVisitor = Boolean(authorId && authorId !== pageId);
        if (isFromVisitor) visitorPostsCount += 1;

        const rawComments: any[] = Array.isArray(p.comments?.data) ? p.comments.data : [];
        const comments = rawComments
          .filter((c) => c && typeof c.id === 'string' && FB_GRAPH_OBJECT_ID_REGEX.test(c.id.trim()))
          .map((c) => {
            const cId = String(c.id).trim();
            const cAuthorId = String(c.from?.id || '').trim();
            const isFromPage = Boolean(cAuthorId && cAuthorId === pageId);
            const cAuthorName = String(c.from?.name || (isFromPage ? pageName : 'Thầy/Cô (Khách Fanpage)')).trim();

            const rawReplies: any[] = Array.isArray(c.comments?.data) ? c.comments.data : [];
            const pageReplies = rawReplies
              .filter((r) => r && typeof r.id === 'string')
              .map((r) => ({
                id: String(r.id).trim(),
                message: String(r.message || '').trim().slice(0, 1500),
                createdTime: String(r.created_time || ''),
                authorName: String(r.from?.name || (String(r.from?.id || '') === pageId ? pageName : 'Phản hồi')).trim(),
                isFromPage: String(r.from?.id || '') === pageId,
              }));

            const alreadyRepliedByPage = pageReplies.some((r) => r.isFromPage);
            if (!isFromPage) {
              totalComments += 1;
              if (!alreadyRepliedByPage) unansweredCommentsCount += 1;
            }

            return {
              id: cId,
              postId,
              message: String(c.message || '').trim().slice(0, 2000),
              createdTime: String(c.created_time || ''),
              authorId: cAuthorId,
              authorName: cAuthorName.slice(0, 120),
              isFromPage,
              likesCount: Math.max(0, Number(c.like_count) || 0),
              userLikes: Boolean(c.user_likes),
              alreadyRepliedByPage,
              pageReplies,
            };
          });

        return {
          id: postId,
          message: String(p.message || '').trim().slice(0, 4000),
          story: String(p.story || '').trim().slice(0, 300),
          createdTime: String(p.created_time || ''),
          permalinkUrl: toSafeHttpsFacebookUrl(p.permalink_url, `https://www.facebook.com/${postId}`),
          fullPicture: toSafeHttpsFacebookUrl(p.full_picture, ''),
          authorId: authorId || pageId,
          authorName: authorName.slice(0, 120),
          isFromVisitor,
          likesCount: Math.max(0, Number(p.likes?.summary?.total_count) || 0),
          commentsCount: Math.max(comments.length, Number(p.comments?.summary?.total_count) || 0),
          comments,
        };
      });

    return jsonResponse({
      success: true,
      page: resolved.page,
      scannedAtMs: Date.now(),
      permissionHint,
      summary: {
        totalPosts: posts.length,
        visitorPostsCount,
        totalComments,
        unansweredCommentsCount,
      },
      posts,
    });
  } catch (err: any) {
    return jsonResponse(
      {
        success: false,
        error: `Không thể quét bài viết Fanpage từ Facebook: ${String(err?.message || 'Lỗi mạng').slice(0, 200)}`,
      },
      502
    );
  }
}

async function handleFacebookInteract(body: any): Promise<Response> {
  const creds = resolveFacebookCredentials(body);
  if (!creds.pageAccessToken) {
    return jsonResponse(
      {
        success: false,
        error: 'Chưa có Page Access Token của Fanpage. Vui lòng kết nối ở tab "Kết Nối Fanpage" trước.',
      },
      400
    );
  }

  const objectId = String(body?.objectId || '').trim();
  if (!FB_GRAPH_OBJECT_ID_REGEX.test(objectId)) {
    return jsonResponse(
      { success: false, error: 'Mã bài viết hoặc bình luận Facebook không hợp lệ.' },
      400
    );
  }

  const actionRaw = String(body?.action || '').trim().toLowerCase();
  if (actionRaw !== 'like' && actionRaw !== 'unlike' && actionRaw !== 'comment') {
    return jsonResponse(
      { success: false, error: 'Hành động tương tác không hợp lệ (chỉ hỗ trợ like, unlike, comment).' },
      400
    );
  }

  const message = String(body?.message || '').trim();
  if (actionRaw === 'comment' && (!message || message.length > 2000)) {
    return jsonResponse(
      { success: false, error: 'Nội dung bình luận cần từ 1 đến 2.000 ký tự.' },
      400
    );
  }

  try {
    const resolved = await resolveLiveFacebookPageContext(creds.pageAccessToken, creds.pageId);
    if (!resolved.ok) {
      return jsonResponse({ success: false, error: resolved.error }, 400);
    }

    let fbRes: globalThis.Response;
    if (actionRaw === 'like' || actionRaw === 'unlike') {
      fbRes = await fetch(`https://graph.facebook.com/v22.0/${objectId}/likes`, {
        method: actionRaw === 'like' ? 'POST' : 'DELETE',
        headers: {
          Authorization: `Bearer ${resolved.effectivePageToken}`,
        },
      });
    } else {
      const form = new URLSearchParams();
      form.set('message', message);
      fbRes = await fetch(`https://graph.facebook.com/v22.0/${objectId}/comments`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resolved.effectivePageToken}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: form.toString(),
      });
    }

    const fbData: any = await fbRes.json().catch(() => ({}));
    if (!fbRes.ok || fbData?.error) {
      const fbCode = Number(fbData?.error?.code || 0);
      const fbErr = String(fbData?.error?.message || `Facebook trả về mã lỗi ${fbRes.status}`);
      if (fbCode === 190) {
        return jsonResponse(
          {
            success: false,
            code: 'TOKEN_EXPIRED',
            error: 'Mã Page Access Token đã hết hạn. Vui lòng cập nhật lại ở tab "Kết Nối Fanpage".',
          },
          401
        );
      }
      if (fbCode === 10 || fbCode === 200 || /pages_manage_engagement|permission/i.test(fbErr)) {
        return jsonResponse(
          {
            success: false,
            code: 'MISSING_ENGAGEMENT_PERMISSION',
            error:
              'Mã Token Fanpage chưa có quyền "pages_manage_engagement" để Thích / Trả lời bình luận trực tiếp. Hãy cấp thêm quyền này trong Graph API Explorer và cập nhật Token ở tab "Kết Nối Fanpage".',
          },
          400
        );
      }
      return jsonResponse(
        { success: false, error: `Facebook từ chối thao tác tương tác: ${fbErr.slice(0, 260)}` },
        400
      );
    }

    const commentId = actionRaw === 'comment' ? String(fbData?.id || '').trim() : '';
    return jsonResponse({
      success: true,
      action: actionRaw,
      objectId,
      commentId,
      permalink: commentId ? `https://www.facebook.com/${commentId}` : `https://www.facebook.com/${objectId}`,
    });
  } catch (err: any) {
    return jsonResponse(
      {
        success: false,
        error: `Không thể gửi tương tác tới Facebook Graph API: ${String(err?.message || 'Lỗi mạng').slice(0, 200)}`,
      },
      502
    );
  }
}

async function handleFacebookSuggestReply(body: any, aiClient: GoogleGenAI): Promise<Response> {
  const mode = String(body?.mode || 'reply_comment').trim() === 'comment_post' ? 'comment_post' : 'reply_comment';
  const postText = String(body?.postText || '').trim().slice(0, 1800);
  const commentText = String(body?.commentText || '').trim().slice(0, 1200);
  const authorName = String(body?.authorName || 'Thầy/Cô').trim().slice(0, 80);
  const pageName = String(body?.pageName || 'Fanpage Giáo dục thể chất').trim().slice(0, 100);
  const includeSoftMention = Boolean(body?.includeSoftMention);

  if (mode === 'reply_comment' && !commentText && !postText) {
    return jsonResponse({ success: false, error: 'Cần có nội dung bình luận hoặc bài viết để AI gợi ý phản hồi.' }, 400);
  }
  if (mode === 'comment_post' && !postText) {
    return jsonResponse({ success: false, error: 'Cần có nội dung bài viết để AI gợi ý bình luận.' }, 400);
  }

  const systemInstruction = [
    `Bạn là chủ Fanpage "${pageName}" — một giáo viên Giáo dục thể chất (GDTC) Việt Nam chân thành, thân thiện đang tự tay tương tác lại với đồng nghiệp trên chính Fanpage của mình.`,
    'Hãy viết 3 phương án phản hồi tiếng Việt TỰ NHIÊN NHƯ NGƯỜI THẬT GÕ TAY (2–3 câu ngắn gọn, ấm áp, xưng hô lễ phép "thầy/cô" - "mình/em/ad"), KHÔNG dùng giọng máy móc hay quảng cáo lộ liễu:',
    '1. tone="chan_thanh": Cảm ơn ấm áp, đồng cảm chân thành với chia sẻ/câu hỏi của đồng nghiệp.',
    '2. tone="chuyen_mon": Hỏi thăm nhẹ nhàng hoặc trao đổi thêm một ý chuyên môn sân tập / dạy học GDTC rất thực tế để kéo dài cuộc trò chuyện.',
    '3. tone="gan_gui": Ngắn gọn (1–2 câu), gần gũi, dễ mến như đồng nghiệp cùng tổ chuyên môn đang trò chuyện.',
    includeSoftMention
      ? 'Chỉ ở phương án "chuyen_mon", có thể nhắc rất khéo và nhẹ nhàng rằng thầy cô có thể trải nghiệm miễn phí trên PE SmartPlan nếu cần hỗ trợ soạn giáo án/sơ đồ — tuyệt đối không bán hàng gay gắt.'
      : 'TUYỆT ĐỐI KHÔNG chèn link, KHÔNG quảng cáo, KHÔNG nhắc tên phần mềm hay bán hàng — 100% tương tác tự nhiên như làm thủ công.',
  ].join('\n');

  const prompt =
    mode === 'reply_comment'
      ? [
          `Ngữ cảnh bài viết trên Fanpage:\n"""${postText || '(Bài viết trên Fanpage)'}"""`,
          `Bình luận của ${authorName}:\n"""${commentText}"""`,
          'Hãy gợi ý đúng 3 câu trả lời bình luận tự nhiên dưới dạng JSON.',
        ].join('\n\n')
      : [
          `Bài đăng trên Fanpage (từ ${authorName}):\n"""${postText}"""`,
          'Hãy gợi ý đúng 3 bình luận tương tác tự nhiên của chủ Fanpage dành cho bài viết này dưới dạng JSON.',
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
            suggestions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  tone: { type: Type.STRING, description: 'chan_thanh | chuyen_mon | gan_gui' },
                  label: { type: Type.STRING },
                  text: { type: Type.STRING },
                },
                required: ['tone', 'label', 'text'],
              },
            },
          },
          required: ['suggestions'],
        },
      },
    });

    const parsed = JSON.parse((response.text || '{}').trim());
    const validTones = new Set(['chan_thanh', 'chuyen_mon', 'gan_gui']);
    const suggestions = (Array.isArray(parsed?.suggestions) ? parsed.suggestions : [])
      .slice(0, 3)
      .map((s: any, idx: number) => ({
        tone: validTones.has(String(s?.tone)) ? String(s.tone) : idx === 0 ? 'chan_thanh' : idx === 1 ? 'chuyen_mon' : 'gan_gui',
        label: String(s?.label || (idx === 0 ? 'Chân thành & ấm áp' : idx === 1 ? 'Trao đổi chuyên môn' : 'Ngắn gọn gần gũi'))
          .trim()
          .slice(0, 60),
        text: String(s?.text || '').trim().slice(0, 1200),
      }))
      .filter((s: { text: string }) => s.text.length > 0);

    if (suggestions.length === 0) {
      return jsonResponse({ success: false, error: 'AI chưa tạo được gợi ý phản hồi. Vui lòng thử lại.' }, 502);
    }

    return jsonResponse({ success: true, suggestions });
  } catch (err: any) {
    return jsonResponse(
      {
        success: false,
        error: isQuotaExhaustedError(err)
          ? 'Hạn mức AI tạm hết lượt trong phút này. Vui lòng thử lại sau ít phút.'
          : `Không thể gợi ý câu trả lời bằng AI: ${String(err?.message || 'Lỗi AI').slice(0, 220)}`,
      },
      isQuotaExhaustedError(err) ? 429 : 500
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

async function handleAnalyzeCinematicVideo(body: any, aiClient: GoogleGenAI): Promise<Response> {
  const fanpageContent = String(body?.fanpageContent || '').trim().slice(0, 8000);
  const title = String(body?.title || '').trim().slice(0, 200);
  const topic = String(body?.topic || '').trim().slice(0, 300);
  const goal = String(body?.goal || '').trim().slice(0, 80);
  const educationLevel = String(body?.educationLevel || 'primary').trim().slice(0, 30);
  const aspectRatio: '9:16' | '16:9' = body?.aspectRatio === '16:9' ? '16:9' : '9:16';
  const durationSec = [10, 12, 15].includes(Number(body?.durationSec)) ? Number(body?.durationSec) : 15;

  if (!fanpageContent && !title && !topic) {
    return jsonResponse(
      { success: false, error: 'Hãy tạo hoặc nhập nội dung bài viết trước khi AI đạo diễn kịch bản phim điện ảnh.' },
      400
    );
  }

  const systemInstruction = [
    'Bạn là Đạo diễn Phim Ngắn Điện Ảnh & Chuyên gia Truyền thông Giáo dục Việt Nam (Facebook Reels / TikTok cho Giáo viên GDTC).',
    `Chuyển thể bài viết thành MỘT KỊCH BẢN PHIM NGẮN ĐIỆN ẢNH LIỀN MẠCH DÀI ĐÚNG ${durationSec} GIÂY (${aspectRatio}) có câu chuyện cảm xúc, chuyển động máy quay steadicam/dolly mượt mà — TUYỆT ĐỐI KHÔNG phải ảnh ghép rời rạc.`,
    'Trả về JSON gồm: storyTitle, directorConcept, cameraMovement, beats (3 nhịp: timeRange, visualAction, cameraMove), cinematicPromptEn (120–185 từ tiếng Anh điện ảnh 35mm, smooth continuous gimbal/steadicam tracking, realistic Vietnamese PE teacher & students, ZERO slideshow frames, ZERO on-screen text/watermarks), voiceoverScriptVi (36–48 từ tiếng Việt truyền cảm vừa khít thời lượng), recommendedVoice ("female"|"male"), recommendedMusicMood ("upbeat_primary"|"energetic_sport"|"none").',
  ].join('\n');

  const prompt = [
    `Tiêu đề: ${title || '(chưa đặt)'}`,
    `Chủ đề: ${topic || '(chưa đặt)'}`,
    `Mục tiêu: ${goal || '(tự nhận diện)'} · Cấp học: ${educationLevel} · ${aspectRatio} · ${durationSec}s`,
    '--- BÀI VIẾT GỐC ---',
    fanpageContent || title || topic,
  ].join('\n');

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
            storyTitle: { type: Type.STRING },
            directorConcept: { type: Type.STRING },
            cameraMovement: { type: Type.STRING },
            beats: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  timeRange: { type: Type.STRING },
                  visualAction: { type: Type.STRING },
                  cameraMove: { type: Type.STRING },
                },
                required: ['timeRange', 'visualAction', 'cameraMove'],
              },
            },
            cinematicPromptEn: { type: Type.STRING },
            voiceoverScriptVi: { type: Type.STRING },
            recommendedVoice: { type: Type.STRING },
            recommendedMusicMood: { type: Type.STRING },
          },
          required: [
            'storyTitle',
            'directorConcept',
            'cameraMovement',
            'beats',
            'cinematicPromptEn',
            'voiceoverScriptVi',
            'recommendedVoice',
            'recommendedMusicMood',
          ],
        },
      },
    });
    const parsed = JSON.parse((response.text || '{}').trim());
    return jsonResponse({
      success: true,
      result: {
        storyTitle: String(parsed?.storyTitle || title || 'Câu chuyện sân tập GDTC').trim().slice(0, 100),
        directorConcept: String(parsed?.directorConcept || '').trim().slice(0, 400),
        cameraMovement: String(parsed?.cameraMovement || '').trim().slice(0, 300),
        beats: Array.isArray(parsed?.beats) ? parsed.beats.slice(0, 4) : [],
        cinematicPromptEn: String(parsed?.cinematicPromptEn || '').trim().slice(0, 2200),
        voiceoverScriptVi: String(parsed?.voiceoverScriptVi || '').trim().slice(0, 800),
        recommendedVoice: parsed?.recommendedVoice === 'male' ? 'male' : 'female',
        recommendedMusicMood:
          parsed?.recommendedMusicMood === 'energetic_sport'
            ? 'energetic_sport'
            : parsed?.recommendedMusicMood === 'none'
              ? 'none'
              : 'upbeat_primary',
        durationSec,
      },
    });
  } catch (err: any) {
    return jsonResponse(
      { success: false, error: `Không thể viết kịch bản phim AI: ${String(err?.message || 'Lỗi AI').slice(0, 220)}` },
      isQuotaExhaustedError(err) ? 429 : 500
    );
  }
}

async function handleGenerateCinematicVideo(body: any): Promise<Response> {
  const videoCtx = getVideoAiClient();
  if (!videoCtx) {
    return jsonResponse({ success: false, error: 'Chưa cấu hình GEMINI_API_KEY để dựng phim AI.' }, 503);
  }
  const cinematicPromptEn = String(body?.cinematicPromptEn || '').trim().slice(0, 2400);
  if (!cinematicPromptEn) {
    return jsonResponse({ success: false, error: 'Vui lòng tạo kịch bản phim điện ảnh trước khi dựng video.' }, 400);
  }
  const aspectRatio: '9:16' | '16:9' = body?.aspectRatio === '16:9' ? '16:9' : '9:16';
  const resolution: '720p' | '1080p' = body?.resolution === '1080p' ? '1080p' : '720p';
  const durationNum = [10, 12, 15].includes(Number(body?.durationSec)) ? Number(body?.durationSec) : 15;
  const enhancedPrompt = [
    cinematicPromptEn,
    'CINEMATOGRAPHY QUALITY MANDATES: Authentic real-life cinematic live-action film shot on 35mm cinema camera, smooth continuous steadicam/gimbal camera movement, natural 24fps filmic motion blur, realistic Vietnamese people and Vietnamese school environment. ZERO slideshow still frames, ZERO abrupt photo cuts, ZERO embedded text/watermarks.',
  ].join('\n\n');

  try {
    const interaction: any = await videoCtx.client.interactions.create({
      model: 'gemini-omni-1.2-flash',
      input: enhancedPrompt,
      background: true,
      store: true,
      stream: false,
      response_format: {
        type: 'video',
        aspect_ratio: aspectRatio,
        duration: `${durationNum}s`,
        resolution,
      },
    } as any);

    const jobId = String(interaction?.id || '').trim();
    if (!jobId) {
      return jsonResponse({ success: false, error: 'Không nhận được mã tác vụ phim AI từ máy chủ.' }, 502);
    }
    return jsonResponse({
      success: true,
      jobId,
      status: 'running',
      durationSec: durationNum,
      resolution,
    }, 202);
  } catch (err: any) {
    return jsonResponse(
      { success: false, error: `Không thể khởi tạo phim AI 15s: ${String(err?.message || 'Lỗi AI').slice(0, 240)}` },
      isQuotaExhaustedError(err) ? 429 : 500
    );
  }
}

async function handleCinematicVideoJobStatus(jobId: string): Promise<Response> {
  const videoCtx = getVideoAiClient();
  if (!videoCtx) return jsonResponse({ success: false, error: 'Chưa cấu hình GEMINI_API_KEY.' }, 503);
  try {
    const interaction: any = await videoCtx.client.interactions.get(jobId);
    const statusRaw = String(interaction?.status || '').toLowerCase();
    const videoPart = extractVideoFromInteraction(interaction);
    if (statusRaw === 'failed' || statusRaw === 'cancelled' || statusRaw === 'error') {
      return jsonResponse({
        success: false,
        status: 'failed',
        jobId,
        error: String(interaction?.error?.message || 'Dựng phim AI thất bại. Vui lòng thử lại.'),
      });
    }
    if (videoPart && (videoPart.data || videoPart.uri)) {
      return jsonResponse({
        success: true,
        status: 'completed',
        jobId,
        durationSec: 15,
        resolution: '720p',
        aspectRatio: '9:16',
        sizeBytes: 0,
        hasVoiceover: false,
        hasBgm: false,
        progressLabel: 'Đã hoàn tất phim điện ảnh AI!',
        videoUrl: `/api/admin/marketing/video-file/${encodeURIComponent(jobId)}`,
      });
    }
    return jsonResponse({
      success: true,
      status: 'running',
      jobId,
      progressLabel: 'Đang quay phim AI điện ảnh với chuyển động máy quay mượt mà...',
    });
  } catch (err: any) {
    return jsonResponse(
      { success: false, status: 'failed', error: String(err?.message || 'Lỗi kiểm tra tiến độ phim AI.') },
      502
    );
  }
}

async function handleCinematicVideoFile(jobId: string): Promise<Response> {
  const videoCtx = getVideoAiClient();
  if (!videoCtx) return jsonResponse({ error: 'Chưa cấu hình GEMINI_API_KEY.' }, 503);
  try {
    const interaction: any = await videoCtx.client.interactions.get(jobId);
    const videoPart = extractVideoFromInteraction(interaction);
    if (videoPart?.uri && typeof videoPart.uri === 'string') {
      const fetchHeaders: Record<string, string> = {};
      if (videoPart.uri.startsWith('https://generativelanguage.googleapis.com/')) {
        fetchHeaders['x-goog-api-key'] = videoCtx.apiKey;
      }
      const upstream = await fetch(videoPart.uri, { headers: fetchHeaders });
      if (!upstream.ok || !upstream.body) {
        return jsonResponse({ error: 'Không tải được luồng video.' }, 502);
      }
      return new Response(upstream.body, {
        status: 200,
        headers: {
          'Content-Type': upstream.headers.get('content-type') || 'video/mp4',
          'Cache-Control': 'private, max-age=1800',
        },
      });
    }
    if (videoPart?.data && typeof videoPart.data === 'string') {
      const buf = Buffer.from(videoPart.data, 'base64');
      return new Response(new Uint8Array(buf), {
        status: 200,
        headers: {
          'Content-Type': 'video/mp4',
          'Content-Length': String(buf.byteLength),
          'Accept-Ranges': 'bytes',
        },
      });
    }
    return jsonResponse({ error: 'Không tìm thấy dữ liệu phim AI.' }, 404);
  } catch (err: any) {
    return jsonResponse({ error: String(err?.message || 'Lỗi phát video AI.') }, 502);
  }
}

async function handleSeoPingIndexNow(): Promise<Response> {
  const INDEXNOW_KEY = 'pesmartplan2026indexnowkey';
  const targets = [
    {
      host: 'pe-smart-planner.vercel.app',
      urlList: [
        'https://pe-smart-planner.vercel.app/',
        'https://pe-smart-planner.vercel.app/about.html',
        'https://pe-smart-planner.vercel.app/?tab=intro',
        'https://pe-smart-planner.vercel.app/?tab=generator',
        'https://pe-smart-planner.vercel.app/?tab=export',
        'https://pe-smart-planner.vercel.app/?tab=library',
      ],
    },
    {
      host: 'giaoan2018.vercel.app',
      urlList: [
        'https://giaoan2018.vercel.app/',
        'https://giaoan2018.vercel.app/gioi-thieu.html',
        'https://giaoan2018.vercel.app/?tab=intro',
        'https://giaoan2018.vercel.app/?tab=generator',
        'https://giaoan2018.vercel.app/?tab=export',
        'https://giaoan2018.vercel.app/?tab=scan',
        'https://giaoan2018.vercel.app/?tab=library',
      ],
    },
  ];

  const results = await Promise.all(
    targets.map(async (target) => {
      try {
        const payload = JSON.stringify({
          host: target.host,
          key: INDEXNOW_KEY,
          keyLocation: `https://${target.host}/${INDEXNOW_KEY}.txt`,
          urlList: target.urlList,
        });
        const [resp] = await Promise.all([
          fetch('https://api.indexnow.org/indexnow', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json; charset=utf-8' },
            body: payload,
          }),
          fetch('https://www.bing.com/indexnow', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json; charset=utf-8' },
            body: payload,
          }).catch(() => null),
        ]);
        const ok = resp.status === 200 || resp.status === 202;
        const rawText = await resp.text().catch(() => '');
        return {
          host: target.host,
          ok,
          httpStatus: resp.status,
          submittedCount: target.urlList.length,
          message: ok
            ? `IndexNow đã tiếp nhận ${target.urlList.length} URL (HTTP ${resp.status}) — tự đồng bộ sang Bing, DuckDuckGo, Yahoo, Yandex, Naver.`
            : `IndexNow phản hồi HTTP ${resp.status}${rawText ? `: ${rawText.slice(0, 140)}` : ''}. Hãy đảm bảo bản mới đã deploy lên Vercel để tệp /${INDEXNOW_KEY}.txt truy cập công khai được.`,
        };
      } catch (err: any) {
        return {
          host: target.host,
          ok: false,
          httpStatus: 0,
          submittedCount: target.urlList.length,
          message: `Lỗi kết nối IndexNow: ${String(err?.message || 'Network error').slice(0, 140)}`,
        };
      }
    })
  );

  const anyOk = results.some((r) => r.ok);
  return jsonResponse({
    success: anyOk,
    results,
    message: anyOk
      ? 'Đã gửi tín hiệu IndexNow thành công tới Bing, DuckDuckGo, Yahoo, Yandex & Naver!'
      : 'IndexNow chưa xác minh được tệp khóa trên tên miền live — hãy deploy bản mới lên Vercel rồi bấm thử lại.',
  });
}

async function handleRequest(request: Request): Promise<Response> {
  const route = resolveRoutePath(request);
  const method = request.method.toUpperCase();

  // Video streaming element (<video src="...">) does not attach Bearer headers
  if (method === 'GET' && route.startsWith('video-file/')) {
    const jobId = decodeURIComponent(route.slice('video-file/'.length));
    return handleCinematicVideoFile(jobId);
  }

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

  if (method === 'GET' && route === 'bridge-info') {
    const envPageId = parseValidFacebookPageId(process.env.FACEBOOK_PAGE_ID || '');
    const envToken = String(process.env.FACEBOOK_PAGE_ACCESS_TOKEN || '').trim();
    const cfg = getFirebaseAppletConfig();
    return jsonResponse({
      success: true,
      adminEmail: ADMIN_EMAIL,
      hasServerCredentials: Boolean(envToken),
      maskedPageId: envPageId ? maskPageId(envPageId) : '',
      hasAiClient: Boolean(getAiClient()),
      firestoreProjectId: typeof cfg.projectId === 'string' ? cfg.projectId.trim() : '',
      firestoreDatabaseId: typeof cfg.firestoreDatabaseId === 'string' ? cfg.firestoreDatabaseId.trim() : '',
      collections: ['admin_marketing_posts', 'admin_teacher_groups', 'usage_events'],
      standalonePath: '/truyen-thong',
      apiBasePath: '/api/admin/marketing',
      schemaVersion: 'pe_smartplan_marketing_bundle_v1',
      serverTimeMs: Date.now(),
    });
  }

  if (method === 'GET' && route === 'tutorial-media') {
    const items = readBundledTutorialMediaManifest();
    return jsonResponse({ success: true, items });
  }

  if (method === 'GET' && route.startsWith('video-job/')) {
    const jobId = decodeURIComponent(route.slice('video-job/'.length));
    return handleCinematicVideoJobStatus(jobId);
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
  if (route === 'facebook/feed') {
    return handleFacebookFeed(body);
  }
  if (route === 'facebook/interact') {
    return handleFacebookInteract(body);
  }
  if (route === 'seo/ping-indexnow') {
    return handleSeoPingIndexNow();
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

  if (route === 'facebook/suggest-reply') {
    return handleFacebookSuggestReply(body, aiClient);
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
  if (route === 'generate-poster-art') {
    return handleGeneratePosterArt(body, aiClient);
  }
  if (route === 'analyze-video') {
    return handleAnalyzeVideo(body, aiClient);
  }
  if (route === 'analyze-cinematic-video') {
    return handleAnalyzeCinematicVideo(body, aiClient);
  }
  if (route === 'generate-cinematic-video') {
    return handleGenerateCinematicVideo(body);
  }

  return jsonResponse({ success: false, error: `Đường dẫn API không tồn tại (${method} /api/admin/marketing/${route}).` }, 404);
}

async function safeHandleRequest(request: Request): Promise<Response> {
  try {
    return await handleRequest(request);
  } catch (err: any) {
    console.error('[api/admin/marketing] Unhandled error:', err?.message || err);
    return jsonResponse(
      {
        success: false,
        error: 'Máy chủ Phòng Truyền Thông gặp lỗi tạm thời khi xử lý yêu cầu. Vui lòng thử lại sau ít giây.',
      },
      500
    );
  }
}

export async function GET(request: Request): Promise<Response> {
  return safeHandleRequest(request);
}

export async function POST(request: Request): Promise<Response> {
  return safeHandleRequest(request);
}
