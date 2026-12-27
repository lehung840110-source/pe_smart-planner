import { ImageCategory, SgkGradeLevel, SgkImageItem, SubFolderType } from '../types/gdtc';
import { SgkLessonFolder } from '../data/sgkCurriculumTree';

export type AutoDetectEngineMode = 'ai' | 'local';

export interface AutoDetectedFigureCandidate {
  id: string;
  pageNum: number;
  box_2d: [number, number, number, number]; // [ymin, xmin, ymax, xmax] in 0..1000
  name: string;
  subFolder: SubFolderType;
  category: ImageCategory;
  dataUrl: string;
  widthPx: number;
  heightPx: number;
  source: 'ai' | 'local';
  selected: boolean;
  isBest?: boolean;
  lessonId?: string;
  lessonName?: string;
  topicId?: string;
  topicName?: string;
}

export function mapSubFolderToCategory(sub: SubFolderType): ImageCategory {
  switch (sub) {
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

/**
 * Infers the most accurate default subfolder for a given page inside a textbook lesson.
 */
export function inferSubFolderForLessonPage(
  lesson: SgkLessonFolder | null | undefined,
  pageNum: number,
  fallbackSubFolder: SubFolderType = 'kyThuat'
): SubFolderType {
  if (!lesson) return fallbackSubFolder;
  if (lesson.subFolders.kyThuat.items.some((it) => it.page === pageNum)) return 'kyThuat';
  if (lesson.subFolders.luyenTap.items.some((it) => it.page === pageNum)) return 'luyenTap';
  if (lesson.subFolders.troChoi.items.some((it) => it.page === pageNum)) return 'troChoi';
  if (lesson.subFolders.troChoiKhoiDong.items.some((it) => it.page === pageNum)) return 'troChoiKhoiDong';
  if (lesson.subFolders.khoiDong.suggestedPage === pageNum) return 'khoiDong';
  if (lesson.subFolders.vanDung.suggestedPage === pageNum) return 'vanDung';

  const offset = pageNum - lesson.startPage;
  const span = Math.max(1, lesson.endPage - lesson.startPage);
  if (offset <= 0) return 'khoiDong';
  if (offset >= span) return 'vanDung';
  if (offset >= Math.ceil(span * 0.65)) return 'luyenTap';
  return 'kyThuat';
}

/**
 * Renders any PDF page cleanly onto an offscreen High-DPI canvas (white background, crisp text/JBIG2).
 */
export async function renderPdfPageToOffscreenCanvas(
  pdfDoc: any,
  pageNum: number,
  renderScale = 1.9
): Promise<HTMLCanvasElement> {
  const page = await pdfDoc.getPage(pageNum);
  const viewport = page.getViewport({ scale: renderScale });
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.floor(viewport.width));
  canvas.height = Math.max(1, Math.floor(viewport.height));

  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) throw new Error('Không thể khởi tạo canvas vẽ trang PDF.');

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  await page.render({
    canvasContext: ctx,
    viewport,
    intent: 'display',
  }).promise;

  return canvas;
}

/**
 * Encodes a rendered page canvas as a compact high-clarity JPEG for fast Gemini Vision analysis.
 */
function canvasToCompactJpegDataUrl(canvas: HTMLCanvasElement, maxWidth = 1024): string {
  if (canvas.width <= maxWidth) {
    return canvas.toDataURL('image/jpeg', 0.85);
  }
  const ratio = maxWidth / canvas.width;
  const tmp = document.createElement('canvas');
  tmp.width = Math.round(canvas.width * ratio);
  tmp.height = Math.round(canvas.height * ratio);
  const ctx = tmp.getContext('2d', { alpha: false });
  if (!ctx) return canvas.toDataURL('image/jpeg', 0.82);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, tmp.width, tmp.height);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(canvas, 0, 0, tmp.width, tmp.height);
  return tmp.toDataURL('image/jpeg', 0.85);
}

/**
 * Crops a normalized [ymin, xmin, ymax, xmax] (0..1000) box from a High-DPI page canvas,
 * with optional intelligent white-margin auto-trimming (ignoring faint watermark borders).
 */
