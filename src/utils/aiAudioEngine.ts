import { getChapterScriptVersion, IntroVoiceMode } from '../data/introAudioScripts';

export interface CachedTtsPayload {
  audioBlob?: Blob;
  audioBase64?: string;
  mimeType: string;
  savedAt: number;
}

export const STREAM_SAMPLE_RATE = 24000;
export const IDB_READ_TIMEOUT_MS = 1200;
export const AUDIO_CTX_RESUME_TIMEOUT_MS = 350;
export const STREAM_FIRST_CHUNK_TIMEOUT_MS = 8500;
export const STREAM_CHUNK_READ_TIMEOUT_MS = 15000;
export const WAV_FALLBACK_TIMEOUT_MS = 24000;

const VOICE_STORAGE_KEY = 'gdtc_ai_guide_voice_mode';
const VOICE_SYNC_EVENT = 'gdtc:audio-voice-change';

export function getClientTtsCacheKey(chapterId: string, voiceMode: IntroVoiceMode): string {
  return `gdtc_intro_tts_${getChapterScriptVersion(chapterId)}_${chapterId}_${voiceMode}`;
}

export function getServerTtsCacheKey(chapterId: string, voiceMode: IntroVoiceMode): string {
  return `${getChapterScriptVersion(chapterId)}_${chapterId}_${voiceMode}`.replace(/[^a-zA-Z0-9_-]/g, '_');
}

export function getStaticTtsAudioUrl(chapterId: string, voiceMode: IntroVoiceMode, ext: '.mp3' | '.wav' = '.mp3'): string {
  return `/audio/intro-tts/${encodeURIComponent(getServerTtsCacheKey(chapterId, voiceMode))}${ext}`;
}

export function isQuotaErrorMessage(message?: string | null): boolean {
  if (!message) return false;
  const lower = message.toLowerCase();
  return (
    lower.includes('hạn mức') ||
    lower.includes('quota') ||
    lower.includes('429') ||
    lower.includes('resource_exhausted')
  );
}

let cachedSavedKeysSet: Set<string> | null = null;
let savedKeysFetchPromise: Promise<Set<string>> | null = null;

export function getCachedSavedTtsKeys(): Set<string> | null {
  return cachedSavedKeysSet ? new Set(cachedSavedKeysSet) : null;
}

export function markServerTtsKeySaved(chapterId: string, voiceMode: IntroVoiceMode): void {
  const key = getServerTtsCacheKey(chapterId, voiceMode);
  if (!cachedSavedKeysSet) {
    cachedSavedKeysSet = new Set<string>();
  }
  cachedSavedKeysSet.add(key);
}

export async function fetchSavedTtsKeys(forceRefresh = false): Promise<Set<string>> {
  if (!forceRefresh && cachedSavedKeysSet) {
    return new Set(cachedSavedKeysSet);
  }
  if (!forceRefresh && savedKeysFetchPromise) {
    const result = await savedKeysFetchPromise;
    return new Set(result);
  }

  const job = (async () => {
    const keys = new Set<string>(cachedSavedKeysSet || []);
    const endpoints = ['/api/tts/saved', '/audio/intro-tts/manifest.json'];

    for (const url of endpoints) {
      try {
        const resp = await raceWithTimeout(
          fetch(url, { headers: { Accept: 'application/json' }, cache: 'no-store' }),
          3500,
          null
        );
        if (!resp || !resp.ok) continue;
        const data = await resp.json().catch(() => null);
        if (Array.isArray(data?.savedKeys)) {
          for (const item of data.savedKeys) {
            if (typeof item === 'string' && item.trim()) {
              keys.add(item.trim());
            }
          }
          break;
        }
      } catch {
        // try next fallback
      }
    }

    cachedSavedKeysSet = keys;
    return keys;
  })();

  savedKeysFetchPromise = job;
  try {
    const res = await job;
    return new Set(res);
  } finally {
    if (savedKeysFetchPromise === job) {
      savedKeysFetchPromise = null;
    }
  }
}

export function findSavedVoiceFallbackForChapter(
  chapterId: string,
  preferredVoice: IntroVoiceMode,
  savedKeys: Set<string> | null | undefined
): IntroVoiceMode | null {
  if (!savedKeys || savedKeys.size === 0) return null;
  const order: IntroVoiceMode[] = ['female', 'male', 'dialogue'];
  for (const voice of order) {
    if (voice === preferredVoice) continue;
    if (savedKeys.has(getServerTtsCacheKey(chapterId, voice))) {
      return voice;
    }
  }
  return null;
}

