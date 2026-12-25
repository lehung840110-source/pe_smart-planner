import { SgkImageItem, WeeklyMasterScheduleRow, SchoolSettings, CustomLayoutBlueprint } from '../types/gdtc';
import { MasterPlanItem } from '../data/masterTemplateTuan8';
import { cleanTopicForDisplay, cleanLessonTitleForHeader } from './curriculumAuditSync';
import { parseInlineTextSegments, extractAllInlineImages } from './inlineImageHelper';
import {
  buildMasterPlanIntegrationsFromAddress
} from '../data/integrationAddressesData';
import {
  compactOverlongKnowledgeRow,
  normalizeLessonRowsForCompactStandard,
  sanitizeRowColumn1Media
} from './planAutoMatcher';
import { splitColumn1ContentForMedia } from './column1MediaLayout';
import {
  getSavedLessonPlanColWidths,
  getSavedWeeklyScheduleColWidths,
  normalizeColumnWidths
} from './tableColumnWidths';
import {
  COLUMN_MODE_SPECS,
  getActiveLayoutBlueprint,
  normalizeBlueprintWidths,
  projectRowForBlueprint
} from './customLayoutBlueprint';
import { stripLocationFromApprovalDate } from './academicCalendar';

import { FormationDiagram, GradeFormationStyleMap } from '../data/formationDiagrams';
import { AssetBindingRegistry } from './assetBindingRegistry';
import { SgkTreeLessonOverride } from '../data/sgkCurriculumTree';
import { buildNativeOpenXmlDocxBlob } from './nativeDocxBuilder';
import {
  buildInternationalStandardPackVi,
  isIntlStandardViEnabled,
  renderInternationalStandardPackHtml
} from './internationalPeStandardsVi';
import {
  ScheduleColumnDef,
  ScheduleMergeRegion,
  ScheduleCellStyleMap,
  buildScheduleMergeGrid,
  getRowCellRawText,
  getScheduleCellStyleKey,
  hasCustomScheduleColumns,
  loadSavedScheduleColumns,
  loadSavedScheduleMerges,
  loadSavedScheduleCellStyles,
  normalizeScheduleColumnWidths,
  resolveScheduleMergesForWeek,
  sumSpannedWidths
} from './weeklyScheduleMerge';

export interface LibraryZipManifestImageEntry extends Omit<SgkImageItem, 'imgUrl' | 'selected'> {
  filePath?: string;
  imgUrl?: string;
}

export interface LibraryZipManifestFormationEntry extends Omit<FormationDiagram, 'svgDataUrl'> {
  filePath?: string;
  svgDataUrl?: string;
}

export interface LibraryZipManifest {
  version: number;
  generator: string;
  exportedAt: string;
  gradeFilter: string;
  images: LibraryZipManifestImageEntry[];
  customFormations: LibraryZipManifestFormationEntry[];
  gradeFormationStyles?: GradeFormationStyleMap;
  assetBindings?: AssetBindingRegistry;
  sgkTreeOverrides?: Record<string, SgkTreeLessonOverride>;
}

export interface DownloadZipOfImagesOptions {
  filename?: string;
  gradeFilter?: string;
  customFormations?: FormationDiagram[];
  standardFormations?: FormationDiagram[];
  gradeFormationStyles?: GradeFormationStyleMap;
  assetBindings?: AssetBindingRegistry;
  sgkTreeOverrides?: Record<string, SgkTreeLessonOverride>;
}

function sanitizeZipSegment(name: string, fallback = 'tep'): string {
  const cleaned = (name || '')
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return (cleaned || fallback).slice(0, 96);
}

const SUBFOLDER_ZIP_DIR: Record<string, string> = {
  khoiDong: '01_Khoi_dong_chung',
  troChoiKhoiDong: '02_Tro_choi_khoi_dong',
  kyThuat: '03_Dong_tac_ky_thuat',
  luyenTap: '04_Luyen_tap',
  troChoi: '05_Tro_choi_van_dong',
  vanDung: '06_Van_dung'
};

function resolveSubFolderZipDir(img: SgkImageItem): string {
  if (img.folder && SUBFOLDER_ZIP_DIR[img.folder]) {
    return SUBFOLDER_ZIP_DIR[img.folder];
  }
  switch (img.category) {
    case 'khoi_dong':
      return SUBFOLDER_ZIP_DIR.khoiDong;
    case 'tro_choi_khoi_dong':
      return SUBFOLDER_ZIP_DIR.troChoiKhoiDong;
    case 'tap_luyen':
      return SUBFOLDER_ZIP_DIR.luyenTap;
    case 'tro_choi':
      return SUBFOLDER_ZIP_DIR.troChoi;
    case 'van_dung':
      return SUBFOLDER_ZIP_DIR.vanDung;
    default:
      return SUBFOLDER_ZIP_DIR.kyThuat;
  }
}

function extractImageDataForZip(
  url: string
): { kind: 'text'; data: string; ext: string } | { kind: 'base64'; data: string; ext: string } | null {
  if (!url) return null;
  if (url.startsWith('data:image/svg+xml')) {
    const commaIdx = url.indexOf(',');
    if (commaIdx === -1) return null;
    const header = url.slice(0, commaIdx);
    const payload = url.slice(commaIdx + 1);
    if (header.includes(';base64')) {
      return { kind: 'base64', data: payload, ext: 'svg' };
    }
    try {
      return { kind: 'text', data: decodeURIComponent(payload), ext: 'svg' };
    } catch {
      return { kind: 'text', data: payload, ext: 'svg' };
    }
  }
  if (url.startsWith('data:image/')) {
    const commaIdx = url.indexOf(',');
    if (commaIdx === -1) return null;
    const header = url.slice(0, commaIdx);
    const payload = url.slice(commaIdx + 1);
    const mime = header.match(/:(.*?);/)?.[1] || 'image/png';
    const ext =
      mime.includes('jpeg') || mime.includes('jpg')
        ? 'jpg'
        : mime.includes('webp')
        ? 'webp'
        : mime.includes('gif')
        ? 'gif'
        : 'png';
    return { kind: 'base64', data: payload, ext };
  }
  return null;
}

function makeUniqueZipPath(usedPaths: Set<string>, dir: string, baseName: string, ext: string): string {
  let candidate = `${dir}/${baseName}.${ext}`;
  let counter = 2;
  while (usedPaths.has(candidate.toLowerCase())) {
    candidate = `${dir}/${baseName} (${counter}).${ext}`;
    counter++;
  }
  usedPaths.add(candidate.toLowerCase());
  return candidate;
}

export async function downloadZipOfImages(
  images: SgkImageItem[],
  filenameOrOptions: string | DownloadZipOfImagesOptions = 'Thu_Vien_Anh_SoDo_SGK_GDTC.zip'
): Promise<{ imageCount: number; formationCount: number }> {
  const opts: DownloadZipOfImagesOptions =
    typeof filenameOrOptions === 'string' ? { filename: filenameOrOptions } : filenameOrOptions || {};
  const filename = opts.filename || 'Thu_Vien_Anh_SoDo_SGK_GDTC.zip';
  const gradeFilter = opts.gradeFilter || 'all';

  const { default: JSZip } = await import('jszip');
  const zip = new JSZip();
  const usedPaths = new Set<string>();
  const manifestImages: LibraryZipManifestImageEntry[] = [];
  const manifestFormations: LibraryZipManifestFormationEntry[] = [];

  for (let idx = 0; idx < images.length; idx++) {
    const img = images[idx];
    const gradeStr = String(img.grade || '1');
    const subDir = resolveSubFolderZipDir(img);
    const dir = `Hinh_Anh_SGK/Khoi_${gradeStr}/${subDir}`;
    const safeTitle = sanitizeZipSegment(img.title, `Hinh_${idx + 1}_Khoi_${gradeStr}`);

    let writtenPath: string | undefined;
    const inlineExtracted = extractImageDataForZip(img.imgUrl);

    if (inlineExtracted) {
      writtenPath = makeUniqueZipPath(usedPaths, dir, safeTitle, inlineExtracted.ext);
      if (inlineExtracted.kind === 'base64') {
        zip.file(writtenPath, inlineExtracted.data, { base64: true });
      } else {
        zip.file(writtenPath, inlineExtracted.data);
      }
    } else if (img.imgUrl && (img.imgUrl.startsWith('/') || img.imgUrl.startsWith('http'))) {
      try {
        const res = await fetch(img.imgUrl);
        if (res.ok) {
          const blob = await res.blob();
          const mime = blob.type || '';
          const ext =
            mime.includes('svg') || img.imgUrl.toLowerCase().endsWith('.svg')
              ? 'svg'
              : mime.includes('jpeg') || mime.includes('jpg') || /\.jpe?g($|\?)/i.test(img.imgUrl)
              ? 'jpg'
              : mime.includes('webp')
              ? 'webp'
              : 'png';
          writtenPath = makeUniqueZipPath(usedPaths, dir, safeTitle, ext);
          zip.file(writtenPath, blob);
        }
      } catch {
        // Fallback to keeping imgUrl in manifest below
      }
    }

    const { imgUrl, selected: _sel, ...restMeta } = img;
    manifestImages.push({
      ...restMeta,
      ...(writtenPath ? { filePath: writtenPath } : { imgUrl })
    });
  }

  // Export Custom Formation Diagrams (preserving all elements, phase, grade, code, description)
  const customFormations = opts.customFormations || [];
  for (let i = 0; i < customFormations.length; i++) {
    const cf = customFormations[i];
    const gLabel = cf.grade && cf.grade !== 'all' ? `Khoi_${cf.grade}` : 'Chung_5_Khoi';
    const dir = `So_Do_Doi_Hinh/Tuy_Chinh/${gLabel}`;
    const safeName = sanitizeZipSegment(cf.name, `So_do_${i + 1}`);
    const extracted = extractImageDataForZip(cf.svgDataUrl);
    let writtenPath: string | undefined;
    if (extracted) {
      writtenPath = makeUniqueZipPath(usedPaths, dir, safeName, extracted.ext);
      if (extracted.kind === 'base64') {
        zip.file(writtenPath, extracted.data, { base64: true });
      } else {
        zip.file(writtenPath, extracted.data);
      }
    }
    const { svgDataUrl, ...cfMeta } = cf;
    manifestFormations.push({
      ...cfMeta,
      ...(writtenPath ? { filePath: writtenPath } : { svgDataUrl })
    });
  }

  // Also include standard formation SVG files in So_Do_Doi_Hinh/Mau_Chuan for teacher reference/viewing
  const standardFormations = opts.standardFormations || [];
  for (let i = 0; i < standardFormations.length; i++) {
    const sf = standardFormations[i];
    const gLabel = sf.grade && sf.grade !== 'all' ? `Khoi_${sf.grade}` : 'Chung';
    const dir = `So_Do_Doi_Hinh/Mau_Chuan/${gLabel}`;
    const safeName = sanitizeZipSegment(sf.name, `Mau_${i + 1}`);
    const extracted = extractImageDataForZip(sf.svgDataUrl);
    if (extracted) {
      const p = makeUniqueZipPath(usedPaths, dir, safeName, extracted.ext);
      if (extracted.kind === 'base64') {
        zip.file(p, extracted.data, { base64: true });
      } else {
        zip.file(p, extracted.data);
      }
    }
  }

  const manifest: LibraryZipManifest = {
    version: 2,
    generator: 'PE SmartPlan GDTC Pro',
    exportedAt: new Date().toISOString(),
    gradeFilter,
    images: manifestImages,
    customFormations: manifestFormations,
    ...(opts.gradeFormationStyles ? { gradeFormationStyles: opts.gradeFormationStyles } : {}),
    ...(opts.assetBindings ? { assetBindings: opts.assetBindings } : {}),
    ...(opts.sgkTreeOverrides ? { sgkTreeOverrides: opts.sgkTreeOverrides } : {})
  };
  zip.file('manifest.json', JSON.stringify(manifest, null, 2));

  const content = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(content);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 60000);

  return {
    imageCount: manifestImages.length,
    formationCount: manifestFormations.length
  };
}