export function cropNormalizedBoxFromCanvas(
  sourceCanvas: HTMLCanvasElement,
  box2d: [number, number, number, number],
  options: { autoTrim?: boolean; extraPadPct?: number } = {}
): { dataUrl: string; widthPx: number; heightPx: number } {
  const { autoTrim = true, extraPadPct = 0.004 } = options;
  const W = sourceCanvas.width;
  const H = sourceCanvas.height;

  const padX = Math.round(W * extraPadPct);
  const padY = Math.round(H * extraPadPct);

  const x1 = Math.max(0, Math.floor((box2d[1] / 1000) * W) - padX);
  const y1 = Math.max(0, Math.floor((box2d[0] / 1000) * H) - padY);
  const x2 = Math.min(W, Math.ceil((box2d[3] / 1000) * W) + padX);
  const y2 = Math.min(H, Math.ceil((box2d[2] / 1000) * H) + padY);

  const cropW = Math.max(24, x2 - x1);
  const cropH = Math.max(24, y2 - y1);

  const cropCanvas = document.createElement('canvas');
  cropCanvas.width = cropW;
  cropCanvas.height = cropH;
  const ctx = cropCanvas.getContext('2d', { alpha: false });
  if (!ctx) {
    return { dataUrl: '', widthPx: 0, heightPx: 0 };
  }
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, cropW, cropH);
  ctx.drawImage(sourceCanvas, x1, y1, cropW, cropH, 0, 0, cropW, cropH);

  let finalCanvas = cropCanvas;

  if (autoTrim && cropW > 48 && cropH > 48) {
    try {
      const imgData = ctx.getImageData(0, 0, cropW, cropH);
      const px = imgData.data;
      let minX = cropW;
      let minY = cropH;
      let maxX = -1;
      let maxY = -1;

      // Sample every pixel to tightly hug real ink/colors while ignoring pure white & very faint watermark grey (>236)
      for (let py = 0; py < cropH; py++) {
        const rowOff = py * cropW * 4;
        for (let pxIdx = 0; pxIdx < cropW; pxIdx++) {
          const off = rowOff + pxIdx * 4;
          const r = px[off];
          const g = px[off + 1];
          const b = px[off + 2];
          const chroma = Math.max(r, g, b) - Math.min(r, g, b);
          const lum = (r * 30 + g * 59 + b * 11) / 100;
          const isRealContent = chroma >= 18 || lum < 234;
          if (isRealContent) {
            if (pxIdx < minX) minX = pxIdx;
            if (pxIdx > maxX) maxX = pxIdx;
            if (py < minY) minY = py;
            if (py > maxY) maxY = py;
          }
        }
      }

      if (maxX > minX + 16 && maxY > minY + 16) {
        const pad = 8;
        const tx = Math.max(0, minX - pad);
        const ty = Math.max(0, minY - pad);
        const tw = Math.min(cropW - tx, maxX - minX + 1 + pad * 2);
        const th = Math.min(cropH - ty, maxY - minY + 1 + pad * 2);
        if (tw >= 32 && th >= 32) {
          const trimmed = document.createElement('canvas');
          trimmed.width = tw;
          trimmed.height = th;
          const tCtx = trimmed.getContext('2d', { alpha: false });
          if (tCtx) {
            tCtx.fillStyle = '#ffffff';
            tCtx.fillRect(0, 0, tw, th);
            tCtx.drawImage(cropCanvas, tx, ty, tw, th, 0, 0, tw, th);
            finalCanvas = trimmed;
          }
        }
      }
    } catch {
      finalCanvas = cropCanvas;
    }
  }

  return {
    dataUrl: finalCanvas.toDataURL('image/png'),
    widthPx: finalCanvas.width,
    heightPx: finalCanvas.height,
  };
}

/**
 * Fast Local Computer-Vision Illustration Detector (~25ms/page).
 * Detects colorful PE illustrations, movement sequences, and game diagrams directly from the rendered canvas
 * while filtering out monochrome text paragraphs, faint grey watermarks, page margins, and tiny section badges.
 */
