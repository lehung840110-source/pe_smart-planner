import {
  POSTER_SCENE_ASSETS,
  PosterSceneMotifId,
} from './marketingPosterRenderer';

export type VideoAspectRatio = '9:16' | '1:1' | '16:9';
export type VideoMusicMood = 'uplifting_sunlight' | 'warm_empathy' | 'modern_ai' | 'silent';
export type VideoCameraMotion = 'zoom_in' | 'zoom_out' | 'pan_left' | 'pan_right';
export type VideoAccentTheme = 'golden' | 'coral' | 'twilight' | 'indigo' | 'emerald';

export interface VideoStoryboardScene {
  id: string;
  tag: string;
  headline: string;
  caption: string;
  durationSec: number;
  sceneMotif: PosterSceneMotifId;
  motion: VideoCameraMotion;
  customImageDataUrl?: string;
}

export interface MarketingVideoConfig {
  aspectRatio: VideoAspectRatio;
  musicMood: VideoMusicMood;
  accentTheme: VideoAccentTheme;
  footerLabel: string;
  scenes: VideoStoryboardScene[];
}

export interface RenderedMarketingVideo {
  blob: Blob;
  objectUrl: string;
  mimeType: string;
  fileExt: 'mp4' | 'webm';
  durationSec: number;
  sizeBytes: number;
}

export const VIDEO_MUSIC_MOOD_LABELS: Record<VideoMusicMood, { label: string; desc: string }> = {
  uplifting_sunlight: {
    label: 'Nắng vàng tươi vui',
    desc: 'Giai điệu sáng ấm, giàu năng lượng sân tập',
  },
  warm_empathy: {
    label: 'Tâm sự nhẹ nhàng',
    desc: 'Hợp âm trầm ấm, sâu lắng cho chuyện nghề',
  },
  modern_ai: {
    label: 'Hiện đại năng động',
    desc: 'Nhịp điệu trẻ trung cho giải pháp AI & công nghệ',
  },
  silent: {
    label: 'Không nhạc nền',
    desc: 'Tự ghép nhạc thịnh hành khi đăng Reels',
  },
};

export const VIDEO_MOTION_LABELS: Record<VideoCameraMotion, string> = {
  zoom_in: 'Zoom vào mượt',
  zoom_out: 'Zoom ra điện ảnh',
  pan_left: 'Lướt ngang trái',
  pan_right: 'Lướt ngang phải',
};

const ACCENT_THEME_MAP: Record<
  VideoAccentTheme,
  { accent: string; badgeBg: string; badgeInk: string; scrimRgb: string }
> = {
  golden: {
    accent: '#FBBF24',
    badgeBg: 'rgba(251, 191, 36, 0.92)',
    badgeInk: '#1C1917',
    scrimRgb: '18, 28, 20',
  },
  coral: {
    accent: '#FB923C',
    badgeBg: 'rgba(234, 88, 12, 0.94)',
    badgeInk: '#FFFFFF',
    scrimRgb: '34, 15, 8',
  },
  twilight: {
    accent: '#F59E0B',
    badgeBg: 'rgba(245, 158, 11, 0.92)',
    badgeInk: '#1C1917',
    scrimRgb: '24, 18, 15',
  },
  indigo: {
    accent: '#60A5FA',
    badgeBg: 'rgba(37, 99, 235, 0.94)',
    badgeInk: '#FFFFFF',
    scrimRgb: '13, 21, 44',
  },
  emerald: {
    accent: '#34D399',
    badgeBg: 'rgba(5, 150, 105, 0.94)',
    badgeInk: '#FFFFFF',
    scrimRgb: '6, 34, 26',
  },
};

const FONT_STACK = '"Be Vietnam Pro", "Plus Jakarta Sans", "Segoe UI", system-ui, -apple-system, sans-serif';

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned) return [];
  const words = cleaned.split(' ');
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) {
        lines.push(current);
        current = word;
      } else {
        lines.push(word);
        current = '';
      }
      if (lines.length === maxLines) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  const joined = lines.join(' ');
  if (joined.length < cleaned.length && lines.length > 0) {
    let last = lines[lines.length - 1];
    while (last.length > 4 && ctx.measureText(`${last}…`).width > maxWidth) {
      last = last.slice(0, -1).trim();
    }
    lines[lines.length - 1] = `${last}…`;
  }
  return lines;
}

