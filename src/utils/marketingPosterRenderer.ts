import sunnyPlaygroundImg from '../assets/images/pe_sunny_playground_1796798426024.jpg';
import teacherPlayTogetherImg from '../assets/images/pe_teacher_play_together_1796798426695.jpg';
import eveningEmpathyImg from '../assets/images/pe_evening_empathy_1796798426835.jpg';
import aiClassroomImg from '../assets/images/pe_ai_classroom_1796798428051.jpg';
import rainyIndoorClassImg from '../assets/images/pe_rainy_indoor_class_1796798430428.jpg';

export type PosterLayoutStyleId =
  | 'story_editorial'
  | 'positive_energy'
  | 'warm_quote_card'
  | 'ai_edu_modern'
  | 'sports_impact'
  | 'editorial_poster'
  | 'app_showcase';

export type PosterThemeId =
  | 'golden_sunlight'
  | 'energy_orange'
  | 'warm_twilight'
  | 'campus_emerald'
  | 'tech_indigo'
  | 'athletic_navy';

export type PosterSceneMotifId =
  | 'sunny_playground'
  | 'play_together'
  | 'evening_desk'
  | 'ai_classroom'
  | 'rainy_classroom';

export type PosterAppMotifId =
  | 'lesson_table'
  | 'formation_diagram'
  | 'rainy_day_tv'
  | 'multi_grade_rocket';

export type PosterMotifId = PosterSceneMotifId | PosterAppMotifId;

export type PosterAspectRatio = '4:5' | '1:1' | '16:9';

export interface MarketingPosterConfig {
  layoutStyle: PosterLayoutStyleId;
  badge: string;
  headline: string;
  subheadline: string;
  highlights: string[];
  cta: string;
  theme: PosterThemeId;
  visualMotif: PosterMotifId;
  aspectRatio: PosterAspectRatio;
  brandName?: string;
  websiteLabel?: string;
  customImageDataUrl?: string;
}

export const POSTER_LAYOUT_STYLE_META: Record<
  PosterLayoutStyleId,
  {
    label: string;
    shortDesc: string;
    defaultTheme: PosterThemeId;
    defaultMotif: PosterMotifId;
    isAppStyle: boolean;
  }
> = {
  story_editorial: {
    label: 'Bìa Tạp Chí Điện Ảnh',
    shortDesc: 'Minh họa tràn khung cao cấp, chữ tạp chí có thanh nhấn & hộp điểm sáng kính mờ',
    defaultTheme: 'golden_sunlight',
    defaultMotif: 'sunny_playground',
    isAppStyle: false,
  },
  positive_energy: {
    label: 'Chia Đôi Nghệ Thuật Sáng',
    shortDesc: 'Bố cục sáng hiện đại, khung tranh nổi bật kèm thẻ điểm nhấn đánh số 01–03',
    defaultTheme: 'energy_orange',
    defaultMotif: 'play_together',
    isAppStyle: false,
  },
  ai_edu_modern: {
    label: 'Infographic So Sánh & Giá Trị',
    shortDesc: 'Thiết kế sáng tạo cho bài phân tích chi phí, giải pháp AI & 3 điểm đắt giá',
    defaultTheme: 'tech_indigo',
    defaultMotif: 'ai_classroom',
    isAppStyle: false,
  },
  sports_impact: {
    label: 'Thể Thao Bùng Nổ (Nike/ESPN)',
    shortDesc: 'Đường cắt năng lượng chéo kịch tính, tiêu đề cực lớn đậm chất thể thao chuyên nghiệp',
    defaultTheme: 'energy_orange',
    defaultMotif: 'play_together',
    isAppStyle: false,
  },
  editorial_poster: {
    label: 'Poster Triển Lãm Nghệ Thuật',
    shortDesc: 'Khung tranh nghệ thuật chuẩn phòng tranh châu Âu, chữ tối giản đẳng cấp',
    defaultTheme: 'campus_emerald',
    defaultMotif: 'sunny_playground',
    isAppStyle: false,
  },
  warm_quote_card: {
    label: 'Thẻ Trích Dẫn Cảm Xúc',
    shortDesc: 'Nền ảnh mờ chiều sâu nghệ thuật, thẻ trích dẫn giấy ngà sang trọng chạm cảm xúc',
    defaultTheme: 'warm_twilight',
    defaultMotif: 'evening_desk',
    isAppStyle: false,
  },
  app_showcase: {
    label: 'Giao Diện App (Cũ)',
    shortDesc: 'Mẫu cũ hiển thị bảng giao diện phần mềm',
    defaultTheme: 'athletic_navy',
    defaultMotif: 'lesson_table',
    isAppStyle: true,
  },
};

export const POSTER_SCENE_ASSETS: Record<
  PosterSceneMotifId,
  {
    label: string;
    shortLabel: string;
    src: string;
    focalY: number;
  }
> = {
  sunny_playground: {
    label: 'Ảnh: Giờ học sân tập nắng vàng rực rỡ',
    shortLabel: 'Nắng vàng sân tập',
    src: sunnyPlaygroundImg,
    focalY: 0.34,
  },
  play_together: {
    label: 'Ảnh: Thầy cô & học sinh cùng học cùng chơi',
    shortLabel: 'Cùng học cùng chơi',
    src: teacherPlayTogetherImg,
    focalY: 0.38,
  },
  evening_desk: {
    label: 'Ảnh: Bàn soạn bài tối & tiếng còi (đồng cảm)',
    shortLabel: 'Bàn soạn bài tối',
    src: eveningEmpathyImg,
    focalY: 0.56,
  },
  ai_classroom: {
    label: 'Ảnh: Giáo viên GDTC ứng dụng AI & màn hình thông minh',
    shortLabel: 'Lớp học AI hiện đại',
    src: aiClassroomImg,
    focalY: 0.28,
  },
  rainy_classroom: {
    label: 'Ảnh: Tiết GDTC vui vẻ trong lớp học ngày mưa',
    shortLabel: 'Tiết học ngày mưa',
    src: rainyIndoorClassImg,
    focalY: 0.36,
  },
};

export const POSTER_APP_MOTIF_LABELS: Record<PosterAppMotifId, string> = {
  lesson_table: 'Giao diện App: Bảng Giáo Án CV 2345 / 5512',
  formation_diagram: 'Giao diện App: Sơ Đồ Đội Hình Sân Tập',
  rainy_day_tv: 'Giao diện App: TV Giáo Viên Ảo Ngày Mưa',
  multi_grade_rocket: 'Giao diện App: Soạn Nhanh 5 Khối · 35 Tuần',
};

export const POSTER_MOTIF_LABELS: Record<PosterMotifId, string> = {
  sunny_playground: POSTER_SCENE_ASSETS.sunny_playground.label,
  play_together: POSTER_SCENE_ASSETS.play_together.label,
  evening_desk: POSTER_SCENE_ASSETS.evening_desk.label,
  ai_classroom: POSTER_SCENE_ASSETS.ai_classroom.label,
  rainy_classroom: POSTER_SCENE_ASSETS.rainy_classroom.label,
  ...POSTER_APP_MOTIF_LABELS,
};

export function isSceneMotif(motif: PosterMotifId): motif is PosterSceneMotifId {
  return motif in POSTER_SCENE_ASSETS;
}

export const POSTER_THEME_META: Record<
  PosterThemeId,
  {
    label: string;
    swatch: string;
    bgStart: string;
    bgMid: string;
    bgEnd: string;
    glowA: string;
    glowB: string;
    accent: string;
    accentText: string;
    secondaryAccent: string;
    cardBg: string;
    cardBorder: string;
    lightCanvas: string;
    inkDark: string;
    inkMuted: string;
    scrimRgb: string;
  }
> = {
  golden_sunlight: {
    label: 'Nắng Vàng Sân Tập',
    swatch: 'linear-gradient(135deg, #f59e0b, #15803d)',
    bgStart: '#1A2E1A',
    bgMid: '#244A2B',
    bgEnd: '#142214',
    glowA: 'rgba(251, 191, 36, 0.36)',
    glowB: 'rgba(74, 222, 128, 0.24)',
    accent: '#FBBF24',
    accentText: '#1C1917',
    secondaryAccent: '#86EFAC',
    cardBg: 'rgba(255, 255, 255, 0.12)',
    cardBorder: 'rgba(253, 230, 138, 0.32)',
    lightCanvas: '#FFFBEB',
    inkDark: '#1C2A1E',
    inkMuted: '#475549',
    scrimRgb: '20, 32, 22',
  },
  energy_orange: {
    label: 'Năng Lượng Rực Rỡ',
    swatch: 'linear-gradient(135deg, #ea580c, #facc15)',
    bgStart: '#3D1008',
    bgMid: '#9A3412',
    bgEnd: '#2B0B06',
    glowA: 'rgba(251, 146, 60, 0.38)',
    glowB: 'rgba(253, 224, 71, 0.24)',
    accent: '#EA580C',
    accentText: '#FFFFFF',
    secondaryAccent: '#F59E0B',
    cardBg: 'rgba(255, 255, 255, 0.11)',
    cardBorder: 'rgba(254, 215, 170, 0.30)',
    lightCanvas: '#FFF8F0',
    inkDark: '#27140A',
    inkMuted: '#6B4226',
    scrimRgb: '42, 16, 8',
  },
  warm_twilight: {
    label: 'Hoàng Hôn Tâm Sự',
    swatch: 'linear-gradient(135deg, #78350f, #1e293b)',
    bgStart: '#1D1512',
    bgMid: '#3B2317',
    bgEnd: '#161B26',
    glowA: 'rgba(245, 158, 11, 0.28)',
    glowB: 'rgba(148, 163, 184, 0.20)',
    accent: '#F59E0B',
    accentText: '#1C1917',
    secondaryAccent: '#FCD34D',
    cardBg: 'rgba(255, 250, 240, 0.10)',
    cardBorder: 'rgba(253, 224, 171, 0.26)',
    lightCanvas: '#FCF7F0',
    inkDark: '#291D16',
    inkMuted: '#5C4B40',
    scrimRgb: '28, 20, 16',
  },
  campus_emerald: {
    label: 'Sân Tập Xanh Mát',
    swatch: 'linear-gradient(135deg, #059669, #064e3b)',
    bgStart: '#032B21',
    bgMid: '#047857',
    bgEnd: '#02221B',
    glowA: 'rgba(52, 211, 153, 0.34)',
    glowB: 'rgba(250, 204, 21, 0.24)',
    accent: '#059669',
    accentText: '#FFFFFF',
    secondaryAccent: '#34D399',
    cardBg: 'rgba(255, 255, 255, 0.11)',
    cardBorder: 'rgba(167, 243, 208, 0.30)',
    lightCanvas: '#F2FBF7',
    inkDark: '#063326',
    inkMuted: '#2B5B4C',
    scrimRgb: '6, 38, 29',
  },
  tech_indigo: {
    label: 'Giáo Dục AI Hiện Đại',
    swatch: 'linear-gradient(135deg, #2563eb, #0f766e)',
    bgStart: '#120F38',
    bgMid: '#1E3A8A',
    bgEnd: '#0B1120',
    glowA: 'rgba(96, 165, 250, 0.34)',
    glowB: 'rgba(45, 212, 191, 0.24)',
    accent: '#2563EB',
    accentText: '#FFFFFF',
    secondaryAccent: '#0D9488',
    cardBg: 'rgba(255, 255, 255, 0.10)',
    cardBorder: 'rgba(191, 219, 254, 0.28)',
    lightCanvas: '#F8FAFC',
    inkDark: '#0F172A',
    inkMuted: '#475569',
    scrimRgb: '15, 23, 42',
  },
  athletic_navy: {
    label: 'Thể Thao Navy (App)',
    swatch: 'linear-gradient(135deg, #1d4ed8, #0f172a)',
    bgStart: '#071430',
    bgMid: '#0F2E6E',
    bgEnd: '#081838',
    glowA: 'rgba(56, 189, 248, 0.34)',
    glowB: 'rgba(250, 204, 21, 0.22)',
    accent: '#FACC15',
    accentText: '#0F172A',
    secondaryAccent: '#38BDF8',
    cardBg: 'rgba(255, 255, 255, 0.10)',
    cardBorder: 'rgba(186, 230, 253, 0.28)',
    lightCanvas: '#F1F5F9',
    inkDark: '#0F172A',
    inkMuted: '#334155',
    scrimRgb: '10, 22, 48',
  },
};

