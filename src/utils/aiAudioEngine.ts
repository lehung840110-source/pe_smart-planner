import { INTRO_AUDIO_SCRIPT_VERSION, IntroVoiceMode } from '../data/introAudioScripts';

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
  return `gdtc_intro_tts_${INTRO_AUDIO_SCRIPT_VERSION}_${chapterId}_${voiceMode}`;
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