export function detectFiguresLocallyOnCanvas(
  canvas: HTMLCanvasElement,
  pageNum: number,
  grade: SgkGradeLevel,
  lesson: SgkLessonFolder | null | undefined,
  defaultSubFolder?: SubFolderType
): Array<{
  box_2d: [number, number, number, number];
  name: string;
  subFolder: SubFolderType;
}> {
  const gw = 160;
  const gh = Math.max(140, Math.min(260, Math.round((canvas.height / Math.max(1, canvas.width)) * gw)));

  const small = document.createElement('canvas');
  small.width = gw;
  small.height = gh;
  const sCtx = small.getContext('2d', { willReadFrequently: true });
  if (!sCtx) return [];
  sCtx.fillStyle = '#ffffff';
  sCtx.fillRect(0, 0, gw, gh);
  sCtx.drawImage(canvas, 0, 0, gw, gh);

  const data = sCtx.getImageData(0, 0, gw, gh).data;

  // Step 1: Identify chromatic illustration pixels (skin tones, jerseys, field lines, balls, arrows, props)
  // Exclude top/bottom running headers/footers and outer colored page-edge ribbons (like KNTT purple/orange outer bars).
  const marginXLeft = Math.round(gw * 0.055);
  const marginXRight = Math.round(gw * 0.945);
  const marginYTop = Math.round(gh * 0.055);
  const marginYBottom = Math.round(gh * 0.945);

  const colorMask = new Uint8Array(gw * gh);
  const darkMask = new Uint8Array(gw * gh);

  for (let y = marginYTop; y < marginYBottom; y++) {
    for (let x = marginXLeft; x < marginXRight; x++) {
      const idx = y * gw + x;
      const off = idx * 4;
      const r = data[off];
      const g = data[off + 1];
      const b = data[off + 2];
      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      const chroma = maxC - minC;
      const lum = (r * 30 + g * 59 + b * 11) / 100;

      // Colorful illustration ink (not white/pastel background wash, not grey watermark)
      if (chroma >= 26 && minC < 228 && lum < 238) {
        colorMask[idx] = 1;
      }
      // Dark outlines / court lines / shadows
      if (lum < 155) {
        darkMask[idx] = 1;
      }
    }
  }

  // Step 2: Detect horizontal thin colored header bars / full-width tinted boxes & strip isolated 1-2px noise
  // Remove narrow horizontal divider lines (high horizontal span, tiny height)
  const filteredColor = new Uint8Array(gw * gh);
  for (let y = marginYTop + 1; y < marginYBottom - 1; y++) {
    for (let x = marginXLeft + 1; x < marginXRight - 1; x++) {
      const idx = y * gw + x;
      if (!colorMask[idx]) continue;
      // Require at least 2 neighboring color pixels in 3x3 neighborhood (drops isolated anti-aliased colored text pixels)
      let neighbors = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          if (colorMask[(y + dy) * gw + (x + dx)]) neighbors++;
        }
      }
      if (neighbors >= 2) {
        filteredColor[idx] = 1;
      }
    }
  }

  // Step 3: Dilate horizontally (rx=5) & vertically (ry=3) to join multi-figure sequences & nearby outlines
  const dilated = new Uint8Array(gw * gh);
  const rx = 5;
  const ry = 3;
  for (let y = marginYTop; y < marginYBottom; y++) {
    for (let x = marginXLeft; x < marginXRight; x++) {
      if (!filteredColor[y * gw + x]) continue;
      const yMin = Math.max(marginYTop, y - ry);
      const yMax = Math.min(marginYBottom - 1, y + ry);
      const xMin = Math.max(marginXLeft, x - rx);
      const xMax = Math.min(marginXRight - 1, x + rx);
      for (let yy = yMin; yy <= yMax; yy++) {
        const row = yy * gw;
        for (let xx = xMin; xx <= xMax; xx++) {
          dilated[row + xx] = 1;
        }
      }
    }
  }

  // Step 4: Connected components (BFS)
  const visited = new Uint8Array(gw * gh);
  interface RawComp {
    minX: number;
    minY: number;
    maxX: number;
    maxY: number;
    colorCount: number;
    darkCount: number;
    areaCount: number;
  }
  const comps: RawComp[] = [];
  const queue = new Int32Array(gw * gh);

  for (let y = marginYTop; y < marginYBottom; y++) {
    for (let x = marginXLeft; x < marginXRight; x++) {
      const startIdx = y * gw + x;
      if (!dilated[startIdx] || visited[startIdx]) continue;

      let head = 0;
      let tail = 0;
      queue[tail++] = startIdx;
      visited[startIdx] = 1;

      let minX = x;
      let maxX = x;
      let minY = y;
      let maxY = y;
      let colorCount = 0;
      let darkCount = 0;
      let areaCount = 0;

      while (head < tail) {
        const cur = queue[head++];
        const cx = cur % gw;
        const cy = (cur - cx) / gw;
        areaCount++;
        if (filteredColor[cur]) colorCount++;
        if (darkMask[cur]) darkCount++;
        if (cx < minX) minX = cx;
        if (cx > maxX) maxX = cx;
        if (cy < minY) minY = cy;
        if (cy > maxY) maxY = cy;

        // 4-neighbors
        if (cx > marginXLeft && dilated[cur - 1] && !visited[cur - 1]) {
          visited[cur - 1] = 1;
          queue[tail++] = cur - 1;
        }
        if (cx + 1 < marginXRight && dilated[cur + 1] && !visited[cur + 1]) {
          visited[cur + 1] = 1;
          queue[tail++] = cur + 1;
        }
        if (cy > marginYTop && dilated[cur - gw] && !visited[cur - gw]) {
          visited[cur - gw] = 1;
          queue[tail++] = cur - gw;
        }
        if (cy + 1 < marginYBottom && dilated[cur + gw] && !visited[cur + gw]) {
          visited[cur + gw] = 1;
          queue[tail++] = cur + gw;
        }
      }

      // Shrink back slightly by dilation radius to tighten bounding box on true pixels
      const tightMinX = Math.min(maxX, minX + Math.min(3, rx - 1));
      const tightMaxX = Math.max(tightMinX, maxX - Math.min(3, rx - 1));
      const tightMinY = Math.min(maxY, minY + Math.min(2, ry - 1));
      const tightMaxY = Math.max(tightMinY, maxY - Math.min(2, ry - 1));

      const wFrac = (tightMaxX - tightMinX) / gw;
      const hFrac = (tightMaxY - tightMinY) / gh;
      const boxArea = Math.max(1, (tightMaxX - tightMinX) * (tightMaxY - tightMinY));
      const colorFill = colorCount / boxArea;

      // Filter out:
      // 1) Tiny section number badges / icons (width < 11% or height < 8.5%)
      // 2) Thin horizontal colored banners / section headers (height < 6.5% & wide)
      // 3) Huge full-page border frames (> 88% width and > 86% height)
      // 4) Nearly empty boxes or solid flat-color text callout banners (> 82% uniform color fill)
      if (wFrac < 0.11 || hFrac < 0.085) continue;
      if (hFrac < 0.095 && wFrac > 0.55) continue;
      if (wFrac > 0.89 && hFrac > 0.87) continue;
      if (colorCount < 45) continue;
      if (colorFill > 0.84 && darkCount / boxArea < 0.04) continue;

      comps.push({
        minX: tightMinX,
        minY: tightMinY,
        maxX: tightMaxX,
        maxY: tightMaxY,
        colorCount,
        darkCount,
        areaCount,
      });
    }
  }

  // Step 5: Merge horizontally adjacent components on the same band (e.g. two kids in one sequence)
  const merged: Array<{ minX: number; minY: number; maxX: number; maxY: number }> = [];
  comps.sort((a, b) => a.minY - b.minY || a.minX - b.minX);

  for (const c of comps) {
    let absorbed = false;
    for (const m of merged) {
      const overlapY = Math.min(m.maxY, c.maxY) - Math.max(m.minY, c.minY);
      const minH = Math.min(m.maxY - m.minY, c.maxY - c.minY);
      const gapX = Math.max(0, Math.max(m.minX - c.maxX, c.minX - m.maxX));
      const gapY = Math.max(0, Math.max(m.minY - c.maxY, c.minY - m.maxY));

      const sameRowAdjacent = overlapY > minH * 0.45 && gapX <= gw * 0.08;
      const overlappingBoxes = gapX <= gw * 0.02 && gapY <= gh * 0.02;

      if (sameRowAdjacent || overlappingBoxes) {
        m.minX = Math.min(m.minX, c.minX);
        m.minY = Math.min(m.minY, c.minY);
        m.maxX = Math.max(m.maxX, c.maxX);
        m.maxY = Math.max(m.maxY, c.maxY);
        absorbed = true;
        break;
      }
    }
    if (!absorbed) {
      merged.push({ minX: c.minX, minY: c.minY, maxX: c.maxX, maxY: c.maxY });
    }
  }

  // Step 6: Convert to normalized 0..1000 boxes with gentle padding so heads/feet/arrows stay intact
  const subFolder = inferSubFolderForLessonPage(lesson, pageNum, defaultSubFolder || 'kyThuat');
  const shortLesson =
    (lesson?.lessonName || '').replace(/^Bài\s*\d+\s*[:\-–]?\s*/i, '').trim() ||
    `SGK Lớp ${grade}`;

  const matchedMovementOnPage = lesson?.subFolders.kyThuat.items.find((it) => it.page === pageNum)?.name;
  const matchedWarmupGame = lesson?.subFolders.troChoiKhoiDong.items.find((it) => it.page === pageNum)?.gameName;
  const matchedPracticeGame = lesson?.subFolders.troChoi.items.find((it) => it.page === pageNum)?.gameName;

  const baseName =
    subFolder === 'troChoiKhoiDong' && matchedWarmupGame
      ? `Trò chơi ${matchedWarmupGame}`
      : subFolder === 'troChoi' && matchedPracticeGame
      ? `Trò chơi ${matchedPracticeGame}`
      : subFolder === 'kyThuat' && matchedMovementOnPage
      ? matchedMovementOnPage
      : subFolder === 'khoiDong'
      ? `Khởi động - ${shortLesson}`
      : subFolder === 'luyenTap'
      ? `Luyện tập - ${shortLesson}`
      : subFolder === 'vanDung'
      ? `Vận dụng - ${shortLesson}`
      : shortLesson;

  return merged
    .sort((a, b) => {
      const rowDiff = a.minY - b.minY;
      if (Math.abs(rowDiff) > gh * 0.06) return rowDiff;
      return a.minX - b.minX;
    })
    .slice(0, 8)
    .map((b, idx) => {
      const padX = Math.round(gw * 0.025);
      const padY = Math.round(gh * 0.022);
      const ymin = Math.max(0, Math.round(((b.minY - padY) / gh) * 1000));
      const xmin = Math.max(0, Math.round(((b.minX - padX) / gw) * 1000));
      const ymax = Math.min(1000, Math.round(((b.maxY + padY) / gh) * 1000));
      const xmax = Math.min(1000, Math.round(((b.maxX + padX) / gw) * 1000));
      const titleSuffix = merged.length > 1 ? ` (Hình ${idx + 1})` : '';
      return {
        box_2d: [ymin, xmin, ymax, xmax] as [number, number, number, number],
        name: `${baseName}${titleSuffix}`,
        subFolder,
      };
    });
}

