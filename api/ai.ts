import { GoogleGenAI } from '@google/genai';
import { analyzeSgkStructureWithGemini } from '../src/utils/sgkStructureServer.js';
import { detectSgkFiguresWithGemini } from '../src/utils/sgkFigureDetectorServer.js';

export const maxDuration = 60;

const MAX_DECODED_IMAGE_BYTES = 4_200_000;

const ALLOWED_ELEMENT_TYPES = new Set([
  'hs',
  'gv',
  'cs',
  'tt',
  'shape_rect',
  'shape_circle',
  'line_solid',
  'line_dashed',
  'arrow_straight',
  'arrow_curved',
  'ball',
  'marker',
  'cone',
  'hoop',
  'stick',
  'flag',
  'text',
  'sgk_board',
  'grid_box',
  'parallel_lines',
  'foot_left',
  'foot_right',
  'feet_pair',
  'hand_left',
  'hand_right',
  'hands_pair',
  'mat',
  'hurdle',
  'goal_gate',
  'zigzag_path',
  'jump_arc',
  'star_target',
  'mini_square',
  'mini_triangle',
]);

const VALID_PHASES = new Set([
  'nhan_lop',
  'khoi_dong',
  'tap_mau',
  'dong_loat',
  'to_nhom',
  'cap_doi',
  'thi_dua',
  'tro_choi',
  'hoi_tinh',
  'xuong_lop',
]);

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
  const apiKey = (
    process.env.GEMINI_API_KEY ||
    process.env.GOOGLE_API_KEY ||
    process.env.VITE_GEMINI_API_KEY ||
    ''
  ).trim();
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

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(val)));
}

function escXml(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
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

async function resolveImageForVision(
  rawInput: unknown,
  requestUrl: string
): Promise<{ mimeType: string; data: string } | null> {
  const direct = extractSafeImageDataUrl(rawInput);
  if (direct) return direct;

  if (typeof rawInput !== 'string') return null;
  const trimmed = rawInput.trim();
  if (!trimmed) return null;

  // Allow fetching same-origin static assets (e.g. /assets/... or /sgk-library/...) from the deployed domain
  let targetUrl: string | null = null;
  if (trimmed.startsWith('/assets/') || trimmed.startsWith('/sgk-library/')) {
    try {
      const origin = new URL(requestUrl).origin;
      targetUrl = `${origin}${trimmed}`;
    } catch {
      return null;
    }
  } else if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      const reqOrigin = new URL(requestUrl).origin;
      // Only fetch same-origin or Google/Firebase/Vercel storage HTTPS assets to prevent SSRF
      const host = parsed.hostname.toLowerCase();
      const allowedHost =
        parsed.origin === reqOrigin ||
        host.endsWith('.googleusercontent.com') ||
        host.endsWith('.googleapis.com') ||
        host.endsWith('.firebasestorage.app') ||
        host.endsWith('.vercel-storage.com') ||
        host.endsWith('.smartplan.pro.vn') ||
        host === 'smartplan.pro.vn';
      if (parsed.protocol === 'https:' && allowedHost) {
        targetUrl = parsed.toString();
      }
    } catch {
      return null;
    }
  }

  if (!targetUrl) return null;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    const resp = await fetch(targetUrl, { signal: controller.signal });
    clearTimeout(timer);
    if (!resp.ok) return null;
    const contentType = (resp.headers.get('content-type') || '').toLowerCase();
    const mimeType = contentType.includes('png')
      ? 'image/png'
      : contentType.includes('webp')
        ? 'image/webp'
        : 'image/jpeg';
    const arrBuf = await resp.arrayBuffer();
    if (arrBuf.byteLength < 24 || arrBuf.byteLength > MAX_DECODED_IMAGE_BYTES) return null;
    const base64 = Buffer.from(arrBuf).toString('base64');
    return { mimeType, data: base64 };
  } catch {
    return null;
  }
}