export function downloadJsonFile(data: any, filename = 'Thu_Vien_Hinh_Anh_SGK.json') {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 60000);
}

export interface ProcessedWordImage {
  pngBase64: string;
  widthPt: number;
  heightPt: number;
}

/**
 * Converts any image source (SVG DataURL, raw SVG text, or relative image path)
 * into a high-quality standalone raster PNG base64 string ("data:image/png;base64,...").
 * Calculates proportional compact display dimensions in points (pt) for Microsoft Word.
 */
function ptToWordPx(pt: number): number {
  return Math.max(1, Math.round((pt * 96) / 72));
}

function normalizeSvgMarkupForCanvas(svgText: string): string {
  let markup = (svgText || '').trim();
  if (!markup.startsWith('<svg')) return markup;
  if (!/xmlns=/.test(markup.slice(0, 260))) {
    markup = markup.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
  }
  const openTagMatch = markup.match(/^<svg\b[^>]*>/i);
  if (openTagMatch) {
    const openTag = openTagMatch[0];
    const hasWidth = /\bwidth\s*=/i.test(openTag);
    const hasHeight = /\bheight\s*=/i.test(openTag);
    if (!hasWidth || !hasHeight) {
      const vbMatch = openTag.match(/viewBox\s*=\s*["']\s*[\d.\-]+\s+[\d.\-]+\s+([\d.]+)\s+([\d.]+)\s*["']/i);
      const vbW = vbMatch ? Math.max(100, Math.round(parseFloat(vbMatch[1]))) : 320;
      const vbH = vbMatch ? Math.max(80, Math.round(parseFloat(vbMatch[2]))) : 210;
      const injectAttrs = `${hasWidth ? '' : ` width="${vbW}"`}${hasHeight ? '' : ` height="${vbH}"`}`;
      markup = openTag.replace(/>$/, `${injectAttrs}>`) + markup.slice(openTag.length);
    }
  }
  return markup;
}

function decodeSvgDataUrl(src: string): string | null {
  const trimmed = src.trim();
  if (trimmed.startsWith('<svg')) {
    return normalizeSvgMarkupForCanvas(trimmed);
  }
  if (!/^data:image\/svg\+xml/i.test(trimmed)) return null;
  const commaIdx = trimmed.indexOf(',');
  if (commaIdx === -1) return null;
  const header = trimmed.slice(0, commaIdx).toLowerCase();
  const payload = trimmed.slice(commaIdx + 1);
  try {
    if (header.includes(';base64')) {
      const bin = atob(payload.replace(/\s+/g, ''));
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const decoded = new TextDecoder('utf-8').decode(bytes);
      return normalizeSvgMarkupForCanvas(decoded);
    }
    return normalizeSvgMarkupForCanvas(decodeURIComponent(payload));
  } catch {
    return normalizeSvgMarkupForCanvas(payload);
  }
}

function rasterizeImageElement(
  img: HTMLImageElement,
  maxWidthPt: number,
  maxHeightPt: number
): ProcessedWordImage | null {
  const naturalW = img.naturalWidth || img.width || 0;
  const naturalH = img.naturalHeight || img.height || 0;
  if (!naturalW || !naturalH) return null;

  let widthPt = maxWidthPt;
  let heightPt = Math.round((naturalH / naturalW) * widthPt);
  if (heightPt > maxHeightPt) {
    heightPt = maxHeightPt;
    widthPt = Math.round((naturalW / naturalH) * heightPt);
  }

  const canvasW = Math.max(640, Math.min(naturalW * 2, 1000));
  const canvasH = Math.max(1, Math.round((naturalH / naturalW) * canvasW));

  const canvas = document.createElement('canvas');
  canvas.width = canvasW;
  canvas.height = canvasH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvasW, canvasH);
  ctx.drawImage(img, 0, 0, canvasW, canvasH);

  const pngBase64 = canvas.toDataURL('image/png');
  return { pngBase64, widthPt, heightPt };
}

function loadImageToPng(
  urlToLoad: string,
  maxWidthPt: number,
  maxHeightPt: number,
  useCors: boolean
): Promise<ProcessedWordImage | null> {
  return new Promise((resolve) => {
    const img = new Image();
    if (useCors) img.crossOrigin = 'anonymous';
    let settled = false;
    const finish = (val: ProcessedWordImage | null) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(val);
    };
    const timer = setTimeout(() => finish(null), 5000);
    img.onload = () => {
      try {
        finish(rasterizeImageElement(img, maxWidthPt, maxHeightPt));
      } catch {
        finish(null);
      }
    };
    img.onerror = () => finish(null);
    img.src = urlToLoad;
  });
}

export async function convertSvgOrImageToPngBase64(
  src?: string,
  maxWidthPt = 152,
  maxHeightPt = 122
): Promise<ProcessedWordImage> {
  if (!src || typeof src !== 'string' || !src.trim()) {
    return { pngBase64: '', widthPt: 0, heightPt: 0 };
  }
  const trimmed = src.trim();
  const fallbackH = Math.min(maxHeightPt, Math.round(maxWidthPt * 0.65));

  // 1. SVG markup or data:image/svg+xml -> Blob URL -> HiDPI PNG
  const svgMarkup = decodeSvgDataUrl(trimmed);
  if (svgMarkup) {
    const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
    const objUrl = URL.createObjectURL(blob);
    try {
      const res = await loadImageToPng(objUrl, maxWidthPt, maxHeightPt, false);
      if (res && res.pngBase64.startsWith('data:image/png;base64,')) {
        return res;
      }
    } finally {
      URL.revokeObjectURL(objUrl);
    }
    // Second fallback via UTF-8 base64 SVG data URI
    try {
      const bytes = new TextEncoder().encode(svgMarkup);
      let bin = '';
      for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
      const b64Svg = `data:image/svg+xml;base64,${btoa(bin)}`;
      const res2 = await loadImageToPng(b64Svg, maxWidthPt, maxHeightPt, false);
      if (res2 && res2.pngBase64.startsWith('data:image/png;base64,')) {
        return res2;
      }
    } catch {
      // ignore
    }
    return { pngBase64: '', widthPt: 0, heightPt: 0 };
  }

  // 2. Raster data URL (png/jpeg/webp/gif) -> draw to white-bg PNG canvas
  if (trimmed.startsWith('data:image/')) {
    const res = await loadImageToPng(trimmed, maxWidthPt, maxHeightPt, false);
    if (res && res.pngBase64.startsWith('data:image/png;base64,')) {
      return res;
    }
    if (/^data:image\/(png|jpeg|jpg);base64,/i.test(trimmed)) {
      return { pngBase64: trimmed, widthPt: maxWidthPt, heightPt: fallbackH };
    }
    return { pngBase64: '', widthPt: 0, heightPt: 0 };
  }

  // 3. Relative path (/assets/...) or HTTP(S) URL -> fetch blob -> rasterize to PNG
  const direct = await loadImageToPng(trimmed, maxWidthPt, maxHeightPt, true);
  if (direct && direct.pngBase64.startsWith('data:image/png;base64,')) {
    return direct;
  }

  try {
    const resp = await fetch(trimmed);
    if (resp.ok) {
      const blob = await resp.blob();
      if (blob.type.includes('svg')) {
        const text = await blob.text();
        return convertSvgOrImageToPngBase64(text, maxWidthPt, maxHeightPt);
      }
      const objUrl = URL.createObjectURL(blob);
      try {
        const res = await loadImageToPng(objUrl, maxWidthPt, maxHeightPt, false);
        if (res && res.pngBase64.startsWith('data:image/png;base64,')) {
          return res;
        }
      } finally {
        URL.revokeObjectURL(objUrl);
      }
    }
  } catch {
    // ignore fetch error
  }

  return { pngBase64: '', widthPt: 0, heightPt: 0 };
}