function easeOutCubic(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - clamped, 3);
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  if (!src) return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawKenBurnsPhoto(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  w: number,
  h: number,
  progress: number,
  motion: VideoCameraMotion,
  focalY: number
) {
  const p = Math.max(0, Math.min(1, progress));
  const imgRatio = img.width / Math.max(1, img.height);
  const boxRatio = w / Math.max(1, h);

  let baseW = w;
  let baseH = h;
  if (imgRatio > boxRatio) {
    baseW = h * imgRatio;
  } else {
    baseH = w / imgRatio;
  }

  let scale = 1.08;
  let offsetX = 0;
  let offsetY = 0;

  if (motion === 'zoom_in') {
    scale = 1.02 + p * 0.12;
  } else if (motion === 'zoom_out') {
    scale = 1.14 - p * 0.12;
  } else if (motion === 'pan_left') {
    scale = 1.12;
    offsetX = (0.5 - p) * (w * 0.08);
  } else {
    scale = 1.12;
    offsetX = (p - 0.5) * (w * 0.08);
  }

  const drawW = baseW * scale;
  const drawH = baseH * scale;
  const drawX = (w - drawW) * 0.5 + offsetX;
  const drawY = (h - drawH) * focalY + offsetY;

  ctx.drawImage(img, drawX, drawY, drawW, drawH);
}