function sanitizeElements(rawElements: unknown): Record<string, unknown>[] {
  if (!Array.isArray(rawElements)) return [];
  const cleaned: Record<string, unknown>[] = [];
  rawElements.slice(0, 70).forEach((el: any, idx: number) => {
    if (!el || typeof el !== 'object') return;
    const type = ALLOWED_ELEMENT_TYPES.has(el.type) ? String(el.type) : 'hs';
    const item: Record<string, unknown> = {
      id: typeof el.id === 'string' && el.id.trim() ? el.id.trim() : `ref_${type}_${idx}_${Date.now()}`,
      type,
      x: clamp(Number(el.x) || 320, 30, 610),
      y: clamp(Number(el.y) || 220, 68, 405),
      color: typeof el.color === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(el.color) ? el.color : '#2563eb',
    };
    if (el.label !== undefined && el.label !== null) item.label = String(el.label).slice(0, 60);
    if (el.radius !== undefined) item.radius = clamp(Number(el.radius) || 12, 6, 150);
    if (el.width !== undefined) item.width = clamp(Number(el.width) || 120, 20, 560);
    if (el.height !== undefined) item.height = clamp(Number(el.height) || 70, 6, 320);
    if (el.fontSize !== undefined) item.fontSize = clamp(Number(el.fontSize) || 12, 9, 22);
    if (el.rotation !== undefined) item.rotation = clamp(Number(el.rotation) || 0, 0, 359);
    if (typeof el.groupId === 'string' && el.groupId.trim()) item.groupId = el.groupId.trim().slice(0, 60);
    if (el.scale !== undefined) {
      const s = Number(el.scale);
      if (Number.isFinite(s)) item.scale = Math.max(0.4, Math.min(2.2, Number(s.toFixed(2))));
    }
    if (el.flipX === true) item.flipX = true;
    if (el.flipY === true) item.flipY = true;
    if (type === 'grid_box') {
      item.rows = clamp(Number(el.rows) || 3, 1, 8);
      item.cols = clamp(Number(el.cols) || 3, 1, 8);
      item.cellSize = clamp(Number(el.cellSize) || 36, 12, 72);
      if (el.cellMode === 'numbers' || el.cellMode === 'hand_foot' || el.cellMode === 'empty') {
        item.cellMode = el.cellMode;
      }
    }
    if (type === 'parallel_lines') {
      item.orientation = el.orientation === 'vertical' ? 'vertical' : 'horizontal';
      item.lineCount = clamp(Number(el.lineCount) || 4, 2, 12);
      item.lineSpacing = clamp(Number(el.lineSpacing) || 32, 6, 90);
      item.lineLength = clamp(Number(el.lineLength) || 220, 24, 520);
      item.lineStyle = el.lineStyle === 'dashed' ? 'dashed' : 'solid';
    }
    if (
      type === 'line_solid' ||
      type === 'line_dashed' ||
      type === 'arrow_straight' ||
      type === 'arrow_curved'
    ) {
      item.endX = clamp(Number(el.endX) || Number(item.x) + 100, 30, 610);
      item.endY = clamp(Number(el.endY) || Number(item.y), 68, 405);
    }
    cleaned.push(item);
  });
  return cleaned;
}

