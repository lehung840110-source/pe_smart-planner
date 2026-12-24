import { WeeklyMasterScheduleRow, SchoolSettings, CustomLayoutBlueprint } from '../types/gdtc';
import { MasterPlanItem } from '../data/masterTemplateTuan8';
import { cleanTopicForDisplay, cleanLessonTitleForHeader } from './curriculumAuditSync';
import { parseInlineTextSegments } from './inlineImageHelper';
import { buildMasterPlanIntegrationsFromAddress } from '../data/integrationAddressesData';
import { splitColumn1ContentForMedia } from './column1MediaLayout';
import { projectRowForBlueprint } from './customLayoutBlueprint';
import { stripLocationFromApprovalDate } from './academicCalendar';
import {
  buildInternationalStandardPackDocxXml,
  buildInternationalStandardPackVi,
  isIntlStandardViEnabled
} from './internationalPeStandardsVi';
import {
  DEFAULT_SCHEDULE_COLUMNS,
  ScheduleColumnDef,
  ScheduleMergeRegion,
  ScheduleCellStyleMap,
  buildScheduleMergeGrid,
  getRowCellRawText,
  getScheduleCellStyleKey,
  normalizeScheduleColumnWidths,
  sumSpannedWidths
} from './weeklyScheduleMerge';

export interface ProcessedWordImageItem {
  title?: string;
  pngBase64: string;
  widthPt: number;
  heightPt: number;
}

export interface NativeDocxProcessedRow {
  id?: string;
  phase?: string;
  content: string;
  lvd: string;
  gv: string;
  hs: string;
  contentImagesProcessed: ProcessedWordImageItem[];
  gvImagesProcessed: ProcessedWordImageItem[];
  diagrams: ProcessedWordImageItem[];
  inlineRasterizedMap: Record<string, { pngBase64: string; widthPt: number; heightPt: number }>;
}

export interface NativeDocxProcessedPlan extends MasterPlanItem {
  processedRows: NativeDocxProcessedRow[];
}

export interface BuildNativeDocxParams {
  processedPlans: NativeDocxProcessedPlan[];
  scheduleRows?: WeeklyMasterScheduleRow[];
  scheduleColumns?: ScheduleColumnDef[];
  scheduleMerges?: ScheduleMergeRegion[];
  scheduleCellStyles?: ScheduleCellStyleMap;
  settings: SchoolSettings;
  week: number;
  includeSchedule: boolean;
  approvalDate?: string;
  customDateRange?: string;
  resolvedLessonColWidths: number[];
  resolvedScheduleColWidths: number[];
  activeBlueprint: CustomLayoutBlueprint | null;
  bpWidths: number[] | null;
  bpHeaders: string[] | null;
  col1ImgMaxW: number;
  col3ImgMaxW: number;
  col4DiagMaxW: number;
}

const PRINTABLE_WIDTH_TWIPS = 10205; // A4 (11906) - Left 2.0cm (1134) - Right 1.0cm (567)
const EMU_PER_PT = 12700;