/**
 * High-level page illustration auto-detector supporting both Gemini Vision AI (primary)
 * and Ultra-Fast Local Computer Vision (offline / fallback / speed mode).
 */
export async function detectAndCropFiguresOnCanvas(params: {
  canvas: HTMLCanvasElement;
  pageNum: number;
  grade: SgkGradeLevel;
  lesson?: SgkLessonFolder | null;
  mode: AutoDetectEngineMode;
  defaultSubFolder?: SubFolderType;
  autoTrim?: boolean;
}): Promise<{
  candidates: AutoDetectedFigureCandidate[];
  usedEngine: 'ai' | 'local';
  warning?: string;
}> {
  const {
    canvas,
    pageNum,
    grade,
    lesson,
    mode,
    defaultSubFolder = 'kyThuat',
    autoTrim = true,
  } = params;

  let rawBoxes: Array<{
    box_2d: [number, number, number, number];
    name: string;
    subFolder: SubFolderType;
  }> = [];
  let usedEngine: 'ai' | 'local' = 'local';
  let warning: string | undefined;

  if (mode === 'ai') {
    try {
      const jpegDataUrl = canvasToCompactJpegDataUrl(canvas, 1024);
      const response = await fetch('/api/ai/detect-figures', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: jpegDataUrl,
          pageNum,
          grade,
          lessonName: lesson?.lessonName || '',
          topicName: lesson?.topicName || '',
          movements: lesson?.movements || [],
          warmupGameName: lesson?.subFolders.troChoiKhoiDong.items[0]?.gameName || '',
          practiceGameName: lesson?.subFolders.troChoi.items[0]?.gameName || '',
        }),
      });
      const json = await response.json().catch(() => null);
      if (response.ok && json?.success && Array.isArray(json.figures)) {
        rawBoxes = json.figures
          .filter((f: any) => Array.isArray(f?.box_2d) && f.box_2d.length >= 4)
          .map((f: any) => ({
            box_2d: [
              Number(f.box_2d[0]) || 0,
              Number(f.box_2d[1]) || 0,
              Number(f.box_2d[2]) || 0,
              Number(f.box_2d[3]) || 0,
            ] as [number, number, number, number],
            name: String(f.name || `Hình SGK Lớp ${grade} (Trang ${pageNum})`).trim(),
            subFolder: (f.subFolder || inferSubFolderForLessonPage(lesson, pageNum, defaultSubFolder)) as SubFolderType,
          }));
        usedEngine = 'ai';
      } else {
        warning = json?.error || 'AI tạm thời không phản hồi — đã tự chuyển sang bộ quét cục bộ.';
      }
    } catch (err: any) {
      warning = `Lỗi mạng khi gọi AI (${String(err?.message || '').slice(0, 60)}) — đã tự chuyển sang bộ quét cục bộ.`;
    }
  }

  // Run fast local CV detector if user chose 'local' mode OR AI failed (note: if AI succeeded and found 0 figures on a text-only page, respect AI's empty result!)
  if (mode === 'local' || (mode === 'ai' && usedEngine !== 'ai')) {
    rawBoxes = detectFiguresLocallyOnCanvas(canvas, pageNum, grade, lesson, defaultSubFolder);
    usedEngine = 'local';
  }

  const candidates: AutoDetectedFigureCandidate[] = [];
  for (let i = 0; i < rawBoxes.length; i++) {
    const box = rawBoxes[i];
    const cropped = cropNormalizedBoxFromCanvas(canvas, box.box_2d, { autoTrim });
    if (!cropped.dataUrl || cropped.widthPx < 28 || cropped.heightPx < 28) continue;

    candidates.push({
      id: `auto_fig_${pageNum}_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 6)}`,
      pageNum,
      box_2d: box.box_2d,
      name: box.name,
      subFolder: box.subFolder,
      category: mapSubFolderToCategory(box.subFolder),
      dataUrl: cropped.dataUrl,
      widthPx: cropped.widthPx,
      heightPx: cropped.heightPx,
      source: usedEngine,
      selected: true,
      isBest: false,
      lessonId: lesson?.id,
      lessonName: lesson?.lessonName,
      topicId: lesson?.topicId,
      topicName: lesson?.topicName,
    });
  }

  return { candidates, usedEngine, warning };
}