function renderFormationVectorSvg(
  layoutKey: string,
  name: string,
  footerNote: string
): string {
  let content = '';
  const safeFooter = escXml((footerNote || 'Đội hình chuẩn thực tế sân trường · An toàn, dễ xếp nhanh').slice(0, 78));

  if (layoutKey === 'pairs_circle') {
    content = `
      <polygon points="160,30 152,45 168,45" fill="#dc2626"/>
      <text x="160" y="55" font-family="sans-serif" font-size="9" font-weight="bold" fill="#dc2626" text-anchor="middle">GV Điều Hành</text>
      <circle cx="160" cy="126" r="56" fill="none" stroke="#94a3b8" stroke-width="1.5" stroke-dasharray="4,4"/>
      <g>
        <circle cx="152" cy="70" r="4.5" fill="#2563eb"/><circle cx="168" cy="70" r="4.5" fill="#16a34a"/><line x1="156" y1="70" x2="164" y2="70" stroke="#f59e0b" stroke-width="1.8"/>
        <circle cx="204" cy="96" r="4.5" fill="#2563eb"/><circle cx="212" cy="110" r="4.5" fill="#16a34a"/><line x1="206" y1="100" x2="210" y2="106" stroke="#f59e0b" stroke-width="1.8"/>
        <circle cx="204" cy="156" r="4.5" fill="#2563eb"/><circle cx="212" cy="142" r="4.5" fill="#16a34a"/><line x1="206" y1="152" x2="210" y2="146" stroke="#f59e0b" stroke-width="1.8"/>
        <circle cx="152" cy="182" r="4.5" fill="#2563eb"/><circle cx="168" cy="182" r="4.5" fill="#16a34a"/><line x1="156" y1="182" x2="164" y2="182" stroke="#f59e0b" stroke-width="1.8"/>
        <circle cx="116" cy="156" r="4.5" fill="#2563eb"/><circle cx="108" cy="142" r="4.5" fill="#16a34a"/><line x1="114" y1="152" x2="110" y2="146" stroke="#f59e0b" stroke-width="1.8"/>
        <circle cx="116" cy="96" r="4.5" fill="#2563eb"/><circle cx="108" cy="110" r="4.5" fill="#16a34a"/><line x1="114" y1="100" x2="110" y2="106" stroke="#f59e0b" stroke-width="1.8"/>
      </g>
    `;
  } else if (layoutKey === 'obstacle_zigzag') {
    content = `
      <polygon points="160,30 152,44 168,44" fill="#dc2626"/>
      <text x="160" y="54" font-family="sans-serif" font-size="9" font-weight="bold" fill="#dc2626" text-anchor="middle">GV Quan Sát &amp; Điều Hành</text>
      <line x1="70" y1="68" x2="70" y2="188" stroke="#dc2626" stroke-width="2.2"/>
      <text x="70" y="63" font-family="sans-serif" font-size="8.5" font-weight="bold" fill="#dc2626" text-anchor="middle">XP</text>
      <line x1="275" y1="68" x2="275" y2="188" stroke="#16a34a" stroke-width="2.2"/>
      <text x="275" y="63" font-family="sans-serif" font-size="8.5" font-weight="bold" fill="#15803d" text-anchor="middle">ĐÍCH</text>
      <g>
        <circle cx="28" cy="84" r="4" fill="#1e293b"/><circle cx="42" cy="84" r="4" fill="#1e293b"/><circle cx="56" cy="84" r="4.5" fill="#2563eb"/>
        <path d="M 74 84 L 130 74 L 195 92 L 268 84" fill="none" stroke="#2563eb" stroke-width="1.6" stroke-dasharray="4,2" marker-end="url(#arrow)"/>
        <polygon points="130,68 125,80 135,80" fill="#ea580c"/><polygon points="195,86 190,98 200,98" fill="#ea580c"/>

        <circle cx="28" cy="114" r="4" fill="#1e293b"/><circle cx="42" cy="114" r="4" fill="#1e293b"/><circle cx="56" cy="114" r="4.5" fill="#16a34a"/>
        <path d="M 74 114 L 130 104 L 195 122 L 268 114" fill="none" stroke="#16a34a" stroke-width="1.6" stroke-dasharray="4,2" marker-end="url(#arrow-green)"/>
        <polygon points="130,98 125,110 135,110" fill="#ea580c"/><polygon points="195,116 190,128 200,128" fill="#ea580c"/>

        <circle cx="28" cy="144" r="4" fill="#1e293b"/><circle cx="42" cy="144" r="4" fill="#1e293b"/><circle cx="56" cy="144" r="4.5" fill="#2563eb"/>
        <path d="M 74 144 L 130 134 L 195 152 L 268 144" fill="none" stroke="#2563eb" stroke-width="1.6" stroke-dasharray="4,2" marker-end="url(#arrow)"/>
        <polygon points="130,128 125,140 135,140" fill="#ea580c"/><polygon points="195,146 190,158 200,158" fill="#ea580c"/>

        <circle cx="28" cy="174" r="4" fill="#1e293b"/><circle cx="42" cy="174" r="4" fill="#1e293b"/><circle cx="56" cy="174" r="4.5" fill="#16a34a"/>
        <path d="M 74 174 L 130 164 L 195 182 L 268 174" fill="none" stroke="#16a34a" stroke-width="1.6" stroke-dasharray="4,2" marker-end="url(#arrow-green)"/>
        <polygon points="130,158 125,170 135,170" fill="#ea580c"/><polygon points="195,176 190,188 200,188" fill="#ea580c"/>
      </g>
    `;
  } else if (layoutKey === 'relay_4_lanes') {
    content = `
      <polygon points="160,30 152,44 168,44" fill="#dc2626"/>
      <text x="160" y="54" font-family="sans-serif" font-size="9" font-weight="bold" fill="#dc2626" text-anchor="middle">GV Trọng Tài</text>
      <line x1="72" y1="68" x2="72" y2="188" stroke="#dc2626" stroke-width="2.2"/>
      <text x="72" y="63" font-family="sans-serif" font-size="8.5" font-weight="bold" fill="#dc2626" text-anchor="middle">VẠCH XP</text>
      <g>
        <circle cx="28" cy="84" r="4" fill="#1e293b"/><circle cx="42" cy="84" r="4" fill="#1e293b"/><circle cx="56" cy="84" r="4.5" fill="#2563eb"/>
        <line x1="76" y1="84" x2="255" y2="84" stroke="#2563eb" stroke-width="1.6" stroke-dasharray="4,3" marker-end="url(#arrow)"/>
        <polygon points="270,76 263,91 277,91" fill="#ea580c"/>

        <circle cx="28" cy="114" r="4" fill="#1e293b"/><circle cx="42" cy="114" r="4" fill="#1e293b"/><circle cx="56" cy="114" r="4.5" fill="#16a34a"/>
        <line x1="76" y1="114" x2="255" y2="114" stroke="#16a34a" stroke-width="1.6" stroke-dasharray="4,3" marker-end="url(#arrow-green)"/>
        <polygon points="270,106 263,121 277,121" fill="#ea580c"/>

        <circle cx="28" cy="144" r="4" fill="#1e293b"/><circle cx="42" cy="144" r="4" fill="#1e293b"/><circle cx="56" cy="144" r="4.5" fill="#2563eb"/>
        <line x1="76" y1="144" x2="255" y2="144" stroke="#2563eb" stroke-width="1.6" stroke-dasharray="4,3" marker-end="url(#arrow)"/>
        <polygon points="270,136 263,151 277,151" fill="#ea580c"/>

        <circle cx="28" cy="174" r="4" fill="#1e293b"/><circle cx="42" cy="174" r="4" fill="#1e293b"/><circle cx="56" cy="174" r="4.5" fill="#16a34a"/>
        <line x1="76" y1="174" x2="255" y2="174" stroke="#16a34a" stroke-width="1.6" stroke-dasharray="4,3" marker-end="url(#arrow-green)"/>
        <polygon points="270,166 263,181 277,181" fill="#ea580c"/>
      </g>
    `;
  } else if (layoutKey === 'circle_game') {
    content = `
      <circle cx="160" cy="118" r="64" fill="#f0fdf4" stroke="#16a34a" stroke-width="1.6" stroke-dasharray="5,4"/>
      <polygon points="160,108 152,123 168,123" fill="#dc2626"/>
      <text x="160" y="134" font-family="sans-serif" font-size="8.5" font-weight="bold" fill="#dc2626" text-anchor="middle">GV</text>
      <g fill="#2563eb">
        <circle cx="160" cy="54" r="4.5"/><circle cx="192" cy="63" r="4.5"/><circle cx="215" cy="86" r="4.5"/><circle cx="224" cy="118" r="4.5"/>
        <circle cx="215" cy="150" r="4.5"/><circle cx="192" cy="173" r="4.5"/><circle cx="160" cy="182" r="4.5"/><circle cx="128" cy="173" r="4.5"/>
        <circle cx="105" cy="150" r="4.5"/><circle cx="96" cy="118" r="4.5"/><circle cx="105" cy="86" r="4.5"/><circle cx="128" cy="63" r="4.5"/>
      </g>
    `;
  } else if (layoutKey === 'u_shape') {
    content = `
      <polygon points="160,42 152,57 168,57" fill="#dc2626"/>
      <text x="160" y="68" font-family="sans-serif" font-size="9" font-weight="bold" fill="#dc2626" text-anchor="middle">GV / Trình Diễn</text>
      <rect x="115" y="76" width="90" height="58" rx="6" fill="#eff6ff" stroke="#3b82f6" stroke-dasharray="4,3"/>
      <g fill="#1e293b">
        <circle cx="66" cy="76" r="4.5"/><circle cx="66" cy="102" r="4.5"/><circle cx="66" cy="128" r="4.5"/><circle cx="66" cy="154" r="4.5"/>
        <circle cx="254" cy="76" r="4.5"/><circle cx="254" cy="102" r="4.5"/><circle cx="254" cy="128" r="4.5"/><circle cx="254" cy="154" r="4.5"/>
        <circle cx="94" cy="174" r="4.5"/><circle cx="126" cy="174" r="4.5"/><circle cx="160" cy="174" r="4.5"/><circle cx="194" cy="174" r="4.5"/><circle cx="226" cy="174" r="4.5"/>
      </g>
    `;
  } else if (layoutKey === 'four_groups') {
    content = `
      <polygon points="160,34 152,48 168,48" fill="#dc2626"/>
      <text x="160" y="58" font-family="sans-serif" font-size="8.5" font-weight="bold" fill="#dc2626" text-anchor="middle">GV Bao Quát</text>
      <rect x="26" y="66" width="122" height="56" rx="6" fill="#f0f9ff" stroke="#0284c7" stroke-dasharray="3,2"/>
      <text x="87" y="78" font-family="sans-serif" font-size="8" font-weight="bold" fill="#0369a1" text-anchor="middle">TỔ 1 (TT)</text>
      <g fill="#0284c7"><circle cx="48" cy="94" r="4"/><circle cx="72" cy="94" r="4"/><circle cx="96" cy="94" r="4"/><circle cx="120" cy="94" r="4"/><circle cx="60" cy="110" r="4"/><circle cx="84" cy="110" r="4"/><circle cx="108" cy="110" r="4"/></g>

      <rect x="172" y="66" width="122" height="56" rx="6" fill="#f0fdf4" stroke="#16a34a" stroke-dasharray="3,2"/>
      <text x="233" y="78" font-family="sans-serif" font-size="8" font-weight="bold" fill="#15803d" text-anchor="middle">TỔ 2 (TT)</text>
      <g fill="#16a34a"><circle cx="194" cy="94" r="4"/><circle cx="218" cy="94" r="4"/><circle cx="242" cy="94" r="4"/><circle cx="266" cy="94" r="4"/><circle cx="206" cy="110" r="4"/><circle cx="230" cy="110" r="4"/><circle cx="254" cy="110" r="4"/></g>

      <rect x="26" y="130" width="122" height="56" rx="6" fill="#fffbeb" stroke="#d97706" stroke-dasharray="3,2"/>
      <text x="87" y="142" font-family="sans-serif" font-size="8" font-weight="bold" fill="#b45309" text-anchor="middle">TỔ 3 (TT)</text>
      <g fill="#d97706"><circle cx="48" cy="158" r="4"/><circle cx="72" cy="158" r="4"/><circle cx="96" cy="158" r="4"/><circle cx="120" cy="158" r="4"/><circle cx="60" cy="174" r="4"/><circle cx="84" cy="174" r="4"/><circle cx="108" cy="174" r="4"/></g>

      <rect x="172" y="130" width="122" height="56" rx="6" fill="#faf5ff" stroke="#7c3aed" stroke-dasharray="3,2"/>
      <text x="233" y="142" font-family="sans-serif" font-size="8" font-weight="bold" fill="#6d28d9" text-anchor="middle">TỔ 4 (TT)</text>
      <g fill="#7c3aed"><circle cx="194" cy="158" r="4"/><circle cx="218" cy="158" r="4"/><circle cx="242" cy="158" r="4"/><circle cx="266" cy="158" r="4"/><circle cx="206" cy="174" r="4"/><circle cx="230" cy="174" r="4"/><circle cx="254" cy="174" r="4"/></g>
    `;
  } else {
    // four_rows_staggered (default practical PE formation)
    content = `
      <polygon points="160,32 151,48 169,48" fill="#dc2626"/>
      <text x="160" y="60" font-family="sans-serif" font-size="9" font-weight="bold" fill="#dc2626" text-anchor="middle">GV Làm Mẫu</text>
      <g fill="#0284c7">
        <circle cx="56" cy="86" r="4.5"/><circle cx="98" cy="86" r="4.5"/><circle cx="140" cy="86" r="4.5"/><circle cx="182" cy="86" r="4.5"/><circle cx="224" cy="86" r="4.5"/><circle cx="266" cy="86" r="4.5"/>
        <circle cx="76" cy="114" r="4.5"/><circle cx="118" cy="114" r="4.5"/><circle cx="160" cy="114" r="4.5"/><circle cx="202" cy="114" r="4.5"/><circle cx="244" cy="114" r="4.5"/>
        <circle cx="56" cy="142" r="4.5"/><circle cx="98" cy="142" r="4.5"/><circle cx="140" cy="142" r="4.5"/><circle cx="182" cy="142" r="4.5"/><circle cx="224" cy="142" r="4.5"/><circle cx="266" cy="142" r="4.5"/>
        <circle cx="76" cy="170" r="4.5"/><circle cx="118" cy="170" r="4.5"/><circle cx="160" cy="170" r="4.5"/><circle cx="202" cy="170" r="4.5"/><circle cx="244" cy="170" r="4.5"/>
      </g>
    `;
  }

  return `
    <svg xmlns="http://www.w3.org/2000/svg" width="320" height="215" viewBox="0 0 320 215">
      <defs>
        <marker id="arrow" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 0 L 10 5 L 0 10 z" fill="#2563eb"/>
        </marker>
        <marker id="arrow-green" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 0 L 10 5 L 0 10 z" fill="#15803d"/>
        </marker>
      </defs>
      <rect width="320" height="215" rx="10" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.5"/>
      <rect x="0" y="0" width="320" height="26" rx="9" fill="#f8fafc"/>
      <line x1="0" y1="26" x2="320" y2="26" stroke="#e2e8f0" stroke-width="1"/>
      <text x="12" y="18" font-family="sans-serif" font-size="10" font-weight="bold" fill="#1e293b">${escXml(name.slice(0, 38))}</text>
      <text x="308" y="18" font-family="sans-serif" font-size="8.5" font-weight="600" fill="#64748b" text-anchor="end">AI THIẾT KẾ</text>
      ${content}
      <text x="160" y="203" font-family="sans-serif" font-size="8.5" font-weight="600" fill="#0369a1" text-anchor="middle">${safeFooter}</text>
    </svg>
  `.trim();
}

