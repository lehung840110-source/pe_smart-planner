export const HD_DOWNLOAD_LOCKED_MESSAGE =
  'Quý thầy đang sử dụng tài khoản trải nghiệm tính năng này hiện tạm khóa. Vui lòng liên hệ quản trị viên để mở khóa tính năng tạo học liệu chất lượng cao. Trân trọng cảm ơn Quý thầy cô!';

function cleanFileBaseName(title: string, fallback = 'hoc_lieu_gdtc'): string {
  const cleaned = (title || '')
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, ' ')
    .trim()
    .replace(/\s+/g, '_');
  return cleaned.slice(0, 70) || fallback;
}

function triggerBrowserDownload(href: string, filename: string): void {
  const a = document.createElement('a');
  a.href = href;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

/**
 * Downloads the original full-resolution HD PNG file (for licensed / admin accounts).
 */
export function downloadHighQualityImage(
  imageUrl: string,
  title: string,
  resolutionTag = 'HD'
): void {
  if (!imageUrl) return;
  const base = cleanFileBaseName(title);
  triggerBrowserDownload(imageUrl, `${base}_chat_luong_cao_${resolutionTag}.png`);
}

/**
 * Renders and downloads a standard browser-resolution image (max 800px)
 * specifically optimized for inserting into Word / lesson plans (allowed for all accounts).
 */
export async function downloadStandardLessonImage(
  imageUrl: string,
  title: string
): Promise<void> {
  if (!imageUrl) return;
  const base = cleanFileBaseName(title);
  const filename = `${base}_chen_giao_an.jpg`;

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const naturalW = img.naturalWidth || 800;
        const naturalH = img.naturalHeight || 600;
        const maxDim = 800;
        const scale = Math.min(1, maxDim / Math.max(naturalW, naturalH));
        const targetW = Math.max(1, Math.round(naturalW * scale));
        const targetH = Math.max(1, Math.round(naturalH * scale));

        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          triggerBrowserDownload(imageUrl, filename);
          resolve();
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, targetW, targetH);
        ctx.drawImage(img, 0, 0, targetW, targetH);
        const standardDataUrl = canvas.toDataURL('image/jpeg', 0.86);
        triggerBrowserDownload(standardDataUrl, filename);
        resolve();
      } catch {
        triggerBrowserDownload(imageUrl, `${base}_chen_giao_an.png`);
        resolve();
      }
    };
    img.onerror = () => {
      triggerBrowserDownload(imageUrl, `${base}_chen_giao_an.png`);
      resolve();
    };
    img.src = imageUrl;
  });
}