const FONT_STACK = '"Be Vietnam Pro", "Plus Jakarta Sans", "Segoe UI", system-ui, -apple-system, sans-serif';
const SERIF_STACK = '"Georgia", "Times New Roman", serif';

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned) return [];
  const words = cleaned.split(' ');
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) {
        lines.push(current);
        current = word;
      } else {
        lines.push(word);
        current = '';
      }
      if (lines.length === maxLines) {
        break;
      }
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }

  const joined = lines.join(' ');
  if (joined.length < cleaned.length && lines.length > 0) {
    let last = lines[lines.length - 1];
    while (last.length > 4 && ctx.measureText(`${last}…`).width > maxWidth) {
      last = last.slice(0, -1).trim();
    }
    lines[lines.length - 1] = `${last}…`;
  }
  return lines;
}

const imageCache = new Map<string, HTMLImageElement>();

function loadImageElement(src: string): Promise<HTMLImageElement | null> {
  if (!src) return Promise.resolve(null);
  const cached = imageCache.get(src);
  if (cached && cached.complete && cached.naturalWidth > 0) {
    return Promise.resolve(cached);
  }
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      imageCache.set(src, img);
      resolve(img);
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  focalY = 0.35
) {
  const imgRatio = img.width / Math.max(1, img.height);
  const boxRatio = w / Math.max(1, h);
  let drawW = w;
  let drawH = h;
  let drawX = x;
  let drawY = y;

  if (imgRatio > boxRatio) {
    drawW = h * imgRatio;
    drawX = x - (drawW - w) * 0.5;
  } else {
    drawH = w / imgRatio;
    drawY = y - (drawH - h) * focalY;
  }
  ctx.drawImage(img, drawX, drawY, drawW, drawH);
}

function getFallbackSceneForStyle(style: PosterLayoutStyleId): PosterSceneMotifId {
  if (style === 'positive_energy' || style === 'sports_impact') return 'play_together';
  if (style === 'warm_quote_card') return 'evening_desk';
  if (style === 'ai_edu_modern') return 'ai_classroom';
  return 'sunny_playground';
}

// ============================================================================
// STYLE 1: MAGAZINE COVER CINEMATIC — Full-bleed artwork + luxury magazine masthead + glass takeaways
// ============================================================================
function renderStoryEditorialPoster(
  ctx: CanvasRenderingContext2D,
  dims: { w: number; h: number },
  config: MarketingPosterConfig,
  theme: (typeof POSTER_THEME_META)[PosterThemeId],
  photo: HTMLImageElement | null,
  focalY: number
) {
  const { w, h } = dims;
  const isLandscape = config.aspectRatio === '16:9';
  const isSquare = config.aspectRatio === '1:1';
  const pad = isLandscape ? 52 : 58;

  if (photo) {
    drawCoverImage(ctx, photo, 0, 0, w, h, isLandscape ? Math.max(0.24, focalY - 0.08) : focalY);
  } else {
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, theme.bgStart);
    grad.addColorStop(0.5, theme.bgMid);
    grad.addColorStop(1, theme.bgEnd);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }

  // Editorial top masthead gradient
  const topGrad = ctx.createLinearGradient(0, 0, 0, h * 0.24);
  topGrad.addColorStop(0, `rgba(${theme.scrimRgb}, 0.72)`);
  topGrad.addColorStop(1, `rgba(${theme.scrimRgb}, 0)`);
  ctx.fillStyle = topGrad;
  ctx.fillRect(0, 0, w, h * 0.25);

  if (isLandscape) {
    const sideGrad = ctx.createLinearGradient(0, 0, w * 0.76, 0);
    sideGrad.addColorStop(0, `rgba(${theme.scrimRgb}, 0.92)`);
    sideGrad.addColorStop(0.58, `rgba(${theme.scrimRgb}, 0.74)`);
    sideGrad.addColorStop(1, `rgba(${theme.scrimRgb}, 0)`);
    ctx.fillStyle = sideGrad;
    ctx.fillRect(0, 0, w, h);
  } else {
    const botGrad = ctx.createLinearGradient(0, h * 0.34, 0, h);
    botGrad.addColorStop(0, `rgba(${theme.scrimRgb}, 0)`);
    botGrad.addColorStop(0.28, `rgba(${theme.scrimRgb}, 0.44)`);
    botGrad.addColorStop(0.62, `rgba(${theme.scrimRgb}, 0.86)`);
    botGrad.addColorStop(1, `rgba(${theme.scrimRgb}, 0.96)`);
    ctx.fillStyle = botGrad;
    ctx.fillRect(0, h * 0.34, w, h * 0.66);
  }

  // Subtle architectural gallery frame + corner accents
  ctx.save();
  drawRoundedRect(ctx, 24, 24, w - 48, h - 48, 22);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();

  // Top editorial badge pill + masthead right label
  const kickerText = (config.badge || 'CHUYỆN NGHỀ GIÁO VIÊN GDTC').toUpperCase();
  ctx.font = `800 ${isLandscape ? 14 : 15}px ${FONT_STACK}`;
  const pillW = Math.min(w * 0.64, ctx.measureText(kickerText).width + 34);
  const pillH = isLandscape ? 32 : 36;
  drawRoundedRect(ctx, pad, pad - 6, pillW, pillH, 10);
  ctx.fillStyle = theme.accent === '#EA580C' || theme.accent === '#2563EB' || theme.accent === '#059669' ? theme.accent : '#F59E0B';
  ctx.fill();
  ctx.fillStyle = theme.accent === '#FBBF24' || theme.accent === '#FACC15' || theme.accent === '#F59E0B' ? '#111827' : '#FFFFFF';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(kickerText, pad + 16, pad - 6 + pillH / 2 + 1, pillW - 30);

  // Subtle edition tag on top right
  ctx.font = `700 ${isLandscape ? 13 : 14}px ${FONT_STACK}`;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.84)';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillText((config.brandName || 'GDTC SÁNG TẠO').toUpperCase(), w - pad, pad - 6 + pillH / 2 + 1);

  const textW = isLandscape ? w * 0.52 : w - pad * 2;
  const highlights = (config.highlights || []).filter((s) => s.trim()).slice(0, isLandscape ? 2 : isSquare ? 2 : 3);

  const headSize = isLandscape
    ? config.headline.length > 42
      ? 38
      : 44
    : isSquare
      ? config.headline.length > 42
        ? 44
        : 52
      : config.headline.length > 42
        ? 46
        : 54;

  ctx.font = `900 ${headSize}px ${FONT_STACK}`;
  const headLines = wrapTextLines(ctx, config.headline, textW, 3);

  const subSize = isLandscape ? 19 : isSquare ? 21 : 22;
  ctx.font = `500 ${subSize}px ${FONT_STACK}`;
  const subLines = wrapTextLines(ctx, config.subheadline, textW, 2);

  const headBlockH = headLines.length * headSize * 1.16;
  const subBlockH = subLines.length * subSize * 1.4;
  const chipsBlockH = highlights.length > 0 ? highlights.length * 42 + 16 : 0;
  const footerLineH = 44;
  const totalBottomH = headBlockH + 20 + subBlockH + chipsBlockH + 22 + footerLineH;

  let cursorY = isLandscape ? Math.max(pad + 60, (h - totalBottomH) * 0.54) : h - pad - totalBottomH;

  // Bold magazine headline with warm glow shadow
  ctx.save();
  ctx.font = `900 ${headSize}px ${FONT_STACK}`;
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 4;
  headLines.forEach((line) => {
    ctx.fillText(line, pad, cursorY);
    cursorY += headSize * 1.16;
  });
  ctx.restore();

  // Accent bar
  drawRoundedRect(ctx, pad, cursorY + 4, 108, 6, 3);
  ctx.fillStyle = '#FBBF24';
  ctx.fill();
  cursorY += 22;

  // Subheadline
  ctx.font = `500 ${subSize}px ${FONT_STACK}`;
  ctx.fillStyle = 'rgba(255, 251, 235, 0.94)';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  subLines.forEach((line) => {
    ctx.fillText(line, pad, cursorY);
    cursorY += subSize * 1.4;
  });

  // Frosted glass takeaway strips
  if (highlights.length > 0) {
    cursorY += 14;
    highlights.forEach((item, idx) => {
      if (cursorY + 38 > h - pad - 48) return;
      drawRoundedRect(ctx, pad, cursorY, textW, 36, 10);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.13)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.font = `900 13px ${FONT_STACK}`;
      ctx.fillStyle = '#FDE047';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(`0${idx + 1}`, pad + 14, cursorY + 18);

      ctx.font = `600 ${isLandscape ? 14 : 16}px ${FONT_STACK}`;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(item, pad + 44, cursorY + 18, textW - 58);
      cursorY += 42;
    });
  }

  // Bottom closing signature
  const footY = h - pad - 18;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(pad, footY - 18);
  ctx.lineTo(pad + textW, footY - 18);
  ctx.stroke();

  const closingText = config.cta?.trim() || 'Cộng đồng Giáo viên GDTC · Chia sẻ cùng đồng nghiệp nhé!';
  ctx.font = `700 ${isLandscape ? 15 : 17}px ${FONT_STACK}`;
  ctx.fillStyle = '#FDE68A';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(closingText, pad, footY + 4, textW);
}