export async function tryFetchPermanentStaticWav(
  chapterId: string,
  voiceMode: IntroVoiceMode,
  knownSavedKeys?: Set<string> | null
): Promise<Blob | null> {
  const serverKey = getServerTtsCacheKey(chapterId, voiceMode);
  const keySet = knownSavedKeys ?? cachedSavedKeysSet;
  if (keySet && keySet.size > 0 && !keySet.has(serverKey)) {
    return null;
  }

  for (const ext of ['.mp3', '.wav'] as const) {
    try {
      const resp = await raceWithTimeout(
        fetch(getStaticTtsAudioUrl(chapterId, voiceMode, ext), {
          headers: { Accept: ext === '.mp3' ? 'audio/mpeg, audio/*' : 'audio/wav, audio/*' }
        }),
        12000,
        null
      );
      if (!resp || !resp.ok) continue;

      const ct = (resp.headers.get('content-type') || '').toLowerCase();
      // Guard against SPA index.html fallback when file doesn't exist
      if (ct.includes('text/html')) continue;

      const blob = await resp.blob();
      if (!blob || blob.size <= 64) continue;

      const headBuf = await blob.slice(0, 4).arrayBuffer();
      const headBytes = new Uint8Array(headBuf);
      const isRiff =
        headBytes[0] === 0x52 &&
        headBytes[1] === 0x49 &&
        headBytes[2] === 0x46 &&
        headBytes[3] === 0x46;
      const isId3 = headBytes[0] === 0x49 && headBytes[1] === 0x44 && headBytes[2] === 0x33;
      const isMp3Sync = headBytes[0] === 0xff && (headBytes[1] & 0xe0) === 0xe0;

      if (ext === '.mp3' && (isId3 || isMp3Sync)) {
        markServerTtsKeySaved(chapterId, voiceMode);
        return new Blob([blob], { type: 'audio/mpeg' });
      }
      if (ext === '.wav' && isRiff) {
        markServerTtsKeySaved(chapterId, voiceMode);
        return new Blob([blob], { type: 'audio/wav' });
      }
    } catch {
      // try next extension
    }
  }
  return null;
}

export function downloadAudioBlob(blob: Blob, filename: string): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const isMp3 = blob.type.includes('mpeg') || blob.type.includes('mp3');
  const normalizedName = isMp3
    ? filename.replace(/\.wav$/i, '.mp3')
    : filename.endsWith('.wav')
      ? filename
      : `${filename}.wav`;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = normalizedName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function getStoredVoiceMode(): IntroVoiceMode {
  if (typeof window === 'undefined') return 'female';
  try {
    const saved = window.localStorage.getItem(VOICE_STORAGE_KEY);
    if (saved === 'female' || saved === 'male' || saved === 'dialogue') {
      return saved;
    }
  } catch {
    // ignore storage access issues
  }
  return 'female';
}

export function saveStoredVoiceMode(mode: IntroVoiceMode): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(VOICE_STORAGE_KEY, mode);
    window.dispatchEvent(new CustomEvent<IntroVoiceMode>(VOICE_SYNC_EVENT, { detail: mode }));
  } catch {
    // ignore storage access issues
  }
}

export function subscribeVoiceModeChange(listener: (mode: IntroVoiceMode) => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = (e: Event) => {
    const next = (e as CustomEvent<IntroVoiceMode>).detail;
    if (next === 'female' || next === 'male' || next === 'dialogue') {
      listener(next);
    }
  };
  window.addEventListener(VOICE_SYNC_EVENT, handler);
  return () => window.removeEventListener(VOICE_SYNC_EVENT, handler);
}

export function raceWithTimeout<T>(promise: Promise<T>, ms: number, fallback: T): Promise<T> {
  return new Promise<T>((resolve) => {
    let settled = false;
    const timer = window.setTimeout(() => {
      if (!settled) {
        settled = true;
        resolve(fallback);
      }
    }, ms);
    promise
      .then((val) => {
        if (!settled) {
          settled = true;
          window.clearTimeout(timer);
          resolve(val);
        }
      })
      .catch(() => {
        if (!settled) {
          settled = true;
          window.clearTimeout(timer);
          resolve(fallback);
        }
      });
  });
}

export function base64ToBlobUrl(base64: string, mimeType: string = 'audio/wav'): string {
  const binary = window.atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: mimeType });
  return URL.createObjectURL(blob);
}

export function base64ToBlob(base64: string, mimeType: string = 'audio/wav'): Blob {
  const binary = window.atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType });
}

export function buildWavBlobFromPcmChunks(
  chunks: Uint8Array<ArrayBuffer>[],
  sampleRate = STREAM_SAMPLE_RATE,
  numChannels = 1,
  bitsPerSample = 16
): Blob {
  let totalLength = 0;
  for (const c of chunks) totalLength += c.byteLength;
  const header = new ArrayBuffer(44);
  const view = new DataView(header);
  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i));
  };
  const byteRate = sampleRate * numChannels * (bitsPerSample / 8);
  const blockAlign = numChannels * (bitsPerSample / 8);

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + totalLength, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);
  writeStr(36, 'data');
  view.setUint32(40, totalLength, true);

  return new Blob([header, ...chunks], { type: 'audio/wav' });
}

export function pcmInt16ToFloat32(pcmBytes: Uint8Array): Float32Array<ArrayBuffer> {
  const sampleCount = pcmBytes.byteLength >> 1;
  const float32 = new Float32Array(new ArrayBuffer(sampleCount * 4));
  const view = new DataView(pcmBytes.buffer, pcmBytes.byteOffset, sampleCount * 2);
  for (let i = 0; i < sampleCount; i++) {
    float32[i] = view.getInt16(i * 2, true) / 32768;
  }
  return float32;
}

