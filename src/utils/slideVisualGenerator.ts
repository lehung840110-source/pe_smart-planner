/**
 * Offline High-DPI Vector Illustration & Sport Court/Formation Diagram Generator
 * Produces crisp SVG data URIs for instant browser rendering AND converts any SVG/URL
 * into clean PNG data URIs for reliable embedding in PowerPoint (.pptx) & Google Slides.
 */

export type SlideEducationLevel = 'primary' | 'thcs' | 'thpt';

export type VisualDiagramKind =
  | 'warmup_circle'
  | 'calisthenics_4rows'
  | 'sprint_track'
  | 'long_jump'
  | 'high_jump'
  | 'volleyball_court'
  | 'badminton_court'
  | 'football_pitch'
  | 'basketball_court'
  | 'shuttlecock_court'
  | 'relay_game'
  | 'cooldown_breathe';

export interface LevelVisualTheme {
  level: SlideEducationLevel;
  label: string;
  visualRatioLabel: string;
  canvasBg: string;
  accentHex: string;
  accentSoftHex: string;
  secondaryHex: string;
  darkSurfaceHex: string;
  inkHex: string;
  mutedInkHex: string;
}

export const LEVEL_VISUAL_THEMES: Record<SlideEducationLevel, LevelVisualTheme> = {
  primary: {
    level: 'primary',
    label: 'Tiểu học (Lớp 1–5)',
    visualRatioLabel: '75% Kênh hình · 25% Kênh chữ',
    canvasBg: '#FFFBF2',
    accentHex: '#0284C7',
    accentSoftHex: '#E0F2FE',
    secondaryHex: '#EA580C',
    darkSurfaceHex: '#0C4A6E',
    inkHex: '#0F172A',
    mutedInkHex: '#475569',
  },
  thcs: {
    level: 'thcs',
    label: 'THCS (Lớp 6–9)',
    visualRatioLabel: '55% Kênh hình · 45% Kênh chữ',
    canvasBg: '#F8FAFC',
    accentHex: '#2563EB',
    accentSoftHex: '#DBEAFE',
    secondaryHex: '#EA580C',
    darkSurfaceHex: '#1E3A8A',
    inkHex: '#0F172A',
    mutedInkHex: '#475569',
  },
  thpt: {
    level: 'thpt',
    label: 'THPT (Lớp 10–12)',
    visualRatioLabel: '40% Kênh hình · 60% Kênh chữ',
    canvasBg: '#F8FAFC',
    accentHex: '#059669',
    accentSoftHex: '#D1FAE5',
    secondaryHex: '#0284C7',
    darkSurfaceHex: '#0F172A',
    inkHex: '#0F172A',
    mutedInkHex: '#475569',
  },
};

export function inferVisualKindFromText(
  text: string,
  level: SlideEducationLevel,
  sportHint?: string
): VisualDiagramKind {
  const combined = `${sportHint || ''} ${text || ''}`.toLowerCase();
  if (/bóng chuyền|bong_chuyen|đệm bóng|chuyền bóng cao tay|phát bóng/.test(combined)) {
    return 'volleyball_court';
  }
  if (/cầu lông|cau_long|đánh cầu|phát cầu|đập cầu/.test(combined)) {
    return 'badminton_court';
  }
  if (/bóng đá|bong_da|đá bóng|dẫn bóng|tâng bóng|sút cầu môn/.test(combined)) {
    return 'football_pitch';
  }
  if (/bóng rổ|bong_ro|ném rổ|dẫn bóng tại chỗ|hai bước lên rổ/.test(combined)) {
    return 'basketball_court';
  }
  if (/đá cầu|da_cau|tâng cầu|mu bàn chân|chuyền cầu/.test(combined)) {
    return 'shuttlecock_court';
  }
  if (/nhảy xa|giậm nhảy|hố cát|kiểu ngồi|ưỡn thân/.test(combined)) {
    return 'long_jump';
  }
  if (/nhảy cao|bước qua|xà ngang/.test(combined)) {
    return 'high_jump';
  }
  if (/chạy cự li|chạy nhanh|xuất phát|chạy bền|chạy tiếp sức|chạy trung bình/.test(combined)) {
    return 'sprint_track';
  }
  if (/trò chơi|thi đua|tiếp sức|chuyển đồ|vượt chướng ngại/.test(combined)) {
    return 'relay_game';
  }
  if (/hồi tĩnh|thả lỏng|hít thở/.test(combined)) {
    return 'cooldown_breathe';
  }
  if (/khởi động|xoay khớp/.test(combined)) {
    return 'warmup_circle';
  }
  return level === 'primary' ? 'calisthenics_4rows' : 'calisthenics_4rows';
}