function drawVideoSceneLayer(
  ctx: CanvasRenderingContext2D,
  dims: { w: number; h: number },
  scene: VideoStoryboardScene,
  img: HTMLImageElement | null,
  focalY: number,
  sceneProgress: number,
  aspectRatio: VideoAspectRatio,
  accentPalette: (typeof ACCENT_THEME_MAP)[VideoAccentTheme],
  footerLabel: string,
  alpha: number
) {
  const { w, h } = dims;
  const isReels = aspectRatio === '9:16';
  const isLandscape = aspectRatio === '16:9';
  const padX = isReels ? 44 : isLandscape ? 58 : 48;

  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));

  // Background Ken Burns photo
  if (img) {
    drawKenBurnsPhoto(ctx, img, w, h, sceneProgress, scene.motion, focalY);
  } else {
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#0F172A');
    grad.addColorStop(1, '#1E293B');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }

  // Top subtle scrim for Reels progress bar & tag
  const topScrim = ctx.createLinearGradient(0, 0, 0, h * 0.24);
  topScrim.addColorStop(0, `rgba(${accentPalette.scrimRgb}, 0.62)`);
  topScrim.addColorStop(1, `rgba(${accentPalette.scrimRgb}, 0)`);
  ctx.fillStyle = topScrim;
  ctx.fillRect(0, 0, w, h * 0.25);

  // Bottom cinematic scrim leaving upper/center faces bright and sunlit
  const scrimStart = isLandscape ? h * 0.34 : h * 0.44;
  const botScrim = ctx.createLinearGradient(0, scrimStart, 0, h);
  botScrim.addColorStop(0, `rgba(${accentPalette.scrimRgb}, 0)`);
  botScrim.addColorStop(0.36, `rgba(${accentPalette.scrimRgb}, 0.56)`);
  botScrim.addColorStop(0.72, `rgba(${accentPalette.scrimRgb}, 0.88)`);
  botScrim.addColorStop(1, `rgba(${accentPalette.scrimRgb}, 0.96)`);
  ctx.fillStyle = botScrim;
  ctx.fillRect(0, scrimStart, w, h - scrimStart);

  // Entrance animation (smooth 0.55s ease-out kinetic rise)
  const enterT = easeOutCubic(sceneProgress / 0.18);
  const subEnterT = easeOutCubic((sceneProgress - 0.06) / 0.2);
  const slideOffset = (1 - enterT) * 28;
  const subSlideOffset = (1 - subEnterT) * 20;

  const textW = isLandscape ? w * 0.78 : w - padX * 2;
  const headFontSize = isReels
    ? scene.headline.length > 36
      ? 42
      : 48
    : isLandscape
      ? scene.headline.length > 42
        ? 40
        : 46
      : scene.headline.length > 36
        ? 36
        : 42;
  const capFontSize = isReels ? 24 : isLandscape ? 23 : 21;

  ctx.font = `900 ${headFontSize}px ${FONT_STACK}`;
  const headLines = wrapTextLines(ctx, scene.headline, textW, 3);
  ctx.font = `600 ${capFontSize}px ${FONT_STACK}`;
  const capLines = wrapTextLines(ctx, scene.caption, textW, 3);

  const headH = headLines.length * headFontSize * 1.18;
  const capH = capLines.length * capFontSize * 1.42;
  const tagH = 34;
  const bottomMargin = isReels ? 116 : isLandscape ? 62 : 68;
  const totalBlockH = tagH + 18 + headH + 18 + capH;
  let cursorY = h - bottomMargin - totalBlockH;

  // Scene tag pill (clean editorial ribbon)
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha * enterT));
  const tagText = (scene.tag || 'CHUYỆN NGHỀ GDTC').toUpperCase();
  ctx.font = `800 ${isReels ? 16 : 15}px ${FONT_STACK}`;
  const tagW = Math.min(textW, ctx.measureText(tagText).width + 32);
  drawRoundedRect(ctx, padX, cursorY + slideOffset, tagW, tagH, 10);
  ctx.fillStyle = accentPalette.badgeBg;
  ctx.fill();
  ctx.fillStyle = accentPalette.badgeInk;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(tagText, padX + 16, cursorY + slideOffset + tagH / 2 + 1, tagW - 24);
  ctx.restore();

  cursorY += tagH + 18;

  // Main kinetic headline
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha * enterT));
  ctx.font = `900 ${headFontSize}px ${FONT_STACK}`;
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 4;
  headLines.forEach((line) => {
    ctx.fillText(line, padX, cursorY + slideOffset);
    cursorY += headFontSize * 1.18;
  });
  ctx.restore();

  // Animated growing accent hairline
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha * enterT));
  const barW = 86 * enterT;
  drawRoundedRect(ctx, padX, cursorY + 4 + slideOffset * 0.4, Math.max(8, barW), 5, 3);
  ctx.fillStyle = accentPalette.accent;
  ctx.fill();
  ctx.restore();

  cursorY += 20;

  // Subtitle / story caption
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha * subEnterT));
  ctx.font = `600 ${capFontSize}px ${FONT_STACK}`;
  ctx.fillStyle = 'rgba(255, 251, 235, 0.95)';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.shadowColor = 'rgba(0,0,0,0.4)';
  ctx.shadowBlur = 8;
  capLines.forEach((line) => {
    ctx.fillText(line, padX, cursorY + subSlideOffset);
    cursorY += capFontSize * 1.42;
  });
  ctx.restore();

  // Quiet bottom signature
  if (footerLabel.trim()) {
    const footY = h - (isReels ? 56 : 32);
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha * 0.9));
    ctx.font = `700 ${isReels ? 16 : 15}px ${FONT_STACK}`;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(footerLabel.trim(), padX, footY, w - padX * 2);
    ctx.restore();
  }

  ctx.restore();
}

