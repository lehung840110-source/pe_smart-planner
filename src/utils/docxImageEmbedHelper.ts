import { DiagramAttachment } from '../types/gdtc';
import { rasterizeImageUrlToPngDataUri } from './slideVisualGenerator';

function escHtml(text: string): string {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escXml(text: string): string {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function renderAttachmentsHtmlBlock(attachments?: DiagramAttachment[]): string {
  if (!attachments || attachments.length === 0) return '';

  // Chunk into rows of 2 so Word .DOC / print layouts stay tidy
  const rows: string[] = [];
  for (let i = 0; i < attachments.length; i += 2) {
    const pair = attachments.slice(i, i + 2);
    const pairHtml = pair
      .map(
        (att) => `
        <td style="border:none; padding:5px; text-align:center; vertical-align:top; width:${pair.length === 1 ? '100%' : '50%'};">
          <div style="border:1px solid #cbd5e1; border-radius:6px; padding:6px; background:#ffffff; page-break-inside:avoid;">
            <img src="${escHtml(att.url)}" alt="${escHtml(att.title)}" style="max-width:100%; max-height:190px; object-fit:contain; display:block; margin:0 auto;" />
            <div style="margin-top:4px; font-size:10.5pt; font-style:italic; color:#334155;">${escHtml(att.title)}</div>
          </div>
        </td>`
      )
      .join('');
    rows.push(`<tr>${pairHtml}</tr>`);
  }

  return `<table style="width:100%; border-collapse:collapse; margin-top:6px; margin-bottom:6px; page-break-inside:avoid;"><tbody>${rows.join('')}</tbody></table>`;
}

/**
 * Renders images/diagrams cleanly INSIDE an HTML table cell (<td>) without creating
 * outer blocks outside the table.
 */
export function renderCellAttachmentsHtml(attachments?: DiagramAttachment[]): string {
  if (!attachments || attachments.length === 0) return '';
  return attachments
    .map(
      (att) => `
      <div style="margin-top:6px; padding:4px; border:1px solid #cbd5e1; border-radius:4px; background:#ffffff; text-align:center; page-break-inside:avoid;">
        <img src="${escHtml(att.url)}" alt="${escHtml(att.title)}" style="max-width:100%; max-height:175px; object-fit:contain; display:block; margin:0 auto;" />
        <div style="margin-top:3px; font-size:10pt; font-style:italic; color:#334155;">${escHtml(att.title)}</div>
      </div>`
    )
    .join('');
}

interface EmbeddedImageEntry {
  rId: string;
  fileName: string;
  ext: 'png' | 'jpg';
  bytes: Uint8Array;
}

function measureImageDataUri(dataUri: string): Promise<{ w: number; h: number }> {
  return new Promise((resolve) => {
    try {
      const img = new Image();
      img.onload = () => {
        resolve({
          w: img.naturalWidth || 800,
          h: img.naturalHeight || 500,
        });
      };
      img.onerror = () => resolve({ w: 800, h: 500 });
      img.src = dataUri;
    } catch {
      resolve({ w: 800, h: 500 });
    }
  });
}

function dataUriToBytes(dataUri: string): { bytes: Uint8Array; ext: 'png' | 'jpg' } | null {
  const match = dataUri.match(/^data:image\/(png|jpeg|jpg);base64,(.+)$/i);
  if (!match) return null;
  const ext: 'png' | 'jpg' = match[1].toLowerCase() === 'png' ? 'png' : 'jpg';
  const b64 = match[2];
  const bin = window.atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return { bytes, ext };
}

export const DOCX_DOCUMENT_NAMESPACES =
  'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" ' +
  'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" ' +
  'xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" ' +
  'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" ' +
  'xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"';

export class DocxImageRegistry {
  private entries: EmbeddedImageEntry[] = [];
  private nextDocPrId = 1;

  async buildAttachmentsXml(
    attachments?: DiagramAttachment[],
    sizeOpts?: { maxWidthEmu?: number; maxHeightEmu?: number }
  ): Promise<string[]> {
    if (!attachments || attachments.length === 0) return [];
    const out: string[] = [];

    for (const att of attachments) {
      if (!att?.url) continue;
      const pngOrJpgUri = await rasterizeImageUrlToPngDataUri(att.url, 900, 560);
      if (!pngOrJpgUri) continue;
      const decoded = dataUriToBytes(pngOrJpgUri);
      if (!decoded || decoded.bytes.byteLength === 0) continue;

      const dims = await measureImageDataUri(pngOrJpgUri);
      // Default full-page width ~12.5 cm (4,500,000 EMU); table cells pass narrower limits
      const maxWidthEmu = sizeOpts?.maxWidthEmu ?? 4500000;
      const maxHeightEmu = sizeOpts?.maxHeightEmu ?? 2700000;
      const ratio = dims.w > 0 && dims.h > 0 ? dims.w / dims.h : 1.6;
      let cx = maxWidthEmu;
      let cy = Math.round(cx / ratio);
      if (cy > maxHeightEmu) {
        cy = maxHeightEmu;
        cx = Math.round(cy * ratio);
      }

      const idx = this.entries.length + 1;
      const rId = `rIdImg${idx}`;
      const fileName = `img_${idx}.${decoded.ext}`;
      const docPrId = this.nextDocPrId++;

      this.entries.push({
        rId,
        fileName,
        ext: decoded.ext,
        bytes: decoded.bytes,
      });

      const safeTitle = escXml(att.title || `Hinh ${idx}`);
      const drawingPara = `<w:p><w:pPr><w:jc w:val="center"/><w:spacing w:before="80" w:after="40"/><w:keepNext/></w:pPr><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:effectExtent l="0" t="0" r="0" b="0"/><wp:docPr id="${docPrId}" name="${safeTitle}"/><wp:cNvGraphicFramePr><a:graphicFrameLocks xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" noChangeAspect="1"/></wp:cNvGraphicFramePr><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="${docPrId}" name="${escXml(fileName)}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${rId}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`;

      const captionPara = `<w:p><w:pPr><w:jc w:val="center"/><w:spacing w:before="0" w:after="100"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman" w:eastAsia="Times New Roman"/><w:i/><w:iCs/><w:sz w:val="21"/><w:szCs w:val="21"/><w:color w:val="334155"/></w:rPr><w:t xml:space="preserve">${safeTitle}</w:t></w:r></w:p>`;

      out.push(drawingPara, captionPara);
    }

    return out;
  }

  getContentTypeDefaultsXml(): string {
    const hasPng = this.entries.some((e) => e.ext === 'png');
    const hasJpg = this.entries.some((e) => e.ext === 'jpg');
    const lines: string[] = [];
    if (hasPng) lines.push('  <Default Extension="png" ContentType="image/png"/>');
    if (hasJpg) lines.push('  <Default Extension="jpg" ContentType="image/jpeg"/>');
    return lines.join('\n');
  }

  getRelationshipsXml(): string {
    return this.entries
      .map(
        (e) =>
          `  <Relationship Id="${e.rId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/${e.fileName}"/>`
      )
      .join('\n');
  }

  addMediaFilesToZip(zip: { file: (path: string, data: Uint8Array) => unknown }): void {
    for (const entry of this.entries) {
      zip.file(`word/media/${entry.fileName}`, entry.bytes);
    }
  }
}