function xmlEsc(text?: string): string {
  if (!text) return '';
  return String(text)
    // Strip illegal XML 1.0 control characters
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

interface RunStyle {
  sizePt?: number;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  color?: string; // 6-char hex without '#'
}

interface ParaStyle {
  align?: 'left' | 'center' | 'right' | 'both';
  spaceBeforePt?: number;
  spaceAfterPt?: number;
  leftIndentPt?: number;
  lineSpacingMult?: number;
  keepNext?: boolean;
  keepLines?: boolean;
}

function buildRunXml(text: string, style: RunStyle = {}): string {
  const halfPts = Math.round((style.sizePt ?? 11) * 2);
  const rPrParts: string[] = [
    '<w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman" w:eastAsia="Times New Roman"/>',
    `<w:sz w:val="${halfPts}"/>`,
    `<w:szCs w:val="${halfPts}"/>`
  ];
  if (style.bold) rPrParts.push('<w:b/><w:bCs/>');
  if (style.italic) rPrParts.push('<w:i/><w:iCs/>');
  if (style.underline) rPrParts.push('<w:u w:val="single"/>');
  if (style.color) rPrParts.push(`<w:color w:val="${style.color.replace('#', '')}"/>`);

  const lines = String(text ?? '').split('\n');
  const contentParts: string[] = [];
  lines.forEach((line, idx) => {
    if (idx > 0) contentParts.push('<w:br/>');
    contentParts.push(`<w:t xml:space="preserve">${xmlEsc(line)}</w:t>`);
  });

  return `<w:r><w:rPr>${rPrParts.join('')}</w:rPr>${contentParts.join('')}</w:r>`;
}

function buildParagraphXml(runsXml: string, style: ParaStyle = {}): string {
  const pPrParts: string[] = [];
  if (style.align && style.align !== 'left') {
    pPrParts.push(`<w:jc w:val="${style.align}"/>`);
  }
  const before = Math.round((style.spaceBeforePt ?? 0) * 20);
  const after = Math.round((style.spaceAfterPt ?? 2) * 20);
  const line = Math.round((style.lineSpacingMult ?? 1.15) * 240);
  pPrParts.push(`<w:spacing w:before="${before}" w:after="${after}" w:line="${line}" w:lineRule="auto"/>`);
  if (style.leftIndentPt && style.leftIndentPt > 0) {
    pPrParts.push(`<w:ind w:left="${Math.round(style.leftIndentPt * 20)}"/>`);
  }
  if (style.keepNext) pPrParts.push('<w:keepNext/>');
  if (style.keepLines) pPrParts.push('<w:keepLines/>');

  return `<w:p><w:pPr>${pPrParts.join('')}</w:pPr>${runsXml}</w:p>`;
}

function buildTextPara(text: string, runStyle: RunStyle = {}, paraStyle: ParaStyle = {}): string {
  return buildParagraphXml(buildRunXml(text, runStyle), paraStyle);
}

function buildPageBreakPara(): string {
  return '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
}

function computeColTwips(widthsPct: number[]): number[] {
  const safe = widthsPct.map((w) => (Number.isFinite(w) && w > 0 ? w : 10));
  const sum = safe.reduce((a, b) => a + b, 0) || 100;
  const twips = safe.map((w) => Math.max(400, Math.round((w / sum) * PRINTABLE_WIDTH_TWIPS)));
  const diff = PRINTABLE_WIDTH_TWIPS - twips.reduce((a, b) => a + b, 0);
  if (twips.length > 0) twips[twips.length - 1] += diff;
  return twips;
}

interface MediaEntry {
  rId: string;
  filename: string;
  ext: 'png' | 'jpeg';
  base64Payload: string;
}

class DocxMediaRegistry {
  private entries: MediaEntry[] = [];
  private byDataUrl = new Map<string, MediaEntry>();
  private nextDocPrId = 1;

  register(dataUrl?: string): MediaEntry | null {
    if (!dataUrl || typeof dataUrl !== 'string') return null;
    const trimmed = dataUrl.trim();
    const match = /^data:image\/(png|jpeg|jpg);base64,(.+)$/i.exec(trimmed);
    if (!match) return null;

    const existing = this.byDataUrl.get(trimmed);
    if (existing) return existing;

    const rawExt = match[1].toLowerCase();
    const ext: 'png' | 'jpeg' = rawExt === 'jpg' || rawExt === 'jpeg' ? 'jpeg' : 'png';
    const index = this.entries.length + 1;
    const entry: MediaEntry = {
      rId: `rIdImg${index}`,
      filename: `image${index}.${ext === 'jpeg' ? 'jpg' : 'png'}`,
      ext,
      base64Payload: match[2].replace(/\s+/g, '')
    };
    this.entries.push(entry);
    this.byDataUrl.set(trimmed, entry);
    return entry;
  }

  buildImageParagraph(dataUrl: string | undefined, widthPt: number, heightPt: number): string {
    const entry = this.register(dataUrl);
    if (!entry) return '';

    const safeW = Math.max(24, Math.min(460, Math.round(widthPt || 120)));
    const safeH = Math.max(20, Math.min(400, Math.round(heightPt || 75)));
    const cx = safeW * EMU_PER_PT;
    const cy = safeH * EMU_PER_PT;
    const docPrId = this.nextDocPrId++;

    const drawingXml = `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"><wp:extent cx="${cx}" cy="${cy}"/><wp:effectExtent l="0" t="0" r="0" b="0"/><wp:docPr id="${docPrId}" name="Picture ${docPrId}"/><wp:cNvGraphicFramePr><a:graphicFrameLocks xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" noChangeAspect="1"/></wp:cNvGraphicFramePr><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="${docPrId}" name="${entry.filename}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${entry.rId}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`;

    return buildParagraphXml(drawingXml, {
      align: 'center',
      spaceBeforePt: 2,
      spaceAfterPt: 3,
      lineSpacingMult: 1.0,
      keepLines: true
    });
  }

  getAll(): MediaEntry[] {
    return this.entries;
  }
}

function buildTableCellXml(
  innerParagraphsXml: string,
  widthTwips: number,
  options: {
    shaded?: boolean;
    fillHex?: string;
    vAlign?: 'top' | 'center' | 'bottom';
    noBorder?: boolean;
    gridSpan?: number;
    vMerge?: 'restart' | 'continue';
    padX?: number;
    padY?: number;
  } = {}
): string {
  const tcPrParts: string[] = [
    `<w:tcW w:w="${widthTwips}" w:type="dxa"/>`
  ];
  if (options.gridSpan && options.gridSpan > 1) {
    tcPrParts.push(`<w:gridSpan w:val="${options.gridSpan}"/>`);
  }
  if (options.vMerge === 'restart') {
    tcPrParts.push('<w:vMerge w:val="restart"/>');
  } else if (options.vMerge === 'continue') {
    tcPrParts.push('<w:vMerge/>');
  }
  if (options.fillHex) {
    const cleanHex = options.fillHex.replace('#', '').toUpperCase();
    if (/^[0-9A-F]{6}$/.test(cleanHex)) {
      tcPrParts.push(`<w:shd w:val="clear" w:color="auto" w:fill="${cleanHex}"/>`);
    }
  } else if (options.shaded) {
    tcPrParts.push('<w:shd w:val="clear" w:color="auto" w:fill="F2F2F2"/>');
  }
  if (options.noBorder) {
    tcPrParts.push(
      '<w:tcBorders><w:top w:val="none" w:sz="0" w:space="0" w:color="auto"/><w:left w:val="none" w:sz="0" w:space="0" w:color="auto"/><w:bottom w:val="none" w:sz="0" w:space="0" w:color="auto"/><w:right w:val="none" w:sz="0" w:space="0" w:color="auto"/></w:tcBorders>'
    );
  }
  const px = options.padX ?? 75;
  const py = options.padY ?? 55;
  tcPrParts.push(
    `<w:tcMar><w:top w:w="${py}" w:type="dxa"/><w:left w:w="${px}" w:type="dxa"/><w:bottom w:w="${py}" w:type="dxa"/><w:right w:w="${px}" w:type="dxa"/></w:tcMar>`
  );
  tcPrParts.push(`<w:vAlign w:val="${options.vAlign || 'top'}"/>`);

  // OOXML requires every <w:tc> to contain at least one <w:p>
  const safeContent = innerParagraphsXml.trim() ? innerParagraphsXml : '<w:p/>';
  return `<w:tc><w:tcPr>${tcPrParts.join('')}</w:tcPr>${safeContent}</w:tc>`;
}

function buildTableXml(
  colTwips: number[],
  rowsXml: string[],
  options: { bordered?: boolean; spaceBeforePt?: number } = {}
): string {
  const bordered = options.bordered !== false;
  const bordersXml = bordered
    ? `<w:tblBorders>
        <w:top w:val="single" w:sz="6" w:space="0" w:color="000000"/>
        <w:left w:val="single" w:sz="6" w:space="0" w:color="000000"/>
        <w:bottom w:val="single" w:sz="6" w:space="0" w:color="000000"/>
        <w:right w:val="single" w:sz="6" w:space="0" w:color="000000"/>
        <w:insideH w:val="single" w:sz="4" w:space="0" w:color="000000"/>
        <w:insideV w:val="single" w:sz="4" w:space="0" w:color="000000"/>
      </w:tblBorders>`
    : `<w:tblBorders>
        <w:top w:val="none" w:sz="0" w:space="0" w:color="auto"/>
        <w:left w:val="none" w:sz="0" w:space="0" w:color="auto"/>
        <w:bottom w:val="none" w:sz="0" w:space="0" w:color="auto"/>
        <w:right w:val="none" w:sz="0" w:space="0" w:color="auto"/>
        <w:insideH w:val="none" w:sz="0" w:space="0" w:color="auto"/>
        <w:insideV w:val="none" w:sz="0" w:space="0" w:color="auto"/>
      </w:tblBorders>`;

  const gridCols = colTwips.map((w) => `<w:gridCol w:w="${w}"/>`).join('');
  return `<w:tbl><w:tblPr><w:tblW w:w="${PRINTABLE_WIDTH_TWIPS}" w:type="dxa"/><w:tblLayout w:type="fixed"/>${bordersXml}</w:tblPr><w:tblGrid>${gridCols}</w:tblGrid>${rowsXml.join('')}</w:tbl>`;
}

function buildTextLinesAndInlineImagesXml(
  rawText: string,
  colPrefix: 'c1' | 'c3' | 'c4',
  row: NativeDocxProcessedRow,
  media: DocxMediaRegistry,
  fallbackW: number,
  fallbackH: number,
  runStyle: RunStyle = { sizePt: 10.5 },
  align: 'left' | 'center' | 'right' = 'left'
): string {
  const segments = parseInlineTextSegments(rawText || '');
  const parts: string[] = [];

  for (const seg of segments) {
    if (seg.type === 'text') {
      const cleaned = seg.text;
      if (!cleaned) continue;
      const lines = cleaned.split('\n');
      for (const line of lines) {
        if (line.trim().length === 0) continue;
        parts.push(
          buildTextPara(line, runStyle, {
            align,
            spaceBeforePt: 0,
            spaceAfterPt: 1.5,
            lineSpacingMult: 1.12
          })
        );
      }
    } else {
      const raster = (row.inlineRasterizedMap || {})[`${colPrefix}:${seg.url}`];
      if (raster?.pngBase64) {
        const imgPara = media.buildImageParagraph(
          raster.pngBase64,
          raster.widthPt || fallbackW,
          raster.heightPt || fallbackH
        );
        if (imgPara) parts.push(imgPara);
      }
    }
  }
  return parts.join('');
}

export async function buildNativeOpenXmlDocxBlob(params: BuildNativeDocxParams): Promise<Blob> {
  const {
    processedPlans,
    scheduleRows,
    scheduleColumns,
    scheduleMerges,
    scheduleCellStyles,
    settings,
    week,
    includeSchedule,
    approvalDate,
    customDateRange,
    resolvedLessonColWidths,
    resolvedScheduleColWidths,
    activeBlueprint,
    bpWidths,
    bpHeaders,
    col1ImgMaxW,
    col3ImgMaxW,
    col4DiagMaxW
  } = params;

  const media = new DocxMediaRegistry();
  const bodyBlocks: string[] = [];

  // Synchronized metadata from a single source of truth (settings)
  const schoolNameUpper = (settings.schoolName || '').trim().toUpperCase();
  const departmentNameUpper = (settings.departmentName || '').trim().toUpperCase();
  const teacherNameUpper = (settings.teacherName || '').trim().toUpperCase();
  const schoolYearClean = (settings.schoolYear || '').trim() || '2026 - 2027';
  const firstPlanForCover = processedPlans[0];
  const coverDateRange = customDateRange || firstPlanForCover?.dateRange || `Tuần ${week}`;
  const isWeeklyBooklet = Boolean(includeSchedule && scheduleRows && scheduleRows.length > 0);

  // 0. Page 1: Synchronized Cover Page (Trang bìa) for Weekly Booklet exports
  if (isWeeklyBooklet) {
    const coverInnerBlocks: string[] = [];
    if (departmentNameUpper) {
      coverInnerBlocks.push(
        buildTextPara(
          departmentNameUpper,
          { sizePt: 13, bold: true },
          { align: 'center', spaceBeforePt: 16, spaceAfterPt: 2 }
        )
      );
    }
    if (schoolNameUpper) {
      coverInnerBlocks.push(
        buildTextPara(
          schoolNameUpper,
          { sizePt: 14, bold: true },
          { align: 'center', spaceBeforePt: departmentNameUpper ? 0 : 16, spaceAfterPt: 4 }
        )
      );
    }
    coverInnerBlocks.push(
      buildTextPara(
        '──────  ❖  ──────',
        { sizePt: 11, color: '1E3A8A' },
        { align: 'center', spaceBeforePt: 2, spaceAfterPt: 0 }
      ),
      buildTextPara(
        'KẾ HOẠCH BÀI DẠY',
        { sizePt: 26, bold: true, color: '1E3A8A' },
        { align: 'center', spaceBeforePt: 120, spaceAfterPt: 8 }
      ),
      buildTextPara(
        'MÔN GIÁO DỤC THỂ CHẤT',
        { sizePt: 18, bold: true, color: '1E3A8A' },
        { align: 'center', spaceBeforePt: 0, spaceAfterPt: 14 }
      ),
      buildTextPara(
        `TUẦN ${week}`,
        { sizePt: 22, bold: true, color: '000000' },
        { align: 'center', spaceBeforePt: 4, spaceAfterPt: 6 }
      ),
      buildTextPara(
        `(${coverDateRange})`,
        { sizePt: 12, italic: true, color: '444444' },
        { align: 'center', spaceBeforePt: 0, spaceAfterPt: 0 }
      ),
      buildTextPara(
        'GIÁO VIÊN:',
        { sizePt: 14, bold: true },
        { align: 'center', spaceBeforePt: 95, spaceAfterPt: 6 }
      ),
      buildTextPara(
        teacherNameUpper || '................................................',
        { sizePt: 16, bold: true },
        { align: 'center', spaceBeforePt: 0, spaceAfterPt: 0 }
      ),
      buildTextPara(
        `NĂM HỌC ${schoolYearClean}`,
        { sizePt: 13.5, bold: true, color: '1E3A8A' },
        { align: 'center', spaceBeforePt: 155, spaceAfterPt: 12 }
      )
    );

    const coverFrameXml = `<w:tbl>
      <w:tblPr>
        <w:tblW w:w="${PRINTABLE_WIDTH_TWIPS}" w:type="dxa"/>
        <w:tblLayout w:type="fixed"/>
        <w:tblBorders>
          <w:top w:val="double" w:sz="18" w:space="0" w:color="1E3A8A"/>
          <w:left w:val="double" w:sz="18" w:space="0" w:color="1E3A8A"/>
          <w:bottom w:val="double" w:sz="18" w:space="0" w:color="1E3A8A"/>
          <w:right w:val="double" w:sz="18" w:space="0" w:color="1E3A8A"/>
        </w:tblBorders>
      </w:tblPr>
      <w:tblGrid><w:gridCol w:w="${PRINTABLE_WIDTH_TWIPS}"/></w:tblGrid>
      <w:tr>
        <w:trPr><w:trHeight w:val="14200" w:hRule="atLeast"/></w:trPr>
        <w:tc>
          <w:tcPr>
            <w:tcW w:w="${PRINTABLE_WIDTH_TWIPS}" w:type="dxa"/>
            <w:tcMar>
              <w:top w:w="540" w:type="dxa"/>
              <w:bottom w:w="540" w:type="dxa"/>
              <w:left w:w="480" w:type="dxa"/>
              <w:right w:w="480" w:type="dxa"/>
            </w:tcMar>
            <w:vAlign w:val="center"/>
          </w:tcPr>
          ${coverInnerBlocks.join('')}
        </w:tc>
      </w:tr>
    </w:tbl>`;

    bodyBlocks.push(coverFrameXml, buildPageBreakPara());
  }

  // 1. Weekly Schedule Table (optional)
  if (includeSchedule && scheduleRows && scheduleRows.length > 0) {
    const firstPlan = processedPlans[0];
    const dateRange = customDateRange || firstPlan?.dateRange || `Tuần ${week}`;

    bodyBlocks.push(
      buildTextPara(
        'KẾ HOẠCH DẠY HỌC MÔN GIÁO DỤC THỂ CHẤT',
        { sizePt: 14, bold: true },
        { align: 'center', spaceBeforePt: 4, spaceAfterPt: 2 }
      ),
      buildTextPara(
        `TUẦN ${week}`,
        { sizePt: 13, bold: true },
        { align: 'center', spaceBeforePt: 0, spaceAfterPt: 2 }
      ),
      buildTextPara(
        `(${dateRange})`,
        { sizePt: 11, italic: true },
        { align: 'center', spaceBeforePt: 0, spaceAfterPt: 8 }
      )
    );

    const activeSchedCols =
      scheduleColumns && scheduleColumns.length > 0
        ? normalizeScheduleColumnWidths(scheduleColumns)
        : DEFAULT_SCHEDULE_COLUMNS;
    const colCount = activeSchedCols.length;
    const effectiveColWidths =
      resolvedScheduleColWidths.length === colCount
        ? activeSchedCols.map((col, idx) => {
            const w = resolvedScheduleColWidths[idx] ?? col.widthPct;
            if (colCount <= 8 && col.builtInKey === 'period') return Math.max(7.5, w);
            if (colCount <= 8 && col.builtInKey === 'ppct') return Math.max(8.5, w);
            if (colCount <= 8 && col.builtInKey === 'className') return Math.max(8, w);
            return w;
          })
        : activeSchedCols.map((c) => c.widthPct);
    const schedTwips = computeColTwips(effectiveColWidths);

    const schedHeaderRow = `<w:tr><w:trPr><w:tblHeader/></w:trPr>${activeSchedCols
      .map((col, idx) => {
        const isNarrow = col.builtInKey === 'period' || col.builtInKey === 'className' || col.builtInKey === 'ppct';
        return buildTableCellXml(
          buildTextPara(col.label, { sizePt: isNarrow ? 10 : 10.5, bold: true }, { align: 'center', spaceAfterPt: 0 }),
          schedTwips[idx],
          { shaded: true, vAlign: 'center', padX: isNarrow ? 24 : 50, padY: 55 }
        );
      })
      .join('')}</w:tr>`;

    const schedMergeGrid = buildScheduleMergeGrid(scheduleRows, scheduleMerges || [], colCount);
    const getColPad = (col: ScheduleColumnDef): number =>
      col.builtInKey === 'period' || col.builtInKey === 'className' || col.builtInKey === 'ppct'
        ? 40
        : col.builtInKey === 'lessonTitle' || col.builtInKey === 'integrationNotes'
        ? 60
        : 50;

    const schedBodyRows = scheduleRows.map((sr, rIdx) => {
      const cellsXml: string[] = [];
      for (let cIdx = 0; cIdx < colCount; cIdx++) {
        const colDef = activeSchedCols[cIdx];
        const cell = schedMergeGrid[rIdx][cIdx];
        if (cell.isHorizontalContinuation) {
          // Accounted for by gridSpan on the anchor cell in this row
          continue;
        }
        if (cell.isVerticalContinuation) {
          // OOXML vertical merge continuation cell: must emit empty <w:tc> with <w:vMerge/> and matching gridSpan
          const contWidth = Math.round(sumSpannedWidths(schedTwips, cIdx, cell.continuationColSpan));
          const contStyle = scheduleCellStyles?.[getScheduleCellStyleKey(sr.id, cIdx)];
          cellsXml.push(
            buildTableCellXml('<w:p/>', contWidth, {
              vMerge: 'continue',
              gridSpan: cell.continuationColSpan > 1 ? cell.continuationColSpan : undefined,
              fillHex: contStyle?.bgColor,
              padX: getColPad(colDef)
            })
          );
          continue;
        }
        const spanWidth = Math.round(sumSpannedWidths(schedTwips, cIdx, cell.colSpan));
        const text =
          cell.colSpan > 1 && cell.region?.mergedText !== undefined
            ? cell.region.mergedText
            : getRowCellRawText(sr, cIdx, activeSchedCols);
        const customStyle = scheduleCellStyles?.[getScheduleCellStyleKey(sr.id, cIdx)];
        const align: 'left' | 'center' | 'right' =
          customStyle?.align || (cell.colSpan > 1 ? 'center' : (colDef?.defaultAlign ?? 'left'));
        const bold =
          typeof customStyle?.bold === 'boolean'
            ? customStyle.bold
            : cell.colSpan > 1
            ? true
            : Boolean(colDef?.defaultBold);
        const italic = Boolean(customStyle?.italic);
        const underline = Boolean(customStyle?.underline);
        const sizePt = customStyle?.fontSize ?? 10.5;
        const color = customStyle?.textColor ? customStyle.textColor.replace('#', '') : undefined;
        const vAlign: 'top' | 'center' | 'bottom' =
          customStyle?.vAlign === 'top'
            ? 'top'
            : customStyle?.vAlign === 'bottom'
            ? 'bottom'
            : customStyle?.vAlign === 'middle' || cell.rowSpan > 1 || cell.colSpan > 1
            ? 'center'
            : 'top';
        cellsXml.push(
          buildTableCellXml(
            buildTextPara(text, { sizePt, bold, italic, underline, color }, { align, spaceAfterPt: 0 }),
            spanWidth,
            {
              vAlign,
              fillHex: customStyle?.bgColor,
              gridSpan: cell.colSpan > 1 ? cell.colSpan : undefined,
              vMerge: cell.rowSpan > 1 ? 'restart' : undefined,
              padX: getColPad(colDef)
            }
          )
        );
      }
      return `<w:tr>${cellsXml.join('')}</w:tr>`;
    });

    bodyBlocks.push(buildTableXml(schedTwips, [schedHeaderRow, ...schedBodyRows]));
    bodyBlocks.push(buildPageBreakPara());
  }

  // 2. Each Grade's Lesson Plan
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
      (isSingleWeekExport && customDateRange ? customDateRange : plan.dateRange) ||
      customDateRange ||
      `Tuần ${plan.week}`;

    // Optional Top Admin Header
    if (
      activeBlueprint &&
      (activeBlueprint.headerBlock.showNationalMotto || activeBlueprint.headerBlock.showSchoolHeader)
    ) {
      const hasMotto = Boolean(activeBlueprint.headerBlock.showNationalMotto);
      const headerTwips = hasMotto ? computeColTwips([46, 54]) : [PRINTABLE_WIDTH_TWIPS];
      const leftLines: string[] = [];
      if (activeBlueprint.headerBlock.showSchoolHeader) {
        const line1 = (activeBlueprint.headerBlock.topLeftLine1 || settings.schoolName || '').trim();
        const line2 = (activeBlueprint.headerBlock.topLeftLine2 || settings.departmentName || '').trim();
        if (line1) {
          leftLines.push(
            buildTextPara(line1.toUpperCase(), { sizePt: 10.5, bold: true }, { align: hasMotto ? 'center' : 'left', spaceAfterPt: 1 })
          );
        }
        if (line2) {
          leftLines.push(
            buildTextPara(line2.toUpperCase(), { sizePt: 10.5, bold: true }, { align: hasMotto ? 'center' : 'left', spaceAfterPt: 1 })
          );
        }
      }

      const cells: string[] = [
        buildTableCellXml(leftLines.join(''), headerTwips[0], { noBorder: true, padX: 20, padY: 20 })
      ];
      if (hasMotto) {
        const rightLines = [
          buildTextPara('CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM', { sizePt: 10.5, bold: true }, { align: 'center', spaceAfterPt: 1 }),
          buildTextPara('Độc lập – Tự do – Hạnh phúc', { sizePt: 10.5, bold: true, underline: true }, { align: 'center', spaceAfterPt: 1 })
        ].join('');
        cells.push(buildTableCellXml(rightLines, headerTwips[1], { noBorder: true, padX: 20, padY: 20 }));
      }
      bodyBlocks.push(buildTableXml(headerTwips, [`<w:tr>${cells.join('')}</w:tr>`], { bordered: false }));
    }

    // Lesson Title Header
    bodyBlocks.push(
      buildTextPara(
        `${docTitlePrefix.toUpperCase()} TUẦN ${plan.week} – KHỐI ${plan.grade}`,
        { sizePt: 13, bold: true },
        { align: 'center', spaceBeforePt: 4, spaceAfterPt: 1.5 }
      ),
      buildTextPara(
        `(${resolvedPlanDateRange})`,
        { sizePt: 10.5, italic: true },
        { align: 'center', spaceBeforePt: 0, spaceAfterPt: 3 }
      ),
      buildTextPara(
        `${cleanTopicForDisplay(plan.topic, plan.grade)}    TIẾT ${plan.lessonNum}`,
        { sizePt: 12, bold: true, color: '1E3A8A' },
        { align: 'center', spaceBeforePt: 0, spaceAfterPt: 2 }
      ),
      buildTextPara(
        cleanLessonTitleForHeader(plan.title),
        { sizePt: 12.5, bold: true },
        { align: 'center', spaceBeforePt: 0, spaceAfterPt: 6 }
      )
    );

    // Helper for bullet items: "- Italic label: text"
    const bulletPara = (prefix: string, italicLabel: string, value: string, color?: string) => {
      const runs =
        buildRunXml(prefix, { sizePt: 11, color }) +
        buildRunXml(italicLabel, { sizePt: 11, italic: true, color }) +
        buildRunXml(` ${value}`, { sizePt: 11, color });
      return buildParagraphXml(runs, { leftIndentPt: 14, spaceBeforePt: 0, spaceAfterPt: 1.5 });
    };

    // Section I
    bodyBlocks.push(
      buildTextPara(bpSec1.toUpperCase(), { sizePt: 12, bold: true }, { spaceBeforePt: 4, spaceAfterPt: 2, keepNext: true }),
      buildTextPara('1. Năng lực đặc thù', { sizePt: 11, bold: true }, { spaceBeforePt: 2, spaceAfterPt: 1, keepNext: true }),
      bulletPara('- ', 'Năng lực chăm sóc sức khỏe:', plan.specialCompetencies?.healthCare || 'Biết chuẩn bị trang phục, giày tập, vệ sinh sân tập và thực hiện các yêu cầu an toàn trước, trong, sau khi tập luyện.'),
      bulletPara('- ', 'Năng lực vận động cơ bản:', plan.specialCompetencies?.basicMovement || 'Thực hiện được động tác theo khẩu lệnh và biết giữ khoảng cách an toàn khi thực hiện.'),
      bulletPara('- ', 'Năng lực thể dục thể thao:', plan.specialCompetencies?.sportsCompetency || 'Biết quan sát tranh ảnh SGK, học liệu số/video minh họa hoặc động tác mẫu của GV; biết tự điều chỉnh động tác khi luyện tập.'),
      bulletPara('* ', 'Học sinh khuyết tật:', plan.specialCompetencies?.disabledStudents || 'Tuỳ tình hình của HS mà GV linh hoạt áp dụng với tinh thần học hoà nhập. Có thể giao những việc mà học sinh thích thú như bắt, tập theo các động tác của GV một cách đơn giản nhất. Tham gia các trò chơi cùng bạn.', '78350F'),
      buildTextPara('2. Năng lực chung', { sizePt: 11, bold: true }, { spaceBeforePt: 3, spaceAfterPt: 1, keepNext: true }),
      bulletPara('- ', 'Tự chủ và tự học:', plan.generalCompetencies?.autonomy || 'Chủ động chuẩn bị SGK, trang phục, dụng cụ cá nhân; lắng nghe hướng dẫn, tự giác luyện tập và tự điều chỉnh lỗi sai.'),
      bulletPara('- ', 'Giao tiếp và hợp tác:', plan.generalCompetencies?.collaboration || 'Biết phối hợp với bạn, tổ/nhóm; chấp hành phân công, hỗ trợ bạn trong quá trình tập luyện và tham gia trò chơi.'),
      bulletPara('- ', 'Giải quyết vấn đề và sáng tạo:', plan.generalCompetencies?.problemSolving || 'Biết quan sát, nhận xét tình huống vận động đơn giản; phát hiện lỗi sai thường gặp và lựa chọn cách thực hiện an toàn, phù hợp.'),
      bulletPara('* ', 'Học sinh khuyết tật:', plan.generalCompetencies?.disabledStudents || 'Tuỳ tình hình tiến bộ của HS mà GV linh hoạt áp dụng với tinh thần học hoà nhập.', '78350F'),
      buildTextPara('3. Phẩm chất', { sizePt: 11, bold: true }, { spaceBeforePt: 3, spaceAfterPt: 1, keepNext: true }),
      bulletPara('- ', 'Chăm chỉ:', plan.qualities?.diligence || 'Tích cực, tự giác trong tập luyện, hoạt động tập thể và rèn luyện thể dục thể thao hằng ngày.'),
      bulletPara('- ', 'Trung thực:', plan.qualities?.honesty || 'Thực hiện đúng luật chơi, đúng hiệu lệnh; nhận xét kết quả luyện tập của bản thân và bạn một cách trung thực.'),
      bulletPara('- ', 'Trách nhiệm, nhân ái:', plan.qualities?.responsibility || 'Có trách nhiệm bảo đảm an toàn cho bản thân và bạn; đoàn kết, tôn trọng, giúp đỡ bạn khi luyện tập.'),
      bulletPara('* ', 'Học sinh khuyết tật:', plan.qualities?.disabledStudents || 'Tuỳ tình hình tiến bộ của HS mà GV linh hoạt áp dụng với tinh thần học hoà nhập.', '78350F')
    );

    // 4. Tích hợp
    const officialInteg = buildMasterPlanIntegrationsFromAddress(plan.grade, plan.week, plan.lessonNum, plan.title);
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

    const integParas: string[] = [];
    if (primaryContent && !isGeneralKnowledgeLabel) {
      integParas.push(bulletPara('- ', `${primaryLabel}:`, primaryContent));
    }
    if (integParas.length < 2 && digitalDesc && digitalDesc.toLowerCase() !== normPrimary) {
      integParas.push(bulletPara('- ', `Năng lực số${digitalSkill ? ` (${digitalSkill})` : ''}:`, digitalDesc));
    }
    if (
      integParas.length < 2 &&
      lifeSkills &&
      lifeSkills.toLowerCase() !== normPrimary &&
      lifeSkills.toLowerCase() !== digitalDesc.toLowerCase()
    ) {
      integParas.push(bulletPara('- ', 'Kỹ năng sống & An toàn:', lifeSkills));
    }
    if (
      integParas.length < 2 &&
      envText &&
      envText.toLowerCase() !== normPrimary &&
      envText.toLowerCase() !== lifeSkills.toLowerCase()
    ) {
      integParas.push(bulletPara('- ', 'Bảo vệ môi trường:', envText));
    }
    if (integParas.length > 0) {
      bodyBlocks.push(
        buildTextPara('4. Tích hợp', { sizePt: 11, bold: true }, { spaceBeforePt: 3, spaceAfterPt: 1, keepNext: true }),
        ...integParas.slice(0, 2)
      );
    }

    // Section II
    bodyBlocks.push(
      buildTextPara(bpSec2.toUpperCase(), { sizePt: 12, bold: true }, { spaceBeforePt: 5, spaceAfterPt: 2, keepNext: true }),
      buildParagraphXml(
        buildRunXml('1. Địa điểm: ', { sizePt: 11, bold: true }) +
          buildRunXml(plan.locationEquipment?.location || 'Sân trường bằng phẳng, sạch sẽ, an toàn.', { sizePt: 11 }),
        { leftIndentPt: 14, spaceAfterPt: 1.5 }
      ),
      buildTextPara('2. Phương tiện:', { sizePt: 11, bold: true }, { leftIndentPt: 14, spaceAfterPt: 1.5 }),
      buildParagraphXml(
        buildRunXml('+ ', { sizePt: 11 }) +
          buildRunXml('Đối với giáo viên: ', { sizePt: 11, italic: true }) +
          buildRunXml(plan.locationEquipment?.teacherTools || 'Tranh ảnh động tác SGK, còi thể thao, kế hoạch bài dạy.', { sizePt: 11 }),
        { leftIndentPt: 26, spaceAfterPt: 1.5 }
      ),
      buildParagraphXml(
        buildRunXml('+ ', { sizePt: 11 }) +
          buildRunXml('Đối với học sinh: ', { sizePt: 11, italic: true }) +
          buildRunXml(plan.locationEquipment?.studentTools || 'Trang phục thể thao gọn gàng, giày ba-ta vừa chân.', { sizePt: 11 }),
        { leftIndentPt: 26, spaceAfterPt: 4 }
      )
    );

    // Section III: Main Lesson Table
    bodyBlocks.push(
      buildTextPara(bpSec3.toUpperCase(), { sizePt: 12, bold: true }, { spaceBeforePt: 4, spaceAfterPt: 3, keepNext: true })
    );

    const tableWidthsPct = activeBlueprint && bpWidths ? bpWidths : resolvedLessonColWidths;
    const tableColTwips = computeColTwips(tableWidthsPct);
    const tableHeaders =
      activeBlueprint && bpHeaders
        ? bpHeaders
        : [
            'Nội Dung / Kỹ Thuật Động Tác',
            'LVĐ',
            'Hoạt Động Của Giáo Viên',
            'Hoạt Động Của Học Sinh / Sơ Đồ'
          ];

    const headerRowXml = `<w:tr><w:trPr><w:tblHeader/></w:trPr>${tableHeaders
      .map((hdr, idx) =>
        buildTableCellXml(
          buildTextPara(hdr, { sizePt: 10.5, bold: true }, { align: 'center', spaceAfterPt: 0 }),
          tableColTwips[idx],
          { shaded: true, vAlign: 'center', padX: tableWidthsPct[idx] <= 10 ? 35 : 65, padY: 55 }
        )
      )
      .join('')}</w:tr>`;

    const bodyRowsXml = plan.processedRows.map((row, rowIdx) => {
      // Build Column 1 paragraphs (interleaving text and movement images)
      const col1Segments = splitColumn1ContentForMedia(
        row.content || '',
        row.contentImagesProcessed || []
      );
      const col1Xml = col1Segments
        .map((seg) => {
          if (seg.type === 'text') {
            return buildTextLinesAndInlineImagesXml(
              seg.text,
              'c1',
              row,
              media,
              col1ImgMaxW,
              Math.round(col1ImgMaxW * 0.6),
              { sizePt: 10.5 }
            );
          }
          return seg.images
            .map((c) =>
              media.buildImageParagraph(
                c.pngBase64,
                c.widthPt || col1ImgMaxW,
                c.heightPt || Math.round(col1ImgMaxW * 0.6)
              )
            )
            .join('');
        })
        .join('');

      // Column 2: LVĐ
      const lvdXml = buildTextPara(
        (row.lvd || '').trim(),
        { sizePt: 10.5, bold: true },
        { align: 'center', spaceAfterPt: 0 }
      );

      // Column 3: GV text + images
      const col3TextXml = buildTextLinesAndInlineImagesXml(
        row.gv || '',
        'c3',
        row,
        media,
        col3ImgMaxW,
        Math.round(col3ImgMaxW * 0.62),
        { sizePt: 10.5 }
      );
      const col3ImgsXml = (row.gvImagesProcessed || [])
        .map((g) =>
          media.buildImageParagraph(
            g.pngBase64,
            g.widthPt || col3ImgMaxW,
            g.heightPt || Math.round(col3ImgMaxW * 0.62)
          )
        )
        .join('');
      const col3Xml = col3TextXml + col3ImgsXml;

      // Column 4: HS text + formation diagrams
      const col4TextXml = buildTextLinesAndInlineImagesXml(
        row.hs || '',
        'c4',
        row,
        media,
        col4DiagMaxW,
        Math.round(col4DiagMaxW * 0.56),
        { sizePt: 10.5 }
      );
      const col4DiagXml = (row.diagrams || [])
        .map((d) =>
          media.buildImageParagraph(
            d.pngBase64,
            d.widthPt || col4DiagMaxW,
            d.heightPt || Math.round(col4DiagMaxW * 0.56)
          )
        )
        .join('');
      const col4Xml = col4TextXml + col4DiagXml;

      if (activeBlueprint && activeBlueprint.columnMode !== '4col_standard' && bpWidths) {
        const projectedCells = projectRowForBlueprint(row, rowIdx, activeBlueprint.columnMode);
        const blockXmlBySource = (sourceCol: 'stt' | 'c1' | 'lvd' | 'c3' | 'c4', textVal?: string) => {
          if (sourceCol === 'stt') {
            return buildTextPara(textVal || String(rowIdx + 1), { sizePt: 10.5, bold: true }, { align: 'center', spaceAfterPt: 0 });
          }
          if (sourceCol === 'c1') return col1Xml;
          if (sourceCol === 'lvd') return lvdXml;
          if (sourceCol === 'c3') return col3Xml;
          return col4Xml;
        };

        const rowCells = projectedCells.map((cell, cIdx) => {
          const inner = cell.blocks
            .map((blk, bIdx) => {
              const badgeXml = blk.badge
                ? buildTextPara(
                    `• ${blk.badge}:`,
                    { sizePt: 10, bold: true, color: '1E3A8A' },
                    { spaceBeforePt: bIdx === 0 ? 0 : 4, spaceAfterPt: 1.5 }
                  )
                : '';
              return badgeXml + blockXmlBySource(blk.sourceCol, blk.text);
            })
            .join('');
          return buildTableCellXml(inner, tableColTwips[cIdx], {
            padX: tableWidthsPct[cIdx] <= 10 ? 35 : 65,
            padY: 50
          });
        });
        return `<w:tr>${rowCells.join('')}</w:tr>`;
      }

      const totalRowTextLen =
        (row.content || '').length + (row.gv || '').length + (row.hs || '').length;
      const totalRowImages =
        (row.contentImagesProcessed?.length || 0) +
        (row.gvImagesProcessed?.length || 0) +
        (row.diagrams?.length || 0) +
        Object.keys(row.inlineRasterizedMap || {}).length;
      const trPrXml = totalRowTextLen <= 480 && totalRowImages <= 1 ? '<w:trPr><w:cantSplit/></w:trPr>' : '';

      return `<w:tr>${trPrXml}${[
        buildTableCellXml(col1Xml, tableColTwips[0], { padX: 65, padY: 50 }),
        buildTableCellXml(lvdXml, tableColTwips[1], { padX: 35, padY: 50 }),
        buildTableCellXml(col3Xml, tableColTwips[2], { padX: 65, padY: 50 }),
        buildTableCellXml(col4Xml, tableColTwips[3], { padX: 65, padY: 50 })
      ].join('')}</w:tr>`;
    });

    bodyBlocks.push(buildTableXml(tableColTwips, [headerRowXml, ...bodyRowsXml]));

    // Section IV (uniform 2 dotted lines when blank)
    if (showSec4) {
      const dottedLine = '……………………………………………………………………………………………………………………………………………………………………';
      const adjText = (plan.postLessonAdjustment || '').trim();
      bodyBlocks.push(
        buildTextPara(bpSec4.toUpperCase(), { sizePt: 12, bold: true }, { spaceBeforePt: 6, spaceAfterPt: 2, keepNext: true })
      );
      if (adjText) {
        bodyBlocks.push(
          buildTextPara(adjText, { sizePt: 11, italic: true, color: '444444' }, { leftIndentPt: 14, spaceAfterPt: 6 })
        );
      } else {
        bodyBlocks.push(
          buildTextPara(dottedLine, { sizePt: 11, italic: true, color: '444444' }, { leftIndentPt: 14, spaceAfterPt: 3 }),
          buildTextPara(dottedLine, { sizePt: 11, italic: true, color: '444444' }, { leftIndentPt: 14, spaceAfterPt: 6 })
        );
      }
    }

    if (isIntlStandardViEnabled()) {
      const intlPack = buildInternationalStandardPackVi({
        level: 'primary',
        grade: Number(plan.grade) || 1,
        topic: cleanTopicForDisplay(plan.topic || ''),
        lessonTitle: cleanLessonTitleForHeader(plan.title || ''),
        equipment: [plan.locationEquipment?.teacherTools, plan.locationEquipment?.studentTools]
          .filter(Boolean)
          .join('; ')
      });
      bodyBlocks.push(...buildInternationalStandardPackDocxXml(intlPack));
    }

    if (planIdx < processedPlans.length - 1) {
      bodyBlocks.push(buildPageBreakPara());
    }
  });

  // 3. Final Signature Block (respects cleared/empty names!)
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

    const sigColumns: Array<{ title: string; name: string; pct: number }> =
      sigCount === 1
        ? [
            { title: '', name: '', pct: 55 },
            { title: rightTitle, name: teacherName, pct: 45 }
          ]
        : sigCount === 2
        ? [
            { title: leftTitle, name: principalName || headName, pct: 50 },
            { title: rightTitle, name: teacherName, pct: 50 }
          ]
        : [
            { title: leftTitle, name: principalName, pct: 33 },
            { title: middleTitle, name: headName, pct: 33 },
            { title: rightTitle, name: teacherName, pct: 34 }
          ];

    const sigTwips = computeColTwips(sigColumns.map((c) => c.pct));
    const dateText = stripLocationFromApprovalDate(approvalDate || firstPlan?.signatures?.locationDate || '');

    const sigRows: string[] = [];
    if (dateText) {
      sigRows.push(
        `<w:tr><w:trPr><w:cantSplit/></w:trPr>${buildTableCellXml(
          buildTextPara(dateText, { sizePt: 11, italic: true }, { align: 'right', spaceBeforePt: 10, spaceAfterPt: 4 }),
          PRINTABLE_WIDTH_TWIPS,
          { noBorder: true, gridSpan: sigColumns.length, padX: 20, padY: 20 }
        )}</w:tr>`
      );
    }

    sigRows.push(
      `<w:tr><w:trPr><w:cantSplit/></w:trPr>${sigColumns
        .map((c, idx) =>
          buildTableCellXml(
            buildTextPara(c.title, { sizePt: 11.5, bold: true }, { align: 'center', spaceAfterPt: 1 }) +
              (c.title
                ? buildTextPara('(Ký, ghi rõ họ tên)', { sizePt: 10, italic: true, color: '555555' }, { align: 'center', spaceAfterPt: 42 })
                : '<w:p/>') +
              buildTextPara(c.name, { sizePt: 11.5, bold: true }, { align: 'center', spaceAfterPt: 2 }),
            sigTwips[idx],
            { noBorder: true, padX: 30, padY: 20 }
          )
        )
        .join('')}</w:tr>`
    );

    bodyBlocks.push(buildTableXml(sigTwips, sigRows, { bordered: false }));
  }

  // 4. Assemble standard OpenXML ZIP archive
  const { default: JSZip } = await import('jszip');
  const zip = new JSZip();

  const allMedia = media.getAll();
  const hasPng = allMedia.some((m) => m.ext === 'png');
  const hasJpg = allMedia.some((m) => m.ext === 'jpeg');

  zip.file(
    '[Content_Types].xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  ${hasPng ? '<Default Extension="png" ContentType="image/png"/>' : ''}
  ${hasJpg ? '<Default Extension="jpg" ContentType="image/jpeg"/>' : ''}
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
  <Override PartName="/word/header1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/>
  <Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/>
</Types>`
  );

  zip.file(
    '_rels/.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`
  );

  zip.file(
    'word/styles.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:docDefaults>
    <w:rPrDefault>
      <w:rPr>
        <w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman" w:eastAsia="Times New Roman"/>
        <w:sz w:val="22"/>
        <w:szCs w:val="22"/>
        <w:lang w:val="vi-VN"/>
      </w:rPr>
    </w:rPrDefault>
    <w:pPrDefault>
      <w:pPr>
        <w:spacing w:before="0" w:after="40" w:line="276" w:lineRule="auto"/>
      </w:pPr>
    </w:pPrDefault>
  </w:docDefaults>
  <w:style w:type="paragraph" w:default="1" w:styleId="Normal">
    <w:name w:val="Normal"/>
  </w:style>
</w:styles>`
  );

  // Synchronized Running Header (Pages 2+ for booklet, all pages for single lesson)
  const headerLeftW = Math.round(PRINTABLE_WIDTH_TWIPS * 0.62);
  const headerRightW = PRINTABLE_WIDTH_TWIPS - headerLeftW;
  const headerLeftText = schoolNameUpper || 'TRƯỜNG TIỂU HỌC';
  const headerRightText = `KẾ HOẠCH BÀI DẠY TUẦN ${week}`;
  zip.file(
    'word/header1.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:hdr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:tbl>
    <w:tblPr>
      <w:tblW w:w="${PRINTABLE_WIDTH_TWIPS}" w:type="dxa"/>
      <w:tblLayout w:type="fixed"/>
      <w:tblBorders>
        <w:top w:val="none" w:sz="0" w:space="0" w:color="auto"/>
        <w:left w:val="none" w:sz="0" w:space="0" w:color="auto"/>
        <w:bottom w:val="single" w:sz="6" w:space="0" w:color="000000"/>
        <w:right w:val="none" w:sz="0" w:space="0" w:color="auto"/>
        <w:insideH w:val="none" w:sz="0" w:space="0" w:color="auto"/>
        <w:insideV w:val="none" w:sz="0" w:space="0" w:color="auto"/>
      </w:tblBorders>
    </w:tblPr>
    <w:tblGrid>
      <w:gridCol w:w="${headerLeftW}"/>
      <w:gridCol w:w="${headerRightW}"/>
    </w:tblGrid>
    <w:tr>
      <w:tc>
        <w:tcPr>
          <w:tcW w:w="${headerLeftW}" w:type="dxa"/>
          <w:tcMar><w:top w:w="0" w:type="dxa"/><w:bottom w:w="40" w:type="dxa"/><w:left w:w="0" w:type="dxa"/><w:right w:w="40" w:type="dxa"/></w:tcMar>
        </w:tcPr>
        ${buildTextPara(headerLeftText, { sizePt: 10.5, bold: true }, { align: 'left', spaceAfterPt: 0 })}
      </w:tc>
      <w:tc>
        <w:tcPr>
          <w:tcW w:w="${headerRightW}" w:type="dxa"/>
          <w:tcMar><w:top w:w="0" w:type="dxa"/><w:bottom w:w="40" w:type="dxa"/><w:left w:w="40" w:type="dxa"/><w:right w:w="0" w:type="dxa"/></w:tcMar>
        </w:tcPr>
        ${buildTextPara(headerRightText, { sizePt: 10.5, bold: true }, { align: 'right', spaceAfterPt: 0 })}
      </w:tc>
    </w:tr>
  </w:tbl>
</w:hdr>`
  );

  // Synchronized Running Footer
  const footerCenterText = teacherNameUpper
    ? `GIÁO VIÊN: ${teacherNameUpper}`
    : `KẾ HOẠCH BÀI DẠY MÔN GIÁO DỤC THỂ CHẤT – TUẦN ${week}`;
  zip.file(
    'word/footer1.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:ftr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:p>
    <w:pPr>
      <w:pBdr>
        <w:top w:val="single" w:sz="6" w:space="4" w:color="000000"/>
      </w:pBdr>
      <w:jc w:val="center"/>
      <w:spacing w:before="40" w:after="0" w:line="240" w:lineRule="auto"/>
    </w:pPr>
    ${buildRunXml(footerCenterText, { sizePt: 10.5 })}
  </w:p>
</w:ftr>`
  );

  const imageRels = allMedia
    .map(
      (m) =>
        `  <Relationship Id="${m.rId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/${m.filename}"/>`
    )
    .join('\n');

  zip.file(
    'word/_rels/document.xml.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rIdStyles" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
  <Relationship Id="rIdHeader1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/header" Target="header1.xml"/>
  <Relationship Id="rIdFooter1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/>
${imageRels}
</Relationships>`
  );

  for (const m of allMedia) {
    zip.file(`word/media/${m.filename}`, m.base64Payload, { base64: true });
  }

  zip.file(
    'word/document.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"
            xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"
            xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"
            xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"
            xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">
  <w:body>
    ${bodyBlocks.join('\n    ')}
    <w:sectPr>
      <w:headerReference w:type="default" r:id="rIdHeader1"/>
      <w:footerReference w:type="default" r:id="rIdFooter1"/>
      ${isWeeklyBooklet ? '<w:titlePg/>' : ''}
      <w:pgSz w:w="11906" w:h="16838"/>
      <w:pgMar w:top="960" w:right="567" w:bottom="900" w:left="1134" w:header="420" w:footer="420" w:gutter="0"/>
    </w:sectPr>
  </w:body>
</w:document>`
  );

  return zip.generateAsync({
    type: 'blob',
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 }
  });
}
