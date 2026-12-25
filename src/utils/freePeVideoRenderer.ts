import { drawSmartPlanWatermarkOnCanvas } from './smartPlanWatermark';

export interface FreeVideoKeyframe {
  stepNumber: number;
  label: string;
  cue: string;
  svgDataUrl: string;
}

export interface RenderFreePeVideoOptions {
  title: string;
  subtitle?: string;
  frames: FreeVideoKeyframe[];
  aspectRatio: '16:9' | '9:16';
  durationSec?: number;
  language?: 'vi' | 'en';
  audioUrl?: string | null;
  onProgress?: (percent: number, label: string) => void;
}

export interface RenderedFreePeVideoResult {
  videoUrl: string;
  blob: Blob;
  durationSec: number;
  hasAudio: boolean;
  mimeType: string;
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Không thể tải khung hình minh họa vector để dựng video.'));
    img.src = src;
  });
}

function loadWatermarkOptional(): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = '/assets/smartplan-watermark.png';
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 2
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];
  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
      if (lines.length >= maxLines - 1) {
        const rest = words.slice(i).join(' ');
        let trimmed = rest;
        while (trimmed.length > 4 && ctx.measureText(`${trimmed}…`).width > maxWidth) {
          trimmed = trimmed.slice(0, -1);
        }
        lines.push(trimmed === rest ? rest : `${trimmed}…`);
        return lines;
      }
    }
  }
  lines.push(current);
  return lines.slice(0, maxLines);
}

function pickSupportedRecorderMime(): string {
  if (typeof MediaRecorder === 'undefined') return '';
  const candidates = [
    'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
    'video/mp4',
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm',
  ];
  for (const mime of candidates) {
    try {
      if (MediaRecorder.isTypeSupported(mime)) return mime;
    } catch {
      // continue
    }
  }
  return '';
}

/**
 * Renders a smooth, playable, downloadable HD PE demonstration video from 4 Free-Tier AI Vector
 * keyframes using HTML5 Canvas + MediaRecorder (0đ server cost, instant experience).
 */