async function handleGameImageToDiagram(request: Request, ai: GoogleGenAI): Promise<Response> {
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const imageBase64 = body.imageBase64;
  const gameTitle = String(body.gameTitle || '').trim();
  const caption = String(body.caption || '').trim();
  const grade = Number(body.grade) || 1;
  const rowContent = String(body.rowContent || '').trim();
  const lessonTitle = String(body.lessonTitle || '').trim();
  const phaseHint = String(body.phaseHint || '').trim();

  const resolvedImage = await resolveImageForVision(imageBase64, request.url);

  const visionPrompt = `Bạn là chuyên gia Giáo dục Thể chất Tiểu học/Phổ thông (GDPT 2018) nhiều năm kinh nghiệm giảng dạy thực tế trên sân trường Việt Nam.
Hãy phân tích kỹ ${resolvedImage ? 'BỨC ẢNH SGK / ĐỘNG TÁC / TRÒ CHƠI này và ngữ cảnh bài dạy' : 'ngữ cảnh động tác / bài tập sau'} để dựng thành MỘT SƠ ĐỒ ĐỘI HÌNH TẬP LUYỆN THỰC TẾ trên sân bãi kích thước SVG chuẩn 640x430.

Thông tin ngữ cảnh bài dạy:
- Tên hình / hoạt động: "${gameTitle || 'Chưa rõ'}"
- Mô tả thêm: "${caption || 'Không có'}"
- Nội dung dòng giáo án: "${rowContent ? rowContent.slice(0, 320) : 'Không có'}"
- Bài học: "${lessonTitle || 'Không có'}" · Khối lớp: Lớp ${grade}
- Gợi ý giai đoạn: "${phaseHint || 'Tự xác định'}"

5 NGUYÊN TẮC VÀNG TẠO SƠ ĐỒ ĐỘI HÌNH GDTC THỰC TẾ (BẮT BUỘC TUÂN THỦ):
1. CHỈ SỬ DỤNG CÁC ĐỘI HÌNH CƠ BẢN QUEN THUỘC MÀ HỌC SINH DỄ XẾP NHANH TRÊN SÂN:
   - 4 hàng ngang tập trung hoặc 4 hàng ngang giãn cách so le 1 sải tay (khi tập động tác tại chỗ, bài thể dục, khởi động, quan sát GV làm mẫu).
   - 4 hàng dọc xếp sau vạch XP → di chuyển qua chướng ngại vật / đường gấp khúc / vạch kẻ / cọc mốc → vạch Đích rồi vòng về cuối hàng (khi tập di chuyển, vượt chướng ngại vật, chạy tiếp sức, bật nhảy, dẫn bóng).
   - Đội hình Vòng tròn lớn hoặc Cặp đôi đối diện theo vòng tròn / 2 hàng ngang đối diện (khi chơi trò chơi vòng tròn/cặp đôi như Lộn cầu vồng, Kéo cưa lừa xẻ, Mèo đuổi chuột, Kết bạn, hoặc tập cặp đôi).
   - Đội hình chữ U hoặc 4 tổ ở 4 khu vực sân (khi tập nhóm/trình diễn).
2. TUYỆT ĐỐI KHÔNG SÁNG CHẾ ĐỘI HÌNH LẠ KHÓ XẾP: CẤM hình chữ V mở, CẤM hình quạt lệch, CẤM bán nguyệt nhiều lớp, CẤM 2 vòng đồng tâm.
3. DỰNG ĐÚNG BẢN CHẤT BÀI TẬP / ĐỘNG TÁC:
   - Nếu ảnh/nội dung có vạch XP, chướng ngại vật, đường gấp khúc, bật nhảy, chạy tiếp sức: dựng 4 hàng dọc sau vạch XP + cọc tiêu/chướng ngại vật + vạch Đích + mũi tên di chuyển!
   - Nếu ảnh/nội dung là trò chơi vòng tròn hoặc cặp đôi đối diện: dựng đội hình vòng tròn / cặp đôi đối diện!
   - Nếu ảnh/nội dung là động tác bài thể dục, đội hình đội ngũ hoặc khởi động tại chỗ: dựng 4 hàng ngang giãn cách so le 1 sải tay, GV đứng phía trước làm mẫu.
4. TỌA ĐỘ SÂN BÃI CHUẨN:
   - Toàn bộ phần tử nằm gọn trong khung sân: x từ 45 đến 595, y từ 76 đến 392.
   - Đặt Giáo viên ("gv") màu "#dc2626" ở vị trí bao quát hợp lý (y=78-90 hoặc tâm vòng tròn).
   - Tạo khoảng 16–36 phần tử sắc nét (đủ học sinh "hs", "gv", dụng cụ/vạch kẻ/mũi tên nếu có và 1 phần tử "text" chú thích ngắn gọn ở đáy sân x=320, y=394).
   - Chỉ dùng type hợp lệ: "gv", "hs", "cs", "tt", "cone", "hoop", "ball", "flag", "stick", "marker", "line_solid", "line_dashed", "arrow_straight", "arrow_curved", "shape_rect", "shape_circle", "text".
5. Chọn đúng "phase" trong số: "nhan_lop", "khoi_dong", "tap_mau", "dong_loat", "to_nhom", "cap_doi", "thi_dua", "tro_choi", "hoi_tinh", "xuong_lop".`;

  try {
    const inputPayload = resolvedImage
      ? [
          {
            type: 'image' as const,
            mime_type: resolvedImage.mimeType,
            data: resolvedImage.data,
          },
          {
            type: 'text' as const,
            text: visionPrompt,
          },
        ]
      : visionPrompt;

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: inputPayload,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            name: { type: 'string' },
            subtitle: { type: 'string' },
            description: { type: 'string' },
            phase: { type: 'string' },
            elements: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string' },
                  type: { type: 'string' },
                  x: { type: 'number' },
                  y: { type: 'number' },
                  endX: { type: 'number' },
                  endY: { type: 'number' },
                  width: { type: 'number' },
                  height: { type: 'number' },
                  radius: { type: 'number' },
                  fontSize: { type: 'number' },
                  color: { type: 'string' },
                  label: { type: 'string' },
                },
                required: ['type', 'x', 'y', 'color'],
              },
            },
          },
          required: ['name', 'subtitle', 'description', 'phase', 'elements'],
        },
      },
    });

    const rawText = interaction.output_text?.trim() || '{}';
    const parsed = JSON.parse(rawText);
    const cleanedElements = sanitizeElements(parsed.elements);
    if (cleanedElements.length < 4) {
      return jsonResponse(
        {
          success: false,
          error: 'AI trả về sơ đồ chưa đủ đối tượng hợp lệ. Vui lòng thử lại với mô tả rõ hơn.',
        },
        502
      );
    }

    const normalizedPhase = VALID_PHASES.has(parsed.phase)
      ? parsed.phase
      : VALID_PHASES.has(phaseHint)
        ? phaseHint
        : 'dong_loat';

    return jsonResponse({
      success: true,
      source: resolvedImage ? 'gemini-helium-vision' : 'gemini-helium-context',
      name: String(parsed.name || `Sơ đồ: ${gameTitle || lessonTitle || 'Đội hình tập luyện'}`),
      subtitle: String(parsed.subtitle || `Khối ${grade} · Chuẩn đội hình thực tế sân trường`),
      description: String(parsed.description || 'Sơ đồ đội hình thực tế sân trường được AI phân tích theo nội dung bài dạy.'),
      phase: normalizedPhase,
      elements: cleanedElements,
    });
  } catch (err: any) {
    const msg = String(err?.message || 'Lỗi kết nối Gemini AI');
    return jsonResponse(
      {
        success: false,
        error: `Không thể phân tích & sinh sơ đồ từ AI: ${msg.slice(0, 180)}`,
      },
      502
    );
  }
}

