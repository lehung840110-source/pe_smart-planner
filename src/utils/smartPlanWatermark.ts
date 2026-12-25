const WATERMARK_ASSET_PATH = '/assets/smartplan-watermark.png';

let cachedWatermarkImgPromise: Promise<HTMLImageElement | null> | null = null;

function loadWatermarkImage(): Promise<HTMLImageElement | null> {
  if (cachedWatermarkImgPromise) return cachedWatermarkImgPromise;
  cachedWatermarkImgPromise = new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => {
      cachedWatermarkImgPromise = null;
      resolve(null);
    };
    img.src = WATERMARK_ASSET_PATH;
  });
  return cachedWatermarkImgPromise;
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

/**
 * Draws the official PE SmartPlan 2.0 copyright badge cleanly in the bottom-right corner
 * of any CanvasRenderingContext2D (used for both 1K/2K/4K images and client-side video export).
 */
export function drawSmartPlanWatermarkOnCanvas(
  ctx: CanvasRenderingContext2D,
  canvasWidth: number,
  canvasHeight: number,
  wmImg: HTMLImageElement | null
): void {
  const marginX = Math.max(14, Math.round(canvasWidth * 0.018));
  const marginY = Math.max(14, Math.round(canvasHeight * 0.02));

  if (wmImg && wmImg.naturalWidth > 0 && wmImg.naturalHeight > 0) {
    const ratio = wmImg.naturalHeight / wmImg.naturalWidth;
    const targetW = Math.round(
      Math.min(Math.max(canvasWidth * 0.21, 156), Math.min(canvasWidth * 0.42, 460))
    );
    const targetH = Math.round(targetW * ratio);
    const x = Math.max(8, canvasWidth - targetW - marginX);
    const y = Math.max(8, canvasHeight - targetH - marginY);

    ctx.save();
    ctx.globalAlpha = 0.96;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(wmImg, x, y, targetW, targetH);
    ctx.restore();
    return;
  }

  // Programmatic fallback if PNG asset is temporarily unavailable
  const badgeW = Math.round(Math.min(Math.max(canvasWidth * 0.22, 175), 420));
  const badgeH = Math.round(badgeW * 0.24);
  const x = Math.max(8, canvasWidth - badgeW - marginX);
  const y = Math.max(8, canvasHeight - badgeH - marginY);

  ctx.save();
  drawRoundedRectPath(ctx, x, y, badgeW, badgeH, badgeH * 0.28);
  ctx.fillStyle = 'rgba(12, 24, 48, 0.76)';
  ctx.fill();
  ctx.lineWidth = Math.max(1.5, badgeH * 0.03);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.stroke();

  const titleSize = Math.round(badgeH * 0.34);
  const subSize = Math.round(badgeH * 0.21);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `700 ${titleSize}px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
  ctx.textBaseline = 'top';
  ctx.fillText('PE SmartPlan 2.0', x + badgeH * 0.24, y + badgeH * 0.16);

  ctx.fillStyle = 'rgba(186, 230, 253, 0.95)';
  ctx.font = `500 ${subSize}px system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
  ctx.fillText('© Bản quyền Học liệu GDTC', x + badgeH * 0.24, y + badgeH * 0.58);
  ctx.restore();
}

/**
 * Permanently burns the official PE SmartPlan 2.0 copyright logo into a generated HD image
 * at its full native resolution (1K / 2K / 4K) without quality degradation.
 */
export async function applySmartPlanImageWatermark(imageDataUrl: string): Promise<string> {
  if (!imageDataUrl) return imageDataUrl;
  const wmImg = await loadWatermarkImage();

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const w = img.naturalWidth || 1024;
        const h = img.naturalHeight || 768;
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(imageDataUrl);
          return;
        }
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, w, h);
        drawSmartPlanWatermarkOnCanvas(ctx, w, h, wmImg);

        const isJpeg = imageDataUrl.startsWith('data:image/jpeg');
        resolve(isJpeg ? canvas.toDataURL('image/jpeg', 0.94) : canvas.toDataURL('image/png'));
      } catch {
        resolve(imageDataUrl);
      }
    };
    img.onerror = () => resolve(imageDataUrl);
    img.src = imageDataUrl;
  });
}