// ============================================================================
// STYLE 2: POSITIVE ENERGY — Bright sunlit magazine layout, joyful classroom/field
// ============================================================================
function renderPositiveEnergyPoster(
  ctx: CanvasRenderingContext2D,
  dims: { w: number; h: number },
  config: MarketingPosterConfig,
  theme: (typeof POSTER_THEME_META)[PosterThemeId],
  photo: HTMLImageElement | null,
  focalY: number
) {
  const { w, h } = dims;
  const isLandscape = config.aspectRatio === '16:9';
  const isSquare = config.aspectRatio === '1:1';
  const pad = isLandscape ? 46 : 54;

  // Bright warm sunlight canvas (completely opposite of dark SaaS card!)
  const bgGrad = ctx.createLinearGradient(0, 0, w, h);
  bgGrad.addColorStop(0, '#FFFDF7');
  bgGrad.addColorStop(0.55, theme.lightCanvas);
  bgGrad.addColorStop(1, '#FEF3C7');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, w, h);

  // Soft sunlit abstract arcs in background
  ctx.save();
  ctx.fillStyle = 'rgba(251, 191, 36, 0.16)';
  ctx.beginPath();
  ctx.arc(w * 0.94, h * 0.08, Math.min(w, h) * 0.26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(16, 185, 129, 0.10)';
  ctx.beginPath();
  ctx.arc(w * 0.06, h * 0.92, Math.min(w, h) * 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const accentPrimary = theme.accent === '#FACC15' || theme.accent === '#FBBF24' ? '#D97706' : theme.accent;
  const inkDark = theme.inkDark;
  const inkMuted = theme.inkMuted;

  if (isLandscape) {
    // 16:9 Split Magazine: Left bright typography, Right sunlit framed photo
    const leftW = w * 0.48 - pad;
    const photoX = pad + leftW + 32;
    const photoW = w - photoX - pad;
    const photoH = h - pad * 2;

    // Right sunlit photo frame
    ctx.save();
    ctx.shadowColor = 'rgba(120, 53, 15, 0.18)';
    ctx.shadowBlur = 28;
    ctx.shadowOffsetY = 12;
    drawRoundedRect(ctx, photoX, pad, photoW, photoH, 24);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;

    drawRoundedRect(ctx, photoX + 10, pad + 10, photoW - 20, photoH - 20, 18);
    ctx.clip();
    if (photo) {
      drawCoverImage(ctx, photo, photoX + 10, pad + 10, photoW - 20, photoH - 20, focalY);
    }
    ctx.restore();

    // Left editorial text
    let y = pad + 8;
    ctx.font = `800 15px ${FONT_STACK}`;
    ctx.fillStyle = accentPrimary;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText((config.badge || 'NĂNG LƯỢNG SÂN TẬP · CÙNG HỌC CÙNG CHƠI').toUpperCase(), pad, y, leftW);
    y += 30;

    const headSize = config.headline.length > 42 ? 36 : 42;
    ctx.font = `900 ${headSize}px ${FONT_STACK}`;
    ctx.fillStyle = inkDark;
    const headLines = wrapTextLines(ctx, config.headline, leftW, 3);
    headLines.forEach((line) => {
      ctx.fillText(line, pad, y);
      y += headSize * 1.18;
    });

    drawRoundedRect(ctx, pad, y + 6, 84, 6, 3);
    ctx.fillStyle = accentPrimary;
    ctx.fill();
    y += 26;

    ctx.font = `600 18px ${FONT_STACK}`;
    ctx.fillStyle = inkMuted;
    const subLines = wrapTextLines(ctx, config.subheadline, leftW, 3);
    subLines.forEach((line) => {
      ctx.fillText(line, pad, y);
      y += 27;
    });

    const highlights = (config.highlights || []).filter((s) => s.trim()).slice(0, 3);
    y = Math.max(y + 18, 370);
    highlights.forEach((item, idx) => {
      if (y + 48 > h - pad - 56) return;
      drawRoundedRect(ctx, pad, y, leftW, 46, 12);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(217, 119, 6, 0.22)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.font = `900 15px ${FONT_STACK}`;
      ctx.fillStyle = accentPrimary;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(`0${idx + 1}.`, pad + 14, y + 23);

      ctx.font = `700 15px ${FONT_STACK}`;
      ctx.fillStyle = inkDark;
      ctx.fillText(item, pad + 48, y + 23, leftW - 60);
      y += 56;
    });

    // Bottom uplifting bar on left
    const barY = h - pad - 44;
    drawRoundedRect(ctx, pad, barY, leftW, 44, 12);
    ctx.fillStyle = accentPrimary;
    ctx.fill();
    ctx.font = `800 15px ${FONT_STACK}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      (config.cta || 'Mỗi tiết học khỏe mạnh là một ngày vui đến trường').toUpperCase(),
      pad + leftW / 2,
      barY + 22,
      leftW - 24
    );
    return;
  }

  // 4:5 Vertical & 1:1 Square Bright Sunlit Magazine Poster
  const contentW = w - pad * 2;

  // Top clean editorial header line
  ctx.font = `800 17px ${FONT_STACK}`;
  ctx.fillStyle = accentPrimary;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText((config.badge || 'NĂNG LƯỢNG SÂN TẬP · CÙNG HỌC CÙNG CHƠI').toUpperCase(), pad, pad);

  // Subtle decorative date/tag on right
  ctx.font = `700 15px ${FONT_STACK}`;
  ctx.fillStyle = inkMuted;
  ctx.textAlign = 'right';
  ctx.fillText('GIÁO DỤC THỂ CHẤT · NIỀM VUI ĐẾN TRƯỜNG', w - pad, pad + 2);

  // Large joyful photo card with crisp white mat border
  const photoY = pad + 36;
  const photoH = isSquare ? Math.round(h * 0.49) : Math.round(h * 0.50);
  ctx.save();
  ctx.shadowColor = 'rgba(120, 53, 15, 0.16)';
  ctx.shadowBlur = 28;
  ctx.shadowOffsetY = 12;
  drawRoundedRect(ctx, pad, photoY, contentW, photoH, 26);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;

  drawRoundedRect(ctx, pad + 10, photoY + 10, contentW - 20, photoH - 20, 20);
  ctx.clip();
  if (photo) {
    drawCoverImage(ctx, photo, pad + 10, photoY + 10, contentW - 20, photoH - 20, focalY);
  }
  ctx.restore();

  // Headline & inspiring message below photo
  let cursorY = photoY + photoH + (isSquare ? 24 : 30);
  const headSize = isSquare
    ? config.headline.length > 42
      ? 38
      : 44
    : config.headline.length > 42
      ? 42
      : 48;
  ctx.font = `900 ${headSize}px ${FONT_STACK}`;
  ctx.fillStyle = inkDark;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  const headLines = wrapTextLines(ctx, config.headline, contentW, 2);
  headLines.forEach((line) => {
    ctx.fillText(line, pad, cursorY);
    cursorY += headSize * 1.18;
  });

  drawRoundedRect(ctx, pad, cursorY + 6, 98, 6, 3);
  ctx.fillStyle = accentPrimary;
  ctx.fill();
  cursorY += 24;

  const subSize = isSquare ? 20 : 22;
  ctx.font = `600 ${subSize}px ${FONT_STACK}`;
  ctx.fillStyle = inkMuted;
  const subLines = wrapTextLines(ctx, config.subheadline, contentW, 2);
  subLines.forEach((line) => {
    ctx.fillText(line, pad, cursorY);
    cursorY += subSize * 1.4;
  });

  // Up to 2 clean highlight strips if room permits (keeps breathing space!)
  const footerH = isSquare ? 58 : 64;
  const footerY = h - pad - footerH;
  const highlights = (config.highlights || []).filter((s) => s.trim()).slice(0, isSquare ? 2 : 3);
  let hy = cursorY + 16;
  const stripH = isSquare ? 46 : 52;
  highlights.forEach((item, idx) => {
    if (hy + stripH > footerY - 14) return;
    drawRoundedRect(ctx, pad, hy, contentW, stripH, 14);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(217, 119, 6, 0.22)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.font = `900 17px ${FONT_STACK}`;
    ctx.fillStyle = accentPrimary;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`0${idx + 1}.`, pad + 18, hy + stripH / 2 + 1);

    ctx.font = `700 ${isSquare ? 18 : 19}px ${FONT_STACK}`;
    ctx.fillStyle = inkDark;
    ctx.fillText(item, pad + 58, hy + stripH / 2 + 1, contentW - 76);
    hy += stripH + 10;
  });

  // Uplifting sunlit bottom bar
  drawRoundedRect(ctx, pad, footerY, contentW, footerH, 16);
  ctx.fillStyle = accentPrimary;
  ctx.fill();
  ctx.font = `800 ${isSquare ? 18 : 20}px ${FONT_STACK}`;
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(
    (config.cta || 'MỖI TIẾT HỌC KHỎE MẠNH · MỘT NGÀY VUI ĐẾN TRƯỜNG').toUpperCase(),
    w / 2,
    footerY + footerH / 2 + 1,
    contentW - 36
  );
}

// ============================================================================
// STYLE 3: WARM QUOTE CARD — Intimate evening desk photo + warm ivory quote card
// ============================================================================
function renderWarmQuoteCardPoster(
  ctx: CanvasRenderingContext2D,
  dims: { w: number; h: number },
  config: MarketingPosterConfig,
  theme: (typeof POSTER_THEME_META)[PosterThemeId],
  photo: HTMLImageElement | null,
  focalY: number
) {
  const { w, h } = dims;
  const isLandscape = config.aspectRatio === '16:9';
  const isSquare = config.aspectRatio === '1:1';
  const pad = isLandscape ? 48 : 56;

  // Deep warm twilight background
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#1B1411');
  bg.addColorStop(0.55, '#332016');
  bg.addColorStop(1, '#141923');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle warm lamp glow
  const glow = ctx.createRadialGradient(w * 0.78, h * 0.22, 20, w * 0.78, h * 0.22, w * 0.58);
  glow.addColorStop(0, 'rgba(245, 158, 11, 0.24)');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  if (isLandscape) {
    // 16:9: Left documentary photo, Right warm ivory paper quote card
    const photoW = Math.round(w * 0.44);
    const photoH = h - pad * 2;
    ctx.save();
    drawRoundedRect(ctx, pad, pad, photoW, photoH, 22);
    ctx.clip();
    if (photo) {
      drawCoverImage(ctx, photo, pad, pad, photoW, photoH, focalY);
    }
    ctx.restore();
    drawRoundedRect(ctx, pad, pad, photoW, photoH, 22);
    ctx.strokeStyle = 'rgba(253, 224, 171, 0.35)';
    ctx.lineWidth = 2;
    ctx.stroke();

    const cardX = pad + photoW + 28;
    const cardW = w - cardX - pad;
    const cardH = h - pad * 2;
    drawRoundedRect(ctx, cardX, pad, cardW, cardH, 24);
    ctx.fillStyle = '#FDF8F1';
    ctx.fill();

    // Decorative quote mark
    ctx.font = `700 92px ${SERIF_STACK}`;
    ctx.fillStyle = 'rgba(180, 83, 9, 0.22)';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('“', cardX + 34, pad + 18);

    ctx.font = `800 14px ${FONT_STACK}`;
    ctx.fillStyle = '#B45309';
    ctx.fillText((config.badge || 'TÂM SỰ NGHỀ GIÁO · SẺ CHIA & ĐỒNG CẢM').toUpperCase(), cardX + 38, pad + 42, cardW - 76);

    let y = pad + 82;
    const headSize = config.headline.length > 42 ? 32 : 38;
    ctx.font = `900 ${headSize}px ${FONT_STACK}`;
    ctx.fillStyle = '#291D16';
    const headLines = wrapTextLines(ctx, config.headline, cardW - 76, 3);
    headLines.forEach((line) => {
      ctx.fillText(line, cardX + 38, y);
      y += headSize * 1.22;
    });

    drawRoundedRect(ctx, cardX + 38, y + 8, 72, 4, 2);
    ctx.fillStyle = '#D97706';
    ctx.fill();
    y += 28;

    ctx.font = `500 19px ${FONT_STACK}`;
    ctx.fillStyle = '#57463B';
    const subLines = wrapTextLines(ctx, config.subheadline, cardW - 76, 4);
    subLines.forEach((line) => {
      ctx.fillText(line, cardX + 38, y);
      y += 29;
    });

    const reflections = (config.highlights || []).filter((s) => s.trim()).slice(0, 2);
    y += 14;
    reflections.forEach((item) => {
      if (y + 36 > pad + cardH - 68) return;
      ctx.font = `600 16px ${FONT_STACK}`;
      ctx.fillStyle = '#78350F';
      ctx.fillText(`—  ${item}`, cardX + 38, y, cardW - 76);
      y += 30;
    });

    // Warm closing signature
    const sigY = pad + cardH - 42;
    ctx.strokeStyle = 'rgba(180, 83, 9, 0.22)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cardX + 38, sigY - 22);
    ctx.lineTo(cardX + cardW - 38, sigY - 22);
    ctx.stroke();

    ctx.font = `700 15px ${FONT_STACK}`;
    ctx.fillStyle = '#92400E';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      config.cta?.trim() || 'Gửi thầy cô một cái ôm thật ấm · Bạn không đơn độc',
      cardX + 38,
      sigY,
      cardW - 76
    );
    return;
  }

  // 4:5 & 1:1 Vertical/Square Warm Quote Poster
  const contentW = w - pad * 2;
  const photoH = isSquare ? Math.round(h * 0.43) : Math.round(h * 0.44);

  // Top atmospheric evening photo
  ctx.save();
  drawRoundedRect(ctx, pad, pad, contentW, photoH, 24);
  ctx.clip();
  if (photo) {
    drawCoverImage(ctx, photo, pad, pad, contentW, photoH, focalY);
  }
  const photoShade = ctx.createLinearGradient(0, pad + photoH * 0.55, 0, pad + photoH);
  photoShade.addColorStop(0, 'rgba(27, 20, 17, 0)');
  photoShade.addColorStop(1, 'rgba(27, 20, 17, 0.55)');
  ctx.fillStyle = photoShade;
  ctx.fillRect(pad, pad, contentW, photoH);
  ctx.restore();

  drawRoundedRect(ctx, pad, pad, contentW, photoH, 24);
  ctx.strokeStyle = 'rgba(253, 224, 171, 0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Warm parchment quote card overlapping cleanly below
  const cardY = pad + photoH - 28;
  const cardH = h - cardY - pad;
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
  ctx.shadowBlur = 28;
  ctx.shadowOffsetY = 10;
  drawRoundedRect(ctx, pad + 12, cardY, contentW - 24, cardH, 24);
  ctx.fillStyle = '#FDF8F1';
  ctx.fill();
  ctx.restore();

  const innerX = pad + 48;
  const innerW = contentW - 96;

  // Large refined serif quotation mark
  ctx.font = `700 108px ${SERIF_STACK}`;
  ctx.fillStyle = 'rgba(180, 83, 9, 0.18)';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'top';
  ctx.fillText('“', pad + contentW - 44, cardY + 12);

  let y = cardY + 36;
  ctx.font = `800 16px ${FONT_STACK}`;
  ctx.fillStyle = '#B45309';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText((config.badge || 'TÂM SỰ NGHỀ GIÁO · SẺ CHIA & ĐỒNG CẢM').toUpperCase(), innerX, y, innerW - 40);
  y += 34;

  const headSize = isSquare
    ? config.headline.length > 42
      ? 36
      : 42
    : config.headline.length > 42
      ? 40
      : 46;
  ctx.font = `900 ${headSize}px ${FONT_STACK}`;
  ctx.fillStyle = '#291D16';
  const headLines = wrapTextLines(ctx, config.headline, innerW, 3);
  headLines.forEach((line) => {
    ctx.fillText(line, innerX, y);
    y += headSize * 1.2;
  });

  drawRoundedRect(ctx, innerX, y + 6, 86, 5, 3);
  ctx.fillStyle = '#D97706';
  ctx.fill();
  y += 28;

  const subSize = isSquare ? 20 : 22;
  ctx.font = `500 ${subSize}px ${FONT_STACK}`;
  ctx.fillStyle = '#57463B';
  const subLines = wrapTextLines(ctx, config.subheadline, innerW, 3);
  subLines.forEach((line) => {
    ctx.fillText(line, innerX, y);
    y += subSize * 1.44;
  });

  const reflections = (config.highlights || []).filter((s) => s.trim()).slice(0, 2);
  const sigY = cardY + cardH - 42;
  y += 14;
  reflections.forEach((item) => {
    if (y + 34 > sigY - 28) return;
    ctx.font = `600 ${isSquare ? 18 : 19}px ${FONT_STACK}`;
    ctx.fillStyle = '#78350F';
    ctx.fillText(`—  ${item}`, innerX, y, innerW);
    y += 34;
  });

  // Gentle footer divider & comforting line
  ctx.strokeStyle = 'rgba(180, 83, 9, 0.22)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(innerX, sigY - 22);
  ctx.lineTo(innerX + innerW, sigY - 22);
  ctx.stroke();

  ctx.font = `700 ${isSquare ? 17 : 18}px ${FONT_STACK}`;
  ctx.fillStyle = '#92400E';
  ctx.textBaseline = 'middle';
  ctx.fillText(
    config.cta?.trim() || 'Gửi thầy cô một cái ôm thật ấm · Bạn không đơn độc',
    innerX,
    sigY,
    innerW
  );
}

// ============================================================================
// STYLE 4: AI EDU MODERN — Clean modern EdTech editorial layout + real photo
// ============================================================================
function renderAiEduModernPoster(
  ctx: CanvasRenderingContext2D,
  dims: { w: number; h: number },
  config: MarketingPosterConfig,
  theme: (typeof POSTER_THEME_META)[PosterThemeId],
  photo: HTMLImageElement | null,
  focalY: number
) {
  const { w, h } = dims;
  const isLandscape = config.aspectRatio === '16:9';
  const isSquare = config.aspectRatio === '1:1';
  const pad = isLandscape ? 48 : 56;

  // Clean bright studio canvas with subtle architectural grid
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#FFFFFF');
  bg.addColorStop(1, '#EFF6FF');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle architectural grid lines
  ctx.save();
  ctx.strokeStyle = 'rgba(37, 99, 235, 0.05)';
  ctx.lineWidth = 1;
  for (let gx = 0; gx < w; gx += 48) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, h);
    ctx.stroke();
  }
  for (let gy = 0; gy < h; gy += 48) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(w, gy);
    ctx.stroke();
  }
  ctx.restore();

  const accent = theme.accent === '#FACC15' || theme.accent === '#FBBF24' ? '#2563EB' : theme.accent;
  const highlights = (config.highlights || []).filter((s) => s.trim()).slice(0, 3);

  if (isLandscape) {
    const leftW = w * 0.54 - pad;
    const rightX = pad + leftW + 30;
    const rightW = w - rightX - pad;

    // Top kicker
    ctx.font = `800 15px ${FONT_STACK}`;
    ctx.fillStyle = accent;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText((config.badge || 'GIẢI PHÁP ỨNG DỤNG AI TRONG DẠY HỌC GDTC').toUpperCase(), pad, pad);

    let y = pad + 32;
    const headSize = config.headline.length > 44 ? 34 : 40;
    ctx.font = `900 ${headSize}px ${FONT_STACK}`;
    ctx.fillStyle = '#0F172A';
    const headLines = wrapTextLines(ctx, config.headline, leftW, 3);
    headLines.forEach((line) => {
      ctx.fillText(line, pad, y);
      y += headSize * 1.18;
    });

    y += 10;
    ctx.font = `500 18px ${FONT_STACK}`;
    ctx.fillStyle = '#475569';
    const subLines = wrapTextLines(ctx, config.subheadline, leftW, 2);
    subLines.forEach((line) => {
      ctx.fillText(line, pad, y);
      y += 26;
    });

    // 3 structured practical tip rows
    y = Math.max(y + 18, 324);
    highlights.forEach((item, idx) => {
      if (y + 52 > h - pad - 56) return;
      drawRoundedRect(ctx, pad, y, leftW, 52, 14);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      drawRoundedRect(ctx, pad + 12, y + 10, 32, 32, 9);
      ctx.fillStyle = accent;
      ctx.fill();
      ctx.font = `800 14px ${FONT_STACK}`;
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`0${idx + 1}`, pad + 28, y + 26);

      ctx.font = `700 15px ${FONT_STACK}`;
      ctx.fillStyle = '#0F172A';
      ctx.textAlign = 'left';
      ctx.fillText(item, pad + 56, y + 26, leftW - 70);
      y += 62;
    });

    // Right real classroom photo
    ctx.save();
    drawRoundedRect(ctx, rightX, pad, rightW, h - pad * 2 - 58, 22);
    ctx.clip();
    if (photo) {
      drawCoverImage(ctx, photo, rightX, pad, rightW, h - pad * 2 - 58, focalY);
    }
    ctx.restore();
    drawRoundedRect(ctx, rightX, pad, rightW, h - pad * 2 - 58, 22);
    ctx.strokeStyle = 'rgba(37, 99, 235, 0.20)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Full-width subtle modern footer bar
    const footY = h - pad - 44;
    drawRoundedRect(ctx, pad, footY, w - pad * 2, 44, 12);
    ctx.fillStyle = '#0F172A';
    ctx.fill();
    ctx.font = `700 15px ${FONT_STACK}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      (config.cta || 'Lưu lại để áp dụng ngay cho tuần dạy học nhẹ nhàng hơn').toUpperCase(),
      pad + 20,
      footY + 22,
      w - pad * 2 - 40
    );
    return;
  }

  // 4:5 & 1:1 Clean Modern EdTech Editorial
  const contentW = w - pad * 2;
  ctx.font = `800 17px ${FONT_STACK}`;
  ctx.fillStyle = accent;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText((config.badge || 'GIẢI PHÁP ỨNG DỤNG AI TRONG DẠY HỌC GDTC').toUpperCase(), pad, pad);

  let y = pad + 34;
  const headSize = isSquare
    ? config.headline.length > 42
      ? 40
      : 46
    : config.headline.length > 42
      ? 44
      : 50;
  ctx.font = `900 ${headSize}px ${FONT_STACK}`;
  ctx.fillStyle = '#0F172A';
  const headLines = wrapTextLines(ctx, config.headline, contentW, 2);
  headLines.forEach((line) => {
    ctx.fillText(line, pad, y);
    y += headSize * 1.18;
  });

  y += 8;
  const subSize = isSquare ? 20 : 22;
  ctx.font = `500 ${subSize}px ${FONT_STACK}`;
  ctx.fillStyle = '#475569';
  const subLines = wrapTextLines(ctx, config.subheadline, contentW, 2);
  subLines.forEach((line) => {
    ctx.fillText(line, pad, y);
    y += subSize * 1.4;
  });

  // Clean modern photo banner
  const photoY = y + 18;
  const footerH = isSquare ? 60 : 66;
  const footerY = h - pad - footerH;
  const itemH = isSquare ? 56 : 62;
  const itemGap = 12;
  const tipsH = highlights.length * itemH + Math.max(0, highlights.length - 1) * itemGap;
  const tipsTopY = footerY - 20 - tipsH;
  const photoH = Math.max(240, tipsTopY - photoY - 22);

  ctx.save();
  drawRoundedRect(ctx, pad, photoY, contentW, photoH, 22);
  ctx.clip();
  if (photo) {
    drawCoverImage(ctx, photo, pad, photoY, contentW, photoH, focalY);
  }
  ctx.restore();
  drawRoundedRect(ctx, pad, photoY, contentW, photoH, 22);
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 2;
  ctx.stroke();

  // 3 Clean crisp tip cards
  let ty = tipsTopY;
  highlights.forEach((item, idx) => {
    drawRoundedRect(ctx, pad, ty, contentW, itemH, 14);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    drawRoundedRect(ctx, pad + 14, ty + (itemH - 36) / 2, 36, 36, 10);
    ctx.fillStyle = accent;
    ctx.fill();
    ctx.font = `800 16px ${FONT_STACK}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`0${idx + 1}`, pad + 32, ty + itemH / 2 + 1);

    ctx.font = `700 ${isSquare ? 19 : 20}px ${FONT_STACK}`;
    ctx.fillStyle = '#0F172A';
    ctx.textAlign = 'left';
    ctx.fillText(item, pad + 64, ty + itemH / 2 + 1, contentW - 82);
    ty += itemH + itemGap;
  });

  // Clean modern dark footer
  drawRoundedRect(ctx, pad, footerY, contentW, footerH, 16);
  ctx.fillStyle = '#0F172A';
  ctx.fill();
  ctx.font = `800 ${isSquare ? 19 : 20}px ${FONT_STACK}`;
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(
    (config.cta || 'LƯU LẠI ĐỂ ÁP DỤNG NGAY CHO TUẦN DẠY HỌC NHẸ NHÀNG HƠN').toUpperCase(),
    w / 2,
    footerY + footerH / 2 + 1,
    contentW - 40
  );
}

// ============================================================================
// STYLE 5: APP SHOWCASE — Dedicated PE SmartPlan 2.0 UI & Access Tips Poster
// ============================================================================
function drawAppBackground(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  theme: (typeof POSTER_THEME_META)[PosterThemeId]
) {
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, theme.bgStart);
  grad.addColorStop(0.52, theme.bgMid);
  grad.addColorStop(1, theme.bgEnd);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  const radA = ctx.createRadialGradient(w * 0.85, h * 0.14, 10, w * 0.85, h * 0.14, w * 0.62);
  radA.addColorStop(0, theme.glowA);
  radA.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = radA;
  ctx.fillRect(0, 0, w, h);

  const radB = ctx.createRadialGradient(w * 0.12, h * 0.86, 10, w * 0.12, h * 0.86, w * 0.56);
  radB.addColorStop(0, theme.glowB);
  radB.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = radB;
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  ctx.globalAlpha = 0.06;
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.moveTo(w * 0.62, 0);
  ctx.lineTo(w * 0.78, 0);
  ctx.lineTo(w * 0.44, h);
  ctx.lineTo(w * 0.28, h);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.save();
  drawRoundedRect(ctx, 24, 24, w - 48, h - 48, 28);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

function drawVisualMockupCard(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  motif: PosterMotifId,
  theme: (typeof POSTER_THEME_META)[PosterThemeId],
  photoImg: HTMLImageElement | null,
  isCustomUpload: boolean
) {
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 14;
  drawRoundedRect(ctx, x, y, w, h, 24);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.62)';
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;

  drawRoundedRect(ctx, x, y, w, h, 24);
  ctx.strokeStyle = theme.cardBorder;
  ctx.lineWidth = 2;
  ctx.stroke();

  const topBarH = 38;
  ctx.save();
  drawRoundedRect(ctx, x, y, w, h, 24);
  ctx.clip();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.fillRect(x, y, w, topBarH);

  ['#FB7185', '#FBBF24', '#34D399'].forEach((col, i) => {
    ctx.beginPath();
    ctx.arc(x + 22 + i * 16, y + topBarH / 2, 5, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
  });

  ctx.font = `700 13px ${FONT_STACK}`;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  const windowLabel = isCustomUpload
    ? 'GIAO DIỆN THỰC TẾ · PE SMARTPLAN 2.0'
    : POSTER_MOTIF_LABELS[motif].replace(/^(Giao diện App|Ảnh):\s*/i, '').toUpperCase();
  ctx.fillText(windowLabel, x + w - 18, y + topBarH / 2);

  const innerX = x + 16;
  const innerY = y + topBarH + 14;
  const innerW = w - 32;
  const innerH = h - topBarH - 28;

  if (photoImg && (isCustomUpload || isSceneMotif(motif))) {
    drawRoundedRect(ctx, innerX, innerY, innerW, innerH, 14);
    ctx.save();
    ctx.clip();
    drawCoverImage(ctx, photoImg, innerX, innerY, innerW, innerH, 0.34);
    ctx.restore();
    ctx.restore();
    ctx.restore();
    return;
  }

  if (motif === 'lesson_table') {
    drawRoundedRect(ctx, innerX, innerY, innerW, innerH, 16);
    ctx.fillStyle = '#F8FAFC';
    ctx.fill();

    ctx.fillStyle = '#1E3A8A';
    drawRoundedRect(ctx, innerX + 16, innerY + 16, innerW - 32, 34, 8);
    ctx.fill();
    ctx.font = `800 14px ${FONT_STACK}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('KẾ HOẠCH BÀI DẠY GDTC · CHUẨN CV 2345 / 5512', innerX + 30, innerY + 33);

    const tblX = innerX + 16;
    const tblY = innerY + 62;
    const tblW = innerW - 32;
    const tblH = innerH - 110;
    const col1 = tblW * 0.24;
    const col2 = tblW * 0.44;
    const rowH = Math.max(28, tblH / 4);

    ctx.fillStyle = '#DBEAFE';
    ctx.fillRect(tblX, tblY, tblW, rowH * 0.85);
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(tblX, tblY, tblW, tblH);

    ctx.beginPath();
    ctx.moveTo(tblX + col1, tblY);
    ctx.lineTo(tblX + col1, tblY + tblH);
    ctx.moveTo(tblX + col1 + col2, tblY);
    ctx.lineTo(tblX + col1 + col2, tblY + tblH);
    ctx.stroke();

    ctx.font = `800 13px ${FONT_STACK}`;
    ctx.fillStyle = '#1E3A8A';
    ctx.fillText('KHỐI / TIẾT', tblX + 10, tblY + rowH * 0.44);
    ctx.fillText('NỘI DUNG (TỰ ĐỘNG GỘP Ô)', tblX + col1 + 10, tblY + rowH * 0.44);
    ctx.fillText('ĐỘI HÌNH & ĐỒ DÙNG', tblX + col1 + col2 + 10, tblY + rowH * 0.44);

    const r1Y = tblY + rowH * 0.85;
    const r2Y = r1Y + rowH;
    const r3Y = r2Y + rowH;
    ctx.fillStyle = 'rgba(16, 185, 129, 0.14)';
    ctx.fillRect(tblX + col1 + 1, r1Y + 1, col2 - 2, rowH * 2 - 2);

    ctx.beginPath();
    ctx.moveTo(tblX, r1Y);
    ctx.lineTo(tblX + tblW, r1Y);
    ctx.moveTo(tblX, r2Y);
    ctx.lineTo(tblX + col1, r2Y);
    ctx.moveTo(tblX + col1 + col2, r2Y);
    ctx.lineTo(tblX + tblW, r2Y);
    if (r3Y < tblY + tblH - 4) {
      ctx.moveTo(tblX, r3Y);
      ctx.lineTo(tblX + tblW, r3Y);
    }
    ctx.stroke();

    ctx.font = `700 13px ${FONT_STACK}`;
    ctx.fillStyle = '#334155';
    ctx.fillText('Lớp 3A · Tiết 31', tblX + 10, r1Y + rowH * 0.5);
    ctx.fillText('Lớp 3B · Tiết 32', tblX + 10, r2Y + rowH * 0.5);
    if (r3Y < tblY + tblH - 12) {
      ctx.fillText('Lớp 4A · Tiết 31', tblX + 10, r3Y + (tblY + tblH - r3Y) * 0.5);
    }

    ctx.font = `800 14px ${FONT_STACK}`;
    ctx.fillStyle = '#047857';
    ctx.fillText('✓ Gộp chung bài Khối 3 chuẩn mẫu', tblX + col1 + 12, r1Y + rowH * 0.92);
    ctx.font = `600 12px ${FONT_STACK}`;
    ctx.fillStyle = '#065F46';
    ctx.fillText('Xuất Word .docx không vỡ bảng', tblX + col1 + 12, r1Y + rowH * 1.32);

    ctx.fillStyle = '#1D4ED8';
    ctx.font = `700 12px ${FONT_STACK}`;
    ctx.fillText('4 hàng ngang', tblX + col1 + col2 + 10, r1Y + rowH * 0.5);
    ctx.fillText('Còi, cọc tiêu', tblX + col1 + col2 + 10, r2Y + rowH * 0.5);

    const pillY = innerY + innerH - 36;
    drawRoundedRect(ctx, innerX + 16, pillY, 150, 26, 8);
    ctx.fillStyle = '#059669';
    ctx.fill();
    ctx.font = `800 12px ${FONT_STACK}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.fillText('✓ XUẤT WORD .DOCX', innerX + 91, pillY + 13);

    drawRoundedRect(ctx, innerX + 178, pillY, 156, 26, 8);
    ctx.fillStyle = '#2563EB';
    ctx.fill();
    ctx.fillText('★ TỰ ĐỘNG GỘP BẢNG', innerX + 256, pillY + 13);
  } else if (motif === 'formation_diagram') {
    drawRoundedRect(ctx, innerX, innerY, innerW, innerH, 16);
    const courtGrad = ctx.createLinearGradient(innerX, innerY, innerX + innerW, innerY + innerH);
    courtGrad.addColorStop(0, '#065F46');
    courtGrad.addColorStop(1, '#047857');
    ctx.fillStyle = courtGrad;
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(innerX + 20, innerY + 20, innerW - 40, innerH - 40);

    const cx = innerX + innerW / 2;
    const cy = innerY + innerH / 2;
    ctx.beginPath();
    ctx.moveTo(cx, innerY + 20);
    ctx.lineTo(cx, innerY + innerH - 20);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, Math.min(innerW, innerH) * 0.19, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(innerX + 86, cy, 20, 0, Math.PI * 2);
    ctx.fillStyle = '#FACC15';
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.font = `900 14px ${FONT_STACK}`;
    ctx.fillStyle = '#0F172A';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('GV', innerX + 86, cy + 1);

    const startColX = innerX + innerW * 0.36;
    const endColX = innerX + innerW * 0.86;
    for (let r = 0; r < 4; r++) {
      const py = innerY + 52 + (r * (innerH - 104)) / 3;
      for (let c = 0; c < 6; c++) {
        const px = startColX + (c * (endColX - startColX)) / 5;
        ctx.beginPath();
        ctx.arc(px, py, 9, 0, Math.PI * 2);
        ctx.fillStyle = r % 2 === 0 ? '#38BDF8' : '#F8FAFC';
        ctx.fill();
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }

    drawRoundedRect(ctx, innerX + 26, innerY + innerH - 44, 240, 26, 8);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
    ctx.fill();
    ctx.font = `700 12px ${FONT_STACK}`;
    ctx.fillStyle = '#FDE047';
    ctx.textAlign = 'center';
    ctx.fillText('SƠ ĐỒ ĐỘI HÌNH TỰ ĐỘNG · SẮC NÉT', innerX + 146, innerY + innerH - 31);
  } else if (motif === 'rainy_day_tv') {
    drawRoundedRect(ctx, innerX + 10, innerY + 6, innerW - 20, innerH - 30, 18);
    ctx.fillStyle = '#0F172A';
    ctx.fill();
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.fillStyle = '#64748B';
    ctx.fillRect(innerX + innerW / 2 - 46, innerY + innerH - 22, 92, 10);
    ctx.fillRect(innerX + innerW / 2 - 74, innerY + innerH - 12, 148, 8);

    const sx = innerX + 28;
    const sy = innerY + 22;
    const sw = innerW - 56;
    const sh = innerH - 64;
    const screenGrad = ctx.createLinearGradient(sx, sy, sx + sw, sy + sh);
    screenGrad.addColorStop(0, '#1E3A8A');
    screenGrad.addColorStop(1, '#0F766E');
    drawRoundedRect(ctx, sx, sy, sw, sh, 10);
    ctx.fillStyle = screenGrad;
    ctx.fill();

    ctx.font = `800 14px ${FONT_STACK}`;
    ctx.fillStyle = '#FDE047';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('GIÁO VIÊN ẢO GDTC · DẠY NGÀY MƯA TRÊN LỚP', sx + 16, sy + 24);

    const gap = 12;
    const cardW = (sw - 32 - gap * 3) / 4;
    const cardH = sh - 62;
    const cardY = sy + 46;
    ['Nhịp 1', 'Nhịp 2', 'Nhịp 3', 'Nhịp 4'].forEach((lbl, idx) => {
      const cxCard = sx + 16 + idx * (cardW + gap);
      drawRoundedRect(ctx, cxCard, cardY, cardW, cardH, 10);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.fill();
      const midX = cxCard + cardW / 2;
      const midY = cardY + cardH * 0.44;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(midX, midY - 26, 9, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(midX, midY - 17);
      ctx.lineTo(midX, midY + 12);
      ctx.stroke();
      ctx.beginPath();
      if (idx === 0) {
        ctx.moveTo(midX - 20, midY - 6);
        ctx.lineTo(midX + 20, midY - 6);
      } else if (idx === 1) {
        ctx.moveTo(midX - 18, midY - 24);
        ctx.lineTo(midX, midY - 8);
        ctx.lineTo(midX + 18, midY - 24);
      } else if (idx === 2) {
        ctx.moveTo(midX - 18, midY + 2);
        ctx.lineTo(midX, midY - 8);
        ctx.lineTo(midX + 18, midY - 20);
      } else {
        ctx.moveTo(midX - 16, midY + 4);
        ctx.lineTo(midX, midY - 8);
        ctx.lineTo(midX + 16, midY + 4);
      }
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(midX, midY + 12);
      ctx.lineTo(midX - 14, midY + 34);
      ctx.moveTo(midX, midY + 12);
      ctx.lineTo(midX + 14, midY + 34);
      ctx.stroke();

      ctx.font = `700 12px ${FONT_STACK}`;
      ctx.fillStyle = '#E0F2FE';
      ctx.textAlign = 'center';
      ctx.fillText(lbl, midX, cardY + cardH - 14);
    });
  } else {
    drawRoundedRect(ctx, innerX, innerY, innerW, innerH, 16);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
    ctx.fill();

    ctx.font = `800 15px ${FONT_STACK}`;
    ctx.fillStyle = '#0F172A';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('SOẠN ĐỒNG LOẠT 5 KHỐI · 35 TUẦN HỌC', innerX + 20, innerY + 28);

    const grades = [
      { label: 'Khối 1', pct: 1.0, color: '#2563EB', note: 'Chuẩn CV 2345 · Đã gộp' },
      { label: 'Khối 2', pct: 0.96, color: '#0EA5E9', note: 'Chuẩn CV 2345 · Đã gộp' },
      { label: 'Khối 3', pct: 0.92, color: '#10B981', note: 'Có sơ đồ đội hình' },
      { label: 'Khối 4', pct: 0.88, color: '#8B5CF6', note: 'Xuất Word 1 chạm' },
      { label: 'Khối 5', pct: 0.95, color: '#F59E0B', note: 'Sẵn sàng in ấn' },
    ];
    const startY = innerY + 58;
    const rowGap = (innerH - 76) / grades.length;
    grades.forEach((g, idx) => {
      const gy = startY + idx * rowGap;
      ctx.font = `800 13px ${FONT_STACK}`;
      ctx.fillStyle = '#1E293B';
      ctx.textAlign = 'left';
      ctx.fillText(g.label, innerX + 20, gy + 12);

      const barX = innerX + 86;
      const barW = innerW - 258;
      drawRoundedRect(ctx, barX, gy + 4, Math.max(80, barW), 16, 8);
      ctx.fillStyle = '#E2E8F0';
      ctx.fill();
      drawRoundedRect(ctx, barX, gy + 4, Math.max(40, barW * g.pct), 16, 8);
      ctx.fillStyle = g.color;
      ctx.fill();

      ctx.font = `700 12px ${FONT_STACK}`;
      ctx.fillStyle = '#475569';
      ctx.textAlign = 'right';
      ctx.fillText(g.note, innerX + innerW - 20, gy + 12);
    });
  }

  ctx.restore();
  ctx.restore();
}

function renderAppShowcasePoster(
  ctx: CanvasRenderingContext2D,
  dims: { w: number; h: number },
  config: MarketingPosterConfig,
  theme: (typeof POSTER_THEME_META)[PosterThemeId],
  photo: HTMLImageElement | null,
  isCustomUpload: boolean
) {
  drawAppBackground(ctx, dims.w, dims.h, theme);

  const padX = config.aspectRatio === '16:9' ? 56 : 64;
  const padTop = config.aspectRatio === '16:9' ? 46 : 56;
  const brandName = (config.brandName || 'PE SMARTPLAN 2.0').toUpperCase();
  const websiteLabel = (config.websiteLabel || 'giaoan2018.vercel.app')
    .replace(/^https?:\/\//i, '')
    .replace(/\/+$/, '');
  const accentBtnBg = '#FACC15';
  const accentBtnInk = '#0F172A';

  drawRoundedRect(ctx, padX, padTop, 46, 46, 13);
  ctx.fillStyle = accentBtnBg;
  ctx.fill();

  ctx.save();
  ctx.strokeStyle = accentBtnInk;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(padX + 9, padTop + 24);
  ctx.lineTo(padX + 16, padTop + 24);
  ctx.lineTo(padX + 21, padTop + 13);
  ctx.lineTo(padX + 26, padTop + 34);
  ctx.lineTo(padX + 31, padTop + 21);
  ctx.lineTo(padX + 37, padTop + 21);
  ctx.stroke();
  ctx.restore();

  ctx.font = `900 22px ${FONT_STACK}`;
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(brandName, padX + 60, padTop + 16);

  ctx.font = `600 14px ${FONT_STACK}`;
  ctx.fillStyle = 'rgba(226, 232, 240, 0.85)';
  ctx.fillText('TRỢ LÝ GIÁO ÁN GIÁO DỤC THỂ CHẤT 2018', padX + 60, padTop + 38);

  const badgeText = (config.badge || 'MẸO DÙNG APP · PE SMARTPLAN 2.0').toUpperCase();
  ctx.font = `800 15px ${FONT_STACK}`;
  const badgeW = Math.min(dims.w * 0.48, ctx.measureText(badgeText).width + 36);
  const badgeX = dims.w - padX - badgeW;
  drawRoundedRect(ctx, badgeX, padTop + 4, badgeW, 38, 19);
  ctx.fillStyle = accentBtnBg;
  ctx.fill();
  ctx.fillStyle = accentBtnInk;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(badgeText, badgeX + badgeW / 2, padTop + 24, badgeW - 22);

  const highlights = (config.highlights || []).filter((h) => h.trim()).slice(0, 3);
  const ctaText = (config.cta || 'DÙNG THỬ MIỄN PHÍ · LINK Ở BÌNH LUẬN #1').toUpperCase();

  if (config.aspectRatio === '16:9') {
    const leftW = dims.w * 0.50 - padX;
    const rightX = padX + leftW + 34;
    const rightW = dims.w - rightX - padX;

    let headlineY = padTop + 86;
    const headFontSize = config.headline.length > 44 ? 38 : 44;
    ctx.font = `900 ${headFontSize}px ${FONT_STACK}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    const headLines = wrapTextLines(ctx, config.headline.toUpperCase(), leftW, 3);
    headLines.forEach((line) => {
      ctx.fillText(line, padX, headlineY);
      headlineY += headFontSize * 1.18;
    });

    drawRoundedRect(ctx, padX, headlineY + 6, 92, 6, 3);
    ctx.fillStyle = accentBtnBg;
    ctx.fill();
    headlineY += 24;

    ctx.font = `600 19px ${FONT_STACK}`;
    ctx.fillStyle = 'rgba(226, 232, 240, 0.92)';
    const subLines = wrapTextLines(ctx, config.subheadline, leftW, 2);
    subLines.forEach((line) => {
      ctx.fillText(line, padX, headlineY);
      headlineY += 28;
    });

    let cardY = Math.max(headlineY + 18, 340);
    const cardH = 54;
    highlights.forEach((item, idx) => {
      drawRoundedRect(ctx, padX, cardY, leftW, cardH, 14);
      ctx.fillStyle = theme.cardBg;
      ctx.fill();
      ctx.strokeStyle = theme.cardBorder;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      drawRoundedRect(ctx, padX + 12, cardY + 11, 32, 32, 9);
      ctx.fillStyle = accentBtnBg;
      ctx.fill();
      ctx.font = `900 15px ${FONT_STACK}`;
      ctx.fillStyle = accentBtnInk;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`0${idx + 1}`, padX + 28, cardY + 28);

      ctx.font = `700 16px ${FONT_STACK}`;
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'left';
      ctx.fillText(item, padX + 56, cardY + 28, leftW - 70);
      cardY += cardH + 12;
    });

    const mockY = padTop + 76;
    const mockH = dims.h - mockY - 122;
    drawVisualMockupCard(ctx, rightX, mockY, rightW, mockH, config.visualMotif, theme, photo, isCustomUpload);

    const footerY = dims.h - 92;
    drawRoundedRect(ctx, padX, footerY, dims.w - padX * 2, 54, 16);
    ctx.fillStyle = accentBtnBg;
    ctx.fill();
    ctx.font = `900 18px ${FONT_STACK}`;
    ctx.fillStyle = accentBtnInk;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`★  ${ctaText}`, padX + 22, footerY + 28, dims.w - padX * 2 - 260);
    ctx.font = `800 16px ${FONT_STACK}`;
    ctx.textAlign = 'right';
    ctx.fillText(websiteLabel, dims.w - padX - 22, footerY + 28);
    return;
  }

  const contentW = dims.w - padX * 2;
  const isSquare = config.aspectRatio === '1:1';
  let cursorY = padTop + (isSquare ? 82 : 96);

  const headFontSize = isSquare
    ? config.headline.length > 42
      ? 46
      : 54
    : config.headline.length > 42
      ? 48
      : 56;
  ctx.font = `900 ${headFontSize}px ${FONT_STACK}`;
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  const headLines = wrapTextLines(ctx, config.headline.toUpperCase(), contentW, 3);
  headLines.forEach((line) => {
    ctx.fillText(line, padX, cursorY);
    cursorY += headFontSize * 1.16;
  });

  drawRoundedRect(ctx, padX, cursorY + 8, 120, 7, 4);
  ctx.fillStyle = accentBtnBg;
  ctx.fill();
  cursorY += 28;

  const subSize = isSquare ? 22 : 24;
  ctx.font = `600 ${subSize}px ${FONT_STACK}`;
  ctx.fillStyle = 'rgba(226, 232, 240, 0.94)';
  const subLines = wrapTextLines(ctx, config.subheadline, contentW, 2);
  subLines.forEach((line) => {
    ctx.fillText(line, padX, cursorY);
    cursorY += subSize * 1.42;
  });

  cursorY += isSquare ? 18 : 24;

  const footerH = isSquare ? 68 : 74;
  const footerY = dims.h - padTop - footerH;
  const itemH = isSquare ? 62 : 68;
  const itemGap = isSquare ? 12 : 14;
  const highlightsBlockH = highlights.length * itemH + Math.max(0, highlights.length - 1) * itemGap;
  const highlightsTopY = footerY - 22 - highlightsBlockH;

  const mockupH = Math.max(230, highlightsTopY - cursorY - 22);
  drawVisualMockupCard(ctx, padX, cursorY, contentW, mockupH, config.visualMotif, theme, photo, isCustomUpload);

  let hy = highlightsTopY;
  highlights.forEach((item, idx) => {
    drawRoundedRect(ctx, padX, hy, contentW, itemH, 16);
    ctx.fillStyle = theme.cardBg;
    ctx.fill();
    ctx.strokeStyle = theme.cardBorder;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    drawRoundedRect(ctx, padX + 16, hy + (itemH - 38) / 2, 38, 38, 11);
    ctx.fillStyle = accentBtnBg;
    ctx.fill();
    ctx.font = `900 17px ${FONT_STACK}`;
    ctx.fillStyle = accentBtnInk;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`0${idx + 1}`, padX + 35, hy + itemH / 2 + 1);

    ctx.font = `700 ${isSquare ? 20 : 21}px ${FONT_STACK}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'left';
    ctx.fillText(item, padX + 68, hy + itemH / 2 + 1, contentW - 86);
    hy += itemH + itemGap;
  });

  drawRoundedRect(ctx, padX, footerY, contentW, footerH, 18);
  ctx.fillStyle = accentBtnBg;
  ctx.fill();

  ctx.font = `900 ${isSquare ? 21 : 22}px ${FONT_STACK}`;
  ctx.fillStyle = accentBtnInk;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`★  ${ctaText}`, padX + 26, footerY + footerH / 2 + 1, contentW - 290);

  const domPillW = 248;
  drawRoundedRect(ctx, dims.w - padX - domPillW - 12, footerY + 12, domPillW, footerH - 24, 12);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
  ctx.fill();
  ctx.font = `800 17px ${FONT_STACK}`;
  ctx.fillStyle = accentBtnInk;
  ctx.textAlign = 'center';
  ctx.fillText(websiteLabel, dims.w - padX - domPillW / 2 - 12, footerY + footerH / 2 + 1);
}

// ============================================================================
// STYLE 5: SPORTS IMPACT — High-energy Nike/ESPN kinetic editorial poster
// ============================================================================
function renderSportsImpactPoster(
  ctx: CanvasRenderingContext2D,
  dims: { w: number; h: number },
  config: MarketingPosterConfig,
  theme: (typeof POSTER_THEME_META)[PosterThemeId],
  photo: HTMLImageElement | null,
  focalY: number
) {
  const { w, h } = dims;
  const isLandscape = config.aspectRatio === '16:9';
  const isSquare = config.aspectRatio === '1:1';
  const pad = isLandscape ? 50 : 56;

  // Deep kinetic sports backdrop
  const bgGrad = ctx.createLinearGradient(0, 0, w, h);
  bgGrad.addColorStop(0, '#070B14');
  bgGrad.addColorStop(0.55, theme.bgStart);
  bgGrad.addColorStop(1, '#050810');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, w, h);

  // Full-bleed artwork with dramatic spotlight mask
  if (photo) {
    ctx.save();
    drawCoverImage(ctx, photo, 0, 0, w, h, focalY);
    ctx.restore();
  }

  // Kinetic diagonal overlay panel for hyper-crisp legibility
  const electricAccent =
    theme.accent === '#EA580C'
      ? '#FB923C'
      : theme.accent === '#059669'
        ? '#34D399'
        : theme.accent === '#2563EB'
          ? '#38BDF8'
          : '#FACC15';

  if (isLandscape) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(w * 0.62, 0);
    ctx.lineTo(w * 0.50, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    const panelGrad = ctx.createLinearGradient(0, 0, w * 0.62, h);
    panelGrad.addColorStop(0, 'rgba(7, 11, 20, 0.94)');
    panelGrad.addColorStop(1, 'rgba(15, 23, 42, 0.86)');
    ctx.fillStyle = panelGrad;
    ctx.fill();

    // Electric diagonal kinetic slash
    ctx.strokeStyle = electricAccent;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(w * 0.62, 0);
    ctx.lineTo(w * 0.50, h);
    ctx.stroke();
    ctx.restore();
  } else {
    const scrim = ctx.createLinearGradient(0, h * 0.32, 0, h);
    scrim.addColorStop(0, 'rgba(7, 11, 20, 0)');
    scrim.addColorStop(0.32, 'rgba(7, 11, 20, 0.62)');
    scrim.addColorStop(0.64, 'rgba(7, 11, 20, 0.92)');
    scrim.addColorStop(1, 'rgba(7, 11, 20, 0.98)');
    ctx.fillStyle = scrim;
    ctx.fillRect(0, h * 0.30, w, h * 0.70);

    // Subtle slanted top & bottom athletic speed bars
    ctx.save();
    ctx.fillStyle = electricAccent;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(w * 0.42, 0);
    ctx.lineTo(w * 0.37, 14);
    ctx.lineTo(0, 14);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  const textW = isLandscape ? w * 0.46 : w - pad * 2;
  const badgeText = (config.badge || 'NĂNG LƯỢNG THỂ THAO · GDTC').toUpperCase();

  // Slanted athletic tag
  ctx.font = `900 ${isLandscape ? 14 : 15}px ${FONT_STACK}`;
  const tagW = Math.min(textW, ctx.measureText(badgeText).width + 36);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(pad + 8, pad);
  ctx.lineTo(pad + tagW + 8, pad);
  ctx.lineTo(pad + tagW, pad + 34);
  ctx.lineTo(pad, pad + 34);
  ctx.closePath();
  ctx.fillStyle = electricAccent;
  ctx.fill();
  ctx.fillStyle = '#0F172A';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(badgeText, pad + 18, pad + 18, tagW - 22);
  ctx.restore();

  const highlights = (config.highlights || []).filter((s) => s.trim()).slice(0, isLandscape ? 2 : 3);
  const headSize = isLandscape
    ? config.headline.length > 38
      ? 40
      : 48
    : isSquare
      ? config.headline.length > 38
        ? 46
        : 54
      : config.headline.length > 38
        ? 50
        : 58;
  ctx.font = `900 ${headSize}px ${FONT_STACK}`;
  const headLines = wrapTextLines(ctx, config.headline.toUpperCase(), textW, 3);

  const subSize = isLandscape ? 18 : 21;
  ctx.font = `500 ${subSize}px ${FONT_STACK}`;
  const subLines = wrapTextLines(ctx, config.subheadline, textW, 2);

  const totalH =
    headLines.length * headSize * 1.12 +
    24 +
    subLines.length * subSize * 1.38 +
    (highlights.length > 0 ? highlights.length * 46 + 18 : 0) +
    64;

  let y = isLandscape ? Math.max(pad + 58, (h - totalH) * 0.56) : h - pad - totalH;

  // Giant bold uppercase sports headline
  ctx.save();
  ctx.font = `900 ${headSize}px ${FONT_STACK}`;
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 14;
  headLines.forEach((line, i) => {
    ctx.fillStyle = i === headLines.length - 1 && headLines.length > 1 ? electricAccent : '#FFFFFF';
    ctx.fillText(line, pad, y);
    y += headSize * 1.12;
  });
  ctx.restore();

  // Kinetic triple speed ticks
  ctx.fillStyle = electricAccent;
  ctx.fillRect(pad, y + 6, 86, 6);
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.fillRect(pad + 96, y + 6, 26, 6);
  ctx.fillRect(pad + 130, y + 6, 12, 6);
  y += 24;

  ctx.font = `500 ${subSize}px ${FONT_STACK}`;
  ctx.fillStyle = 'rgba(226, 232, 240, 0.94)';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  subLines.forEach((line) => {
    ctx.fillText(line, pad, y);
    y += subSize * 1.38;
  });

  if (highlights.length > 0) {
    y += 14;
    highlights.forEach((item, idx) => {
      if (y + 42 > h - pad - 60) return;
      drawRoundedRect(ctx, pad, y, textW, 40, 10);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.10)';
      ctx.fill();
      ctx.fillStyle = electricAccent;
      ctx.fillRect(pad, y + 6, 5, 28);

      ctx.font = `900 14px ${FONT_STACK}`;
      ctx.fillStyle = electricAccent;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(`0${idx + 1}`, pad + 18, y + 20);

      ctx.font = `700 ${isLandscape ? 15 : 17}px ${FONT_STACK}`;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(item, pad + 48, y + 20, textW - 60);
      y += 46;
    });
  }

  // Heroic bottom CTA strip
  const ctaY = h - pad - 50;
  drawRoundedRect(ctx, pad, ctaY, textW, 48, 12);
  ctx.fillStyle = electricAccent;
  ctx.fill();
  ctx.font = `900 ${isLandscape ? 15 : 17}px ${FONT_STACK}`;
  ctx.fillStyle = '#0F172A';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(
    (config.cta || 'BỨT PHÁ NĂNG LƯỢNG · TRUYỀN LỬA ĐAM MÊ VẬN ĐỘNG').toUpperCase(),
    pad + textW / 2,
    ctaY + 25,
    textW - 28
  );
}

// ============================================================================
// STYLE 6: EDITORIAL GALLERY POSTER — Swiss museum print mat + centered fine art
// ============================================================================
function renderEditorialPoster(
  ctx: CanvasRenderingContext2D,
  dims: { w: number; h: number },
  config: MarketingPosterConfig,
  theme: (typeof POSTER_THEME_META)[PosterThemeId],
  photo: HTMLImageElement | null,
  focalY: number
) {
  const { w, h } = dims;
  const isLandscape = config.aspectRatio === '16:9';
  const isSquare = config.aspectRatio === '1:1';
  const pad = isLandscape ? 44 : 52;

  // Warm fine-art paper mat canvas
  const matBg =
    theme.lightCanvas === '#F8FAFC'
      ? '#F6F4EE'
      : theme.lightCanvas === '#F1F5F9'
        ? '#F4F1EA'
        : theme.lightCanvas;
  ctx.fillStyle = matBg;
  ctx.fillRect(0, 0, w, h);

  // Refined double museum border
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.14)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(20, 20, w - 40, h - 40);

  const inkDark = theme.inkDark || '#18181B';
  const inkMuted = theme.inkMuted || '#52525B';
  const accent =
    theme.accent === '#FACC15' || theme.accent === '#FBBF24' ? '#B45309' : theme.accent;

  // Top Swiss metadata header bar
  ctx.font = `800 14px ${FONT_STACK}`;
  ctx.fillStyle = accent;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText((config.badge || 'GÓC NHÌN GIÁO DỤC THỂ CHẤT').toUpperCase(), pad, pad + 8, w * 0.56);

  ctx.font = `700 13px ${FONT_STACK}`;
  ctx.fillStyle = inkMuted;
  ctx.textAlign = 'right';
  ctx.fillText((config.brandName || 'BỘ SƯU TẬP SÁNG TẠO').toUpperCase(), w - pad, pad + 8);

  ctx.strokeStyle = 'rgba(15, 23, 42, 0.18)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(pad, pad + 26);
  ctx.lineTo(w - pad, pad + 26);
  ctx.stroke();

  const highlights = (config.highlights || []).filter((s) => s.trim()).slice(0, isLandscape ? 3 : 2);

  if (isLandscape) {
    const artW = Math.round((w - pad * 2) * 0.48);
    const artY = pad + 44;
    const artH = h - artY - pad;

    // Gallery-framed artwork on left
    ctx.save();
    ctx.shadowColor = 'rgba(15, 23, 42, 0.16)';
    ctx.shadowBlur = 26;
    ctx.shadowOffsetY = 10;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(pad, artY, artW, artH);
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;

    ctx.beginPath();
    ctx.rect(pad + 12, artY + 12, artW - 24, artH - 24);
    ctx.clip();
    if (photo) {
      drawCoverImage(ctx, photo, pad + 12, artY + 12, artW - 24, artH - 24, focalY);
    }
    ctx.restore();

    // Right Swiss editorial typography
    const colX = pad + artW + 36;
    const colW = w - colX - pad;
    let y = artY + 10;
    const headSize = config.headline.length > 42 ? 36 : 42;
    ctx.font = `900 ${headSize}px ${FONT_STACK}`;
    ctx.fillStyle = inkDark;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    const headLines = wrapTextLines(ctx, config.headline, colW, 3);
    headLines.forEach((line) => {
      ctx.fillText(line, colX, y);
      y += headSize * 1.16;
    });

    ctx.fillStyle = accent;
    ctx.fillRect(colX, y + 8, 72, 4);
    y += 28;

    ctx.font = `500 18px ${FONT_STACK}`;
    ctx.fillStyle = inkMuted;
    const subLines = wrapTextLines(ctx, config.subheadline, colW, 3);
    subLines.forEach((line) => {
      ctx.fillText(line, colX, y);
      y += 27;
    });

    y += 16;
    highlights.forEach((item, idx) => {
      if (y + 38 > h - pad - 54) return;
      ctx.font = `900 14px ${FONT_STACK}`;
      ctx.fillStyle = accent;
      ctx.fillText(`0${idx + 1}`, colX, y + 4);
      ctx.font = `600 15px ${FONT_STACK}`;
      ctx.fillStyle = inkDark;
      ctx.fillText(item, colX + 32, y + 4, colW - 34);
      y += 34;
    });

    // Crisp bottom signature line
    const footY = h - pad - 14;
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.18)';
    ctx.beginPath();
    ctx.moveTo(colX, footY - 18);
    ctx.lineTo(w - pad, footY - 18);
    ctx.stroke();
    ctx.font = `800 14px ${FONT_STACK}`;
    ctx.fillStyle = accent;
    ctx.textBaseline = 'middle';
    ctx.fillText(
      (config.cta || 'Gửi tặng quý thầy cô luôn tận tâm trên sân tập').toUpperCase(),
      colX,
      footY,
      colW
    );
    return;
  }

  // 4:5 & 1:1 Gallery Print Poster
  const contentW = w - pad * 2;
  const artY = pad + 44;
  const artH = isSquare ? Math.round(h * 0.50) : Math.round(h * 0.52);

  // Framed art print with museum white mat
  ctx.save();
  ctx.shadowColor = 'rgba(15, 23, 42, 0.16)';
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 12;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(pad, artY, contentW, artH);
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;

  ctx.beginPath();
  ctx.rect(pad + 14, artY + 14, contentW - 28, artH - 28);
  ctx.clip();
  if (photo) {
    drawCoverImage(ctx, photo, pad + 14, artY + 14, contentW - 28, artH - 28, focalY);
  }
  ctx.restore();

  // Headline + subheadline below artwork
  let y = artY + artH + (isSquare ? 28 : 34);
  const headSize = isSquare
    ? config.headline.length > 42
      ? 38
      : 44
    : config.headline.length > 42
      ? 42
      : 48;
  ctx.font = `900 ${headSize}px ${FONT_STACK}`;
  ctx.fillStyle = inkDark;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  const headLines = wrapTextLines(ctx, config.headline, contentW, 2);
  headLines.forEach((line) => {
    ctx.fillText(line, pad, y);
    y += headSize * 1.16;
  });

  ctx.fillStyle = accent;
  ctx.fillRect(pad, y + 8, 86, 5);
  y += 26;

  const subSize = isSquare ? 19 : 21;
  ctx.font = `500 ${subSize}px ${FONT_STACK}`;
  ctx.fillStyle = inkMuted;
  const subLines = wrapTextLines(ctx, config.subheadline, contentW, 2);
  subLines.forEach((line) => {
    ctx.fillText(line, pad, y);
    y += subSize * 1.42;
  });

  const footY = h - pad - 16;
  if (highlights.length > 0 && y + 44 < footY - 34) {
    y += 12;
    highlights.forEach((item, idx) => {
      if (y + 34 > footY - 28) return;
      ctx.font = `900 15px ${FONT_STACK}`;
      ctx.fillStyle = accent;
      ctx.fillText(`0${idx + 1}.`, pad, y);
      ctx.font = `600 ${isSquare ? 17 : 18}px ${FONT_STACK}`;
      ctx.fillStyle = inkDark;
      ctx.fillText(item, pad + 38, y, contentW - 42);
      y += 34;
    });
  }

  ctx.strokeStyle = 'rgba(15, 23, 42, 0.18)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(pad, footY - 20);
  ctx.lineTo(w - pad, footY - 20);
  ctx.stroke();

  ctx.font = `800 ${isSquare ? 15 : 16}px ${FONT_STACK}`;
  ctx.fillStyle = accent;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(
    (config.cta || 'Gửi tặng quý thầy cô luôn tận tâm trên sân tập').toUpperCase(),
    pad,
    footY + 2,
    contentW
  );
}

export async function renderMarketingPosterDataUrl(config: MarketingPosterConfig): Promise<string> {
  if (typeof document === 'undefined') return '';
  try {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }
  } catch {}

  const dims =
    config.aspectRatio === '16:9'
      ? { w: 1280, h: 720 }
      : config.aspectRatio === '1:1'
        ? { w: 1200, h: 1200 }
        : { w: 1080, h: 1350 };

  const canvas = document.createElement('canvas');
  canvas.width = dims.w;
  canvas.height = dims.h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const layoutStyle: PosterLayoutStyleId =
    config.layoutStyle && config.layoutStyle in POSTER_LAYOUT_STYLE_META
      ? config.layoutStyle
      : 'story_editorial';

  const theme =
    POSTER_THEME_META[config.theme] ||
    POSTER_THEME_META[POSTER_LAYOUT_STYLE_META[layoutStyle].defaultTheme];

  const isCustomUpload = Boolean(config.customImageDataUrl);
  let photoSrc = config.customImageDataUrl || '';
  let focalY = 0.35;

  if (!photoSrc) {
    if (isSceneMotif(config.visualMotif)) {
      photoSrc = POSTER_SCENE_ASSETS[config.visualMotif].src;
      focalY = POSTER_SCENE_ASSETS[config.visualMotif].focalY;
    } else if (layoutStyle !== 'app_showcase') {
      const fallbackScene = getFallbackSceneForStyle(layoutStyle);
      photoSrc = POSTER_SCENE_ASSETS[fallbackScene].src;
      focalY = POSTER_SCENE_ASSETS[fallbackScene].focalY;
    }
  }

  const photo = photoSrc ? await loadImageElement(photoSrc) : null;

  if (layoutStyle === 'story_editorial') {
    renderStoryEditorialPoster(ctx, dims, config, theme, photo, focalY);
  } else if (layoutStyle === 'positive_energy') {
    renderPositiveEnergyPoster(ctx, dims, config, theme, photo, focalY);
  } else if (layoutStyle === 'warm_quote_card') {
    renderWarmQuoteCardPoster(ctx, dims, config, theme, photo, focalY);
  } else if (layoutStyle === 'ai_edu_modern') {
    renderAiEduModernPoster(ctx, dims, config, theme, photo, focalY);
  } else if (layoutStyle === 'sports_impact') {
    renderSportsImpactPoster(ctx, dims, config, theme, photo, focalY);
  } else if (layoutStyle === 'editorial_poster') {
    renderEditorialPoster(ctx, dims, config, theme, photo, focalY);
  } else {
    renderAppShowcasePoster(ctx, dims, config, theme, photo, isCustomUpload);
  }

  if (layoutStyle !== 'app_showcase' || isCustomUpload) {
    return canvas.toDataURL('image/jpeg', 0.92);
  }
  const pngUrl = canvas.toDataURL('image/png');
  if (pngUrl.length > 4_800_000) {
    return canvas.toDataURL('image/jpeg', 0.92);
  }
  return pngUrl;
}

export function derivePosterDraftFromContent(params: {
  title: string;
  topic: string;
  fanpageContent: string;
  week: number;
  educationLevel: string;
  goal?: string;
}): Omit<MarketingPosterConfig, 'aspectRatio'> {
  const levelTag =
    params.educationLevel === 'thcs'
      ? 'THCS'
      : params.educationLevel === 'thpt'
        ? 'THPT'
        : params.educationLevel === 'all'
          ? 'GDTC 3 CẤP'
          : 'TIỂU HỌC';

  const rawHeadline = (params.title || params.topic || 'NHỮNG GIỜ HỌC ĐẦY NĂNG LƯỢNG TRÊN SÂN TẬP').trim();
  const headline = rawHeadline.length > 58 ? `${rawHeadline.slice(0, 56).trim()}…` : rawHeadline;

  const contentLines = params.fanpageContent
    .split(/\n+/)
    .map((l) => l.replace(/^[\s\-•🔹✅⭐👉📌🔸✨💬☀️🌟🔥💡🎯]+/, '').trim())
    .filter((l) => l.length >= 16 && l.length <= 150 && !l.startsWith('#'));

  const goalLower = (params.goal || '').toLowerCase();
  const titleTopicLower = `${params.title} ${params.topic}`.toLowerCase();
  const textLower = `${goalLower} ${titleTopicLower} ${params.fanpageContent}`.toLowerCase();

  const isStoryPillar =
    goalLower === 'ke_chuyen_nghe' ||
    goalLower === 'hoi_tham_tuong_tac' ||
    /\[kể chuyện nghề|\[hỏi thăm|kể chuyện nghề|chuyện nghề gdtc|kỷ niệm sân trường|nắng gió sân trường|buổi sáng đứng giữa sân/.test(
      titleTopicLower
    );

  const isEmpathyFatigue =
    goalLower === 'kho_khan_met_moi' ||
    /\[đồng cảm|mệt mỏi|vất vả|áp lực|thức khuya|khản tiếng|còng lưng|nỗi lòng|khó khăn|đồng cảm|chạnh lòng|thu nhập|kinh doanh|tâm huyết/.test(
      titleTopicLower
    ) ||
    (!isStoryPillar &&
      /mệt mỏi|vất vả|áp lực|thức khuya|khản tiếng|còng lưng|nỗi lòng|chạnh lòng/.test(textLower));

  const isSportsAction =
    /chạy tiếp sức|hội khỏe|thi đấu|bóng đá|bóng chuyền|cầu lông|bật nhảy|thể lực|bứt phá|sân vận động/.test(
      titleTopicLower
    );

  const isPositiveEnergy =
    goalLower === 'tich_cuc_truyen_cam_hung' ||
    /\[tích cực|năng lượng tích cực|cùng học cùng chơi|trò chơi khởi động|hào hứng|truyền lửa|nụ cười|sáng sớm|nắng vàng/.test(
      titleTopicLower
    ) ||
    (!isStoryPillar &&
      /năng lượng tích cực|cùng học cùng chơi|trò chơi khởi động|hào hứng|truyền lửa/.test(textLower));

  const isRainyTopic = /trời mưa|ngày mưa|trong lớp|nhà đa năng/.test(textLower);

  const isCostOrAiSolution =
    goalLower === 'giai_phap_ai' ||
    goalLower === 'giai_phap_ngay_mua' ||
    goalLower === 'gioi_thieu_tinh_nang' ||
    goalLower === 'tang_giao_an_tuan' ||
    /chi phí|so sánh|bài toán|trọn gói|ứng dụng ai|trí tuệ nhân tạo|giải pháp ai|công nghệ dạy học|giáo viên ảo|pe smartplan|smartplan|tặng mẫu|soạn giáo án/.test(
      titleTopicLower
    );

  // 1) Cost comparison / AI Solution / Value Infographic (NEVER forces boring app_showcase UI tables!)
  if (isCostOrAiSolution) {
    const highlights = contentLines.slice(0, 3).map((l) => (l.length > 56 ? `${l.slice(0, 54).trim()}…` : l));
    return {
      layoutStyle: 'ai_edu_modern',
      badge: isRainyTopic
        ? 'GIẢI PHÁP DẠY HỌC NGÀY MƯA'
        : /chi phí|so sánh|trọn gói/.test(titleTopicLower)
          ? 'GÓC NHÌN CHI PHÍ & HIỆU QUẢ'
          : `GIẢI PHÁP SÁNG TẠO · ${levelTag}`,
      headline,
      subheadline:
        contentLines[0]?.slice(0, 102) ||
        'Tối ưu thời gian và chi phí soạn bài để thầy cô dành trọn năng lượng cho học sinh trên sân tập.',
      highlights:
        highlights.length >= 2
          ? highlights
          : [
              'Tích hợp trọn bộ công cụ soạn giáo án, sơ đồ & học liệu',
              'Tiết kiệm hàng giờ mỗi tuần, giảm hẳn áp lực sổ sách',
              'Dễ dùng, đồng bộ chuẩn chương trình GDPT 2018',
            ],
      cta: 'LƯU LẠI ĐỂ THAM KHẢO & CHIA SẺ CÙNG ĐỒNG NGHIỆP',
      theme: 'tech_indigo',
      visualMotif: isRainyTopic ? 'rainy_classroom' : 'ai_classroom',
    };
  }

  // 2) High-energy Sports Impact Poster
  if (isSportsAction) {
    const highlights = contentLines.slice(1, 3).map((l) => (l.length > 56 ? `${l.slice(0, 54).trim()}…` : l));
    return {
      layoutStyle: 'sports_impact',
      badge: `THỂ THAO HỌC ĐƯỜNG · ${levelTag}`,
      headline,
      subheadline:
        contentLines[0]?.slice(0, 102) ||
        'Bứt phá năng lượng, khơi dậy tinh thần đồng đội và đam mê vận động trong từng giờ học.',
      highlights:
        highlights.length > 0
          ? highlights
          : ['Kỹ thuật chuẩn xác · An toàn & hào hứng', 'Lan tỏa tinh thần thể thao tích cực cho học trò'],
      cta: 'BỨT PHÁ NĂNG LƯỢNG · TRUYỀN LỬA ĐAM MÊ VẬN ĐỘNG',
      theme: 'energy_orange',
      visualMotif: 'play_together',
    };
  }

  // 3) Warm Quote Card for empathy / career reflections / income & passion
  if (isEmpathyFatigue && goalLower !== 'tich_cuc_truyen_cam_hung') {
    const subheadline =
      contentLines[0]?.slice(0, 108) ||
      'Đằng sau tiếng còi vang trên sân là bao tâm huyết thầm lặng dành cho từng thế hệ học trò.';
    const highlights = contentLines.slice(1, 3).map((l) => (l.length > 56 ? `${l.slice(0, 54).trim()}…` : l));
    return {
      layoutStyle: 'warm_quote_card',
      badge: 'TÂM SỰ NGHỀ GIÁO · SẺ CHIA & ĐỒNG HÀNH',
      headline,
      subheadline,
      highlights:
        highlights.length > 0
          ? highlights
          : ['Giữ vững ngọn lửa nghề và sự chủ động trong cuộc sống', 'Chia sẻ để tiếp thêm động lực cho đồng nghiệp'],
      cta: 'Chúc quý thầy cô nhiều sức khỏe & vững bước với nghề',
      theme: 'warm_twilight',
      visualMotif: 'evening_desk',
    };
  }

  // 4) Positive Energy Sunlit Magazine Layout
  if (isPositiveEnergy) {
    const highlights = contentLines.slice(1, 3).map((l) => (l.length > 56 ? `${l.slice(0, 54).trim()}…` : l));
    return {
      layoutStyle: 'positive_energy',
      badge: 'NĂNG LƯỢNG SÂN TẬP · CÙNG HỌC CÙNG CHƠI',
      headline,
      subheadline:
        contentLines[0]?.slice(0, 102) ||
        'Nắng vàng sân tập, tiếng cười giòn tan và niềm vui vận động làm nên tiết học đáng nhớ.',
      highlights:
        highlights.length > 0
          ? highlights
          : [
              'Khởi động hào hứng giúp cả lớp bật năng lượng ngay 5 phút đầu',
              'Thầy cô cùng chơi, học trò thêm gắn kết và yêu vận động',
            ],
      cta: 'MỖI TIẾT HỌC KHỎE MẠNH · MỘT NGÀY VUI ĐẾN TRƯỜNG',
      theme: 'energy_orange',
      visualMotif: isRainyTopic ? 'rainy_classroom' : 'play_together',
    };
  }

  // 5) Default: Cinematic Magazine Cover
  return {
    layoutStyle: 'story_editorial',
    badge: `CHUYỆN NGHỀ GIÁO VIÊN GDTC · ${levelTag}`,
    headline,
    subheadline:
      contentLines[0]?.slice(0, 108) ||
      'Dưới nắng vàng sân tập, mỗi nụ cười và bước chạy khỏe khoắn của học trò là niềm hạnh phúc lớn nhất của người thầy.',
    highlights:
      contentLines.slice(1, 3).map((l) => (l.length > 56 ? `${l.slice(0, 54).trim()}…` : l)),
    cta: 'Chia sẻ kỷ niệm sân tập đáng nhớ của thầy cô ở bình luận nhé!',
    theme: 'golden_sunlight',
    visualMotif: isRainyTopic ? 'rainy_classroom' : 'sunny_playground',
  };
}