async function handleGenerateFormation(request: Request, ai: GoogleGenAI): Promise<Response> {
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const userPrompt = String(body.prompt || body.title || body.description || '').trim();
  const phaseHint = String(body.phase || '').trim();

  if (!userPrompt) {
    return jsonResponse({ success: false, error: 'Vui lòng nhập mô tả động tác hoặc trò chơi cần vẽ sơ đồ.' }, 400);
  }

  const aiPromptMsg = `Bạn là chuyên gia sư phạm Giáo dục Thể chất tại Việt Nam theo Chương trình GDPT 2018.
Thiết kế sơ đồ đội hình tập luyện hoặc trò chơi vận động phù hợp nhất cho yêu cầu sau:
"${userPrompt}"

NGUYÊN TẮC THỰC TẾ SÂN TRƯỜNG BẮT BUỘC:
- Chọn đúng 1 giá trị "layoutKey" phù hợp nhất trong danh sách:
  * "pairs_circle": Cặp đôi đối diện / vòng tròn cặp đôi (Lộn cầu vồng, Kéo cưa lừa xẻ, tập cặp đôi)
  * "obstacle_zigzag": 4 hàng dọc vượt chướng ngại vật / chạy gấp khúc / luồn cọc từ XP tới Đích
  * "relay_4_lanes": 4 hàng dọc chạy tiếp sức / dẫn bóng / bật nhảy theo 4 làn từ XP tới cọc mốc quay đầu
  * "circle_game": Vòng tròn lớn (trò chơi vòng tròn, khởi động vòng tròn, thả lỏng vòng tròn)
  * "u_shape": Đội hình chữ U (trình diễn động tác, nhận xét, quan sát làm mẫu)
  * "four_groups": 4 tổ luyện tập độc lập tại 4 khu vực sân có tổ trưởng điều hành
  * "four_rows_staggered": 4 hàng ngang giãn cách so le 1 sải tay (tập đồng loạt bài thể dục, động tác tại chỗ, khởi động)
- Viết "name" ngắn gọn chuẩn sư phạm, "description" 1–2 câu nêu rõ vị trí GV/HS và an toàn, "footerNote" <= 70 ký tự để in đáy sơ đồ, và chọn "phase" hợp lệ.`;

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: aiPromptMsg,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            name: { type: 'string' },
            description: { type: 'string' },
            phase: { type: 'string' },
            layoutKey: { type: 'string' },
            footerNote: { type: 'string' },
          },
          required: ['name', 'description', 'phase', 'layoutKey', 'footerNote'],
        },
      },
    });

    const rawText = interaction.output_text?.trim() || '{}';
    const parsed = JSON.parse(rawText);
    const name = String(parsed.name || `Sơ đồ: ${userPrompt}`);
    const description = String(parsed.description || 'Sơ đồ đội hình chuẩn thực tế sân trường.');
    const phase = VALID_PHASES.has(parsed.phase)
      ? parsed.phase
      : VALID_PHASES.has(phaseHint)
        ? phaseHint
        : 'dong_loat';
    const layoutKey = String(parsed.layoutKey || 'four_rows_staggered');
    const footerNote = String(parsed.footerNote || description);

    const svg = renderFormationVectorSvg(layoutKey, name, footerNote);
    const svgDataUrl = `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;

    return jsonResponse({
      success: true,
      source: 'gemini-helium',
      name,
      description,
      phase,
      svgDataUrl,
    });
  } catch (err: any) {
    const msg = String(err?.message || 'Lỗi kết nối Gemini AI');
    return jsonResponse(
      {
        success: false,
        error: `Không thể tạo sơ đồ AI lúc này: ${msg.slice(0, 180)}`,
      },
      502
    );
  }
}

async function handleRequest(request: Request): Promise<Response> {
  if (request.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
      },
    });
  }

  const url = new URL(request.url);
  let route = (url.searchParams.get('route') || '').replace(/^\/+|\/+$/g, '');
  if (!route) {
    const match = /\/api\/ai\/(.+)$/.exec(url.pathname);
    if (match) route = match[1].replace(/^\/+|\/+$/g, '');
  }

  const method = request.method.toUpperCase();
  if (method !== 'POST') {
    return jsonResponse({ success: false, error: 'Method Not Allowed' }, 405);
  }

  const ai = getAiClient();
  if (!ai) {
    return jsonResponse(
      {
        success: false,
        error: 'Chưa cấu hình biến môi trường GEMINI_API_KEY trên máy chủ triển khai (Vercel).',
      },
      503
    );
  }

  if (route === 'game-image-to-diagram') {
    return handleGameImageToDiagram(request, ai);
  }
  if (route === 'generate-formation') {
    return handleGenerateFormation(request, ai);
  }
  if (route === 'parse-sgk-structure') {
    let body: any = {};
    try {
      body = await request.json();
    } catch {
      return jsonResponse({ success: false, error: 'Dữ liệu JSON không hợp lệ.' }, 400);
    }
    const result = await analyzeSgkStructureWithGemini(ai, body);
    return jsonResponse(
      result.success
        ? { success: true, structure: result.structure }
        : { success: false, error: result.error },
      result.status
    );
  }
  if (route === 'detect-figures') {
    let body: any = {};
    try {
      body = await request.json();
    } catch {
      return jsonResponse({ success: false, error: 'Dữ liệu JSON không hợp lệ.' }, 400);
    }
    const result = await detectSgkFiguresWithGemini(ai, body);
    return jsonResponse(
      result.success
        ? { success: true, source: result.source, figures: result.figures || [] }
        : { success: false, error: result.error },
      result.status
    );
  }

  return jsonResponse({ success: false, error: `Đường dẫn API không tồn tại (${method} /api/ai/${route}).` }, 404);
}

export async function POST(request: Request): Promise<Response> {
  return handleRequest(request);
}

export async function OPTIONS(request: Request): Promise<Response> {
  return handleRequest(request);
}
