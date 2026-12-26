import * as pdfjsLib from 'pdfjs-dist';
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

let isWorkerConfigured = false;

export function ensurePdfJsWorkerConfigured(): void {
  if (isWorkerConfigured) return;
  if (typeof window !== 'undefined' && pdfjsLib.GlobalWorkerOptions) {
    pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker;
    isWorkerConfigured = true;
  }
}

export type PdfJsSourceInput =
  | { url: string }
  | { data: ArrayBuffer | Uint8Array };

/**
 * Full-fidelity pdf.js document options for Vietnamese textbooks (NXBGD / KNTT / Cánh Diều / CTST):
 * - cMapUrl + cMapPacked: decodes Type0 / CIDFont / Identity-H Vietnamese Unicode fonts
 * - standardFontDataUrl + useSystemFonts: prevents invisible body text on non-embedded standard fonts
 * - wasmUrl: enables JBIG2 (monochrome MRC text masks) & OpenJPEG (JPEG2000) & QCMS decoding
 * - iccUrl: accurate CMYK/ICC color reproduction
 */
export function getPdfJsDocumentOptions(source: PdfJsSourceInput) {
  ensurePdfJsWorkerConfigured();
  const base = typeof window !== 'undefined' ? window.location.origin : '';
  return {
    ...source,
    cMapUrl: `${base}/pdfjs/cmaps/`,
    cMapPacked: true,
    standardFontDataUrl: `${base}/pdfjs/standard_fonts/`,
    wasmUrl: `${base}/pdfjs/wasm/`,
    iccUrl: `${base}/pdfjs/iccs/`,
    useSystemFonts: true,
    useWorkerFetch: true,
    isEvalSupported: false,
    enableXfa: false,
  };
}