/**
 * Client-side fallback for environments without server ffmpeg (e.g. Vercel serverless):
 * plays the video onto an offscreen Canvas with the crisp PE SmartPlan logo burned into every frame
 * and downloads the watermarked recording, falling back to direct MP4 download if unsupported.
 */
export async function downloadVideoWithWatermarkFallback(
  videoUrl: string,
  filenameBase: string,
  alreadyServerWatermarked: boolean,
  preferredMimeType?: string
): Promise<{ usedClientBurn: boolean; ext: string }> {
  const triggerDownload = (href: string, name: string) => {
    const a = document.createElement('a');
    a.href = href;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const preferredExt = preferredMimeType && /webm/i.test(preferredMimeType) ? 'webm' : 'mp4';

  if (alreadyServerWatermarked || typeof MediaRecorder === 'undefined') {
    triggerDownload(videoUrl, `${filenameBase}.${preferredExt}`);
    return { usedClientBurn: false, ext: preferredExt };
  }

  const wmImg = await loadWatermarkImage();

  try {
    const resp = await fetch(videoUrl);
    if (!resp.ok) throw new Error('Fetch failed');
    const serverStamped = resp.headers.get('x-smartplan-watermarked') === '1';
    const rawBlob = await resp.blob();
    const rawBlobUrl = URL.createObjectURL(rawBlob);

    if (serverStamped) {
      triggerDownload(rawBlobUrl, `${filenameBase}.mp4`);
      setTimeout(() => URL.revokeObjectURL(rawBlobUrl), 15000);
      return { usedClientBurn: false, ext: 'mp4' };
    }

    const mimeCandidates = [
      'video/mp4;codecs=avc1.42E01E',
      'video/mp4',
      'video/webm;codecs=vp9',
      'video/webm;codecs=vp8',
      'video/webm'
    ];
    const supportedMime = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m));
    if (!supportedMime) {
      triggerDownload(rawBlobUrl, `${filenameBase}.mp4`);
      setTimeout(() => URL.revokeObjectURL(rawBlobUrl), 15000);
      return { usedClientBurn: false, ext: 'mp4' };
    }

    const recorded = await new Promise<Blob>((resolve, reject) => {
      const video = document.createElement('video');
      video.src = rawBlobUrl;
      video.muted = true;
      video.playsInline = true;
      video.crossOrigin = 'anonymous';

      video.onloadedmetadata = () => {
        const w = video.videoWidth || 1280;
        const h = video.videoHeight || 720;
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('No canvas context'));
          return;
        }

        const stream = canvas.captureStream(30);
        const recorder = new MediaRecorder(stream, {
          mimeType: supportedMime,
          videoBitsPerSecond: 4_500_000
        });
        const chunks: BlobPart[] = [];
        recorder.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) chunks.push(ev.data);
        };
        recorder.onstop = () => {
          resolve(new Blob(chunks, { type: supportedMime }));
        };
        recorder.onerror = () => reject(new Error('Recorder failed'));

        let rafId = 0;
        const renderFrame = () => {
          ctx.drawImage(video, 0, 0, w, h);
          drawSmartPlanWatermarkOnCanvas(ctx, w, h, wmImg);
          if (!video.paused && !video.ended) {
            rafId = requestAnimationFrame(renderFrame);
          }
        };

        video.onended = () => {
          cancelAnimationFrame(rafId);
          ctx.drawImage(video, 0, 0, w, h);
          drawSmartPlanWatermarkOnCanvas(ctx, w, h, wmImg);
          if (recorder.state !== 'inactive') recorder.stop();
        };

        recorder.start(200);
        video
          .play()
          .then(() => {
            renderFrame();
          })
          .catch(reject);
      };

      video.onerror = () => reject(new Error('Video load failed'));
    });

    URL.revokeObjectURL(rawBlobUrl);
    const ext = supportedMime.includes('mp4') ? 'mp4' : 'webm';
    const outUrl = URL.createObjectURL(recorded);
    triggerDownload(outUrl, `${filenameBase}.${ext}`);
    setTimeout(() => URL.revokeObjectURL(outUrl), 15000);
    return { usedClientBurn: true, ext };
  } catch {
    triggerDownload(videoUrl, `${filenameBase}.mp4`);
    return { usedClientBurn: false, ext: 'mp4' };
  }
}