/**
 * Builds a fully tagged SgkImageItem ready for TabImageLibrary & Lesson Plan Auto-Insertion.
 */
export function buildSgkImageItemFromCandidate(params: {
  candidate: AutoDetectedFigureCandidate;
  grade: SgkGradeLevel;
  lesson?: SgkLessonFolder | null;
}): SgkImageItem {
  const { candidate, grade, lesson } = params;
  const cleanTitle = candidate.name.trim() || `Hình SGK Lớp ${grade} (Trang ${candidate.pageNum})`;
  const hasPageSuffix = /\(Trang\s*\d+/i.test(cleanTitle);
  const fullTitle = hasPageSuffix
    ? cleanTitle
    : `${cleanTitle} - SGK Lớp ${grade} (Trang ${candidate.pageNum})`;

  const resolvedLessonName = lesson?.lessonName || candidate.lessonName || '';
  const resolvedTopicName = lesson?.topicName || candidate.topicName || '';
  const shortLesson = resolvedLessonName.replace(/^Bài\s*\d+\s*[:\-–]?\s*/i, '').trim();
  const matchKeywords = Array.from(
    new Set([cleanTitle, shortLesson].filter((s) => s && s.length >= 2))
  );

  return {
    id: `auto_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    title: fullTitle,
    grade: String(grade),
    topicId: lesson?.topicId || candidate.topicId,
    topicTitle: resolvedTopicName || undefined,
    lessonId: lesson?.lessonId,
    lessonTitle: resolvedLessonName || undefined,
    folder: candidate.subFolder,
    page: candidate.pageNum,
    category: mapSubFolderToCategory(candidate.subFolder),
    imgUrl: candidate.dataUrl,
    caption: `Tự động trích xuất từ SGK GDTC Lớp ${grade} (Trang ${candidate.pageNum})${resolvedLessonName ? ` · ${resolvedTopicName} · ${resolvedLessonName}` : ''}`,
    matchKeywords,
    selected: false,
    createdAt: Date.now(),
  };
}