function escapeHtml(text?: string): string {
  if (!text) return '';
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/**
 * Splits raw base64 string into 76-character chunks with \r\n as mandated by RFC 2045 for MIME.
 */
function formatBase64Chunks(base64Str: string): string {
  const clean = base64Str.replace(/^data:image\/[a-zA-Z0-9+]+;base64,/, '');
  const chunks = clean.match(/.{1,76}/g);
  return chunks ? chunks.join('\r\n') : clean;
}

export interface ExportWordDataOptions {
  plans: MasterPlanItem[];
  scheduleRows?: WeeklyMasterScheduleRow[];
  scheduleMerges?: ScheduleMergeRegion[];
  settings: SchoolSettings;
  week: number;
  includeSchedule?: boolean;
  weeklyThemes?: {
    qpanTheme?: string;
    ethicsTheme?: string;
    digitalTheme?: string;
  };
  filename?: string;
  format?: 'doc' | 'docx';
  approvalDate?: string;
  dateRange?: string;
  imageMaxHeightPt?: number;
  lessonPlanColWidths?: number[];
  scheduleColWidths?: number[];
  scheduleColumns?: ScheduleColumnDef[];
  scheduleCellStyles?: ScheduleCellStyleMap;
  /** Optional custom template blueprint. Leave undefined to auto-use active blueprint; pass null to force default 4-col layout. */
  layoutBlueprint?: CustomLayoutBlueprint | null;
}

interface EmbeddedImageMime {
  location: string;
  base64Data: string;
  rawBase64Url: string;
}

/**
 * Generates a clean, professional Microsoft Word document (.doc MHTML or .docx OpenXML)
 * directly from the structured data model.
 * 
 * CRITICAL REQUIREMENTS SATISFIED:
 * 1. Zero HTML form controls (<textarea>, <input>, <button>) - produces 100% pure text paragraphs and tables.
 * 2. Pre-rasterizes all technical movement illustrations and formation diagrams into standalone PNG base64 images.
 * 3. Compact proportional image dimensions (height 80-85pt) preventing massive 40-page vertical stretch.
 * 4. In .doc format, uses standard MHTML MIME Multipart/Related packaging with Content-Location mapping.
 * 5. In .docx format, packages via OpenXML zip with altChunk.
 * 6. Exact formatting matching Vietnamese Ministry of Education & GDPT 2018 guidelines (Times New Roman, A4 margins).
 */
export interface BuiltWordExportPackage {
  html: string;
  docxBlob: Blob;
  docBlob: Blob;
}

/**
 * Builds the complete lesson plan document package (clean HTML with inline PNG images,
 * OpenXML .docx Blob, and MHTML .doc Blob) without triggering an automatic browser download.
 * Used by both local Word export and direct Google Docs / Google Drive upload.
 */
export async function buildWordExportPackage(
  options: ExportWordDataOptions
): Promise<BuiltWordExportPackage> {
  const {
    plans,
    scheduleRows,
    scheduleMerges,
    scheduleCellStyles,
    settings,
    week,
    includeSchedule = true,
    weeklyThemes,
    filename = `KHDH_GDTC_Tuan_${week}.doc`,
    format = 'docx',
    approvalDate,
    dateRange: customDateRangeOption,
    imageMaxHeightPt = 105,
    lessonPlanColWidths,
    scheduleColWidths,
    scheduleColumns,
    layoutBlueprint
  } = options;

  const resolvedScheduleColumns: ScheduleColumnDef[] =
    scheduleColumns && scheduleColumns.length > 0
      ? normalizeScheduleColumnWidths(scheduleColumns)
      : loadSavedScheduleColumns(week);
  const resolvedScheduleMerges: ScheduleMergeRegion[] =
    scheduleMerges !== undefined
      ? scheduleMerges
      : scheduleRows && scheduleRows.length > 0
      ? resolveScheduleMergesForWeek(week, scheduleRows, resolvedScheduleColumns)
      : loadSavedScheduleMerges(week);
  const resolvedScheduleCellStyles: ScheduleCellStyleMap =
    scheduleCellStyles !== undefined ? scheduleCellStyles : loadSavedScheduleCellStyles(week);

  const activeBlueprint: CustomLayoutBlueprint | null =
    layoutBlueprint === undefined ? getActiveLayoutBlueprint() : layoutBlueprint;

  const resolvedLessonColWidths = lessonPlanColWidths
    ? normalizeColumnWidths(lessonPlanColWidths, 'lessonPlan')
    : getSavedLessonPlanColWidths();
  const rawResolvedScheduleColWidths = hasCustomScheduleColumns(resolvedScheduleColumns)
    ? resolvedScheduleColumns.map((c) => c.widthPct)
    : scheduleColWidths && scheduleColWidths.length === resolvedScheduleColumns.length
    ? normalizeColumnWidths(scheduleColWidths, 'weeklySchedule')
    : getSavedWeeklyScheduleColWidths();
  const resolvedScheduleColWidths = normalizeScheduleColumnWidths(
    resolvedScheduleColumns.map((col, idx) => ({
      ...col,
      widthPct: rawResolvedScheduleColWidths[idx] ?? col.widthPct
    }))
  ).map((col) => col.widthPct);

  const bpSpec = activeBlueprint ? COLUMN_MODE_SPECS[activeBlueprint.columnMode] : null;
  const bpWidths =
    activeBlueprint && bpSpec
      ? normalizeBlueprintWidths(activeBlueprint.columnWidths, bpSpec.colCount)
      : null;
  const bpHeaders =
    activeBlueprint && bpSpec
      ? bpSpec.defaultHeaders.map((def, idx) => activeBlueprint.columnHeaders[idx]?.trim() || def)
      : null;

  // Compute column percentage used by c1 / c3 / c4 depending on active blueprint
  const c1Pct = activeBlueprint && bpWidths
    ? activeBlueprint.columnMode === '5col_stt'
      ? bpWidths[1]
      : bpWidths[0]
    : resolvedLessonColWidths[0];
  const c3Pct = activeBlueprint && bpWidths
    ? activeBlueprint.columnMode === '2col_gv_hs'
      ? bpWidths[0]
      : activeBlueprint.columnMode === '2col_nd_tc'
      ? bpWidths[1]
      : activeBlueprint.columnMode === '3col_nd_lvd_tc'
      ? bpWidths[2]
      : activeBlueprint.columnMode === '3col_nd_gv_hs'
      ? bpWidths[1]
      : activeBlueprint.columnMode === '5col_stt'
      ? bpWidths[3]
      : bpWidths[2]
    : resolvedLessonColWidths[2];
  const c4Pct = activeBlueprint && bpWidths
    ? bpWidths[bpWidths.length - 1]
    : resolvedLessonColWidths[3];

  // Calibrated A4 printable table width: 595.3pt - 62.4pt (left 2.2cm) - 28.3pt (right 1.0cm) = ~505pt
  const PRINTABLE_TABLE_WIDTH_PT = 505;
  const effectiveBaseHeightPt = Math.max(66, Math.min(92, Math.round(imageMaxHeightPt * 0.82)));

  // Compute compact column-aware target image bounds (calibrated for ~27-28 A4 pages across 6 lessons)
  const col1InnerPt = Math.max(96, Math.round((PRINTABLE_TABLE_WIDTH_PT * c1Pct) / 100) - 10);
  const col1ImgMaxW = Math.min(182, Math.max(96, Math.round(col1InnerPt * 0.92)));
  const col1ImgMaxH = Math.min(94, Math.max(66, Math.round(effectiveBaseHeightPt * 1.04)));

  const col3InnerPt = Math.max(92, Math.round((PRINTABLE_TABLE_WIDTH_PT * c3Pct) / 100) - 10);
  const col3ImgMaxW = Math.min(170, Math.max(92, Math.round(col3InnerPt * 0.9)));
  const col3ImgMaxH = Math.min(82, Math.max(62, Math.round(effectiveBaseHeightPt * 0.92)));

  const col4InnerPt = Math.max(96, Math.round((PRINTABLE_TABLE_WIDTH_PT * c4Pct) / 100) - 10);
  const col4DiagMaxW = Math.min(176, Math.max(96, Math.round(col4InnerPt * 0.9)));
  const col4DiagMaxH = Math.min(80, Math.max(60, Math.round(effectiveBaseHeightPt * 0.88)));

  const isDocx = format === 'docx' || filename.toLowerCase().endsWith('.docx');

  // 1. Pre-process and rasterize all images across all plans with exact column-fitted bounds
  const processedPlans = await Promise.all(
    plans.map(async (plan) => {
      const standardizedRows = normalizeLessonRowsForCompactStandard(plan.rows, plan.grade, plan.title, plan.topic, plan.week);
      const processedRows = await Promise.all(
        standardizedRows.map(async (rawRow) => {
          const row = compactOverlongKnowledgeRow(sanitizeRowColumn1Media(rawRow, plan.grade, plan.title, plan.topic));
          let contentImgInfo: ProcessedWordImage = { pngBase64: '', widthPt: 0, heightPt: 0 };
          if (row.contentImgUrl) {
            contentImgInfo = await convertSvgOrImageToPngBase64(row.contentImgUrl, col1ImgMaxW, col1ImgMaxH);
          }

          // Gather content images (Column 1)
          const rawContentImages = (row.contentImages && row.contentImages.length > 0)
            ? row.contentImages
            : row.contentImgUrl
            ? [{ id: 'c_init', url: row.contentImgUrl, title: row.contentImgTitle || 'Ảnh động tác' }]
            : [];

          const processedContentImages = await Promise.all(
            rawContentImages.map(async (c) => {
              const info = await convertSvgOrImageToPngBase64(c.url, col1ImgMaxW, col1ImgMaxH);
              return {
                title: c.title,
                pngBase64: info.pngBase64,
                widthPt: info.widthPt || col1ImgMaxW,
                heightPt: info.heightPt || Math.round(col1ImgMaxW * 0.62)
              };
            })
          );

          // Gather diagrams from hsImages or hsImgUrl (Column 4)
          const rawDiagrams = row.hsImages && row.hsImages.length > 0
            ? row.hsImages
            : row.hsImgUrl
            ? [{ id: 'init', url: row.hsImgUrl, title: row.hsImgTitle || 'Sơ đồ đội hình' }]
            : [];

          const processedDiagrams = await Promise.all(
            rawDiagrams.map(async (d) => {
              const diagInfo = await convertSvgOrImageToPngBase64(d.url, col4DiagMaxW, col4DiagMaxH);
              return {
                title: d.title,
                pngBase64: diagInfo.pngBase64,
                widthPt: diagInfo.widthPt || col4DiagMaxW,
                heightPt: diagInfo.heightPt || Math.round(col4DiagMaxW * 0.67)
              };
            })
          );

          // Gather teacher diagrams (Column 3)
          const rawGvImages = (row.gvImages && row.gvImages.length > 0)
            ? row.gvImages
            : row.gvImgUrl
            ? [{ id: 'gv_init', url: row.gvImgUrl, title: row.gvImgTitle || 'Hình minh họa GV' }]
            : [];

          const processedGvImages = await Promise.all(
            rawGvImages.map(async (g) => {
              const gvInfo = await convertSvgOrImageToPngBase64(g.url, col3ImgMaxW, col3ImgMaxH);
              return {
                title: g.title,
                pngBase64: gvInfo.pngBase64,
                widthPt: gvInfo.widthPt || col3ImgMaxW,
                heightPt: gvInfo.heightPt || Math.round(col3ImgMaxW * 0.65)
              };
            })
          );

          // Gather all inline images per column so each matches its column width cleanly
          const inlineRasterizedMap: Record<string, ProcessedWordImage> = {};
          const rasterizeInlineList = async (
            items: Array<{ url: string }>,
            maxW: number,
            maxH: number,
            prefix: string
          ) => {
            for (const item of items) {
              const mapKey = `${prefix}:${item.url}`;
              if (!inlineRasterizedMap[mapKey]) {
                inlineRasterizedMap[mapKey] = await convertSvgOrImageToPngBase64(item.url, maxW, maxH);
              }
            }
          };

          await rasterizeInlineList(extractAllInlineImages(row.content || ''), col1ImgMaxW, col1ImgMaxH, 'c1');
          await rasterizeInlineList(extractAllInlineImages(row.gv || ''), col3ImgMaxW, col3ImgMaxH, 'c3');
          await rasterizeInlineList(extractAllInlineImages(row.hs || ''), col4DiagMaxW, col4DiagMaxH, 'c4');

          return {
            ...row,
            contentImgPng: contentImgInfo.pngBase64,
            contentImgWidth: contentImgInfo.widthPt || col1ImgMaxW,
            contentImgHeight: contentImgInfo.heightPt || Math.round(col1ImgMaxW * 0.62),
            contentImagesProcessed: processedContentImages,
            gvImagesProcessed: processedGvImages,
            diagrams: processedDiagrams,
            inlineRasterizedMap
          };
        })
      );

      return {
        ...plan,
        processedRows
      };
    })
  );

  // 2. Track embedded images for MHTML MIME container
  const embeddedImages: EmbeddedImageMime[] = [];
  let imgCounter = 0;

  const registerImage = (pngBase64: string): string => {
    if (!pngBase64) return '';
    imgCounter++;
    const imgLocation = `file:///C:/gdtc_img_${imgCounter}.png`;
    embeddedImages.push({
      location: imgLocation,
      base64Data: formatBase64Chunks(pngBase64),
      rawBase64Url: pngBase64
    });
    // In docx mode, Word supports data:image/png;base64 directly inside afchunk; in .doc MHTML mode it requires the file:/// location
    return isDocx ? pngBase64 : imgLocation;
  };

  // 3. Build Word HTML structure
  let bodyContent = '';
  const schoolNameUpper = (settings.schoolName || '').trim().toUpperCase();
  const departmentNameUpper = (settings.departmentName || '').trim().toUpperCase();
  const teacherNameUpper = (settings.teacherName || '').trim().toUpperCase();
  const schoolYearClean = (settings.schoolYear || '').trim() || '2026 - 2027';
  const isWeeklyBooklet = Boolean(includeSchedule && scheduleRows && scheduleRows.length > 0);

  // Page 1: Synchronized Cover Page (Trang bìa) for Weekly Booklet exports
  if (isWeeklyBooklet) {
    const firstPlan = plans[0];
    const coverDateRange = customDateRangeOption || firstPlan?.dateRange || `Tuần ${week}`;
    bodyContent += `
      <!-- TRANG BÌA TỰ ĐỘNG ĐỒNG BỘ TỪ CÀI ĐẶT -->
      <table border="0" cellspacing="0" cellpadding="0" style="width: 100%; height: 730pt; border: 3pt double #1e3a8a; border-collapse: collapse;">
        <tr>
          <td style="vertical-align: middle; text-align: center; padding: 28pt 24pt; border: none;">
            ${departmentNameUpper ? `<p style="margin: 0 0 3pt 0; font-size: 13pt; font-weight: bold; text-transform: uppercase;">${escapeHtml(departmentNameUpper)}</p>` : ''}
            ${schoolNameUpper ? `<p style="margin: 0 0 6pt 0; font-size: 14pt; font-weight: bold; text-transform: uppercase;">${escapeHtml(schoolNameUpper)}</p>` : ''}
            <p style="margin: 0; font-size: 11pt; color: #1e3a8a;">──────  ❖  ──────</p>

            <p style="margin: 115pt 0 8pt 0; font-size: 26pt; font-weight: bold; color: #1e3a8a; text-transform: uppercase;">
              KẾ HOẠCH BÀI DẠY
            </p>
            <p style="margin: 0 0 12pt 0; font-size: 18pt; font-weight: bold; color: #1e3a8a; text-transform: uppercase;">
              MÔN GIÁO DỤC THỂ CHẤT
            </p>
            <p style="margin: 4pt 0 6pt 0; font-size: 22pt; font-weight: bold; color: #000;">
              TUẦN ${week}
            </p>
            <p style="margin: 0; font-size: 12pt; font-style: italic; color: #444;">
              (${escapeHtml(coverDateRange)})
            </p>

            <p style="margin: 95pt 0 6pt 0; font-size: 14pt; font-weight: bold;">
              GIÁO VIÊN:
            </p>
            <p style="margin: 0; font-size: 16pt; font-weight: bold; text-transform: uppercase;">
              ${escapeHtml(teacherNameUpper || '................................................')}
            </p>

            <p style="margin: 145pt 0 0 0; font-size: 13.5pt; font-weight: bold; color: #1e3a8a;">
              NĂM HỌC ${escapeHtml(schoolYearClean)}
            </p>
          </td>
        </tr>
      </table>
      <br clear="all" style="page-break-before: always;" />
    `;
  }

  // Kế Hoạch Tuần Chung (if includeSchedule and scheduleRows exist)
  if (includeSchedule && scheduleRows && scheduleRows.length > 0) {
    const firstPlan = plans[0];
    const dateRange = customDateRangeOption || firstPlan?.dateRange || `Tuần ${week}`;

    bodyContent += `
      <!-- KẾ HOẠCH DẠY HỌC TUẦN CHUNG -->
      <div style="text-align: center; margin: 10pt 0 10pt 0;">
        <h2 style="margin: 0; font-size: 14pt; font-weight: bold; text-transform: uppercase; color: #000;">
          KẾ HOẠCH DẠY HỌC MÔN GIÁO DỤC THỂ CHẤT
        </h2>
        <p style="margin: 3pt 0 0 0; font-size: 13pt; font-weight: bold;">
          TUẦN ${week}
        </p>
        <p style="margin: 2pt 0 0 0; font-size: 11pt; font-style: italic;">
          (${escapeHtml(dateRange)})
        </p>
      </div>

      <table border="1" cellspacing="0" cellpadding="5" style="border-collapse: collapse; table-layout: fixed; mso-table-layout-alt: fixed; width: 100%; border: 1pt solid #000; margin-top: 10pt;">
        <colgroup>
          ${resolvedScheduleColWidths.map((w) => `<col style="width: ${w}%;" />`).join('')}
        </colgroup>
        <thead>
          <tr style="background-color: #f2f2f2; font-weight: bold; text-align: center; font-size: 11pt;">
            ${resolvedScheduleColumns
              .map((col, idx) => {
                const w = resolvedScheduleColWidths[idx] ?? col.widthPct;
                const isNarrow = col.builtInKey === 'period' || col.builtInKey === 'className' || col.builtInKey === 'ppct';
                const pad = isNarrow
                  ? '5pt 2pt'
                  : col.builtInKey === 'lessonTitle' || col.builtInKey === 'integrationNotes'
                  ? '5pt 5pt'
                  : '5pt 4pt';
                const nowrapCss = isNarrow ? ' white-space: nowrap; font-size: 10pt;' : '';
                return `<th width="${w}%" style="border: 1pt solid #000; padding: ${pad}; width: ${w}%;${nowrapCss}">${escapeHtml(col.label)}</th>`;
              })
              .join('')}
          </tr>
        </thead>
        <tbody>
          ${(() => {
            const colCount = resolvedScheduleColumns.length;
            const mergeGrid = buildScheduleMergeGrid(scheduleRows, resolvedScheduleMerges, colCount);
            return scheduleRows
              .map((sr, rIdx) => {
                const tds: string[] = [];
                for (let cIdx = 0; cIdx < colCount; cIdx++) {
                  const cell = mergeGrid[rIdx][cIdx];
                  if (cell.hidden) continue;
                  const colDef = resolvedScheduleColumns[cIdx];
                  const widthPct = sumSpannedWidths(resolvedScheduleColWidths, cIdx, cell.colSpan);
                  const rawText =
                    cell.colSpan > 1 && cell.region?.mergedText !== undefined
                      ? cell.region.mergedText
                      : getRowCellRawText(sr, cIdx, resolvedScheduleColumns);
                  const htmlText = escapeHtml(rawText).replace(/\n/g, '<br/>');
                  const rowSpanAttr = cell.rowSpan > 1 ? ` rowspan="${cell.rowSpan}"` : '';
                  const colSpanAttr = cell.colSpan > 1 ? ` colspan="${cell.colSpan}"` : '';
                  const cs = resolvedScheduleCellStyles[getScheduleCellStyleKey(sr.id, cIdx)];
                  const vAlignStyle =
                    cs?.vAlign === 'top'
                      ? 'vertical-align: top;'
                      : cs?.vAlign === 'bottom'
                      ? 'vertical-align: bottom;'
                      : cs?.vAlign === 'middle' || cell.rowSpan > 1 || cell.colSpan > 1
                      ? 'vertical-align: middle;'
                      : 'vertical-align: top;';
                  const defaultPad =
                    colDef?.builtInKey === 'period' || colDef?.builtInKey === 'className' || colDef?.builtInKey === 'ppct'
                      ? '5pt 3pt'
                      : colDef?.builtInKey === 'lessonTitle' || colDef?.builtInKey === 'integrationNotes'
                      ? '5pt 5pt'
                      : '5pt 4pt';
                  const defaultAlign = colDef?.defaultAlign || 'left';
                  const defaultBoldCss = colDef?.defaultBold ? ' font-weight: bold;' : '';
                  const baseStyle =
                    cell.colSpan > 1
                      ? 'padding: 5pt 5pt; text-align: center; font-weight: bold;'
                      : `padding: ${defaultPad}; text-align: ${defaultAlign};${defaultBoldCss}`;
                  const customCssParts: string[] = [];
                  if (cs?.bold === true) customCssParts.push('font-weight: bold;');
                  if (cs?.bold === false) customCssParts.push('font-weight: normal;');
                  if (cs?.italic) customCssParts.push('font-style: italic;');
                  if (cs?.underline) customCssParts.push('text-decoration: underline;');
                  if (cs?.align) customCssParts.push(`text-align: ${cs.align};`);
                  if (cs?.fontSize) customCssParts.push(`font-size: ${cs.fontSize}pt;`);
                  if (cs?.textColor) customCssParts.push(`color: ${cs.textColor};`);
                  if (cs?.bgColor) customCssParts.push(`background-color: ${cs.bgColor};`);
                  tds.push(
                    `<td width="${widthPct}%"${rowSpanAttr}${colSpanAttr} style="border: 1pt solid #000; width: ${widthPct}%; ${baseStyle} ${vAlignStyle} ${customCssParts.join(' ')}">${htmlText}</td>`
                  );
                }
                return `<tr style="font-size: 11pt;">${tds.join('')}</tr>`;
              })
              .join('');
          })()}
        </tbody>
      </table>

      <!-- Ngắt trang sang giáo án từng khối -->
      <br clear="all" style="page-break-before: always; mso-break-type: section-break;" />
    `;
  }

  // Next: Each Grade's Lesson Plan
  const uniquePlanWeeks = new Set(processedPlans.map((p) => Number(p.week)));
  const isSingleWeekExport = uniquePlanWeeks.size <= 1;

  processedPlans.forEach((plan, planIdx) => {
    const bpSec1 = activeBlueprint?.sectionHeadings?.sec1 || 'I. YÊU CẦU CẦN ĐẠT';
    const bpSec2 = activeBlueprint?.sectionHeadings?.sec2 || 'II. ĐỊA ĐIỂM – PHƯƠNG TIỆN';
    const bpSec3 = activeBlueprint?.sectionHeadings?.sec3 || 'III. HOẠT ĐỘNG DẠY HỌC CHỦ YẾU';
    const bpSec4 = activeBlueprint?.sectionHeadings?.sec4 || 'IV. ĐIỀU CHỈNH SAU BÀI DẠY';
    const showSec4 = activeBlueprint ? activeBlueprint.sectionHeadings.showSec4 !== false : true;
    const docTitlePrefix = activeBlueprint?.headerBlock?.documentTitlePrefix?.trim() || 'KẾ HOẠCH BÀI DẠY';
    const resolvedPlanDateRange =
      (isSingleWeekExport && customDateRangeOption ? customDateRangeOption : plan.dateRange) ||
      customDateRangeOption ||
      `Tuần ${plan.week}`;

    const topAdminHeaderHtml =
      activeBlueprint && (activeBlueprint.headerBlock.showNationalMotto || activeBlueprint.headerBlock.showSchoolHeader)
        ? `
      <table border="0" cellspacing="0" cellpadding="2" style="width: 100%; border: none; margin-bottom: 10pt;">
        <tr>
          <td style="width: ${activeBlueprint.headerBlock.showNationalMotto ? '46%' : '100%'}; border: none; text-align: ${activeBlueprint.headerBlock.showNationalMotto ? 'center' : 'left'}; vertical-align: top; font-size: 10.5pt;">
            ${
              activeBlueprint.headerBlock.showSchoolHeader
                ? `<p style="margin: 0; font-weight: bold; text-transform: uppercase;">${escapeHtml(
                    activeBlueprint.headerBlock.topLeftLine1 || settings.schoolName || 'TRƯỜNG TIỂU HỌC'
                  )}</p>
                   <p style="margin: 2pt 0 0 0; font-weight: bold; text-transform: uppercase;">${escapeHtml(
                     activeBlueprint.headerBlock.topLeftLine2 || settings.departmentName || 'TỔ CHUYÊN MÔN'
                   )}</p>`
                : ''
            }
          </td>
          ${
            activeBlueprint.headerBlock.showNationalMotto
              ? `<td style="width: 54%; border: none; text-align: center; vertical-align: top; font-size: 10.5pt;">
                  <p style="margin: 0; font-weight: bold; text-transform: uppercase;">CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</p>
                  <p style="margin: 2pt 0 0 0; font-weight: bold; text-decoration: underline;">Độc lập – Tự do – Hạnh phúc</p>
                </td>`
              : ''
          }
        </tr>
      </table>
      `
        : '';

    const teacherMetaHtml = '';

    bodyContent += `
      <!-- KẾ HOẠCH BÀI DẠY KHỐI ${plan.grade} -->
      ${topAdminHeaderHtml}
      <div style="text-align: center; margin: 6pt 0 9pt 0;">
        <h2 style="margin: 0; font-size: 13pt; font-weight: bold; text-transform: uppercase;">
          ${escapeHtml(docTitlePrefix)} TUẦN ${plan.week} – KHỐI ${plan.grade}
        </h2>
        <p style="margin: 1.5pt 0 4pt 0; font-size: 10.5pt; font-style: italic;">
          (${escapeHtml(resolvedPlanDateRange)})
        </p>
        <p style="margin: 0; font-size: 12pt; font-weight: bold; color: #1e3a8a;">
          ${escapeHtml(cleanTopicForDisplay(plan.topic, plan.grade))}&nbsp;&nbsp;&nbsp;&nbsp;TIẾT ${plan.lessonNum}
        </p>
        <p style="margin: 2.5pt 0 0 0; font-size: 12.5pt; font-weight: bold;">
          ${escapeHtml(cleanLessonTitleForHeader(plan.title))}
        </p>
        ${teacherMetaHtml}
      </div>

      <!-- I. YÊU CẦU CẦN ĐẠT -->
      <div style="margin-bottom: 8pt;">
        <p style="font-size: 12pt; font-weight: bold; margin: 4pt 0 2pt 0; text-transform: uppercase;">
          ${escapeHtml(bpSec1)}
        </p>

        <p style="font-size: 11pt; font-weight: bold; margin: 3pt 0 1pt 0;">1. Năng lực đặc thù</p>
        <p style="font-size: 11pt; margin: 1.5pt 0 1.5pt 14pt;">
          - <i>Năng lực chăm sóc sức khỏe:</i> ${escapeHtml(plan.specialCompetencies?.healthCare || 'Biết chuẩn bị trang phục, giày tập, vệ sinh sân tập và thực hiện các yêu cầu an toàn trước, trong, sau khi tập luyện.')}
        </p>
        <p style="font-size: 11pt; margin: 1.5pt 0 1.5pt 14pt;">
          - <i>Năng lực vận động cơ bản:</i> ${escapeHtml(plan.specialCompetencies?.basicMovement || 'Thực hiện được động tác theo khẩu lệnh và biết giữ khoảng cách an toàn khi thực hiện.')}
        </p>
        <p style="font-size: 11pt; margin: 1.5pt 0 1.5pt 14pt;">
          - <i>Năng lực thể dục thể thao:</i> ${escapeHtml(plan.specialCompetencies?.sportsCompetency || 'Biết quan sát tranh ảnh SGK, học liệu số/video minh họa hoặc động tác mẫu của GV; biết tự điều chỉnh động tác khi luyện tập.')}
        </p>
        <p style="font-size: 11pt; margin: 1.5pt 0 1.5pt 14pt; color: #78350f;">
          * <i>Học sinh khuyết tật:</i> ${escapeHtml(plan.specialCompetencies?.disabledStudents || 'Tuỳ tình hình của HS mà GV linh hoạt áp dụng với tinh thần học hoà nhập. Có thể giao những việc mà học sinh thích thú như bắt, tập theo các động tác của GV một cách đơn giản nhất. Tham gia các trò chơi cùng bạn.')}
        </p>

        <p style="font-size: 11pt; font-weight: bold; margin: 4pt 0 1pt 0;">2. Năng lực chung</p>
        <p style="font-size: 11pt; margin: 1.5pt 0 1.5pt 14pt;">
          - <i>Tự chủ và tự học:</i> ${escapeHtml(plan.generalCompetencies?.autonomy || 'Chủ động chuẩn bị SGK, trang phục, dụng cụ cá nhân; lắng nghe hướng dẫn, tự giác luyện tập và tự điều chỉnh lỗi sai.')}
        </p>
        <p style="font-size: 11pt; margin: 1.5pt 0 1.5pt 14pt;">
          - <i>Giao tiếp và hợp tác:</i> ${escapeHtml(plan.generalCompetencies?.collaboration || 'Biết phối hợp với bạn, tổ/nhóm; chấp hành phân công, hỗ trợ bạn trong quá trình tập luyện và tham gia trò chơi.')}
        </p>
        <p style="font-size: 11pt; margin: 1.5pt 0 1.5pt 14pt;">
          - <i>Giải quyết vấn đề và sáng tạo:</i> ${escapeHtml(plan.generalCompetencies?.problemSolving || 'Biết quan sát, nhận xét tình huống vận động đơn giản; phát hiện lỗi sai thường gặp và lựa chọn cách thực hiện an toàn, phù hợp.')}
        </p>
        <p style="font-size: 11pt; margin: 1.5pt 0 1.5pt 14pt; color: #78350f;">
          * <i>Học sinh khuyết tật:</i> ${escapeHtml(plan.generalCompetencies?.disabledStudents || 'Tuỳ tình hình tiến bộ của HS mà GV linh hoạt áp dụng với tinh thần học hoà nhập.')}
        </p>

        <p style="font-size: 11pt; font-weight: bold; margin: 4pt 0 1pt 0;">3. Phẩm chất</p>
        <p style="font-size: 11pt; margin: 1.5pt 0 1.5pt 14pt;">
          - <i>Chăm chỉ:</i> ${escapeHtml(plan.qualities?.diligence || 'Tích cực, tự giác trong tập luyện, hoạt động tập thể và rèn luyện thể dục thể thao hằng ngày.')}
        </p>
        <p style="font-size: 11pt; margin: 1.5pt 0 1.5pt 14pt;">
          - <i>Trung thực:</i> ${escapeHtml(plan.qualities?.honesty || 'Thực hiện đúng luật chơi, đúng hiệu lệnh; nhận xét kết quả luyện tập của bản thân và bạn một cách trung thực.')}
        </p>
        <p style="font-size: 11pt; margin: 1.5pt 0 1.5pt 14pt;">
          - <i>Trách nhiệm, nhân ái:</i> ${escapeHtml(plan.qualities?.responsibility || 'Có trách nhiệm bảo đảm an toàn cho bản thân và bạn; đoàn kết, tôn trọng, giúp đỡ bạn khi luyện tập.')}
        </p>
        <p style="font-size: 11pt; margin: 1.5pt 0 1.5pt 14pt; color: #78350f;">
          * <i>Học sinh khuyết tật:</i> ${escapeHtml(plan.qualities?.disabledStudents || 'Tuỳ tình hình tiến bộ của HS mà GV linh hoạt áp dụng với tinh thần học hoà nhập.')}
        </p>

        ${(() => {
          const officialInteg = buildMasterPlanIntegrationsFromAddress(
            plan.grade,
            plan.week,
            plan.lessonNum,
            plan.title
          );
          const isStaleFallbackText = (t: string) =>
            /Giữ khoảng cách an toàn khi tập luyện,\s*hợp tác thân thiện với bạn và giữ gìn vệ sinh sân bãi sạch đẹp/i.test(t) ||
            /Rèn ý thức tự giác,\s*hợp tác với bạn,\s*tuân thủ quy tắc an toàn khi tập luyện và chơi trò chơi/i.test(t) ||
            /Giữ gìn vệ sinh sân tập sạch sẽ,\s*thu dọn và bảo quản dụng cụ đúng nơi quy định sau tiết học/i.test(t) ||
            /Quan sát tranh ảnh\/học liệu số minh họa tư thế bài học an toàn theo hướng dẫn của giáo viên/i.test(t);

          const rawPrimaryContent = (plan.integrations?.addressContent || officialInteg.addressContent || '').trim();
          const primaryContent = isStaleFallbackText(rawPrimaryContent) ? '' : rawPrimaryContent;
          const primaryLabel = (plan.integrations?.addressLabel || officialInteg.addressLabel || 'Tích hợp').trim();
          const isGeneralKnowledgeLabel = /kiến thức chung|vệ sinh\s*&\s*dinh dưỡng/i.test(primaryLabel);
          const normPrimary = primaryContent.toLowerCase();
          const digitalSkill = (plan.integrations?.digitalSkill || officialInteg.digitalSkill || '').trim();
          const rawDigitalDesc = (plan.integrations?.digitalDescription || officialInteg.digitalDescription || '').trim();
          const digitalDesc = isStaleFallbackText(rawDigitalDesc) ? '' : rawDigitalDesc;
          const rawLifeSkills = (plan.integrations?.lifeSkills || officialInteg.lifeSkills || '').trim();
          const lifeSkills = isStaleFallbackText(rawLifeSkills) ? '' : rawLifeSkills;
          const rawEnvText = (plan.integrations?.environmentalEducation || officialInteg.environmentalEducation || '').trim();
          const envText = isStaleFallbackText(rawEnvText) ? '' : rawEnvText;

          const paragraphs: string[] = [];
          if (primaryContent && !isGeneralKnowledgeLabel) {
            paragraphs.push(
              `<p style="font-size: 11pt; margin: 1.5pt 0 1.5pt 14pt;">- <i>${escapeHtml(primaryLabel)}:</i> ${escapeHtml(primaryContent)}</p>`
            );
          }

          if (paragraphs.length < 2 && digitalDesc && digitalDesc.toLowerCase() !== normPrimary) {
            paragraphs.push(
              `<p style="font-size: 11pt; margin: 1.5pt 0 1.5pt 14pt;">- <i>Năng lực số${digitalSkill ? ` (${escapeHtml(digitalSkill)})` : ''}:</i> ${escapeHtml(digitalDesc)}</p>`
            );
          }

          if (
            paragraphs.length < 2 &&
            lifeSkills &&
            lifeSkills.toLowerCase() !== normPrimary &&
            lifeSkills.toLowerCase() !== digitalDesc.toLowerCase()
          ) {
            paragraphs.push(
              `<p style="font-size: 11pt; margin: 1.5pt 0 1.5pt 14pt;">- <i>Kỹ năng sống &amp; An toàn:</i> ${escapeHtml(lifeSkills)}</p>`
            );
          }

          if (
            paragraphs.length < 2 &&
            envText &&
            envText.toLowerCase() !== normPrimary &&
            envText.toLowerCase() !== lifeSkills.toLowerCase()
          ) {
            paragraphs.push(
              `<p style="font-size: 11pt; margin: 1.5pt 0 1.5pt 14pt;">- <i>Bảo vệ môi trường:</i> ${escapeHtml(envText)}</p>`
            );
          }

          return paragraphs.length > 0
            ? `<p style="font-size: 11pt; font-weight: bold; margin: 4pt 0 1pt 0;">4. Tích hợp</p>\n        ${paragraphs.slice(0, 2).join('\n        ')}`
            : '';
        })()}
      </div>

      <!-- II. ĐỊA ĐIỂM – PHƯƠNG TIỆN -->
      <div style="margin-bottom: 8pt;">
        <p style="font-size: 12pt; font-weight: bold; margin: 4pt 0 2pt 0; text-transform: uppercase;">
          ${escapeHtml(bpSec2)}
        </p>
        <p style="font-size: 11pt; margin: 1.5pt 0 1.5pt 14pt;">
          <b>1. Địa điểm:</b> ${escapeHtml(plan.locationEquipment?.location || 'Sân trường bằng phẳng, sạch sẽ, an toàn.')}
        </p>
        <p style="font-size: 11pt; margin: 1.5pt 0 1.5pt 14pt;">
          <b>2. Phương tiện:</b>
        </p>
        <p style="font-size: 11pt; margin: 1.5pt 0 1.5pt 26pt;">
          + <i>Đối với giáo viên:</i> ${escapeHtml(plan.locationEquipment?.teacherTools || 'Tranh ảnh động tác SGK, còi thể thao, kế hoạch bài dạy.')}
        </p>
        <p style="font-size: 11pt; margin: 1.5pt 0 1.5pt 26pt;">
          + <i>Đối với học sinh:</i> ${escapeHtml(plan.locationEquipment?.studentTools || 'Trang phục thể thao gọn gàng, giày ba-ta vừa chân.')}
        </p>
      </div>

      <!-- III. HOẠT ĐỘNG DẠY HỌC CHỦ YẾU -->
      <div style="margin-bottom: 8pt;">
        <p style="font-size: 12pt; font-weight: bold; margin: 4pt 0 3pt 0; text-transform: uppercase;">
          ${escapeHtml(bpSec3)}
        </p>

        ${(() => {
          const tableWidths = activeBlueprint && bpWidths ? bpWidths : resolvedLessonColWidths;
          const tableHeaders =
            activeBlueprint && bpHeaders
              ? bpHeaders
              : [
                  'Nội Dung / Kỹ Thuật Động Tác',
                  'LVĐ',
                  'Hoạt Động Của Giáo Viên',
                  'Hoạt Động Của Học Sinh / Sơ Đồ'
                ];
          return `
        <table border="1" cellspacing="0" cellpadding="3" style="border-collapse: collapse; table-layout: fixed; mso-table-layout-alt: fixed; width: 100%; border: 1pt solid #000;">
          <colgroup>
            ${tableWidths.map((w) => `<col style="width: ${w}%;" />`).join('')}
          </colgroup>
          <thead>
            <tr style="background-color: #f2f2f2; font-weight: bold; text-align: center; font-size: 10.5pt;">
              ${tableHeaders
                .map(
                  (hdr, idx) =>
                    `<th width="${tableWidths[idx]}%" style="border: 1pt solid #000; padding: ${tableWidths[idx] <= 10 ? '3.5pt 2.5pt' : '3.5pt 4pt'}; width: ${tableWidths[idx]}%;">${escapeHtml(hdr)}</th>`
                )
                .join('')}
            </tr>
          </thead>
          <tbody>
            ${plan.processedRows.map((row: any, rowIdx: number) => {
              const diagramsWithSrc = (row.diagrams || []).map((d: any) => ({
                title: d.title,
                src: registerImage(d.pngBase64),
                widthPt: d.widthPt,
                heightPt: d.heightPt
              }));

              const renderWordTextWithInline = (rawText: string, colPrefix: 'c1' | 'c3' | 'c4', fallbackW: number, fallbackH: number) => {
                const segments = parseInlineTextSegments(rawText || '');
                return segments.map((seg) => {
                  if (seg.type === 'text') {
                    return escapeHtml(seg.text).replace(/\n/g, '<br/>');
                  }
                  const raster = (row.inlineRasterizedMap || {})[`${colPrefix}:${seg.url}`];
                  const src = raster?.pngBase64 ? registerImage(raster.pngBase64) : '';
                  if (!src) return '';
                  const wPt = raster?.widthPt || fallbackW;
                  const hPt = raster?.heightPt || fallbackH;
                  return `
                    <div style="text-align: center; margin: 2pt 0; page-break-inside: avoid;">
                      <img src="${src}" width="${ptToWordPx(wPt)}" height="${ptToWordPx(hPt)}" style="width: ${wPt}pt; height: ${hPt}pt; display: block; margin: 1pt auto; border: 1px solid #e2e8f0; border-radius: 3px;" />
                    </div>
                  `;
                }).join('');
              };

              // Column 1 Content: place attached images immediately AFTER content/movement/practice/game/Vận dụng headings (no captions)
              const col1Segments = splitColumn1ContentForMedia(
                row.content || '',
                (row.contentImagesProcessed || []) as Array<{
                  title?: string;
                  pngBase64: string;
                  widthPt: number;
                  heightPt: number;
                }>
              );
              const col1FlowHtml = col1Segments
                .map((seg) => {
                  if (seg.type === 'text') {
                    return `<div>${renderWordTextWithInline(seg.text, 'c1', col1ImgMaxW, Math.round(col1ImgMaxW * 0.6))}</div>`;
                  }
                  return seg.images
                    .map((c) => {
                      const wPt = c.widthPt || col1ImgMaxW;
                      const hPt = c.heightPt || Math.round(col1ImgMaxW * 0.6);
                      return `
                <div style="text-align: center; margin: 2pt 0 3pt 0; page-break-inside: avoid;">
                  <img src="${registerImage(c.pngBase64)}" width="${ptToWordPx(wPt)}" height="${ptToWordPx(hPt)}" style="width: ${wPt}pt; height: ${hPt}pt; display: block; margin: 1pt auto; border: 1px solid #e2e8f0; border-radius: 3px;" />
                </div>
              `;
                    })
                    .join('');
                })
                .join('');

              // Column 3 GV (no captions)
              const col3TextHtml = renderWordTextWithInline(row.gv, 'c3', col3ImgMaxW, Math.round(col3ImgMaxW * 0.62));
              const col3AttachedHtml = (row.gvImagesProcessed || []).map((g: any) => {
                const wPt = g.widthPt || col3ImgMaxW;
                const hPt = g.heightPt || Math.round(col3ImgMaxW * 0.62);
                return `
                <div style="text-align: center; margin: 2pt 0 3pt 0; page-break-inside: avoid;">
                  <img src="${registerImage(g.pngBase64)}" width="${ptToWordPx(wPt)}" height="${ptToWordPx(hPt)}" style="width: ${wPt}pt; height: ${hPt}pt; display: block; margin: 1pt auto; border: 1px solid #e2e8f0; border-radius: 3px;" />
                </div>
              `;
              }).join('');

              // Column 4 HS & Diagrams (no captions)
              const col4TextHtml = renderWordTextWithInline(row.hs, 'c4', col4DiagMaxW, Math.round(col4DiagMaxW * 0.56));
              const col4DiagramsHtml = diagramsWithSrc.length > 0 ? `
                <div style="margin-top: 2pt;">
                  ${diagramsWithSrc.map((d: any) => {
                    const wPt = d.widthPt || col4DiagMaxW;
                    const hPt = d.heightPt || Math.round(col4DiagMaxW * 0.56);
                    return `
                    <div style="text-align: center; margin-top: 2pt; page-break-inside: avoid;">
                      <img src="${d.src}" width="${ptToWordPx(wPt)}" height="${ptToWordPx(hPt)}" style="width: ${wPt}pt; height: ${hPt}pt; display: block; margin: 1pt auto; border: 1px solid #d1d5db; border-radius: 3px;" />
                    </div>
                  `;
                  }).join('')}
                </div>
              ` : '';

              if (activeBlueprint && activeBlueprint.columnMode !== '4col_standard' && bpWidths) {
                const projectedCells = projectRowForBlueprint(row, rowIdx, activeBlueprint.columnMode);
                const blockHtmlBySource = (sourceCol: 'stt' | 'c1' | 'lvd' | 'c3' | 'c4', textVal?: string) => {
                  if (sourceCol === 'stt') return `<b>${escapeHtml(textVal || String(rowIdx + 1))}</b>`;
                  if (sourceCol === 'c1') return col1FlowHtml;
                  if (sourceCol === 'lvd') return `<b>${escapeHtml((row.lvd || '').trim()).replace(/\n/g, '<br/>')}</b>`;
                  if (sourceCol === 'c3') return `<div>${col3TextHtml}</div>${col3AttachedHtml}`;
                  return `<div>${col4TextHtml}</div>${col4DiagramsHtml}`;
                };

                return `
                  <tr style="font-size: 10.5pt; vertical-align: top;">
                    ${projectedCells
                      .map((cell, cIdx) => {
                        const w = bpWidths[cIdx] ?? 25;
                        const inner = cell.blocks
                          .map((blk, bIdx) => {
                            const content = blockHtmlBySource(blk.sourceCol, blk.text);
                            const badgeHtml = blk.badge
                              ? `<p style="font-size: 10pt; font-weight: bold; margin: ${bIdx === 0 ? '0' : '4pt'} 0 1.5pt 0; color: #1e3a8a;">• ${escapeHtml(blk.badge)}:</p>`
                              : '';
                            return `${badgeHtml}${content}`;
                          })
                          .join('');
                        return `<td width="${w}%" style="border: 1pt solid #000; padding: ${w <= 10 ? '3.5pt 2.5pt' : '3.5pt 4pt'}; width: ${w}%; vertical-align: top; text-align: ${cell.align}; ${cell.bold ? 'font-weight: bold;' : ''}">${inner}</td>`;
                      })
                      .join('')}
                  </tr>
                `;
              }

              return `
                <tr style="font-size: 10.5pt; vertical-align: top;">
                  <!-- Cột 1: Nội dung & Ảnh kỹ thuật -->
                  <td width="${tableWidths[0]}%" style="border: 1pt solid #000; padding: 3.5pt 4pt; width: ${tableWidths[0]}%; vertical-align: top; text-align: left;">
                    ${col1FlowHtml}
                  </td>

                  <!-- Cột 2: LVĐ -->
                  <td width="${tableWidths[1]}%" style="border: 1pt solid #000; padding: 3.5pt 2.5pt; width: ${tableWidths[1]}%; vertical-align: top; text-align: center; font-weight: bold;">
                    ${escapeHtml((row.lvd || '').trim()).replace(/\n/g, '<br/>')}
                  </td>

                  <!-- Cột 3: HĐ của GV -->
                  <td width="${tableWidths[2]}%" style="border: 1pt solid #000; padding: 3.5pt 4pt; width: ${tableWidths[2]}%; vertical-align: top; text-align: left;">
                    <div>${col3TextHtml}</div>
                    ${col3AttachedHtml}
                  </td>

                  <!-- Cột 4: HĐ của HS & SƠ ĐỒ ĐỘI HÌNH -->
                  <td width="${tableWidths[3]}%" style="border: 1pt solid #000; padding: 3.5pt 4pt; width: ${tableWidths[3]}%; vertical-align: top; text-align: left;">
                    <div>${col4TextHtml}</div>
                    ${col4DiagramsHtml}
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
          `;
        })()}
      </div>

      ${
        showSec4
          ? (() => {
              const adjText = (plan.postLessonAdjustment || '').trim();
              const dottedLine = '…………………………………………………………………………………………………………………………………………………………………………………………';
              return `<!-- IV. ĐIỀU CHỈNH SAU BÀI DẠY -->
      <div style="margin-bottom: 14pt; page-break-inside: avoid;">
        <p style="font-size: 12.5pt; font-weight: bold; margin: 6pt 0 3pt 0; text-transform: uppercase;">
          ${escapeHtml(bpSec4)}
        </p>
        ${
          adjText
            ? `<p style="font-size: 11pt; font-style: italic; margin: 2pt 0 8pt 15pt; color: #444;">${escapeHtml(adjText)}</p>`
            : `<p style="font-size: 11pt; font-style: italic; margin: 2pt 0 4pt 15pt; color: #444;">${dottedLine}</p>
        <p style="font-size: 11pt; font-style: italic; margin: 2pt 0 8pt 15pt; color: #444;">${dottedLine}</p>`
        }
      </div>`;
            })()
          : ''
      }

      ${
        isIntlStandardViEnabled()
          ? renderInternationalStandardPackHtml(
              buildInternationalStandardPackVi({
                level: 'primary',
                grade: Number(plan.grade) || 1,
                topic: cleanTopicForDisplay(plan.topic || ''),
                lessonTitle: cleanLessonTitleForHeader(plan.title || ''),
                equipment: [plan.locationEquipment?.teacherTools, plan.locationEquipment?.studentTools]
                  .filter(Boolean)
                  .join('; ')
              })
            )
          : ''
      }

      ${planIdx < processedPlans.length - 1 ? `
        <!-- Ngắt trang sang khối tiếp theo -->
        <br clear="all" style="page-break-before: always; mso-break-type: section-break;" />
      ` : ''}
    `;
  });

  // KHỐI KÝ DUYỆT DUY NHẤT Ở TRANG CUỐI CÙNG CỦA TOÀN BỘ BỘ GIÁO ÁN
  const sigConfig = activeBlueprint?.signatureBlock;
  if (processedPlans.length > 0 && (!sigConfig || sigConfig.enabled !== false)) {
    const firstPlan = processedPlans[0];
    const sigCount = sigConfig?.count ?? 3;
    const leftTitle = sigConfig?.leftTitle || 'BGH DUYỆT';
    const middleTitle = sigConfig?.middleTitle || 'TỔ TRƯỞNG CHUYÊN MÔN';
    const rightTitle = sigConfig?.rightTitle || 'GIÁO VIÊN SOẠN';

    const principalName = (settings.approverPrincipal ?? '').trim();
    const headName = (settings.approverHead ?? '').trim();
    const teacherName = (settings.teacherName ?? '').trim();

    const sigColumns: Array<{ title: string; name: string; width: string }> =
      sigCount === 1
        ? [
            { title: '', name: '', width: '55%' },
            { title: rightTitle, name: teacherName, width: '45%' }
          ]
        : sigCount === 2
        ? [
            { title: leftTitle, name: principalName || headName, width: '50%' },
            { title: rightTitle, name: teacherName, width: '50%' }
          ]
        : [
            { title: leftTitle, name: principalName, width: '33%' },
            { title: middleTitle, name: headName, width: '33%' },
            { title: rightTitle, name: teacherName, width: '34%' }
          ];

    bodyContent += `
      <!-- KHỐI KÝ DUYỆT Ở TRANG CUỐI CÙNG -->
      <table border="0" cellspacing="0" cellpadding="3" style="width: 100%; border: none; margin-top: 24pt; page-break-inside: avoid;">
        <tr>
          <td colspan="${sigColumns.length}" style="border: none; text-align: right; font-style: italic; font-size: 11pt; padding-bottom: 6pt;">
            ${escapeHtml(stripLocationFromApprovalDate(approvalDate || firstPlan?.signatures?.locationDate || 'Ngày 13 tháng 11 năm 2026'))}
          </td>
        </tr>
        <tr style="font-weight: bold; text-align: center; font-size: 11.5pt;">
          ${sigColumns.map((c) => `<td style="width: ${c.width}; border: none;">${escapeHtml(c.title)}</td>`).join('')}
        </tr>
        <tr style="font-style: italic; font-size: 10pt; text-align: center; color: #555;">
          ${sigColumns.map((c) => `<td style="border: none;">${c.title ? '(Ký, ghi rõ họ tên)' : ''}</td>`).join('')}
        </tr>
        <tr>
          ${sigColumns.map(() => `<td style="border: none; height: 50pt;"></td>`).join('')}
        </tr>
        <tr style="font-weight: bold; text-align: center; font-size: 11.5pt;">
          ${sigColumns.map((c) => `<td style="border: none;">${escapeHtml(c.name)}</td>`).join('')}
        </tr>
      </table>
    `;
  }


  // 4. Assemble HTML document with synchronized Running Header & Footer (hidden on Cover Page)
  const headerLeftText = schoolNameUpper || 'TRƯỜNG TIỂU HỌC';
  const headerRightText = `KẾ HOẠCH BÀI DẠY TUẦN ${week}`;
  const footerCenterText = teacherNameUpper
    ? `GIÁO VIÊN: ${teacherNameUpper}`
    : `KẾ HOẠCH BÀI DẠY MÔN GIÁO DỤC THỂ CHẤT – TUẦN ${week}`;

  const wordHtml = `<!DOCTYPE html>
    <html xmlns:o='urn:schemas-microsoft-com:office:office'
          xmlns:w='urn:schemas-microsoft-com:office:word'
          xmlns='http://www.w3.org/TR/REC-html40'>
    <head>
      <meta charset='utf-8'>
      <title>Giáo án Giáo Dục Thể Chất</title>
      <!--[if gte mso 9]>
      <xml>
        <w:WordDocument>
          <w:View>Print</w:View>
          <w:Zoom>100</w:Zoom>
          <w:DoNotOptimizeForBrowser/>
        </w:WordDocument>
      </xml>
      <![endif]-->
      <style>
        @page WordSection1 {
          size: 595.3pt 841.9pt; /* Standard A4 */
          margin: 48pt 28.3pt 45pt 56.7pt; /* Top 1.7cm, Right 1.0cm, Bottom 1.6cm, Left 2.0cm */
          mso-header-margin: 22pt;
          mso-footer-margin: 22pt;
          mso-header: h1;
          mso-footer: f1;
          ${isWeeklyBooklet ? 'mso-first-header: fh1; mso-first-footer: ff1; mso-title-page: yes;' : ''}
          mso-paper-source: 0;
        }
        div.WordSection1 {
          page: WordSection1;
        }
        body {
          font-family: 'Times New Roman', serif;
          font-size: 11pt;
          line-height: 1.18;
          color: #000000;
        }
        h1, h2, h3, h4, p, div, table, td, th {
          font-family: 'Times New Roman', serif;
        }
        table {
          border-collapse: collapse;
          width: 100%;
        }
        thead {
          display: table-header-group;
        }
        th, td {
          vertical-align: top;
          word-wrap: break-word;
          overflow-wrap: break-word;
        }
        img {
          display: block;
          margin: 4pt auto;
          max-width: 100%;
        }
        table.mso-hf-container {
          margin: 0 0 0 900in;
          width: 1pt;
          height: 1pt;
          overflow: hidden;
        }
      </style>
    </head>
    <body>
      <div class="WordSection1">
        ${bodyContent}
      </div>
      <table class="mso-hf-container" border="0" cellspacing="0" cellpadding="0">
        <tr>
          <td>
            <div style="mso-element:header" id="h1">
              <table border="0" cellspacing="0" cellpadding="0" style="width: 100%; border-collapse: collapse; border-bottom: 0.75pt solid #000;">
                <tr>
                  <td style="border: none; padding: 0 0 3pt 0; font-size: 10.5pt; font-weight: bold; text-align: left;">${escapeHtml(headerLeftText)}</td>
                  <td style="border: none; padding: 0 0 3pt 0; font-size: 10.5pt; font-weight: bold; text-align: right;">${escapeHtml(headerRightText)}</td>
                </tr>
              </table>
            </div>
            <div style="mso-element:footer" id="f1">
              <p style="margin: 0; padding-top: 3pt; border-top: 0.75pt solid #000; font-size: 10.5pt; text-align: center;">
                ${escapeHtml(footerCenterText)}
              </p>
            </div>
            ${
              isWeeklyBooklet
                ? `<div style="mso-element:header" id="fh1"><p style="margin:0;">&nbsp;</p></div>
            <div style="mso-element:footer" id="ff1"><p style="margin:0;">&nbsp;</p></div>`
                : ''
            }
          </td>
        </tr>
      </table>
    </body>
    </html>
  `;

  // Ensure inline base64 HTML is always available for Google Docs conversion
  let inlineHtml = wordHtml;
  if (!isDocx) {
    for (const imgItem of embeddedImages) {
      inlineHtml = inlineHtml.split(imgItem.location).join(imgItem.rawBase64Url);
    }
  }

  // 5. Build TRUE Native OpenXML .docx Blob (embeds binary PNG images inside word/media/ so
  // Microsoft Word 2007/2010/2013/2016/2019/365, WPS, LibreOffice, Android & iOS display 100% of images)
  const docxBlob = await buildNativeOpenXmlDocxBlob({
    processedPlans,
    scheduleRows,
    scheduleColumns: resolvedScheduleColumns,
    scheduleMerges: resolvedScheduleMerges,
    scheduleCellStyles: resolvedScheduleCellStyles,
    settings,
    week,
    includeSchedule,
    approvalDate,
    customDateRange: customDateRangeOption,
    resolvedLessonColWidths,
    resolvedScheduleColWidths,
    activeBlueprint,
    bpWidths,
    bpHeaders,
    col1ImgMaxW,
    col3ImgMaxW,
    col4DiagMaxW
  });

  // 6. Build MHTML .doc Blob
  let mhtmlHtml = wordHtml;
  if (isDocx) {
    for (const imgItem of embeddedImages) {
      mhtmlHtml = mhtmlHtml.split(imgItem.rawBase64Url).join(imgItem.location);
    }
  }
  const boundary = '----=_NextPart_GDTC_DOC_BUNDLE_' + Date.now();
  let mhtml = 'MIME-Version: 1.0\r\n';
  mhtml += `Content-Type: multipart/related; boundary="${boundary}"\r\n\r\n`;
  mhtml += `--${boundary}\r\n`;
  mhtml += 'Content-Type: text/html; charset="utf-8"\r\n';
  mhtml += 'Content-Transfer-Encoding: 8bit\r\n';
  mhtml += 'Content-Location: file:///C:/document.htm\r\n\r\n';
  mhtml += mhtmlHtml + '\r\n\r\n';

  for (const imgItem of embeddedImages) {
    mhtml += `--${boundary}\r\n`;
    mhtml += 'Content-Type: image/png\r\n';
    mhtml += 'Content-Transfer-Encoding: base64\r\n';
    mhtml += `Content-Location: ${imgItem.location}\r\n\r\n`;
    mhtml += imgItem.base64Data + '\r\n\r\n';
  }
  mhtml += `--${boundary}--\r\n`;

  const docBlob = new Blob([mhtml], {
    type: 'application/msword;charset=utf-8'
  });

  return {
    html: inlineHtml,
    docxBlob,
    docBlob
  };
}

export async function exportCleanWordDocxFromData(options: ExportWordDataOptions) {
  const {
    week,
    filename = `KHDH_GDTC_Tuan_${week}.doc`,
    format = 'doc'
  } = options;
  const isDocx = format === 'docx' || filename.toLowerCase().endsWith('.docx');
  const pkg = await buildWordExportPackage({ ...options, format: isDocx ? 'docx' : 'doc' });

  const targetBlob = isDocx ? pkg.docxBlob : pkg.docBlob;
  const targetName = isDocx
    ? filename.endsWith('.docx')
      ? filename
      : `${filename}.docx`
    : filename.endsWith('.doc')
    ? filename
    : `${filename}.doc`;

  const url = URL.createObjectURL(targetBlob);
  const link = document.createElement('a');
  link.href = url;
  link.download = targetName;
  link.rel = 'noopener';
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 60000);
}

/**
 * Fallback DOM export that strictly strips all HTML input/textarea/buttons
 * and converts them to plain text blocks, avoiding MS Word ActiveX form control boxes.
 */
export function exportWordDocument(elementId: string, filename = 'Giao_An_GDTC.doc') {
  const docElement = document.getElementById(elementId);
  if (!docElement) return;

  // Clone node to safely modify without affecting the UI
  const clone = docElement.cloneNode(true) as HTMLElement;

  // 1. Remove all buttons, toolbars, and no-print elements
  const buttons = clone.querySelectorAll('button, .no-print');
  buttons.forEach((el) => el.remove());

  // 2. Replace all <textarea> with styled text <div>
  const textareas = clone.querySelectorAll('textarea');
  textareas.forEach((ta) => {
    const div = document.createElement('div');
    div.style.whiteSpace = 'pre-line';
    div.innerText = ta.value;
    ta.parentNode?.replaceChild(div, ta);
  });

  // 3. Replace all <input> with styled text <span>
  const inputs = clone.querySelectorAll('input');
  inputs.forEach((inp) => {
    const span = document.createElement('span');
    span.innerText = inp.value;
    inp.parentNode?.replaceChild(span, inp);
  });

  // 4. Replace all <select> with styled text <span>
  const selects = clone.querySelectorAll('select');
  selects.forEach((sel) => {
    const span = document.createElement('span');
    span.innerText = sel.options[sel.selectedIndex]?.text || sel.value;
    sel.parentNode?.replaceChild(span, sel);
  });

  const header = `
    <html xmlns:o='urn:schemas-microsoft-com:office:office'
          xmlns:w='urn:schemas-microsoft-com:office:word'
          xmlns='http://www.w3.org/TR/REC-html40'>
    <head>
      <meta charset='utf-8'>
      <title>Giáo án GDTC</title>
      <!--[if gte mso 9]>
      <xml>
        <w:WordDocument>
          <w:View>Print</w:View>
          <w:Zoom>100</w:Zoom>
          <w:DoNotOptimizeForBrowser/>
        </w:WordDocument>
      </xml>
      <![endif]-->
      <style>
        @page WordSection1 {
          size: 595.3pt 841.9pt;
          margin: 56.7pt 42.5pt 56.7pt 70.8pt;
        }
        div.WordSection1 { page: WordSection1; }
        body { font-family: 'Times New Roman', serif; font-size: 12pt; line-height: 1.25; }
        table { border-collapse: collapse; width: 100%; margin-top: 8pt; }
        th, td { border: 1px solid #000; padding: 5pt; vertical-align: top; }
        th { background-color: #f2f2f2; font-weight: bold; text-align: center; }
        .text-center { text-align: center; }
        .font-bold { font-weight: bold; }
        .uppercase { text-transform: uppercase; }
        img { max-width: 140px; max-height: 95px; object-fit: contain; display: block; margin: 4pt auto; }
      </style>
    </head>
    <body>
      <div class="WordSection1">
  `;
  const footer = '</div></body></html>';
  const htmlContent = header + clone.innerHTML + footer;

  const blob = new Blob(['\ufeff' + htmlContent], {
    type: 'application/msword;charset=utf-8'
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 60000);
}
