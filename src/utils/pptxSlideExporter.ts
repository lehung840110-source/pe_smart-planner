/**
 * Native Interactive .PPTX Exporter (PowerPoint & Google Slides Compatible)
 * Uses pptxgenjs (16:9 LAYOUT_WIDE) with native slide-to-slide hyperlinks (zero VBA macros)
 * so clickable Quiz A-B-C-D answers and 6-Box Mystery Movement Challenges work seamlessly
 * in both Microsoft PowerPoint and Google Slides.
 */

import type PptxGenJS from 'pptxgenjs';
import { ClassroomSlideDeck } from '../data/interactiveSlideBuilder';
import { LEVEL_VISUAL_THEMES, rasterizeImageUrlToPngDataUri } from './slideVisualGenerator';

function h(color: string): string {
  return String(color || '0F172A').replace(/^#/, '').toUpperCase();
}

function sanitizeFileName(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '')
    .slice(0, 64);
}

export async function exportClassroomDeckToPptx(deck: ClassroomSlideDeck): Promise<string> {
  const pptxMod = await import('pptxgenjs');
  const PptxGenJSCtor = pptxMod.default;
  const pptx = new PptxGenJSCtor();
  pptx.layout = 'LAYOUT_WIDE'; // 13.333 x 7.5 inches
  pptx.author = deck.teacherName || 'PE SmartPlan 2.0';
  pptx.subject = `${deck.gradeLabel} - ${deck.lessonTitle}`;
  pptx.title = `${deck.lessonTitle} (${deck.gradeLabel} - Tuần ${deck.week})`;

  const theme = LEVEL_VISUAL_THEMES[deck.level];
  const isPrimary = deck.level === 'primary';
  const isThpt = deck.level === 'thpt';

  const bgHex = h(theme.canvasBg);
  const accentHex = h(theme.accentHex);
  const accentSoftHex = h(theme.accentSoftHex);
  const secondaryHex = h(theme.secondaryHex);
  const darkHex = h(theme.darkSurfaceHex);
  const inkHex = h(theme.inkHex);
  const mutedHex = h(theme.mutedInkHex);

  // Rasterize all visual URLs into crisp PNGs in parallel so PowerPoint & Google Slides never show broken SVGs
  const [coverPng, warmupPng, demoPng, q1Png, q2Png, gamePng, cooldownPng] = await Promise.all([
    rasterizeImageUrlToPngDataUri(deck.coverImageUrl, 960, 600),
    rasterizeImageUrlToPngDataUri(deck.warmupImageUrl, 960, 600),
    rasterizeImageUrlToPngDataUri(deck.demoImageUrl, 960, 600),
    rasterizeImageUrlToPngDataUri(deck.quizItems[0]?.imageUrl || deck.demoImageUrl, 960, 600),
    rasterizeImageUrlToPngDataUri(deck.quizItems[1]?.imageUrl || deck.warmupImageUrl, 960, 600),
    rasterizeImageUrlToPngDataUri(deck.activeGameImageUrl, 960, 600),
    rasterizeImageUrlToPngDataUri(deck.cooldownImageUrl, 960, 600),
  ]);

  const addTopBar = (slide: PptxGenJS.Slide, title: string, stepLabel: string, darkBg = false) => {
    slide.background = { color: darkBg ? darkHex : bgHex };
    // Clean header divider strip
    slide.addShape(pptx.ShapeType.rect, {
      x: 0,
      y: 0,
      w: 13.333,
      h: 0.92,
      fill: { color: darkBg ? '1E293B' : 'FFFFFF' },
      line: { color: darkBg ? '334155' : 'E2E8F0', pt: 0.75 },
    });
    slide.addText(title, {
      x: 0.55,
      y: 0.14,
      w: 9.2,
      h: 0.64,
      fontSize: isPrimary ? 24 : 21,
      bold: true,
      color: darkBg ? 'FFFFFF' : inkHex,
      fontFace: 'Arial',
      valign: 'middle',
    });
    slide.addText(stepLabel, {
      x: 9.85,
      y: 0.18,
      w: 2.95,
      h: 0.56,
      fontSize: 12,
      bold: true,
      color: darkBg ? '94A3B8' : accentHex,
      fontFace: 'Arial',
      align: 'right',
      valign: 'middle',
    });
  };

  // =========================================================================
  // SLIDE 1: COVER (Tailored by Level)
  // =========================================================================
  {
    const s1 = pptx.addSlide();
    s1.background = { color: isThpt ? darkHex : bgHex };

    // Left content area (proportion calibrated to level)
    const leftW = isPrimary ? 5.6 : isThpt ? 6.6 : 6.0;
    s1.addText(`${theme.label.toUpperCase()}  ·  ${deck.gradeLabel.toUpperCase()}  ·  TUẦN ${deck.week} (${deck.periodLabel})`, {
      x: 0.65,
      y: 0.95,
      w: leftW,
      h: 0.45,
      fontSize: 12,
      bold: true,
      color: isThpt ? '34D399' : accentHex,
      fontFace: 'Arial',
    });

    s1.addText(deck.lessonTitle, {
      x: 0.65,
      y: 1.55,
      w: leftW,
      h: 2.1,
      fontSize: isPrimary ? 34 : isThpt ? 29 : 31,
      bold: true,
      color: isThpt ? 'FFFFFF' : inkHex,
      fontFace: 'Arial',
      valign: 'top',
    });

    s1.addText(deck.coverTagline, {
      x: 0.65,
      y: 3.75,
      w: leftW,
      h: 0.95,
      fontSize: isPrimary ? 18 : 15,
      color: isThpt ? 'CBD5E1' : mutedHex,
      fontFace: 'Arial',
      valign: 'top',
    });

    // Interactive Start Button (links to Slide 2)
    s1.addText('BẮT ĐẦU GIỜ HỌC  →', {
      x: 0.65,
      y: 4.95,
      w: 3.6,
      h: 0.72,
      fontSize: 16,
      bold: true,
      color: 'FFFFFF',
      fontFace: 'Arial',
      align: 'center',
      valign: 'middle',
      fill: { color: isPrimary ? secondaryHex : accentHex },
      shape: pptx.ShapeType.roundRect,
      rectRadius: 0.14,
      hyperlink: { slide: 2 },
    });

    s1.addText(`${deck.schoolName}  ·  GV: ${deck.teacherName}  ·  ${deck.dateRange}`, {
      x: 0.65,
      y: 6.55,
      w: 11.8,
      h: 0.45,
      fontSize: 12,
      color: isThpt ? '94A3B8' : mutedHex,
      fontFace: 'Arial',
    });

    // Right Hero Visual Frame
    const imgX = leftW + 0.95;
    const imgW = 13.333 - imgX - 0.55;
    s1.addShape(pptx.ShapeType.roundRect, {
      x: imgX,
      y: 0.95,
      w: imgW,
      h: 5.15,
      fill: { color: 'FFFFFF' },
      line: { color: isThpt ? '334155' : 'CBD5E1', pt: 1.5 },
      rectRadius: 0.16,
    });
    if (coverPng) {
      s1.addImage({
        data: coverPng,
        x: imgX + 0.16,
        y: 1.11,
        w: imgW - 0.32,
        h: 4.83,
        sizing: { type: 'contain', w: imgW - 0.32, h: 4.83 },
      });
    }
  }

  // =========================================================================
  // SLIDE 2: WARM-UP & STUDENT MISSION
  // =========================================================================
  {
    const s2 = pptx.addSlide();
    addTopBar(s2, deck.warmupTitle, `Hoạt động 1 · Khởi động`);

    const imgW = isPrimary ? 6.8 : isThpt ? 5.2 : 6.0;
    s2.addShape(pptx.ShapeType.roundRect, {
      x: 0.55,
      y: 1.2,
      w: imgW,
      h: 5.75,
      fill: { color: 'FFFFFF' },
      line: { color: 'E2E8F0', pt: 1.2 },
      rectRadius: 0.14,
    });
    if (warmupPng) {
      s2.addImage({
        data: warmupPng,
        x: 0.72,
        y: 1.38,
        w: imgW - 0.34,
        h: 5.38,
        sizing: { type: 'contain', w: imgW - 0.34, h: 5.38 },
      });
    }

    const rightX = 0.55 + imgW + 0.35;
    const rightW = 13.333 - rightX - 0.55;

    // Warmup steps card
    s2.addShape(pptx.ShapeType.roundRect, {
      x: rightX,
      y: 1.2,
      w: rightW,
      h: 2.85,
      fill: { color: 'FFFFFF' },
      line: { color: 'E2E8F0', pt: 1.2 },
      rectRadius: 0.14,
    });
    s2.addText(isPrimary ? 'NHỊP KHỞI ĐỘNG NHANH' : 'TRÌNH TỰ KHỞI ĐỘNG', {
      x: rightX + 0.25,
      y: 1.36,
      w: rightW - 0.5,
      h: 0.4,
      fontSize: 13,
      bold: true,
      color: secondaryHex,
      fontFace: 'Arial',
    });
    deck.warmupSteps.slice(0, 3).forEach((step, idx) => {
      s2.addText(`${idx + 1}.  ${step}`, {
        x: rightX + 0.25,
        y: 1.85 + idx * 0.68,
        w: rightW - 0.5,
        h: 0.62,
        fontSize: isPrimary ? 16 : 14,
        bold: isPrimary,
        color: inkHex,
        fontFace: 'Arial',
        valign: 'top',
      });
    });

    // Student Goals card
    s2.addShape(pptx.ShapeType.roundRect, {
      x: rightX,
      y: 4.25,
      w: rightW,
      h: 2.7,
      fill: { color: accentSoftHex },
      line: { color: accentHex, pt: 1 },
      rectRadius: 0.14,
    });
    s2.addText(isPrimary ? 'MỤC TIÊU HÔM NAY CỦA CHÚNG MÌNH' : 'MỤC TIÊU CHINH PHỤC TIẾT HỌC', {
      x: rightX + 0.25,
      y: 4.4,
      w: rightW - 0.5,
      h: 0.4,
      fontSize: 13,
      bold: true,
      color: accentHex,
      fontFace: 'Arial',
    });
    deck.studentGoals.slice(0, 3).forEach((goal, idx) => {
      s2.addText(`✓  ${goal}`, {
        x: rightX + 0.25,
        y: 4.86 + idx * 0.64,
        w: rightW - 0.5,
        h: 0.6,
        fontSize: isPrimary ? 15 : 13.5,
        color: inkHex,
        fontFace: 'Arial',
        valign: 'top',
      });
    });
  }

  // =========================================================================
  // SLIDE 3: CORE VISUAL DEMO (Strict Level Kênh Hình / Kênh Chữ Ratio!)
  // =========================================================================
  {
    const s3 = pptx.addSlide();
    addTopBar(s3, deck.demoTitle, `${theme.visualRatioLabel}`);

    // Primary: 68% Image / 32% Short Cues; THCS: 55% / 45%; THPT: 42% / 58%
    const visualW = isPrimary ? 7.65 : isThpt ? 5.15 : 6.45;
    const textX = 0.55 + visualW + 0.35;
    const textW = 13.333 - textX - 0.55;

    s3.addShape(pptx.ShapeType.roundRect, {
      x: 0.55,
      y: 1.18,
      w: visualW,
      h: 5.8,
      fill: { color: 'FFFFFF' },
      line: { color: 'CBD5E1', pt: 1.4 },
      rectRadius: 0.16,
    });
    if (demoPng) {
      s3.addImage({
        data: demoPng,
        x: 0.72,
        y: 1.34,
        w: visualW - 0.34,
        h: 4.95,
        sizing: { type: 'contain', w: visualW - 0.34, h: 4.95 },
      });
    }
    s3.addText(deck.demoImageCaption, {
      x: 0.72,
      y: 6.38,
      w: visualW - 0.34,
      h: 0.48,
      fontSize: isPrimary ? 15 : 13,
      bold: true,
      color: mutedHex,
      fontFace: 'Arial',
      align: 'center',
      valign: 'middle',
    });

    // Right side cues
    const cues = deck.demoKeyCues.slice(0, isPrimary ? 3 : 4);
    const cueH = isPrimary ? 1.25 : 1.02;
    cues.forEach((cue, idx) => {
      const cy = 1.18 + idx * (cueH + 0.14);
      s3.addShape(pptx.ShapeType.roundRect, {
        x: textX,
        y: cy,
        w: textW,
        h: cueH,
        fill: { color: 'FFFFFF' },
        line: { color: 'E2E8F0', pt: 1.2 },
        rectRadius: 0.12,
      });
      s3.addText(`${idx + 1}`, {
        x: textX + 0.16,
        y: cy + (cueH - 0.52) / 2,
        w: 0.52,
        h: 0.52,
        fontSize: 16,
        bold: true,
        color: 'FFFFFF',
        fontFace: 'Arial',
        align: 'center',
        valign: 'middle',
        fill: { color: accentHex },
        shape: pptx.ShapeType.ellipse,
      });
      s3.addText(cue, {
        x: textX + 0.82,
        y: cy + 0.08,
        w: textW - 0.98,
        h: cueH - 0.16,
        fontSize: isPrimary ? 17 : isThpt ? 13.5 : 14.5,
        bold: isPrimary,
        color: inkHex,
        fontFace: 'Arial',
        valign: 'middle',
      });
    });

    // Common mistake / Safety callout at bottom right
    const noteY = 1.18 + cues.length * (cueH + 0.14) + 0.06;
    const noteH = Math.max(1.0, 6.98 - noteY);
    s3.addShape(pptx.ShapeType.roundRect, {
      x: textX,
      y: noteY,
      w: textW,
      h: noteH,
      fill: { color: 'FEF3C7' },
      line: { color: 'F59E0B', pt: 1.2 },
      rectRadius: 0.12,
    });
    s3.addText(deck.commonMistakeNote, {
      x: textX + 0.2,
      y: noteY + 0.08,
      w: textW - 0.4,
      h: noteH - 0.16,
      fontSize: isPrimary ? 14 : 12.5,
      bold: true,
      color: '92400E',
      fontFace: 'Arial',
      valign: 'middle',
    });
  }

  // =========================================================================
  // SLIDES 4 & 5: INTERACTIVE CLICKABLE QUIZ (Links to Feedback Slides 15–18)
  // =========================================================================
  const quizConfigs = [
    { item: deck.quizItems[0], png: q1Png, qNum: 1, rightSlide: 15, wrongSlide: 16 },
    { item: deck.quizItems[1], png: q2Png, qNum: 2, rightSlide: 17, wrongSlide: 18 },
  ];

  const optionColors: Record<'A' | 'B' | 'C' | 'D', string> = {
    A: '0284C7',
    B: '16A34A',
    C: 'EA580C',
    D: '4F46E5',
  };

  quizConfigs.forEach(({ item, png, qNum, rightSlide, wrongSlide }) => {
    const sq = pptx.addSlide();
    addTopBar(
      sq,
      isPrimary
        ? `Mắt Tinh Đoán Đúng · Câu ${qNum}`
        : isThpt
          ? `Trọng Tài & Chiến Thuật Gia · Câu ${qNum}`
          : `Bắt Lỗi Kĩ Thuật · Câu ${qNum}`,
      `Bấm trực tiếp vào đáp án A / B / C / D`
    );

    if (!item) return;

    // Question Banner
    sq.addShape(pptx.ShapeType.roundRect, {
      x: 0.55,
      y: 1.12,
      w: 12.23,
      h: 0.96,
      fill: { color: darkHex },
      rectRadius: 0.12,
    });
    sq.addText(item.question, {
      x: 0.8,
      y: 1.18,
      w: 11.73,
      h: 0.84,
      fontSize: isPrimary ? 19 : 17,
      bold: true,
      color: 'FFFFFF',
      fontFace: 'Arial',
      valign: 'middle',
    });

    // Left Visual
    const imgW = isPrimary ? 5.2 : 4.6;
    sq.addShape(pptx.ShapeType.roundRect, {
      x: 0.55,
      y: 2.28,
      w: imgW,
      h: 4.72,
      fill: { color: 'FFFFFF' },
      line: { color: 'CBD5E1', pt: 1.2 },
      rectRadius: 0.14,
    });
    if (png) {
      sq.addImage({
        data: png,
        x: 0.72,
        y: 2.44,
        w: imgW - 0.34,
        h: 3.95,
        sizing: { type: 'contain', w: imgW - 0.34, h: 3.95 },
      });
    }
    sq.addText(item.imageCaption, {
      x: 0.72,
      y: 6.46,
      w: imgW - 0.34,
      h: 0.42,
      fontSize: 12,
      bold: true,
      color: mutedHex,
      fontFace: 'Arial',
      align: 'center',
      valign: 'middle',
    });

    // Right 4 Clickable Answer Cards (Native Hyperlinks!)
    const optX = 0.55 + imgW + 0.35;
    const optW = 13.333 - optX - 0.55;
    item.options.forEach((opt, idx) => {
      const targetSlide = opt.letter === item.correctLetter ? rightSlide : wrongSlide;
      const oy = 2.28 + idx * 1.22;
      sq.addText(`${opt.letter}.   ${opt.text}`, {
        x: optX,
        y: oy,
        w: optW,
        h: 1.04,
        fontSize: isPrimary ? 16 : 14.5,
        bold: true,
        color: 'FFFFFF',
        fontFace: 'Arial',
        valign: 'middle',
        align: 'left',
        margin: [6, 14, 6, 16],
        fill: { color: optionColors[opt.letter] },
        shape: pptx.ShapeType.roundRect,
        rectRadius: 0.14,
        hyperlink: { slide: targetSlide },
      });
    });
  });

  // =========================================================================
  // SLIDE 6: 6-BOX MYSTERY CHALLENGE HUB (Links to Slides 7..12)
  // =========================================================================
  {
    const s6 = pptx.addSlide();
    addTopBar(s6, deck.mysteryGameTitle, `Chọn 1 ô số để mở thử thách`);

    s6.addText(deck.mysteryGameSubtitle, {
      x: 0.55,
      y: 1.08,
      w: 12.23,
      h: 0.48,
      fontSize: isPrimary ? 17 : 15,
      bold: true,
      color: mutedHex,
      fontFace: 'Arial',
      align: 'center',
      valign: 'middle',
    });

    const boxPalette = ['0284C7', 'EA580C', '16A34A', '4F46E5', 'D97706', '0D9488'];
    deck.mysteryBoxes.slice(0, 6).forEach((box, idx) => {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const bx = 0.65 + col * 4.12;
      const by = 1.72 + row * 2.38;
      const targetSlide = 7 + idx;

      s6.addText(`Ô SỐ ${box.boxNumber}\n${box.tag}\n(+${box.points} điểm · ${box.durationSec}s)`, {
        x: bx,
        y: by,
        w: 3.82,
        h: 2.12,
        fontSize: isPrimary ? 21 : 18,
        bold: true,
        color: 'FFFFFF',
        fontFace: 'Arial',
        align: 'center',
        valign: 'middle',
        fill: { color: boxPalette[idx % boxPalette.length] },
        shape: pptx.ShapeType.roundRect,
        rectRadius: 0.18,
        hyperlink: { slide: targetSlide },
      });
    });

    // Skip/Continue button to Slide 13
    s6.addText('TIẾP TỤC: LUẬT CHƠI TRÒ CHƠI VẬN ĐỘNG  →', {
      x: 4.05,
      y: 6.55,
      w: 5.23,
      h: 0.62,
      fontSize: 14,
      bold: true,
      color: 'FFFFFF',
      fontFace: 'Arial',
      align: 'center',
      valign: 'middle',
      fill: { color: darkHex },
      shape: pptx.ShapeType.roundRect,
      rectRadius: 0.12,
      hyperlink: { slide: 13 },
    });
  }

  // =========================================================================
  // SLIDES 7..12: 6 MYSTERY CHALLENGE DETAIL SLIDES (Back button -> Slide 6)
  // =========================================================================
  deck.mysteryBoxes.slice(0, 6).forEach((box, idx) => {
    const sb = pptx.addSlide();
    addTopBar(sb, `Thử Thách Ô Số ${box.boxNumber} · ${box.tag}`, `Thời gian: ${box.durationSec} giây · +${box.points} điểm`);

    sb.addShape(pptx.ShapeType.roundRect, {
      x: 1.0,
      y: 1.45,
      w: 11.33,
      h: 3.45,
      fill: { color: 'FFFFFF' },
      line: { color: accentHex, pt: 2 },
      rectRadius: 0.18,
    });

    sb.addText(`NHIỆM VỤ Ô SỐ ${box.boxNumber}`, {
      x: 1.35,
      y: 1.7,
      w: 10.63,
      h: 0.45,
      fontSize: 15,
      bold: true,
      color: secondaryHex,
      fontFace: 'Arial',
      align: 'center',
    });

    sb.addText(box.prompt, {
      x: 1.35,
      y: 2.25,
      w: 10.63,
      h: 2.35,
      fontSize: isPrimary ? 26 : 22,
      bold: true,
      color: inkHex,
      fontFace: 'Arial',
      align: 'center',
      valign: 'middle',
    });

    // Hint box
    sb.addShape(pptx.ShapeType.roundRect, {
      x: 1.0,
      y: 5.12,
      w: 11.33,
      h: 0.92,
      fill: { color: 'FEF3C7' },
      line: { color: 'F59E0B', pt: 1.2 },
      rectRadius: 0.12,
    });
    sb.addText(`Gợi ý cho cả tổ: ${box.hint}`, {
      x: 1.25,
      y: 5.2,
      w: 10.83,
      h: 0.76,
      fontSize: 15,
      bold: true,
      color: '92400E',
      fontFace: 'Arial',
      align: 'center',
      valign: 'middle',
    });

    // Back to Hub Button (Slide 6)
    sb.addText('←  QUAY LẠI BẢNG 6 Ô', {
      x: 4.55,
      y: 6.32,
      w: 4.23,
      h: 0.72,
      fontSize: 16,
      bold: true,
      color: 'FFFFFF',
      fontFace: 'Arial',
      align: 'center',
      valign: 'middle',
      fill: { color: accentHex },
      shape: pptx.ShapeType.roundRect,
      rectRadius: 0.14,
      hyperlink: { slide: 6 },
    });
    void idx;
  });

  // =========================================================================
  // SLIDE 13: ACTIVE MOVEMENT GAME / GROUP PRACTICE
  // =========================================================================
  {
    const s13 = pptx.addSlide();
    addTopBar(s13, deck.activeGameTitle, 'Hoạt động Thực hành & Trò chơi');

    const imgW = isPrimary ? 7.0 : 6.1;
    s13.addShape(pptx.ShapeType.roundRect, {
      x: 0.55,
      y: 1.2,
      w: imgW,
      h: 5.75,
      fill: { color: 'FFFFFF' },
      line: { color: 'CBD5E1', pt: 1.2 },
      rectRadius: 0.14,
    });
    if (gamePng) {
      s13.addImage({
        data: gamePng,
        x: 0.72,
        y: 1.38,
        w: imgW - 0.34,
        h: 5.38,
        sizing: { type: 'contain', w: imgW - 0.34, h: 5.38 },
      });
    }

    const rx = 0.55 + imgW + 0.35;
    const rw = 13.333 - rx - 0.55;
    s13.addText('CÁCH CHƠI & LUẬT THI ĐUA', {
      x: rx,
      y: 1.24,
      w: rw,
      h: 0.46,
      fontSize: 15,
      bold: true,
      color: secondaryHex,
      fontFace: 'Arial',
    });

    deck.activeGameRules.slice(0, 3).forEach((rule, idx) => {
      const ry = 1.82 + idx * 1.7;
      s13.addShape(pptx.ShapeType.roundRect, {
        x: rx,
        y: ry,
        w: rw,
        h: 1.5,
        fill: { color: 'FFFFFF' },
        line: { color: 'E2E8F0', pt: 1.2 },
        rectRadius: 0.14,
      });
      s13.addText(`Bước ${idx + 1}`, {
        x: rx + 0.22,
        y: ry + 0.14,
        w: rw - 0.44,
        h: 0.34,
        fontSize: 13,
        bold: true,
        color: accentHex,
        fontFace: 'Arial',
      });
      s13.addText(rule, {
        x: rx + 0.22,
        y: ry + 0.5,
        w: rw - 0.44,
        h: 0.9,
        fontSize: isPrimary ? 16 : 14,
        color: inkHex,
        fontFace: 'Arial',
        valign: 'top',
      });
    });
  }

  // =========================================================================
  // SLIDE 14: COOL-DOWN & PRAISE WRAP-UP
  // =========================================================================
  {
    const s14 = pptx.addSlide();
    addTopBar(s14, 'Thả Lỏng – Hồi Tĩnh & Tuyên Dương Cuối Giờ', `${deck.gradeLabel} · Tuần ${deck.week}`);

    s14.addShape(pptx.ShapeType.roundRect, {
      x: 0.55,
      y: 1.2,
      w: 6.4,
      h: 4.5,
      fill: { color: 'FFFFFF' },
      line: { color: 'A7F3D0', pt: 1.4 },
      rectRadius: 0.16,
    });
    if (cooldownPng) {
      s14.addImage({
        data: cooldownPng,
        x: 0.72,
        y: 1.36,
        w: 6.06,
        h: 4.18,
        sizing: { type: 'contain', w: 6.06, h: 4.18 },
      });
    }

    deck.cooldownSteps.slice(0, 3).forEach((step, idx) => {
      const sy = 1.2 + idx * 1.54;
      s14.addShape(pptx.ShapeType.roundRect, {
        x: 7.25,
        y: sy,
        w: 5.53,
        h: 1.36,
        fill: { color: 'FFFFFF' },
        line: { color: 'E2E8F0', pt: 1.2 },
        rectRadius: 0.14,
      });
      s14.addText(`${idx + 1}.  ${step}`, {
        x: 7.48,
        y: sy + 0.12,
        w: 5.08,
        h: 1.12,
        fontSize: isPrimary ? 16 : 14.5,
        bold: isPrimary,
        color: inkHex,
        fontFace: 'Arial',
        valign: 'middle',
      });
    });

    // Closing celebration banner
    s14.addShape(pptx.ShapeType.roundRect, {
      x: 0.55,
      y: 5.95,
      w: 12.23,
      h: 1.05,
      fill: { color: '059669' },
      rectRadius: 0.16,
    });
    s14.addText(deck.closingMessage, {
      x: 0.85,
      y: 6.03,
      w: 11.63,
      h: 0.88,
      fontSize: isPrimary ? 20 : 17,
      bold: true,
      color: 'FFFFFF',
      fontFace: 'Arial',
      align: 'center',
      valign: 'middle',
    });
  }

  // =========================================================================
  // SLIDES 15..18: INTERACTIVE FEEDBACK SLIDES FOR QUIZ 1 & QUIZ 2
  // =========================================================================
  const addFeedbackSlide = (opts: {
    isCorrect: boolean;
    qNum: number;
    explanation: string;
    btnLabel: string;
    targetSlide: number;
  }) => {
    const sf = pptx.addSlide();
    sf.background = { color: opts.isCorrect ? 'ECFDF5' : 'FEF2F2' };

    sf.addShape(pptx.ShapeType.roundRect, {
      x: 1.2,
      y: 1.15,
      w: 10.93,
      h: 4.5,
      fill: { color: 'FFFFFF' },
      line: { color: opts.isCorrect ? '10B981' : 'F59E0B', pt: 2.5 },
      rectRadius: 0.22,
    });

    sf.addText(
      opts.isCorrect
        ? isPrimary
          ? 'TUYỆT VỜI! CON CHỌN CHÍNH XÁC RỒI!'
          : 'CHÍNH XÁC! CÂU TRẢ LỜI RẤT XUẤT SẮC!'
        : isPrimary
          ? 'CHƯA ĐÚNG RỒI — CÙNG THỬ LẠI NHÉ!'
          : 'CHƯA CHÍNH XÁC — HÃY PHÂN TÍCH LẠI!',
      {
        x: 1.5,
        y: 1.65,
        w: 10.33,
        h: 1.0,
        fontSize: isPrimary ? 30 : 27,
        bold: true,
        color: opts.isCorrect ? '047857' : 'B45309',
        fontFace: 'Arial',
        align: 'center',
        valign: 'middle',
      }
    );

    sf.addText(
      opts.isCorrect
        ? opts.explanation
        : `Gợi ý câu ${opts.qNum}: Quan sát kỹ lại hình minh họa và nhớ lại nguyên tắc an toàn – kĩ thuật chuẩn của bài nhé!`,
      {
        x: 1.75,
        y: 2.85,
        w: 9.83,
        h: 1.9,
        fontSize: isPrimary ? 21 : 18,
        color: inkHex,
        fontFace: 'Arial',
        align: 'center',
        valign: 'middle',
      }
    );

    sf.addText(opts.btnLabel, {
      x: 4.15,
      y: 6.0,
      w: 5.03,
      h: 0.82,
      fontSize: 17,
      bold: true,
      color: 'FFFFFF',
      fontFace: 'Arial',
      align: 'center',
      valign: 'middle',
      fill: { color: opts.isCorrect ? '059669' : 'D97706' },
      shape: pptx.ShapeType.roundRect,
      rectRadius: 0.16,
      hyperlink: { slide: opts.targetSlide },
    });
  };

  // Slide 15: Q1 Correct -> Go to Slide 5 (Q2)
  addFeedbackSlide({
    isCorrect: true,
    qNum: 1,
    explanation: deck.quizItems[0]?.explanation || 'Rất tốt!',
    btnLabel: 'TIẾP TỤC SANG CÂU 2  →',
    targetSlide: 5,
  });
  // Slide 16: Q1 Wrong -> Back to Slide 4 (Q1)
  addFeedbackSlide({
    isCorrect: false,
    qNum: 1,
    explanation: '',
    btnLabel: '←  QUAY LẠI CHỌN LẠI CÂU 1',
    targetSlide: 4,
  });
  // Slide 17: Q2 Correct -> Go to Slide 6 (6-Box Mystery Game)
  addFeedbackSlide({
    isCorrect: true,
    qNum: 2,
    explanation: deck.quizItems[1]?.explanation || 'Xuất sắc!',
    btnLabel: 'VÀO TRÒ CHƠI 6 Ô THỬ THÁCH  →',
    targetSlide: 6,
  });
  // Slide 18: Q2 Wrong -> Back to Slide 5 (Q2)
  addFeedbackSlide({
    isCorrect: false,
    qNum: 2,
    explanation: '',
    btnLabel: '←  QUAY LẠI CHỌN LẠI CÂU 2',
    targetSlide: 5,
  });

  const fileName = `Slide_TuongTac_${sanitizeFileName(deck.gradeLabel)}_Tuan${deck.week}_${sanitizeFileName(deck.lessonTitle)}.pptx`;
  await pptx.writeFile({ fileName });
  return fileName;
}