export async function renderFreePeStoryboardVideo(
  options: RenderFreePeVideoOptions
): Promise<RenderedFreePeVideoResult> {
  if (typeof MediaRecorder === 'undefined') {
    throw new Error(
      options.language === 'en'
        ? 'Your browser does not support video recording (MediaRecorder). Please use Chrome, Edge, or Safari.'
        : 'Trình duyệt hiện tại chưa hỗ trợ kết xuất video trực tiếp (MediaRecorder). Vui lòng mở bằng Chrome hoặc Edge.'
    );
  }

  const isEn = options.language === 'en';
  const frames = options.frames.filter((f) => Boolean(f.svgDataUrl));
  if (frames.length === 0) {
    throw new Error(
      isEn
        ? 'No illustration frames available to render the video.'
        : 'Chưa có khung hình hợp lệ để kết xuất video.'
    );
  }

  const width = options.aspectRatio === '9:16' ? 720 : 1280;
  const height = options.aspectRatio === '9:16' ? 1280 : 720;
  const clampedDuration = Math.max(8, Math.min(16, Math.round(options.durationSec || 10)));
  const fps = 24;
  const totalMs = clampedDuration * 1000;
  const segmentMs = totalMs / frames.length;
  const fadeMs = Math.min(480, segmentMs * 0.22);

  options.onProgress?.(10, isEn ? 'Preparing AI vector frames...' : 'Đang nạp 4 khung hình nhịp động tác...');

  const [loadedImages, wmImg] = await Promise.all([
    Promise.all(frames.map((f) => loadImageElement(f.svgDataUrl))),
    loadWatermarkOptional(),
  ]);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Không thể khởi tạo Canvas 2D để dựng video.');
  }

  // Optional audio mixing (teacher voice or PE background track)
  let audioCtx: AudioContext | null = null;
  let audioSource: AudioBufferSourceNode | null = null;
  let hasAudio = false;
  const canvasStream = canvas.captureStream(fps);
  const combinedTracks: MediaStreamTrack[] = [...canvasStream.getVideoTracks()];

  if (options.audioUrl) {
    try {
      const resp = await fetch(options.audioUrl);
      if (resp.ok) {
        const arrayBuf = await resp.arrayBuffer();
        const AudioCtxCtor = window.AudioContext || (window as any).webkitAudioContext;
        if (AudioCtxCtor) {
          audioCtx = new AudioCtxCtor();
          const decoded = await audioCtx.decodeAudioData(arrayBuf.slice(0));
          const dest = audioCtx.createMediaStreamDestination();
          const gain = audioCtx.createGain();
          gain.gain.value = 0.65;
          const srcNode = audioCtx.createBufferSource();
          srcNode.buffer = decoded;
          srcNode.loop = true;
          srcNode.connect(gain);
          gain.connect(dest);
          audioSource = srcNode;
          const aTrack = dest.stream.getAudioTracks()[0];
          if (aTrack) {
            combinedTracks.push(aTrack);
            hasAudio = true;
          }
        }
      }
    } catch {
      // Silently continue without audio if audio decoding fails
      if (audioCtx) {
        audioCtx.close().catch(() => {});
        audioCtx = null;
      }
    }
  }

  const stream = new MediaStream(combinedTracks);
  const chosenMime = pickSupportedRecorderMime();
  const recorder = new MediaRecorder(
    stream,
    chosenMime
      ? { mimeType: chosenMime, videoBitsPerSecond: 3_200_000 }
      : { videoBitsPerSecond: 3_200_000 }
  );

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  const drawFrameAt = (elapsedMs: number) => {
    const safeElapsed = Math.max(0, Math.min(totalMs - 1, elapsedMs));
    const idx = Math.min(frames.length - 1, Math.floor(safeElapsed / segmentMs));
    const localMs = safeElapsed - idx * segmentMs;
    const localProgress = Math.max(0, Math.min(1, localMs / segmentMs));
    const globalProgress = Math.max(0, Math.min(1, safeElapsed / totalMs));

    // Clean bright backdrop
    const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
    bgGrad.addColorStop(0, '#f8fafc');
    bgGrad.addColorStop(1, '#e2e8f0');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    const drawScaledVisual = (img: HTMLImageElement, alpha: number, progress: number, dir: number) => {
      ctx.save();
      ctx.globalAlpha = alpha;
      // Subtle smooth Ken Burns zoom (1.00 -> 1.045) + gentle pan
      const zoom = 1.0 + progress * 0.042;
      const panX = (progress - 0.5) * 18 * dir;
      const imgAspect = (img.naturalWidth || width) / (img.naturalHeight || height);
      const canvasAspect = width / height;
      let drawW = width;
      let drawH = height;
      if (imgAspect > canvasAspect) {
        drawW = width;
        drawH = width / imgAspect;
      } else {
        drawH = height;
        drawW = height * imgAspect;
      }
      const scaledW = drawW * zoom;
      const scaledH = drawH * zoom;
      const dx = (width - scaledW) / 2 + panX;
      const dy = (height - scaledH) / 2;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, dx, dy, scaledW, scaledH);
      ctx.restore();
    };

    const currentImg = loadedImages[idx];
    const dir = idx % 2 === 0 ? 1 : -1;

    // Crossfade transition from previous frame at segment start
    if (idx > 0 && localMs < fadeMs) {
      const t = localMs / fadeMs;
      drawScaledVisual(loadedImages[idx - 1], 1 - t, 1, -dir);
      drawScaledVisual(currentImg, t, localProgress, dir);
    } else {
      drawScaledVisual(currentImg, 1, localProgress, dir);
    }

    // Top Header Bar (Title + Free AI Demo Badge + Step Pills)
    const padX = Math.round(width * 0.03);
    const topY = Math.round(height * 0.028);
    const pillH = Math.round(Math.max(36, height * 0.056));

    ctx.save();
    drawRoundedRect(ctx, padX, topY, Math.min(width - padX * 2, width * 0.68), pillH + 14, 14);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.80)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#34d399';
    ctx.font = `800 ${Math.round(pillH * 0.31)}px system-ui, -apple-system, "Segoe UI", sans-serif`;
    ctx.textBaseline = 'top';
    ctx.fillText(
      isEn ? 'FREE AI PREVIEW · PE SMARTPLAN 2.0' : 'BẢN TRẢI NGHIỆM MIỄN PHÍ · PE SMARTPLAN 2.0',
      padX + 14,
      topY + 7
    );

    ctx.fillStyle = '#ffffff';
    ctx.font = `700 ${Math.round(pillH * 0.42)}px system-ui, -apple-system, "Segoe UI", sans-serif`;
    const cleanTitle = (options.title || (isEn ? 'PE Demonstration' : 'Thị phạm GDTC')).slice(0, 48);
    ctx.fillText(cleanTitle, padX + 14, topY + 7 + Math.round(pillH * 0.42));
    ctx.restore();

    // Top-right 4-step beat indicator pills
    const stepSize = Math.round(Math.max(30, height * 0.044));
    const stepGap = 8;
    const totalStepW = frames.length * stepSize + (frames.length - 1) * stepGap;
    const stepStartX = width - padX - totalStepW;
    for (let s = 0; s < frames.length; s++) {
      const sx = stepStartX + s * (stepSize + stepGap);
      const isCurrent = s === idx;
      const isDone = s < idx;
      ctx.save();
      drawRoundedRect(ctx, sx, topY + 6, stepSize, stepSize, 10);
      ctx.fillStyle = isCurrent
        ? '#059669'
        : isDone
          ? 'rgba(16, 185, 129, 0.72)'
          : 'rgba(15, 23, 42, 0.55)';
      ctx.fill();
      ctx.strokeStyle = isCurrent ? '#a7f3d0' : 'rgba(255,255,255,0.28)';
      ctx.lineWidth = isCurrent ? 2.5 : 1.2;
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = `800 ${Math.round(stepSize * 0.48)}px system-ui, -apple-system, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${s + 1}`, sx + stepSize / 2, topY + 6 + stepSize / 2 + 1);
      ctx.restore();
    }

    // Bottom Subtitle Coaching Cue Banner
    const activeFrame = frames[idx];
    const bannerH = Math.round(Math.max(82, height * 0.135));
    const bannerW = Math.round(width * 0.72);
    const bannerX = padX;
    const bannerY = height - bannerH - Math.round(height * 0.032);

    ctx.save();
    drawRoundedRect(ctx, bannerX, bannerY, bannerW, bannerH, 16);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const stepBadgeText =
      activeFrame.label ||
      (isEn ? `Step ${idx + 1}/${frames.length}` : `Nhịp ${idx + 1}/${frames.length}`);
    ctx.fillStyle = '#6ee7b7';
    ctx.font = `800 ${Math.round(bannerH * 0.21)}px system-ui, -apple-system, "Segoe UI", sans-serif`;
    ctx.textBaseline = 'top';
    ctx.fillText(stepBadgeText.toUpperCase(), bannerX + 16, bannerY + 11);

    ctx.fillStyle = '#ffffff';
    const cueFontPx = Math.round(bannerH * 0.25);
    ctx.font = `600 ${cueFontPx}px system-ui, -apple-system, "Segoe UI", sans-serif`;
    const cueLines = wrapTextLines(ctx, activeFrame.cue || '', bannerW - 32, 2);
    cueLines.forEach((line, lineIdx) => {
      ctx.fillText(line, bannerX + 16, bannerY + Math.round(bannerH * 0.37) + lineIdx * (cueFontPx + 5));
    });

    // Bottom progress bar inside banner
    const barY = bannerY + bannerH - 10;
    const barW = bannerW - 32;
    drawRoundedRect(ctx, bannerX + 16, barY, barW, 5, 3);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.fill();

    drawRoundedRect(ctx, bannerX + 16, barY, Math.max(8, barW * globalProgress), 5, 3);
    ctx.fillStyle = '#10b981';
    ctx.fill();
    ctx.restore();

    // Official PE SmartPlan 2.0 copyright badge in bottom-right
    drawSmartPlanWatermarkOnCanvas(ctx, width, height, wmImg);
  };

  return new Promise<RenderedFreePeVideoResult>((resolve, reject) => {
    let rafId = 0;
    let finished = false;

    const cleanupAudio = () => {
      try {
        audioSource?.stop();
      } catch {
        // ignore
      }
      if (audioCtx) {
        audioCtx.close().catch(() => {});
        audioCtx = null;
      }
    };

    recorder.onerror = () => {
      if (finished) return;
      finished = true;
      cancelAnimationFrame(rafId);
      cleanupAudio();
      reject(new Error(isEn ? 'Failed to encode free preview video.' : 'Lỗi khi ghi tệp video trải nghiệm miễn phí.'));
    };

    recorder.onstop = () => {
      if (finished) return;
      finished = true;
      cleanupAudio();
      const outMime = recorder.mimeType || chosenMime || 'video/webm';
      const blob = new Blob(chunks, { type: outMime });
      const videoUrl = URL.createObjectURL(blob);
      options.onProgress?.(100, isEn ? 'Free demo video ready!' : 'Đã hoàn tất Video trải nghiệm miễn phí!');
      resolve({
        videoUrl,
        blob,
        durationSec: clampedDuration,
        hasAudio,
        mimeType: outMime,
      });
    };

    // Draw initial frame before starting recorder
    drawFrameAt(0);
    recorder.start(250);
    if (audioSource) {
      try {
        audioSource.start(0);
      } catch {
        // ignore
      }
    }

    const startTime = performance.now();
    let lastReportedPct = 15;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      drawFrameAt(elapsed);

      const pct = Math.min(98, Math.round(15 + (elapsed / totalMs) * 83));
      if (pct >= lastReportedPct + 4) {
        lastReportedPct = pct;
        options.onProgress?.(
          pct,
          isEn
            ? `Rendering free animated video (${pct}%)...`
            : `Đang kết xuất Video mô phỏng miễn phí (${pct}%)...`
        );
      }

      if (elapsed >= totalMs) {
        if (recorder.state === 'recording') {
          recorder.stop();
        }
        return;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
  });
}