function drawTopStoryProgressBars(
  ctx: CanvasRenderingContext2D,
  w: number,
  sceneCount: number,
  activeIdx: number,
  activeProgress: number,
  aspectRatio: VideoAspectRatio
) {
  const padX = aspectRatio === '9:16' ? 28 : 36;
  const topY = aspectRatio === '9:16' ? 26 : 22;
  const gap = 8;
  const segW = (w - padX * 2 - gap * Math.max(0, sceneCount - 1)) / Math.max(1, sceneCount);
  const barH = 4;

  for (let i = 0; i < sceneCount; i++) {
    const sx = padX + i * (segW + gap);
    drawRoundedRect(ctx, sx, topY, segW, barH, 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.fill();

    const fillPct = i < activeIdx ? 1 : i === activeIdx ? Math.max(0, Math.min(1, activeProgress)) : 0;
    if (fillPct > 0) {
      drawRoundedRect(ctx, sx, topY, Math.max(4, segW * fillPct), barH, 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
    }
  }
}

// Synthesize copyright-free warm melodic background music via Web Audio API
function createBackgroundMusicTrack(
  mood: VideoMusicMood,
  totalDurationSec: number
): { audioContext: AudioContext; stream: MediaStream; stop: () => void } | null {
  if (mood === 'silent' || typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;

  try {
    const audioContext = new AudioCtx();
    const dest = audioContext.createMediaStreamDestination();
    const masterGain = audioContext.createGain();
    const filter = audioContext.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = mood === 'warm_empathy' ? 1100 : 1900;

    masterGain.connect(filter);
    filter.connect(dest);

    const now = audioContext.currentTime + 0.05;
    masterGain.gain.setValueAtTime(0.0001, now);
    masterGain.gain.exponentialRampToValueAtTime(0.24, now + 0.8);
    masterGain.gain.setValueAtTime(0.24, Math.max(now + 0.9, now + totalDurationSec - 1.2));
    masterGain.gain.exponentialRampToValueAtTime(0.0001, now + totalDurationSec);

    // Warm chord progressions (frequencies in Hz)
    const chordsByMood: Record<Exclude<VideoMusicMood, 'silent'>, number[][]> = {
      uplifting_sunlight: [
        [261.63, 329.63, 392.0, 523.25], // C major
        [220.0, 261.63, 329.63, 440.0], // Am
        [174.61, 220.0, 261.63, 349.23], // F major
        [196.0, 246.94, 293.66, 392.0], // G major
      ],
      warm_empathy: [
        [174.61, 220.0, 261.63, 329.63], // Fmaj7
        [146.83, 220.0, 261.63, 349.23], // Dm7
        [220.0, 261.63, 329.63, 392.0], // Am7
        [196.0, 246.94, 293.66, 329.63], // G6
      ],
      modern_ai: [
        [196.0, 246.94, 293.66, 392.0], // G major
        [164.81, 196.0, 246.94, 329.63], // Em7
        [261.63, 329.63, 392.0, 493.88], // Cmaj7
        [293.66, 369.99, 440.0, 587.33], // D major
      ],
    };

    const chords = chordsByMood[mood];
    const barDur = mood === 'warm_empathy' ? 3.2 : mood === 'modern_ai' ? 2.0 : 2.4;
    const totalBars = Math.ceil(totalDurationSec / barDur) + 1;

    for (let bar = 0; bar < totalBars; bar++) {
      const startT = now + bar * barDur;
      if (startT > now + totalDurationSec) break;
      const chord = chords[bar % chords.length];

      // Warm soft pad voices
      chord.forEach((freq, idx) => {
        const osc = audioContext.createOscillator();
        const g = audioContext.createGain();
        osc.type = idx === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(freq, startT);

        g.gain.setValueAtTime(0.0001, startT);
        g.gain.linearRampToValueAtTime(idx === 0 ? 0.16 : 0.08, startT + 0.25);
        g.gain.exponentialRampToValueAtTime(0.0008, startT + barDur);

        osc.connect(g);
        g.connect(masterGain);
        osc.start(startT);
        osc.stop(startT + barDur + 0.05);
      });

      // Gentle plucked bell/marimba arpeggio notes for life & rhythm
      if (mood !== 'warm_empathy') {
        const stepCount = 4;
        const stepDur = barDur / stepCount;
        for (let s = 0; s < stepCount; s++) {
          const noteT = startT + s * stepDur;
          if (noteT > now + totalDurationSec - 0.1) break;
          const noteFreq = chord[(s + 1) % chord.length] * 2;
          const osc = audioContext.createOscillator();
          const g = audioContext.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(noteFreq, noteT);
          g.gain.setValueAtTime(0.0001, noteT);
          g.gain.linearRampToValueAtTime(0.085, noteT + 0.02);
          g.gain.exponentialRampToValueAtTime(0.0006, noteT + stepDur * 0.9);
          osc.connect(g);
          g.connect(masterGain);
          osc.start(noteT);
          osc.stop(noteT + stepDur);
        }
      }
    }

    return {
      audioContext,
      stream: dest.stream,
      stop: () => {
        try {
          audioContext.close();
        } catch {}
      },
    };
  } catch {
    return null;
  }
}

function selectBestRecorderMimeType(): { mimeType: string; fileExt: 'mp4' | 'webm' } {
  if (typeof MediaRecorder === 'undefined') {
    return { mimeType: 'video/webm', fileExt: 'webm' };
  }
  const candidates: Array<{ mimeType: string; fileExt: 'mp4' | 'webm' }> = [
    { mimeType: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', fileExt: 'mp4' },
    { mimeType: 'video/mp4', fileExt: 'mp4' },
    { mimeType: 'video/webm;codecs=vp9,opus', fileExt: 'webm' },
    { mimeType: 'video/webm;codecs=vp8,opus', fileExt: 'webm' },
    { mimeType: 'video/webm', fileExt: 'webm' },
  ];
  for (const c of candidates) {
    try {
      if (MediaRecorder.isTypeSupported(c.mimeType)) {
        return c;
      }
    } catch {}
  }
  return { mimeType: '', fileExt: 'webm' };
}

export async function renderMarketingVideoBlob(
  config: MarketingVideoConfig,
  onProgress?: (percent: number, label: string) => void,
  signal?: AbortSignal
): Promise<RenderedMarketingVideo> {
  if (typeof document === 'undefined' || typeof MediaRecorder === 'undefined') {
    throw new Error('Trình duyệt hiện tại không hỗ trợ xuất video trực tiếp. Vui lòng dùng Chrome hoặc Edge mới nhất.');
  }
  const scenes = config.scenes.filter((s) => s.headline.trim() || s.caption.trim());
  if (scenes.length === 0) {
    throw new Error('Cần ít nhất 1 phân cảnh để xuất video.');
  }

  try {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }
  } catch {}

  onProgress?.(4, 'Đang tải hình ảnh các phân cảnh...');

  // Preload scene images
  const loadedImages: Array<{ img: HTMLImageElement | null; focalY: number }> = await Promise.all(
    scenes.map(async (s) => {
      if (s.customImageDataUrl) {
        const img = await loadImage(s.customImageDataUrl);
        return { img, focalY: 0.35 };
      }
      const asset = POSTER_SCENE_ASSETS[s.sceneMotif] || POSTER_SCENE_ASSETS.sunny_playground;
      const img = await loadImage(asset.src);
      return { img, focalY: asset.focalY };
    })
  );

  if (signal?.aborted) {
    throw new Error('Đã hủy quá trình xuất video.');
  }

  const dims =
    config.aspectRatio === '9:16'
      ? { w: 720, h: 1280 }
      : config.aspectRatio === '16:9'
        ? { w: 1280, h: 720 }
        : { w: 720, h: 720 };

  const canvas = document.createElement('canvas');
  canvas.width = dims.w;
  canvas.height = dims.h;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Không khởi tạo được bộ dựng khung hình video.');
  }

  // Compute timeline spans
  const timeline: Array<{ startSec: number; endSec: number; durationSec: number }> = [];
  let accSec = 0;
  for (const s of scenes) {
    const dur = Math.max(2.5, Math.min(7, Number(s.durationSec) || 4));
    timeline.push({ startSec: accSec, endSec: accSec + dur, durationSec: dur });
    accSec += dur;
  }
  const totalDurationSec = accSec;
  const crossfadeSec = 0.55;
  const accentPalette = ACCENT_THEME_MAP[config.accentTheme] || ACCENT_THEME_MAP.golden;

  const videoStream = canvas.captureStream(30);
  const musicTrack = createBackgroundMusicTrack(config.musicMood, totalDurationSec);
  const combinedStream = new MediaStream();
  videoStream.getVideoTracks().forEach((t) => combinedStream.addTrack(t));
  if (musicTrack) {
    musicTrack.stream.getAudioTracks().forEach((t) => combinedStream.addTrack(t));
  }

  const { mimeType, fileExt } = selectBestRecorderMimeType();
  const recorderOptions: MediaRecorderOptions = {
    videoBitsPerSecond: 2_600_000,
    ...(mimeType ? { mimeType } : {}),
  };

  let recorder: MediaRecorder;
  try {
    recorder = new MediaRecorder(combinedStream, recorderOptions);
  } catch {
    recorder = new MediaRecorder(combinedStream);
  }

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) {
      chunks.push(ev.data);
    }
  };

  return await new Promise<RenderedMarketingVideo>((resolve, reject) => {
    let rafId = 0;
    let finished = false;

    const cleanup = () => {
      if (rafId) cancelAnimationFrame(rafId);
      musicTrack?.stop();
      videoStream.getTracks().forEach((t) => t.stop());
    };

    const handleAbort = () => {
      if (finished) return;
      finished = true;
      try {
        if (recorder.state !== 'inactive') recorder.stop();
      } catch {}
      cleanup();
      reject(new Error('Đã hủy quá trình xuất video.'));
    };

    if (signal) {
      signal.addEventListener('abort', handleAbort, { once: true });
    }

    recorder.onerror = () => {
      if (finished) return;
      finished = true;
      cleanup();
      reject(new Error('Trình duyệt gặp lỗi trong lúc ghi hình video. Vui lòng thử lại.'));
    };

    recorder.onstop = () => {
      if (finished) return;
      finished = true;
      cleanup();
      const finalMime = recorder.mimeType || mimeType || 'video/webm';
      const blob = new Blob(chunks, { type: finalMime });
      if (blob.size < 1000) {
        reject(new Error('File video xuất ra rỗng. Vui lòng giữ tab đang mở trong lúc xuất video.'));
        return;
      }
      const objectUrl = URL.createObjectURL(blob);
      const actualExt: 'mp4' | 'webm' = finalMime.includes('mp4') ? 'mp4' : fileExt;
      onProgress?.(100, 'Xuất video hoàn tất!');
      resolve({
        blob,
        objectUrl,
        mimeType: finalMime,
        fileExt: actualExt,
        durationSec: totalDurationSec,
        sizeBytes: blob.size,
      });
    };

    const startWallMs = performance.now();
    recorder.start(250);

    const drawFrame = (nowMs: number) => {
      if (finished) return;
      const elapsedSec = (nowMs - startWallMs) / 1000;

      if (elapsedSec >= totalDurationSec) {
        try {
          if (recorder.state !== 'inactive') recorder.stop();
        } catch {}
        return;
      }

      // Find active scene index
      let activeIdx = 0;
      for (let i = 0; i < timeline.length; i++) {
        if (elapsedSec >= timeline[i].startSec && elapsedSec < timeline[i].endSec) {
          activeIdx = i;
          break;
        }
      }
      const span = timeline[activeIdx];
      const sceneElapsed = elapsedSec - span.startSec;
      const sceneProgress = Math.max(0, Math.min(1, sceneElapsed / span.durationSec));

      ctx.clearRect(0, 0, dims.w, dims.h);

      // Draw current scene
      const currentScene = scenes[activeIdx];
      const currentMedia = loadedImages[activeIdx];
      drawVideoSceneLayer(
        ctx,
        dims,
        currentScene,
        currentMedia.img,
        currentMedia.focalY,
        sceneProgress,
        config.aspectRatio,
        accentPalette,
        config.footerLabel,
        1
      );

      // Smooth crossfade into next scene during the final crossfadeSec window
      const timeRemainingInScene = span.endSec - elapsedSec;
      if (activeIdx < scenes.length - 1 && timeRemainingInScene < crossfadeSec) {
        const blend = 1 - timeRemainingInScene / crossfadeSec;
        const nextScene = scenes[activeIdx + 1];
        const nextMedia = loadedImages[activeIdx + 1];
        drawVideoSceneLayer(
          ctx,
          dims,
          nextScene,
          nextMedia.img,
          nextMedia.focalY,
          blend * 0.08,
          config.aspectRatio,
          accentPalette,
          config.footerLabel,
          easeOutCubic(blend)
        );
      }

      drawTopStoryProgressBars(
        ctx,
        dims.w,
        scenes.length,
        activeIdx,
        sceneProgress,
        config.aspectRatio
      );

      const pct = Math.min(98, Math.max(6, Math.round((elapsedSec / totalDurationSec) * 94) + 5));
      onProgress?.(pct, `Đang dựng cảnh ${activeIdx + 1}/${scenes.length} · ${Math.ceil(totalDurationSec - elapsedSec)}s còn lại`);

      rafId = requestAnimationFrame(drawFrame);
    };

    rafId = requestAnimationFrame(drawFrame);
  });
}

