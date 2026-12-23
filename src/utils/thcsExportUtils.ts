import { SchoolSettings } from '../types/gdtc';
import {
  ThcsLessonPlan5512,
  ThcsWeeklyScheduleRow,
  getThcsElectiveSportMeta,
} from '../data/thcsCurriculumData';
import { stripLocationFromApprovalDate } from './academicCalendar';
import {
  DOCX_DOCUMENT_NAMESPACES,
  DocxImageRegistry,
  renderAttachmentsHtmlBlock,
  renderCellAttachmentsHtml,
} from './docxImageEmbedHelper';
import {
  buildInternationalStandardPackDocxXml,
  buildInternationalStandardPackVi,
  isIntlStandardViEnabled,
  renderInternationalStandardPackHtml,
} from './internationalPeStandardsVi';

function escHtml(text?: string): string {
  if (!text) return '';
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function nlToBr(text?: string): string {
  return escHtml(text || '').replace(/\r?\n/g, '<br/>');
}

function xmlEsc(text?: string): string {
  if (!text) return '';
  return String(text)
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export interface ThcsExportOptions {
  plans: ThcsLessonPlan5512[];
  scheduleRows?: ThcsWeeklyScheduleRow[];
  includeSchedule?: boolean;
  week: number;
  dateRange: string;
  approvalDate: string;
  settings: SchoolSettings;
  layoutStyle?: 'standard_5512' | 'table_2col';
}

function getResolvedThcsSchoolName(settings: SchoolSettings, plans: ThcsLessonPlan5512[]): string {
  if (plans[0]?.schoolName?.trim()) return plans[0].schoolName.trim();
  const raw = (settings.schoolName || 'TRƯỜNG THCS ...').trim();
  return /tiểu học/i.test(raw) ? raw.replace(/tiểu học/gi, 'THCS') : raw;
}

/**
 * Generates clean, official A4 HTML (Times New Roman 12-13pt) for THCS Công văn 5512
 * suitable for Browser Print / PDF and Microsoft Word (.doc).
 */
export function buildThcsPrintableHtml(opts: ThcsExportOptions): string {
  const {
    plans,
    scheduleRows = [],
    includeSchedule = false,
    week,
    dateRange,
    approvalDate,
    settings,
    layoutStyle = 'standard_5512',
  } = opts;

  const schoolName = getResolvedThcsSchoolName(settings, plans);
  const deptName = plans[0]?.departmentName || 'TỔ GIÁO DỤC THỂ CHẤT – NGHỆ THUẬT';
  const teacherName = plans[0]?.teacherName || settings.teacherName || 'Giáo viên GDTC';
  const cleanApprovalDate = stripLocationFromApprovalDate(approvalDate);
  const schoolYear = settings.schoolYear || '2026 - 2027';

  const scheduleBlock =
    includeSchedule && scheduleRows.length > 0
      ? `
    <div class="thcs-page">
      <table class="header-tbl">
        <tr>
          <td style="width:52%; text-align:center;">
            <div style="font-weight:bold; font-size:12pt;">${escHtml(schoolName.toUpperCase())}</div>
            <div style="font-weight:bold; font-size:11.5pt;">${escHtml(deptName.toUpperCase())}</div>
            <div style="width:120px; border-bottom:1px solid #000; margin:3px auto 0;"></div>
          </td>
          <td style="width:48%; text-align:center;">
            <div style="font-weight:bold; font-size:12pt;">CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</div>
            <div style="font-weight:bold; font-size:12pt; text-decoration:underline;">Độc lập – Tự do – Hạnh phúc</div>
          </td>
        </tr>
      </table>

      <div style="text-align:center; margin:14px 0 8px;">
        <div style="font-size:14pt; font-weight:bold;">KẾ HOẠCH DẠY HỌC TUẦN ${week} (CẤP THCS)</div>
        <div style="font-size:12pt; font-style:italic; margin-top:2px;">(${escHtml(dateRange)} · Năm học ${escHtml(schoolYear)})</div>
        <div style="font-size:11.5pt; margin-top:2px;">Môn: Giáo dục thể chất (Khối 6 – 9 · GDPT 2018) · Giáo viên: <strong>${escHtml(teacherName)}</strong></div>
      </div>

      <table class="data-tbl">
        <thead>
          <tr>
            <th style="width:13%;">Thứ / Buổi</th>
            <th style="width:6%;">Tiết</th>
            <th style="width:8%;">Lớp</th>
            <th style="width:31%;">Tên bài học</th>
            <th style="width:7%;">PPCT</th>
            <th style="width:20%;">ND Tích hợp / Điều chỉnh</th>
            <th style="width:15%;">Thiết bị / ĐDDH</th>
          </tr>
        </thead>
        <tbody>
          ${scheduleRows
            .map(
              (r) => `
            <tr>
              <td style="text-align:center; font-weight:bold;">${escHtml(r.dayOfWeek)}</td>
              <td style="text-align:center;">${r.period}</td>
              <td style="text-align:center; font-weight:bold;">${escHtml(r.className)}</td>
              <td>${escHtml(r.lessonTitle)}</td>
              <td style="text-align:center; font-weight:bold;">${r.ppct}</td>
              <td>${nlToBr(r.integrationNotes)}</td>
              <td>${nlToBr(r.equipment)}</td>
            </tr>
          `
            )
            .join('')}
        </tbody>
      </table>

      <table class="sig-tbl" style="margin-top:18px;">
        <tr>
          <td style="width:33%;"></td>
          <td style="width:33%;"></td>
          <td style="width:34%; text-align:center; font-style:italic;">${escHtml(cleanApprovalDate)}</td>
        </tr>
        <tr>
          <td style="text-align:center; font-weight:bold;">DUYỆT CỦA BAN GIÁM HIỆU<br/><span style="font-weight:normal; font-style:italic; font-size:10.5pt;">(Ký, ghi rõ họ tên)</span><br/><br/><br/><br/>${escHtml(settings.approverPrincipal || '')}</td>
          <td style="text-align:center; font-weight:bold;">TỔ TRƯỞNG CHUYÊN MÔN<br/><span style="font-weight:normal; font-style:italic; font-size:10.5pt;">(Ký, ghi rõ họ tên)</span><br/><br/><br/><br/>${escHtml(settings.approverHead || '')}</td>
          <td style="text-align:center; font-weight:bold;">GIÁO VIÊN SOẠN DẠY<br/><span style="font-weight:normal; font-style:italic; font-size:10.5pt;">(Ký, ghi rõ họ tên)</span><br/><br/><br/><br/>${escHtml(teacherName)}</td>
        </tr>
      </table>
    </div>
    <div class="page-break"></div>
  `
      : '';

  const planBlocks = plans
    .map((plan, pIdx) => {
      const sportMeta = getThcsElectiveSportMeta(plan.electiveSport);
      const effectiveDateRange = (dateRange || plan.dateRange || '').trim();
      const effectiveApproval = stripLocationFromApprovalDate(approvalDate || plan.approvalDate);

      const activitiesHtml = plan.activities
        .map((act) => {
          const mainLeftImgs = act.leftAttachments || [];
          const mainRightImgs = [...(act.rightAttachments || []), ...(act.attachments || [])];
          const extraRows = act.extraRows || [];
          const useTableLayout = layoutStyle === 'table_2col' || extraRows.length > 0;

          if (useTableLayout) {
            const extraRowsHtml = extraRows
              .map(
                (row) => `
                  <tr>
                    <td>
                      ${row.leftContent ? `<div>${nlToBr(row.leftContent)}</div>` : ''}
                      ${renderCellAttachmentsHtml(row.leftImages)}
                    </td>
                    <td>
                      ${row.rightContent ? `<div>${nlToBr(row.rightContent)}</div>` : ''}
                      ${renderCellAttachmentsHtml(row.rightImages)}
                    </td>
                  </tr>
                `
              )
              .join('');

            return `
              <div class="act-block">
                <div class="act-title">${escHtml(act.title)} <span style="font-weight:normal; font-style:italic;">(${escHtml(act.durationLabel)})</span></div>
                <div class="sub-item"><strong>a) Mục tiêu:</strong> ${nlToBr(act.goal)}</div>
                <div class="sub-item"><strong>b) Nội dung:</strong><br/>${nlToBr(act.content)}</div>
                <div class="sub-item"><strong>c) Sản phẩm:</strong> ${nlToBr(act.product)}</div>
                <div class="sub-item"><strong>d) Tổ chức thực hiện:</strong></div>
                <table class="data-tbl" style="margin-top:4px; margin-bottom:8px;">
                  <thead>
                    <tr>
                      <th style="width:58%;">Hoạt động của Giáo viên và Học sinh (4 bước CV 5512)</th>
                      <th style="width:42%;">Lượng vận động &amp; Tổ chức đội hình</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>
                        <div><strong>- Bước 1 (Chuyển giao nhiệm vụ):</strong> ${nlToBr(act.step1Transfer)}</div>
                        <div style="margin-top:3px;"><strong>- Bước 2 (Thực hiện nhiệm vụ):</strong> ${nlToBr(act.step2Execute)}</div>
                        <div style="margin-top:3px;"><strong>- Bước 3 (Báo cáo, thảo luận):</strong> ${nlToBr(act.step3Report)}</div>
                        <div style="margin-top:3px;"><strong>- Bước 4 (Kết luận, nhận định):</strong> ${nlToBr(act.step4Conclude)}</div>
                        ${renderCellAttachmentsHtml(mainLeftImgs)}
                      </td>
                      <td>
                        <div><strong>Lượng vận động:</strong> ${nlToBr(act.lvd)}</div>
                        <div style="margin-top:4px;"><strong>Đội hình tổ chức:</strong> ${nlToBr(act.formationNote)}</div>
                        ${renderCellAttachmentsHtml(mainRightImgs)}
                      </td>
                    </tr>
                    ${extraRowsHtml}
                  </tbody>
                </table>
              </div>
            `;
          }

          const allStandardImgs = [...mainLeftImgs, ...mainRightImgs];
          return `
            <div class="act-block">
              <div class="act-title">${escHtml(act.title)} <span style="font-weight:normal; font-style:italic;">(${escHtml(act.durationLabel)})</span></div>
              <div class="sub-item"><strong>a) Mục tiêu:</strong> ${nlToBr(act.goal)}</div>
              <div class="sub-item"><strong>b) Nội dung:</strong><br/>${nlToBr(act.content)}<br/><em>- Lượng vận động: ${escHtml(act.lvd)}</em></div>
              <div class="sub-item"><strong>c) Sản phẩm:</strong> ${nlToBr(act.product)}</div>
              <div class="sub-item"><strong>d) Tổ chức thực hiện:</strong></div>
              <div class="step-list">
                <div><strong>- Chuyển giao nhiệm vụ:</strong> ${nlToBr(act.step1Transfer)}</div>
                <div><strong>- Thực hiện nhiệm vụ:</strong> ${nlToBr(act.step2Execute)}</div>
                <div><strong>- Báo cáo, thảo luận:</strong> ${nlToBr(act.step3Report)}</div>
                <div><strong>- Kết luận, nhận định:</strong> ${nlToBr(act.step4Conclude)}</div>
                <div><em>- Tổ chức đội hình sân bãi:</em> ${nlToBr(act.formationNote)}</div>
              </div>
              ${renderAttachmentsHtmlBlock(allStandardImgs)}
            </div>
          `;
        })
        .join('');

      return `
      ${pIdx > 0 ? '<div class="page-break"></div>' : ''}
      <div class="thcs-page">
        <table class="header-tbl">
          <tr>
            <td style="width:52%; text-align:left; vertical-align:top;">
              <div><strong>Trường:</strong> ${escHtml(plan.schoolName || schoolName)}</div>
              <div><strong>Tổ:</strong> ${escHtml(plan.departmentName || deptName)}</div>
            </td>
            <td style="width:48%; text-align:right; vertical-align:top;">
              <div><strong>Họ và tên giáo viên:</strong> ${escHtml(plan.teacherName || teacherName)}</div>
              <div style="font-style:italic; font-size:11pt;">Năm học: ${escHtml(schoolYear)}</div>
            </td>
          </tr>
        </table>

        <div style="text-align:center; margin:12px 0 10px;">
          <div style="font-size:14pt; font-weight:bold;">KẾ HOẠCH BÀI DẠY (CHUẨN CÔNG VĂN 5512)</div>
          <div style="font-size:12.5pt; font-weight:bold; margin-top:3px;">${escHtml(plan.topic)}</div>
          <div style="font-size:12.5pt; font-weight:bold; margin-top:2px;">TÊN BÀI DẠY: ${escHtml(plan.title.toUpperCase())}</div>
          <div style="font-size:11.5pt; margin-top:4px;">
            Môn học: <strong>Giáo dục thể chất</strong>; Lớp: <strong>${escHtml(plan.classList)}</strong> (Khối ${plan.grade}) · Bộ sách: KNTT · Tự chọn: ${escHtml(sportMeta.name)}
          </div>
          <div style="font-size:11.5pt; font-style:italic; margin-top:2px;">
            Tuần ${plan.week} (Học kì ${plan.semester}) · Tiết PPCT: <strong>${plan.period}</strong> · Thời lượng: ${plan.durationMinutes} phút · ${escHtml(effectiveDateRange)}
          </div>
        </div>

        <div class="sec-heading">I. MỤC TIÊU</div>
        <div class="sub-item"><strong>1. Về kiến thức:</strong><br/>${nlToBr(plan.objectives.knowledge)}</div>
        <div class="sub-item"><strong>2. Về năng lực:</strong></div>
        <div class="step-list">
          <div><em>a) Năng lực chung:</em><br/>${nlToBr(plan.objectives.generalCompetencies)}</div>
          <div><em>b) Năng lực đặc thù môn GDTC:</em><br/>${nlToBr(plan.objectives.specificCompetencies)}</div>
        </div>
        <div class="sub-item"><strong>3. Về phẩm chất:</strong><br/>${nlToBr(plan.objectives.qualities)}</div>
        ${
          plan.objectives.integration?.trim()
            ? `<div class="sub-item"><strong>4. Nội dung lồng ghép / Tích hợp:</strong> ${nlToBr(plan.objectives.integration)}</div>`
            : ''
        }

        <div class="sec-heading">II. THIẾT BỊ DẠY HỌC VÀ HỌC LIỆU</div>
        <div class="sub-item"><strong>1. Đối với giáo viên:</strong> ${nlToBr(plan.equipment.teacher)}</div>
        <div class="sub-item"><strong>2. Đối với học sinh:</strong> ${nlToBr(plan.equipment.student)}</div>
        <div class="sub-item"><strong>3. Địa điểm tập luyện:</strong> ${nlToBr(plan.equipment.venue)}</div>

        <div class="sec-heading">III. TIẾN TRÌNH DẠY HỌC</div>
        ${activitiesHtml}

        <div class="sec-heading">IV. ĐIỀU CHỈNH, RÚT KINH NGHIỆM SAU BÀI DẠY</div>
        <div class="sub-item">${nlToBr(plan.postLessonReflection)}</div>

        ${
          isIntlStandardViEnabled()
            ? renderInternationalStandardPackHtml(
                buildInternationalStandardPackVi({
                  level: 'thcs',
                  grade: plan.grade,
                  topic: plan.topic,
                  lessonTitle: plan.title,
                  lessonKind: plan.lessonKind,
                  equipment: [plan.equipment.teacher, plan.equipment.student].filter(Boolean).join('; '),
                  sportName: sportMeta.name,
                })
              )
            : ''
        }

        <table class="sig-tbl" style="margin-top:16px;">
          <tr>
            <td style="width:50%;"></td>
            <td style="width:50%; text-align:center; font-style:italic;">${escHtml(effectiveApproval)}</td>
          </tr>
          <tr>
            <td style="text-align:center; font-weight:bold;">TỔ TRƯỞNG CHUYÊN MÔN<br/><span style="font-weight:normal; font-style:italic; font-size:10.5pt;">(Ký, ghi rõ họ tên)</span><br/><br/><br/><br/>${escHtml(settings.approverHead || '')}</td>
            <td style="text-align:center; font-weight:bold;">GIÁO VIÊN SOẠN DẠY<br/><span style="font-weight:normal; font-style:italic; font-size:10.5pt;">(Ký, ghi rõ họ tên)</span><br/><br/><br/><br/>${escHtml(plan.teacherName || teacherName)}</td>
          </tr>
        </table>
      </div>
    `;
    })
    .join('\n');

  return `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <title>Giáo án GDTC THCS (CV 5512) - Tuần ${week}</title>
  <style>
    @page { size: A4 portrait; margin: 1.5cm 1.2cm 1.5cm 2.0cm; }
    body {
      font-family: "Times New Roman", Times, serif;
      font-size: 12pt;
      line-height: 1.32;
      color: #000000;
      margin: 0;
      padding: 0;
    }
    .thcs-page {
      width: 100%;
    }
    .page-break {
      page-break-before: always;
      break-before: page;
    }
    table.header-tbl, table.sig-tbl {
      width: 100%;
      border-collapse: collapse;
    }
    table.header-tbl td, table.sig-tbl td {
      border: none;
      padding: 2px 4px;
      font-size: 12pt;
    }
    table.data-tbl {
      width: 100%;
      border-collapse: collapse;
      margin-top: 6px;
    }
    table.data-tbl th, table.data-tbl td {
      border: 1px solid #000000;
      padding: 5px 6px;
      vertical-align: top;
      font-size: 11.5pt;
      line-height: 1.28;
    }
    table.data-tbl th {
      background: #f1f5f9;
      text-align: center;
      font-weight: bold;
    }
    .sec-heading {
      font-size: 12.5pt;
      font-weight: bold;
      margin-top: 10px;
      margin-bottom: 4px;
    }
    .act-block {
      margin-top: 8px;
      margin-bottom: 6px;
    }
    .act-title {
      font-size: 12pt;
      font-weight: bold;
      margin-bottom: 3px;
    }
    .sub-item {
      margin-bottom: 4px;
      text-align: justify;
    }
    .step-list {
      padding-left: 14px;
      margin-bottom: 4px;
      text-align: justify;
    }
    .step-list > div {
      margin-bottom: 2px;
    }
  </style>
</head>
<body>
  ${scheduleBlock}
  ${planBlocks}
</body>
</html>`;
}

// =========================================================================
// Native OpenXML (.DOCX) Builder for THCS Công văn 5512
// =========================================================================
const PRINTABLE_WIDTH_TWIPS = 10090; // A4 (11906) - Left 2.0cm (1134) - Right 1.2cm (682)

interface RunOpts {
  sizePt?: number;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  color?: string;
}

interface ParaOpts {
  align?: 'left' | 'center' | 'right' | 'both';
  spaceBeforePt?: number;
  spaceAfterPt?: number;
  leftIndentPt?: number;
  lineSpacingMult?: number;
  keepNext?: boolean;
}

function wRun(text: string, opts: RunOpts = {}): string {
  const halfPts = Math.round((opts.sizePt ?? 12) * 2);
  const rPr: string[] = [
    '<w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman" w:eastAsia="Times New Roman"/>',
    `<w:sz w:val="${halfPts}"/>`,
    `<w:szCs w:val="${halfPts}"/>`,
  ];
  if (opts.bold) rPr.push('<w:b/><w:bCs/>');
  if (opts.italic) rPr.push('<w:i/><w:iCs/>');
  if (opts.underline) rPr.push('<w:u w:val="single"/>');
  if (opts.color) rPr.push(`<w:color w:val="${opts.color.replace('#', '')}"/>`);

  const lines = String(text ?? '').split(/\r?\n/);
  const parts = lines
    .map((line, i) => `${i > 0 ? '<w:br/>' : ''}<w:t xml:space="preserve">${xmlEsc(line)}</w:t>`)
    .join('');
  return `<w:r><w:rPr>${rPr.join('')}</w:rPr>${parts}</w:r>`;
}

function wPara(runsXml: string, opts: ParaOpts = {}): string {
  const pPr: string[] = [];
  if (opts.align && opts.align !== 'left') pPr.push(`<w:jc w:val="${opts.align}"/>`);
  const before = Math.round((opts.spaceBeforePt ?? 0) * 20);
  const after = Math.round((opts.spaceAfterPt ?? 3) * 20);
  const line = Math.round((opts.lineSpacingMult ?? 1.18) * 240);
  pPr.push(`<w:spacing w:before="${before}" w:after="${after}" w:line="${line}" w:lineRule="auto"/>`);
  if (opts.leftIndentPt && opts.leftIndentPt > 0) {
    pPr.push(`<w:ind w:left="${Math.round(opts.leftIndentPt * 20)}"/>`);
  }
  if (opts.keepNext) pPr.push('<w:keepNext/>');
  return `<w:p><w:pPr>${pPr.join('')}</w:pPr>${runsXml}</w:p>`;
}

function wText(text: string, runOpts: RunOpts = {}, paraOpts: ParaOpts = {}): string {
  return wPara(wRun(text, runOpts), paraOpts);
}

function wLabelText(label: string, body: string, opts: { leftIndentPt?: number; italicLabel?: boolean } = {}): string {
  const runs =
    wRun(label, { bold: !opts.italicLabel, italic: opts.italicLabel, sizePt: 12 }) +
    wRun(' ' + (body || ''), { sizePt: 12 });
  return wPara(runs, { align: 'both', spaceAfterPt: 3, leftIndentPt: opts.leftIndentPt ?? 0 });
}

function wPageBreak(): string {
  return '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
}

function computeTwips(pcts: number[]): number[] {
  const sum = pcts.reduce((a, b) => a + b, 0) || 100;
  const arr = pcts.map((p) => Math.max(400, Math.round((p / sum) * PRINTABLE_WIDTH_TWIPS)));
  const diff = PRINTABLE_WIDTH_TWIPS - arr.reduce((a, b) => a + b, 0);
  if (arr.length > 0) arr[arr.length - 1] += diff;
  return arr;
}

function wCell(contentXml: string, widthTwips: number, opts: { shaded?: boolean; noBorder?: boolean } = {}): string {
  const borders = opts.noBorder
    ? '<w:tcBorders><w:top w:val="none"/><w:left w:val="none"/><w:bottom w:val="none"/><w:right w:val="none"/></w:tcBorders>'
    : '<w:tcBorders><w:top w:val="single" w:sz="4" w:space="0" w:color="000000"/><w:left w:val="single" w:sz="4" w:space="0" w:color="000000"/><w:bottom w:val="single" w:sz="4" w:space="0" w:color="000000"/><w:right w:val="single" w:sz="4" w:space="0" w:color="000000"/></w:tcBorders>';
  const shd = opts.shaded ? '<w:shd w:val="clear" w:color="auto" w:fill="F1F5F9"/>' : '';
  return `<w:tc><w:tcPr><w:tcW w:w="${widthTwips}" w:type="dxa"/>${borders}${shd}<w:tcMar><w:top w:w="70" w:type="dxa"/><w:left w:w="90" w:type="dxa"/><w:bottom w:w="70" w:type="dxa"/><w:right w:w="90" w:type="dxa"/></w:tcMar><w:vAlign w:val="top"/></w:tcPr>${contentXml || '<w:p/>'}</w:tc>`;
}

function wTable(colTwips: number[], rowsXml: string[], bordered: boolean = true): string {
  const grid = colTwips.map((w) => `<w:gridCol w:w="${w}"/>`).join('');
  const tblBorders = bordered
    ? '<w:tblBorders><w:top w:val="single" w:sz="4" w:space="0" w:color="000000"/><w:left w:val="single" w:sz="4" w:space="0" w:color="000000"/><w:bottom w:val="single" w:sz="4" w:space="0" w:color="000000"/><w:right w:val="single" w:sz="4" w:space="0" w:color="000000"/><w:insideH w:val="single" w:sz="4" w:space="0" w:color="000000"/><w:insideV w:val="single" w:sz="4" w:space="0" w:color="000000"/></w:tblBorders>'
    : '<w:tblBorders><w:top w:val="none"/><w:left w:val="none"/><w:bottom w:val="none"/><w:right w:val="none"/><w:insideH w:val="none"/><w:insideV w:val="none"/></w:tblBorders>';
  return `<w:tbl><w:tblPr><w:tblW w:w="${PRINTABLE_WIDTH_TWIPS}" w:type="dxa"/><w:tblLayout w:type="fixed"/>${tblBorders}</w:tblPr><w:tblGrid>${grid}</w:tblGrid>${rowsXml.join('')}</w:tbl>`;
}

export async function buildThcsNativeDocxBlob(opts: ThcsExportOptions): Promise<Blob> {
  const {
    plans,
    scheduleRows = [],
    includeSchedule = false,
    week,
    dateRange,
    approvalDate,
    settings,
    layoutStyle = 'standard_5512',
  } = opts;

  const schoolName = getResolvedThcsSchoolName(settings, plans);
  const deptName = plans[0]?.departmentName || 'TỔ GIÁO DỤC THỂ CHẤT – NGHỆ THUẬT';
  const teacherName = plans[0]?.teacherName || settings.teacherName || 'Giáo viên GDTC';
  const cleanApproval = stripLocationFromApprovalDate(approvalDate);
  const schoolYear = settings.schoolYear || '2026 - 2027';

  const body: string[] = [];
  const imageRegistry = new DocxImageRegistry();

  if (includeSchedule && scheduleRows.length > 0) {
    const hdrTwips = computeTwips([52, 48]);
    body.push(
      wTable(
        hdrTwips,
        [
          `<w:tr>${wCell(
            wText(schoolName.toUpperCase(), { sizePt: 11.5, bold: true }, { align: 'center', spaceAfterPt: 1 }) +
              wText(deptName.toUpperCase(), { sizePt: 11, bold: true }, { align: 'center', spaceAfterPt: 2 }),
            hdrTwips[0],
            { noBorder: true }
          )}${wCell(
            wText('CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM', { sizePt: 11.5, bold: true }, { align: 'center', spaceAfterPt: 1 }) +
              wText('Độc lập – Tự do – Hạnh phúc', { sizePt: 11.5, bold: true, underline: true }, { align: 'center', spaceAfterPt: 2 }),
            hdrTwips[1],
            { noBorder: true }
          )}</w:tr>`,
        ],
        false
      )
    );

    body.push(wText(`KẾ HOẠCH DẠY HỌC TUẦN ${week} (CẤP THCS)`, { sizePt: 14, bold: true }, { align: 'center', spaceBeforePt: 8, spaceAfterPt: 2 }));
    body.push(wText(`(${dateRange} · Năm học ${schoolYear})`, { sizePt: 11.5, italic: true }, { align: 'center', spaceAfterPt: 2 }));
    body.push(wText(`Môn: Giáo dục thể chất (Khối 6–9 · GDPT 2018) · Giáo viên: ${teacherName}`, { sizePt: 11.5 }, { align: 'center', spaceAfterPt: 8 }));

    const schTwips = computeTwips([13, 6, 8, 31, 7, 20, 15]);
    const headers = ['Thứ / Buổi', 'Tiết', 'Lớp', 'Tên bài học', 'PPCT', 'ND Tích hợp / Điều chỉnh', 'Thiết bị / ĐDDH'];
    const schRows: string[] = [
      `<w:tr><w:trPr><w:tblHeader/></w:trPr>${headers
        .map((h, i) => wCell(wText(h, { sizePt: 11, bold: true }, { align: 'center', spaceAfterPt: 1 }), schTwips[i], { shaded: true }))
        .join('')}</w:tr>`,
      ...scheduleRows.map(
        (r) =>
          `<w:tr>${[
            wCell(wText(r.dayOfWeek, { sizePt: 11, bold: true }, { align: 'center', spaceAfterPt: 1 }), schTwips[0]),
            wCell(wText(String(r.period), { sizePt: 11 }, { align: 'center', spaceAfterPt: 1 }), schTwips[1]),
            wCell(wText(r.className, { sizePt: 11, bold: true }, { align: 'center', spaceAfterPt: 1 }), schTwips[2]),
            wCell(wText(r.lessonTitle, { sizePt: 11 }, { align: 'left', spaceAfterPt: 1 }), schTwips[3]),
            wCell(wText(String(r.ppct), { sizePt: 11, bold: true }, { align: 'center', spaceAfterPt: 1 }), schTwips[4]),
            wCell(wText(r.integrationNotes, { sizePt: 10.5 }, { align: 'left', spaceAfterPt: 1 }), schTwips[5]),
            wCell(wText(r.equipment, { sizePt: 10.5 }, { align: 'left', spaceAfterPt: 1 }), schTwips[6]),
          ].join('')}</w:tr>`
      ),
    ];
    body.push(wTable(schTwips, schRows, true));

    const sig3 = computeTwips([33, 33, 34]);
    body.push(
      wTable(
        sig3,
        [
          `<w:tr>${wCell('<w:p/>', sig3[0], { noBorder: true })}${wCell('<w:p/>', sig3[1], { noBorder: true })}${wCell(
            wText(cleanApproval, { sizePt: 11, italic: true }, { align: 'center', spaceBeforePt: 8, spaceAfterPt: 2 }),
            sig3[2],
            { noBorder: true }
          )}</w:tr>`,
          `<w:tr>${wCell(
            wText('DUYỆT CỦA BAN GIÁM HIỆU', { sizePt: 11, bold: true }, { align: 'center', spaceAfterPt: 1 }) +
              wText('(Ký, ghi rõ họ tên)', { sizePt: 10, italic: true }, { align: 'center', spaceAfterPt: 38 }) +
              wText(settings.approverPrincipal || '', { sizePt: 11, bold: true }, { align: 'center' }),
            sig3[0],
            { noBorder: true }
          )}${wCell(
            wText('TỔ TRƯỞNG CHUYÊN MÔN', { sizePt: 11, bold: true }, { align: 'center', spaceAfterPt: 1 }) +
              wText('(Ký, ghi rõ họ tên)', { sizePt: 10, italic: true }, { align: 'center', spaceAfterPt: 38 }) +
              wText(settings.approverHead || '', { sizePt: 11, bold: true }, { align: 'center' }),
            sig3[1],
            { noBorder: true }
          )}${wCell(
            wText('GIÁO VIÊN SOẠN DẠY', { sizePt: 11, bold: true }, { align: 'center', spaceAfterPt: 1 }) +
              wText('(Ký, ghi rõ họ tên)', { sizePt: 10, italic: true }, { align: 'center', spaceAfterPt: 38 }) +
              wText(teacherName, { sizePt: 11, bold: true }, { align: 'center' }),
            sig3[2],
            { noBorder: true }
          )}</w:tr>`,
        ],
        false
      )
    );
    body.push(wPageBreak());
  }

  for (let pIdx = 0; pIdx < plans.length; pIdx++) {
    const plan = plans[pIdx];
    if (pIdx > 0) body.push(wPageBreak());
    const sportMeta = getThcsElectiveSportMeta(plan.electiveSport);
    const effectiveDate = (dateRange || plan.dateRange || '').trim();
    const effectiveApproval = stripLocationFromApprovalDate(approvalDate || plan.approvalDate);

    const topTwips = computeTwips([52, 48]);
    body.push(
      wTable(
        topTwips,
        [
          `<w:tr>${wCell(
            wPara(wRun('Trường: ', { bold: true, sizePt: 11.5 }) + wRun(plan.schoolName || schoolName, { sizePt: 11.5 }), { spaceAfterPt: 1 }) +
              wPara(wRun('Tổ: ', { bold: true, sizePt: 11.5 }) + wRun(plan.departmentName || deptName, { sizePt: 11.5 }), { spaceAfterPt: 1 }),
            topTwips[0],
            { noBorder: true }
          )}${wCell(
            wPara(wRun('Họ và tên giáo viên: ', { bold: true, sizePt: 11.5 }) + wRun(plan.teacherName || teacherName, { sizePt: 11.5 }), { align: 'right', spaceAfterPt: 1 }) +
              wText(`Năm học: ${schoolYear}`, { sizePt: 11, italic: true }, { align: 'right', spaceAfterPt: 1 }),
            topTwips[1],
            { noBorder: true }
          )}</w:tr>`,
        ],
        false
      )
    );

    body.push(wText('KẾ HOẠCH BÀI DẠY (CHUẨN CÔNG VĂN 5512)', { sizePt: 14, bold: true }, { align: 'center', spaceBeforePt: 8, spaceAfterPt: 2 }));
    body.push(wText(plan.topic, { sizePt: 12, bold: true }, { align: 'center', spaceAfterPt: 2 }));
    body.push(wText(`TÊN BÀI DẠY: ${plan.title.toUpperCase()}`, { sizePt: 12.5, bold: true }, { align: 'center', spaceAfterPt: 3 }));
    body.push(
      wText(
        `Môn học: Giáo dục thể chất; Lớp: ${plan.classList} (Khối ${plan.grade}) · Bộ sách KNTT · Tự chọn: ${sportMeta.name}`,
        { sizePt: 11.5 },
        { align: 'center', spaceAfterPt: 1 }
      )
    );
    body.push(
      wText(
        `Tuần ${plan.week} (Học kì ${plan.semester}) · Tiết PPCT: ${plan.period} · Thời lượng: ${plan.durationMinutes} phút · ${effectiveDate}`,
        { sizePt: 11.5, italic: true },
        { align: 'center', spaceAfterPt: 8 }
      )
    );

    // I. MỤC TIÊU
    body.push(wText('I. MỤC TIÊU', { sizePt: 12.5, bold: true }, { spaceBeforePt: 6, spaceAfterPt: 3, keepNext: true }));
    body.push(wText('1. Về kiến thức:', { sizePt: 12, bold: true }, { spaceAfterPt: 2 }));
    body.push(wText(plan.objectives.knowledge, { sizePt: 12 }, { align: 'both', leftIndentPt: 10, spaceAfterPt: 3 }));
    body.push(wText('2. Về năng lực:', { sizePt: 12, bold: true }, { spaceAfterPt: 2 }));
    body.push(wText('a) Năng lực chung:', { sizePt: 12, italic: true }, { leftIndentPt: 10, spaceAfterPt: 1 }));
    body.push(wText(plan.objectives.generalCompetencies, { sizePt: 12 }, { align: 'both', leftIndentPt: 16, spaceAfterPt: 3 }));
    body.push(wText('b) Năng lực đặc thù môn GDTC:', { sizePt: 12, italic: true }, { leftIndentPt: 10, spaceAfterPt: 1 }));
    body.push(wText(plan.objectives.specificCompetencies, { sizePt: 12 }, { align: 'both', leftIndentPt: 16, spaceAfterPt: 3 }));
    body.push(wText('3. Về phẩm chất:', { sizePt: 12, bold: true }, { spaceAfterPt: 2 }));
    body.push(wText(plan.objectives.qualities, { sizePt: 12 }, { align: 'both', leftIndentPt: 10, spaceAfterPt: 3 }));
    if (plan.objectives.integration?.trim()) {
      body.push(wLabelText('4. Nội dung lồng ghép / Tích hợp:', plan.objectives.integration));
    }

    // II. THIẾT BỊ DẠY HỌC VÀ HỌC LIỆU
    body.push(wText('II. THIẾT BỊ DẠY HỌC VÀ HỌC LIỆU', { sizePt: 12.5, bold: true }, { spaceBeforePt: 6, spaceAfterPt: 3, keepNext: true }));
    body.push(wLabelText('1. Đối với giáo viên:', plan.equipment.teacher));
    body.push(wLabelText('2. Đối với học sinh:', plan.equipment.student));
    body.push(wLabelText('3. Địa điểm tập luyện:', plan.equipment.venue));

    // III. TIẾN TRÌNH DẠY HỌC
    body.push(wText('III. TIẾN TRÌNH DẠY HỌC', { sizePt: 12.5, bold: true }, { spaceBeforePt: 6, spaceAfterPt: 3, keepNext: true }));

    for (const act of plan.activities) {
      body.push(
        wPara(
          wRun(act.title + ' ', { sizePt: 12, bold: true }) + wRun(`(${act.durationLabel})`, { sizePt: 11.5, italic: true }),
          { spaceBeforePt: 6, spaceAfterPt: 2, keepNext: true }
        )
      );
      body.push(wLabelText('a) Mục tiêu:', act.goal));
      body.push(wText('b) Nội dung:', { sizePt: 12, bold: true }, { spaceAfterPt: 1 }));
      body.push(wText(act.content, { sizePt: 12 }, { align: 'both', leftIndentPt: 10, spaceAfterPt: 2 }));
      body.push(wLabelText('- Lượng vận động:', act.lvd, { leftIndentPt: 10, italicLabel: true }));
      body.push(wLabelText('c) Sản phẩm:', act.product));
      body.push(wText('d) Tổ chức thực hiện:', { sizePt: 12, bold: true }, { spaceAfterPt: 2 }));

      const mainLeftImgs = act.leftAttachments || [];
      const mainRightImgs = [...(act.rightAttachments || []), ...(act.attachments || [])];
      const extraRows = act.extraRows || [];
      const useTableLayout = layoutStyle === 'table_2col' || extraRows.length > 0;

      if (useTableLayout) {
        const twoCol = computeTwips([58, 42]);
        const leftImgXml = (
          await imageRegistry.buildAttachmentsXml(mainLeftImgs, {
            maxWidthEmu: 3350000,
            maxHeightEmu: 2300000,
          })
        ).join('');
        const rightImgXml = (
          await imageRegistry.buildAttachmentsXml(mainRightImgs, {
            maxWidthEmu: 2380000,
            maxHeightEmu: 1850000,
          })
        ).join('');

        const tableRowsXml: string[] = [
          `<w:tr><w:trPr><w:tblHeader/></w:trPr>${wCell(
            wText('Hoạt động của Giáo viên và Học sinh (4 bước CV 5512)', { sizePt: 11, bold: true }, { align: 'center' }),
            twoCol[0],
            { shaded: true }
          )}${wCell(
            wText('Lượng vận động & Tổ chức đội hình', { sizePt: 11, bold: true }, { align: 'center' }),
            twoCol[1],
            { shaded: true }
          )}</w:tr>`,
          `<w:tr>${wCell(
            wLabelText('- Bước 1 (Chuyển giao nhiệm vụ):', act.step1Transfer) +
              wLabelText('- Bước 2 (Thực hiện nhiệm vụ):', act.step2Execute) +
              wLabelText('- Bước 3 (Báo cáo, thảo luận):', act.step3Report) +
              wLabelText('- Bước 4 (Kết luận, nhận định):', act.step4Conclude) +
              leftImgXml,
            twoCol[0]
          )}${wCell(
            wLabelText('Lượng vận động:', act.lvd) +
              wLabelText('Đội hình tổ chức:', act.formationNote) +
              rightImgXml,
            twoCol[1]
          )}</w:tr>`,
        ];

        for (const row of extraRows) {
          const rowLeftImgs = (
            await imageRegistry.buildAttachmentsXml(row.leftImages, {
              maxWidthEmu: 3350000,
              maxHeightEmu: 2300000,
            })
          ).join('');
          const rowRightImgs = (
            await imageRegistry.buildAttachmentsXml(row.rightImages, {
              maxWidthEmu: 2380000,
              maxHeightEmu: 1850000,
            })
          ).join('');
          const rowLeftText = row.leftContent?.trim()
            ? wText(row.leftContent, { sizePt: 12 }, { align: 'both', spaceAfterPt: 3 })
            : '';
          const rowRightText = row.rightContent?.trim()
            ? wText(row.rightContent, { sizePt: 12 }, { align: 'both', spaceAfterPt: 3 })
            : '';
          tableRowsXml.push(
            `<w:tr>${wCell(rowLeftText + rowLeftImgs, twoCol[0])}${wCell(
              rowRightText + rowRightImgs,
              twoCol[1]
            )}</w:tr>`
          );
        }

        body.push(wTable(twoCol, tableRowsXml, true));
      } else {
        body.push(wLabelText('- Chuyển giao nhiệm vụ:', act.step1Transfer, { leftIndentPt: 10 }));
        body.push(wLabelText('- Thực hiện nhiệm vụ:', act.step2Execute, { leftIndentPt: 10 }));
        body.push(wLabelText('- Báo cáo, thảo luận:', act.step3Report, { leftIndentPt: 10 }));
        body.push(wLabelText('- Kết luận, nhận định:', act.step4Conclude, { leftIndentPt: 10 }));
        body.push(wLabelText('- Tổ chức đội hình sân bãi:', act.formationNote, { leftIndentPt: 10, italicLabel: true }));

        const allStandardImgs = [...mainLeftImgs, ...mainRightImgs];
        if (allStandardImgs.length > 0) {
          const imgParagraphs = await imageRegistry.buildAttachmentsXml(allStandardImgs);
          body.push(...imgParagraphs);
        }
      }
    }

    // IV. ĐIỀU CHỈNH SAU BÀI DẠY
    body.push(wText('IV. ĐIỀU CHỈNH, RÚT KINH NGHIỆM SAU BÀI DẠY', { sizePt: 12.5, bold: true }, { spaceBeforePt: 8, spaceAfterPt: 3, keepNext: true }));
    body.push(wText(plan.postLessonReflection, { sizePt: 12 }, { align: 'both', leftIndentPt: 8, spaceAfterPt: 6 }));

    if (isIntlStandardViEnabled()) {
      const intlPack = buildInternationalStandardPackVi({
        level: 'thcs',
        grade: plan.grade,
        topic: plan.topic,
        lessonTitle: plan.title,
        lessonKind: plan.lessonKind,
        equipment: [plan.equipment.teacher, plan.equipment.student].filter(Boolean).join('; '),
        sportName: sportMeta.name,
      });
      body.push(...buildInternationalStandardPackDocxXml(intlPack));
    }

    // Signature block
    const sig2 = computeTwips([50, 50]);
    body.push(
      wTable(
        sig2,
        [
          `<w:tr>${wCell('<w:p/>', sig2[0], { noBorder: true })}${wCell(
            wText(effectiveApproval, { sizePt: 11.5, italic: true }, { align: 'center', spaceBeforePt: 6, spaceAfterPt: 2 }),
            sig2[1],
            { noBorder: true }
          )}</w:tr>`,
          `<w:tr>${wCell(
            wText('TỔ TRƯỞNG CHUYÊN MÔN', { sizePt: 11.5, bold: true }, { align: 'center', spaceAfterPt: 1 }) +
              wText('(Ký, ghi rõ họ tên)', { sizePt: 10.5, italic: true }, { align: 'center', spaceAfterPt: 40 }) +
              wText(settings.approverHead || '', { sizePt: 11.5, bold: true }, { align: 'center' }),
            sig2[0],
            { noBorder: true }
          )}${wCell(
            wText('GIÁO VIÊN SOẠN DẠY', { sizePt: 11.5, bold: true }, { align: 'center', spaceAfterPt: 1 }) +
              wText('(Ký, ghi rõ họ tên)', { sizePt: 10.5, italic: true }, { align: 'center', spaceAfterPt: 40 }) +
              wText(plan.teacherName || teacherName, { sizePt: 11.5, bold: true }, { align: 'center' }),
            sig2[1],
            { noBorder: true }
          )}</w:tr>`,
        ],
        false
      )
    );
  }

  const { default: JSZip } = await import('jszip');
  const zip = new JSZip();

  const imgContentTypes = imageRegistry.getContentTypeDefaultsXml();
  const imgRels = imageRegistry.getRelationshipsXml();
  imageRegistry.addMediaFilesToZip(zip);

  zip.file(
    '[Content_Types].xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
${imgContentTypes ? imgContentTypes + '\n' : ''}  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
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
        <w:sz w:val="24"/>
        <w:szCs w:val="24"/>
        <w:lang w:val="vi-VN"/>
      </w:rPr>
    </w:rPrDefault>
    <w:pPrDefault>
      <w:pPr>
        <w:spacing w:before="0" w:after="60" w:line="280" w:lineRule="auto"/>
      </w:pPr>
    </w:pPrDefault>
  </w:docDefaults>
  <w:style w:type="paragraph" w:default="1" w:styleId="Normal">
    <w:name w:val="Normal"/>
  </w:style>
</w:styles>`
  );

  zip.file(
    'word/_rels/document.xml.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rIdStyles" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
${imgRels ? imgRels + '\n' : ''}</Relationships>`
  );

  zip.file(
    'word/document.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document ${DOCX_DOCUMENT_NAMESPACES}>
  <w:body>
    ${body.join('\n    ')}
    <w:sectPr>
      <w:pgSz w:w="11906" w:h="16838"/>
      <w:pgMar w:top="850" w:right="682" w:bottom="850" w:left="1134" w:header="708" w:footer="708" w:gutter="0"/>
    </w:sectPr>
  </w:body>
</w:document>`
  );

  return zip.generateAsync({
    type: 'blob',
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export async function downloadThcsDocx(opts: ThcsExportOptions, filename: string): Promise<void> {
  const blob = await buildThcsNativeDocxBlob(opts);
  triggerBlobDownload(blob, filename.endsWith('.docx') ? filename : `${filename}.docx`);
}

export function downloadThcsDoc(opts: ThcsExportOptions, filename: string): void {
  const html = buildThcsPrintableHtml(opts);
  const blob = new Blob(['\ufeff', html], { type: 'application/msword;charset=utf-8' });
  triggerBlobDownload(blob, filename.endsWith('.doc') ? filename : `${filename}.doc`);
}

export function printThcsHtml(opts: ThcsExportOptions): void {
  const html = buildThcsPrintableHtml(opts);
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);
  const doc = iframe.contentWindow?.document;
  if (!doc) {
    document.body.removeChild(iframe);
    return;
  }
  doc.open();
  doc.write(html);
  doc.close();
  window.setTimeout(() => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } finally {
      window.setTimeout(() => {
        if (document.body.contains(iframe)) document.body.removeChild(iframe);
      }, 2000);
    }
  }, 300);
}