function escapeXml(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Generates a crisp 960x600 (16:10) educational SVG graphic tailored to the school level.
 */
export function buildEducationalVisualSvg(
  kind: VisualDiagramKind,
  level: SlideEducationLevel,
  caption?: string
): string {
  const theme = LEVEL_VISUAL_THEMES[level];
  const label = escapeXml((caption || '').slice(0, 62));

  let body = '';

  switch (kind) {
    case 'volleyball_court': {
      body = `
        <rect x="70" y="75" width="820" height="430" rx="18" fill="#15803D" stroke="#FFFFFF" stroke-width="5"/>
        <rect x="130" y="120" width="700" height="340" rx="8" fill="#F97316" stroke="#FFFFFF" stroke-width="4"/>
        <!-- Center Net Line -->
        <line x1="480" y1="100" x2="480" y2="480" stroke="#FFFFFF" stroke-width="7" stroke-dasharray="14 8"/>
        <!-- Attack Lines (3m) -->
        <line x1="365" y1="120" x2="365" y2="460" stroke="#FFFFFF" stroke-width="3" stroke-dasharray="8 6"/>
        <line x1="595" y1="120" x2="595" y2="460" stroke="#FFFFFF" stroke-width="3" stroke-dasharray="8 6"/>
        <!-- Team A 6 Positions -->
        ${[
          [420, 180, '4'], [420, 290, '3'], [420, 400, '2'],
          [220, 180, '5'], [220, 290, '6'], [220, 400, '1'],
        ]
          .map(
            ([x, y, n]) => `
            <circle cx="${x}" cy="${y}" r="24" fill="#0284C7" stroke="#FFFFFF" stroke-width="3"/>
            <text x="${x}" y="${Number(y) + 7}" text-anchor="middle" fill="#FFFFFF" font-size="20" font-weight="800" font-family="Arial, sans-serif">${n}</text>
          `
          )
          .join('')}
        <!-- Team B Positions -->
        ${[
          [540, 180, '2'], [540, 290, '3'], [540, 400, '4'],
          [740, 180, '1'], [740, 290, '6'], [740, 400, '5'],
        ]
          .map(
            ([x, y, n]) => `
            <circle cx="${x}" cy="${y}" r="24" fill="#0F172A" stroke="#FFFFFF" stroke-width="3"/>
            <text x="${x}" y="${Number(y) + 7}" text-anchor="middle" fill="#FFFFFF" font-size="20" font-weight="800" font-family="Arial, sans-serif">${n}</text>
          `
          )
          .join('')}
        <!-- Ball trajectory arrow -->
        <path d="M 244 290 Q 340 200 412 276" fill="none" stroke="#FEF08A" stroke-width="5" stroke-dasharray="10 6" marker-end="url(#arrowYellow)"/>
        <path d="M 442 276 Q 560 155 715 275" fill="none" stroke="#FFFFFF" stroke-width="5" marker-end="url(#arrowWhite)"/>
        <circle cx="560" cy="192" r="16" fill="#FACC15" stroke="#0F172A" stroke-width="3"/>
        <text x="480" y="96" text-anchor="middle" fill="#FFFFFF" font-size="16" font-weight="700" font-family="Arial, sans-serif">LƯỚI (2,24m – 2,43m)</text>
        <text x="245" y="492" text-anchor="middle" fill="#E2E8F0" font-size="16" font-weight="700" font-family="Arial, sans-serif">ĐỘI A · PHỐI HỢP 3 CHẠM (ĐỆM – CHUYỀN – ĐẬP)</text>
        <text x="715" y="492" text-anchor="middle" fill="#E2E8F0" font-size="16" font-weight="700" font-family="Arial, sans-serif">ĐỘI B · PHÒNG THỦ &amp; CHẮN BÓNG</text>
      `;
      break;
    }

    case 'badminton_court': {
      body = `
        <rect x="80" y="75" width="800" height="430" rx="18" fill="#047857" stroke="#FFFFFF" stroke-width="5"/>
        <rect x="130" y="115" width="700" height="350" fill="none" stroke="#FFFFFF" stroke-width="4"/>
        <!-- Singles side lines -->
        <line x1="130" y1="150" x2="830" y2="150" stroke="#FFFFFF" stroke-width="2.5"/>
        <line x1="130" y1="430" x2="830" y2="430" stroke="#FFFFFF" stroke-width="2.5"/>
        <!-- Net -->
        <line x1="480" y1="100" x2="480" y2="480" stroke="#FEF08A" stroke-width="6" stroke-dasharray="12 6"/>
        <!-- Short service lines -->
        <line x1="390" y1="115" x2="390" y2="465" stroke="#FFFFFF" stroke-width="3"/>
        <line x1="570" y1="115" x2="570" y2="465" stroke="#FFFFFF" stroke-width="3"/>
        <!-- Long service lines (doubles) -->
        <line x1="175" y1="115" x2="175" y2="465" stroke="#FFFFFF" stroke-width="2.5"/>
        <line x1="785" y1="115" x2="785" y2="465" stroke="#FFFFFF" stroke-width="2.5"/>
        <!-- Center lines -->
        <line x1="130" y1="290" x2="390" y2="290" stroke="#FFFFFF" stroke-width="3"/>
        <line x1="570" y1="290" x2="830" y2="290" stroke="#FFFFFF" stroke-width="3"/>
        <!-- Players -->
        <circle cx="290" cy="355" r="24" fill="#0284C7" stroke="#FFFFFF" stroke-width="3"/>
        <text x="290" y="362" text-anchor="middle" fill="#FFFFFF" font-size="16" font-weight="800" font-family="Arial, sans-serif">VĐV A</text>
        <circle cx="670" cy="225" r="24" fill="#F97316" stroke="#FFFFFF" stroke-width="3"/>
        <text x="670" y="232" text-anchor="middle" fill="#FFFFFF" font-size="16" font-weight="800" font-family="Arial, sans-serif">VĐV B</text>
        <!-- Shuttle trajectory -->
        <path d="M 312 340 Q 480 155 648 220" fill="none" stroke="#FEF08A" stroke-width="5" stroke-dasharray="10 6" marker-end="url(#arrowYellow)"/>
        <polygon points="480,192 496,204 480,214" fill="#FFFFFF" stroke="#0F172A" stroke-width="2"/>
        <text x="480" y="98" text-anchor="middle" fill="#FEF08A" font-size="16" font-weight="700" font-family="Arial, sans-serif">LƯỚI CẦU LÔNG (1,55m)</text>
        <text x="290" y="492" text-anchor="middle" fill="#ECFDF5" font-size="16" font-weight="700" font-family="Arial, sans-serif">Ô PHÁT CẦU CHÉO SÂN</text>
        <text x="670" y="492" text-anchor="middle" fill="#ECFDF5" font-size="16" font-weight="700" font-family="Arial, sans-serif">DI CHUYỂN VỀ TÂM SÂN</text>
      `;
      break;
    }

    case 'football_pitch': {
      body = `
        <rect x="70" y="75" width="820" height="430" rx="18" fill="#16A34A" stroke="#FFFFFF" stroke-width="5"/>
        <!-- Grass stripes -->
        <rect x="170" y="78" width="100" height="424" fill="#15803D" opacity="0.45"/>
        <rect x="370" y="78" width="100" height="424" fill="#15803D" opacity="0.45"/>
        <rect x="570" y="78" width="100" height="424" fill="#15803D" opacity="0.45"/>
        <rect x="770" y="78" width="100" height="424" fill="#15803D" opacity="0.45"/>
        <!-- Pitch markings -->
        <rect x="105" y="105" width="750" height="370" fill="none" stroke="#FFFFFF" stroke-width="4"/>
        <line x1="480" y1="105" x2="480" y2="475" stroke="#FFFFFF" stroke-width="3.5"/>
        <circle cx="480" cy="290" r="62" fill="none" stroke="#FFFFFF" stroke-width="3.5"/>
        <circle cx="480" cy="290" r="6" fill="#FFFFFF"/>
        <!-- Penalty areas -->
        <rect x="105" y="185" width="115" height="210" fill="none" stroke="#FFFFFF" stroke-width="3.5"/>
        <rect x="740" y="185" width="115" height="210" fill="none" stroke="#FFFFFF" stroke-width="3.5"/>
        <!-- Triangle Passing Drill -->
        <circle cx="290" cy="200" r="24" fill="#2563EB" stroke="#FFFFFF" stroke-width="3"/>
        <text x="290" y="207" text-anchor="middle" fill="#FFFFFF" font-size="18" font-weight="800" font-family="Arial, sans-serif">A</text>
        <circle cx="480" cy="380" r="24" fill="#2563EB" stroke="#FFFFFF" stroke-width="3"/>
        <text x="480" y="387" text-anchor="middle" fill="#FFFFFF" font-size="18" font-weight="800" font-family="Arial, sans-serif">B</text>
        <circle cx="660" cy="215" r="24" fill="#2563EB" stroke="#FFFFFF" stroke-width="3"/>
        <text x="660" y="222" text-anchor="middle" fill="#FFFFFF" font-size="18" font-weight="800" font-family="Arial, sans-serif">C</text>
        <!-- Defenders -->
        <circle cx="520" cy="245" r="20" fill="#EF4444" stroke="#FFFFFF" stroke-width="3"/>
        <text x="520" y="251" text-anchor="middle" fill="#FFFFFF" font-size="15" font-weight="800" font-family="Arial, sans-serif">HV</text>
        <!-- Passing arrows -->
        <line x1="312" y1="218" x2="458" y2="360" stroke="#FEF08A" stroke-width="5" marker-end="url(#arrowYellow)"/>
        <line x1="504" y1="362" x2="638" y2="236" stroke="#FEF08A" stroke-width="5" marker-end="url(#arrowYellow)"/>
        <path d="M 684 224 Q 760 250 830 285" fill="none" stroke="#FFFFFF" stroke-width="5" stroke-dasharray="10 6" marker-end="url(#arrowWhite)"/>
        <circle cx="386" cy="290" r="14" fill="#FFFFFF" stroke="#0F172A" stroke-width="3"/>
        <text x="480" y="496" text-anchor="middle" fill="#ECFDF5" font-size="16" font-weight="700" font-family="Arial, sans-serif">PHỐI HỢP TAM GIÁC: CHUYỀN LÒNG BÀN CHÂN → DI CHUYỂN KHÔNG BÓNG → DỨT ĐIỂM</text>
      `;
      break;
    }

    case 'basketball_court': {
      body = `
        <rect x="70" y="75" width="820" height="430" rx="18" fill="#D97706" stroke="#FFFFFF" stroke-width="5"/>
        <rect x="105" y="105" width="750" height="370" fill="#F59E0B" stroke="#FFFFFF" stroke-width="4"/>
        <line x1="480" y1="105" x2="480" y2="475" stroke="#FFFFFF" stroke-width="3.5"/>
        <circle cx="480" cy="290" r="56" fill="#0284C7" fill-opacity="0.35" stroke="#FFFFFF" stroke-width="3.5"/>
        <!-- Keys & 3-pt arcs -->
        <rect x="105" y="215" width="145" height="150" fill="#0284C7" fill-opacity="0.45" stroke="#FFFFFF" stroke-width="3.5"/>
        <rect x="710" y="215" width="145" height="150" fill="#0284C7" fill-opacity="0.45" stroke="#FFFFFF" stroke-width="3.5"/>
        <path d="M 105 140 C 310 140, 310 440, 105 440" fill="none" stroke="#FFFFFF" stroke-width="3.5"/>
        <path d="M 855 140 C 650 140, 650 440, 855 440" fill="none" stroke="#FFFFFF" stroke-width="3.5"/>
        <!-- Hoops -->
        <circle cx="135" cy="290" r="14" fill="none" stroke="#EF4444" stroke-width="5"/>
        <circle cx="825" cy="290" r="14" fill="none" stroke="#EF4444" stroke-width="5"/>
        <!-- Attack movement -->
        <circle cx="560" cy="290" r="24" fill="#1D4ED8" stroke="#FFFFFF" stroke-width="3"/>
        <text x="560" y="297" text-anchor="middle" fill="#FFFFFF" font-size="16" font-weight="800" font-family="Arial, sans-serif">PG</text>
        <circle cx="670" cy="180" r="24" fill="#1D4ED8" stroke="#FFFFFF" stroke-width="3"/>
        <text x="670" y="187" text-anchor="middle" fill="#FFFFFF" font-size="16" font-weight="800" font-family="Arial, sans-serif">SF</text>
        <line x1="582" y1="272" x2="652" y2="202" stroke="#FEF08A" stroke-width="5" marker-end="url(#arrowYellow)"/>
        <path d="M 692 192 Q 765 225 805 275" fill="none" stroke="#FFFFFF" stroke-width="5" stroke-dasharray="10 6" marker-end="url(#arrowWhite)"/>
        <text x="480" y="496" text-anchor="middle" fill="#FEF3C7" font-size="16" font-weight="700" font-family="Arial, sans-serif">CHUYỀN BÓNG HAI TAY TRƯỚC NGỰC → DẪN BÓNG → HAI BƯỚC LÊN RỔ</text>
      `;
      break;
    }

    case 'shuttlecock_court': {
      body = `
        <rect x="85" y="75" width="790" height="430" rx="18" fill="#0F766E" stroke="#FFFFFF" stroke-width="5"/>
        <rect x="135" y="120" width="690" height="340" fill="#14B8A6" fill-opacity="0.35" stroke="#FFFFFF" stroke-width="4"/>
        <line x1="480" y1="100" x2="480" y2="480" stroke="#FEF08A" stroke-width="6" stroke-dasharray="12 6"/>
        <line x1="365" y1="120" x2="365" y2="460" stroke="#FFFFFF" stroke-width="2.5" stroke-dasharray="8 6"/>
        <line x1="595" y1="120" x2="595" y2="460" stroke="#FFFFFF" stroke-width="2.5" stroke-dasharray="8 6"/>
        <circle cx="275" cy="290" r="26" fill="#0284C7" stroke="#FFFFFF" stroke-width="3"/>
        <text x="275" y="297" text-anchor="middle" fill="#FFFFFF" font-size="16" font-weight="800" font-family="Arial, sans-serif">HS 1</text>
        <circle cx="685" cy="290" r="26" fill="#EA580C" stroke="#FFFFFF" stroke-width="3"/>
        <text x="685" y="297" text-anchor="middle" fill="#FFFFFF" font-size="16" font-weight="800" font-family="Arial, sans-serif">HS 2</text>
        <path d="M 304 275 Q 480 120 656 275" fill="none" stroke="#FEF08A" stroke-width="5" marker-end="url(#arrowYellow)"/>
        <circle cx="480" cy="196" r="14" fill="#FFFFFF" stroke="#0F172A" stroke-width="3"/>
        <text x="480" y="494" text-anchor="middle" fill="#CCFBF1" font-size="16" font-weight="700" font-family="Arial, sans-serif">TÂNG CẦU BẰNG MU BÀN CHÂN – PHÁT &amp; CHUYỀN CẦU QUA LƯỚI</text>
      `;
      break;
    }

    case 'sprint_track': {
      body = `
        <rect x="60" y="95" width="840" height="390" rx="22" fill="#B91C1C" stroke="#FFFFFF" stroke-width="4"/>
        <!-- 4 Running Lanes -->
        <line x1="60" y1="192" x2="900" y2="192" stroke="#FFFFFF" stroke-width="3"/>
        <line x1="60" y1="290" x2="900" y2="290" stroke="#FFFFFF" stroke-width="3"/>
        <line x1="60" y1="388" x2="900" y2="388" stroke="#FFFFFF" stroke-width="3"/>
        <!-- Start & Finish Lines -->
        <line x1="170" y1="95" x2="170" y2="485" stroke="#FEF08A" stroke-width="6"/>
        <line x1="790" y1="95" x2="790" y2="485" stroke="#FFFFFF" stroke-width="8" stroke-dasharray="14 10"/>
        ${[144, 241, 339, 436]
          .map(
            (y, idx) => `
          <circle cx="215" cy="${y}" r="22" fill="#0284C7" stroke="#FFFFFF" stroke-width="3"/>
          <text x="215" y="${y + 7}" text-anchor="middle" fill="#FFFFFF" font-size="17" font-weight="800" font-family="Arial, sans-serif">${idx + 1}</text>
          <line x1="250" y1="${y}" x2="740" y2="${y}" stroke="#FEF08A" stroke-width="4" stroke-dasharray="12 8" marker-end="url(#arrowYellow)"/>
        `
          )
          .join('')}
        <text x="170" y="80" text-anchor="middle" fill="#0F172A" font-size="17" font-weight="800" font-family="Arial, sans-serif">XUẤT PHÁT</text>
        <text x="480" y="80" text-anchor="middle" fill="#0F172A" font-size="17" font-weight="800" font-family="Arial, sans-serif">CHẠY LAO → CHẠY GIỮA QUÃNG (TỐC ĐỘ CAO)</text>
        <text x="790" y="80" text-anchor="middle" fill="#0F172A" font-size="17" font-weight="800" font-family="Arial, sans-serif">VỀ ĐÍCH</text>
      `;
      break;
    }

    case 'long_jump': {
      body = `
        <!-- Runway -->
        <rect x="65" y="215" width="465" height="150" rx="12" fill="#DC2626" stroke="#FFFFFF" stroke-width="4"/>
        <!-- Takeoff board -->
        <rect x="520" y="215" width="24" height="150" fill="#FFFFFF"/>
        <!-- Sand pit -->
        <rect x="560" y="165" width="335" height="250" rx="16" fill="#FDE68A" stroke="#D97706" stroke-width="5"/>
        <!-- Flight arc -->
        <path d="M 130 290 L 520 290" stroke="#FEF08A" stroke-width="6" stroke-dasharray="12 8" marker-end="url(#arrowYellow)"/>
        <path d="M 532 282 Q 660 110 785 288" fill="none" stroke="#0284C7" stroke-width="7" marker-end="url(#arrowBlue)"/>
        <!-- 4 Stages Labels -->
        <rect x="95" y="110" width="165" height="46" rx="10" fill="#0F172A"/>
        <text x="177" y="139" text-anchor="middle" fill="#FFFFFF" font-size="16" font-weight="800" font-family="Arial, sans-serif">1. CHẠY ĐÀ</text>
        <rect x="435" y="110" width="185" height="46" rx="10" fill="#EA580C"/>
        <text x="527" y="139" text-anchor="middle" fill="#FFFFFF" font-size="16" font-weight="800" font-family="Arial, sans-serif">2. GIẬM NHẢY</text>
        <rect x="635" y="96" width="175" height="46" rx="10" fill="#0284C7"/>
        <text x="722" y="125" text-anchor="middle" fill="#FFFFFF" font-size="16" font-weight="800" font-family="Arial, sans-serif">3. TRÊN KHÔNG</text>
        <rect x="685" y="438" width="185" height="46" rx="10" fill="#15803D"/>
        <text x="777" y="467" text-anchor="middle" fill="#FFFFFF" font-size="16" font-weight="800" font-family="Arial, sans-serif">4. TIẾP ĐẤT HỐ CÁT</text>
      `;
      break;
    }

    case 'high_jump': {
      body = `
        <rect x="90" y="90" width="780" height="400" rx="22" fill="#ECFDF5" stroke="#10B981" stroke-width="4"/>
        <!-- Landing mat -->
        <rect x="520" y="170" width="290" height="230" rx="16" fill="#0284C7" stroke="#0C4A6E" stroke-width="4"/>
        <text x="665" y="292" text-anchor="middle" fill="#FFFFFF" font-size="22" font-weight="800" font-family="Arial, sans-serif">ĐỆM TIẾP ĐẤT</text>
        <!-- Bar & uprights -->
        <line x1="485" y1="155" x2="485" y2="415" stroke="#DC2626" stroke-width="8"/>
        <circle cx="485" cy="155" r="10" fill="#0F172A"/>
        <circle cx="485" cy="415" r="10" fill="#0F172A"/>
        <!-- Curved approach -->
        <path d="M 155 430 Q 250 315 415 285" fill="none" stroke="#EA580C" stroke-width="6" stroke-dasharray="10 6" marker-end="url(#arrowOrange)"/>
        <path d="M 430 285 Q 505 235 585 270" fill="none" stroke="#15803D" stroke-width="6" marker-end="url(#arrowGreen)"/>
        <circle cx="425" cy="285" r="20" fill="#EA580C" stroke="#FFFFFF" stroke-width="3"/>
        <text x="425" y="291" text-anchor="middle" fill="#FFFFFF" font-size="15" font-weight="800" font-family="Arial, sans-serif">G</text>
        <text x="270" y="458" text-anchor="middle" fill="#0F172A" font-size="17" font-weight="800" font-family="Arial, sans-serif">CHẠY ĐÀ CHẾCH 30°–45° → GIẬM NHẢY → QUA XÀ</text>
      `;
      break;
    }

    case 'relay_game': {
      body = `
        <rect x="65" y="85" width="830" height="410" rx="22" fill="#FEF3C7" stroke="#F59E0B" stroke-width="4"/>
        <!-- Start line -->
        <line x1="240" y1="115" x2="240" y2="465" stroke="#DC2626" stroke-width="6"/>
        <text x="240" y="486" text-anchor="middle" fill="#B91C1C" font-size="16" font-weight="800" font-family="Arial, sans-serif">VẠCH XUẤT PHÁT</text>
        <!-- Turnaround cones -->
        ${[175, 290, 405]
          .map(
            (y, row) => `
          <!-- Team queue -->
          <circle cx="115" cy="${y}" r="18" fill="${row === 0 ? '#0284C7' : row === 1 ? '#16A34A' : '#EA580C'}" stroke="#FFFFFF" stroke-width="3"/>
          <circle cx="160" cy="${y}" r="18" fill="${row === 0 ? '#0284C7' : row === 1 ? '#16A34A' : '#EA580C'}" stroke="#FFFFFF" stroke-width="3"/>
          <circle cx="205" cy="${y}" r="18" fill="${row === 0 ? '#0284C7' : row === 1 ? '#16A34A' : '#EA580C'}" stroke="#FFFFFF" stroke-width="3"/>
          <text x="160" y="${y - 28}" text-anchor="middle" fill="#0F172A" font-size="15" font-weight="800" font-family="Arial, sans-serif">ĐỘI ${row + 1}</text>
          <!-- Path out and back -->
          <path d="M 255 ${y - 10} L 760 ${y - 10} Q 815 ${y} 760 ${y + 14} L 265 ${y + 14}" fill="none" stroke="${row === 0 ? '#0284C7' : row === 1 ? '#16A34A' : '#EA580C'}" stroke-width="4.5" stroke-dasharray="10 6" marker-end="url(#arrowBlue)"/>
          <!-- Flag / Cone -->
          <polygon points="780,${y - 26} 760,${y + 20} 800,${y + 20}" fill="#EF4444" stroke="#FFFFFF" stroke-width="3"/>
        `
          )
          .join('')}
        <text x="780" y="486" text-anchor="middle" fill="#B91C1C" font-size="16" font-weight="800" font-family="Arial, sans-serif">CỜ / NẤM QUAY ĐẦU</text>
      `;
      break;
    }

    case 'warmup_circle': {
      body = `
        <rect x="75" y="80" width="810" height="420" rx="24" fill="${theme.accentSoftHex}" stroke="${theme.accentHex}" stroke-width="4"/>
        <!-- Circle formation -->
        <circle cx="480" cy="290" r="155" fill="none" stroke="${theme.accentHex}" stroke-width="4" stroke-dasharray="12 8"/>
        <!-- Teacher in center -->
        <circle cx="480" cy="290" r="34" fill="${theme.secondaryHex}" stroke="#FFFFFF" stroke-width="4"/>
        <text x="480" y="297" text-anchor="middle" fill="#FFFFFF" font-size="18" font-weight="800" font-family="Arial, sans-serif">GV</text>
        ${Array.from({ length: 12 })
          .map((_, idx) => {
            const angle = (idx * Math.PI * 2) / 12;
            const cx = Math.round(480 + Math.cos(angle) * 155);
            const cy = Math.round(290 + Math.sin(angle) * 155);
            return `<circle cx="${cx}" cy="${cy}" r="18" fill="${theme.accentHex}" stroke="#FFFFFF" stroke-width="3"/>`;
          })
          .join('')}
        <text x="480" y="476" text-anchor="middle" fill="${theme.inkHex}" font-size="18" font-weight="800" font-family="Arial, sans-serif">KHỞI ĐỘNG VÒNG TRÒN · XOAY CÁC KHỚP CỔ – VAI – HÔNG – GỐI – CỔ CHÂN</text>
      `;
      break;
    }

    case 'cooldown_breathe': {
      body = `
        <rect x="75" y="80" width="810" height="420" rx="24" fill="#ECFDF5" stroke="#059669" stroke-width="4"/>
        <circle cx="240" cy="275" r="95" fill="#D1FAE5" stroke="#059669" stroke-width="4"/>
        <text x="240" y="268" text-anchor="middle" fill="#065F46" font-size="24" font-weight="800" font-family="Arial, sans-serif">HÍT SÂU</text>
        <text x="240" y="302" text-anchor="middle" fill="#047857" font-size="17" font-weight="700" font-family="Arial, sans-serif">4 nhịp · Vươn tay</text>

        <circle cx="480" cy="275" r="95" fill="#DBEAFE" stroke="#0284C7" stroke-width="4"/>
        <text x="480" y="268" text-anchor="middle" fill="#075985" font-size="24" font-weight="800" font-family="Arial, sans-serif">THỞ CHẬM</text>
        <text x="480" y="302" text-anchor="middle" fill="#0369A1" font-size="17" font-weight="700" font-family="Arial, sans-serif">4 nhịp · Thả lỏng</text>

        <circle cx="720" cy="275" r="95" fill="#FEF3C7" stroke="#D97706" stroke-width="4"/>
        <text x="720" y="268" text-anchor="middle" fill="#92400E" font-size="24" font-weight="800" font-family="Arial, sans-serif">GIÃN CƠ</text>
        <text x="720" y="302" text-anchor="middle" fill="#B45309" font-size="17" font-weight="700" font-family="Arial, sans-serif">Rũ tay · Rũ chân</text>

        <text x="480" y="458" text-anchor="middle" fill="#065F46" font-size="18" font-weight="800" font-family="Arial, sans-serif">HỒI TĨNH NHẸ NHÀNG · ĐƯA NHỊP TIM VỀ TRẠNG THÁI CÂN BẰNG</text>
      `;
      break;
    }

    case 'calisthenics_4rows':
    default: {
      body = `
        <rect x="75" y="80" width="810" height="420" rx="24" fill="${theme.accentSoftHex}" stroke="${theme.accentHex}" stroke-width="4"/>
        <!-- Teacher front -->
        <rect x="415" y="108" width="130" height="46" rx="14" fill="${theme.secondaryHex}"/>
        <text x="480" y="137" text-anchor="middle" fill="#FFFFFF" font-size="18" font-weight="800" font-family="Arial, sans-serif">GIÁO VIÊN</text>
        <!-- Staggered 4 rows -->
        ${[210, 285, 360, 435]
          .map((y, rowIdx) =>
            Array.from({ length: 7 })
              .map((_, colIdx) => {
                const offsetX = rowIdx % 2 === 1 ? 36 : 0;
                const cx = 190 + colIdx * 90 + offsetX;
                return `<circle cx="${cx}" cy="${y}" r="18" fill="${theme.accentHex}" stroke="#FFFFFF" stroke-width="3"/>`;
              })
              .join('')
          )
          .join('')}
        <text x="480" y="484" text-anchor="middle" fill="${theme.inkHex}" font-size="17" font-weight="800" font-family="Arial, sans-serif">ĐỘI HÌNH 4 HÀNG NGANG SO LE GIÃN CÁCH 1 SẢI TAY — QUAN SÁT RÕ ĐỘNG TÁC MẪU</text>
      `;
      break;
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 600" width="960" height="600">
    <defs>
      <marker id="arrowYellow" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M 0 1 L 10 5 L 0 9 z" fill="#FEF08A"/>
      </marker>
      <marker id="arrowWhite" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M 0 1 L 10 5 L 0 9 z" fill="#FFFFFF"/>
      </marker>
      <marker id="arrowBlue" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M 0 1 L 10 5 L 0 9 z" fill="#0284C7"/>
      </marker>
      <marker id="arrowOrange" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M 0 1 L 10 5 L 0 9 z" fill="#EA580C"/>
      </marker>
      <marker id="arrowGreen" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M 0 1 L 10 5 L 0 9 z" fill="#15803D"/>
      </marker>
    </defs>
    <rect width="960" height="600" rx="28" fill="${theme.canvasBg}"/>
    ${body}
    ${
      label
        ? `<rect x="110" y="528" width="740" height="46" rx="12" fill="${theme.darkSurfaceHex}"/>
           <text x="480" y="557" text-anchor="middle" fill="#FFFFFF" font-size="18" font-weight="700" font-family="Arial, sans-serif">${label}</text>`
        : ''
    }
  </svg>`;
}

export function svgToDataUri(svgString: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgString)}`;
}

/**
 * Converts any image URL (data:image/svg+xml, data:image/png, /assets/..., blob:)
 * into a crisp PNG data URI via offscreen Canvas so pptxgenjs embeds it cleanly
 * across both PowerPoint and Google Slides.
 */
export async function rasterizeImageUrlToPngDataUri(
  url: string,
  targetWidth = 960,
  targetHeight = 600
): Promise<string | null> {
  if (!url) return null;
  if (url.startsWith('data:image/png;base64,') || url.startsWith('data:image/jpeg;base64,')) {
    return url;
  }

  return new Promise((resolve) => {
    try {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        try {
          const naturalW = img.naturalWidth || targetWidth;
          const naturalH = img.naturalHeight || targetHeight;
          const scale = Math.min(targetWidth / naturalW, targetHeight / naturalH, 2);
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(320, Math.round(naturalW * scale));
          canvas.height = Math.max(200, Math.round(naturalH * scale));
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(null);
            return;
          }
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL('image/png'));
        } catch {
          resolve(null);
        }
      };
      img.onerror = () => resolve(null);
      img.src = url;
    } catch {
      resolve(null);
    }
  });
}