export function deriveVideoStoryboardFromContent(params: {
  title: string;
  topic: string;
  fanpageContent: string;
  goal?: string;
}): MarketingVideoConfig {
  const textLower = `${params.goal || ''} ${params.title} ${params.topic} ${params.fanpageContent}`.toLowerCase();
  const lines = params.fanpageContent
    .split(/\n+/)
    .map((l) => l.replace(/^[\s\-•🔹✅⭐👉📌🔸✨💬☀️🌟]+/, '').trim())
    .filter((l) => l.length >= 16 && l.length <= 160 && !l.startsWith('#'));

  const isEmpathy =
    params.goal === 'kho_khan_met_moi' ||
    /mệt mỏi|vất vả|thức khuya|khản tiếng|áp lực|đồng cảm/.test(textLower);
  const isAi =
    params.goal === 'giai_phap_ai' ||
    /ứng dụng ai|trí tuệ nhân tạo|giải pháp ai|công nghệ/.test(textLower);
  const isRainy = /trời mưa|ngày mưa|trong lớp/.test(textLower);
  const mentionsApp =
    params.goal === 'gioi_thieu_tinh_nang' ||
    params.goal === 'tang_giao_an_tuan' ||
    /pe smartplan|smartplan|giaoan2018|dùng thử ứng dụng/.test(textLower);

  const hookHeadline = (params.title || params.topic || 'Nắng vàng sân tập, tiếng cười đầy năng lượng')
    .trim()
    .slice(0, 56);

  if (isEmpathy) {
    return {
      aspectRatio: '9:16',
      musicMood: 'warm_empathy',
      accentTheme: 'twilight',
      footerLabel: 'Cộng đồng Giáo viên GDTC · Sẻ chia nghề giáo',
      scenes: [
        {
          id: 's1',
          tag: 'CHUYỆN NGHỀ GIÁO',
          headline: hookHeadline,
          caption: lines[0]?.slice(0, 96) || 'Ngoài sân nắng gió là tiếng còi vang, tối về lại lặng lẽ bên trang giáo án.',
          durationSec: 4,
          sceneMotif: 'evening_desk',
          motion: 'zoom_in',
        },
        {
          id: 's2',
          tag: 'NỖI LÒNG ÍT AI THẤY',
          headline: 'Dạy nhiều khối, khản tiếng ngoài sân',
          caption: lines[1]?.slice(0, 96) || 'Cuối tuần vẫn cặm cụi chỉnh bảng giáo án và vẽ từng sơ đồ đội hình.',
          durationSec: 4,
          sceneMotif: 'sunny_playground',
          motion: 'pan_right',
        },
        {
          id: 's3',
          tag: 'GIỮ LỬA YÊU NGHỀ',
          headline: 'Nhưng chỉ cần thấy học trò cười vui',
          caption: lines[2]?.slice(0, 96) || 'Mọi mệt mỏi dường như tan biến dưới ánh nắng vàng sân trường.',
          durationSec: 4,
          sceneMotif: 'play_together',
          motion: 'zoom_out',
        },
        {
          id: 's4',
          tag: 'GỬI THẦY CÔ',
          headline: 'Bạn không đơn độc trên hành trình này',
          caption: 'Hãy bình luận một lời động viên gửi tới đồng nghiệp GDTC hôm nay nhé!',
          durationSec: 3.5,
          sceneMotif: 'evening_desk',
          motion: 'zoom_in',
        },
      ],
    };
  }

  if (isAi || mentionsApp) {
    return {
      aspectRatio: '9:16',
      musicMood: 'modern_ai',
      accentTheme: 'indigo',
      footerLabel: mentionsApp ? 'PE SmartPlan 2.0 · giaoan2018.vercel.app' : 'Ứng dụng AI trong Dạy học GDTC',
      scenes: [
        {
          id: 's1',
          tag: 'GIẢI PHÁP DẠY HỌC AI',
          headline: hookHeadline,
          caption: lines[0]?.slice(0, 96) || 'Đổi mới cách chuẩn bị bài giảng để thầy cô có thêm thời gian cho học trò.',
          durationSec: 3.8,
          sceneMotif: isRainy ? 'rainy_classroom' : 'ai_classroom',
          motion: 'zoom_in',
        },
        {
          id: 's2',
          tag: 'ĐIỂM SÁNG THỰC TẾ',
          headline: 'Giảm tải hồ sơ, tăng giờ vận động',
          caption: lines[1]?.slice(0, 96) || 'Chuẩn hóa kế hoạch bài dạy và sơ đồ đội hình trực quan trong vài phút.',
          durationSec: 4.2,
          sceneMotif: 'sunny_playground',
          motion: 'pan_left',
        },
        {
          id: 's3',
          tag: 'LINH HOẠT MỌI TIẾT HỌC',
          headline: isRainy ? 'Trời mưa vẫn dạy sôi nổi ngay tại lớp' : 'Thầy cô làm chủ lớp học hiện đại',
          caption: lines[2]?.slice(0, 96) || 'Học sinh hào hứng tập luyện dù ngoài sân nắng đẹp hay trong lớp ngày mưa.',
          durationSec: 4.2,
          sceneMotif: isRainy ? 'rainy_classroom' : 'play_together',
          motion: 'zoom_out',
        },
        {
          id: 's4',
          tag: mentionsApp ? 'TRẢI NGHIỆM MIỄN PHÍ' : 'LƯU LẠI ÁP DỤNG',
          headline: mentionsApp ? 'Thử ngay PE SmartPlan 2.0 hôm nay' : 'Chia sẻ mẹo hay cùng tổ chuyên môn',
          caption: mentionsApp
            ? 'Xem ngay đường link trải nghiệm miễn phí ở bình luận đầu tiên thầy cô nhé!'
            : 'Thầy cô đã ứng dụng công cụ nào giúp dạy học nhẹ nhàng hơn? Bình luận chia sẻ nhé!',
          durationSec: 3.8,
          sceneMotif: 'ai_classroom',
          motion: 'zoom_in',
        },
      ],
    };
  }

  // Default: Sunlit energetic PE storytelling video
  return {
    aspectRatio: '9:16',
    musicMood: 'uplifting_sunlight',
    accentTheme: 'golden',
    footerLabel: 'Cộng đồng Giáo viên GDTC · Năng lượng sân tập',
    scenes: [
      {
        id: 's1',
        tag: 'CHUYỆN NGHỀ GDTC',
        headline: hookHeadline,
        caption: lines[0]?.slice(0, 96) || 'Nắng vàng sân tập, tiếng còi giòn giã mở đầu một tiết học đầy năng lượng.',
        durationSec: 3.8,
        sceneMotif: isRainy ? 'rainy_classroom' : 'sunny_playground',
        motion: 'zoom_in',
      },
      {
        id: 's2',
        tag: 'CÙNG HỌC · CÙNG CHƠI',
        headline: 'Thầy cô vui vẻ, học trò hết mình',
        caption: lines[1]?.slice(0, 96) || 'Mỗi trò chơi vận động nhỏ lại mang đến trăm nụ cười rạng rỡ trên sân trường.',
        durationSec: 4.2,
        sceneMotif: 'play_together',
        motion: 'pan_right',
      },
      {
        id: 's3',
        tag: 'NĂNG LƯỢNG TÍCH CỰC',
        headline: 'Khỏe thể chất, vững tinh thần mỗi ngày',
        caption: lines[2]?.slice(0, 96) || 'Học thể dục không chỉ rèn sức khỏe mà còn gieo niềm vui đến trường cho các em.',
        durationSec: 4.2,
        sceneMotif: isRainy ? 'rainy_classroom' : 'sunny_playground',
        motion: 'zoom_out',
      },
      {
        id: 's4',
        tag: 'KẾT NỐI ĐỒNG NGHIỆP',
        headline: 'Mỗi tiết học vui là một ngày hạnh phúc',
        caption: 'Kỷ niệm sân tập đáng nhớ nhất của thầy cô là gì? Kể ở bình luận nhé!',
        durationSec: 3.8,
        sceneMotif: 'play_together',
        motion: 'zoom_in',
      },
    ],
  };
}