export function formatAudioSeconds(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '00:00';
  const total = Math.floor(sec);
  const mins = Math.floor(total / 60);
  const rem = total % 60;
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

// =========================================================================
// Browser Vietnamese SpeechSynthesis Fallback (guarantees instant playback
// even when server AI TTS quota is temporarily busy or offline)
// =========================================================================
let activeSpeechSessionId = 0;

export function isSpeechSynthesisSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance !== 'undefined'
  );
}

export function stopBrowserVietnameseSpeech(): void {
  activeSpeechSessionId += 1;
  if (isSpeechSynthesisSupported()) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore cancel errors
    }
  }
}

function pickVietnameseSpeechVoice(): SpeechSynthesisVoice | null {
  if (!isSpeechSynthesisSupported()) return null;
  try {
    const voices = window.speechSynthesis.getVoices() || [];
    if (!voices.length) return null;
    return (
      voices.find((v) => v.lang.toLowerCase().startsWith('vi')) ||
      voices.find((v) => /vietnam|tiếng việt/i.test(v.name)) ||
      null
    );
  } catch {
    return null;
  }
}

function splitSpeechSentences(text: string): string[] {
  const cleaned = String(text || '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return [];
  // Keep chunks under ~180 chars to avoid Chrome's long-utterance freeze bug
  const rawParts = cleaned.split(/(?<=[.!?…;:])\s+/);
  const chunks: string[] = [];
  for (const part of rawParts) {
    if (part.length <= 185) {
      chunks.push(part);
    } else {
      const subParts = part.split(/(?<=,)\s+/);
      let buf = '';
      for (const s of subParts) {
        if ((buf + ' ' + s).trim().length > 185 && buf) {
          chunks.push(buf.trim());
          buf = s;
        } else {
          buf = (buf + ' ' + s).trim();
        }
      }
      if (buf) chunks.push(buf);
    }
  }
  return chunks.filter(Boolean);
}

export function startBrowserVietnameseSpeech(
  text: string,
  opts: {
    rate?: number;
    onStart?: () => void;
    onProgress?: (elapsedSec: number, estTotalSec: number) => void;
    onEnd?: () => void;
    onError?: (err: string) => void;
  } = {}
): () => void {
  if (!isSpeechSynthesisSupported()) {
    opts.onError?.('Trình duyệt hiện tại không hỗ trợ giọng đọc dự phòng.');
    return () => {};
  }

  const chunks = splitSpeechSentences(text);
  if (chunks.length === 0) {
    opts.onEnd?.();
    return () => {};
  }

  stopBrowserVietnameseSpeech();
  const sessionId = ++activeSpeechSessionId;
  const rate = Math.min(1.4, Math.max(0.8, opts.rate ?? 1.0));
  const wordCount = text.trim().split(/\s+/).length;
  const estTotalSec = Math.max(10, Math.round((wordCount / 2.6) / rate));
  const startedAt = Date.now();

  let timer: number | null = window.setInterval(() => {
    if (sessionId !== activeSpeechSessionId) {
      if (timer !== null) window.clearInterval(timer);
      return;
    }
    const elapsed = (Date.now() - startedAt) / 1000;
    opts.onProgress?.(Math.min(elapsed, estTotalSec), estTotalSec);
  }, 250);

  let idx = 0;
  let notifiedStart = false;

  const cleanup = () => {
    if (timer !== null) {
      window.clearInterval(timer);
      timer = null;
    }
  };

  const speakNext = () => {
    if (sessionId !== activeSpeechSessionId) {
      cleanup();
      return;
    }
    if (idx >= chunks.length) {
      cleanup();
      opts.onProgress?.(estTotalSec, estTotalSec);
      opts.onEnd?.();
      return;
    }

    const utter = new SpeechSynthesisUtterance(chunks[idx]);
    utter.lang = 'vi-VN';
    utter.rate = rate;
    utter.pitch = 1.0;
    const viVoice = pickVietnameseSpeechVoice();
    if (viVoice) utter.voice = viVoice;

    utter.onstart = () => {
      if (sessionId !== activeSpeechSessionId) return;
      if (!notifiedStart) {
        notifiedStart = true;
        opts.onStart?.();
      }
    };
    utter.onend = () => {
      if (sessionId !== activeSpeechSessionId) return;
      idx += 1;
      speakNext();
    };
    utter.onerror = (ev) => {
      if (sessionId !== activeSpeechSessionId) return;
      if (ev.error === 'interrupted' || ev.error === 'canceled') return;
      cleanup();
      opts.onError?.('Không thể phát giọng đọc trình duyệt lúc này.');
    };

    try {
      window.speechSynthesis.speak(utter);
    } catch {
      cleanup();
      opts.onError?.('Trình duyệt chặn phát giọng đọc tự động.');
    }
  };

  speakNext();

  return () => {
    if (sessionId === activeSpeechSessionId) {
      activeSpeechSessionId += 1;
    }
    cleanup();
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  };
}

