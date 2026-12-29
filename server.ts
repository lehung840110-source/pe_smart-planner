import express, { type Request, type Response } from 'express';
import { GoogleGenAI, Type } from '@google/genai';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { generateSgk2dSequenceSvg } from './src/utils/sgkVectorGenerator.ts';
import { analyzeSgkStructureWithGemini } from './src/utils/sgkStructureServer.ts';
import { detectSgkFiguresWithGemini } from './src/utils/sgkFigureDetectorServer.ts';
import {
  type AudioGuideLang,
  getChapterScriptVersion,
  getIntroAudioChapter,
  INTRO_AUDIO_SCRIPT_VERSION,
  type IntroVoiceMode
} from './src/data/introAudioScripts.ts';

import fs from 'fs';
import os from 'os';
import http from 'http';
import crypto from 'crypto';
import dns from 'dns';
import { execFile } from 'child_process';
import compression from 'compression';
import {
  evaluateEmailLocally,
  isSafePublicEmailDomain,
  normalizeEmailInput,
  type EmailVerificationResult
} from './src/utils/emailVerification.ts';
import {
  buildStrictPeVideoPrompt,
  concatRawVideoBuffers,
  detectPeContentCategory,
  extractLastFrameFromVideoBuffer,
  getOrGeneratePeBgmFile,
  masterHocLieuVideoWithFfmpeg,
  probeBufferDurationSec,
  synthesizePeTeacherVoiceWav,
  type PeBgmMood,
  type PeContentCategory,
  type PeCourtDistancePreset,
  type PePerformerType,
  type PeSceneBible,
  type TeacherVoiceGender,
  type VideoResolutionOption,
  type VideoSceneRole
} from './src/utils/hocLieuVideoStudioServer.ts';
import {
  analyzeTutorialMediaWithAI,
  deleteTutorialMediaItem,
  dubTutorialVideoWithAudio,
  listTutorialMediaItems,
  resolveSafeTutorialMediaPath,
  saveUploadedTutorialFile,
  updateTutorialMediaItem,
  type TutorialDubJobState,
  type TutorialOperationStep,
} from './src/utils/tutorialMediaLibraryServer.ts';
import {
  getSmtpMailboxStatus,
  sendAdminSmtpTestEmail,
  validateAndSendSmtpNotification,
  verifyMailCallerFromToken,
} from './src/utils/smtpMailerServer.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Helper: Safely resolve image base64 from data URLs, file paths, or raw base64
function extractBase64Data(imageInput: string): { data: string; mimeType: string } | null {
  if (!imageInput || typeof imageInput !== 'string') return null;

  // 1. Data URL (e.g. data:image/png;base64,....)
  if (imageInput.startsWith('data:')) {
    if (imageInput.startsWith('data:image/svg+xml')) return null;
    const parts = imageInput.split(';base64,');
    if (parts.length === 2 && parts[1].length > 20) {
      const mime = parts[0].replace('data:', '') || 'image/png';
      return { mimeType: mime, data: parts[1] };
    }
    return null;
  }

  // 2. Local relative file path (e.g. /assets/sgk_chuan/k1_tay.jpg)
  const cleanPath = imageInput.replace(/^\/+/, '');
  const candidatePaths = [
    path.join(__dirname, 'public', cleanPath),
    path.join(__dirname, 'public', cleanPath.replace(/^public\//, '')),
    path.join(__dirname, cleanPath)
  ];

  for (const cPath of candidatePaths) {
    try {
      if (fs.existsSync(cPath) && fs.statSync(cPath).isFile()) {
        const fileBuffer = fs.readFileSync(cPath);
        const ext = path.extname(cPath).toLowerCase();
        const mimeType = ext === '.jpg' || ext === '.jpeg' ? 'image/jpeg' : ext === '.webp' ? 'image/webp' : 'image/png';
        return {
          mimeType,
          data: fileBuffer.toString('base64')
        };
      }
    } catch {}
  }

  // 3. Raw Base64 string
  if (imageInput.length > 100 && /^[A-Za-z0-9+/=]+$/.test(imageInput)) {
    return { mimeType: 'image/jpeg', data: imageInput };
  }

  return null;
}

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

app.disable('x-powered-by');

// Anti-clone & anti-scraping protection middleware (blocks offline site copiers & unauthorized framing)
const CLONER_BOT_UA_REGEX =
  /\b(httrack|webcopier|sitesucker|teleport\s*pro|offline\s*explorer|webzip|cyotekwebcopy|website\s*extractor|blackwidow|webstripper|wget|scrapy|archiver|saveweb2zip)\b/i;

app.use((req: Request, res: Response, next) => {
  const ua = String(req.headers['user-agent'] || '');
  if (ua && CLONER_BOT_UA_REGEX.test(ua)) {
    res.status(403).type('text/plain; charset=utf-8').send(
      '403 Forbidden — PE SMART PLAN 2.0 (© @HL PE SM2.0). Nghiêm cấm sao chép hoặc tải nhân bản website trái phép.'
    );
    return;
  }

  // Never serve source map files publicly
  if (req.path.endsWith('.map')) {
    res.status(404).end();
    return;
  }

  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader(
    'Content-Security-Policy',
    "frame-ancestors 'self' https://smartplan.pro.vn https://www.smartplan.pro.vn https://pe.smartplan.pro.vn https://www.pe.smartplan.pro.vn https://giaoan2018.vercel.app https://aistudio.google.com https://*.aistudio.google.com https://*.googleusercontent.com"
  );
  next();
});

app.get('/favicon.ico', (_req: Request, res: Response) => {
  res.setHeader('Content-Type', 'image/svg+xml');
  res.setHeader('Cache-Control', 'public, max-age=86400');
  res.status(200).send(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#2563eb"/><path d="M12 34h10l6-14 8 24 6-10h10" fill="none" stroke="#ffffff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>`
  );
});

app.use(
  compression({
    threshold: 1024,
    level: 6,
    filter: (req, res) => {
      if (req.path.startsWith('/api/tts/')) return false;
      return compression.filter(req, res);
    }
  })
);
app.use(express.json({ limit: '50mb' }));

// Initialize Gemini SDK if key exists
const apiKey = process.env.GEMINI_API_KEY;
let aiClient: GoogleGenAI | null = null;
let ttsAi: GoogleGenAI | null = null;
if (apiKey && apiKey !== 'MY_GEMINI_API_KEY') {
  aiClient = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build'
      }
    }
  });
  // Dedicated TTS client with apiVersion "v1beta" (required for speechMetadata & speechConfig)
  ttsAi = new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build'
      }
    }
  });
}

const INTRO_TTS_CACHE_DIR = path.join(__dirname, '.cache', 'intro-tts');
const PERMANENT_INTRO_TTS_DIR = path.join(__dirname, 'public', 'audio', 'intro-tts');
const DIST_INTRO_TTS_DIR = path.join(__dirname, 'dist', 'audio', 'intro-tts');
const PERMANENT_INTRO_TTS_MANIFEST = path.join(PERMANENT_INTRO_TTS_DIR, 'manifest.json');
const introTtsWavCache = new Map<string, { wav: Buffer; mimeType: string; createdAt: number }>();
const introTtsInFlight = new Map<string, Promise<Buffer>>();
const ttsModelCooldownUntil = new Map<string, number>();

const TTS_QUOTA_COOLDOWN_MS = 15 * 60 * 1000; // 15 minutes cooldown after 429 RESOURCE_EXHAUSTED
const TTS_QUOTA_USER_MESSAGE =
  'Hạn mức giọng đọc AI miễn phí trong ngày đã hết (10 lượt/ngày). Bạn vẫn có thể nghe các bản ghi âm đã lưu sẵn trong ứng dụng hoặc nâng cấp API Key trong Settings > Secrets để tạo thêm giọng mới.';

function isQuotaExhaustedError(err: any): boolean {
  const status = Number(err?.status || err?.code || 0);
  const msg = String(err?.message || '');
  return (
    status === 429 ||
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('"code":429') ||
    msg.includes('exceeded your current quota')
  );
}

function getCandidateTtsModels(voiceMode: IntroVoiceMode): string[] {
  const ordered =
    voiceMode === 'dialogue'
      ? ['gemini-3.8-flash-tts']
      : ['gemini-3.8-flash-lite-tts', 'gemini-3.8-flash-tts'];
  const now = Date.now();
  return ordered.filter((m) => (ttsModelCooldownUntil.get(m) || 0) <= now);
}

function markTtsModelCooldown(model: string): void {
  ttsModelCooldownUntil.set(model, Date.now() + TTS_QUOTA_COOLDOWN_MS);
}

function createWavBufferFromPcm(
  pcmData: Buffer,
  sampleRate = 24000,
  numChannels = 1,
  bitsPerSample = 16
): Buffer {
  const byteRate = sampleRate * numChannels * (bitsPerSample / 8);
  const blockAlign = numChannels * (bitsPerSample / 8);
  const header = Buffer.alloc(44);
  header.write('RIFF', 0, 'ascii');
  header.writeUInt32LE(36 + pcmData.length, 4);
  header.write('WAVE', 8, 'ascii');
  header.write('fmt ', 12, 'ascii');
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20); // PCM format
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36, 'ascii');
  header.writeUInt32LE(pcmData.length, 40);
  return Buffer.concat([header, pcmData]);
}

function getSafeIntroTtsKey(cacheKey: string): string {
  return cacheKey.replace(/[^a-zA-Z0-9_-]/g, '_');
}

function getIntroTtsDiskPath(cacheKey: string, dir = INTRO_TTS_CACHE_DIR): string {
  return path.join(dir, `${getSafeIntroTtsKey(cacheKey)}.wav`);
}

function isValidAudioFile(filePath: string): { ok: boolean; mimeType: 'audio/mpeg' | 'audio/wav' } {
  try {
    if (!fs.existsSync(filePath)) return { ok: false, mimeType: 'audio/wav' };
    const stat = fs.statSync(filePath);
    if (!stat.isFile() || stat.size <= 64) return { ok: false, mimeType: 'audio/wav' };
    const fd = fs.openSync(filePath, 'r');
    const head = Buffer.alloc(4);
    fs.readSync(fd, head, 0, 4, 0);
    fs.closeSync(fd);
    if (head.toString('ascii') === 'RIFF') {
      return { ok: true, mimeType: 'audio/wav' };
    }
    const lower = filePath.toLowerCase();
    const isId3 = head[0] === 0x49 && head[1] === 0x44 && head[2] === 0x33;
    const isMp3Sync = head[0] === 0xff && (head[1] & 0xe0) === 0xe0;
    if (lower.endsWith('.mp3') && (isId3 || isMp3Sync)) {
      return { ok: true, mimeType: 'audio/mpeg' };
    }
    return { ok: false, mimeType: 'audio/wav' };
  } catch {
    return { ok: false, mimeType: 'audio/wav' };
  }
}

function listAllSavedIntroTtsFiles(): Array<{ key: string; sizeBytes: number; url: string; ext: '.mp3' | '.wav' }> {
  const seen = new Map<string, { key: string; sizeBytes: number; url: string; ext: '.mp3' | '.wav' }>();
  const dirs = [PERMANENT_INTRO_TTS_DIR, DIST_INTRO_TTS_DIR, INTRO_TTS_CACHE_DIR];

  for (const dir of dirs) {
    try {
      if (!fs.existsSync(dir)) continue;
      for (const name of fs.readdirSync(dir)) {
        const lower = name.toLowerCase();
        if (!lower.endsWith('.mp3') && !lower.endsWith('.wav')) continue;
        const ext: '.mp3' | '.wav' = lower.endsWith('.mp3') ? '.mp3' : '.wav';
        const key = name.slice(0, -4);
        if (seen.has(key)) continue;
        const fullPath = path.join(dir, name);
        if (!isValidAudioFile(fullPath).ok) continue;
        const stat = fs.statSync(fullPath);
        seen.set(key, {
          key,
          sizeBytes: stat.size,
          ext,
          url: `/audio/intro-tts/${encodeURIComponent(key)}${ext}`
        });
      }
    } catch {
      // ignore unreadable dirs
    }
  }

  return Array.from(seen.values()).sort((a, b) => a.key.localeCompare(b.key));
}

function syncPermanentIntroTtsManifest(): void {
  try {
    if (!fs.existsSync(PERMANENT_INTRO_TTS_DIR)) {
      fs.mkdirSync(PERMANENT_INTRO_TTS_DIR, { recursive: true });
    }
    const files = listAllSavedIntroTtsFiles();
    const payload = {
      version: INTRO_AUDIO_SCRIPT_VERSION,
      updatedAt: new Date().toISOString(),
      savedKeys: files.map((f) => f.key)
    };
    fs.writeFileSync(PERMANENT_INTRO_TTS_MANIFEST, JSON.stringify(payload, null, 2) + '\n', 'utf8');
  } catch {
    // ignore manifest write errors in read-only runtimes
  }
}

function readCachedIntroAudio(cacheKey: string): { buf: Buffer; mimeType: 'audio/mpeg' | 'audio/wav' } | null {
  const safeKey = getSafeIntroTtsKey(cacheKey);
  const mem = introTtsWavCache.get(safeKey);
  if (mem) {
    return { buf: mem.wav, mimeType: mem.mimeType === 'audio/mpeg' ? 'audio/mpeg' : 'audio/wav' };
  }

  const candidateDirs = [PERMANENT_INTRO_TTS_DIR, DIST_INTRO_TTS_DIR, INTRO_TTS_CACHE_DIR];
  for (const dir of candidateDirs) {
    for (const ext of ['.mp3', '.wav'] as const) {
      try {
        const filePath = path.join(dir, `${safeKey}${ext}`);
        const check = isValidAudioFile(filePath);
        if (check.ok) {
          const buf = fs.readFileSync(filePath);
          introTtsWavCache.set(safeKey, { wav: buf, mimeType: check.mimeType, createdAt: Date.now() });
          return { buf, mimeType: check.mimeType };
        }
      } catch {
        // ignore disk cache read errors
      }
    }
  }
  return null;
}

function readCachedIntroWav(cacheKey: string): Buffer | null {
  const found = readCachedIntroAudio(cacheKey);
  if (!found || found.mimeType !== 'audio/wav') return null;
  return found.buf;
}

function saveCachedIntroWav(cacheKey: string, wav: Buffer): void {
  if (!wav || wav.length <= 44) return;
  const safeKey = getSafeIntroTtsKey(cacheKey);
  introTtsWavCache.set(safeKey, { wav, mimeType: 'audio/wav', createdAt: Date.now() });

  // 1. Save into ephemeral cache dir
  try {
    if (!fs.existsSync(INTRO_TTS_CACHE_DIR)) {
      fs.mkdirSync(INTRO_TTS_CACHE_DIR, { recursive: true });
    }
    fs.writeFileSync(getIntroTtsDiskPath(safeKey, INTRO_TTS_CACHE_DIR), wav);
  } catch {
    // ignore cache write errors
  }

  // 2. Persist permanently into public/audio/intro-tts so audio remains playable even when API quota is exhausted
  try {
    if (!fs.existsSync(PERMANENT_INTRO_TTS_DIR)) {
      fs.mkdirSync(PERMANENT_INTRO_TTS_DIR, { recursive: true });
    }
    fs.writeFileSync(getIntroTtsDiskPath(safeKey, PERMANENT_INTRO_TTS_DIR), wav);
    syncPermanentIntroTtsManifest();
  } catch {
    // ignore permanent write errors in read-only runtimes
  }
}

function getServerIntroCacheKey(
  chapterId: string,
  voiceMode: IntroVoiceMode,
  lang: AudioGuideLang = 'vi'
): string {
  const version = getChapterScriptVersion(chapterId);
  return lang === 'en'
    ? `${version}_en_${chapterId}_${voiceMode}`
    : `${version}_${chapterId}_${voiceMode}`;
}

function buildIntroTtsRequest(
  chapter: NonNullable<ReturnType<typeof getIntroAudioChapter>>,
  voiceMode: IntroVoiceMode,
  modelOverride?: string,
  lang: AudioGuideLang = 'vi'
) {
  const isEn = lang === 'en';
  if (voiceMode === 'dialogue') {
    const femaleSpeaker = isEn ? 'Claire' : 'MinhAnh';
    const maleSpeaker = isEn ? 'Daniel' : 'QuocBao';
    return {
      model: modelOverride || 'gemini-3.8-flash-tts',
      contents: [
        {
          role: 'user',
          parts: chapter.dialogueTurns.map((turn) => {
            const speakerName = turn.speaker === 'MinhAnh' ? femaleSpeaker : maleSpeaker;
            return {
              text: `${speakerName}: ${turn.text}`,
              speechMetadata: {
                speaker: speakerName,
                style:
                  turn.speaker === 'MinhAnh'
                    ? isEn
                      ? 'Bright, warm, friendly 28-year-old international female PE educator speaking natural American English in an engaging podcast co-host tone'
                      : 'Bright, warm, friendly 26-year-old Vietnamese female educator speaking natural Vietnamese in an engaging podcast co-host tone'
                    : isEn
                      ? 'Warm, confident, articulate 30-year-old international male PE coach speaking natural American English in a calm, friendly podcast host tone'
                      : 'Warm, confident, articulate 28-year-old Vietnamese male teacher speaking natural Vietnamese in a calm, friendly podcast host tone'
              }
            };
          })
        }
      ],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          multiSpeakerVoiceConfig: {
            speakerVoiceConfigs: [
              {
                speaker: femaleSpeaker,
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName: 'Kore' }
                }
              },
              {
                speaker: maleSpeaker,
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName: 'Puck' }
                }
              }
            ]
          }
        }
      }
    };
  }

  const isFemale = voiceMode === 'female';
  return {
    model: modelOverride || 'gemini-3.8-flash-lite-tts',
    contents: [
      {
        role: 'user',
        parts: [
          {
            text: chapter.monologueText,
            speechMetadata: {
              style: isFemale
                ? isEn
                  ? 'Warm, bright, clear 28-year-old international female PE educator speaking natural American English with friendly studio narration pace'
                  : 'Warm, bright, clear 26-year-old Vietnamese female educator speaking natural Vietnamese with friendly studio narration pace'
                : isEn
                  ? 'Warm, confident, articulate 30-year-old international male PE coach speaking natural American English with calm, engaging studio narration pace'
                  : 'Warm, confident, articulate 28-year-old Vietnamese male teacher speaking natural Vietnamese with calm, engaging studio narration pace'
            }
          }
        ]
      }
    ],
    config: {
      responseModalities: ['AUDIO'],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: {
            voiceName: isFemale ? 'Kore' : 'Puck'
          }
        }
      }
    }
  };
}

async function getOrGenerateIntroWav(
  chapter: NonNullable<ReturnType<typeof getIntroAudioChapter>>,
  voiceMode: IntroVoiceMode,
  lang: AudioGuideLang = 'vi'
): Promise<{ wav: Buffer; cached: boolean }> {
  const cacheKey = getServerIntroCacheKey(chapter.id, voiceMode, lang);
  const cachedWav = readCachedIntroWav(cacheKey);
  if (cachedWav) {
    return { wav: cachedWav, cached: true };
  }

  const pending = introTtsInFlight.get(cacheKey);
  if (pending) {
    const wav = await pending;
    return { wav, cached: true };
  }

  if (!ttsAi) {
    const err: any = new Error(
      lang === 'en'
        ? 'GEMINI_API_KEY is not configured on the server for AI audio generation.'
        : 'Chưa cấu hình khóa Gemini API (GEMINI_API_KEY) trên máy chủ để tạo giọng đọc AI.'
    );
    err.status = 503;
    throw err;
  }

  const candidates = getCandidateTtsModels(voiceMode);
  if (candidates.length === 0) {
    const err: any = new Error(TTS_QUOTA_USER_MESSAGE);
    err.status = 429;
    err.code = 'QUOTA_EXHAUSTED';
    throw err;
  }

  const job = (async () => {
    let lastErr: any = null;
    for (const modelName of candidates) {
      try {
        const response: any = await ttsAi!.models.generateContent(
          buildIntroTtsRequest(chapter, voiceMode, modelName, lang) as any
        );
        const inlinePart = response?.candidates?.[0]?.content?.parts?.[0]?.inlineData;
        const base64Audio = inlinePart?.data;
        if (!base64Audio) {
          const err: any = new Error('AI chưa trả về dữ liệu âm thanh cho mục này. Vui lòng thử lại.');
          err.status = 502;
          throw err;
        }
        const rawBuf = Buffer.from(base64Audio, 'base64');
        const wavBuf =
          rawBuf.length > 44 && rawBuf.subarray(0, 4).toString('ascii') === 'RIFF'
            ? rawBuf
            : createWavBufferFromPcm(rawBuf, 24000, 1, 16);
        saveCachedIntroWav(cacheKey, wavBuf);
        return wavBuf;
      } catch (err: any) {
        lastErr = err;
        if (isQuotaExhaustedError(err)) {
          markTtsModelCooldown(modelName);
          console.warn(`[TTS Quota] Model ${modelName} hit 429 quota limit; trying fallback if available.`);
          continue;
        }
        throw err;
      }
    }
    if (lastErr && isQuotaExhaustedError(lastErr)) {
      const qErr: any = new Error(TTS_QUOTA_USER_MESSAGE);
      qErr.status = 429;
      qErr.code = 'QUOTA_EXHAUSTED';
      throw qErr;
    }
    throw lastErr || new Error('Không thể tạo giọng đọc AI lúc này.');
  })();

  introTtsInFlight.set(cacheKey, job);
  try {
    const wav = await job;
    return { wav, cached: false };
  } finally {
    introTtsInFlight.delete(cacheKey);
  }
}

// API: Streaming PCM TTS cho trang Giới thiệu & Hướng dẫn nhanh (phát âm thanh ngay sau ~1 giây!)
app.post(['/api/tts/intro-stream', '/api/tts/intro/stream'], async (req: Request, res: Response) => {
  try {
    const chapterId = String(req.body?.chapterId || 'overview');
    const voiceMode = String(req.body?.voiceMode || 'female') as IntroVoiceMode;
    const lang: AudioGuideLang = String(req.body?.lang || 'vi').toLowerCase() === 'en' ? 'en' : 'vi';

    if (!['female', 'male', 'dialogue'].includes(voiceMode)) {
      return res.status(400).json({ error: lang === 'en' ? 'Invalid voice mode.' : 'Chế độ giọng đọc không hợp lệ.' });
    }

    const chapter = getIntroAudioChapter(chapterId, lang);
    if (!chapter) {
      return res.status(404).json({ error: lang === 'en' ? 'Audio guide chapter not found.' : 'Không tìm thấy mục nội dung cần đọc.' });
    }

    const cacheKey = getServerIntroCacheKey(chapter.id, voiceMode, lang);
    const cachedWav = readCachedIntroWav(cacheKey);
    if (cachedWav) {
      res.setHeader('Content-Type', 'application/octet-stream');
      res.setHeader('X-Audio-Format', 'pcm-s16le');
      res.setHeader('X-Audio-Sample-Rate', '24000');
      res.setHeader('X-Audio-Cached', '1');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      return res.status(200).send(cachedWav.subarray(44));
    }

    if (!ttsAi) {
      return res.status(503).json({
        error:
          lang === 'en'
            ? 'GEMINI_API_KEY is not configured on the server for AI audio generation.'
            : 'Chưa cấu hình khóa Gemini API (GEMINI_API_KEY) trên máy chủ để tạo giọng đọc AI.'
      });
    }

    const candidates = getCandidateTtsModels(voiceMode);
    if (candidates.length === 0) {
      return res.status(429).json({
        error: TTS_QUOTA_USER_MESSAGE,
        code: 'QUOTA_EXHAUSTED'
      });
    }

    let stream: any = null;
    let activeModel = candidates[0];
    let lastErr: any = null;
    for (const modelName of candidates) {
      try {
        activeModel = modelName;
        stream = await ttsAi.models.generateContentStream(
          buildIntroTtsRequest(chapter, voiceMode, modelName, lang) as any
        );
        break;
      } catch (err: any) {
        lastErr = err;
        if (isQuotaExhaustedError(err)) {
          markTtsModelCooldown(modelName);
          console.warn(`[TTS Stream Quota] Model ${modelName} hit 429 quota limit; trying fallback if available.`);
          continue;
        }
        throw err;
      }
    }

    if (!stream) {
      if (lastErr && isQuotaExhaustedError(lastErr)) {
        return res.status(429).json({
          error: TTS_QUOTA_USER_MESSAGE,
          code: 'QUOTA_EXHAUSTED'
        });
      }
      throw lastErr || new Error('Không thể khởi tạo luồng âm thanh AI.');
    }

    const pcmChunks: Buffer[] = [];
    let headersSent = false;
    let clientClosed = false;
    // IMPORTANT: Never use req.on('close') in Node 18+/HTTP2 proxies because req closes as soon
    // as the POST JSON body finishes reading, BEFORE the streaming response is sent!
    res.on('close', () => {
      if (!res.writableEnded) {
        clientClosed = true;
      }
    });

    try {
      for await (const chunk of stream) {
        const part = (chunk as any)?.candidates?.[0]?.content?.parts?.[0]?.inlineData;
        const b64 = part?.data;
        if (!b64) continue;

        let pcmBuf = Buffer.from(b64, 'base64');
        // Strip WAV header if first chunk ever includes RIFF header
        if (pcmChunks.length === 0 && pcmBuf.length > 44 && pcmBuf.subarray(0, 4).toString('ascii') === 'RIFF') {
          pcmBuf = pcmBuf.subarray(44);
        }
        if (pcmBuf.length === 0) continue;

        pcmChunks.push(pcmBuf);

        if (!headersSent && !clientClosed && !res.writableEnded) {
          headersSent = true;
          res.socket?.setNoDelay?.(true);
          res.status(200);
          res.setHeader('Content-Type', 'application/octet-stream');
          res.setHeader('X-Audio-Format', 'pcm-s16le');
          res.setHeader('X-Audio-Sample-Rate', '24000');
          res.setHeader('X-Audio-Cached', '0');
          res.setHeader('Cache-Control', 'no-store');
          res.setHeader('X-Accel-Buffering', 'no');
          res.flushHeaders?.();
        }

        if (!clientClosed && !res.writableEnded) {
          res.write(pcmBuf);
        }
      }
    } catch (streamIterErr: any) {
      if (isQuotaExhaustedError(streamIterErr)) {
        markTtsModelCooldown(activeModel);
      }
      throw streamIterErr;
    }

    if (!headersSent && !clientClosed && !res.writableEnded) {
      return res.status(502).json({
        error: 'AI chưa trả về dữ liệu âm thanh cho mục này. Vui lòng thử lại.'
      });
    }

    if (!res.writableEnded) {
      res.end();
    }

    if (pcmChunks.length > 0) {
      const fullPcm = Buffer.concat(pcmChunks);
      saveCachedIntroWav(cacheKey, createWavBufferFromPcm(fullPcm, 24000, 1, 16));
    }
  } catch (err: any) {
    if (res.headersSent) {
      try {
        if (!res.writableEnded) res.end();
      } catch {}
      return;
    }
    if (isQuotaExhaustedError(err) || err?.code === 'QUOTA_EXHAUSTED') {
      console.warn('[TTS Intro Stream Quota] All Gemini TTS models temporarily quota-exhausted (429).');
      return res.status(429).json({
        error: TTS_QUOTA_USER_MESSAGE,
        code: 'QUOTA_EXHAUSTED'
      });
    }
    console.error('[TTS Intro Stream Error]', err?.message || err);
    const status = Number(err?.status || err?.code) || 500;
    const msg = String(err?.message || 'Lỗi tạo giọng đọc AI');
    return res.status(status >= 400 && status < 600 ? status : 500).json({
      error: `Không thể tạo giọng đọc AI: ${msg}`
    });
  }
});

// API: Đọc trang Giới thiệu & Hướng dẫn nhanh bằng giọng AI tiếng Việt (hỗ trợ cả binary audio/wav lẫn JSON)
const handleIntroTtsRequest = async (req: Request, res: Response) => {
  try {
    const chapterId = String(req.body?.chapterId || req.query?.chapterId || 'overview');
    const voiceMode = String(req.body?.voiceMode || req.query?.voiceMode || 'female') as IntroVoiceMode;
    const lang: AudioGuideLang =
      String(req.body?.lang || req.query?.lang || 'vi').toLowerCase() === 'en' ? 'en' : 'vi';
    const cacheOnly =
      req.body?.cacheOnly === true || String(req.query?.cacheOnly || '').toLowerCase() === 'true';

    if (!['female', 'male', 'dialogue'].includes(voiceMode)) {
      return res.status(400).json({ error: lang === 'en' ? 'Invalid voice mode.' : 'Chế độ giọng đọc không hợp lệ.' });
    }

    const chapter = getIntroAudioChapter(chapterId, lang);
    if (!chapter) {
      return res.status(404).json({ error: lang === 'en' ? 'Audio guide chapter not found.' : 'Không tìm thấy mục nội dung cần đọc.' });
    }

    const cacheKey = getServerIntroCacheKey(chapter.id, voiceMode, lang);

    if (cacheOnly) {
      const cachedAudio = readCachedIntroAudio(cacheKey);
      if (!cachedAudio) {
        return res.status(204).end();
      }
      res.setHeader('Content-Type', cachedAudio.mimeType);
      res.setHeader('Content-Length', String(cachedAudio.buf.length));
      res.setHeader('X-Audio-Cached', '1');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      return res.status(200).send(cachedAudio.buf);
    }

    const existingCached = readCachedIntroAudio(cacheKey);
    if (existingCached && existingCached.mimeType === 'audio/mpeg') {
      const wantsBinary =
        req.headers.accept?.includes('audio/') ||
        String(req.query?.format || req.body?.format || '').toLowerCase() === 'wav';
      if (wantsBinary) {
        res.setHeader('Content-Type', 'audio/mpeg');
        res.setHeader('Content-Length', String(existingCached.buf.length));
        res.setHeader('X-Audio-Cached', '1');
        res.setHeader('Cache-Control', 'public, max-age=86400');
        return res.status(200).send(existingCached.buf);
      }
      return res.json({
        success: true,
        chapterId: chapter.id,
        voiceMode,
        lang,
        mimeType: 'audio/mpeg',
        audioBase64: existingCached.buf.toString('base64'),
        cached: true
      });
    }

    const { wav, cached } = await getOrGenerateIntroWav(chapter, voiceMode, lang);

    const wantsBinaryWav =
      req.headers.accept?.includes('audio/wav') ||
      String(req.query?.format || req.body?.format || '').toLowerCase() === 'wav';

    if (wantsBinaryWav) {
      res.setHeader('Content-Type', 'audio/wav');
      res.setHeader('Content-Length', String(wav.length));
      res.setHeader('X-Audio-Cached', cached ? '1' : '0');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      return res.status(200).send(wav);
    }

    return res.json({
      success: true,
      chapterId: chapter.id,
      voiceMode,
      mimeType: 'audio/wav',
      audioBase64: wav.toString('base64'),
      cached
    });
  } catch (err: any) {
    if (isQuotaExhaustedError(err) || err?.code === 'QUOTA_EXHAUSTED') {
      console.warn('[TTS Intro Quota] All Gemini TTS models temporarily quota-exhausted (429).');
      return res.status(429).json({
        error: TTS_QUOTA_USER_MESSAGE,
        code: 'QUOTA_EXHAUSTED'
      });
    }
    console.error('[TTS Intro Error]', err?.message || err);
    const status = Number(err?.status || err?.code) || 500;
    const msg = String(err?.message || 'Lỗi tạo giọng đọc AI');
    return res.status(status >= 400 && status < 600 ? status : 500).json({
      error: `Không thể tạo giọng đọc AI: ${msg}`
    });
  }
};

app.post('/api/tts/intro', handleIntroTtsRequest);
app.get('/api/tts/intro', handleIntroTtsRequest);

// API: Danh sách các bản ghi âm AI đã được lưu vĩnh viễn trên máy chủ (phát ngay 0 tốn hạn mức)
app.get('/api/tts/saved', (_req: Request, res: Response) => {
  const files = listAllSavedIntroTtsFiles();
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  return res.json({
    version: INTRO_AUDIO_SCRIPT_VERSION,
    count: files.length,
    savedKeys: files.map((f) => f.key),
    files
  });
});

// API: Sinh kế hoạch bài dạy GDTC thông minh bằng Gemini AI
app.post('/api/ai/generate-plan', async (req: Request, res: Response) => {
  const { grade, week, lessonNum, topic, title, focusMovement, sgvContext } = req.body;
  const combinedTitleText = `${title || ''} ${focusMovement || ''}`;
  const isPeriodGt1 = /\(\s*tiết\s*[2-9](?:\s*\/\s*\d+)?\s*\)/i.test(combinedTitleText);
  const isReviewOrPracticePeriod =
    (/(?:ôn tập|ôn luyện|luyện tập|tập luyện|củng cố|hoàn thiện)/i.test(combinedTitleText) || isPeriodGt1) &&
    !/học\s+mới/i.test(combinedTitleText);

  if (!aiClient) {
    // Graceful offline fallback with pedagogically sound GDPT 2018 structure
    return res.json({
      success: true,
      source: 'template',
      plan: {
        topic: topic || 'CHỦ ĐỀ 2: BÀI THỂ DỤC',
        title: title || `Bài: Rèn luyện kỹ năng động tác (Tiết ${lessonNum || 17})`,
        rows: [
          {
            content: "1. HOẠT ĐỘNG MỞ ĐẦU\n- Nhận lớp, kiểm tra sức khỏe và trang phục\n- Khởi động chung: Xoay các khớp cổ tay, chân, vai, hông\n- Khởi động chuyên môn: Chạy bước nhỏ, nâng cao đùi tại chỗ",
            lvd: "10 phút",
            gv: "- Nhận lớp, thăm hỏi sức khỏe, phổ biến ngắn gọn mục tiêu tiết học.\n- Điều hành khởi động xoay kỹ các khớp vừa sức, bảo đảm an toàn.",
            hs: "- Cán sự tập hợp 4 hàng ngang, kiểm tra sĩ số và báo cáo.\n- Cả lớp thực hiện bài khởi động nhịp nhàng theo nhịp đếm."
          },
          {
            content: isReviewOrPracticePeriod
              ? `2. HOẠT ĐỘNG ÔN TẬP & CỦNG CỐ KỸ THUẬT\n2.1. Ôn tập nội dung đã học:\n* Ôn tập: ${focusMovement || title || 'Động tác đã học'}.\n- Trọng tâm: Củng cố tư thế, biên độ, nhịp điệu và sửa lỗi sai thường gặp (không mô tả lại chi tiết kỹ thuật).`
              : `2. HÌNH THÀNH KIẾN THỨC MỚI\n- Khám phá kỹ thuật: ${focusMovement || 'Động tác mới của bài học'}\n- Diễn đạt rõ TTCB, kỹ thuật từng nhịp và tư thế thân người theo SGK`,
            lvd: "5 phút",
            gv: isReviewOrPracticePeriod
              ? "- Nhắc ngắn gọn trọng tâm ôn tập và các lỗi sai cần khắc phục.\n- Kèm sát nhóm còn chậm, chuyển nhanh sang luyện tập."
              : "- Làm mẫu chuẩn xác 2-3 lần kết hợp giải thích chậm kỹ thuật từng nhịp.\n- Cho quan sát hình ảnh kỹ thuật SGK đính kèm; hô nhịp chậm tập mô phỏng và sửa sai.",
            hs: isReviewOrPracticePeriod
              ? "- Đội hình 4 hàng ngang cự ly 1 sải tay so le.\n- Ghi nhớ trọng tâm sửa lỗi, sẵn sàng vào luyện tập."
              : "- Đội hình 4 hàng ngang cự ly 1 sải tay so le.\n- Chú ý quan sát động tác mẫu và thực hiện tập mô phỏng theo khẩu lệnh."
          },
          {
            content: "3. HOẠT ĐỘNG LUYỆN TẬP\n3.1 Luyện tập đồng loạt cả lớp\n3.2 Luyện tập phân hóa theo tổ & Trình diễn động tác\n3.3 Luyện tập cặp đôi sửa sai cho nhau",
            lvd: "15 phút",
            gv: "- Điều hành cả lớp tập 2-3 lần theo nhịp còi.\n- Phân công các tổ trưởng quản lý luyện tập ở từng khu vực quy định; đi từng tổ uốn nắn, sửa sai.\n- Tổ chức trình diễn động tác sau khi tập nhóm, biểu dương tổ tập đều, đẹp.",
            hs: "- Tập luyện đồng loạt, tập theo tổ dưới sự điều hành của tổ trưởng.\n- Cặp đôi đổi vai nhận xét và chỉnh sửa tư thế cho bạn; tham gia trình diễn tích cực."
          },
          {
            content: isReviewOrPracticePeriod
              ? "3.4 Trò chơi vận động bổ trợ\n- Chơi ôn luyện, thi đua nâng nhịp độ theo tổ/nhóm (chuẩn bị, cách chơi, luật chơi như tiết 1)."
              : "3.4 Trò chơi vận động bổ trợ\n- Rèn luyện phản xạ, độ khéo léo và tinh thần đồng đội",
            lvd: "2 - 3 lượt",
            gv: isReviewOrPracticePeriod
              ? "- Nhắc nhanh luật chơi, quy tắc an toàn và tổ chức chơi thi đua ngay theo tổ/nhóm."
              : "- Phổ biến tên trò chơi, luật chơi rõ ràng và tổ chức chơi thử.\n- Điều hành chơi 2-3 hiệp, nhắc nhở giữ an toàn tuyệt đối.",
            hs: isReviewOrPracticePeriod
              ? "- Nhớ lại luật chơi, nhanh chóng vào vị trí thi đua tích cực, an toàn và cổ vũ văn minh."
              : "- Nắm vững luật chơi, tham gia nhiệt tình, vui tươi, giữ cự ly an toàn."
          },
          {
            content: isReviewOrPracticePeriod
              ? "4. HOẠT ĐỘNG VẬN DỤNG & HỒI TĨNH\n4.1. Hồi tĩnh: Thả lỏng toàn thân, hít thở sâu.\n4.2. Vận dụng: Tiếp tục vận dụng nội dung bài học vào tự tập hằng ngày và sinh hoạt tập thể.\n4.3. Nhận xét & Xuống lớp."
              : "4. HOẠT ĐỘNG VẬN DỤNG & HỒI TĨNH\n4.1. Hồi tĩnh: Thả lỏng toàn thân, hồi phục nhịp thở.\n4.2. Vận dụng: Câu hỏi và bài tập vận dụng sách giáo khoa.\n4.3. Nhận xét & Xuống lớp.",
            lvd: "5 phút",
            gv: isReviewOrPracticePeriod
              ? "- Điều hành thả lỏng, hít thở sâu.\n- Nhắc tiếp tục tự tập luyện hằng ngày; nhận xét, tuyên dương và xuống lớp."
              : "- Hướng dẫn thả lỏng cơ bắp, điều hòa nhịp thở nhẹ nhàng.\n- Tổ chức trả lời câu hỏi vận dụng SGK và nhận xét giờ học.",
            hs: isReviewOrPracticePeriod
              ? "- Thả lỏng tay chân, hít thở sâu.\n- Duy trì tự tập hằng ngày, thu dọn dụng cụ và xuống lớp."
              : "- Thực hiện các động tác thả lỏng tay chân, hít thở sâu.\n- Trả lời câu hỏi vận dụng SGK, thu dọn dụng cụ, giải tán: KHỎE!"
          }
        ]
      }
    });
  }

  try {
    const sgvStrictBlock = sgvContext
      ? `\n\nQUY ĐỊNH BẮT BUỘC — BÁM SÁT NGUYÊN VĂN SÁCH GIÁO VIÊN (TUYỆT ĐỐI KHÔNG SÁNG TẠO KHÁC SGV):
- Nguồn SGV: Lớp ${sgvContext.grade} (${sgvContext.sgvPages || ''}) — ${sgvContext.title || ''}
- Khởi động SGV: ${sgvContext.warmupExercises || ''}
- Trò chơi bổ trợ khởi động SGV: ${sgvContext.warmupGame?.name || ''} | Chuẩn bị: ${sgvContext.warmupGame?.preparation || ''} | Cách chơi: ${sgvContext.warmupGame?.rules || ''}
- Kỹ thuật động tác NGUYÊN VĂN SGV (chỉ dùng chi tiết TTCB, khẩu lệnh, nhịp 1-8 cho ĐỘNG TÁC HỌC MỚI):
${(sgvContext.movements || [])
  .map((m: any) => `  * ${m.name}: ${m.ttcb ? `TTCB: ${m.ttcb}. ` : ''}${m.command ? `${m.command}. ` : ''}${m.execution || ''}`)
  .join('\n')}
- Trò chơi vận động SGV: ${sgvContext.practiceGame?.name || ''} | Mục đích: ${sgvContext.practiceGame?.purpose || ''} | Chuẩn bị: ${sgvContext.practiceGame?.preparation || ''} | Cách chơi: ${sgvContext.practiceGame?.rules || ''}${sgvContext.practiceGame?.fouls ? ` | Phạm quy: ${sgvContext.practiceGame.fouls}` : ''}
CHỈ sử dụng đúng kỹ thuật động tác và đúng trò chơi nêu trên, tuyệt đối không bịa thêm động tác hay trò chơi khác!`
      : '';

    const pedagogyConciseRule = `
QUY TẮC SƯ PHẠM BẮT BUỘC VỀ MỨC ĐỘ CHI TIẾT (GIẢM TRÙNG LẶP CHO GIÁO VIÊN):
1. ĐỘNG TÁC:
   - CHỈ diễn đạt chi tiết kỹ thuật động tác (TTCB, khẩu lệnh, từng nhịp 1-8 / từng bước thực hiện) đối với NỘI DUNG HỌC ĐỘNG TÁC MỚI.
   - Đối với TIẾT ÔN TẬP / TẬP LUYỆN (hoặc phần ôn động tác cũ của tiết trước): TUYỆT ĐỐI KHÔNG mô tả lại chi tiết kỹ thuật động tác! Chỉ ghi tên các động tác ôn tập và 1 dòng ngắn gọn nêu trọng tâm củng cố/sửa lỗi sai/ghép nối.
2. TRÒ CHƠI (1.3 Khởi động & 3.4 Trò chơi vận động):
   - CHỈ mô tả chi tiết (Mục đích, Chuẩn bị, Cách chơi, Luật chơi) ở TIẾT 1 (lần đầu phổ biến trò chơi).
   - Ở tiết ôn tập / tập luyện (từ tiết 2 trở đi): CHỈ nêu tên trò chơi và 1 dòng ngắn gọn (ví dụ: "Chơi ôn luyện, thi đua nâng nhịp độ và bảo đảm an toàn — chuẩn bị, cách chơi, luật chơi như tiết 1"). Cột 3/Cột 4 chỉ ghi nhắc nhanh luật, không phổ biến lại từ đầu.
3. VẬN DỤNG (4.2):
   - Tiết học mới: nêu rõ yêu cầu/câu hỏi vận dụng ngắn gọn theo SGK.
   - Tiết ôn tập / tập luyện (từ tiết 2 trở đi): KHÔNG mô tả dài dòng lại, chỉ ghi 1 dòng ngắn gọn (ví dụ: "Tiếp tục vận dụng nội dung bài học vào tự tập hằng ngày và sinh hoạt tập thể.").
- Trạng thái tiết học hiện tại nhận diện được: ${
      isReviewOrPracticePeriod
        ? 'TIẾT ÔN TẬP / TẬP LUYỆN (áp dụng chế độ ngắn gọn cho động tác ôn, trò chơi và vận dụng; KHÔNG mô tả chi tiết lại kỹ thuật/luật chơi).'
        : 'TIẾT HỌC MỚI HOẶC CÓ ĐỘNG TÁC MỚI (chỉ diễn đạt chi tiết kỹ thuật cho động tác học mới; nếu là tiết 2 trở đi thì không lặp lại chi tiết động tác cũ, trò chơi và vận dụng).'
    }`;

    const prompt = `Bạn là chuyên gia giảng dạy môn Giáo dục Thể chất (GDTC) tiểu học theo Chương trình GDPT 2018 tại Việt Nam.
Hãy soạn kế hoạch bài dạy chuẩn mực, cô đọng cho tiết học sau:
- Khối lớp: ${grade}
- Tuần học: ${week}
- Tiết PPCT: ${lessonNum}
- Chủ đề: ${topic}
- Tên bài: ${title}
- Động tác trọng tâm / Nội dung: ${focusMovement || 'Theo đúng phân phối chương trình và Sách Giáo Viên'}${sgvStrictBlock}
${pedagogyConciseRule}

Hãy trả về DUY NHẤT một chuỗi JSON hợp lệ (không kèm markdown bọc ngoài khác), theo schema:
{
  "topic": "Tên chủ đề",
  "title": "Tên bài học",
  "rows": [
    {
      "content": "Nội dung hoạt động (Cột 1)",
      "lvd": "Lượng vận động (Cột 2: Mở đầu 10 phút, Hình thành KT 5 phút, Luyện tập + Trò chơi 15 phút, Vận dụng 5 phút)",
      "gv": "Kịch bản hoạt động của Giáo viên (Cột 3, gạch đầu dòng ngắn gọn, đúng trọng tâm)",
      "hs": "Kịch bản hoạt động của Học sinh và đội hình (Cột 4, gạch đầu dòng ngắn gọn)"
    }
  ]
}
Yêu cầu gồm đủ 5 hàng:
1. Hoạt động mở đầu (10 phút: Nhận lớp, Khởi động, Trò chơi bổ trợ khởi động đúng SGV — chỉ mô tả chi tiết luật ở tiết 1)
2. Hình thành kiến thức mới / Ôn tập củng cố (5 phút: CHỈ diễn đạt chi tiết kỹ thuật TTCB/khẩu lệnh/nhịp 1-8 cho động tác HỌC MỚI; tiết ôn tập/tập luyện ghi ngắn gọn không lặp lại kỹ thuật)
3. Hoạt động luyện tập (15 phút chung cho cả luyện tập + trò chơi: 3.1 Đồng loạt, 3.2 Theo tổ & Trình diễn động tác, 3.3 Cặp đôi)
4. 3.4 Trò chơi vận động (đúng tên SGV; chỉ ghi chi tiết mục đích/chuẩn bị/cách chơi/luật chơi ở tiết 1, tiết ôn tập/tập luyện ghi ngắn gọn 1 dòng)
5. Hoạt động vận dụng & Hồi tĩnh (5 phút: 4.1 Hồi tĩnh, 4.2 Vận dụng gọn nhẹ không lặp chi tiết ở tiết ôn tập, 4.3 Nhận xét & Xuống lớp)
Lời văn sư phạm chuẩn mực, cô đọng, phù hợp với giáo viên thể dục tiểu học Việt Nam.`;

    const response = await aiClient.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
      }
    });

    const text = response.text || '';
    const parsed = JSON.parse(text);

    return res.json({
      success: true,
      source: 'gemini-4-hydrogen',
      plan: parsed
    });
  } catch (error: any) {
    console.warn('Gemini API call notice, falling back to curated pedagogy plan:', error?.message);
    return res.json({
      success: true,
      source: 'curated_standard',
      plan: {
        topic: topic || 'CHỦ ĐỀ 2: BÀI THỂ DỤC',
        title: title || `Bài: Rèn luyện kỹ năng động tác (Tiết ${lessonNum || 17})`,
        rows: [
          {
            content: "1. HOẠT ĐỘNG MỞ ĐẦU\n- Nhận lớp, kiểm tra sức khỏe và tác phong\n- Khởi động chung: Xoay cổ tay, cổ chân, khớp gối, khớp hông\n- Khởi động chuyên môn: Chạy bước nhỏ, nâng cao đùi",
            lvd: "5 - 7'",
            gv: "- GV nhận lớp, thăm hỏi tình trạng thể lực của học sinh.\n- Phổ biến mục tiêu, yêu cầu cần đạt của tiết học: Nắm vững kỹ thuật và tích cực tập luyện.\n- Nhắc nhở HS khởi động đúng kỹ thuật, chú ý an toàn.",
            hs: "- Cán sự tập trung 4 hàng ngang, điểm số và báo cáo giáo viên.\n- Cả lớp thực hiện bài khởi động nhịp nhàng theo hiệu lệnh.\n- Tinh thần phấn chấn, sẵn sàng bước vào bài học."
          },
          {
            content: `2. HÌNH THÀNH KIẾN THỨC MỚI\n- ${title || 'Học động tác mới'}\n- Phân tích kỹ thuật nhịp 1, 2, 3, 4 theo tranh minh họa`,
            lvd: "6 - 8'",
            gv: "- GV làm mẫu chuẩn xác 2-3 lần (phương pháp trực quan gương).\n- Hướng dẫn quan sát tranh kỹ thuật SGK đính kèm.\n- Hô nhịp chậm cho học sinh tập mô phỏng từng nhịp.\n- Lưu ý sửa sai tư thế thân người và nhịp thở sâu.",
            hs: "- Đội hình 4 hàng ngang đứng so le, cự ly 1 sải tay.\n- Chú ý quan sát động tác mẫu của giáo viên.\n- Thực hiện mô phỏng theo khẩu lệnh đếm nhịp."
          },
          {
            content: "3. HOẠT ĐỘNG LUYỆN TẬP\n3.1 Luyện tập đồng loạt cả lớp\n3.2 Luyện tập theo tổ / nhóm\n3.3 Luyện tập cặp đôi sửa sai",
            lvd: "14 - 16'",
            gv: "- Điều hành cả lớp tập 2-3 lần theo nhịp còi.\n- Phân công các tổ trưởng quản lý luyện tập ở từng khu vực quy định.\n- GV đi từng tổ uốn nắn, sửa sai cụ thể cho từng em.\n- Tổ chức thi đua trình diễn giữa các tổ, biểu dương tổ tập đều, đẹp.",
            hs: "- Lớp trưởng hô nhịp cho cả lớp tập luyện.\n- Về khu vực tổ luyện tập dưới sự điều hành của tổ trưởng.\n- Cặp đôi đổi vai nhận xét và chỉnh sửa tư thế cho bạn.\n- Tham gia thi đua với tinh thần đoàn kết, tích cực."
          },
          {
            content: "3.5 Trò chơi vận động bổ trợ\n- Rèn luyện phản xạ, độ khéo léo và tinh thần đồng đội",
            lvd: "4 - 5'",
            gv: "- GV phổ biến tên trò chơi, luật chơi rõ ràng và tổ chức chơi thử.\n- Điều hành học sinh chơi 2-3 hiệp, nhắc nhở giữ an toàn tuyệt đối.",
            hs: "- HS nắm vững luật chơi, tham gia nhiệt tình, vui tươi.\n- Giữ cự ly an toàn, cổ vũ văn minh."
          },
          {
            content: "4. HOẠT ĐỘNG VẬN DỤNG & HỒI TĨNH\n- Thả lỏng toàn thân, hồi phục nhịp thở\n- Đánh giá tiết học và dặn dò bài tập rèn luyện tại nhà",
            lvd: "4 - 5'",
            gv: "- Hướng dẫn học sinh thả lỏng cơ bắp, điều hòa nhịp thở nhẹ nhàng.\n- Cùng học sinh nhận xét ưu điểm và nội dung cần rèn thêm.\n- Giao nhiệm vụ tự ôn luyện động tác vào buổi sáng tại nhà.",
            hs: "- Thực hiện các động tác thả lỏng tay chân, hít thở sâu.\n- Tự giác nhận xét bản thân và các bạn trong tổ.\n- Ghi nhớ dặn dò của giáo viên, giải tán: KHỎE!"
          }
        ]
      }
    });
  }
});

// API: Phân tích kỹ thuật động tác qua AI
app.post('/api/ai/analyze-exercise', async (req: Request, res: Response) => {
  const { exerciseName, grade, imageData } = req.body;

  if (!aiClient) {
    return res.json({
      success: true,
      analysis: {
        name: exerciseName || 'Động tác GDTC',
        technicalCues: [
          'Thân người giữ thẳng, mắt nhìn về phía trước',
          'Biên độ tay chân mở rộng dứt khoát, kết hợp hít sâu bằng mũi và thở bằng miệng',
          'Chân tiếp đất nhẹ nhàng bằng nửa trước bàn chân để giảm chấn động'
        ],
        commonErrors: [
          'Tay chưa vươn hết biên độ hoặc cong khuỷu tay',
          'Đầu cúi quá thấp làm mất thăng bằng',
          'Thực hiện sai nhịp thở so với nhịp động tác'
        ],
        coachingTips: 'Giáo viên nên đứng cùng hướng hoặc phương pháp soi gương, hô nhịp rõ ràng 1-2-3-4 dứt khoát.'
      }
    });
  }

  try {
    const prompt = `Bạn là giảng viên thể thao sư phạm chuyên về Giáo dục Thể chất lứa tuổi học sinh tiểu học (Khối ${grade || 1}).
Hãy phân tích kỹ thuật cho động tác / bài tập: "${exerciseName}".
Trả về kết quả JSON với format:
{
  "name": "${exerciseName}",
  "technicalCues": ["Yếu lĩnh 1", "Yếu lĩnh 2", "Yếu lĩnh 3"],
  "commonErrors": ["Lỗi sai thường gặp 1", "Lỗi sai thường gặp 2", "Lỗi sai thường gặp 3"],
  "coachingTips": "Lời khuyên sư phạm cho giáo viên khi sửa sai cho học sinh."
}`;

    const response = await aiClient.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
      }
    });

    const parsed = JSON.parse(response.text || '{}');
    return res.json({ success: true, analysis: parsed });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// API: Phân tích hình ảnh động tác SGK bằng Gemini Vision AI
app.post('/api/ai/analyze-vision', async (req: Request, res: Response) => {
  const {
    imageBase64,
    grade,
    lessonTitle,
    imageTitle,
    caption,
    folder,
    category
  } = req.body;

  if (!imageBase64) {
    return res.status(400).json({ success: false, error: 'Thiếu dữ liệu hình ảnh' });
  }

  // Intelligent domain-aware analysis fallback when AI client is unavailable, quota is exhausted, or offline
  const getFallbackAnalysis = () => {
    const rawText = `${imageTitle || ''} ${caption || ''} ${folder || ''} ${category || ''} ${lessonTitle || ''}`.toLowerCase();

    // 1. Cặp đôi luyện tập (Luyện tập cặp đôi / đối diện / sửa sai)
    if (
      rawText.includes('cặp đôi') ||
      rawText.includes('cap doi') ||
      rawText.includes('đối diện') ||
      rawText.includes('doi dien') ||
      rawText.includes('hai bạn') ||
      rawText.includes('2 bạn')
    ) {
      return {
        name: 'Luyện tập cặp đôi sửa sai cho nhau',
        category: 'tap_luyen',
        targetColumn: 'hs',
        lvd: "3 - 5' (2 - 3 lượt đổi vai)",
        caption:
          'Hình thức luyện tập cặp đôi: hai bạn quay mặt vào nhau, một bạn tập mẫu, một bạn quan sát giúp đỡ sửa sai và luân phiên đổi vai.',
        technicalCues: [
          'Hai bạn đứng đối diện nhau giữ cự ly an toàn 1.5 - 2 mét',
          'Quan sát chuẩn xác tư thế tay, chân và góc nghiêng thân người của bạn',
          'Nhắc nhở nhẹ nhàng, cổ vũ động viên và đổi vai luyện tập theo hiệu lệnh'
        ],
        commonErrors: [
          'Đứng quá gần hoặc nói chuyện riêng làm gián đoạn tập luyện',
          'Không tập trung quan sát nên chưa kịp thời giúp bạn sửa sai tư thế'
        ],
        gvScript:
          '- Chia lớp thành từng cặp đứng đối diện nhau cự ly 1.5 - 2 mét.\n- Giao nhiệm vụ: một bạn thực hiện động tác theo nhịp hô, một bạn quan sát giúp bạn uốn nắn tư thế rồi đổi vai.\n- GV luân phiên đi bao quát các cặp, uốn nắn và biểu dương cặp đôi phối hợp tích cực.',
        hsScript:
          '- Từng cặp đứng đối diện nhau nghiêm túc, cự ly 1.5m.\n- Bạn A thực hiện động tác theo nhịp hô, bạn B quan sát hỗ trợ sửa sai; sau đó đổi vai theo hiệu lệnh của GV.'
      };
    }

    // 2. Luyện tập theo tổ / nhóm (4 góc sân bãi)
    if (
      rawText.includes('theo tổ') ||
      rawText.includes('tổ nhóm') ||
      rawText.includes('to nhom') ||
      rawText.includes('4 góc') ||
      rawText.includes('tổ trưởng')
    ) {
      return {
        name: 'Luyện tập theo tổ nhóm 4 góc sân',
        category: 'tap_luyen',
        targetColumn: 'hs',
        lvd: "4 - 6' (3 - 4 lần)",
        caption:
          'Luyện tập theo tổ: 4 tổ di chuyển về 4 góc sân tập, tổ trưởng hô nhịp và điều hành các bạn tập luyện, luân phiên sửa sai.',
        technicalCues: [
          'Tổ trưởng hô nhịp to, rõ ràng và dứt khoát',
          'Các thành viên trong tổ thực hiện đều, đúng phương hướng',
          'Luân phiên quan sát và giúp đỡ bạn cùng tổ sửa sai'
        ],
        commonErrors: [
          'Mất trật tự khi di chuyển về vị trí của tổ mình',
          'Tập luyện chưa đều theo nhịp đếm của tổ trưởng'
        ],
        gvScript:
          '- Phân 4 tổ về 4 khu vực sân tập, giao nhiệm vụ điều hành cho tổ trưởng.\n- GV di chuyển giữa các tổ để uốn nắn kỹ thuật và hướng dẫn tổ trưởng cách sửa sai.',
        hsScript:
          '- 4 tổ nhanh chóng di chuyển về 4 góc sân bãi theo hiệu lệnh.\n- Tổ trưởng hô nhịp điều khiển, các tổ viên tự giác tập luyện và giúp bạn sửa sai.'
      };
    }

    // 3. Luyện tập đồng loạt cả lớp (4 hàng ngang so le)
    if (
      rawText.includes('đồng loạt') ||
      rawText.includes('dong loat') ||
      rawText.includes('cả lớp') ||
      rawText.includes('ca lop') ||
      rawText.includes('4 hàng ngang')
    ) {
      return {
        name: 'Luyện tập đồng loạt cả lớp 4 hàng ngang',
        category: 'tap_luyen',
        targetColumn: 'hs',
        lvd: "5 - 7' (2x8 nhịp/động tác)",
        caption:
          'Đội hình toàn lớp 4 hàng ngang giãn cách so le cự ly 1 sải tay đồng loạt thực hiện theo nhịp hô của giáo viên.',
        technicalCues: [
          'Toàn lớp đứng so le cự ly 1 sải tay để không vướng tay bạn',
          'Thực hiện động tác dứt khoát, mở rộng biên độ tay chân',
          'Phối hợp nhịp thở sâu tự nhiên theo nhịp đếm'
        ],
        commonErrors: [
          'Chưa đứng so le dẫn đến vướng tay bạn bên cạnh',
          'Thực hiện động tác vội vàng, chưa mở hết biên độ'
        ],
        gvScript:
          '- Điều hành lớp chuyển sang đội hình 4 hàng ngang so le cự ly 1 sải tay.\n- Hô nhịp dứt khoát (1, 2, 3, 4...) kết hợp quan sát uốn nắn lỗi sai chung cho cả lớp.',
        hsScript:
          '- Đội hình 4 hàng ngang giãn cách so le 1 sải tay.\n- Chú ý quan sát và đồng loạt thực hiện động tác theo nhịp hô của thầy cô.'
      };
    }

    // 4. Trò chơi vận động
    const isGame =
      category === 'tro_choi' ||
      category === 'tro_choi_khoi_dong' ||
      folder === 'troChoi' ||
      rawText.includes('trò chơi') ||
      rawText.includes('tro choi') ||
      rawText.includes('tiếp sức') ||
      rawText.includes('kéo co') ||
      rawText.includes('con sâu') ||
      rawText.includes('mèo đuổi chuột') ||
      rawText.includes('ném trúng đích') ||
      rawText.includes('chuyền bóng');
    if (isGame) {
      let gameName = 'Trò chơi vận động rèn luyện thể chất';
      if (
        imageTitle &&
        (imageTitle.toLowerCase().includes('trò chơi') ||
          imageTitle.toLowerCase().includes('tiếp sức') ||
          imageTitle.toLowerCase().includes('kéo co') ||
          imageTitle.toLowerCase().includes('con sâu'))
      ) {
        gameName = imageTitle;
      }
      return {
        name: gameName,
        category: 'tro_choi',
        targetColumn: 'hs',
        lvd: "4 - 6' (2 - 3 lượt chơi)",
        caption:
          caption ||
          'Sơ đồ và hướng dẫn luật chơi trò chơi vận động rèn luyện phản xạ nhanh nhẹn, tinh thần đồng đội.',
        technicalCues: [
          'Xuất phát đúng vạch quy định khi có hiệu lệnh còi',
          'Phối hợp trao tiếp sức an toàn, không xô đẩy hay cản trở bạn',
          'Tuân thủ tuyệt đối luật chơi và bảo đảm an toàn trên sân'
        ],
        commonErrors: [
          'Xuất phát trước hiệu lệnh còi của giáo viên (phạm quy)',
          'Chạy lấn làn của đội bạn hoặc dừng lại đột ngột'
        ],
        gvScript:
          '- GV nêu tên trò chơi, luật chơi và các lỗi phạm quy cần tránh.\n- Cho 1 nhóm chơi thử 1 lượt, sau đó tổ chức thi đua hào hứng giữa các tổ có tính điểm khen thưởng.',
        hsScript:
          '- Đội hình theo các tổ tập trung trước vạch xuất phát.\n- Tích cực tham gia thi đua với tinh thần đoàn kết, trung thực và cổ vũ hết mình.'
      };
    }

    // 5. Vận dụng & Hồi tĩnh
    const isVanDung =
      category === 'van_dung' ||
      folder === 'vanDung' ||
      rawText.includes('vận dụng') ||
      rawText.includes('van dung') ||
      rawText.includes('chào cờ') ||
      rawText.includes('thể dục sáng') ||
      rawText.includes('vệ sinh') ||
      rawText.includes('thu dọn');
    if (isVanDung) {
      return {
        name: 'Hoạt động vận dụng thực tế cuộc sống',
        category: 'van_dung',
        targetColumn: 'hs',
        lvd: "2 - 3'",
        caption:
          caption ||
          'Hình ảnh vận dụng bài thể dục vào đời sống thực tế: tập thể dục buổi sáng tại nhà, đứng nghiêm trang trong lễ chào cờ.',
        technicalCues: [
          'Hình thành thói quen rèn luyện thể dục thể thao hằng ngày',
          'Tự giác giữ gìn vệ sinh cá nhân và thu dọn cọc tiêu, trang thiết bị tập luyện'
        ],
        commonErrors: ['Chưa duy trì thói quen tập luyện thường xuyên tại nhà'],
        gvScript:
          '- Nêu câu hỏi vận dụng liên hệ thực tế: "Em nên tập bài thể dục này vào thời điểm nào trong ngày để tăng cường sức khỏe?"\n- Nhắc nhở HS giữ gìn vệ sinh, cùng nhau thu dọn cọc tiêu và trang thiết bị sân tập ngăn nắp.',
        hsScript:
          '- Hào hứng phát biểu liên hệ thực tế: Tập thể dục buổi sáng ở nhà cùng người thân.\n- Tự giác dọn dẹp vệ sinh sân tập và cất dụng cụ cẩn thận.'
      };
    }

    // 6. Động tác kỹ thuật mới SGK (dong_tac)
    let moveName = imageTitle || 'Động tác kỹ thuật bài thể dục';
    if (!imageTitle && lessonTitle) {
      if (lessonTitle.includes('Chân')) moveName = 'Động tác Chân';
      else if (lessonTitle.includes('Lườn')) moveName = 'Động tác Lườn';
      else if (lessonTitle.includes('Bụng')) moveName = 'Động tác Bụng';
      else if (lessonTitle.includes('Vươn thở')) moveName = 'Động tác Vươn thở';
      else if (lessonTitle.includes('Tay')) moveName = 'Động tác Tay';
      else if (lessonTitle.includes('Toàn thân')) moveName = 'Động tác Toàn thân';
      else if (lessonTitle.includes('Nhảy')) moveName = 'Động tác Nhảy';
      else if (lessonTitle.includes('Điều hòa')) moveName = 'Động tác Điều hòa';
    }

    return {
      name: moveName,
      category: 'dong_tac',
      targetColumn: 'content',
      lvd: "5 - 7'",
      caption:
        caption ||
        'Tư thế động tác chuẩn xác theo SGK GDTC, biên độ mở rộng theo nhịp đếm, hít thở sâu.',
      technicalCues: [
        'Tư thế chuẩn bị (TTCB) đứng nghiêm, thân người thẳng',
        'Phối hợp tay chân nhịp nhàng, đúng phương hướng và biên độ kỹ thuật',
        'Hít thở sâu nhịp nhàng theo nhịp vận động'
      ],
      commonErrors: [
        'Cúi đầu hoặc cong lưng làm mất thăng bằng',
        'Thực hiện vội vàng chưa mở hết biên độ cánh tay'
      ],
      gvScript:
        '- GV làm mẫu chuẩn xác 2-3 lần kết hợp phân tích kỹ thuật từng nhịp.\n- Cho HS quan sát hình ảnh SGK đính kèm.\n- Hô nhịp dứt khoát và hướng dẫn HS sửa sai tư thế.',
      hsScript:
        '- Đội hình 4 hàng ngang cự ly 1 sải tay so le.\n- Chú ý quan sát động tác mẫu của GV và thực hiện theo nhịp hô.'
    };
  };

  if (!aiClient) {
    return res.json({ success: true, source: 'curated_vision_fallback', analysis: getFallbackAnalysis() });
  }

  try {
    const resolved = extractBase64Data(imageBase64);
    if (!resolved) {
      return res.json({ success: true, source: 'curated_vision_fallback', analysis: getFallbackAnalysis() });
    }

    const imagePart = {
      inlineData: {
        mimeType: resolved.mimeType,
        data: resolved.data,
      },
    };

    const textPart = {
      text: `Bạn là chuyên gia giảng dạy môn Giáo dục Thể chất tiểu học (GDTC) tại Việt Nam theo Chương trình GDPT 2018 (Công văn 2345/BGDĐT).
Khối lớp mục tiêu: Khối ${grade || 1}. Tiết học: "${lessonTitle || 'Bài thể dục phát triển chung'}".
Thông tin ban đầu từ tệp hình ảnh bóc tách:
- Tiêu đề tệp: "${imageTitle || ''}"
- Ghi chú/chú thích: "${caption || ''}"
- Thư mục/nhóm: "${folder || category || ''}"

HÃY QUAN SÁT VÀ ĐỌC KỸ HÌNH TRÊN (bao gồm hình vẽ nhân vật học sinh và các chữ in hoa/thường trên trang sách):
QUY TẮC BẮT BUỘC THEO CÔNG VĂN 2345/BGDĐT:
1. Nếu hình ảnh vẽ 2 học sinh quay mặt vào nhau luyện tập (có chữ "Luyện tập cặp đôi" hoặc "cặp đôi", "đối diện"):
   -> name = "Luyện tập cặp đôi sửa sai cho nhau"
   -> category = "tap_luyen"
   -> targetColumn = "hs" (BẮT BUỘC Cột 4 Hoạt động HS - TUYỆT ĐỐI KHÔNG GÁN VÀO CỘT 1 NỘI DUNG!)
2. Nếu hình ảnh vẽ 4 tổ ở 4 góc sân hoặc nhóm học sinh có tổ trưởng chỉ huy:
   -> name = "Luyện tập theo tổ / nhóm"
   -> category = "tap_luyen"
   -> targetColumn = "hs"
3. Nếu hình ảnh vẽ cả lớp đứng 4 hàng ngang giãn cách:
   -> name = "Luyện tập đồng loạt cả lớp"
   -> category = "tap_luyen"
   -> targetColumn = "hs"
4. Nếu hình ảnh vẽ sơ đồ chạy, thi đấu trò chơi (tiếp sức, kéo co, con sâu, bắt bóng...):
   -> name = Tên trò chơi cụ thể
   -> category = "tro_choi"
   -> targetColumn = "hs"
5. Nếu hình ảnh vẽ học sinh vận dụng vào đời sống (chào cờ nghiêm túc, tập buổi sáng ở nhà, dọn vệ sinh...):
   -> name = "Vận dụng thực tế cuộc sống"
   -> category = "van_dung"
   -> targetColumn = "hs"
6. CHỈ KHI hình vẽ tranh phân thế kỹ thuật chi tiết các nhịp (TTCB, Nhịp 1, 2, 3...) của 1 học sinh thực hiện động tác mới:
   -> name = Tên động tác cụ thể (VD: "Động tác Chân", "Động tác Lườn", "Động tác Vươn thở"...)
   -> category = "dong_tac"
   -> targetColumn = "content" (Cột 1 Nội dung)

Trả về DUY NHẤT chuỗi JSON hợp lệ:
{
  "name": "Tên động tác / Hình ảnh tập luyện / Tên trò chơi",
  "category": "tap_luyen" | "dong_tac" | "tro_choi" | "van_dung",
  "targetColumn": "hs" | "content",
  "lvd": "5 - 7'",
  "caption": "Mô tả ghi chú tự động chuẩn mực sư phạm",
  "technicalCues": ["Yếu lĩnh 1", "Yếu lĩnh 2"],
  "commonErrors": ["Lỗi sai 1", "Lỗi sai 2"],
  "gvScript": "- Kịch bản GV...",
  "hsScript": "- Kịch bản HS..."
}`
    };

    const response = await aiClient.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: { parts: [imagePart, textPart] },
      config: {
        responseMimeType: 'application/json',
      }
    });

    const parsed = JSON.parse(response.text || '{}');

    // Strict pedagogical sanity check & override if needed
    const checkText = `${parsed.name || ''} ${imageTitle || ''} ${caption || ''} ${folder || ''}`.toLowerCase();
    if (
      checkText.includes('cặp đôi') ||
      checkText.includes('cap doi') ||
      checkText.includes('đối diện')
    ) {
      parsed.category = 'tap_luyen';
      parsed.targetColumn = 'hs';
      if (!parsed.name || parsed.name.includes('Động tác')) {
        parsed.name = 'Luyện tập cặp đôi sửa sai cho nhau';
      }
    } else if (
      checkText.includes('đồng loạt') ||
      checkText.includes('tổ nhóm') ||
      checkText.includes('theo tổ')
    ) {
      parsed.category = 'tap_luyen';
      parsed.targetColumn = 'hs';
    } else if (
      checkText.includes('trò chơi') ||
      checkText.includes('tiếp sức') ||
      checkText.includes('kéo co')
    ) {
      parsed.category = 'tro_choi';
      parsed.targetColumn = 'hs';
    } else if (
      checkText.includes('vận dụng') ||
      checkText.includes('chào cờ') ||
      checkText.includes('thể dục sáng')
    ) {
      parsed.category = 'van_dung';
      parsed.targetColumn = 'hs';
    }

    return res.json({
      success: true,
      source: 'gemini-3.8-flash-vision',
      analysis: parsed
    });
  } catch (_error: any) {
    return res.json({
      success: true,
      source: 'fallback-heuristics',
      analysis: getFallbackAnalysis()
    });
  }
});

// API: AI Sinh Sơ Đồ Đội Hình GDTC chuẩn sư phạm GDPT 2018
app.post('/api/ai/generate-formation', async (req: Request, res: Response) => {
  const { title, description, prompt, phase } = req.body;
  const userPrompt = (prompt || title || description || 'Sơ đồ đội hình tập luyện GDTC').trim();
  const lowerPrompt = userPrompt.toLowerCase();

  const escXml = (str: string) =>
    (str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');

  // Smart heuristic SVG synthesizer
  const synthesizeHeuristicFormation = () => {
    let name = userPrompt;
    let desc = 'Sơ đồ đội hình chuyên biệt tạo bởi AI hỗ trợ giáo viên tổ chức tiết học GDTC an toàn, hiệu quả.';
    let detectedPhase = phase || 'tro_choi';
    let content = '';

    if (
      lowerPrompt.includes('lộn cầu vồng') ||
      lowerPrompt.includes('kéo cưa') ||
      lowerPrompt.includes('dung dăng') ||
      lowerPrompt.includes('chi chi chành') ||
      lowerPrompt.includes('oẳn tù tì') ||
      lowerPrompt.includes('cặp đôi') ||
      lowerPrompt.includes('nắm tay') ||
      lowerPrompt.includes('đối diện')
    ) {
      name = `Sơ đồ: Đội hình cặp đôi / vòng tròn (${userPrompt})`;
      desc = 'Học sinh đứng thành cặp đôi đối diện nhau theo vòng tròn lớn (hoặc 2 hàng ngang đối diện), cự ly an toàn 1 sải tay, dễ xếp nhanh trên sân.';
      detectedPhase = phase || 'tro_choi';
      content = `
        <polygon points="160,30 152,45 168,45" fill="#dc2626"/>
        <text x="160" y="55" font-family="sans-serif" font-size="9" font-weight="bold" fill="#dc2626" text-anchor="middle">GV Điều Hành</text>
        <circle cx="160" cy="126" r="56" fill="none" stroke="#94a3b8" stroke-width="1.5" stroke-dasharray="4,4"/>
        <!-- 6 cặp đôi đối diện nhau trên vòng tròn -->
        <g>
          <circle cx="152" cy="70" r="4.5" fill="#2563eb"/><circle cx="168" cy="70" r="4.5" fill="#16a34a"/><line x1="156" y1="70" x2="164" y2="70" stroke="#f59e0b" stroke-width="1.8"/>
          <circle cx="204" cy="96" r="4.5" fill="#2563eb"/><circle cx="212" cy="110" r="4.5" fill="#16a34a"/><line x1="206" y1="100" x2="210" y2="106" stroke="#f59e0b" stroke-width="1.8"/>
          <circle cx="204" cy="156" r="4.5" fill="#2563eb"/><circle cx="212" cy="142" r="4.5" fill="#16a34a"/><line x1="206" y1="152" x2="210" y2="146" stroke="#f59e0b" stroke-width="1.8"/>
          <circle cx="152" cy="182" r="4.5" fill="#2563eb"/><circle cx="168" cy="182" r="4.5" fill="#16a34a"/><line x1="156" y1="182" x2="164" y2="182" stroke="#f59e0b" stroke-width="1.8"/>
          <circle cx="116" cy="156" r="4.5" fill="#2563eb"/><circle cx="108" cy="142" r="4.5" fill="#16a34a"/><line x1="114" y1="152" x2="110" y2="146" stroke="#f59e0b" stroke-width="1.8"/>
          <circle cx="116" cy="96" r="4.5" fill="#2563eb"/><circle cx="108" cy="110" r="4.5" fill="#16a34a"/><line x1="114" y1="100" x2="110" y2="106" stroke="#f59e0b" stroke-width="1.8"/>
        </g>
        <text x="160" y="203" font-family="sans-serif" font-size="9" font-weight="bold" fill="#0369a1" text-anchor="middle">
          Đội hình cặp đôi đối diện theo vòng tròn lớn · Quen thuộc, dễ tổ chức ngay trên sân
        </text>
      `;
    } else if (
      lowerPrompt.includes('chướng ngại vật') ||
      lowerPrompt.includes('gấp khúc') ||
      lowerPrompt.includes('vật cản') ||
      lowerPrompt.includes('zic zac') ||
      lowerPrompt.includes('dích dắc') ||
      lowerPrompt.includes('luồn cọc') ||
      lowerPrompt.includes('qua cọc')
    ) {
      name = `Sơ đồ: 4 hàng dọc vượt chướng ngại vật (${userPrompt})`;
      desc = '4 hàng dọc quen thuộc đứng sau vạch XP, lần lượt di chuyển theo đường gấp khúc vượt chướng ngại vật tới vạch Đích rồi vòng về cuối hàng.';
      detectedPhase = phase || 'dong_loat';
      content = `
        <polygon points="160,30 152,44 168,44" fill="#dc2626"/>
        <text x="160" y="54" font-family="sans-serif" font-size="9" font-weight="bold" fill="#dc2626" text-anchor="middle">GV Quan Sát &amp; Điều Hành</text>
        
        <!-- Vạch xuất phát & Đích -->
        <line x1="70" y1="68" x2="70" y2="188" stroke="#dc2626" stroke-width="2.2"/>
        <text x="70" y="63" font-family="sans-serif" font-size="8.5" font-weight="bold" fill="#dc2626" text-anchor="middle">XP</text>
        <line x1="275" y1="68" x2="275" y2="188" stroke="#16a34a" stroke-width="2.2"/>
        <text x="275" y="63" font-family="sans-serif" font-size="8.5" font-weight="bold" fill="#15803d" text-anchor="middle">ĐÍCH</text>
        
        <!-- 4 hàng dọc + chướng ngại vật gấp khúc -->
        <g>
          <circle cx="28" cy="84" r="4" fill="#1e293b"/><circle cx="42" cy="84" r="4" fill="#1e293b"/><circle cx="56" cy="84" r="4.5" fill="#2563eb"/>
          <path d="M 74 84 L 130 74 L 195 92 L 268 84" fill="none" stroke="#2563eb" stroke-width="1.6" stroke-dasharray="4,2" marker-end="url(#arrow)"/>
          <polygon points="130,68 125,80 135,80" fill="#ea580c"/><polygon points="195,86 190,98 200,98" fill="#ea580c"/>

          <circle cx="28" cy="114" r="4" fill="#1e293b"/><circle cx="42" cy="114" r="4" fill="#1e293b"/><circle cx="56" cy="114" r="4.5" fill="#16a34a"/>
          <path d="M 74 114 L 130 104 L 195 122 L 268 114" fill="none" stroke="#16a34a" stroke-width="1.6" stroke-dasharray="4,2" marker-end="url(#arrow-green)"/>
          <polygon points="130,98 125,110 135,110" fill="#ea580c"/><polygon points="195,116 190,128 200,128" fill="#ea580c"/>

          <circle cx="28" cy="144" r="4" fill="#1e293b"/><circle cx="42" cy="144" r="4" fill="#1e293b"/><circle cx="56" cy="144" r="4.5" fill="#9333ea"/>
          <path d="M 74 144 L 130 134 L 195 152 L 268 144" fill="none" stroke="#2563eb" stroke-width="1.6" stroke-dasharray="4,2" marker-end="url(#arrow)"/>
          <polygon points="130,128 125,140 135,140" fill="#ea580c"/><polygon points="195,146 190,158 200,158" fill="#ea580c"/>

          <circle cx="28" cy="174" r="4" fill="#1e293b"/><circle cx="42" cy="174" r="4" fill="#1e293b"/><circle cx="56" cy="174" r="4.5" fill="#e11d48"/>
          <path d="M 74 174 L 130 164 L 195 182 L 268 174" fill="none" stroke="#16a34a" stroke-width="1.6" stroke-dasharray="4,2" marker-end="url(#arrow-green)"/>
          <polygon points="130,158 125,170 135,170" fill="#ea580c"/><polygon points="195,176 190,188 200,188" fill="#ea580c"/>
        </g>
        <text x="160" y="203" font-family="sans-serif" font-size="9" font-weight="bold" fill="#0369a1" text-anchor="middle">
          4 hàng dọc sau vạch XP · Vượt chướng ngại vật trên đường gấp khúc tới Đích
        </text>
      `;
    } else if (lowerPrompt.includes('tiếp sức') || lowerPrompt.includes('chuyền gậy') || lowerPrompt.includes('chạy nhanh')) {
      name = `Sơ đồ: Chạy tiếp sức theo làn (${userPrompt})`;
      desc = '4 hàng dọc sau vạch XP, cự ly 10-15m có cọc tiêu mốc quay đầu, vòng qua cọc về trao tín hiệu tiếp sức.';
      detectedPhase = 'tro_choi';
      content = `
        <polygon points="160,30 152,45 168,45" fill="#dc2626"/>
        <text x="160" y="55" font-family="sans-serif" font-size="9.5" font-weight="bold" fill="#dc2626" text-anchor="middle">GV Trọng Tài</text>
        
        <line x1="65" y1="75" x2="65" y2="185" stroke="#dc2626" stroke-width="2"/>
        <text x="65" y="70" font-family="sans-serif" font-size="8.5" font-weight="bold" fill="#dc2626" text-anchor="middle">Vạch XP</text>
        
        <!-- 4 Làn -->
        <g>
          <line x1="65" y1="90" x2="260" y2="90" stroke="#cbd5e1" stroke-dasharray="4,3"/>
          <line x1="65" y1="120" x2="260" y2="120" stroke="#cbd5e1" stroke-dasharray="4,3"/>
          <line x1="65" y1="150" x2="260" y2="150" stroke="#cbd5e1" stroke-dasharray="4,3"/>
          <line x1="65" y1="180" x2="260" y2="180" stroke="#cbd5e1" stroke-dasharray="4,3"/>
          
          <circle cx="32" cy="90" r="4" fill="#1e293b"/><circle cx="48" cy="90" r="4" fill="#1e293b"/>
          <circle cx="32" cy="120" r="4" fill="#1e293b"/><circle cx="48" cy="120" r="4" fill="#1e293b"/>
          <circle cx="32" cy="150" r="4" fill="#1e293b"/><circle cx="48" cy="150" r="4" fill="#1e293b"/>
          <circle cx="32" cy="180" r="4" fill="#1e293b"/><circle cx="48" cy="180" r="4" fill="#1e293b"/>

          <!-- Cọc mốc -->
          <polygon points="260,82 254,98 266,98" fill="#ea580c"/>
          <polygon points="260,112 254,128 266,128" fill="#ea580c"/>
          <polygon points="260,142 254,158 266,158" fill="#ea580c"/>
          <polygon points="260,172 254,188 266,188" fill="#ea580c"/>
          
          <!-- Vận động viên chạy -->
          <circle cx="130" cy="90" r="5" fill="#2563eb"/>
          <circle cx="160" cy="120" r="5" fill="#16a34a"/>
          <circle cx="110" cy="150" r="5" fill="#9333ea"/>
          <circle cx="150" cy="180" r="5" fill="#e11d48"/>
        </g>
        <text x="160" y="202" font-family="sans-serif" font-size="9" font-weight="bold" fill="#334155" text-anchor="middle">
          4 hàng dọc tiếp sức · Vòng qua cọc mốc quay về chạm tay bạn kế tiếp
        </text>
      `;
    } else if (lowerPrompt.includes('ném bóng') || lowerPrompt.includes('vào rổ') || lowerPrompt.includes('trúng đích')) {
      name = `Sơ đồ: Ném bóng trúng đích (${userPrompt})`;
      desc = 'Học sinh xếp hàng dọc sau vạch giới hạn 3-4m, lần lượt ngắm chuẩn ném bóng vào rổ / vòng tròn đích.';
      detectedPhase = 'tro_choi';
      content = `
        <polygon points="160,30 152,45 168,45" fill="#dc2626"/>
        <text x="160" y="55" font-family="sans-serif" font-size="9.5" font-weight="bold" fill="#dc2626" text-anchor="middle">GV Trực Quan</text>
        
        <line x1="80" y1="75" x2="80" y2="185" stroke="#dc2626" stroke-width="2"/>
        <text x="80" y="70" font-family="sans-serif" font-size="8.5" font-weight="bold" fill="#dc2626" text-anchor="middle">Vạch Ném (3-4m)</text>
        
        <circle cx="250" cy="100" r="14" fill="#fef3c7" stroke="#d97706" stroke-width="2.5"/>
        <circle cx="250" cy="140" r="14" fill="#fef3c7" stroke="#d97706" stroke-width="2.5"/>
        <circle cx="250" cy="175" r="14" fill="#fef3c7" stroke="#d97706" stroke-width="2.5"/>
        
        <path d="M 85 100 Q 170 70 240 98" fill="none" stroke="#ea580c" stroke-width="2" stroke-dasharray="4,3" marker-end="url(#arrow-orange)"/>
        <path d="M 85 140 Q 170 120 240 140" fill="none" stroke="#ea580c" stroke-width="2" stroke-dasharray="4,3" marker-end="url(#arrow-orange)"/>
        <path d="M 85 175 Q 170 155 240 175" fill="none" stroke="#ea580c" stroke-width="2" stroke-dasharray="4,3" marker-end="url(#arrow-orange)"/>
        
        <circle cx="70" cy="100" r="5" fill="#2563eb"/><circle cx="75" cy="95" r="2.5" fill="#ea580c"/>
        <circle cx="70" cy="140" r="5" fill="#16a34a"/><circle cx="75" cy="135" r="2.5" fill="#ea580c"/>
        <circle cx="70" cy="175" r="5" fill="#9333ea"/><circle cx="75" cy="170" r="2.5" fill="#ea580c"/>
        
        <text x="160" y="202" font-family="sans-serif" font-size="9" font-weight="bold" fill="#334155" text-anchor="middle">
          Đội hình hàng dọc ném bóng trúng đích theo tổ · Tính điểm bóng lọt rổ
        </text>
      `;
    } else if (lowerPrompt.includes('vòng tròn') || lowerPrompt.includes('vòng quanh') || lowerPrompt.includes('kết bạn') || lowerPrompt.includes('mèo đuổi')) {
      name = `Sơ đồ: Đội hình vòng tròn (${userPrompt})`;
      desc = 'Học sinh dàn đều theo hình vòng tròn lớn quen thuộc, cự ly giãn cách 1 cánh tay, GV ở tâm hoặc ngoài vòng điều hành.';
      detectedPhase = phase || 'tro_choi';
      content = `
        <circle cx="160" cy="120" r="52" fill="none" stroke="#94a3b8" stroke-width="1.8" stroke-dasharray="5,4"/>
        <polygon points="160,110 152,125 168,125" fill="#dc2626"/>
        <text x="160" y="137" font-family="sans-serif" font-size="9" font-weight="bold" fill="#dc2626" text-anchor="middle">GV</text>
        <g fill="#0284c7">
          <circle cx="160" cy="68" r="5"/><circle cx="186" cy="75" r="5"/><circle cx="206" cy="95" r="5"/><circle cx="212" cy="120" r="5"/>
          <circle cx="206" cy="145" r="5"/><circle cx="186" cy="165" r="5"/><circle cx="160" cy="172" r="5"/><circle cx="134" cy="165" r="5"/>
          <circle cx="114" cy="145" r="5"/><circle cx="108" cy="120" r="5"/><circle cx="114" cy="95" r="5"/><circle cx="134" cy="75" r="5"/>
        </g>
        <path d="M 175 66 A 55 55 0 0 1 214 110" fill="none" stroke="#2563eb" stroke-width="1.8" marker-end="url(#arrow)"/>
        <text x="160" y="202" font-family="sans-serif" font-size="9.5" font-weight="bold" fill="#0369a1" text-anchor="middle">
          Đội hình vòng tròn giãn cách 1 sải tay · GV ở tâm điều hành
        </text>
      `;
    } else {
      // Standard familiar 4 horizontal staggered rows (1 sải tay)
      name = `Sơ đồ: 4 hàng ngang giãn cách so le (${userPrompt})`;
      desc = 'Đội hình 4 hàng ngang cơ bản giãn cách so le 1 sải tay, GV đứng phía trước làm mẫu và bao quát cả lớp.';
      detectedPhase = phase || 'dong_loat';
      content = `
        <polygon points="160,32 150,48 170,48" fill="#dc2626"/>
        <text x="160" y="59" font-family="sans-serif" font-size="9.5" font-weight="bold" fill="#dc2626" text-anchor="middle">GV Làm Mẫu &amp; Điều Hành</text>
        
        <g fill="#0284c7">
          <circle cx="60" cy="84" r="5"/><circle cx="100" cy="84" r="5"/><circle cx="140" cy="84" r="5"/><circle cx="180" cy="84" r="5"/><circle cx="220" cy="84" r="5"/><circle cx="260" cy="84" r="5"/>
          <circle cx="80" cy="114" r="5"/><circle cx="120" cy="114" r="5"/><circle cx="160" cy="114" r="5"/><circle cx="200" cy="114" r="5"/><circle cx="240" cy="114" r="5"/>
          <circle cx="60" cy="144" r="5"/><circle cx="100" cy="144" r="5"/><circle cx="140" cy="144" r="5"/><circle cx="180" cy="144" r="5"/><circle cx="220" cy="144" r="5"/><circle cx="260" cy="144" r="5"/>
          <circle cx="80" cy="174" r="5"/><circle cx="120" cy="174" r="5"/><circle cx="160" cy="174" r="5"/><circle cx="200" cy="174" r="5"/><circle cx="240" cy="174" r="5"/>
        </g>
        <text x="160" y="202" font-family="sans-serif" font-size="9" font-weight="bold" fill="#334155" text-anchor="middle">
          4 hàng ngang giãn cách so le 1 sải tay · Chuẩn thực tế sân trường
        </text>
      `;
    }

    const fullSvg = `
      <svg xmlns="http://www.w3.org/2000/svg" width="320" height="215" viewBox="0 0 320 215">
        <defs>
          <marker id="arrow" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 0 L 10 5 L 0 10 z" fill="#2563eb"/>
          </marker>
          <marker id="arrow-green" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 0 L 10 5 L 0 10 z" fill="#15803d"/>
          </marker>
          <marker id="arrow-orange" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 0 L 10 5 L 0 10 z" fill="#ea580c"/>
          </marker>
          <filter id="shadow" x="-10%" y="-10%" width="120%" height="120%">
            <feDropShadow dx="0" dy="1.5" stdDeviation="1.5" flood-color="#000000" flood-opacity="0.2"/>
          </filter>
        </defs>
        <rect width="320" height="215" rx="10" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.5"/>
        <rect x="0" y="0" width="320" height="26" rx="9" fill="#f8fafc"/>
        <line x1="0" y1="26" x2="320" y2="26" stroke="#e2e8f0" stroke-width="1"/>
        <text x="12" y="18" font-family="sans-serif" font-size="10.5" font-weight="bold" fill="#1e293b">${escXml(name)}</text>
        <text x="308" y="18" font-family="sans-serif" font-size="8.5" font-weight="600" fill="#64748b" text-anchor="end">AI THIẾT KẾ</text>
        <g filter="url(#shadow)">
          ${content}
        </g>
      </svg>
    `.trim();

    return {
      name,
      description: desc,
      phase: detectedPhase,
      svgDataUrl: `data:image/svg+xml;utf8,${encodeURIComponent(fullSvg)}`
    };
  };

  // If Gemini client is available, try prompt expansion or SVG structure
  if (aiClient) {
    try {
      const aiPromptMsg = `Bạn là chuyên gia sư phạm Giáo dục Thể chất tiểu học (GDTC) tại Việt Nam theo Chương trình GDPT 2018.
Yêu cầu: Thiết kế sơ đồ đội hình tập luyện hoặc trò chơi vận động dựa trên mô tả sau:
"${userPrompt}"

NGUYÊN TẮC THỰC TẾ SÂN TRƯỜNG BẮT BUỘC:
- CHỈ sử dụng các đội hình cơ bản quen thuộc học sinh tiểu học đã biết xếp nhanh (4 hàng ngang tập trung, 4 hàng ngang giãn cách so le 1 sải tay, 4 hàng dọc sau vạch XP → chướng ngại vật/đích, 2 hàng ngang đối diện cặp đôi, vòng tròn lớn, chữ U, 4 tổ ở 4 khu vực sân).
- TUYỆT ĐỐI KHÔNG tự sáng chế đội hình lạ khó áp dụng trên sân (CẤM hình chữ V mở, CẤM hình quạt lệch, CẤM bán nguyệt 2-3 lớp, CẤM 2 vòng đồng tâm).

Hãy trả về duy nhất chuỗi JSON hợp lệ theo format:
{
  "name": "Tên sơ đồ ngắn gọn chuẩn sư phạm (VD: Sơ đồ 4 hàng dọc vượt chướng ngại vật)",
  "description": "Mô tả cự ly, vị trí đứng của GV và học sinh, các lưu ý an toàn (khoảng 1-2 câu).",
  "phase": "khoi_dong | tap_mau | dong_loat | to_nhom | cap_doi | thi_dua | tro_choi | hoi_tinh"
}`;

      const aiResponse = await aiClient.models.generateContent({
        model: 'gemini-3.8-flash',
        contents: aiPromptMsg,
        config: {
          responseMimeType: 'application/json',
        }
      });

      const parsed = JSON.parse(aiResponse.text || '{}');
      const heuristic = synthesizeHeuristicFormation();
      return res.json({
        success: true,
        source: 'gemini-3.8-flash',
        name: parsed.name || heuristic.name,
        description: parsed.description || heuristic.description,
        phase: parsed.phase || heuristic.phase,
        svgDataUrl: heuristic.svgDataUrl
      });
    } catch (err: any) {
      console.warn('Gemini formation error, falling back to heuristic:', err?.message);
    }
  }

  // Instant heuristic fallback
  const result = synthesizeHeuristicFormation();
  return res.json({
    success: true,
    source: 'heuristic',
    ...result
  });
});

// API: Phân tích ảnh (Động tác SGK Cột Nội dung hoặc Ảnh Trò chơi) -> sinh danh sách đối tượng Studio (FormationElement[]) chuẩn đội hình thực tế sân trường
app.post('/api/ai/game-image-to-diagram', async (req: Request, res: Response) => {
  const {
    imageBase64 = '',
    gameTitle = '',
    caption = '',
    grade = 1,
    rowContent = '',
    lessonTitle = '',
    phaseHint = ''
  } = req.body || {};

  const ALLOWED_TYPES = new Set([
    'hs',
    'gv',
    'cs',
    'tt',
    'shape_rect',
    'shape_circle',
    'line_solid',
    'line_dashed',
    'arrow_straight',
    'arrow_curved',
    'ball',
    'marker',
    'cone',
    'hoop',
    'stick',
    'flag',
    'text',
    'sgk_board',
    'grid_box',
    'parallel_lines',
    'foot_left',
    'foot_right',
    'feet_pair',
    'hand_left',
    'hand_right',
    'hands_pair',
    'mat',
    'hurdle',
    'goal_gate',
    'zigzag_path',
    'jump_arc',
    'star_target',
    'mini_square',
    'mini_triangle'
  ]);

  const clamp = (val: number, min: number, max: number) => Math.max(min, Math.min(max, Math.round(val)));

  const sanitizeElements = (rawElements: any[]): any[] => {
    if (!Array.isArray(rawElements)) return [];
    const cleaned: any[] = [];
    rawElements.slice(0, 70).forEach((el, idx) => {
      if (!el || typeof el !== 'object') return;
      const type = ALLOWED_TYPES.has(el.type) ? el.type : 'hs';
      const item: any = {
        id: typeof el.id === 'string' && el.id.trim() ? el.id.trim() : `ref_${type}_${idx}_${Date.now()}`,
        type,
        x: clamp(Number(el.x) || 320, 30, 610),
        y: clamp(Number(el.y) || 220, 68, 405),
        color: typeof el.color === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(el.color) ? el.color : '#2563eb'
      };
      if (el.label !== undefined && el.label !== null) item.label = String(el.label).slice(0, 60);
      if (el.radius !== undefined) item.radius = clamp(Number(el.radius) || 12, 6, 150);
      if (el.width !== undefined) item.width = clamp(Number(el.width) || 120, 20, 560);
      if (el.height !== undefined) item.height = clamp(Number(el.height) || 70, 6, 320);
      if (el.fontSize !== undefined) item.fontSize = clamp(Number(el.fontSize) || 12, 9, 22);
      if (el.rotation !== undefined) item.rotation = clamp(Number(el.rotation) || 0, 0, 359);
      if (typeof el.groupId === 'string' && el.groupId.trim()) item.groupId = el.groupId.trim().slice(0, 60);
      if (el.scale !== undefined) {
        const s = Number(el.scale);
        if (Number.isFinite(s)) item.scale = Math.max(0.4, Math.min(2.2, Number(s.toFixed(2))));
      }
      if (el.flipX === true) item.flipX = true;
      if (el.flipY === true) item.flipY = true;
      if (type === 'grid_box') {
        item.rows = clamp(Number(el.rows) || 3, 1, 8);
        item.cols = clamp(Number(el.cols) || 3, 1, 8);
        item.cellSize = clamp(Number(el.cellSize) || 36, 12, 72);
        if (el.cellMode === 'numbers' || el.cellMode === 'hand_foot' || el.cellMode === 'empty') {
          item.cellMode = el.cellMode;
        }
      }
      if (type === 'parallel_lines') {
        item.orientation = el.orientation === 'vertical' ? 'vertical' : 'horizontal';
        item.lineCount = clamp(Number(el.lineCount) || 4, 2, 12);
        item.lineSpacing = clamp(Number(el.lineSpacing) || 32, 6, 90);
        item.lineLength = clamp(Number(el.lineLength) || 220, 24, 520);
        item.lineStyle = el.lineStyle === 'dashed' ? 'dashed' : 'solid';
      }
      if (type === 'line_solid' || type === 'line_dashed' || type === 'arrow_straight' || type === 'arrow_curved') {
        item.endX = clamp(Number(el.endX) || item.x + 100, 30, 610);
        item.endY = clamp(Number(el.endY) || item.y, 68, 405);
      }
      cleaned.push(item);
    });
    return cleaned;
  };

  const synthesizeGameElementsFromMeta = (
    rawTitle: string,
    rawCaption: string,
    gradeVal: number,
    rawRowContext = ''
  ) => {
    const cleanTitle = (rawTitle || 'Đội hình tập luyện').replace(/\s*-\s*SGK.*$/i, '').trim();
    const corpus = `${rawTitle} ${rawCaption} ${rawRowContext}`.toLowerCase();
    const gNum = Number(gradeVal) || 1;
    const baseGv = { id: 'gv_main', type: 'gv', x: 320, y: 82, color: '#dc2626', label: 'GV Điều Hành' };

    // -1. Trò chơi dân gian cặp đôi / nắm tay vòng tròn (Lộn cầu vồng, Kéo cưa lừa xẻ, Chi chi chành chành, Dung dăng dung dẻ, Oẳn tù tì, Cặp đôi)
    if (
      corpus.includes('lộn cầu vồng') ||
      corpus.includes('kéo cưa') ||
      corpus.includes('chi chi chành') ||
      corpus.includes('tập tầm vông') ||
      corpus.includes('oẳn tù tì') ||
      corpus.includes('cặp đôi') ||
      corpus.includes('nắm tay') ||
      corpus.includes('dung dăng')
    ) {
      const elements: any[] = [
        { id: 'gv_main', type: 'gv', x: 320, y: 238, color: '#dc2626', label: 'GV Điều Hành' },
        { id: 'circle_main', type: 'shape_circle', x: 320, y: 238, radius: 118, color: '#0284c7', label: 'Vòng tròn cặp đôi' }
      ];
      const pairCount = 6;
      for (let i = 0; i < pairCount; i++) {
        const ang = (i * 2 * Math.PI) / pairCount - Math.PI / 2;
        const cx = 320 + 116 * Math.cos(ang);
        const cy = 238 + 94 * Math.sin(ang);
        const tx = -Math.sin(ang);
        const ty = Math.cos(ang);
        const p1x = Math.round(cx - tx * 14);
        const p1y = Math.round(cy - ty * 14);
        const p2x = Math.round(cx + tx * 14);
        const p2y = Math.round(cy + ty * 14);
        elements.push({ id: `pair_${i}_a`, type: 'hs', x: p1x, y: p1y, color: '#2563eb', radius: 10 });
        elements.push({ id: `pair_${i}_b`, type: 'hs', x: p2x, y: p2y, color: '#16a34a', radius: 10 });
        elements.push({ id: `pair_link_${i}`, type: 'line_solid', x: p1x, y: p1y, endX: p2x, endY: p2y, color: '#f59e0b' });
      }
      elements.push({
        id: 'txt_pair_circle',
        type: 'text',
        x: 320,
        y: 392,
        color: '#475569',
        label: 'Học sinh đứng từng cặp đôi đối diện theo vòng tròn lớn · Nắm tay đọc đồng dao & phối hợp nhịp nhàng',
        fontSize: 11.5
      });
      return {
        name: `Sơ đồ Đội hình Cặp đôi Vòng tròn: ${cleanTitle} (Khối ${gNum})`,
        subtitle: '6 cặp đôi đối diện theo vòng tròn lớn · GV đứng ở tâm điều hành',
        description: 'Học sinh bắt cặp đứng đối diện nhau theo vòng tròn lớn (đội hình quen thuộc), cự ly an toàn 1 sải tay, nắm tay phối hợp theo nhịp đồng dao.',
        phase: rawRowContext.toLowerCase().includes('khởi động') ? 'khoi_dong' : 'tro_choi',
        elements
      };
    }

    // 0. Chân tay khéo khỏe / Ô vuông 3x3
    if (corpus.includes('chân tay') || corpus.includes('khéo khỏe') || corpus.includes('3x3') || corpus.includes('3×3')) {
      return {
        name: `Sơ đồ Trò chơi: ${cleanTitle} (Khối ${gNum})`,
        subtitle: 'Lưới ô 3×3 · Đặt đúng bàn tay & bàn chân',
        description: '2 đội xếp hàng sau vạch xuất phát, di chuyển qua lưới ô vuông 3×3 đặt đúng bàn tay và bàn chân theo ký hiệu.',
        phase: 'tro_choi',
        elements: [
          baseGv,
          { id: 'xp_ct', type: 'line_solid', x: 140, y: 120, endX: 140, endY: 365, color: '#dc2626', label: 'Vạch XP' },
          { id: 'lane_ct', type: 'parallel_lines', x: 345, y: 245, orientation: 'horizontal', lineCount: 3, lineSpacing: 115, lineLength: 380, lineStyle: 'dashed', color: '#94a3b8' },
          { id: 'd1_1', type: 'hs', x: 75, y: 185, color: '#2563eb', label: '1' },
          { id: 'd1_2', type: 'hs', x: 105, y: 185, color: '#2563eb', label: '2' },
          { id: 'grid_1', type: 'grid_box', x: 265, y: 185, rows: 3, cols: 3, cellSize: 32, cellMode: 'hand_foot', color: '#2563eb', label: 'Ô 3×3 (Đội 1)' },
          { id: 'arr_1', type: 'jump_arc', x: 395, y: 185, width: 95, height: 32, color: '#ea580c', label: 'Bật nhảy' },
          { id: 'hand_1', type: 'hands_pair', x: 472, y: 185, radius: 13, color: '#ea580c' },
          { id: 'flag_1', type: 'flag', x: 545, y: 185, color: '#2563eb', label: 'Đích 1' },
          { id: 'd2_1', type: 'hs', x: 75, y: 305, color: '#16a34a', label: '1' },
          { id: 'd2_2', type: 'hs', x: 105, y: 305, color: '#16a34a', label: '2' },
          { id: 'grid_2', type: 'grid_box', x: 265, y: 305, rows: 3, cols: 3, cellSize: 32, cellMode: 'hand_foot', color: '#16a34a', label: 'Ô 3×3 (Đội 2)' },
          { id: 'arr_2', type: 'jump_arc', x: 395, y: 305, width: 95, height: 32, color: '#ea580c', label: 'Bật nhảy' },
          { id: 'feet_2', type: 'feet_pair', x: 472, y: 305, radius: 13, color: '#16a34a' },
          { id: 'flag_2', type: 'flag', x: 545, y: 305, color: '#16a34a', label: 'Đích 2' },
          { id: 'txt_ct', type: 'text', x: 320, y: 400, color: '#475569', label: 'Đặt đúng bàn tay/bàn chân vào từng ô 3×3, chạm đích chạy về tiếp sức', fontSize: 11 }
        ]
      };
    }

    // 1. Mèo đuổi chuột / Vòng tròn làm hang
    if (corpus.includes('mèo đuổi chuột') || (corpus.includes('mèo') && corpus.includes('chuột'))) {
      const circlePts = Array.from({ length: 12 }, (_, i) => {
        const ang = (i * 2 * Math.PI) / 12;
        return {
          id: `ring_hs_${i}`,
          type: 'hs',
          x: Math.round(320 + 115 * Math.cos(ang)),
          y: Math.round(238 + 95 * Math.sin(ang)),
          color: '#0284c7',
          radius: 11
        };
      });
      return {
        name: `Sơ đồ Trò chơi: ${cleanTitle} (Khối ${gNum})`,
        subtitle: 'Vòng tròn giơ tay làm hang · Mèo đuổi Chuột',
        description: 'HS nắm tay xếp vòng tròn giơ cao làm hang, Mèo và Chuột luồn lách qua các hang theo hiệu lệnh GV.',
        phase: 'tro_choi',
        elements: [
          baseGv,
          { id: 'ring_area', type: 'shape_circle', x: 320, y: 238, radius: 115, color: '#0284c7', label: 'Vòng tròn làm hang' },
          ...circlePts,
          { id: 'mouse', type: 'hs', x: 320, y: 238, radius: 13, color: '#16a34a', label: 'Chuột' },
          { id: 'cat', type: 'hs', x: 145, y: 185, radius: 13, color: '#ea580c', label: 'Mèo' },
          { id: 'chase_arrow', type: 'arrow_curved', x: 162, y: 190, endX: 300, endY: 232, color: '#ea580c', label: 'Đuổi bắt' },
          { id: 'txt_note', type: 'text', x: 320, y: 392, color: '#475569', label: 'Cả lớp đọc vè/vỗ tay · Đổi vai Mèo & Chuột sau mỗi lượt', fontSize: 11.5 }
        ]
      };
    }

    // 2. Chui qua hầm / Chui qua cổng
    if (corpus.includes('chui qua hầm') || corpus.includes('qua hầm') || corpus.includes('qua cổng')) {
      const elements: any[] = [
        baseGv,
        { id: 'xp_line', type: 'line_solid', x: 105, y: 125, endX: 105, endY: 355, color: '#dc2626', label: 'Vạch XP' },
        { id: 'dich_flag_1', type: 'flag', x: 545, y: 165, color: '#16a34a', label: 'Cờ 1' },
        { id: 'dich_flag_2', type: 'flag', x: 545, y: 285, color: '#16a34a', label: 'Cờ 2' }
      ];
      // 2 đường hầm (hàng đôi giơ tay tạo hầm)
      [165, 285].forEach((laneY, lIdx) => {
        for (let k = 0; k < 5; k++) {
          const hx = 195 + k * 65;
          elements.push({ id: `tunnel_top_${lIdx}_${k}`, type: 'hs', x: hx, y: laneY - 22, color: '#2563eb', radius: 10 });
          elements.push({ id: `tunnel_bot_${lIdx}_${k}`, type: 'hs', x: hx, y: laneY + 22, color: '#0284c7', radius: 10 });
        }
        elements.push({ id: `runner_${lIdx}`, type: 'hs', x: 132, y: laneY, color: '#ea580c', radius: 11, label: 'Chui' });
        elements.push({ id: `arrow_${lIdx}`, type: 'arrow_straight', x: 148, y: laneY, endX: 525, endY: laneY, color: '#16a34a' });
        elements.push({ id: `wait_${lIdx}_1`, type: 'hs', x: 75, y: laneY, color: '#1e293b', radius: 10 });
        elements.push({ id: `wait_${lIdx}_2`, type: 'hs', x: 48, y: laneY, color: '#1e293b', radius: 10 });
      });
      elements.push({ id: 'txt_ham', type: 'text', x: 320, y: 392, color: '#475569', label: 'Hai hàng nắm tay giơ cao tạo đường hầm · Chui khéo léo qua hầm về cờ đích', fontSize: 11.5 });
      return {
        name: `Sơ đồ Trò chơi: ${cleanTitle} (Khối ${gNum})`,
        subtitle: '2 đường hầm song song · Khéo léo & nhanh nhẹn',
        description: 'Các bạn xếp 2 hàng nắm tay giơ cao tạo thành hầm, lần lượt từng bạn cúi chui khéo léo qua hầm về đích.',
        phase: 'tro_choi',
        elements
      };
    }

    // 3. Kéo co / Ai kéo khỏe hơn
    if (corpus.includes('kéo co') || corpus.includes('kéo khỏe') || corpus.includes('kéo khoẻ')) {
      const elements: any[] = [
        baseGv,
        { id: 'center_circle', type: 'shape_circle', x: 320, y: 235, radius: 34, color: '#dc2626', label: 'Vùng tâm' },
        { id: 'line_left', type: 'line_dashed', x: 255, y: 145, endX: 255, endY: 330, color: '#2563eb', label: 'Giới hạn A' },
        { id: 'line_mid', type: 'line_solid', x: 320, y: 135, endX: 320, endY: 340, color: '#dc2626', label: 'Vạch Giữa' },
        { id: 'line_right', type: 'line_dashed', x: 385, y: 145, endX: 385, endY: 330, color: '#16a34a', label: 'Giới hạn B' },
        { id: 'rope', type: 'line_solid', x: 105, y: 235, endX: 535, endY: 235, color: '#b45309', label: 'Dây thừng' },
        { id: 'ribbon', type: 'flag', x: 320, y: 220, color: '#dc2626', label: 'Dải đỏ' }
      ];
      [225, 190, 155, 120].forEach((x, i) => {
        elements.push({ id: `teamA_${i}`, type: 'hs', x, y: i % 2 === 0 ? 216 : 254, color: '#2563eb', radius: 11, label: `A${i + 1}` });
      });
      [415, 450, 485, 520].forEach((x, i) => {
        elements.push({ id: `teamB_${i}`, type: 'hs', x, y: i % 2 === 0 ? 216 : 254, color: '#16a34a', radius: 11, label: `B${i + 1}` });
      });
      elements.push({ id: 'txt_kc', type: 'text', x: 320, y: 392, color: '#475569', label: 'Hai đội bám chắc dây · Kéo dải đỏ qua vạch giới hạn sẽ thắng', fontSize: 11.5 });
      return {
        name: `Sơ đồ Trò chơi: ${cleanTitle} (Khối ${gNum})`,
        subtitle: '2 đội đối kháng qua vạch giới hạn',
        description: 'Hai đội lực lượng cân bằng đứng so le hai bên dây thừng, kéo theo hiệu lệnh còi của GV.',
        phase: 'tro_choi',
        elements
      };
    }

    // 4. Cướp cờ
    if (corpus.includes('cướp cờ')) {
      const elements: any[] = [
        baseGv,
        { id: 'line_a', type: 'line_solid', x: 95, y: 125, endX: 95, endY: 350, color: '#2563eb', label: 'Đội A' },
        { id: 'line_b', type: 'line_solid', x: 545, y: 125, endX: 545, endY: 350, color: '#16a34a', label: 'Đội B' },
        { id: 'center_ring', type: 'shape_circle', x: 320, y: 238, radius: 36, color: '#dc2626', label: 'Vòng Cờ' },
        { id: 'center_flag', type: 'flag', x: 320, y: 238, color: '#dc2626', label: 'Cờ Đích' },
        { id: 'arr_a', type: 'arrow_straight', x: 115, y: 222, endX: 295, endY: 235, color: '#2563eb' },
        { id: 'arr_b', type: 'arrow_straight', x: 525, y: 254, endX: 345, endY: 241, color: '#16a34a' }
      ];
      [145, 195, 245, 295, 340].forEach((y, i) => {
        elements.push({ id: `a_${i}`, type: 'hs', x: 70, y, color: '#2563eb', radius: 11, label: String(i + 1) });
        elements.push({ id: `b_${i}`, type: 'hs', x: 570, y, color: '#16a34a', radius: 11, label: String(i + 1) });
      });
      elements.push({ id: 'txt_cc', type: 'text', x: 320, y: 392, color: '#475569', label: 'GV gọi số nào hai bạn số đó chạy vào vòng tròn tranh cờ về vạch đội mình', fontSize: 11.5 });
      return {
        name: `Sơ đồ Trò chơi: ${cleanTitle} (Khối ${gNum})`,
        subtitle: '2 đội đối diện đánh số 1-5 · Cờ trung tâm',
        description: 'Hai đội đứng đối diện sau vạch xuất phát, nghe gọi số nhanh chóng lao vào vòng trung tâm lấy cờ.',
        phase: 'tro_choi',
        elements
      };
    }

    // 5. Ném bóng trúng đích
    if (corpus.includes('ném bóng') || corpus.includes('trúng đích')) {
      const elements: any[] = [
        baseGv,
        { id: 'throw_line', type: 'line_solid', x: 165, y: 115, endX: 165, endY: 360, color: '#dc2626', label: 'Vạch Ném (3-4m)' }
      ];
      [155, 235, 315].forEach((y, idx) => {
        elements.push({ id: `q_${idx}_1`, type: 'hs', x: 138, y, color: '#2563eb', radius: 11 });
        elements.push({ id: `q_${idx}_2`, type: 'hs', x: 96, y, color: '#1e293b', radius: 10 });
        elements.push({ id: `ball_${idx}`, type: 'ball', x: 154, y: y - 10, color: '#ea580c', radius: 9 });
        elements.push({ id: `hoop_${idx}`, type: 'hoop', x: 515, y, color: '#d97706', radius: 22, label: `Đích ${idx + 1}` });
        elements.push({ id: `traj_${idx}`, type: 'arrow_curved', x: 175, y, endX: 488, endY: y, color: '#ea580c' });
      });
      elements.push({ id: 'txt_nb', type: 'text', x: 320, y: 392, color: '#475569', label: 'Đứng sau vạch giới hạn ngắm chuẩn ném bóng lọt vòng/rổ đích', fontSize: 11.5 });
      return {
        name: `Sơ đồ Trò chơi: ${cleanTitle} (Khối ${gNum})`,
        subtitle: 'Vạch giới hạn 3-4m · Quỹ đạo ném đích',
        description: 'Các tổ xếp hàng dọc sau vạch ném, lần lượt ngắm ném bóng vào rổ/vòng tròn đích để tính điểm.',
        phase: 'tro_choi',
        elements
      };
    }

    // 6. Thỏ nhường hang / Kết bạn / Vòng tròn / Làm theo hiệu lệnh
    if (corpus.includes('thỏ') || corpus.includes('kết bạn') || corpus.includes('vòng tròn') || corpus.includes('hiệu lệnh') || corpus.includes('chim về tổ')) {
      const elements: any[] = [baseGv];
      if (corpus.includes('thỏ') || corpus.includes('chim')) {
        const nests = [
          { x: 175, y: 170 },
          { x: 465, y: 170 },
          { x: 175, y: 305 },
          { x: 465, y: 305 },
          { x: 320, y: 238 }
        ];
        nests.forEach((n, idx) => {
          elements.push({ id: `hoop_${idx}`, type: 'hoop', x: n.x, y: n.y, color: '#06b6d4', radius: 34, label: `Hang ${idx + 1}` });
          elements.push({ id: `wall1_${idx}`, type: 'hs', x: n.x - 16, y: n.y + 4, color: '#2563eb', radius: 9 });
          elements.push({ id: `wall2_${idx}`, type: 'hs', x: n.x + 16, y: n.y + 4, color: '#16a34a', radius: 9 });
        });
        elements.push({ id: 'move_1', type: 'arrow_curved', x: 215, y: 185, endX: 285, endY: 225, color: '#ea580c' });
        elements.push({ id: 'move_2', type: 'arrow_curved', x: 355, y: 255, endX: 430, endY: 295, color: '#ea580c' });
        elements.push({ id: 'txt_tho', type: 'text', x: 320, y: 392, color: '#475569', label: 'Nghe hiệu lệnh nhanh chóng di chuyển đổi hang/tổ an toàn', fontSize: 11.5 });
      } else {
        elements.push({ id: 'circle_main', type: 'shape_circle', x: 320, y: 240, radius: 110, color: '#3b82f6', label: 'Vòng tròn' });
        for (let i = 0; i < 12; i++) {
          const ang = (i * 2 * Math.PI) / 12;
          elements.push({
            id: `c_hs_${i}`,
            type: 'hs',
            x: Math.round(320 + 110 * Math.cos(ang)),
            y: Math.round(240 + 92 * Math.sin(ang)),
            color: i % 2 === 0 ? '#2563eb' : '#0284c7',
            radius: 10.5
          });
        }
        elements.push({ id: 'dir_arr', type: 'arrow_curved', x: 365, y: 138, endX: 432, endY: 192, color: '#16a34a', label: 'Chạy vòng' });
        elements.push({ id: 'txt_vc', type: 'text', x: 320, y: 392, color: '#475569', label: 'Cả lớp di chuyển vòng tròn, phản xạ nhanh theo hiệu lệnh / số lượng kết nhóm', fontSize: 11.5 });
      }
      return {
        name: `Sơ đồ Trò chơi: ${cleanTitle} (Khối ${gNum})`,
        subtitle: 'Đội hình vòng tròn / Cụm hang phản xạ',
        description: 'Học sinh di chuyển theo vòng tròn hoặc cụm ô mốc, lắng nghe hiệu lệnh của GV để phản xạ nhanh.',
        phase: 'tro_choi',
        elements
      };
    }

    // 7. Tam giác
    if (corpus.includes('tam giác')) {
      return {
        name: `Sơ đồ Trò chơi: ${cleanTitle} (Khối ${gNum})`,
        subtitle: '3 cọc mốc A - B - C hình tam giác',
        description: 'Học sinh chạy nối tiếp vòng qua 3 cọc mốc hình tam giác theo chiều mũi tên chỉ dẫn.',
        phase: 'tro_choi',
        elements: [
          baseGv,
          { id: 'cone_a', type: 'cone', x: 320, y: 145, color: '#ea580c', label: 'Mốc A' },
          { id: 'cone_b', type: 'cone', x: 485, y: 320, color: '#ea580c', label: 'Mốc B' },
          { id: 'cone_c', type: 'cone', x: 155, y: 320, color: '#ea580c', label: 'Mốc C' },
          { id: 'arr_ab', type: 'arrow_straight', x: 340, y: 162, endX: 468, endY: 300, color: '#16a34a' },
          { id: 'arr_bc', type: 'arrow_straight', x: 460, y: 320, endX: 180, endY: 320, color: '#16a34a' },
          { id: 'arr_ca', type: 'arrow_straight', x: 170, y: 300, endX: 300, endY: 162, color: '#16a34a' },
          { id: 'runner_1', type: 'hs', x: 295, y: 175, color: '#2563eb', radius: 11 },
          { id: 'runner_2', type: 'hs', x: 120, y: 320, color: '#1e293b', radius: 10 },
          { id: 'runner_3', type: 'hs', x: 92, y: 320, color: '#1e293b', radius: 10 },
          { id: 'txt_tg', type: 'text', x: 320, y: 392, color: '#475569', label: 'Chạy vòng quanh 3 cọc mốc A → B → C · Chạm tay tiếp sức', fontSize: 11.5 }
        ]
      };
    }

    // 8. Lò cò tiếp sức / Nhảy ô tiếp sức
    if (corpus.includes('lò cò') || corpus.includes('nhảy ô') || corpus.includes('nhảy bao bố')) {
      const elements: any[] = [
        baseGv,
        { id: 'xp_line', type: 'line_solid', x: 115, y: 115, endX: 115, endY: 365, color: '#dc2626', label: 'Vạch XP' }
      ];
      const lanes = [150, 215, 280, 345];
      lanes.forEach((ly, lIdx) => {
        for (let q = 0; q < 3; q++) {
          elements.push({ id: `q_${lIdx}_${q}`, type: 'hs', x: 45 + q * 24, y: ly, color: '#1e293b', radius: 9.5 });
        }
        [185, 250, 315, 380].forEach((hx, hIdx) => {
          elements.push({ id: `hoop_${lIdx}_${hIdx}`, type: 'hoop', x: hx, y: ly, color: '#06b6d4', radius: 16 });
        });
        elements.push({ id: `cone_${lIdx}`, type: 'cone', x: 525, y: ly, color: '#ea580c', label: `Mốc ${lIdx + 1}` });
        elements.push({ id: `arr_go_${lIdx}`, type: 'arrow_straight', x: 405, y: ly - 6, endX: 505, endY: ly - 6, color: '#16a34a' });
        elements.push({ id: `arr_back_${lIdx}`, type: 'arrow_curved', x: 505, y: ly + 10, endX: 128, endY: ly + 12, color: '#2563eb' });
      });
      elements.push({ id: 'txt_lc', type: 'text', x: 320, y: 396, color: '#475569', label: 'Nhảy qua các vòng tròn đích, vòng qua cọc mốc rồi chạy về vỗ tay bạn tiếp theo', fontSize: 11.5 });
      return {
        name: `Sơ đồ Trò chơi: ${cleanTitle} (Khối ${gNum})`,
        subtitle: '4 làn tiếp sức · Vòng đích & Cọc tiêu quay đầu',
        description: '4 tổ xếp hàng dọc sau vạch xuất phát, bật nhảy vào từng ô vòng, vòng qua cọc tiêu chạy về tiếp sức.',
        phase: 'tro_choi',
        elements
      };
    }

    // 8.5. Di chuyển vượt chướng ngại vật / Đường gấp khúc / Đi theo vạch kẻ / Xuất phát -> Đích (Ảnh SGK bài học)
    if (
      corpus.includes('chướng ngại vật') ||
      corpus.includes('vật cản') ||
      corpus.includes('đường gấp khúc') ||
      corpus.includes('gấp khúc') ||
      corpus.includes('vượt rào') ||
      corpus.includes('vạch kẻ') ||
      corpus.includes('di chuyển') ||
      corpus.includes('bước qua') ||
      corpus.includes('xp')
    ) {
      const isZigzag = corpus.includes('gấp khúc') || corpus.includes('dích dắc') || corpus.includes('zic zac');
      const elements: any[] = [
        { id: 'gv_main', type: 'gv', x: 320, y: 78, color: '#dc2626', label: 'GV Quan Sát & Sửa Sai' },
        { id: 'xp_line', type: 'line_solid', x: 130, y: 112, endX: 130, endY: 365, color: '#dc2626', label: 'Vạch XP' },
        { id: 'finish_line', type: 'line_solid', x: 545, y: 112, endX: 545, endY: 365, color: '#16a34a', label: 'Vạch Đích' }
      ];
      const lanes = [145, 210, 275, 340];
      lanes.forEach((ly, lIdx) => {
        for (let q = 0; q < 3; q++) {
          elements.push({
            id: `hs_${lIdx}_${q}`,
            type: q === 2 ? 'tt' : 'hs',
            x: 52 + q * 28,
            y: ly,
            color: q === 2 ? '#ea580c' : '#1e293b',
            radius: 10,
            label: q === 2 ? `T${lIdx + 1}` : undefined
          });
        }
        if (isZigzag) {
          const c1y = ly - 14;
          const c2y = ly + 14;
          elements.push({ id: `obs_${lIdx}_1`, type: 'cone', x: 245, y: c1y, color: '#ea580c' });
          elements.push({ id: `obs_${lIdx}_2`, type: 'cone', x: 375, y: c2y, color: '#ea580c' });
          elements.push({ id: `obs_${lIdx}_3`, type: 'cone', x: 475, y: c1y, color: '#ea580c' });
          elements.push({ id: `path_${lIdx}_1`, type: 'arrow_straight', x: 140, y: ly, endX: 238, endY: c1y, color: '#2563eb' });
          elements.push({ id: `path_${lIdx}_2`, type: 'arrow_straight', x: 255, y: c1y, endX: 368, endY: c2y, color: '#2563eb' });
          elements.push({ id: `path_${lIdx}_3`, type: 'arrow_straight', x: 385, y: c2y, endX: 535, endY: ly, color: '#16a34a' });
        } else {
          elements.push({ id: `obs_${lIdx}_1`, type: 'cone', x: 255, y: ly, color: '#ea580c' });
          elements.push({ id: `obs_${lIdx}_2`, type: 'cone', x: 395, y: ly, color: '#ea580c' });
          elements.push({ id: `path_${lIdx}`, type: 'arrow_straight', x: 140, y: ly - 6, endX: 535, endY: ly - 6, color: '#16a34a' });
        }
        elements.push({ id: `ret_${lIdx}`, type: 'arrow_curved', x: 535, y: ly + 14, endX: 140, endY: ly + 16, color: '#94a3b8' });
      });
      elements.push({
        id: 'txt_obs_4col',
        type: 'text',
        x: 320,
        y: 396,
        color: '#475569',
        label: isZigzag
          ? '4 hàng dọc sau vạch XP · Lần lượt vượt chướng ngại vật trên đường gấp khúc tới Đích rồi vòng về cuối hàng'
          : '4 hàng dọc sau vạch XP · Lần lượt di chuyển vượt chướng ngại vật tới vạch Đích rồi vòng về cuối hàng',
        fontSize: 11.2
      });
      return {
        name: `Sơ đồ 4 Hàng Dọc: ${cleanTitle} (Khối ${gNum})`,
        subtitle: isZigzag
          ? '4 hàng dọc quen thuộc · Vạch XP → Chướng ngại vật gấp khúc → Vạch Đích'
          : '4 hàng dọc quen thuộc · Vạch XP → Chướng ngại vật → Vạch Đích',
        description: 'Đội hình 4 hàng dọc chuẩn sân trường đứng sau vạch XP, từng em thực hiện di chuyển vượt chướng ngại vật tới vạch Đích rồi vòng về cuối hàng.',
        phase: (phaseHint as any) || 'dong_loat',
        elements
      };
    }

    // 8.8. Bài thể dục / Động tác tại chỗ / Tư thế cơ bản / Khởi động -> 4 hàng ngang giãn cách so le 1 sải tay
    if (
      corpus.includes('động tác') ||
      corpus.includes('tư thế') ||
      corpus.includes('bài thể dục') ||
      corpus.includes('xoay khớp') ||
      corpus.includes('khởi động') ||
      corpus.includes('vươn thở') ||
      corpus.includes('điều hòa') ||
      corpus.includes('hàng ngang') ||
      corpus.includes('giãn cách') ||
      corpus.includes('tập mẫu') ||
      corpus.includes('quan sát')
    ) {
      const elements: any[] = [
        { id: 'gv_main', type: 'gv', x: 320, y: 84, color: '#dc2626', label: 'GV Làm Mẫu & Điều Hành' }
      ];
      const rowYs = [155, 215, 275, 335];
      rowYs.forEach((ry, rIdx) => {
        const isStaggered = rIdx % 2 === 1;
        const startX = isStaggered ? 135 : 100;
        const count = isStaggered ? 6 : 7;
        for (let c = 0; c < count; c++) {
          elements.push({
            id: `row_${rIdx}_${c}`,
            type: 'hs',
            x: startX + c * 74,
            y: ry,
            color: rIdx < 2 ? '#2563eb' : '#0284c7',
            radius: 10.5
          });
        }
      });
      elements.push({
        id: 'txt_4rows_stagger',
        type: 'text',
        x: 320,
        y: 392,
        color: '#475569',
        label: 'Đội hình 4 hàng ngang giãn cách so le 1 sải tay · Cả lớp quan sát rõ GV làm mẫu & tập đồng loạt',
        fontSize: 11.5
      });
      return {
        name: `Sơ đồ 4 Hàng Ngang So Le: ${cleanTitle} (Khối ${gNum})`,
        subtitle: '4 hàng ngang giãn cách so le 1 sải tay · Chuẩn sân trường',
        description: 'Đội hình 4 hàng ngang cơ bản giãn cách so le 1 sải tay, học sinh quan sát trực tiếp GV làm mẫu và thực hành đồng loạt an toàn.',
        phase: (phaseHint as any) || (corpus.includes('khởi động') ? 'khoi_dong' : 'dong_loat'),
        elements
      };
    }

    // 9. Mặc định thông minh: Đua ô tô / Trao gậy / Tiếp sức 4 làn chuẩn
    const useStick = corpus.includes('gậy') || gNum === 5;
    const useBall = corpus.includes('bóng') || corpus.includes('đua ô tô') || corpus.includes('ô tô');
    const elements: any[] = [
      baseGv,
      { id: 'xp_line', type: 'line_solid', x: 125, y: 115, endX: 125, endY: 365, color: '#dc2626', label: 'Vạch XP' }
    ];
    [150, 215, 280, 345].forEach((ly, lIdx) => {
      elements.push({ id: `lane_sep_${lIdx}`, type: 'line_dashed', x: 125, y: ly + 28, endX: 540, endY: ly + 28, color: '#cbd5e1' });
      for (let q = 0; q < 3; q++) {
        elements.push({
          id: `wait_${lIdx}_${q}`,
          type: q === 2 ? 'tt' : 'hs',
          x: 50 + q * 26,
          y: ly,
          color: q === 2 ? '#ea580c' : '#1e293b',
          radius: 10,
          label: q === 2 ? `T${lIdx + 1}` : undefined
        });
      }
      elements.push({ id: `runner_${lIdx}`, type: 'hs', x: 245 + (lIdx % 2) * 45, y: ly, color: '#2563eb', radius: 11 });
      if (useStick) {
        elements.push({ id: `stick_${lIdx}`, type: 'stick', x: 262 + (lIdx % 2) * 45, y: ly - 10, width: 28, height: 6, color: '#d97706' });
      } else if (useBall) {
        elements.push({ id: `ball_${lIdx}`, type: 'ball', x: 262 + (lIdx % 2) * 45, y: ly - 10, radius: 8, color: '#ea580c' });
      }
      elements.push({ id: `cone_${lIdx}`, type: 'cone', x: 525, y: ly, color: '#ea580c', label: `Đích ${lIdx + 1}` });
      elements.push({ id: `arr_go_${lIdx}`, type: 'arrow_straight', x: 135, y: ly - 8, endX: 500, endY: ly - 8, color: '#16a34a' });
      elements.push({ id: `arr_ret_${lIdx}`, type: 'arrow_curved', x: 505, y: ly + 10, endX: 138, endY: ly + 12, color: '#2563eb' });
    });
    elements.push({
      id: 'txt_default_tc',
      type: 'text',
      x: 320,
      y: 396,
      color: '#475569',
      label: useStick
        ? '4 hàng dọc tiếp sức · Vòng qua cọc mốc chạy về trao gậy an toàn cho đồng đội'
        : '4 hàng dọc chạy tiếp sức · Vòng qua cọc tiêu quay về chạm tay bạn kế tiếp',
      fontSize: 11.5
    });

    return {
      name: `Sơ đồ Trò chơi: ${cleanTitle} (Khối ${gNum})`,
      subtitle: useStick ? '4 hàng dọc tiếp sức trao gậy & cọc mốc' : '4 hàng dọc tiếp sức & cọc mốc quay đầu',
      description: 'Bố trí 4 hàng dọc sau vạch xuất phát, lần lượt di chuyển qua mốc quay đầu về tiếp sức đồng đội.',
      phase: 'tro_choi',
      elements
    };
  };

  const VALID_PHASES = new Set([
    'nhan_lop',
    'khoi_dong',
    'tap_mau',
    'dong_loat',
    'to_nhom',
    'cap_doi',
    'thi_dua',
    'tro_choi',
    'hoi_tinh',
    'xuong_lop'
  ]);

  const fallbackResult = synthesizeGameElementsFromMeta(gameTitle, caption, Number(grade) || 1, rowContent);
  const resolvedImage = extractBase64Data(imageBase64);

  if (aiClient && resolvedImage) {
    try {
      const visionPrompt = `Bạn là chuyên gia Giáo dục Thể chất Tiểu học (GDPT 2018) nhiều năm kinh nghiệm giảng dạy thực tế trên sân trường.
Hãy quan sát thật kỹ BỨC ẢNH SGK / ẢNH BÀI TẬP / ẢNH TRÒ CHƠI này và phân tích để dựng thành MỘT SƠ ĐỒ ĐỘI HÌNH TẬP LUYỆN THỰC TẾ trên sân bãi kích thước SVG chuẩn 640x430.

Thông tin ngữ cảnh bài dạy:
- Tên hình / hoạt động: "${gameTitle || 'Chưa rõ'}"
- Mô tả thêm: "${caption || 'Không có'}"
- Nội dung dòng giáo án: "${rowContent ? String(rowContent).slice(0, 260) : 'Không có'}"
- Bài học: "${lessonTitle || 'Không có'}" · Khối lớp: Lớp ${grade}

5 NGUYÊN TẮC VÀNG TẠO SƠ ĐỒ ĐỘI HÌNH GDTC THỰC TẾ (BẮT BUỘC TUÂN THỦ):
1. CHỈ SỬ DỤNG CÁC ĐỘI HÌNH CƠ BẢN QUEN THUỘC MÀ HỌC SINH TIỂU HỌC ĐÃ ĐƯỢC HƯỚNG DẪN XẾP NHANH TRÊN SÂN:
   - 4 hàng ngang tập trung hoặc 4 hàng ngang giãn cách so le 1 sải tay (khi tập động tác tại chỗ, bài thể dục, khởi động, quan sát GV làm mẫu).
   - 4 hàng dọc xếp sau vạch XP → di chuyển qua chướng ngại vật / đường gấp khúc / vạch kẻ / cọc mốc → vạch Đích rồi vòng về cuối hàng (khi tập di chuyển, vượt chướng ngại vật, chạy tiếp sức, bật nhảy).
   - Đội hình Vòng tròn lớn hoặc Cặp đôi đối diện theo vòng tròn / 2 hàng ngang đối diện (khi chơi trò chơi dân gian vòng tròn/cặp đôi như Lộn cầu vồng, Kéo cưa lừa xẻ, Dung dăng dung dẻ, Mèo đuổi chuột, Kết bạn, hoặc tập cặp đôi).
   - Đội hình chữ U hoặc 4 tổ ở 4 khu vực sân (khi tập nhóm/trình diễn).
2. TUYỆT ĐỐI KHÔNG SÁNG CHẾ CÁC ĐỘI HÌNH LẠ KHÓ XẾP TRÊN SÂN: CẤM hình chữ V mở, CẤM hình quạt lệch/bậc thang, CẤM bán nguyệt 2-3 lớp cong, CẤM 2 vòng đồng tâm.
3. ĐỌC KỸ CHI TIẾT TRONG ẢNH ĐỂ DỰNG ĐÚNG BẢN CHẤT BÀI TẬP:
   - Nếu ảnh SGK vẽ vạch "XP", chướng ngại vật, đường gấp khúc, vạch "Đích": BẮT BUỘC dựng 4 hàng dọc sau "Vạch XP", đặt cọc tiêu/chướng ngại vật theo đúng đường đi (gấp khúc hoặc thẳng) tới "Vạch Đích" và mũi tên vòng về cuối hàng!
   - Nếu ảnh vẽ trẻ em nắm tay vòng tròn hoặc đứng đối diện từng đôi (như Lộn cầu vồng, Kéo cưa lừa xẻ...): BẮT BUỘC dựng đội hình Vòng tròn / Cặp đôi đối diện, TUYỆT ĐỐI KHÔNG vẽ 4 làn chạy tiếp sức!
   - Nếu ảnh vẽ tư thế/động tác bài thể dục tại chỗ: dựng 4 hàng ngang giãn cách so le 1 sải tay, GV đứng phía trước làm mẫu.
4. TỌA ĐỘ SÂN BÃI CHUẨN:
   - Toàn bộ các đối tượng PHẢI nằm gọn trong khung sân: x từ 45 đến 595, y từ 76 đến 392.
   - Đặt Giáo viên ("gv") ở vị trí bao quát hợp lý (phía trên y=78-90 hoặc tâm vòng tròn).
   - Chỉ dùng các type hợp lệ: "gv", "hs", "cs", "tt", "cone", "hoop", "ball", "flag", "stick", "marker", "line_solid", "line_dashed", "arrow_straight", "arrow_curved", "shape_rect", "shape_circle", "text".
   - Thêm 1 phần tử "text" chú thích ngắn gọn, dễ hiểu ở đáy sân (x=320, y=394).
5. Chọn đúng "phase" trong số: "nhan_lop", "khoi_dong", "tap_mau", "dong_loat", "to_nhom", "cap_doi", "thi_dua", "tro_choi", "hoi_tinh", "xuong_lop".`;

      const aiResponse = await aiClient.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: [
          {
            role: 'user',
            parts: [
              {
                inlineData: {
                  mimeType: resolvedImage.mimeType,
                  data: resolvedImage.data
                }
              },
              { text: visionPrompt }
            ]
          }
        ],
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              subtitle: { type: Type.STRING },
              description: { type: Type.STRING },
              phase: { type: Type.STRING },
              elements: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    type: { type: Type.STRING },
                    x: { type: Type.NUMBER },
                    y: { type: Type.NUMBER },
                    endX: { type: Type.NUMBER },
                    endY: { type: Type.NUMBER },
                    width: { type: Type.NUMBER },
                    height: { type: Type.NUMBER },
                    radius: { type: Type.NUMBER },
                    fontSize: { type: Type.NUMBER },
                    color: { type: Type.STRING },
                    label: { type: Type.STRING }
                  },
                  required: ['type', 'x', 'y', 'color']
                }
              }
            },
            required: ['name', 'subtitle', 'description', 'elements']
          }
        }
      });

      const parsed = JSON.parse(aiResponse.text || '{}');
      const cleanedElements = sanitizeElements(parsed.elements);
      if (cleanedElements.length >= 4) {
        const normalizedPhase = VALID_PHASES.has(parsed.phase)
          ? parsed.phase
          : fallbackResult.phase || 'dong_loat';
        return res.json({
          success: true,
          source: 'gemini-4-hydrogen-vision',
          name: parsed.name || fallbackResult.name,
          subtitle: parsed.subtitle || fallbackResult.subtitle,
          description: parsed.description || fallbackResult.description,
          phase: normalizedPhase,
          elements: cleanedElements
        });
      }
    } catch (err: any) {
      console.warn('Gemini game-image-to-diagram fallback notice:', err?.message);
    }
  }

  return res.json({
    success: true,
    usedFallback: true,
    source: 'heuristic-game-layout',
    ...fallbackResult
  });
});

// API: Nhận diện tự động chính xác tọa độ các hình minh họa SGK (Lớp 1–12, phân loại 6 mục con chuẩn GDPT 2018)
app.post('/api/ai/detect-figures', async (req: Request, res: Response) => {
  if (!aiClient) {
    return res.status(503).json({
      success: false,
      error: 'Chưa cấu hình GEMINI_API_KEY trên máy chủ. Đang chuyển sang chế độ nhận diện cục bộ.',
    });
  }

  const result = await detectSgkFiguresWithGemini(aiClient, req.body || {});
  if (!result.success) {
    return res.status(result.status).json({
      success: false,
      error: result.error,
    });
  }

  return res.json({
    success: true,
    source: result.source || 'gemini-helium-vision',
    figures: result.figures || [],
  });
});

// API: Sinh kịch bản sư phạm phong phú chi tiết cho GDTC bằng AI
app.post('/api/ai/generate-scenario', async (req: Request, res: Response) => {
  const { title, category, grade } = req.body;

  const fallbackScenario = {
    lvd: "5 - 7'",
    gv: `- GV làm mẫu chuẩn xác 2-3 lần (đứng phương pháp soi gương hoặc cùng hướng phù hợp).\n- Phân tích chi tiết khẩu lệnh dự lệnh và động lệnh, nhịp hô 1-2-3-4 dứt khoát.\n- Chỉ ra các lỗi sai học sinh hay mắc (thân người chao đảo, tay chưa căng, bước lệch nhịp) và cách khắc phục.\n- Điều hành học sinh tập luyện nhịp nhàng, uốn nắn tư thế cho từng em.\n- Nhắc nhở tinh thần kiên trì, tương trợ bạn trong tổ.`,
    hs: `- Đội hình 4 hàng ngang cự ly 1 sải tay đứng so le.\n- Quan sát kỹ mẫu và lắng nghe giải thích để ghi nhớ yếu lĩnh kỹ thuật.\n- Cả lớp tập mô phỏng đồng loạt theo nhịp đếm dứt khoát của giáo viên.\n- Cặp đôi đổi vai nhận xét, uốn nắn biên độ tay chân cho nhau.\n- Tích cực trao đổi, nêu câu hỏi thắc mắc nếu chưa rõ.`
  };

  if (!aiClient) {
    return res.json({ success: true, scenario: fallbackScenario });
  }

  try {
    const prompt = `Bạn là giảng viên sư phạm thể thao chuyên về môn Giáo dục Thể chất tiểu học Việt Nam (GDPT 2018).
Hãy soạn một kịch bản chi tiết, sâu sắc sư phạm cho hoạt động sau:
- Tên hoạt động / Động tác: ${title || 'Bài tập thể dục'}
- Loại hoạt động: ${category || 'Động tác mới'}
- Khối lớp: ${grade || 'Chung'}

Yêu cầu kịch bản chi tiết:
1. "lvd": Lượng vận động (ví dụ: "5 - 7'", "2L x 8N", "3-4 lần")
2. "gv": Hoạt động của Giáo viên (ít nhất 4-5 gạch đầu dòng chi tiết: khẩu lệnh cụ thể, hướng dẫn thị phạm, phân tích nhịp, các lỗi sai thường gặp và cách sửa, tích hợp phẩm chất/kỹ năng sống)
3. "hs": Hoạt động của Học sinh (ít nhất 4-5 gạch đầu dòng chi tiết: đội hình tập hợp, cự ly hàng lối, hành động thực hiện theo nhịp, tập cặp đôi sửa sai, phản hồi của học sinh)

Trả về DUY NHẤT một chuỗi JSON hợp lệ:
{
  "lvd": "...",
  "gv": "...",
  "hs": "..."
}`;

    const response = await aiClient.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
      }
    });

    const parsed = JSON.parse(response.text || '{}');
    return res.json({
      success: true,
      scenario: {
        lvd: parsed.lvd || fallbackScenario.lvd,
        gv: parsed.gv || fallbackScenario.gv,
        hs: parsed.hs || fallbackScenario.hs
      }
    });
  } catch (err: any) {
    console.warn('Scenario AI generation notice, fallback:', err?.message);
    return res.json({ success: true, scenario: fallbackScenario });
  }
});

// API: Phân tích nội dung SGK & sinh sơ đồ đội hình thể dục chuyên nghiệp bằng Gemini AI
app.post('/api/ai/generate-formation', async (req: Request, res: Response) => {
  const { title, description, formationType } = req.body;
  const safeTitle = (title || 'SƠ ĐỒ ĐỘI HÌNH TẬP LUYỆN').toUpperCase();
  const desc = description || '';

  const generateProgrammaticSvg = (t: string, d: string): string => {
    const isTriangle = d.toLowerCase().includes('tam giác') || t.toLowerCase().includes('tam giác');
    const isRelay = d.toLowerCase().includes('tiếp sức') || d.toLowerCase().includes('chuyền');
    
    let diagramInner = '';
    if (isTriangle) {
      diagramInner = `
        <polygon points="160,30 152,45 168,45" fill="#dc2626"/>
        <text x="160" y="55" font-family="sans-serif" font-size="9" font-weight="bold" fill="#dc2626" text-anchor="middle"> GV</text>
        <polygon points="60,175 160,70 260,175" fill="#f0fdf4" stroke="#16a34a" stroke-width="2" stroke-dasharray="5,4"/>
        <polygon points="60,165 52,185 68,185" fill="#ea580c"/>
        <polygon points="160,60 152,80 168,80" fill="#0284c7"/>
        <polygon points="260,165 252,185 268,185" fill="#0284c7"/>
        <text x="60" y="198" font-size="9" font-weight="bold" fill="#c2410c" text-anchor="middle">Cọc A (XP)</text>
        <text x="160" y="92" font-size="9" font-weight="bold" fill="#0369a1" text-anchor="middle">Cọc B</text>
        <text x="260" y="198" font-size="9" font-weight="bold" fill="#0369a1" text-anchor="middle">Cọc C</text>
        <g fill="#1e293b"><circle cx="45" cy="175" r="4"/><circle cx="35" cy="175" r="4"/><circle cx="25" cy="175" r="4"/></g>
        <path d="M 85 145 L 135 90" stroke="#15803d" stroke-width="2" marker-end="url(#arrow)"/>
      `;
    } else if (isRelay) {
      diagramInner = `
        <polygon points="160,30 152,45 168,45" fill="#dc2626"/>
        <text x="160" y="55" font-family="sans-serif" font-size="9" font-weight="bold" fill="#dc2626" text-anchor="middle"> GV / Trọng tài</text>
        <line x1="60" y1="65" x2="60" y2="175" stroke="#dc2626" stroke-width="2"/>
        <line x1="255" y1="65" x2="255" y2="175" stroke="#2563eb" stroke-width="2" stroke-dasharray="3,3"/>
        <g fill="#1e293b"><circle cx="30" cy="85" r="4"/><circle cx="42" cy="85" r="4"/><circle cx="30" cy="115" r="4"/><circle cx="42" cy="115" r="4"/><circle cx="30" cy="145" r="4"/><circle cx="42" cy="145" r="4"/><circle cx="30" cy="175" r="4"/><circle cx="42" cy="175" r="4"/></g>
        <polygon points="255,80 250,90 260,90" fill="#dc2626"/>
        <polygon points="255,110 250,120 260,120" fill="#dc2626"/>
        <polygon points="255,140 250,150 260,150" fill="#dc2626"/>
        <polygon points="255,170 250,180 260,180" fill="#dc2626"/>
        <path d="M 65 85 L 245 85" stroke="#16a34a" stroke-width="1.5" stroke-dasharray="3,2"/>
        <path d="M 65 115 L 245 115" stroke="#16a34a" stroke-width="1.5" stroke-dasharray="3,2"/>
        <path d="M 65 145 L 245 145" stroke="#16a34a" stroke-width="1.5" stroke-dasharray="3,2"/>
        <path d="M 65 175 L 245 175" stroke="#16a34a" stroke-width="1.5" stroke-dasharray="3,2"/>
      `;
    } else {
      diagramInner = `
        <polygon points="160,30 150,48 170,48" fill="#dc2626"/>
        <text x="160" y="60" font-family="sans-serif" font-size="9" font-weight="bold" fill="#dc2626" text-anchor="middle"> GV</text>
        <g fill="#0284c7">
          <circle cx="60" cy="90" r="5"/><circle cx="100" cy="90" r="5"/><circle cx="140" cy="90" r="5"/><circle cx="180" cy="90" r="5"/><circle cx="220" cy="90" r="5"/><circle cx="260" cy="90" r="5"/>
          <circle cx="80" cy="120" r="5"/><circle cx="120" cy="120" r="5"/><circle cx="160" cy="120" r="5"/><circle cx="200" cy="120" r="5"/><circle cx="240" cy="120" r="5"/>
          <circle cx="60" cy="150" r="5"/><circle cx="100" cy="150" r="5"/><circle cx="140" cy="150" r="5"/><circle cx="180" cy="150" r="5"/><circle cx="220" cy="150" r="5"/><circle cx="260" cy="150" r="5"/>
          <circle cx="80" cy="175" r="5"/><circle cx="120" cy="175" r="5"/><circle cx="160" cy="175" r="5"/><circle cx="200" cy="175" r="5"/><circle cx="240" cy="175" r="5"/>
        </g>
      `;
    }

    return `
      <svg xmlns="http://www.w3.org/2000/svg" width="320" height="215" viewBox="0 0 320 215">
        <defs>
          <marker id="arrow" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 0 L 10 5 L 0 10 z" fill="#15803d"/>
          </marker>
        </defs>
        <rect width="320" height="215" rx="10" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.5"/>
        <rect x="0" y="0" width="320" height="26" rx="9" fill="#f8fafc"/>
        <line x1="0" y1="26" x2="320" y2="26" stroke="#e2e8f0" stroke-width="1"/>
        <text x="12" y="17" font-family="sans-serif" font-size="10" font-weight="bold" fill="#1e293b">${t}</text>
        <text x="308" y="17" font-family="sans-serif" font-size="9" font-weight="600" fill="#64748b" text-anchor="end">AI Đội Hình</text>
        ${diagramInner}
        <text x="160" y="204" font-family="sans-serif" font-size="9" font-weight="600" fill="#475569" text-anchor="middle">${d.substring(0, 48) || 'Sơ đồ tổ chức tập luyện thể dục'}</text>
      </svg>
    `.trim();
  };

  if (!aiClient) {
    const rawSvg = generateProgrammaticSvg(safeTitle, desc);
    const svgDataUrl = `data:image/svg+xml;utf8,${encodeURIComponent(rawSvg)}`;
    return res.json({ success: true, svgDataUrl, svgRaw: rawSvg });
  }

  try {
    const prompt = `Bạn là chuyên gia giáo dục thể chất tiểu học (GDPT 2018). Hãy tạo MỘT SƠ ĐỒ ĐỘI HÌNH dạng SVG vector hoàn chỉnh (width="320" height="215" viewBox="0 0 320 215") cho hoạt động:
Tên hoạt động: "${safeTitle}"
Mô tả/Kỹ thuật: "${desc}"
Loại hình: "${formationType || 'Tự động xác định'}"

QUY TẮC BẮT BUỘC TRONG SƠ ĐỒ THỂ CHẤT:
1. Nếu là "chạy theo hình tam giác", BẮT BUỘC vẽ tam giác với 3 cọc mốc A, B, C, đường chạy A -> B -> C -> A và hàng chờ xuất phát, TUYỆT ĐỐI KHÔNG ĐƯỢC VẼ VÒNG TRÒN!
2. Nếu là "chuyền gậy tiếp sức" hoặc "tiếp sức", BẮT BUỘC vẽ các làn chạy song song, vạch xuất phát, cọc cờ mốc quay đầu và các mũi tên di chuyển.
3. Ký hiệu quy ước thể dục:
   - Giáo viên (GV): hình tam giác đỏ <polygon points="160,30 152,45 168,45" fill="#dc2626"/> kèm chữ " GV"
   - Cán sự / Tổ trưởng: hình tròn viền cam hoặc chữ "CS" / "TT"
   - Học sinh: các chấm tròn <circle r="4.5" fill="#0284c7" hoặc fill="#1e293b"/>
   - Hướng di chuyển: mũi tên nét đứt rõ ràng có marker-end.
4. Trả về DUY NHẤT một chuỗi JSON hợp lệ theo schema:
{
  "name": "Tên sơ đồ",
  "description": "Tóm tắt cách tổ chức",
  "svg": "<svg xmlns=\\"http://www.w3.org/2000/svg\\" width=\\"320\\" height=\\"215\\" viewBox=\\"0 0 320 215\\">...</svg>"
}`;

    const response = await aiClient.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
      }
    });

    const parsed = JSON.parse(response.text || '{}');
    const svg = parsed.svg && parsed.svg.includes('<svg') ? parsed.svg : generateProgrammaticSvg(safeTitle, desc);
    const svgDataUrl = `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;

    return res.json({
      success: true,
      svgDataUrl,
      svgRaw: svg,
      name: parsed.name || safeTitle,
      description: parsed.description || desc
    });
  } catch (err: any) {
    console.warn('AI formation generation notice, using algorithmic SVG:', err?.message);
    const rawSvg = generateProgrammaticSvg(safeTitle, desc);
    const svgDataUrl = `data:image/svg+xml;utf8,${encodeURIComponent(rawSvg)}`;
    return res.json({ success: true, svgDataUrl, svgRaw: rawSvg });
  }
});

// Helper: Sinh nhân vật hoạt hình 2D/3D SGK GDTC nền trong suốt, hỗ trợ cả Cá nhân, Cặp đôi và Trò chơi nhiều người (3-5 em)
function generate3dCartoonSvg(
  movementName: string,
  grade: string | number,
  characterMode: 'single' | 'pair' | 'group' = 'single',
  gender: 'male' | 'female' = 'male'
): string {
  const nameLower = (movementName || '').toLowerCase();
  const isMultiplayerGame =
    characterMode === 'group' ||
    nameLower.includes('trò chơi') ||
    nameLower.includes('tiếp sức') ||
    nameLower.includes('mèo đuổi chuột') ||
    nameLower.includes('vòng tròn') ||
    nameLower.includes('kéo co') ||
    nameLower.includes('cướp cờ') ||
    nameLower.includes('chuyền bóng') ||
    nameLower.includes('đổi chỗ') ||
    nameLower.includes('nhóm') ||
    nameLower.includes('tổ');

  const isPairExercise = characterMode === 'pair' || nameLower.includes('cặp đôi') || nameLower.includes('đối diện');

  // Shared Defs for accurate authentic GDTC uniform:
  // White t-shirt with royal blue (#2563eb) collar and sleeve cuffs
  // Royal blue (#2563eb / #1d4ed8) sweatpants with white side stripe (#ffffff)
  // Brown/tan leather/canvas sneakers (#b45309) with white rubber soles (#ffffff)
  const commonDefs = `
    <defs>
      <radialGradient id="headGrad" cx="38%" cy="32%" r="65%">
        <stop offset="0%" stop-color="#ffedd5"/>
        <stop offset="55%" stop-color="#fed7aa"/>
        <stop offset="100%" stop-color="#fba265"/>
      </radialGradient>
      
      <radialGradient id="hairGradBoy" cx="30%" cy="25%" r="70%">
        <stop offset="0%" stop-color="#334155"/>
        <stop offset="60%" stop-color="#1e293b"/>
        <stop offset="100%" stop-color="#090d16"/>
      </radialGradient>

      <radialGradient id="hairGradGirl" cx="30%" cy="25%" r="70%">
        <stop offset="0%" stop-color="#4a2810"/>
        <stop offset="60%" stop-color="#2d1506"/>
        <stop offset="100%" stop-color="#160800"/>
      </radialGradient>
      
      <linearGradient id="shirtGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#ffffff"/>
        <stop offset="60%" stop-color="#f8fafc"/>
        <stop offset="100%" stop-color="#e2e8f0"/>
      </linearGradient>
      
      <linearGradient id="pantsGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#3b82f6"/>
        <stop offset="50%" stop-color="#2563eb"/>
        <stop offset="100%" stop-color="#1d4ed8"/>
      </linearGradient>
      
      <linearGradient id="skinGrad" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="#fff1e6"/>
        <stop offset="60%" stop-color="#fed7aa"/>
        <stop offset="100%" stop-color="#fba265"/>
      </linearGradient>
      
      <linearGradient id="shoeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#d97706"/>
        <stop offset="60%" stop-color="#b45309"/>
        <stop offset="100%" stop-color="#78350f"/>
      </linearGradient>
      
      <filter id="softShadow" x="-10%" y="-10%" width="125%" height="125%">
        <feDropShadow dx="0" dy="4" stdDeviation="4" flood-color="#0f172a" flood-opacity="0.18"/>
      </filter>
    </defs>
  `;

  // 1. CHẾ ĐỘ TRÒ CHƠI NHIỀU NGƯỜI (3-4 HỌC SINH VUI VẺ CHƠI CÙNG NHAU)
  if (isMultiplayerGame) {
    const isRelay = nameLower.includes('tiếp sức') || nameLower.includes('chuyền');
    const isTugOfWar = nameLower.includes('kéo co');
    const isCircle = nameLower.includes('vòng tròn') || nameLower.includes('mèo đuổi chuột') || nameLower.includes('đổi chỗ');

    let gameActionElements = '';

    if (isTugOfWar) {
      gameActionElements = `
        <!-- Dây kéo co màu đỏ cam ở giữa -->
        <path d="M 60 210 Q 260 220 460 210" stroke="#ea580c" stroke-width="12" stroke-linecap="round" filter="url(#softShadow)"/>
        <!-- Dải lụa đỏ đánh dấu tâm giữa -->
        <polygon points="260,200 252,240 268,240" fill="#dc2626"/>
      `;
    } else if (isRelay) {
      gameActionElements = `
        <!-- Vạch xuất phát / Làn chạy thể dục màu trắng ngọc -->
        <line x1="80" y1="320" x2="440" y2="320" stroke="#e2e8f0" stroke-width="3" stroke-dasharray="8,6"/>
        <!-- Gậy tiếp sức rực rỡ màu vàng cam -->
        <rect x="235" y="170" width="28" height="8" rx="4" fill="#f59e0b" transform="rotate(-25 245 174)" filter="url(#softShadow)"/>
        <!-- Quả bóng thể dục đỏ trắng -->
        <circle cx="280" cy="180" r="16" fill="#dc2626"/>
        <circle cx="280" cy="180" r="13" fill="#ffffff"/>
        <path d="M 270 172 Q 280 180 290 172" stroke="#dc2626" stroke-width="3" fill="none"/>
      `;
    } else {
      // Vòng tròn vui nhộn / Mèo đuổi chuột
      gameActionElements = `
        <!-- Đường vòng tròn tập luyện mờ ảo -->
        <ellipse cx="260" cy="270" rx="190" ry="55" fill="none" stroke="#60a5fa" stroke-width="2.5" stroke-dasharray="6,5" opacity="0.6"/>
        <!-- Cờ mốc nhỏ ở góc -->
        <polygon points="460,240 440,250 460,260" fill="#ef4444"/>
        <line x1="460" y1="240" x2="460" y2="280" stroke="#64748b" stroke-width="2.5"/>
      `;
    }

    return `
      <svg xmlns="http://www.w3.org/2000/svg" width="520" height="360" viewBox="0 0 520 360" style="background: transparent;">
        ${commonDefs}
        
        <!-- Vết bóng chân tiếp đất -->
        <ellipse cx="140" cy="315" rx="35" ry="8" fill="#94a3b8" opacity="0.3"/>
        <ellipse cx="260" cy="315" rx="35" ry="8" fill="#94a3b8" opacity="0.3"/>
        <ellipse cx="380" cy="315" rx="35" ry="8" fill="#94a3b8" opacity="0.3"/>

        <!-- Đạo cụ và sân chơi trò chơi -->
        ${gameActionElements}

        <!-- HỌC SINH 1: BÉ TRAI BÊN TRÁI (Đang chạy hăng say về phía bạn) -->
        <g filter="url(#softShadow)">
          <!-- Chân chạy -->
          <path d="M 125 240 L 105 295" stroke="#2563eb" stroke-width="15" stroke-linecap="round"/>
          <path d="M 105 295 L 98 300" stroke="#ffffff" stroke-width="3"/>
          <path d="M 90 295 Q 105 285 120 298 L 118 312 L 85 312 Z" fill="url(#shoeGrad)"/>
          <rect x="85" y="309" width="35" height="4" fill="#ffffff" rx="2"/>

          <path d="M 145 240 L 165 290" stroke="#2563eb" stroke-width="15" stroke-linecap="round"/>
          <path d="M 152 290 Q 168 280 182 292 L 180 306 L 148 306 Z" fill="url(#shoeGrad)"/>
          <rect x="148" y="303" width="34" height="4" fill="#ffffff" rx="2"/>

          <!-- Quần thể thao có sọc trắng -->
          <path d="M 115 200 L 110 245 L 160 245 L 155 200 Z" fill="url(#pantsGrad)"/>
          <line x1="112" y1="205" x2="108" y2="242" stroke="#ffffff" stroke-width="2.5"/>
          <line x1="158" y1="205" x2="162" y2="242" stroke="#ffffff" stroke-width="2.5"/>

          <!-- Áo thể thao trắng viền xanh -->
          <path d="M 120 135 L 115 205 L 155 205 L 150 135 Z" fill="url(#shirtGrad)"/>
          <path d="M 120 135 Q 135 145 150 135 L 147 150 Q 135 158 123 150 Z" fill="#2563eb"/>
          <line x1="135" y1="135" x2="135" y2="155" stroke="#2563eb" stroke-width="2"/>

          <!-- Cánh tay vươn tới hào hứng -->
          <path d="M 120 140 Q 155 160 185 160" stroke="url(#skinGrad)" stroke-width="13" stroke-linecap="round"/>
          <circle cx="187" cy="160" r="7" fill="url(#skinGrad)"/>
          <path d="M 120 140 L 132 152" stroke="#2563eb" stroke-width="15" stroke-linecap="round"/>

          <path d="M 148 140 Q 120 160 100 175" stroke="url(#skinGrad)" stroke-width="13" stroke-linecap="round"/>
          <circle cx="98" cy="177" r="7" fill="url(#skinGrad)"/>

          <!-- Đầu & Mặt bé trai -->
          <circle cx="135" cy="100" r="28" fill="url(#headGrad)"/>
          <path d="M 108 92 Q 135 60 162 92 Q 150 78 135 78 Q 120 78 108 92 Z" fill="url(#hairGradBoy)"/>
          <circle cx="127" cy="100" r="3.5" fill="#0f172a"/>
          <circle cx="126" cy="98" r="1.5" fill="#ffffff"/>
          <circle cx="143" cy="100" r="3.5" fill="#0f172a"/>
          <circle cx="142" cy="98" r="1.5" fill="#ffffff"/>
          <ellipse cx="120" cy="108" rx="4" ry="2.5" fill="#f43f5e" opacity="0.4"/>
          <ellipse cx="150" cy="108" rx="4" ry="2.5" fill="#f43f5e" opacity="0.4"/>
          <path d="M 130 112 Q 135 120 140 112" stroke="#991b1b" stroke-width="2" fill="none" stroke-linecap="round"/>
        </g>

        <!-- HỌC SINH 2: BÉ GÁI Ở GIỮA (Tươi cười nhảy vui mừng, hai tay giơ cao đón bạn) -->
        <g filter="url(#softShadow)">
          <!-- Đôi chân đứng kiễng gót nhảy vui -->
          <path d="M 250 240 L 246 295" stroke="#2563eb" stroke-width="14" stroke-linecap="round"/>
          <path d="M 235 292 Q 248 282 260 295 L 258 308 L 230 308 Z" fill="url(#shoeGrad)"/>
          <rect x="230" y="305" width="30" height="4" fill="#ffffff" rx="2"/>

          <path d="M 270 240 L 274 295" stroke="#2563eb" stroke-width="14" stroke-linecap="round"/>
          <path d="M 262 292 Q 275 282 288 295 L 286 308 L 258 308 Z" fill="url(#shoeGrad)"/>
          <rect x="258" y="305" width="30" height="4" fill="#ffffff" rx="2"/>

          <!-- Quần thể thao xanh sọc trắng -->
          <path d="M 240 200 L 236 245 L 284 245 L 280 200 Z" fill="url(#pantsGrad)"/>
          <line x1="238" y1="205" x2="234" y2="242" stroke="#ffffff" stroke-width="2.5"/>
          <line x1="282" y1="205" x2="286" y2="242" stroke="#ffffff" stroke-width="2.5"/>

          <!-- Áo thể thao trắng viền xanh -->
          <path d="M 244 135 L 240 205 L 280 205 L 276 135 Z" fill="url(#shirtGrad)"/>
          <path d="M 244 135 Q 260 145 276 135 L 273 150 Q 260 158 247 150 Z" fill="#2563eb"/>

          <!-- Hai cánh tay giơ cao vỗ tay / đón bạn -->
          <path d="M 245 140 Q 225 110 220 90" stroke="url(#skinGrad)" stroke-width="13" stroke-linecap="round"/>
          <circle cx="218" cy="88" r="7" fill="url(#skinGrad)"/>
          <path d="M 245 140 L 238 120" stroke="#2563eb" stroke-width="15" stroke-linecap="round"/>

          <path d="M 275 140 Q 295 110 300 90" stroke="url(#skinGrad)" stroke-width="13" stroke-linecap="round"/>
          <circle cx="302" cy="88" r="7" fill="url(#skinGrad)"/>
          <path d="M 275 140 L 282 120" stroke="#2563eb" stroke-width="15" stroke-linecap="round"/>

          <!-- Đầu & Tóc buộc 2 bên xinh xắn -->
          <circle cx="260" cy="100" r="28" fill="url(#headGrad)"/>
          <path d="M 233 95 Q 260 62 287 95 Q 275 80 260 82 Q 245 80 233 95 Z" fill="url(#hairGradGirl)"/>
          <!-- Hai bím tóc nhỏ xinh 2 bên -->
          <ellipse cx="228" cy="98" rx="8" ry="14" fill="url(#hairGradGirl)" transform="rotate(-20 228 98)"/>
          <circle cx="230" cy="90" r="4" fill="#ec4899"/>
          <ellipse cx="292" cy="98" rx="8" ry="14" fill="url(#hairGradGirl)" transform="rotate(20 292 98)"/>
          <circle cx="290" cy="90" r="4" fill="#ec4899"/>

          <!-- Mắt to tròn long lanh & Nụ cười tươi -->
          <circle cx="252" cy="100" r="3.5" fill="#0f172a"/>
          <circle cx="251" cy="98" r="1.5" fill="#ffffff"/>
          <circle cx="268" cy="100" r="3.5" fill="#0f172a"/>
          <circle cx="267" cy="98" r="1.5" fill="#ffffff"/>
          <ellipse cx="245" cy="108" rx="4" ry="2.5" fill="#f43f5e" opacity="0.45"/>
          <ellipse cx="275" cy="108" rx="4" ry="2.5" fill="#f43f5e" opacity="0.45"/>
          <path d="M 254 112 Q 260 122 266 112" stroke="#be123c" stroke-width="2.5" fill="#fda4af" stroke-linecap="round"/>
        </g>

        <!-- HỌC SINH 3: BÉ TRAI BÊN PHẢI (Cười tươi chạy tiến tới hoặc phối hợp nhịp nhàng) -->
        <g filter="url(#softShadow)">
          <!-- Chân sải bước -->
          <path d="M 370 240 L 350 295" stroke="#2563eb" stroke-width="14" stroke-linecap="round"/>
          <path d="M 338 292 Q 352 282 365 295 L 363 308 L 332 308 Z" fill="url(#shoeGrad)"/>
          <rect x="332" y="305" width="33" height="4" fill="#ffffff" rx="2"/>

          <path d="M 390 240 L 410 290" stroke="#2563eb" stroke-width="14" stroke-linecap="round"/>
          <path d="M 398 290 Q 412 280 426 292 L 424 306 L 392 306 Z" fill="url(#shoeGrad)"/>
          <rect x="392" y="303" width="34" height="4" fill="#ffffff" rx="2"/>

          <!-- Quần xanh sọc trắng -->
          <path d="M 360 200 L 355 245 L 405 245 L 400 200 Z" fill="url(#pantsGrad)"/>
          <line x1="357" y1="205" x2="353" y2="242" stroke="#ffffff" stroke-width="2.5"/>
          <line x1="403" y1="205" x2="407" y2="242" stroke="#ffffff" stroke-width="2.5"/>

          <!-- Áo thể thao trắng viền xanh -->
          <path d="M 365 135 L 360 205 L 400 205 L 395 135 Z" fill="url(#shirtGrad)"/>
          <path d="M 365 135 Q 380 145 395 135 L 392 150 Q 380 158 368 150 Z" fill="#2563eb"/>

          <!-- Cánh tay dang rộng vui tươi -->
          <path d="M 365 140 Q 335 155 315 160" stroke="url(#skinGrad)" stroke-width="13" stroke-linecap="round"/>
          <circle cx="313" cy="160" r="7" fill="url(#skinGrad)"/>
          <path d="M 365 140 L 350 150" stroke="#2563eb" stroke-width="15" stroke-linecap="round"/>

          <path d="M 395 140 Q 425 155 440 160" stroke="url(#skinGrad)" stroke-width="13" stroke-linecap="round"/>
          <circle cx="442" cy="160" r="7" fill="url(#skinGrad)"/>
          <path d="M 395 140 L 410 150" stroke="#2563eb" stroke-width="15" stroke-linecap="round"/>

          <!-- Đầu & Khuôn mặt bé trai -->
          <circle cx="380" cy="100" r="28" fill="url(#headGrad)"/>
          <path d="M 353 92 Q 380 60 407 92 Q 395 78 380 78 Q 365 78 353 92 Z" fill="url(#hairGradBoy)"/>
          <circle cx="372" cy="100" r="3.5" fill="#0f172a"/>
          <circle cx="371" cy="98" r="1.5" fill="#ffffff"/>
          <circle cx="388" cy="100" r="3.5" fill="#0f172a"/>
          <circle cx="387" cy="98" r="1.5" fill="#ffffff"/>
          <ellipse cx="365" cy="108" rx="4" ry="2.5" fill="#f43f5e" opacity="0.4"/>
          <ellipse cx="395" cy="108" rx="4" ry="2.5" fill="#f43f5e" opacity="0.4"/>
          <path d="M 375 112 Q 380 120 385 112" stroke="#991b1b" stroke-width="2" fill="none" stroke-linecap="round"/>
        </g>
      </svg>
    `.trim();
  }

  // 2. CHẾ ĐỘ TẬP LUYỆN CẶP ĐÔI (2 HỌC SINH ĐỐI DIỆN HƯỚNG DẪN NHAU)
  if (isPairExercise) {
    return `
      <svg xmlns="http://www.w3.org/2000/svg" width="450" height="360" viewBox="0 0 450 360" style="background: transparent;">
        ${commonDefs}
        
        <ellipse cx="140" cy="315" rx="40" ry="9" fill="#94a3b8" opacity="0.3"/>
        <ellipse cx="310" cy="315" rx="40" ry="9" fill="#94a3b8" opacity="0.3"/>

        <!-- Học sinh A (Nam) bên trái -->
        <g filter="url(#softShadow)">
          <path d="M 125 240 L 120 300" stroke="#2563eb" stroke-width="15" stroke-linecap="round"/>
          <path d="M 105 295 Q 120 285 135 298 L 133 312 L 100 312 Z" fill="url(#shoeGrad)"/>
          <rect x="100" y="309" width="35" height="4" fill="#ffffff" rx="2"/>

          <path d="M 155 240 L 160 300" stroke="#2563eb" stroke-width="15" stroke-linecap="round"/>
          <path d="M 148 295 Q 165 285 178 298 L 176 312 L 142 312 Z" fill="url(#shoeGrad)"/>
          <rect x="142" y="309" width="36" height="4" fill="#ffffff" rx="2"/>

          <path d="M 115 195 L 110 245 L 170 245 L 165 195 Z" fill="url(#pantsGrad)"/>
          <line x1="112" y1="200" x2="108" y2="242" stroke="#ffffff" stroke-width="3"/>
          <line x1="168" y1="200" x2="172" y2="242" stroke="#ffffff" stroke-width="3"/>

          <path d="M 120 135 L 115 200 L 165 200 L 160 135 Z" fill="url(#shirtGrad)"/>
          <path d="M 120 135 Q 140 148 160 135 L 157 150 Q 140 160 123 150 Z" fill="#2563eb"/>

          <!-- Tay phải đưa ra cùng tập -->
          <path d="M 160 140 Q 195 155 220 155" stroke="url(#skinGrad)" stroke-width="14" stroke-linecap="round"/>
          <circle cx="222" cy="155" r="7" fill="url(#skinGrad)"/>
          <path d="M 120 140 Q 100 160 110 185" stroke="url(#skinGrad)" stroke-width="14" stroke-linecap="round"/>

          <circle cx="140" cy="100" r="28" fill="url(#headGrad)"/>
          <path d="M 113 92 Q 140 60 167 92 Q 155 78 140 78 Q 125 78 113 92 Z" fill="url(#hairGradBoy)"/>
          <circle cx="132" cy="100" r="3.5" fill="#0f172a"/>
          <circle cx="148" cy="100" r="3.5" fill="#0f172a"/>
          <ellipse cx="125" cy="108" rx="4" ry="2.5" fill="#f43f5e" opacity="0.4"/>
          <ellipse cx="155" cy="108" rx="4" ry="2.5" fill="#f43f5e" opacity="0.4"/>
          <path d="M 135 112 Q 140 120 145 112" stroke="#991b1b" stroke-width="2" fill="none" stroke-linecap="round"/>
        </g>

        <!-- Học sinh B (Nữ) bên phải đối diện -->
        <g filter="url(#softShadow)">
          <path d="M 295 240 L 290 300" stroke="#2563eb" stroke-width="15" stroke-linecap="round"/>
          <path d="M 275 295 Q 290 285 305 298 L 303 312 L 270 312 Z" fill="url(#shoeGrad)"/>
          <rect x="270" y="309" width="35" height="4" fill="#ffffff" rx="2"/>

          <path d="M 325 240 L 330 300" stroke="#2563eb" stroke-width="15" stroke-linecap="round"/>
          <path d="M 318 295 Q 335 285 348 298 L 346 312 L 312 312 Z" fill="url(#shoeGrad)"/>
          <rect x="312" y="309" width="36" height="4" fill="#ffffff" rx="2"/>

          <path d="M 285 195 L 280 245 L 340 245 L 335 195 Z" fill="url(#pantsGrad)"/>
          <line x1="282" y1="200" x2="278" y2="242" stroke="#ffffff" stroke-width="3"/>
          <line x1="338" y1="200" x2="342" y2="242" stroke="#ffffff" stroke-width="3"/>

          <path d="M 290 135 L 285 200 L 335 200 L 330 135 Z" fill="url(#shirtGrad)"/>
          <path d="M 290 135 Q 310 148 330 135 L 327 150 Q 310 160 293 150 Z" fill="#2563eb"/>

          <!-- Tay trái đưa ra đối diện tương tác -->
          <path d="M 290 140 Q 255 155 230 155" stroke="url(#skinGrad)" stroke-width="14" stroke-linecap="round"/>
          <circle cx="228" cy="155" r="7" fill="url(#skinGrad)"/>
          <path d="M 330 140 Q 350 160 340 185" stroke="url(#skinGrad)" stroke-width="14" stroke-linecap="round"/>

          <circle cx="310" cy="100" r="28" fill="url(#headGrad)"/>
          <path d="M 283 95 Q 310 62 337 95 Q 325 80 310 82 Q 295 80 283 95 Z" fill="url(#hairGradGirl)"/>
          <ellipse cx="278" cy="98" rx="7" ry="12" fill="url(#hairGradGirl)" transform="rotate(-15 278 98)"/>
          <circle cx="280" cy="92" r="3.5" fill="#ec4899"/>
          <ellipse cx="342" cy="98" rx="7" ry="12" fill="url(#hairGradGirl)" transform="rotate(15 342 98)"/>
          <circle cx="340" cy="92" r="3.5" fill="#ec4899"/>

          <circle cx="302" cy="100" r="3.5" fill="#0f172a"/>
          <circle cx="318" cy="100" r="3.5" fill="#0f172a"/>
          <ellipse cx="295" cy="108" rx="4" ry="2.5" fill="#f43f5e" opacity="0.45"/>
          <ellipse cx="325" cy="108" rx="4" ry="2.5" fill="#f43f5e" opacity="0.45"/>
          <path d="M 305 112 Q 310 120 315 112" stroke="#be123c" stroke-width="2" fill="none" stroke-linecap="round"/>
        </g>
      </svg>
    `.trim();
  }

  // 3. CHẾ ĐỘ CÁ NHÂN (1 HỌC SINH):
  // ĐẶC BIỆT NẾU LÀ ĐỘNG TÁC THĂNG BẰNG / LUYỆN TẬP CÁ NHÂN:
  // TÁI TẠO CHÍNH XÁC 100% PHONG CÁCH HÌNH MẪU CỦA NGƯỜI DÙNG:
  // Cậu bé đứng thăng bằng trên 1 chân, chân kia nâng ngang thẳng ra bên, 2 tay dang ngang thăng bằng,
  // áo polo trắng viền xanh, quần xanh sọc trắng, giày nâu đế cao su trắng, nền trong suốt 100% KHÔNG CHỮ!
  const isBalancePose =
    nameLower.includes('thăng bằng') ||
    nameLower.includes('nâng chân') ||
    nameLower.includes('cá nhân') ||
    nameLower.includes('đá chân') ||
    nameLower.includes('chân');

  const isStretchingPose = nameLower.includes('vươn') || nameLower.includes('thở') || nameLower.includes('bài thể dục');
  const isArmsPose = nameLower.includes('tay') || nameLower.includes('dang ngang');
  const isWalkingPose = nameLower.includes('đi đều') || nameLower.includes('chạy');

  let bodyPose = '';

  if (isBalancePose) {
    // ĐÚNG PHONG CÁCH ẢNH MẪU NGƯỜI DÙNG TẢI LÊN
    bodyPose = `
      <!-- Hai cánh tay dang ngang hoàn hảo thăng bằng cơ thể -->
      <path d="M 180 185 L 75 185" stroke="url(#skinGrad)" stroke-width="20" stroke-linecap="round"/>
      <path d="M 180 185 L 140 185" stroke="#2563eb" stroke-width="24" stroke-linecap="round"/>
      <circle cx="68" cy="185" r="11" fill="url(#skinGrad)"/>

      <path d="M 230 185 L 335 185" stroke="url(#skinGrad)" stroke-width="20" stroke-linecap="round"/>
      <path d="M 230 185 L 270 185" stroke="#2563eb" stroke-width="24" stroke-linecap="round"/>
      <circle cx="342" cy="185" r="11" fill="url(#skinGrad)"/>

      <!-- Thân người & Áo polo thể thao trắng viền cổ xanh -->
      <path d="M 175 175 L 165 265 L 245 265 L 235 175 Z" fill="url(#shirtGrad)" filter="url(#softShadow)"/>
      <path d="M 175 175 Q 205 190 235 175 L 230 205 Q 205 218 180 205 Z" fill="#2563eb"/>
      <line x1="205" y1="175" x2="205" y2="200" stroke="#2563eb" stroke-width="3"/>

      <!-- Quần dài thể thao PE xanh dương với sọc trắng bên hông -->
      <path d="M 163 260 L 155 315 L 205 315 L 210 280 L 215 315 L 247 295 L 245 260 Z" fill="url(#pantsGrad)" filter="url(#softShadow)"/>
      <line x1="160" y1="265" x2="152" y2="310" stroke="#ffffff" stroke-width="3.5" stroke-linecap="round"/>

      <!-- Chân trụ (Chân phải) đứng thẳng vững vàng trên mặt đất -->
      <path d="M 195 310 L 195 375" stroke="#2563eb" stroke-width="22" stroke-linecap="round"/>
      <path d="M 175 372 Q 195 360 215 374 L 212 392 L 170 392 Z" fill="url(#shoeGrad)" filter="url(#softShadow)"/>
      <rect x="168" y="388" width="48" height="6" rx="3" fill="#ffffff"/>

      <!-- Chân lăng (Chân trái) nâng ngang sang bên chuẩn xác theo mẫu -->
      <path d="M 225 290 L 305 265" stroke="#2563eb" stroke-width="22" stroke-linecap="round"/>
      <line x1="228" y1="278" x2="305" y2="256" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/>
      <!-- Giày chân lăng màu nâu đế trắng -->
      <g transform="rotate(-15 310 270)">
        <path d="M 305 260 Q 325 248 335 272 L 325 285 L 295 272 Z" fill="url(#shoeGrad)" filter="url(#softShadow)"/>
        <rect x="300" y="270" width="38" height="6" rx="3" fill="#ffffff"/>
      </g>
    `;
  } else if (isStretchingPose) {
    // Vươn thở: Hai tay vươn chữ V
    bodyPose = `
      <path d="M 175 180 Q 130 115 110 75" stroke="url(#skinGrad)" stroke-width="22" stroke-linecap="round"/>
      <path d="M 175 180 L 150 145" stroke="#2563eb" stroke-width="26" stroke-linecap="round"/>
      <circle cx="106" cy="70" r="13" fill="url(#skinGrad)"/>

      <path d="M 235 180 Q 280 115 300 75" stroke="url(#skinGrad)" stroke-width="22" stroke-linecap="round"/>
      <path d="M 235 180 L 260 145" stroke="#2563eb" stroke-width="26" stroke-linecap="round"/>
      <circle cx="304" cy="70" r="13" fill="url(#skinGrad)"/>

      <path d="M 175 175 L 165 265 L 245 265 L 235 175 Z" fill="url(#shirtGrad)" filter="url(#softShadow)"/>
      <path d="M 175 175 Q 205 190 235 175 L 230 205 Q 205 218 180 205 Z" fill="#2563eb"/>

      <path d="M 165 260 L 150 320 L 200 320 L 205 285 L 210 320 L 260 320 L 245 260 Z" fill="url(#pantsGrad)" filter="url(#softShadow)"/>
      <line x1="162" y1="265" x2="148" y2="315" stroke="#ffffff" stroke-width="3.5" stroke-linecap="round"/>
      <line x1="248" y1="265" x2="262" y2="315" stroke="#ffffff" stroke-width="3.5" stroke-linecap="round"/>

      <!-- Hai chân dang rộng bằng vai -->
      <path d="M 175 320 L 165 375" stroke="#2563eb" stroke-width="22" stroke-linecap="round"/>
      <path d="M 145 372 Q 165 360 185 374 L 182 392 L 140 392 Z" fill="url(#shoeGrad)"/>
      <rect x="138" y="388" width="48" height="6" rx="3" fill="#ffffff"/>

      <path d="M 235 320 L 245 375" stroke="#2563eb" stroke-width="22" stroke-linecap="round"/>
      <path d="M 225 372 Q 245 360 265 374 L 262 392 L 220 392 Z" fill="url(#shoeGrad)"/>
      <rect x="218" y="388" width="48" height="6" rx="3" fill="#ffffff"/>
    `;
  } else if (isWalkingPose) {
    // Đi đều / Chạy tiếp sức
    bodyPose = `
      <path d="M 235 180 Q 260 200 270 170 L 250 145" stroke="url(#skinGrad)" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="250" cy="145" r="12" fill="url(#skinGrad)"/>

      <path d="M 175 180 Q 150 205 125 225" stroke="url(#skinGrad)" stroke-width="20" stroke-linecap="round"/>
      <circle cx="125" cy="225" r="12" fill="url(#skinGrad)"/>

      <path d="M 175 175 L 165 265 L 245 265 L 235 175 Z" fill="url(#shirtGrad)" filter="url(#softShadow)"/>
      <path d="M 175 175 Q 205 190 235 175 L 230 205 Q 205 218 180 205 Z" fill="#2563eb"/>

      <path d="M 165 260 L 145 315 L 190 315 L 205 285 L 220 315 L 260 310 L 245 260 Z" fill="url(#pantsGrad)" filter="url(#softShadow)"/>
      
      <path d="M 230 310 L 255 350 L 260 380" stroke="#2563eb" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M 245 375 Q 265 360 285 380 L 280 392 L 235 392 Z" fill="url(#shoeGrad)"/>
      <rect x="235" y="388" width="48" height="6" rx="3" fill="#ffffff"/>

      <path d="M 165 315 L 155 375" stroke="#2563eb" stroke-width="20" stroke-linecap="round"/>
      <path d="M 140 370 Q 155 355 175 375 L 171 390 L 130 390 Z" fill="url(#shoeGrad)"/>
      <rect x="130" y="386" width="44" height="6" rx="3" fill="#ffffff"/>
    `;
  } else {
    // Động tác tay / đứng nghiêm chuẩn
    bodyPose = `
      <path d="M 175 180 L 80 180" stroke="url(#skinGrad)" stroke-width="20" stroke-linecap="round"/>
      <path d="M 175 180 L 140 180" stroke="#2563eb" stroke-width="24" stroke-linecap="round"/>
      <circle cx="72" cy="180" r="12" fill="url(#skinGrad)"/>

      <path d="M 235 180 L 330 180" stroke="url(#skinGrad)" stroke-width="20" stroke-linecap="round"/>
      <path d="M 235 180 L 270 180" stroke="#2563eb" stroke-width="24" stroke-linecap="round"/>
      <circle cx="338" cy="180" r="12" fill="url(#skinGrad)"/>

      <path d="M 175 175 L 165 265 L 245 265 L 235 175 Z" fill="url(#shirtGrad)" filter="url(#softShadow)"/>
      <path d="M 175 175 Q 205 190 235 175 L 230 205 Q 205 218 180 205 Z" fill="#2563eb"/>

      <path d="M 165 260 L 155 320 L 200 320 L 205 285 L 210 320 L 255 320 L 245 260 Z" fill="url(#pantsGrad)" filter="url(#softShadow)"/>
      <line x1="160" y1="265" x2="152" y2="315" stroke="#ffffff" stroke-width="3.5" stroke-linecap="round"/>
      <line x1="250" y1="265" x2="258" y2="315" stroke="#ffffff" stroke-width="3.5" stroke-linecap="round"/>

      <path d="M 180 320 L 180 375" stroke="#2563eb" stroke-width="20" stroke-linecap="round"/>
      <path d="M 165 372 Q 180 362 198 374 L 195 390 L 158 390 Z" fill="url(#shoeGrad)"/>
      <rect x="156" y="386" width="40" height="6" rx="3" fill="#ffffff"/>

      <path d="M 230 320 L 230 375" stroke="#2563eb" stroke-width="20" stroke-linecap="round"/>
      <path d="M 215 372 Q 230 362 248 374 L 245 390 L 208 390 Z" fill="url(#shoeGrad)"/>
      <rect x="206" y="386" width="40" height="6" rx="3" fill="#ffffff"/>
    `;
  }

  // Khung SVG 1 học sinh chuẩn mẫu: NỀN TRONG SUỐT 100%, TUYỆT ĐỐI KHÔNG CÓ TEXT/CHỮ
  return `
    <svg xmlns="http://www.w3.org/2000/svg" width="410" height="420" viewBox="0 0 410 420" style="background: transparent;">
      ${commonDefs}
      
      <!-- Cổ học sinh -->
      <path d="M 193 150 L 193 180 Q 205 185 217 180 L 217 150 Z" fill="url(#skinGrad)"/>
      
      <!-- Tư thế thân thể & tay chân theo động tác -->
      ${bodyPose}
      
      <!-- Đầu và khuôn mặt anime chuẩn mẫu SGK Kết Nối Tri Thức -->
      <g filter="url(#softShadow)">
        <circle cx="205" cy="105" r="46" fill="url(#headGrad)"/>
        
        <!-- Tai -->
        <circle cx="158" cy="108" r="11" fill="url(#headGrad)"/>
        <circle cx="252" cy="108" r="11" fill="url(#headGrad)"/>
        
        <!-- Mái tóc đen cắt tỉa gọn gàng chuẩn học sinh tiểu học -->
        <path d="M 155 98 Q 170 48 205 48 Q 240 48 255 98 Q 235 76 205 78 Q 175 76 155 98 Z" fill="url(#hairGradBoy)"/>
        
        <!-- Đôi mắt to tròn anime với tròng đen và điểm sáng long lanh -->
        <ellipse cx="188" cy="105" rx="8" ry="11" fill="#ffffff"/>
        <circle cx="189" cy="105" r="5.5" fill="#0f172a"/>
        <circle cx="187" cy="101" r="2.2" fill="#ffffff"/>
        <circle cx="191" cy="107" r="1" fill="#ffffff"/>

        <ellipse cx="222" cy="105" rx="8" ry="11" fill="#ffffff"/>
        <circle cx="221" cy="105" r="5.5" fill="#0f172a"/>
        <circle cx="219" cy="101" r="2.2" fill="#ffffff"/>
        <circle cx="223" cy="107" r="1" fill="#ffffff"/>
        
        <!-- Lông mày thanh tú -->
        <path d="M 180 90 Q 190 86 198 90" stroke="#1e293b" stroke-width="2.5" stroke-linecap="round" fill="none"/>
        <path d="M 212 90 Q 220 86 230 90" stroke="#1e293b" stroke-width="2.5" stroke-linecap="round" fill="none"/>
        
        <!-- Mũi nhỏ -->
        <path d="M 202 112 Q 205 115 208 112" stroke="#ea580c" stroke-width="2" stroke-linecap="round" fill="none"/>
        
        <!-- Nụ cười tươi thân thiện -->
        <path d="M 194 124 Q 205 136 216 124" stroke="#991b1b" stroke-width="2.5" stroke-linecap="round" fill="#be123c"/>
        <path d="M 199 126 Q 205 129 211 126" stroke="#ffffff" stroke-width="2" stroke-linecap="round" fill="none"/>
        
        <!-- Má hồng rạng rỡ -->
        <ellipse cx="174" cy="116" rx="7" ry="4.5" fill="#f43f5e" opacity="0.4"/>
        <ellipse cx="236" cy="116" rx="7" ry="4.5" fill="#f43f5e" opacity="0.4"/>
      </g>
    </svg>
  `.trim();
}

// API: Tạo ảnh minh họa phân thế chuẩn SGK 2D Vector (không dùng model trả phí)
app.post('/api/ai/generate-3d-cartoon', async (req: Request, res: Response) => {
  const {
    movementName,
    grade = 1,
    description = '',
    gender = 'male',
    characterMode = 'single',
  } = req.body;
  const safeName = movementName || 'Động tác thể dục';

  const nameLower = safeName.toLowerCase();
  const isMultiplayerGame =
    characterMode === 'group' ||
    nameLower.includes('trò chơi') ||
    nameLower.includes('tiếp sức') ||
    nameLower.includes('mèo đuổi chuột') ||
    nameLower.includes('vòng tròn') ||
    nameLower.includes('kéo co') ||
    nameLower.includes('cướp cờ') ||
    nameLower.includes('chuyền bóng') ||
    nameLower.includes('đổi chỗ') ||
    nameLower.includes('nhóm') ||
    (description && (description.toLowerCase().includes('trò chơi') || description.toLowerCase().includes('nhiều người')));

  const effectiveMode = characterMode === 'group' || isMultiplayerGame ? 'group' : characterMode === 'pair' ? 'pair' : 'single';

  const rawSvg = generateSgk2dSequenceSvg(safeName, grade, effectiveMode, gender);
  const svgDataUrl = `data:image/svg+xml;utf8,${encodeURIComponent(rawSvg)}`;

  return res.json({
    success: true,
    source: 'sgk-2d-vector-sequence',
    imageUrl: svgDataUrl,
    svgRaw: rawSvg,
    movementName: safeName,
    style: 'sgk_vector',
    characterMode: effectiveMode
  });
});

// API: Phân tích & thiết kế thông số khớp động tác chuẩn SGK bằng Gemini 4 Hydrogen (cho Studio Tạo Ảnh Mới HD/2K/4K)
app.post('/api/ai/compose-hd-illustration', async (req: Request, res: Response) => {
  const {
    movementName = 'Động tác thể dục',
    grade = '1',
    sceneMode = 'sequence_5',
    gender = 'male',
    equipment = 'none',
    customDescription = '',
  } = req.body || {};

  if (!aiClient) {
    return res.json({
      success: true,
      source: 'deterministic-kinematic-engine',
      useLocalPreset: true,
    });
  }

  try {
    const prompt = `Bạn là chuyên gia Giáo dục thể chất Tiểu học Việt Nam (Chương trình GDPT 2018, Bộ Kết nối tri thức với cuộc sống).
Hãy thiết kế cấu trúc các tư thế phân thế động tác bằng tọa độ góc khớp để hệ thống đồ họa vector vẽ tranh minh họa SGK Khối ${grade}:
- Tên bài / động tác: "${movementName}"
- Chế độ bố cục: "${sceneMode}" (sequence_5 = 5 bước TTCB -> Nhịp 1 -> Nhịp 2 -> Nhịp 3 -> Nhịp 4; single_pose = 1 tư thế chuẩn trọng tâm; pair_practice = 2 học sinh tập cặp đôi; group_game = trò chơi vận động tập thể)
- Nhân vật chính: ${gender === 'female' ? 'Học sinh nữ' : 'Học sinh nam'}
- Dụng cụ: "${equipment}" (none/stick/hoop/ball/rope/cone/flag)
${customDescription ? `- Yêu cầu/mô tả chi tiết của giáo viên: "${customDescription}"` : ''}

Quy ước góc khớp (đơn vị độ):
- facing: "front" (nhìn chính diện), "profile_right" (nghiêng phải — dùng cho chạy, bật xa, cúi gập bụng sâu, cặp đôi bên trái), hoặc "profile_left" (cặp đôi bên phải).
- torsoTiltDeg: -35 đến +35 (nghiêng lườn sang trái là âm, sang phải là dương, đứng thẳng = 0).
- torsoForwardBend: 0 đến 1 (0 = thẳng, 0.9 = cúi gập sâu chạm mũi chân).
- kneeSquat: 0 đến 1 (0 = thẳng gối, 0.7 = khuỵu gối sâu).
- heelRaisePx: 0 đến 20 (0 = chân chạm sàn, 14 = kiễng gót, 20 = bật nhảy lên không).
- Arm (0 = buông dọc thân, 90 = dang ngang/đưa thẳng trước, 145 = vươn chữ V, 170 = giơ thẳng lên cao, -25 = bắt chéo trước ngực; elbowDeg: 0 = thẳng tay, 95 = chống hông hoặc gập khuỷu, -35 = vỗ tay trên đầu).
- Leg (hipDeg: 0 = đứng khép, 20 = bước rộng/đưa chân lên, 75 = nâng cao đùi; kneeDeg: 0 = thẳng, 80 = gập gối).
- motionArc: "none" | "arms_up" | "arms_down" | "arms_out" | "clap" | "side_left" | "side_right" | "bend_down" | "hop_up" | "run_forward" | "throw_ball".
- gameType (nếu sceneMode là group_game): "relay" | "circle" | "tug_of_war" | "rabbit_hop" | "ball_pass" | "cone_run".

Hãy xuất ra JSON chính xác sư phạm, ngắn gọn, dễ hiểu cho học sinh tiểu học.`;

    const aiResponse = await aiClient.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            subtitle: { type: Type.STRING },
            equipment: { type: Type.STRING },
            gameType: { type: Type.STRING },
            bottomBadge: { type: Type.STRING },
            bottomNote: { type: Type.STRING },
            poses: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  label: { type: Type.STRING },
                  caption: { type: Type.STRING },
                  facing: { type: Type.STRING },
                  torsoTiltDeg: { type: Type.NUMBER },
                  torsoForwardBend: { type: Type.NUMBER },
                  kneeSquat: { type: Type.NUMBER },
                  heelRaisePx: { type: Type.NUMBER },
                  headTiltDeg: { type: Type.NUMBER },
                  leftUpperDeg: { type: Type.NUMBER },
                  leftElbowDeg: { type: Type.NUMBER },
                  rightUpperDeg: { type: Type.NUMBER },
                  rightElbowDeg: { type: Type.NUMBER },
                  leftHipDeg: { type: Type.NUMBER },
                  leftKneeDeg: { type: Type.NUMBER },
                  rightHipDeg: { type: Type.NUMBER },
                  rightKneeDeg: { type: Type.NUMBER },
                  palmFacing: { type: Type.STRING },
                  motionArc: { type: Type.STRING },
                },
                required: ['label', 'caption', 'leftUpperDeg', 'leftElbowDeg', 'rightUpperDeg', 'rightElbowDeg', 'leftHipDeg', 'leftKneeDeg', 'rightHipDeg', 'rightKneeDeg']
              }
            }
          },
          required: ['title', 'subtitle', 'bottomNote', 'poses']
        }
      }
    });

    const parsed = JSON.parse(aiResponse.text || '{}');
    if (Array.isArray(parsed?.poses) && parsed.poses.length > 0) {
      return res.json({
        success: true,
        source: 'gemini-4-hydrogen',
        useLocalPreset: false,
        spec: {
          title: parsed.title || movementName,
          subtitle: parsed.subtitle || `Minh họa kỹ thuật chuẩn SGK GDTC Khối ${grade} · Bộ Kết nối tri thức`,
          grade: (['1', '2', '3', '4', '5'].includes(String(grade)) ? String(grade) : '1') as '1' | '2' | '3' | '4' | '5',
          sceneMode,
          gender,
          equipment: equipment !== 'none' ? equipment : (parsed.equipment || 'none'),
          gameType: parsed.gameType || undefined,
          bottomBadge: parsed.bottomBadge || 'NHỊP 5, 6, 7, 8',
          bottomNote: parsed.bottomNote || 'Thực hiện như nhịp 1, 2, 3, 4, nhưng đổi chân.',
          poses: parsed.poses
        }
      });
    }
  } catch (err: any) {
    console.warn('Compose HD illustration notice, using local preset fallback:', err?.message);
  }

  return res.json({
    success: true,
    source: 'deterministic-kinematic-engine',
    useLocalPreset: true,
  });
});

// ============================================================================
// PERSISTENT USER ACCOUNTS, AUTHENTICATION & WORKSPACE SYNC (SCRYPT + HMAC)
// ============================================================================
const DATA_DIR = path.join(__dirname, '.data');
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const WORKSPACES_DIR = path.join(DATA_DIR, 'workspaces');
const SECRET_FILE = path.join(DATA_DIR, '.session_secret');
const RECOVERY_CODES_FILE = path.join(DATA_DIR, 'recovery_codes.json');
const REG_NOTIFICATIONS_FILE = path.join(DATA_DIR, 'registration_notifications.json');
const LICENSE_KEYS_FILE = path.join(DATA_DIR, 'license_keys.json');
const PAYMENT_REQUESTS_FILE = path.join(DATA_DIR, 'payment_requests.json');
const USAGE_ANALYTICS_FILE = path.join(DATA_DIR, 'usage_analytics.json');
const BANNER_CONFIG_FILE = path.join(DATA_DIR, 'banner_config.json');
const ADMIN_NOTIFICATION_EMAIL = 'lehung840110@gmail.com';
const TRIAL_DURATION_DAYS = 120;
const DAY_MS = 24 * 60 * 60 * 1000;

interface StoredUser {
  id: string;
  email: string;
  fullName: string;
  schoolName: string;
  role: 'teacher' | 'admin';
  passwordHash: string;
  authMethod?: 'google' | 'email_passwordless' | 'password';
  createdAt: number;
  lastLoginAt: number;
  trialStartedAt?: number;
  trialEndsAt?: number;
  paidUntil?: number;
  paidPlanId?: 'week_1' | 'month_1' | 'semester_1' | 'year_1';
  paidPlanLabel?: string;
  weekDownloadQuota?: number;
  unlockedWeeks?: number[];
  unlockedFeatures?: string[];
  extraFreeWeeks?: number;
  reopenGrantCount?: number;
  reopenNoticeAtMs?: number;
  reopenNoticeText?: string;
  registrationConfirmed?: boolean;
  confirmedAt?: number;
}

interface StoredLicenseKey {
  code: string;
  planId: 'week_1' | 'month_1' | 'semester_1' | 'year_1';
  planLabel: string;
  durationDays: number;
  priceVnd: number;
  targetEmail?: string;
  note?: string;
  createdAt: number;
  createdBy: string;
  redeemedAt?: number;
  redeemedByEmail?: string;
}

interface StoredPaymentProofRequest {
  id: string;
  userId: string;
  email: string;
  fullName: string;
  schoolName: string;
  planId: 'week_1' | 'month_1' | 'semester_1' | 'year_1';
  scopeLabel: string;
  gradeLabel: string;
  amountVnd: number;
  transferNote: string;
  proofImageDataUrl: string;
  viewToken?: string;
  createdAt: number;
  status: 'pending' | 'approved';
  licenseCode?: string;
  activationLink?: string;
  approvedAt?: number;
  approvedBy?: string;
  activationEmailSent?: boolean;
  activationEmailSentAt?: number;
}

interface StoredRecoveryCode {
  email: string;
  codeHash: string;
  expiresAt: number;
  createdAt: number;
  attempts: number;
}

interface RegistrationNotificationRecord {
  id: string;
  userId: string;
  email: string;
  fullName: string;
  schoolName: string;
  notifyEmail: string;
  confirmationCode: string;
  registeredAt: number;
  emailSent: boolean;
  emailSentAt?: number;
  gmailMessageId?: string;
  sentByEmail?: string;
  confirmed: boolean;
  confirmedAt?: number;
  confirmedBy?: string;
}

function ensureAuthStorage() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(WORKSPACES_DIR)) fs.mkdirSync(WORKSPACES_DIR, { recursive: true });
  if (!fs.existsSync(USERS_FILE)) fs.writeFileSync(USERS_FILE, '[]', 'utf8');
  if (!fs.existsSync(RECOVERY_CODES_FILE)) fs.writeFileSync(RECOVERY_CODES_FILE, '[]', 'utf8');
  if (!fs.existsSync(REG_NOTIFICATIONS_FILE)) fs.writeFileSync(REG_NOTIFICATIONS_FILE, '[]', 'utf8');
  if (!fs.existsSync(LICENSE_KEYS_FILE)) fs.writeFileSync(LICENSE_KEYS_FILE, '[]', 'utf8');
  if (!fs.existsSync(PAYMENT_REQUESTS_FILE)) fs.writeFileSync(PAYMENT_REQUESTS_FILE, '[]', 'utf8');
  if (!fs.existsSync(USAGE_ANALYTICS_FILE)) {
    fs.writeFileSync(
      USAGE_ANALYTICS_FILE,
      JSON.stringify({ totalVisits: 0, dailyVisits: {}, uniqueVisitors: {}, sessions: {}, updatedAt: Date.now() }, null, 2),
      'utf8'
    );
  }
}

interface ActiveSessionPresence {
  sessionKey: string;
  clientId: string;
  isGuest: boolean;
  userId?: string;
  email?: string;
  fullName?: string;
  schoolName?: string;
  role?: 'teacher' | 'admin';
  deviceType: 'mobile' | 'desktop';
  activeTab: string;
  firstSeenAt: number;
  lastSeenAt: number;
  visitsCount: number;
}

interface UsageAnalyticsStore {
  totalVisits: number;
  dailyVisits: Record<string, number>;
  uniqueVisitors: Record<string, number>;
  sessions: Record<string, ActiveSessionPresence>;
  updatedAt: number;
}

let usageAnalyticsCache: UsageAnalyticsStore | null = null;
const recentVisitCooldownByClient = new Map<string, number>();

function getVietnamDayKey(ts: number = Date.now()): string {
  const vnTime = new Date(ts + 7 * 60 * 60 * 1000);
  const y = vnTime.getUTCFullYear();
  const m = String(vnTime.getUTCMonth() + 1).padStart(2, '0');
  const d = String(vnTime.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function readUsageAnalytics(): UsageAnalyticsStore {
  if (usageAnalyticsCache) return usageAnalyticsCache;
  ensureAuthStorage();
  try {
    const raw = fs.readFileSync(USAGE_ANALYTICS_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    usageAnalyticsCache = {
      totalVisits: Number.isFinite(Number(parsed?.totalVisits)) ? Math.max(0, Number(parsed.totalVisits)) : 0,
      dailyVisits: parsed?.dailyVisits && typeof parsed.dailyVisits === 'object' ? parsed.dailyVisits : {},
      uniqueVisitors: parsed?.uniqueVisitors && typeof parsed.uniqueVisitors === 'object' ? parsed.uniqueVisitors : {},
      sessions: parsed?.sessions && typeof parsed.sessions === 'object' ? parsed.sessions : {},
      updatedAt: Number(parsed?.updatedAt) || Date.now()
    };
  } catch {
    usageAnalyticsCache = {
      totalVisits: 0,
      dailyVisits: {},
      uniqueVisitors: {},
      sessions: {},
      updatedAt: Date.now()
    };
  }
  return usageAnalyticsCache;
}

function writeUsageAnalytics(store: UsageAnalyticsStore) {
  ensureAuthStorage();
  // Prune dailyVisits to most recent 90 days
  const dayKeys = Object.keys(store.dailyVisits).sort();
  if (dayKeys.length > 90) {
    for (const oldKey of dayKeys.slice(0, dayKeys.length - 90)) {
      delete store.dailyVisits[oldKey];
    }
  }
  // Cap uniqueVisitors to 2000 most recent devices
  const visitorEntries = Object.entries(store.uniqueVisitors);
  if (visitorEntries.length > 2000) {
    visitorEntries.sort((a, b) => b[1] - a[1]);
    store.uniqueVisitors = Object.fromEntries(visitorEntries.slice(0, 2000));
  }
  // Cap sessions to 500 most recent entries
  const sessionEntries = Object.entries(store.sessions);
  if (sessionEntries.length > 500) {
    sessionEntries.sort((a, b) => (b[1]?.lastSeenAt || 0) - (a[1]?.lastSeenAt || 0));
    store.sessions = Object.fromEntries(sessionEntries.slice(0, 500));
  }
  store.updatedAt = Date.now();
  usageAnalyticsCache = store;
  try {
    const tmpFile = `${USAGE_ANALYTICS_FILE}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(store, null, 2), 'utf8');
    fs.renameSync(tmpFile, USAGE_ANALYTICS_FILE);
  } catch (err) {
    console.warn('Could not persist usage analytics:', err);
  }
}

function markUserPresenceOffline(userId?: string | null) {
  if (!userId) return;
  const store = readUsageAnalytics();
  const key = `user:${userId}`;
  if (store.sessions[key]) {
    store.sessions[key] = {
      ...store.sessions[key],
      lastSeenAt: Math.min(store.sessions[key].lastSeenAt, Date.now() - 10 * 60 * 1000)
    };
    writeUsageAnalytics(store);
  }
}

function readPaymentRequests(): StoredPaymentProofRequest[] {
  ensureAuthStorage();
  try {
    const raw = fs.readFileSync(PAYMENT_REQUESTS_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    let mutated = false;
    const normalized = parsed.map((item: StoredPaymentProofRequest) => {
      if (!item.viewToken) {
        mutated = true;
        return { ...item, viewToken: crypto.randomBytes(12).toString('hex') };
      }
      return item;
    });
    if (mutated) {
      fs.writeFileSync(PAYMENT_REQUESTS_FILE, JSON.stringify(normalized.slice(0, 200), null, 2), 'utf8');
    }
    return normalized;
  } catch {
    return [];
  }
}

function writePaymentRequests(items: StoredPaymentProofRequest[]) {
  ensureAuthStorage();
  fs.writeFileSync(PAYMENT_REQUESTS_FILE, JSON.stringify(items.slice(0, 200), null, 2), 'utf8');
}

function getSessionSecret(): string {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET !== 'CHANGE_THIS_SESSION_SECRET') {
    return process.env.SESSION_SECRET;
  }
  ensureAuthStorage();
  if (fs.existsSync(SECRET_FILE)) {
    const existing = fs.readFileSync(SECRET_FILE, 'utf8').trim();
    if (existing.length >= 32) return existing;
  }
  const generated = crypto.randomBytes(48).toString('hex');
  fs.writeFileSync(SECRET_FILE, generated, { encoding: 'utf8', mode: 0o600 });
  return generated;
}

function readJsonList<T>(filePath: string): T[] {
  ensureAuthStorage();
  try {
    const raw = fs.readFileSync(filePath, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeJsonList<T>(filePath: string, list: T[]) {
  ensureAuthStorage();
  const tmpFile = `${filePath}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(list, null, 2), 'utf8');
  fs.renameSync(tmpFile, filePath);
}

function readUsersList(): StoredUser[] {
  return readJsonList<StoredUser>(USERS_FILE);
}

function writeUsersList(users: StoredUser[]) {
  writeJsonList(USERS_FILE, users);
}

function readRecoveryCodes(): StoredRecoveryCode[] {
  return readJsonList<StoredRecoveryCode>(RECOVERY_CODES_FILE);
}

function writeRecoveryCodes(codes: StoredRecoveryCode[]) {
  writeJsonList(RECOVERY_CODES_FILE, codes);
}

function readRegistrationNotifications(): RegistrationNotificationRecord[] {
  return readJsonList<RegistrationNotificationRecord>(REG_NOTIFICATIONS_FILE);
}

function writeRegistrationNotifications(items: RegistrationNotificationRecord[]) {
  writeJsonList(REG_NOTIFICATIONS_FILE, items);
}

function readLicenseKeys(): StoredLicenseKey[] {
  return readJsonList<StoredLicenseKey>(LICENSE_KEYS_FILE);
}

function writeLicenseKeys(items: StoredLicenseKey[]) {
  writeJsonList(LICENSE_KEYS_FILE, items);
}

const SERVER_PLANS: Record<
  'week_1' | 'month_1' | 'semester_1' | 'year_1',
  { prefix: 'W1' | 'M1' | 'S1' | 'Y1'; label: string; durationDays: number; priceVnd: number }
> = {
  week_1: { prefix: 'W1', label: 'Gói Tuần (7 ngày)', durationDays: 7, priceVnd: 20000 },
  month_1: { prefix: 'M1', label: 'Gói Tháng (30 ngày)', durationDays: 30, priceVnd: 49000 },
  semester_1: { prefix: 'S1', label: 'Gói Học Kỳ (4–5 tháng)', durationDays: 135, priceVnd: 129000 },
  year_1: { prefix: 'Y1', label: 'Gói Năm Học (12 tháng)', durationDays: 365, priceVnd: 199000 }
};

const KEY_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const KEY_SIGNATURE_PEPPER = 'SMARTPLAN_GDTC_PRO_LQH_2026_V1';

function computeServerLicenseChecksum(prefix: string, tokenPart: string): string {
  const input = `${prefix.toUpperCase()}-${tokenPart.toUpperCase()}-${KEY_SIGNATURE_PEPPER}`;
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b1;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 0x01000193);
    h2 = Math.imul(h2 ^ (ch + i * 17), 0x85ebca6b);
  }
  const combined = ((h1 >>> 0) ^ (h2 >>> 0)) >>> 0;
  let out = '';
  let val = combined;
  for (let i = 0; i < 4; i++) {
    out += KEY_ALPHABET[val % KEY_ALPHABET.length];
    val = Math.floor(val / KEY_ALPHABET.length) + ((h1 >>> (i * 5)) & 31);
  }
  return out;
}

function generateServerLicenseCode(planId: 'week_1' | 'month_1' | 'semester_1' | 'year_1'): string {
  const plan = SERVER_PLANS[planId] || SERVER_PLANS.week_1;
  let randPart = '';
  for (let i = 0; i < 4; i++) {
    randPart += KEY_ALPHABET[crypto.randomInt(0, KEY_ALPHABET.length)];
  }
  const chk = computeServerLicenseChecksum(plan.prefix, randPart);
  return `GDTC-${plan.prefix}-${randPart}-${chk}`;
}

function verifyServerSignedCode(rawCode: string): {
  valid: boolean;
  normalizedCode: string;
  planId?: 'week_1' | 'month_1' | 'semester_1' | 'year_1';
} {
  const normalized = String(rawCode || '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '');
  const m = /^GDTC-(W1|M1|S1|Y1)-([A-Z0-9]{4})-([A-Z0-9]{4})$/.exec(normalized);
  if (!m) return { valid: false, normalizedCode: normalized };
  const [, prefix, randPart, chk] = m;
  if (chk !== computeServerLicenseChecksum(prefix, randPart)) {
    return { valid: false, normalizedCode: normalized };
  }
  const entry = (Object.entries(SERVER_PLANS) as Array<
    ['week_1' | 'month_1' | 'semester_1' | 'year_1', { prefix: string }]
  >).find(([, v]) => v.prefix === prefix);
  return entry ? { valid: true, normalizedCode: normalized, planId: entry[0] } : { valid: false, normalizedCode: normalized };
}

const SERVER_PLAN_RANK: Record<'week_1' | 'month_1' | 'semester_1' | 'year_1', number> = {
  week_1: 1,
  month_1: 2,
  semester_1: 3,
  year_1: 4
};

function inferPlanIdFromDays(days: number): 'week_1' | 'month_1' | 'semester_1' | 'year_1' {
  if (days >= 300) return 'year_1';
  if (days >= 100) return 'semester_1';
  if (days >= 25) return 'month_1';
  return 'week_1';
}

function computeUserSubscription(u: StoredUser) {
  const now = Date.now();
  const trialStartedAt = u.trialStartedAt || u.createdAt || now;
  const trialEndsAt = u.trialEndsAt || trialStartedAt + TRIAL_DURATION_DAYS * DAY_MS;
  const paidUntil = u.paidUntil;

  if (u.email === ADMIN_NOTIFICATION_EMAIL) {
    return {
      trialStartedAt,
      trialEndsAt,
      paidUntil,
      paidPlanId: 'year_1' as const,
      paidPlanLabel: 'Quản trị viên · Toàn quyền',
      planTier: 'admin_lifetime' as const,
      activeUntil: null as number | null,
      daysRemaining: 9999,
      hasFullAccess: true
    };
  }

  if (paidUntil && paidUntil > now) {
    const remainingPaidDays = Math.max(1, Math.ceil((paidUntil - now) / DAY_MS));
    const resolvedPlanId = u.paidPlanId || inferPlanIdFromDays(remainingPaidDays);
    const resolvedPlanLabel = u.paidPlanLabel || SERVER_PLANS[resolvedPlanId]?.label || 'Gói bản quyền';
    const isSingleWeekPlan = resolvedPlanId === 'week_1';
    const unlockedWeeks = Array.isArray(u.unlockedWeeks)
      ? Array.from(new Set(u.unlockedWeeks.filter((w) => Number.isInteger(w) && w >= 1 && w <= 35))).sort((a, b) => a - b)
      : [];
    const weekDownloadQuota = isSingleWeekPlan ? Math.max(1, Number(u.weekDownloadQuota) || 1) : undefined;
    return {
      trialStartedAt,
      trialEndsAt,
      paidUntil,
      paidPlanId: resolvedPlanId,
      paidPlanLabel: resolvedPlanLabel,
      weekDownloadQuota,
      unlockedWeeks: isSingleWeekPlan ? unlockedWeeks : undefined,
      planTier: 'paid' as const,
      activeUntil: paidUntil,
      daysRemaining: remainingPaidDays,
      hasFullAccess: true
    };
  }

  if (trialEndsAt > now) {
    return {
      trialStartedAt,
      trialEndsAt,
      paidUntil,
      paidPlanId: undefined,
      paidPlanLabel: undefined,
      weekDownloadQuota: undefined,
      unlockedWeeks: undefined,
      planTier: 'trial' as const,
      activeUntil: trialEndsAt,
      daysRemaining: Math.max(1, Math.ceil((trialEndsAt - now) / DAY_MS)),
      hasFullAccess: true
    };
  }

  return {
    trialStartedAt,
    trialEndsAt,
    paidUntil,
    paidPlanId: undefined,
    paidPlanLabel: undefined,
    weekDownloadQuota: undefined,
    unlockedWeeks: undefined,
    planTier: 'expired' as const,
    activeUntil: paidUntil && paidUntil > trialEndsAt ? paidUntil : trialEndsAt,
    daysRemaining: 0,
    hasFullAccess: false
  };
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, expectedHex] = (storedHash || '').split(':');
  if (!salt || !expectedHex) return false;
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  if (derivedBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(derivedBuf, expectedBuf);
}

function maskEmailAddress(email: string): string {
  const [local, domain] = email.split('@');
  if (!local || !domain) return email;
  if (local.length <= 2) return `${local[0] || '*'}***@${domain}`;
  return `${local.slice(0, 2)}***${local.slice(-1)}@${domain}`;
}

function signSessionToken(user: StoredUser, rememberMe = true): string {
  const ttlMs = rememberMe ? 30 * 24 * 60 * 60 * 1000 : 12 * 60 * 60 * 1000;
  const payload = Buffer.from(
    JSON.stringify({
      sub: user.id,
      email: user.email,
      exp: Date.now() + ttlMs
    }),
    'utf8'
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function parseCookies(cookieHeader?: string): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  cookieHeader.split(';').forEach((part) => {
    const idx = part.indexOf('=');
    if (idx > 0) {
      const k = part.slice(0, idx).trim();
      const v = part.slice(idx + 1).trim();
      if (k) out[k] = decodeURIComponent(v);
    }
  });
  return out;
}

function authenticateRequest(req: Request): StoredUser | null {
  const authHeader = req.headers.authorization || '';
  const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const cookies = parseCookies(req.headers.cookie);
  const token = bearerToken || cookies.gdtc_session || '';
  if (!token || !token.includes('.')) return null;

  const [payloadB64, sigB64] = token.split('.');
  if (!payloadB64 || !sigB64) return null;

  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(payloadB64)
    .digest('base64url');

  const sigBuf = Buffer.from(sigB64);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    if (!payload?.sub || !payload?.exp || Date.now() > payload.exp) return null;
    const users = readUsersList();
    return users.find((u) => u.id === payload.sub) || null;
  } catch {
    return null;
  }
}

function toPublicUser(u: StoredUser) {
  const sub = computeUserSubscription(u);
  return {
    id: u.id,
    email: u.email,
    fullName: u.fullName,
    schoolName: u.schoolName,
    role: u.email === ADMIN_NOTIFICATION_EMAIL ? 'admin' : u.role,
    authMethod: u.authMethod || 'password',
    createdAt: u.createdAt,
    lastLoginAt: u.lastLoginAt,
    registrationConfirmed: Boolean(u.registrationConfirmed),
    confirmedAt: u.confirmedAt,
    trialStartedAt: sub.trialStartedAt,
    trialEndsAt: sub.trialEndsAt,
    paidUntil: sub.paidUntil,
    paidPlanId: sub.paidPlanId,
    paidPlanLabel: sub.paidPlanLabel,
    weekDownloadQuota: sub.weekDownloadQuota,
    unlockedWeeks: sub.unlockedWeeks,
    unlockedFeatures: Array.isArray(u.unlockedFeatures) ? u.unlockedFeatures : [],
    extraFreeWeeks: Math.max(0, Number(u.extraFreeWeeks) || 0),
    reopenGrantCount: Math.max(0, Number(u.reopenGrantCount) || 0),
    reopenNoticeAtMs: Math.max(0, Number(u.reopenNoticeAtMs) || 0),
    reopenNoticeText: typeof u.reopenNoticeText === 'string' ? u.reopenNoticeText : '',
    planTier: sub.planTier,
    activeUntil: sub.activeUntil,
    daysRemaining: sub.daysRemaining,
    hasFullAccess: sub.hasFullAccess
  };
}

function isHttpsRequest(req?: Request): boolean {
  if (!req) return false;
  const forwarded = String(req.headers['x-forwarded-proto'] || '').toLowerCase();
  return Boolean(req.secure || forwarded.includes('https'));
}

function setSessionCookie(res: Response, token: string, rememberMe = true) {
  const maxAgePart = rememberMe ? `; Max-Age=${30 * 24 * 60 * 60}` : '';
  const secureAttrs = isHttpsRequest(res.req) ? '; SameSite=None; Secure' : '; SameSite=Lax';
  res.setHeader(
    'Set-Cookie',
    `gdtc_session=${encodeURIComponent(token)}; Path=/; HttpOnly${secureAttrs}${maxAgePart}`
  );
}

// Passwordless personal account sign-in (Google 1-tap or Personal Email — NO password required!)
// Automatically grants 120 days full-feature free trial on first sign-in (never resets on re-login).
app.post('/api/auth/passwordless', (req: Request, res: Response) => {
  const rawEmail = String(req.body?.email || '')
    .replace(/[\s\u200B-\u200D\uFEFF]+/g, '')
    .trim()
    .toLowerCase();
  const fullNameInput = String(req.body?.fullName || '').trim();
  const schoolNameInput = String(req.body?.schoolName || '').trim();
  const provider = req.body?.provider === 'google' ? 'google' : 'email_passwordless';
  const rememberMe = req.body?.rememberMe !== false;

  if (!rawEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)) {
    return res.status(400).json({
      success: false,
      error: 'Email cá nhân không hợp lệ. Vui lòng nhập đúng định dạng email (ví dụ: ten@gmail.com).'
    });
  }

  const users = readUsersList();
  const now = Date.now();
  const existingIdx = users.findIndex((u) => u.email === rawEmail);

  if (existingIdx >= 0) {
    const existing = users[existingIdx];
    existing.lastLoginAt = now;
    if (!existing.trialStartedAt) existing.trialStartedAt = existing.createdAt || now;
    if (!existing.trialEndsAt) existing.trialEndsAt = existing.trialStartedAt + TRIAL_DURATION_DAYS * DAY_MS;
    if (fullNameInput && (!existing.fullName || existing.fullName === 'Giáo viên GDTC')) {
      existing.fullName = fullNameInput;
    }
    if (schoolNameInput && (!existing.schoolName || existing.schoolName === 'TRƯỜNG TIỂU HỌC & THCS')) {
      existing.schoolName = schoolNameInput;
    }
    if (existing.email === ADMIN_NOTIFICATION_EMAIL && existing.role !== 'admin') {
      existing.role = 'admin';
    }
    if (!existing.authMethod) existing.authMethod = provider;
    writeUsersList(users);

    const token = signSessionToken(existing, rememberMe);
    setSessionCookie(res, token, rememberMe);
    return res.json({
      success: true,
      isNewUser: false,
      token,
      user: toPublicUser(existing)
    });
  }

  const isAdminAccount = rawEmail === ADMIN_NOTIFICATION_EMAIL;
  const derivedName = fullNameInput || rawEmail.split('@')[0] || 'Giáo viên GDTC';
  const newUser: StoredUser = {
    id: `usr_${now}_${crypto.randomBytes(4).toString('hex')}`,
    email: rawEmail,
    fullName: derivedName,
    schoolName: schoolNameInput || 'TRƯỜNG TIỂU HỌC & THCS',
    role: isAdminAccount ? 'admin' : 'teacher',
    passwordHash: hashPassword(crypto.randomBytes(24).toString('hex')),
    authMethod: provider,
    createdAt: now,
    lastLoginAt: now,
    trialStartedAt: now,
    trialEndsAt: now + TRIAL_DURATION_DAYS * DAY_MS,
    registrationConfirmed: true,
    confirmedAt: now
  };

  users.push(newUser);
  writeUsersList(users);

  const confirmationCode = String(crypto.randomInt(100000, 999999));
  const notificationRecord: RegistrationNotificationRecord = {
    id: `reg_${now}_${crypto.randomBytes(3).toString('hex')}`,
    userId: newUser.id,
    email: newUser.email,
    fullName: newUser.fullName,
    schoolName: newUser.schoolName,
    notifyEmail: ADMIN_NOTIFICATION_EMAIL,
    confirmationCode,
    registeredAt: now,
    emailSent: false,
    confirmed: true,
    confirmedAt: now,
    confirmedBy: provider
  };
  const notifications = readRegistrationNotifications();
  notifications.unshift(notificationRecord);
  writeRegistrationNotifications(notifications.slice(0, 200));

  const token = signSessionToken(newUser, rememberMe);
  setSessionCookie(res, token, rememberMe);

  return res.json({
    success: true,
    isNewUser: true,
    token,
    user: toPublicUser(newUser),
    registrationNotification: notificationRecord
  });
});

app.post('/api/auth/register', (req: Request, res: Response) => {
  const rawEmail = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  const fullName = String(req.body?.fullName || '').trim() || 'Giáo viên GDTC';
  const schoolName = String(req.body?.schoolName || '').trim() || 'TRƯỜNG TIỂU HỌC & THCS';
  const rememberMe = req.body?.rememberMe !== false;

  if (!rawEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)) {
    return res.status(400).json({ success: false, error: 'Email không hợp lệ. Vui lòng nhập đúng định dạng email.' });
  }
  if (password.length < 6) {
    return res.status(400).json({ success: false, error: 'Mật khẩu phải có ít nhất 6 ký tự.' });
  }

  const users = readUsersList();
  if (users.some((u) => u.email === rawEmail)) {
    return res.status(409).json({ success: false, error: 'Email này đã được đăng ký tài khoản. Vui lòng đăng nhập hoặc dùng tính năng Khôi phục mật khẩu.' });
  }

  const now = Date.now();
  const isAdminAccount = users.length === 0 || rawEmail === ADMIN_NOTIFICATION_EMAIL;
  const newUser: StoredUser = {
    id: `usr_${now}_${crypto.randomBytes(4).toString('hex')}`,
    email: rawEmail,
    fullName,
    schoolName,
    role: isAdminAccount ? 'admin' : 'teacher',
    passwordHash: hashPassword(password),
    createdAt: now,
    lastLoginAt: now,
    registrationConfirmed: rawEmail === ADMIN_NOTIFICATION_EMAIL
  };

  users.push(newUser);
  writeUsersList(users);

  // Create persistent registration notification record addressed to lehung840110@gmail.com
  const confirmationCode = String(crypto.randomInt(100000, 999999));
  const notificationRecord: RegistrationNotificationRecord = {
    id: `reg_${now}_${crypto.randomBytes(3).toString('hex')}`,
    userId: newUser.id,
    email: newUser.email,
    fullName: newUser.fullName,
    schoolName: newUser.schoolName,
    notifyEmail: ADMIN_NOTIFICATION_EMAIL,
    confirmationCode,
    registeredAt: now,
    emailSent: false,
    confirmed: rawEmail === ADMIN_NOTIFICATION_EMAIL,
    ...(rawEmail === ADMIN_NOTIFICATION_EMAIL ? { confirmedAt: now, confirmedBy: ADMIN_NOTIFICATION_EMAIL } : {})
  };
  const notifications = readRegistrationNotifications();
  notifications.unshift(notificationRecord);
  writeRegistrationNotifications(notifications.slice(0, 200));

  const token = signSessionToken(newUser, rememberMe);
  setSessionCookie(res, token, rememberMe);

  return res.json({
    success: true,
    token,
    user: toPublicUser(newUser),
    registrationNotification: notificationRecord
  });
});

app.post('/api/auth/login', (req: Request, res: Response) => {
  const rawEmail = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  const rememberMe = req.body?.rememberMe !== false;

  if (!rawEmail || !password) {
    return res.status(400).json({ success: false, error: 'Vui lòng nhập đầy đủ Email và Mật khẩu.' });
  }

  const users = readUsersList();
  const idx = users.findIndex((u) => u.email === rawEmail);
  if (idx < 0 || !verifyPassword(password, users[idx].passwordHash)) {
    return res.status(401).json({ success: false, error: 'Email hoặc mật khẩu chưa chính xác.' });
  }

  users[idx].lastLoginAt = Date.now();
  if (users[idx].email === ADMIN_NOTIFICATION_EMAIL && users[idx].role !== 'admin') {
    users[idx].role = 'admin';
  }
  writeUsersList(users);

  const token = signSessionToken(users[idx], rememberMe);
  setSessionCookie(res, token, rememberMe);

  return res.json({
    success: true,
    token,
    user: toPublicUser(users[idx])
  });
});

app.post('/api/auth/find-account', (req: Request, res: Response) => {
  const query = String(req.body?.query || '').trim().toLowerCase();
  if (query.length < 2) {
    return res.status(400).json({ success: false, error: 'Vui lòng nhập ít nhất 2 ký tự họ tên hoặc email để tra cứu.' });
  }

  const users = readUsersList();
  const matches = users
    .filter(
      (u) =>
        u.email.toLowerCase().includes(query) ||
        u.fullName.toLowerCase().includes(query) ||
        u.schoolName.toLowerCase().includes(query)
    )
    .slice(0, 8)
    .map((u) => ({
      email: u.email,
      maskedEmail: maskEmailAddress(u.email),
      fullName: u.fullName,
      schoolName: u.schoolName,
      createdAt: u.createdAt
    }));

  return res.json({
    success: true,
    accounts: matches
  });
});

app.post('/api/auth/request-reset', (req: Request, res: Response) => {
  const rawEmail = String(req.body?.email || '').trim().toLowerCase();
  if (!rawEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)) {
    return res.status(400).json({ success: false, error: 'Vui lòng nhập địa chỉ email hợp lệ.' });
  }

  const users = readUsersList();
  const user = users.find((u) => u.email === rawEmail);
  if (!user) {
    return res.status(404).json({
      success: false,
      error: 'Không tìm thấy tài khoản nào đăng ký với email này. Bạn có thể dùng tab "Tra cứu tài khoản" để tìm lại.'
    });
  }

  const now = Date.now();
  const expiresAt = now + 15 * 60 * 1000;
  const recoveryCode = String(crypto.randomInt(100000, 999999));

  const existing = readRecoveryCodes().filter((item) => item.email !== rawEmail && item.expiresAt > now);
  existing.push({
    email: rawEmail,
    codeHash: hashPassword(recoveryCode),
    expiresAt,
    createdAt: now,
    attempts: 0
  });
  writeRecoveryCodes(existing);

  return res.json({
    success: true,
    email: rawEmail,
    maskedEmail: maskEmailAddress(rawEmail),
    fullName: user.fullName,
    expiresAt,
    recoveryCode,
    notifyEmail: ADMIN_NOTIFICATION_EMAIL
  });
});

app.post('/api/auth/reset-password', (req: Request, res: Response) => {
  const rawEmail = String(req.body?.email || '').trim().toLowerCase();
  const code = String(req.body?.code || '').trim();
  const newPassword = String(req.body?.newPassword || '');

  if (!rawEmail || !code) {
    return res.status(400).json({ success: false, error: 'Vui lòng nhập đầy đủ email và mã khôi phục 6 chữ số.' });
  }
  if (newPassword.length < 6) {
    return res.status(400).json({ success: false, error: 'Mật khẩu mới phải có ít nhất 6 ký tự.' });
  }

  const now = Date.now();
  const codes = readRecoveryCodes();
  const codeIdx = codes.findIndex((c) => c.email === rawEmail);
  if (codeIdx < 0) {
    return res.status(400).json({ success: false, error: 'Chưa có yêu cầu khôi phục mật khẩu cho email này hoặc mã đã được sử dụng.' });
  }

  const record = codes[codeIdx];
  if (now > record.expiresAt) {
    codes.splice(codeIdx, 1);
    writeRecoveryCodes(codes);
    return res.status(400).json({ success: false, error: 'Mã khôi phục đã hết hạn (quá 15 phút). Vui lòng tạo mã mới.' });
  }

  if (record.attempts >= 5) {
    codes.splice(codeIdx, 1);
    writeRecoveryCodes(codes);
    return res.status(429).json({ success: false, error: 'Bạn đã nhập sai mã quá 5 lần. Vui lòng yêu cầu mã khôi phục mới.' });
  }

  if (!verifyPassword(code, record.codeHash)) {
    record.attempts += 1;
    writeRecoveryCodes(codes);
    return res.status(400).json({
      success: false,
      error: `Mã khôi phục chưa chính xác (còn ${Math.max(0, 5 - record.attempts)} lần thử).`
    });
  }

  const users = readUsersList();
  const userIdx = users.findIndex((u) => u.email === rawEmail);
  if (userIdx < 0) {
    return res.status(404).json({ success: false, error: 'Không tìm thấy tài khoản tương ứng.' });
  }

  users[userIdx].passwordHash = hashPassword(newPassword);
  users[userIdx].lastLoginAt = now;
  writeUsersList(users);

  codes.splice(codeIdx, 1);
  writeRecoveryCodes(codes);

  const token = signSessionToken(users[userIdx], true);
  setSessionCookie(res, token, true);

  return res.json({
    success: true,
    token,
    user: toPublicUser(users[userIdx])
  });
});

app.post('/api/auth/change-password', (req: Request, res: Response) => {
  const authUser = authenticateRequest(req);
  if (!authUser) {
    return res.status(401).json({ success: false, error: 'Vui lòng đăng nhập để đổi mật khẩu.' });
  }

  const currentPassword = String(req.body?.currentPassword || '');
  const newPassword = String(req.body?.newPassword || '');

  if (newPassword.length < 6) {
    return res.status(400).json({ success: false, error: 'Mật khẩu mới phải có ít nhất 6 ký tự.' });
  }

  const users = readUsersList();
  const idx = users.findIndex((u) => u.id === authUser.id);
  if (idx < 0 || !verifyPassword(currentPassword, users[idx].passwordHash)) {
    return res.status(400).json({ success: false, error: 'Mật khẩu hiện tại chưa chính xác.' });
  }

  users[idx].passwordHash = hashPassword(newPassword);
  writeUsersList(users);

  return res.json({ success: true });
});

app.get('/api/auth/notifications', (req: Request, res: Response) => {
  const authUser = authenticateRequest(req);
  if (!authUser) {
    return res.status(401).json({ success: false, error: 'Chưa đăng nhập.' });
  }

  const all = readRegistrationNotifications();
  const isAdmin = authUser.role === 'admin' || authUser.email === ADMIN_NOTIFICATION_EMAIL;
  const visible = isAdmin ? all : all.filter((n) => n.userId === authUser.id || n.email === authUser.email);

  return res.json({
    success: true,
    notifyEmail: ADMIN_NOTIFICATION_EMAIL,
    isAdmin,
    notifications: visible
  });
});

app.post('/api/auth/notifications/:id/mark-sent', (req: Request, res: Response) => {
  const authUser = authenticateRequest(req);
  if (!authUser) {
    return res.status(401).json({ success: false, error: 'Chưa đăng nhập.' });
  }

  const targetId = String(req.params.id || '');
  const gmailMessageId = String(req.body?.gmailMessageId || '');
  const sentByEmail = String(req.body?.sentByEmail || authUser.email);
  const notifications = readRegistrationNotifications();
  const idx = notifications.findIndex((n) => n.id === targetId);
  if (idx < 0) {
    return res.status(404).json({ success: false, error: 'Không tìm thấy thông báo đăng ký.' });
  }

  const isAdmin = authUser.role === 'admin' || authUser.email === ADMIN_NOTIFICATION_EMAIL;
  if (!isAdmin && notifications[idx].userId !== authUser.id) {
    return res.status(403).json({ success: false, error: 'Bạn không có quyền cập nhật thông báo này.' });
  }

  notifications[idx].emailSent = true;
  notifications[idx].emailSentAt = Date.now();
  if (gmailMessageId) notifications[idx].gmailMessageId = gmailMessageId;
  if (sentByEmail) notifications[idx].sentByEmail = sentByEmail;
  writeRegistrationNotifications(notifications);

  return res.json({ success: true, notification: notifications[idx] });
});

app.post('/api/auth/notifications/:id/confirm', (req: Request, res: Response) => {
  const authUser = authenticateRequest(req);
  if (!authUser) {
    return res.status(401).json({ success: false, error: 'Chưa đăng nhập.' });
  }

  const targetId = String(req.params.id || '');
  const submittedCode = String(req.body?.confirmationCode || '').trim();
  const notifications = readRegistrationNotifications();
  const idx = notifications.findIndex((n) => n.id === targetId);
  if (idx < 0) {
    return res.status(404).json({ success: false, error: 'Không tìm thấy bản ghi đăng ký.' });
  }

  const isAdmin = authUser.role === 'admin' || authUser.email === ADMIN_NOTIFICATION_EMAIL;
  const codeMatches = submittedCode && submittedCode === notifications[idx].confirmationCode;
  if (!isAdmin && !(notifications[idx].userId === authUser.id && codeMatches)) {
    return res.status(403).json({ success: false, error: 'Mã xác nhận chưa khớp hoặc cần quản trị viên xác nhận.' });
  }

  const now = Date.now();
  notifications[idx].confirmed = true;
  notifications[idx].confirmedAt = now;
  notifications[idx].confirmedBy = authUser.email;
  writeRegistrationNotifications(notifications);

  const users = readUsersList();
  const userIdx = users.findIndex((u) => u.id === notifications[idx].userId);
  if (userIdx >= 0) {
    users[userIdx].registrationConfirmed = true;
    users[userIdx].confirmedAt = now;
    writeUsersList(users);
  }

  return res.json({ success: true, notification: notifications[idx] });
});

app.post('/api/auth/logout', (req: Request, res: Response) => {
  const authUser = authenticateRequest(req);
  if (authUser) {
    markUserPresenceOffline(authUser.id);
  }
  const secureAttrs = isHttpsRequest(req) ? '; SameSite=None; Secure' : '; SameSite=Lax';
  res.setHeader('Set-Cookie', `gdtc_session=; Path=/; HttpOnly${secureAttrs}; Max-Age=0`);
  return res.json({ success: true });
});

app.get('/api/auth/me', (req: Request, res: Response) => {
  const user = authenticateRequest(req);
  if (!user) {
    return res.json({ authenticated: false, user: null });
  }
  return res.json({ authenticated: true, user: toPublicUser(user) });
});

// Redeem a subscription activation key (e.g. 20k/week, 50k/month, 180k/semester, 300k/year)
app.post('/api/subscription/redeem', (req: Request, res: Response) => {
  const authUser = authenticateRequest(req);
  if (!authUser) {
    return res.status(401).json({ success: false, error: 'Vui lòng đăng nhập tài khoản trước khi nhập mã kích hoạt.' });
  }

  const rawCode = String(req.body?.code || '').trim().toUpperCase().replace(/\s+/g, '');
  if (!rawCode) {
    return res.status(400).json({ success: false, error: 'Vui lòng nhập mã kích hoạt.' });
  }

  const keys = readLicenseKeys();
  let keyIdx = keys.findIndex((k) => k.code.toUpperCase() === rawCode);
  let durationDays = 0;
  let planLabel = '';
  let redeemedPlanId: 'week_1' | 'month_1' | 'semester_1' | 'year_1' = 'week_1';

  if (keyIdx >= 0) {
    const keyRec = keys[keyIdx];
    redeemedPlanId = keyRec.planId || inferPlanIdFromDays(keyRec.durationDays);
    if (keyRec.redeemedAt) {
      if (keyRec.redeemedByEmail?.toLowerCase() === authUser.email.toLowerCase()) {
        // Ensure paidPlanId & paidUntil are up-to-date on this user
        const usersRef = readUsersList();
        const uIdx = usersRef.findIndex((u) => u.id === authUser.id);
        let refreshedUser = authUser;
        if (uIdx >= 0) {
          const nowTs = Date.now();
          if (!usersRef[uIdx].paidUntil || usersRef[uIdx].paidUntil! <= nowTs) {
            usersRef[uIdx].paidUntil = nowTs + keyRec.durationDays * DAY_MS;
          }
          if (!usersRef[uIdx].paidPlanId || SERVER_PLAN_RANK[redeemedPlanId] > SERVER_PLAN_RANK[usersRef[uIdx].paidPlanId!]) {
            usersRef[uIdx].paidPlanId = redeemedPlanId;
            usersRef[uIdx].paidPlanLabel = keyRec.planLabel;
          }
          writeUsersList(usersRef);
          refreshedUser = usersRef[uIdx];
        }
        return res.json({
          success: true,
          alreadyActivated: true,
          planId: redeemedPlanId,
          planLabel: keyRec.planLabel,
          durationDays: keyRec.durationDays,
          user: toPublicUser(refreshedUser)
        });
      }
      return res.status(400).json({
        success: false,
        error: `Mã kích hoạt này đã được sử dụng trước đó (${keyRec.redeemedByEmail || 'tài khoản khác'}).`
      });
    }
    if (keyRec.targetEmail && keyRec.targetEmail.toLowerCase() !== authUser.email.toLowerCase()) {
      return res.status(403).json({
        success: false,
        error: `Mã kích hoạt này được cấp riêng cho email ${keyRec.targetEmail}.`
      });
    }
    durationDays = keyRec.durationDays;
    planLabel = keyRec.planLabel;
    keys[keyIdx].redeemedAt = Date.now();
    keys[keyIdx].redeemedByEmail = authUser.email;
    writeLicenseKeys(keys);
  } else {
    // Also support signed keys generated offline by admin
    const sigCheck = verifyServerSignedCode(rawCode);
    if (!sigCheck.valid || !sigCheck.planId) {
      return res.status(400).json({
        success: false,
        error: 'Mã kích hoạt không hợp lệ hoặc bị sai ký tự. Vui lòng kiểm tra lại.'
      });
    }
    const plan = SERVER_PLANS[sigCheck.planId];
    redeemedPlanId = sigCheck.planId;
    durationDays = plan.durationDays;
    planLabel = plan.label;
    keys.unshift({
      code: sigCheck.normalizedCode,
      planId: sigCheck.planId,
      planLabel: plan.label,
      durationDays: plan.durationDays,
      priceVnd: plan.priceVnd,
      createdAt: Date.now(),
      createdBy: ADMIN_NOTIFICATION_EMAIL,
      redeemedAt: Date.now(),
      redeemedByEmail: authUser.email
    });
    writeLicenseKeys(keys.slice(0, 500));
  }

  const users = readUsersList();
  const userIdx = users.findIndex((u) => u.id === authUser.id);
  if (userIdx < 0) {
    return res.status(404).json({ success: false, error: 'Không tìm thấy tài khoản.' });
  }

  const now = Date.now();
  const isCurrentlyPaid = Boolean(users[userIdx].paidUntil && users[userIdx].paidUntil! > now);
  const baseTime = isCurrentlyPaid ? users[userIdx].paidUntil! : now;
  users[userIdx].paidUntil = baseTime + durationDays * DAY_MS;

  const existingRank = isCurrentlyPaid && users[userIdx].paidPlanId ? SERVER_PLAN_RANK[users[userIdx].paidPlanId!] : 0;
  const nextPlanId =
    SERVER_PLAN_RANK[redeemedPlanId] >= existingRank ? redeemedPlanId : users[userIdx].paidPlanId!;
  users[userIdx].paidPlanId = nextPlanId;
  users[userIdx].paidPlanLabel = SERVER_PLANS[nextPlanId]?.label || planLabel;

  // Enforce 1-unique-week quota for week_1 plan; higher tiers unlock unlimited weeks within their tier
  if (nextPlanId === 'week_1') {
    if (!isCurrentlyPaid) {
      users[userIdx].weekDownloadQuota = 1;
      users[userIdx].unlockedWeeks = [];
    } else {
      users[userIdx].weekDownloadQuota = Math.max(1, Number(users[userIdx].weekDownloadQuota) || 1) + 1;
      if (!Array.isArray(users[userIdx].unlockedWeeks)) {
        users[userIdx].unlockedWeeks = [];
      }
    }
  } else {
    users[userIdx].weekDownloadQuota = undefined;
    users[userIdx].unlockedWeeks = undefined;
  }
  writeUsersList(users);

  return res.json({
    success: true,
    planId: nextPlanId,
    planLabel: users[userIdx].paidPlanLabel,
    durationDays,
    user: toPublicUser(users[userIdx])
  });
});

// Consume/verify single-week download quota (enforces 1 unique week for week_1 plan)
app.post('/api/subscription/consume-week', (req: Request, res: Response) => {
  const authUser = authenticateRequest(req);
  if (!authUser) {
    return res.status(401).json({
      success: false,
      allowed: false,
      error: 'Vui lòng đăng nhập tài khoản trước khi tải giáo án.'
    });
  }

  const weekNum = Number(req.body?.week);
  if (!Number.isInteger(weekNum) || weekNum < 1 || weekNum > 35) {
    return res.status(400).json({
      success: false,
      allowed: false,
      error: 'Số tuần không hợp lệ (chỉ từ Tuần 1 đến Tuần 35).'
    });
  }

  const users = readUsersList();
  const userIdx = users.findIndex((u) => u.id === authUser.id);
  if (userIdx < 0) {
    return res.status(404).json({ success: false, allowed: false, error: 'Không tìm thấy tài khoản.' });
  }

  const sub = computeUserSubscription(users[userIdx]);
  if (sub.planTier === 'admin_lifetime') {
    return res.json({ success: true, allowed: true, user: toPublicUser(users[userIdx]) });
  }
  const liveAppConfig = readAppConfig();
  const reqSource = String(req.body?.source || '').trim().toLowerCase();
  const isLibrarySource =
    reqSource === 'weekly_library' || reqSource === 'oer_search' || reqSource === 'oer_upload_prep';
  const hasPaidAccess = sub.planTier === 'paid' && sub.hasFullAccess;

  if (!hasPaidAccess) {
    if (isLibrarySource) {
      if (!liveAppConfig.allowFreeLibraryDownload) {
        return res.status(403).json({
          success: false,
          allowed: false,
          error:
            'Tải giáo án trực tiếp từ Thư viện đang khóa cho tài khoản miễn phí. Vui lòng chờ Quản trị viên mở khóa hoặc nâng cấp gói.'
        });
      }
      if (!liveAppConfig.allowFreeAllWeeksDownload) {
        const freeLimit = liveAppConfig.allowFreeConsecutiveWeeksDownload
          ? Math.max(1, Number(liveAppConfig.freeConsecutiveWeeksCount) || 4)
          : liveAppConfig.allowFreeCurrentWeekDownload
          ? 1
          : Math.max(1, Number(liveAppConfig.freeConsecutiveWeeksCount) || 4);
        const usedWeeks = Array.from(
          new Set(
            [
              ...(Array.isArray((users[userIdx] as any).createdWeeks) ? (users[userIdx] as any).createdWeeks : []),
              ...(Array.isArray((users[userIdx] as any).downloadedWeeks) ? (users[userIdx] as any).downloadedWeeks : [])
            ].filter((w: unknown) => Number.isInteger(w) && Number(w) >= 1 && Number(w) <= 35)
          )
        ) as number[];
        if (!usedWeeks.includes(weekNum) && usedWeeks.length >= freeLimit) {
          return res.status(403).json({
            success: false,
            allowed: false,
            error: `Tài khoản miễn phí đã sử dụng hết ${usedWeeks.length}/${freeLimit} tuần theo chính sách trải nghiệm miễn phí. Vui lòng liên hệ Quản trị viên hoặc nâng cấp gói để tải thêm.`
          });
        }
      }
      return res.json({
        success: true,
        allowed: true,
        freeExperience: true,
        user: toPublicUser(users[userIdx])
      });
    }

    if (
      liveAppConfig.allowFreeAllWeeksDownload ||
      liveAppConfig.allowFreeCurrentWeekDownload ||
      liveAppConfig.allowFreeConsecutiveWeeksDownload
    ) {
      return res.json({
        success: true,
        allowed: true,
        freeExperience: true,
        user: toPublicUser(users[userIdx])
      });
    }

    return res.status(403).json({
      success: false,
      allowed: false,
      error: 'Tài khoản miễn phí chưa được mở khóa tải về. Vui lòng thanh toán và nhập Mã Kích Hoạt.'
    });
  }
  if (sub.paidPlanId !== 'week_1') {
    return res.json({ success: true, allowed: true, user: toPublicUser(users[userIdx]) });
  }

  const quota = Math.max(1, Number(users[userIdx].weekDownloadQuota) || 1);
  const existingUnlocked = Array.isArray(users[userIdx].unlockedWeeks)
    ? Array.from(new Set(users[userIdx].unlockedWeeks!.filter((w) => Number.isInteger(w) && w >= 1 && w <= 35)))
    : [];

  if (existingUnlocked.includes(weekNum)) {
    return res.json({
      success: true,
      allowed: true,
      alreadyUnlocked: true,
      user: toPublicUser(users[userIdx])
    });
  }

  if (existingUnlocked.length < quota) {
    const nextUnlocked = [...existingUnlocked, weekNum].sort((a, b) => a - b);
    users[userIdx].weekDownloadQuota = quota;
    users[userIdx].unlockedWeeks = nextUnlocked;
    writeUsersList(users);
    return res.json({
      success: true,
      allowed: true,
      newlyLockedWeek: weekNum,
      user: toPublicUser(users[userIdx])
    });
  }

  const usedLabel = existingUnlocked.map((w) => `Tuần ${w}`).join(', ');
  return res.status(403).json({
    success: false,
    allowed: false,
    lockedWeeks: existingUnlocked,
    error: `Gói 1 Tuần (20.000 đ) chỉ cho phép tải duy nhất ${quota} tuần (${usedLabel}). Các tuần khác đã khóa — vui lòng mua thêm Gói 1 Tuần hoặc nâng cấp lên Gói Học Kỳ / Cả Năm để tải Tuần ${weekNum}.`,
    user: toPublicUser(users[userIdx])
  });
});

// Admin subscription dashboard (only lehung840110@gmail.com)
app.get('/api/admin/subscriptions', (req: Request, res: Response) => {
  const authUser = authenticateRequest(req);
  if (!authUser || authUser.email !== ADMIN_NOTIFICATION_EMAIL) {
    return res.status(403).json({ success: false, error: 'Chỉ quản trị viên mới có quyền truy cập mục này.' });
  }

  const users = readUsersList()
    .map((u) => toPublicUser(u))
    .sort((a, b) => (b.lastLoginAt || 0) - (a.lastLoginAt || 0));
  const keys = readLicenseKeys().sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

  return res.json({
    success: true,
    users,
    keys
  });
});

app.post('/api/admin/license-keys', (req: Request, res: Response) => {
  const authUser = authenticateRequest(req);
  if (!authUser || authUser.email !== ADMIN_NOTIFICATION_EMAIL) {
    return res.status(403).json({ success: false, error: 'Chỉ quản trị viên mới được tạo mã kích hoạt.' });
  }

  const planIdRaw = String(req.body?.planId || 'week_1') as 'week_1' | 'month_1' | 'semester_1' | 'year_1';
  const plan = SERVER_PLANS[planIdRaw] || SERVER_PLANS.week_1;
  const planId = SERVER_PLANS[planIdRaw] ? planIdRaw : 'week_1';
  const targetEmail = String(req.body?.targetEmail || '').trim().toLowerCase() || undefined;
  const note = String(req.body?.note || '').trim().slice(0, 120) || undefined;

  const code = generateServerLicenseCode(planId);
  const record: StoredLicenseKey = {
    code,
    planId,
    planLabel: plan.label,
    durationDays: plan.durationDays,
    priceVnd: plan.priceVnd,
    targetEmail,
    note,
    createdAt: Date.now(),
    createdBy: authUser.email
  };

  const keys = readLicenseKeys();
  keys.unshift(record);
  writeLicenseKeys(keys.slice(0, 500));

  return res.json({
    success: true,
    key: record
  });
});

app.post('/api/admin/extend-user', (req: Request, res: Response) => {
  const authUser = authenticateRequest(req);
  if (!authUser || authUser.email !== ADMIN_NOTIFICATION_EMAIL) {
    return res.status(403).json({ success: false, error: 'Chỉ quản trị viên mới được gia hạn trực tiếp.' });
  }

  const email = String(req.body?.email || '').trim().toLowerCase();
  const durationDays = Number(req.body?.durationDays || 7);
  if (!email || !Number.isFinite(durationDays) || durationDays < 1 || durationDays > 3650) {
    return res.status(400).json({ success: false, error: 'Thông tin email hoặc số ngày gia hạn không hợp lệ.' });
  }

  const users = readUsersList();
  const idx = users.findIndex((u) => u.email === email);
  if (idx < 0) {
    return res.status(404).json({ success: false, error: `Không tìm thấy tài khoản ${email}.` });
  }

  const now = Date.now();
  const isCurrentlyPaid = Boolean(users[idx].paidUntil && users[idx].paidUntil! > now);
  const baseTime = isCurrentlyPaid ? users[idx].paidUntil! : now;
  users[idx].paidUntil = baseTime + durationDays * DAY_MS;
  const inferredPlan = inferPlanIdFromDays(durationDays);
  const existingRank = isCurrentlyPaid && users[idx].paidPlanId ? SERVER_PLAN_RANK[users[idx].paidPlanId!] : 0;
  const nextPlan = SERVER_PLAN_RANK[inferredPlan] >= existingRank ? inferredPlan : users[idx].paidPlanId!;
  users[idx].paidPlanId = nextPlan;
  users[idx].paidPlanLabel = SERVER_PLANS[nextPlan]?.label || 'Gói bản quyền';
  writeUsersList(users);

  return res.json({
    success: true,
    user: toPublicUser(users[idx])
  });
});

// Super Admin user account management (reset to free, grant full year, delete non-admin test accounts)
app.post('/api/admin/manage-user', (req: Request, res: Response) => {
  const authUser = authenticateRequest(req);
  if (!authUser || authUser.email !== ADMIN_NOTIFICATION_EMAIL) {
    return res.status(403).json({ success: false, error: 'Chỉ quản trị viên mới có quyền thao tác quản trị tài khoản.' });
  }

  const email = String(req.body?.email || '').trim().toLowerCase();
  const action = String(req.body?.action || '').trim();
  if (!email || !['reset_free', 'grant_year', 'delete'].includes(action)) {
    return res.status(400).json({ success: false, error: 'Yêu cầu quản trị tài khoản không hợp lệ.' });
  }
  if (email === ADMIN_NOTIFICATION_EMAIL) {
    return res.status(400).json({ success: false, error: 'Không thể thu hồi hoặc xóa tài khoản quản trị chính.' });
  }

  const users = readUsersList();
  const idx = users.findIndex((u) => u.email === email);
  if (idx < 0) {
    return res.status(404).json({ success: false, error: `Không tìm thấy tài khoản ${email}.` });
  }

  if (action === 'delete') {
    users.splice(idx, 1);
    writeUsersList(users);
    return res.json({ success: true, deletedEmail: email });
  }

  if (action === 'reset_free') {
    users[idx].paidUntil = undefined;
    users[idx].paidPlanId = undefined;
    users[idx].paidPlanLabel = undefined;
    users[idx].weekDownloadQuota = undefined;
    users[idx].unlockedWeeks = undefined;
    writeUsersList(users);
    return res.json({ success: true, user: toPublicUser(users[idx]) });
  }

  // grant_year
  const now = Date.now();
  const baseTime = users[idx].paidUntil && users[idx].paidUntil! > now ? users[idx].paidUntil! : now;
  users[idx].paidUntil = baseTime + 365 * DAY_MS;
  users[idx].paidPlanId = 'year_1';
  users[idx].paidPlanLabel = SERVER_PLANS.year_1.label;
  writeUsersList(users);
  return res.json({ success: true, user: toPublicUser(users[idx]) });
});

const ALLOWED_APP_FEATURE_KEYS = new Set([
  'image_scan',
  'ai_hd_create',
  'hd_image_download',
  'hoc_lieu_gdtc',
  'virtual_teacher',
  'template_lab'
]);

// Super Admin per-account feature unlock/lock management
app.post('/api/admin/user-features', (req: Request, res: Response) => {
  const authUser = authenticateRequest(req);
  if (!authUser || (authUser.role !== 'admin' && authUser.email !== ADMIN_NOTIFICATION_EMAIL)) {
    return res.status(403).json({
      success: false,
      error: 'Chỉ quản trị viên mới có quyền mở khóa tính năng theo tài khoản.'
    });
  }

  const email = String(req.body?.email || '')
    .replace(/[\s\u200B-\u200D\uFEFF]+/g, '')
    .trim()
    .toLowerCase();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ success: false, error: 'Email tài khoản không hợp lệ.' });
  }

  const rawFeatures = Array.isArray(req.body?.features) ? req.body.features : [];
  const cleanFeatures: string[] = [];
  for (const f of rawFeatures) {
    if (typeof f === 'string' && ALLOWED_APP_FEATURE_KEYS.has(f) && !cleanFeatures.includes(f)) {
      cleanFeatures.push(f);
    }
  }

  const users = readUsersList();
  const idx = users.findIndex((u) => u.email === email);
  if (idx >= 0) {
    users[idx].unlockedFeatures = cleanFeatures;
    writeUsersList(users);
    return res.json({
      success: true,
      email,
      features: cleanFeatures,
      user: toPublicUser(users[idx])
    });
  }

  // Even if user hasn't registered on this server instance (e.g. Vercel cloud user), acknowledge cleanly
  return res.json({
    success: true,
    email,
    features: cleanFeatures
  });
});

// Super Admin reopen exhausted free account quota + notification message
app.post('/api/admin/reopen-free-quota', (req: Request, res: Response) => {
  const authUser = authenticateRequest(req);
  if (!authUser || (authUser.role !== 'admin' && authUser.email !== ADMIN_NOTIFICATION_EMAIL)) {
    return res.status(403).json({
      success: false,
      error: 'Chỉ quản trị viên mới có quyền mở lại lượt tải miễn phí cho tài khoản.'
    });
  }

  const email = String(req.body?.email || '')
    .replace(/[\s\u200B-\u200D\uFEFF]+/g, '')
    .trim()
    .toLowerCase();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ success: false, error: 'Email tài khoản giáo viên không hợp lệ.' });
  }

  const mode: 'add' | 'set' = req.body?.mode === 'set' ? 'set' : 'add';
  const addWeeks = Math.max(1, Math.min(20, Math.round(Number(req.body?.addWeeks) || 4)));
  const requestedExtra = Number(req.body?.extraFreeWeeks);
  const requestedCount = Number(req.body?.reopenGrantCount);
  const requestedNoticeAt = Number(req.body?.reopenNoticeAtMs);
  const noticeText =
    typeof req.body?.reopenNoticeText === 'string'
      ? req.body.reopenNoticeText.trim().slice(0, 360)
      : mode === 'set'
      ? ''
      : 'Kính thưa Quý thầy cô, tài khoản miễn phí của thầy cô được quản trị viên cấp quyền sử dụng lượt tạo tiếp theo. Cảm ơn Quý thầy cô! Gửi đánh giá góp ý và chia sẻ ứng dụng cho Quý thầy cô khác để được thêm lượt tạo mới.';

  const users = readUsersList();
  const idx = users.findIndex((u) => u.email === email);
  if (idx >= 0) {
    const prevExtra = Math.max(0, Number(users[idx].extraFreeWeeks) || 0);
    const prevCount = Math.max(0, Number(users[idx].reopenGrantCount) || 0);
    if (mode === 'set') {
      const nextExtra = Number.isFinite(requestedExtra)
        ? Math.max(0, Math.min(100, Math.round(requestedExtra)))
        : 0;
      users[idx].extraFreeWeeks = nextExtra;
      users[idx].reopenGrantCount = Number.isFinite(requestedCount)
        ? Math.max(0, Math.min(50, Math.round(requestedCount)))
        : nextExtra === 0
        ? 0
        : prevCount;
      users[idx].reopenNoticeAtMs = Number.isFinite(requestedNoticeAt)
        ? Math.max(0, Math.round(requestedNoticeAt))
        : nextExtra === 0
        ? 0
        : users[idx].reopenNoticeAtMs || 0;
      if (nextExtra === 0) {
        users[idx].reopenNoticeText = '';
      } else if (noticeText) {
        users[idx].reopenNoticeText = noticeText;
      }
    } else {
      users[idx].extraFreeWeeks = Number.isFinite(requestedExtra)
        ? Math.max(prevExtra, Math.min(100, Math.round(requestedExtra)))
        : Math.min(100, prevExtra + addWeeks);
      users[idx].reopenGrantCount = Number.isFinite(requestedCount)
        ? Math.max(prevCount, Math.min(50, Math.round(requestedCount)))
        : Math.min(50, prevCount + 1);
      users[idx].reopenNoticeAtMs =
        Number.isFinite(requestedNoticeAt) && requestedNoticeAt > 0
          ? Math.round(requestedNoticeAt)
          : Date.now();
      users[idx].reopenNoticeText = noticeText;
    }
    writeUsersList(users);
    return res.json({
      success: true,
      email,
      extraFreeWeeks: users[idx].extraFreeWeeks,
      user: toPublicUser(users[idx])
    });
  }

  return res.json({
    success: true,
    email,
    extraFreeWeeks: Number.isFinite(requestedExtra)
      ? Math.max(0, Math.min(100, Math.round(requestedExtra)))
      : mode === 'set'
      ? 0
      : addWeeks
  });
});

// Lightweight session visit & active-presence heartbeat (never exposes other users' data)
app.post('/api/analytics/ping', (req: Request, res: Response) => {
  const rawClientId = String(req.body?.clientId || '').trim();
  const clientId = /^[a-zA-Z0-9_-]{4,64}$/.test(rawClientId)
    ? rawClientId
    : `anon_${crypto.randomBytes(6).toString('hex')}`;
  const deviceType: 'mobile' | 'desktop' = req.body?.deviceType === 'mobile' ? 'mobile' : 'desktop';
  const rawTab = String(req.body?.activeTab || '').trim().slice(0, 48);
  const activeTab = /^[a-zA-Z0-9_-]+$/.test(rawTab) ? rawTab : 'tab-generator';
  const isNewVisit = Boolean(req.body?.isNewVisit);

  // Always derive account identity strictly from server-verified auth token (never trust client body)
  const authUser = authenticateRequest(req);
  const now = Date.now();
  const store = readUsageAnalytics();

  let countedVisit = false;
  if (isNewVisit) {
    const lastVisitTs = recentVisitCooldownByClient.get(clientId) || 0;
    if (now - lastVisitTs > 30_000) {
      recentVisitCooldownByClient.set(clientId, now);
      if (recentVisitCooldownByClient.size > 2000) {
        for (const [cid, ts] of recentVisitCooldownByClient.entries()) {
          if (now - ts > 120_000) recentVisitCooldownByClient.delete(cid);
        }
      }
      store.totalVisits += 1;
      const dayKey = getVietnamDayKey(now);
      store.dailyVisits[dayKey] = (store.dailyVisits[dayKey] || 0) + 1;
      countedVisit = true;
    }
  }

  store.uniqueVisitors[clientId] = now;

  if (authUser) {
    const userKey = `user:${authUser.id}`;
    const guestKey = `guest:${clientId}`;
    if (store.sessions[guestKey]) {
      delete store.sessions[guestKey];
    }
    const existing = store.sessions[userKey];
    store.sessions[userKey] = {
      sessionKey: userKey,
      clientId,
      isGuest: false,
      userId: authUser.id,
      email: authUser.email,
      fullName: authUser.fullName,
      schoolName: authUser.schoolName,
      role: authUser.email === ADMIN_NOTIFICATION_EMAIL ? 'admin' : authUser.role,
      deviceType,
      activeTab,
      firstSeenAt: existing?.firstSeenAt || now,
      lastSeenAt: now,
      visitsCount: (existing?.visitsCount || 0) + (countedVisit ? 1 : existing ? 0 : 1)
    };
  } else {
    const guestKey = `guest:${clientId}`;
    const existing = store.sessions[guestKey];
    store.sessions[guestKey] = {
      sessionKey: guestKey,
      clientId,
      isGuest: true,
      deviceType,
      activeTab,
      firstSeenAt: existing?.firstSeenAt || now,
      lastSeenAt: now,
      visitsCount: (existing?.visitsCount || 0) + (countedVisit ? 1 : existing ? 0 : 1)
    };
  }

  writeUsageAnalytics(store);

  return res.json({
    success: true,
    recorded: true
  });
});

// Admin-only usage statistics: total visits, online accounts & recent accounts
app.get('/api/admin/usage-stats', (req: Request, res: Response) => {
  const authUser = authenticateRequest(req);
  const isAdmin = Boolean(
    authUser && (authUser.role === 'admin' || authUser.email === ADMIN_NOTIFICATION_EMAIL)
  );
  if (!isAdmin) {
    return res.status(403).json({
      success: false,
      error: 'Chỉ quản trị viên mới có quyền xem thống kê truy cập.'
    });
  }

  const now = Date.now();
  const ONLINE_WINDOW_MS = 5 * 60 * 1000;
  const store = readUsageAnalytics();
  const todayKey = getVietnamDayKey(now);
  const todayVisits = store.dailyVisits[todayKey] || 0;

  // Compute 7-day rolling visit series (Vietnam timezone UTC+7, oldest -> today)
  const last7DaysSeries: Array<{ dateKey: string; label: string; visits: number }> = [];
  const last7DayKeysSet = new Set<string>();
  let last7DaysVisits = 0;
  for (let i = 6; i >= 0; i--) {
    const ts = now - i * DAY_MS;
    const dateKey = getVietnamDayKey(ts);
    const [, mm, dd] = dateKey.split('-');
    const visits = Math.max(0, Number(store.dailyVisits[dateKey]) || 0);
    last7DayKeysSet.add(dateKey);
    last7DaysVisits += visits;
    last7DaysSeries.push({
      dateKey,
      label: `${dd}/${mm}`,
      visits
    });
  }

  const allSessions = Object.values(store.sessions);
  const onlineGuestsCount = allSessions.filter(
    (s) => s.isGuest && now - (s.lastSeenAt || 0) <= ONLINE_WINDOW_MS
  ).length;

  const sessionByEmail = new Map<string, ActiveSessionPresence>();
  for (const s of allSessions) {
    if (!s.isGuest && s.email) {
      const emailKey = s.email.toLowerCase();
      const prev = sessionByEmail.get(emailKey);
      if (!prev || (s.lastSeenAt || 0) > (prev.lastSeenAt || 0)) {
        sessionByEmail.set(emailKey, s);
      }
    }
  }

  const storedUsers = readUsersList();
  const mergedMap = new Map<
    string,
    {
      id: string;
      email: string;
      fullName: string;
      schoolName: string;
      role: 'teacher' | 'admin';
      deviceType: 'mobile' | 'desktop';
      activeTab: string;
      lastSeenAt: number;
      createdAt: number;
      visitsCount: number;
      isOnline: boolean;
    }
  >();

  for (const u of storedUsers) {
    const emailKey = u.email.toLowerCase();
    const sess = sessionByEmail.get(emailKey);
    const lastSeenAt = Math.max(sess?.lastSeenAt || 0, u.lastLoginAt || u.createdAt || 0);
    const isOnline = Boolean(sess && now - sess.lastSeenAt <= ONLINE_WINDOW_MS);
    mergedMap.set(emailKey, {
      id: u.id,
      email: u.email,
      fullName: u.fullName,
      schoolName: u.schoolName || '',
      role: u.email === ADMIN_NOTIFICATION_EMAIL ? 'admin' : u.role,
      deviceType: sess?.deviceType || 'desktop',
      activeTab: sess?.activeTab || '',
      lastSeenAt,
      createdAt: u.createdAt || lastSeenAt,
      visitsCount: sess?.visitsCount || 1,
      isOnline
    });
  }

  for (const [emailKey, sess] of sessionByEmail.entries()) {
    if (!mergedMap.has(emailKey)) {
      const isOnline = now - sess.lastSeenAt <= ONLINE_WINDOW_MS;
      mergedMap.set(emailKey, {
        id: sess.userId || sess.sessionKey,
        email: sess.email || emailKey,
        fullName: sess.fullName || emailKey.split('@')[0],
        schoolName: sess.schoolName || '',
        role: sess.role || 'teacher',
        deviceType: sess.deviceType,
        activeTab: sess.activeTab,
        lastSeenAt: sess.lastSeenAt,
        createdAt: sess.firstSeenAt,
        visitsCount: sess.visitsCount || 1,
        isOnline
      });
    }
  }

  const allAccounts = Array.from(mergedMap.values()).sort((a, b) => {
    if (a.isOnline !== b.isOnline) return a.isOnline ? -1 : 1;
    return (b.lastSeenAt || 0) - (a.lastSeenAt || 0);
  });

  const activeAccounts = allAccounts.filter((a) => a.isOnline);
  const loggedInTodayCount = allAccounts.filter(
    (a) => a.isOnline || (a.lastSeenAt > 0 && getVietnamDayKey(a.lastSeenAt) === todayKey)
  ).length;
  const loggedIn7DaysCount = allAccounts.filter(
    (a) => a.isOnline || (a.lastSeenAt > 0 && last7DayKeysSet.has(getVietnamDayKey(a.lastSeenAt)))
  ).length;

  return res.json({
    success: true,
    stats: {
      totalVisits: store.totalVisits,
      todayVisits,
      last7DaysVisits,
      last7DaysSeries,
      uniqueDevices: Object.keys(store.uniqueVisitors).length,
      onlineAccountsCount: activeAccounts.length,
      onlineGuestsCount,
      totalRegisteredAccounts: allAccounts.length,
      totalLoggedInAccounts: allAccounts.length,
      loggedInTodayCount,
      loggedIn7DaysCount,
      activeAccounts: activeAccounts.slice(0, 100),
      recentAccounts: allAccounts.slice(0, 100),
      serverTime: now
    }
  });
});

type StoredBannerMediaType = 'image' | 'gif' | 'video';

interface StoredCustomBannerSlide {
  id: string;
  label: string;
  imageUrl: string;
  mediaType: StoredBannerMediaType;
}

interface StoredBannerSlidePosition {
  posX: number;
  posY: number;
  offsetX: number;
  offsetY: number;
  scale: number;
}

interface StoredBannerConfig {
  widthPercent: number;
  heightDesktop: number;
  heightMobile: number;
  footerHeightDesktop: number;
  footerHeightMobile: number;
  objectFit: 'auto' | 'cover' | 'contain';
  objectPosition: 'top' | 'center' | 'bottom';
  displayMode: 'custom_only' | 'merge_default';
  hiddenDefaultIds: string[];
  showInFooter: boolean;
  footerCaption: string;
  customSlides: StoredCustomBannerSlide[];
  slidePositions?: Record<string, StoredBannerSlidePosition>;
  updatedAt: number;
}

const DEFAULT_STORED_BANNER_CONFIG: StoredBannerConfig = {
  widthPercent: 100,
  heightDesktop: 420,
  heightMobile: 220,
  footerHeightDesktop: 240,
  footerHeightMobile: 150,
  objectFit: 'auto',
  objectPosition: 'center',
  displayMode: 'merge_default',
  hiddenDefaultIds: [],
  showInFooter: true,
  footerCaption: '',
  customSlides: [],
  slidePositions: {
    pe_smart_plan: { posX: 50, posY: 50, offsetX: 0, offsetY: 0, scale: 1 },
    xuan: { posX: 50, posY: 50, offsetX: 0, offsetY: 0, scale: 1 },
    ha: { posX: 50, posY: 50, offsetX: 0, offsetY: 0, scale: 1 },
    dong: { posX: 50, posY: 50, offsetX: 0, offsetY: 0, scale: 1 }
  },
  updatedAt: 0
};

const VALID_DEFAULT_BANNER_IDS = new Set(['pe_smart_plan', 'xuan', 'ha', 'dong']);

let bannerConfigCache: StoredBannerConfig | null = null;

function inferBannerMediaType(url: string, declared?: any): StoredBannerMediaType {
  const lower = url.trim().toLowerCase();
  if (lower.startsWith('data:video/')) return 'video';
  if (lower.startsWith('data:image/gif')) return 'gif';
  if (lower.startsWith('data:image/')) return 'image';
  if (declared === 'video' || declared === 'gif' || declared === 'image') return declared;
  if (/\.(mp4|webm)(\?|#|$)/i.test(lower)) return 'video';
  if (/\.gif(\?|#|$)/i.test(lower)) return 'gif';
  return 'image';
}

function isSafeBannerImageUrl(url: string): boolean {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  // Safe static raster images (strictly excludes svg+xml)
  if (/^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return trimmed.length <= 2_800_000;
  }
  // Safe animated GIFs
  if (/^data:image\/gif;base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return trimmed.length <= 8_500_000;
  }
  // Safe short looping videos (~5s MP4/WebM)
  if (/^data:video\/(mp4|webm);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return trimmed.length <= 16_000_000;
  }
  // Safe local static asset paths
  if (
    !trimmed.includes('..') &&
    /^\/assets\/[a-zA-Z0-9_./-]+\.(png|jpg|jpeg|webp|gif|mp4|webm)$/i.test(trimmed)
  ) {
    return trimmed.length <= 512;
  }
  // Safe HTTPS external media URLs
  if (trimmed.length <= 1024) {
    try {
      const parsed = new URL(trimmed);
      return parsed.protocol === 'https:';
    } catch {
      return false;
    }
  }
  return false;
}

function sanitizeBannerConfig(raw: any): StoredBannerConfig {
  const clampInt = (val: any, min: number, max: number, fallback: number): number => {
    const num = Math.round(Number(val));
    if (!Number.isFinite(num)) return fallback;
    return Math.min(max, Math.max(min, num));
  };

  const objectFit: 'auto' | 'cover' | 'contain' =
    raw?.objectFit === 'cover' || raw?.objectFit === 'contain' ? raw.objectFit : 'auto';
  const objectPosition: 'top' | 'center' | 'bottom' =
    raw?.objectPosition === 'top' || raw?.objectPosition === 'bottom' ? raw.objectPosition : 'center';
  const displayMode: 'custom_only' | 'merge_default' =
    raw?.displayMode === 'custom_only' ? 'custom_only' : 'merge_default';

  const rawHidden = Array.isArray(raw?.hiddenDefaultIds) ? raw.hiddenDefaultIds : [];
  const hiddenDefaultIds = Array.from(
    new Set(
      rawHidden
        .map((id: any) => String(id || '').trim().toLowerCase())
        .filter((id: string) => VALID_DEFAULT_BANNER_IDS.has(id))
    )
  ) as string[];

  const showInFooter = raw?.showInFooter === undefined ? true : Boolean(raw.showInFooter);
  const footerCaption = String(raw?.footerCaption || '')
    .replace(/[\r\n\t]+/g, ' ')
    .trim()
    .slice(0, 140);

  const rawSlides = Array.isArray(raw?.customSlides) ? raw.customSlides : [];
  const customSlides: StoredCustomBannerSlide[] = [];
  for (let i = 0; i < rawSlides.length && customSlides.length < 8; i++) {
    const item = rawSlides[i];
    if (!item || typeof item !== 'object') continue;
    const imageUrl = String(item.imageUrl || '').trim();
    if (!isSafeBannerImageUrl(imageUrl)) continue;
    const rawId = String(item.id || '').trim();
    const id = /^[a-zA-Z0-9_-]{3,48}$/.test(rawId)
      ? rawId
      : `custom_slide_${Date.now()}_${i}`;
    const label = String(item.label || `Banner ${customSlides.length + 1}`)
      .replace(/[\r\n\t]+/g, ' ')
      .trim()
      .slice(0, 60) || `Banner ${customSlides.length + 1}`;
    const mediaType = inferBannerMediaType(imageUrl, item.mediaType);
    customSlides.push({ id, label, imageUrl, mediaType });
  }

  const clampFloat = (val: any, min: number, max: number, fallback: number, decimals = 1): number => {
    const n = Number(val);
    if (!Number.isFinite(n)) return fallback;
    const clamped = Math.min(max, Math.max(min, n));
    const factor = Math.pow(10, decimals);
    return Math.round(clamped * factor) / factor;
  };

  const slidePositions: Record<string, StoredBannerSlidePosition> = {};
  const rawPositions = raw?.slidePositions;
  if (rawPositions && typeof rawPositions === 'object' && !Array.isArray(rawPositions)) {
    const entries = Object.entries(rawPositions).slice(0, 16);
    for (const [key, val] of entries) {
      const cleanKey = String(key || '').trim();
      if (!/^[a-zA-Z0-9_-]{2,48}$/.test(cleanKey)) continue;
      if (!val || typeof val !== 'object') continue;
      const p = val as Record<string, any>;
      slidePositions[cleanKey] = {
        posX: clampFloat(p.posX, 0, 100, 50, 1),
        posY: clampFloat(p.posY, 0, 100, 50, 1),
        offsetX: clampFloat(p.offsetX, -45, 45, 0, 1),
        offsetY: clampFloat(p.offsetY, -45, 45, 0, 1),
        scale: clampFloat(p.scale, 0.5, 2, 1, 2)
      };
    }
  }

  return {
    widthPercent: clampInt(raw?.widthPercent, 40, 100, DEFAULT_STORED_BANNER_CONFIG.widthPercent),
    heightDesktop: clampInt(raw?.heightDesktop, 140, 560, DEFAULT_STORED_BANNER_CONFIG.heightDesktop),
    heightMobile: clampInt(raw?.heightMobile, 120, 420, DEFAULT_STORED_BANNER_CONFIG.heightMobile),
    footerHeightDesktop: clampInt(
      raw?.footerHeightDesktop,
      100,
      360,
      DEFAULT_STORED_BANNER_CONFIG.footerHeightDesktop
    ),
    footerHeightMobile: clampInt(
      raw?.footerHeightMobile,
      90,
      260,
      DEFAULT_STORED_BANNER_CONFIG.footerHeightMobile
    ),
    objectFit,
    objectPosition,
    displayMode,
    hiddenDefaultIds,
    showInFooter,
    footerCaption,
    customSlides,
    slidePositions,
    updatedAt: Number(raw?.updatedAt) || Date.now()
  };
}

function readBannerConfig(): StoredBannerConfig {
  if (bannerConfigCache) return bannerConfigCache;
  ensureAuthStorage();
  try {
    if (!fs.existsSync(BANNER_CONFIG_FILE)) {
      bannerConfigCache = { ...DEFAULT_STORED_BANNER_CONFIG };
      return bannerConfigCache;
    }
    const raw = fs.readFileSync(BANNER_CONFIG_FILE, 'utf8');
    bannerConfigCache = sanitizeBannerConfig(JSON.parse(raw));
  } catch {
    bannerConfigCache = { ...DEFAULT_STORED_BANNER_CONFIG };
  }
  return bannerConfigCache;
}

function writeBannerConfig(config: StoredBannerConfig) {
  ensureAuthStorage();
  const clean = sanitizeBannerConfig({ ...config, updatedAt: Date.now() });
  bannerConfigCache = clean;
  try {
    const tmpFile = `${BANNER_CONFIG_FILE}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(clean, null, 2), 'utf8');
    fs.renameSync(tmpFile, BANNER_CONFIG_FILE);
  } catch (err) {
    console.warn('Could not persist banner config:', err);
  }
  return clean;
}

// Public read for banner layout & custom images/GIFs/videos
app.get('/api/banner-config', (_req: Request, res: Response) => {
  return res.json({
    success: true,
    config: readBannerConfig()
  });
});

// Admin-only update for banner media, hidden default slides & width/height settings
app.put('/api/admin/banner-config', (req: Request, res: Response) => {
  const authUser = authenticateRequest(req);
  const isAdmin = Boolean(
    authUser && (authUser.role === 'admin' || authUser.email === ADMIN_NOTIFICATION_EMAIL)
  );
  if (!isAdmin) {
    return res.status(403).json({
      success: false,
      error: 'Chỉ quản trị viên mới có quyền tùy chỉnh ảnh và kích thước banner.'
    });
  }

  const saved = writeBannerConfig(req.body?.config ?? req.body);
  return res.json({
    success: true,
    config: saved
  });
});

// ============================================================
// SHARED SGK IMAGE LIBRARY -> STATIC PROJECT REPO PUBLISHER
// Persists Admin's full image library into /public/sgk-library/
// so GitHub -> Vercel deploys carry 100% of images automatically
// ============================================================
const PUBLIC_SGK_LIB_DIR = path.resolve(__dirname, 'public', 'sgk-library');
const PUBLIC_SGK_LIB_FILES_DIR = path.resolve(PUBLIC_SGK_LIB_DIR, 'files');
const PUBLIC_SGK_LIB_CATALOG = path.resolve(PUBLIC_SGK_LIB_DIR, 'catalog.json');

const SAFE_FILE_KEY_RE = /^[a-zA-Z0-9_-]{3,80}$/;
const SAFE_STATIC_FILE_URL_RE = /^\/sgk-library\/files\/([a-zA-Z0-9_-]{3,80}\.(png|jpg|webp|gif))$/;
const ALLOWED_RASTER_DATA_URL_RE = /^data:image\/(png|jpeg|jpg|webp|gif);base64,([A-Za-z0-9+/=\s]+)$/i;
const MAX_SINGLE_SGK_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB max per image
const MAX_UPLOAD_BATCH_ITEMS = 20;
const MAX_CATALOG_IMAGES = 1500;

function ensurePublicSgkLibraryDirs() {
  if (!fs.existsSync(PUBLIC_SGK_LIB_DIR)) {
    fs.mkdirSync(PUBLIC_SGK_LIB_DIR, { recursive: true });
  }
  if (!fs.existsSync(PUBLIC_SGK_LIB_FILES_DIR)) {
    fs.mkdirSync(PUBLIC_SGK_LIB_FILES_DIR, { recursive: true });
  }
}

function isPathInsideDir(baseDir: string, targetPath: string): boolean {
  const resolvedBase = path.resolve(baseDir);
  const resolvedTarget = path.resolve(targetPath);
  return resolvedTarget.startsWith(resolvedBase + path.sep);
}

function detectRasterMagicExt(buf: Buffer, declaredMime: string): 'png' | 'jpg' | 'webp' | 'gif' | null {
  if (buf.length < 12) return null;
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return 'png';
  }
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return 'jpg';
  }
  // GIF: GIF87a / GIF89a
  if (
    buf[0] === 0x47 &&
    buf[1] === 0x49 &&
    buf[2] === 0x46 &&
    buf[3] === 0x38 &&
    (buf[4] === 0x37 || buf[4] === 0x39) &&
    buf[5] === 0x61
  ) {
    return 'gif';
  }
  // WebP: RIFF....WEBP
  if (
    buf[0] === 0x52 &&
    buf[1] === 0x49 &&
    buf[2] === 0x46 &&
    buf[3] === 0x46 &&
    buf[8] === 0x57 &&
    buf[9] === 0x45 &&
    buf[10] === 0x42 &&
    buf[11] === 0x50
  ) {
    return 'webp';
  }
  void declaredMime;
  return null;
}

function listExistingSharedLibraryFiles(): Record<string, string> {
  ensurePublicSgkLibraryDirs();
  const map: Record<string, string> = {};
  try {
    const entries = fs.readdirSync(PUBLIC_SGK_LIB_FILES_DIR);
    for (const name of entries) {
      const match = name.match(/^([a-zA-Z0-9_-]{3,80})\.(png|jpg|webp|gif)$/);
      if (match) {
        map[match[1]] = `/sgk-library/files/${name}`;
      }
    }
  } catch {}
  return map;
}

function readPublishedCatalogSummary(): {
  count: number;
  fingerprint: string;
  updatedAt: number;
} {
  try {
    if (!fs.existsSync(PUBLIC_SGK_LIB_CATALOG)) {
      return { count: 0, fingerprint: '', updatedAt: 0 };
    }
    const raw = fs.readFileSync(PUBLIC_SGK_LIB_CATALOG, 'utf8');
    const parsed = JSON.parse(raw);
    const imagesArr = Array.isArray(parsed?.images) ? parsed.images : [];
    return {
      count: imagesArr.length,
      fingerprint: typeof parsed?.fingerprint === 'string' ? parsed.fingerprint : '',
      updatedAt: Number(parsed?.updatedAt) || 0
    };
  } catch {
    return { count: 0, fingerprint: '', updatedAt: 0 };
  }
}

function isSafeCatalogImageUrl(url: string): boolean {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (trimmed.length === 0 || trimmed.length > 2 * 1024 * 1024) return false;
  if (SAFE_STATIC_FILE_URL_RE.test(trimmed)) return true;
  if (trimmed.startsWith('/assets/') && !trimmed.includes('..') && !trimmed.includes('\\')) {
    return true;
  }
  if (/^https:\/\/[^\s"'<>]+$/i.test(trimmed)) return true;
  if (ALLOWED_RASTER_DATA_URL_RE.test(trimmed)) return true;
  if (trimmed.startsWith('data:image/svg+xml')) {
    // Allow built-in vector formation diagrams only when free of active script/event vectors
    const decoded = (() => {
      try {
        if (trimmed.includes(';base64,')) {
          return Buffer.from(trimmed.split(';base64,')[1] || '', 'base64').toString('utf8');
        }
        return decodeURIComponent(trimmed.split(',')[1] || '');
      } catch {
        return trimmed;
      }
    })();
    if (/<script\b|javascript:|on[a-z]+\s*=|<foreignObject\b/i.test(decoded)) {
      return false;
    }
    return true;
  }
  return false;
}

function sanitizeCatalogImageItem(raw: any): Record<string, unknown> | null {
  if (!raw || typeof raw !== 'object') return null;
  const id = typeof raw.id === 'string' ? raw.id.trim().slice(0, 120) : '';
  const imgUrl = typeof raw.imgUrl === 'string' ? raw.imgUrl.trim() : '';
  if (!id || !isSafeCatalogImageUrl(imgUrl)) return null;

  const allowedFolders = new Set([
    'kyThuat',
    'luyenTap',
    'vanDung',
    'khoiDong',
    'troChoi',
    'troChoiKhoiDong'
  ]);
  const allowedCategories = new Set([
    'dong_tac',
    'tap_luyen',
    'tro_choi',
    'van_dung',
    'khoi_dong',
    'tro_choi_khoi_dong'
  ]);

  const item: Record<string, unknown> = {
    id,
    title: typeof raw.title === 'string' ? raw.title.trim().slice(0, 260) : 'Ảnh SGK GDTC',
    grade: typeof raw.grade === 'string' && /^[1-5]$/.test(raw.grade.trim()) ? raw.grade.trim() : '1',
    category: allowedCategories.has(raw.category) ? raw.category : 'dong_tac',
    imgUrl,
    caption: typeof raw.caption === 'string' ? raw.caption.trim().slice(0, 1000) : '',
    selected: false
  };

  if (typeof raw.topicId === 'string' && raw.topicId.trim()) {
    item.topicId = raw.topicId.trim().slice(0, 120);
  }
  if (typeof raw.topicTitle === 'string' && raw.topicTitle.trim()) {
    item.topicTitle = raw.topicTitle.trim().slice(0, 220);
  }
  if (typeof raw.lessonId === 'string' && raw.lessonId.trim()) {
    item.lessonId = raw.lessonId.trim().slice(0, 120);
  }
  if (typeof raw.lessonTitle === 'string' && raw.lessonTitle.trim()) {
    item.lessonTitle = raw.lessonTitle.trim().slice(0, 260);
  }
  if (typeof raw.folder === 'string' && allowedFolders.has(raw.folder)) {
    item.folder = raw.folder;
  }
  if (typeof raw.page === 'number' && Number.isFinite(raw.page) && raw.page >= 0 && raw.page <= 500) {
    item.page = Math.round(raw.page);
  }
  if (typeof raw.sortOrder === 'number' && Number.isFinite(raw.sortOrder)) {
    item.sortOrder = Math.round(raw.sortOrder);
  }
  if (Array.isArray(raw.matchKeywords)) {
    const cleanKeywords = raw.matchKeywords
      .filter((k: unknown): k is string => typeof k === 'string' && k.trim().length > 0)
      .map((k: string) => k.trim().slice(0, 80))
      .slice(0, 30);
    if (cleanKeywords.length > 0) {
      item.matchKeywords = cleanKeywords;
    }
  }
  if (typeof raw.createdAt === 'number' && Number.isFinite(raw.createdAt)) {
    item.createdAt = Math.round(raw.createdAt);
  }
  if (typeof raw.updatedAt === 'number' && Number.isFinite(raw.updatedAt)) {
    item.updatedAt = Math.round(raw.updatedAt);
  }

  return item;
}

// Read-only status endpoint used by the client to detect writable AI Studio workspace vs Vercel static CDN
app.get('/api/shared-library/status', (_req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'no-store');
  const summary = readPublishedCatalogSummary();
  const existingFilesByKey = listExistingSharedLibraryFiles();
  return res.json({
    available: true,
    count: summary.count,
    fingerprint: summary.fingerprint,
    updatedAt: summary.updatedAt,
    existingFilesByKey
  });
});

// Admin-only batch upload of raster images into /public/sgk-library/files/
app.post('/api/admin/shared-library/upload-batch', (req: Request, res: Response) => {
  const authUser = authenticateRequest(req);
  const isAdmin = Boolean(
    authUser && (authUser.role === 'admin' || authUser.email === ADMIN_NOTIFICATION_EMAIL)
  );
  if (!isAdmin) {
    return res.status(403).json({
      success: false,
      error: 'Chỉ quản trị viên mới có quyền lưu kho ảnh dùng chung vào dự án.'
    });
  }

  const items = Array.isArray(req.body?.items) ? req.body.items : [];
  if (items.length === 0) {
    return res.json({ success: true, savedUrls: {}, savedCount: 0 });
  }
  if (items.length > MAX_UPLOAD_BATCH_ITEMS) {
    return res.status(400).json({
      success: false,
      error: `Mỗi lượt chỉ cho phép tải tối đa ${MAX_UPLOAD_BATCH_ITEMS} ảnh.`
    });
  }

  ensurePublicSgkLibraryDirs();
  const savedUrls: Record<string, string> = {};
  let savedCount = 0;

  for (const entry of items) {
    const id = typeof entry?.id === 'string' ? entry.id.trim() : '';
    const fileKey = typeof entry?.fileKey === 'string' ? entry.fileKey.trim() : '';
    const dataUrl = typeof entry?.dataUrl === 'string' ? entry.dataUrl.trim() : '';

    if (!id || !SAFE_FILE_KEY_RE.test(fileKey)) continue;
    const match = dataUrl.match(ALLOWED_RASTER_DATA_URL_RE);
    if (!match) continue;

    const declaredMime = match[1].toLowerCase();
    const base64Payload = match[2].replace(/\s+/g, '');
    const buffer = Buffer.from(base64Payload, 'base64');
    if (buffer.length < 12 || buffer.length > MAX_SINGLE_SGK_IMAGE_BYTES) continue;

    const verifiedExt = detectRasterMagicExt(buffer, declaredMime);
    if (!verifiedExt) continue;

    const fileName = `${fileKey}.${verifiedExt}`;
    const destPath = path.resolve(PUBLIC_SGK_LIB_FILES_DIR, fileName);
    if (!isPathInsideDir(PUBLIC_SGK_LIB_FILES_DIR, destPath)) continue;

    try {
      if (!fs.existsSync(destPath)) {
        const tmpPath = `${destPath}.tmp`;
        fs.writeFileSync(tmpPath, buffer);
        fs.renameSync(tmpPath, destPath);
      }
      savedUrls[id] = `/sgk-library/files/${fileName}`;
      savedCount++;
    } catch (err) {
      console.warn('Could not write shared library image:', fileName, err);
    }
  }

  return res.json({
    success: true,
    savedUrls,
    savedCount
  });
});

// Admin-only atomic commit of /public/sgk-library/catalog.json + safe orphan file cleanup
app.post('/api/admin/shared-library/commit', (req: Request, res: Response) => {
  const authUser = authenticateRequest(req);
  const isAdmin = Boolean(
    authUser && (authUser.role === 'admin' || authUser.email === ADMIN_NOTIFICATION_EMAIL)
  );
  if (!isAdmin) {
    return res.status(403).json({
      success: false,
      error: 'Chỉ quản trị viên mới có quyền cập nhật danh mục kho ảnh Vercel.'
    });
  }

  const rawImages = Array.isArray(req.body?.images) ? req.body.images : null;
  if (!rawImages) {
    return res.status(400).json({
      success: false,
      error: 'Danh sách ảnh không hợp lệ.'
    });
  }
  if (rawImages.length > MAX_CATALOG_IMAGES) {
    return res.status(400).json({
      success: false,
      error: `Thư viện vượt quá giới hạn tối đa ${MAX_CATALOG_IMAGES} ảnh.`
    });
  }

  ensurePublicSgkLibraryDirs();

  const seenIds = new Set<string>();
  const sanitizedImages: Record<string, unknown>[] = [];
  const referencedFileNames = new Set<string>();

  for (const raw of rawImages) {
    const clean = sanitizeCatalogImageItem(raw);
    if (!clean) continue;
    const cleanId = clean.id as string;
    if (seenIds.has(cleanId)) continue;
    seenIds.add(cleanId);
    sanitizedImages.push(clean);

    const urlStr = clean.imgUrl as string;
    const fileMatch = urlStr.match(SAFE_STATIC_FILE_URL_RE);
    if (fileMatch) {
      referencedFileNames.add(fileMatch[1]);
    }
  }

  const removedDefaultIds = Array.isArray(req.body?.removedDefaultIds)
    ? req.body.removedDefaultIds
        .filter((x: unknown): x is string => typeof x === 'string' && x.trim().length > 0)
        .map((x: string) => x.trim().slice(0, 120))
        .slice(0, 500)
    : [];

  const fingerprint =
    typeof req.body?.fingerprint === 'string'
      ? req.body.fingerprint.trim().slice(0, 120)
      : '';

  const updatedAt = Date.now();
  const payload = {
    version: 1,
    updatedAt,
    fingerprint,
    totalCount: sanitizedImages.length,
    removedDefaultIds,
    images: sanitizedImages
  };

  try {
    const tmpCatalog = `${PUBLIC_SGK_LIB_CATALOG}.tmp`;
    fs.writeFileSync(tmpCatalog, JSON.stringify(payload, null, 2), 'utf8');
    fs.renameSync(tmpCatalog, PUBLIC_SGK_LIB_CATALOG);
  } catch (err) {
    console.error('Failed to commit shared library catalog:', err);
    return res.status(500).json({
      success: false,
      error: 'Không thể ghi tệp danh mục kho ảnh vào thư mục dự án.'
    });
  }

  // Safely prune orphaned image files no longer referenced by catalog.json
  let prunedCount = 0;
  try {
    const existingFiles = fs.readdirSync(PUBLIC_SGK_LIB_FILES_DIR);
    for (const name of existingFiles) {
      if (referencedFileNames.has(name)) continue;
      if (!/^[a-zA-Z0-9_-]{3,80}\.(png|jpg|webp|gif)(\.tmp)?$/.test(name)) continue;
      const target = path.resolve(PUBLIC_SGK_LIB_FILES_DIR, name);
      if (isPathInsideDir(PUBLIC_SGK_LIB_FILES_DIR, target)) {
        try {
          fs.unlinkSync(target);
          prunedCount++;
        } catch {}
      }
    }
  } catch {}

  return res.json({
    success: true,
    count: sanitizedImages.length,
    updatedAt,
    fingerprint,
    prunedCount
  });
});

// ============================================================
// SUPER ADMIN LIVE APP CONFIG (Zero-Code Control Center)
// ============================================================
const APP_CONFIG_FILE = path.join(DATA_DIR, 'app-config.json');

interface StoredAppConfig {
  // Feature Flags & Free Experience Unlocks
  allowFreeLibraryDownload: boolean;
  allowFreeCurrentWeekDownload: boolean;
  allowFreeConsecutiveWeeksDownload: boolean;
  freeConsecutiveWeeksCount: number;
  allowFreeAllWeeksDownload: boolean;
  allowGuestPreviewWithoutLogin: boolean;
  allowFreeImageScan: boolean;
  allowFreeAiHdCreate: boolean;
  allowFreeHdImageDownload: boolean;
  allowFreeHocLieuGdtc: boolean;
  allowFreeVirtualTeacher: boolean;
  allowFreeTemplateLab: boolean;
  enableFreeAiMediaMode: boolean;
  enablePaidAiMediaMode: boolean;
  // Branding & Global Announcement CMS
  appName: string;
  appVersionBadge: string;
  appSubtitle: string;
  footerDescription: string;
  authorName: string;
  authorOrg: string;
  supportEmail: string;
  supportPhone: string;
  fanpageName: string;
  fanpageUrl: string;
  facebookGroupUrl: string;
  announcementEnabled: boolean;
  announcementText: string;
  announcementTone: 'info' | 'success' | 'warning' | 'holiday';
  // Pricing, Trial & VietQR Bank Info
  trialDurationDays: number;
  priceWeekVnd: number;
  priceMonthVnd: number;
  priceSemesterVnd: number;
  priceFullYearVnd: number;
  bankCode: string;
  bankName: string;
  bankAccountNumber: string;
  bankAccountHolder: string;
  bankAccountHolderAscii: string;
  // Maintenance Mode
  maintenanceMode: boolean;
  maintenanceMessage: string;
  updatedAt: number;
}

const DEFAULT_STORED_APP_CONFIG: StoredAppConfig = {
  allowFreeLibraryDownload: false,
  allowFreeCurrentWeekDownload: true,
  allowFreeConsecutiveWeeksDownload: true,
  freeConsecutiveWeeksCount: 4,
  allowFreeAllWeeksDownload: false,
  allowGuestPreviewWithoutLogin: true,
  allowFreeImageScan: true,
  allowFreeAiHdCreate: true,
  allowFreeHdImageDownload: false,
  allowFreeHocLieuGdtc: true,
  allowFreeVirtualTeacher: true,
  allowFreeTemplateLab: true,
  enableFreeAiMediaMode: true,
  enablePaidAiMediaMode: true,
  appName: 'PE SmartPlan',
  appVersionBadge: '2.0',
  appSubtitle: 'Giáo án GDTC Tiểu học · GDPT 2018',
  footerDescription:
    'Hỗ trợ giáo viên Giáo dục Thể chất tiểu học soạn Kế hoạch bài dạy 4 cột, quản lý kho ảnh SGK, sơ đồ trò chơi và xuất Word A4 nhanh gọn trên cả máy tính và điện thoại.',
  authorName: 'Lê Quốc Hưng',
  authorOrg: 'Trường TH&THCS Nghĩa Hiệp',
  supportEmail: 'quantri@smartplan.pro.vn',
  supportPhone: '0915900112',
  fanpageName: 'PE SmartPlan 2.0 — Giáo Án GDTC 2018',
  fanpageUrl: 'https://www.facebook.com/PESMARTPLAN20',
  facebookGroupUrl: 'https://www.facebook.com/groups/1439037848220116',
  announcementEnabled: false,
  announcementText: '',
  announcementTone: 'info',
  trialDurationDays: 120,
  priceWeekVnd: 20000,
  priceMonthVnd: 80000,
  priceSemesterVnd: 360000,
  priceFullYearVnd: 700000,
  bankCode: 'VCB',
  bankName: 'Vietcombank',
  bankAccountNumber: '0271000960686',
  bankAccountHolder: 'Lê Quốc Hưng',
  bankAccountHolderAscii: 'LE QUOC HUNG',
  maintenanceMode: false,
  maintenanceMessage: 'Hệ thống đang được quản trị viên cập nhật dữ liệu giáo án. Vui lòng quay lại sau ít phút!',
  updatedAt: 0
};

let appConfigCache: StoredAppConfig | null = null;

function cleanTextField(val: unknown, fallback: string, maxLen: number): string {
  if (typeof val !== 'string') return fallback;
  return val.trim().slice(0, maxLen);
}

function clampInt(val: unknown, fallback: number, min: number, max: number): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
}

function sanitizeAppConfig(raw: any): StoredAppConfig {
  const d = DEFAULT_STORED_APP_CONFIG;
  const toneRaw = raw?.announcementTone;
  const announcementTone: StoredAppConfig['announcementTone'] =
    toneRaw === 'success' || toneRaw === 'warning' || toneRaw === 'holiday' ? toneRaw : 'info';

  const bankCodeClean = cleanTextField(raw?.bankCode, d.bankCode, 16)
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '') || d.bankCode;
  const bankAccClean = cleanTextField(raw?.bankAccountNumber, d.bankAccountNumber, 32)
    .replace(/[^0-9A-Za-z]/g, '') || d.bankAccountNumber;
  const bankHolderAsciiClean = cleanTextField(raw?.bankAccountHolderAscii, d.bankAccountHolderAscii, 60)
    .toUpperCase()
    .replace(/[^A-Z0-9 ]/g, '') || d.bankAccountHolderAscii;

  return {
    allowFreeLibraryDownload:
      typeof raw?.allowFreeLibraryDownload === 'boolean'
        ? raw.allowFreeLibraryDownload
        : d.allowFreeLibraryDownload,
    allowFreeCurrentWeekDownload:
      typeof raw?.allowFreeCurrentWeekDownload === 'boolean'
        ? raw.allowFreeCurrentWeekDownload
        : d.allowFreeCurrentWeekDownload,
    allowFreeConsecutiveWeeksDownload:
      typeof raw?.allowFreeConsecutiveWeeksDownload === 'boolean'
        ? raw.allowFreeConsecutiveWeeksDownload
        : d.allowFreeConsecutiveWeeksDownload,
    freeConsecutiveWeeksCount: clampInt(raw?.freeConsecutiveWeeksCount, d.freeConsecutiveWeeksCount, 1, 10),
    allowFreeAllWeeksDownload:
      typeof raw?.allowFreeAllWeeksDownload === 'boolean'
        ? raw.allowFreeAllWeeksDownload
        : d.allowFreeAllWeeksDownload,
    allowGuestPreviewWithoutLogin:
      typeof raw?.allowGuestPreviewWithoutLogin === 'boolean'
        ? raw.allowGuestPreviewWithoutLogin
        : d.allowGuestPreviewWithoutLogin,
    allowFreeImageScan:
      typeof raw?.allowFreeImageScan === 'boolean'
        ? raw.allowFreeImageScan
        : d.allowFreeImageScan,
    allowFreeAiHdCreate:
      typeof raw?.allowFreeAiHdCreate === 'boolean'
        ? raw.allowFreeAiHdCreate
        : d.allowFreeAiHdCreate,
    allowFreeHdImageDownload:
      typeof raw?.allowFreeHdImageDownload === 'boolean'
        ? raw.allowFreeHdImageDownload
        : d.allowFreeHdImageDownload,
    allowFreeHocLieuGdtc:
      typeof raw?.allowFreeHocLieuGdtc === 'boolean'
        ? raw.allowFreeHocLieuGdtc
        : d.allowFreeHocLieuGdtc,
    allowFreeVirtualTeacher:
      typeof raw?.allowFreeVirtualTeacher === 'boolean'
        ? raw.allowFreeVirtualTeacher
        : d.allowFreeVirtualTeacher,
    allowFreeTemplateLab:
      typeof raw?.allowFreeTemplateLab === 'boolean'
        ? raw.allowFreeTemplateLab
        : d.allowFreeTemplateLab,
    enableFreeAiMediaMode:
      typeof raw?.enableFreeAiMediaMode === 'boolean'
        ? raw.enableFreeAiMediaMode
        : d.enableFreeAiMediaMode,
    enablePaidAiMediaMode:
      typeof raw?.enablePaidAiMediaMode === 'boolean'
        ? raw.enablePaidAiMediaMode
        : d.enablePaidAiMediaMode,
    appName: cleanTextField(raw?.appName, d.appName, 60) || d.appName,
    appVersionBadge: cleanTextField(raw?.appVersionBadge, d.appVersionBadge, 20),
    appSubtitle: cleanTextField(raw?.appSubtitle, d.appSubtitle, 120) || d.appSubtitle,
    footerDescription: cleanTextField(raw?.footerDescription, d.footerDescription, 320),
    authorName: cleanTextField(raw?.authorName, d.authorName, 80) || d.authorName,
    authorOrg: cleanTextField(raw?.authorOrg, d.authorOrg, 120),
    supportEmail: cleanTextField(raw?.supportEmail, d.supportEmail, 100) || d.supportEmail,
    supportPhone: cleanTextField(raw?.supportPhone, d.supportPhone, 40),
    fanpageName: cleanTextField(raw?.fanpageName, d.fanpageName, 100) || d.fanpageName,
    fanpageUrl:
      typeof raw?.fanpageUrl === 'string' && /^https?:\/\//i.test(raw.fanpageUrl.trim())
        ? raw.fanpageUrl.trim().slice(0, 260)
        : d.fanpageUrl,
    facebookGroupUrl:
      typeof raw?.facebookGroupUrl === 'string' && /^https?:\/\//i.test(raw.facebookGroupUrl.trim())
        ? raw.facebookGroupUrl.trim().slice(0, 260)
        : d.facebookGroupUrl,
    announcementEnabled:
      typeof raw?.announcementEnabled === 'boolean' ? raw.announcementEnabled : d.announcementEnabled,
    announcementText: cleanTextField(raw?.announcementText, d.announcementText, 260),
    announcementTone,
    trialDurationDays: clampInt(raw?.trialDurationDays, d.trialDurationDays, 1, 3650),
    priceWeekVnd: clampInt(raw?.priceWeekVnd, d.priceWeekVnd, 0, 10_000_000),
    priceMonthVnd: clampInt(raw?.priceMonthVnd, d.priceMonthVnd, 0, 20_000_000),
    priceSemesterVnd: clampInt(raw?.priceSemesterVnd, d.priceSemesterVnd, 0, 30_000_000),
    priceFullYearVnd: clampInt(raw?.priceFullYearVnd, d.priceFullYearVnd, 0, 50_000_000),
    bankCode: bankCodeClean,
    bankName: cleanTextField(raw?.bankName, d.bankName, 60) || d.bankName,
    bankAccountNumber: bankAccClean,
    bankAccountHolder: cleanTextField(raw?.bankAccountHolder, d.bankAccountHolder, 80) || d.bankAccountHolder,
    bankAccountHolderAscii: bankHolderAsciiClean,
    maintenanceMode: typeof raw?.maintenanceMode === 'boolean' ? raw.maintenanceMode : d.maintenanceMode,
    maintenanceMessage:
      cleanTextField(raw?.maintenanceMessage, d.maintenanceMessage, 280) || d.maintenanceMessage,
    updatedAt: Number.isFinite(Number(raw?.updatedAt)) ? Number(raw.updatedAt) : Date.now()
  };
}

function readAppConfig(): StoredAppConfig {
  if (appConfigCache) return appConfigCache;
  ensureAuthStorage();
  try {
    if (fs.existsSync(APP_CONFIG_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(APP_CONFIG_FILE, 'utf8'));
      appConfigCache = sanitizeAppConfig(parsed);
      return appConfigCache;
    }
  } catch {
    // ignore corrupt file
  }
  appConfigCache = { ...DEFAULT_STORED_APP_CONFIG };
  return appConfigCache;
}

function writeAppConfig(config: Partial<StoredAppConfig>): StoredAppConfig {
  ensureAuthStorage();
  const merged = { ...readAppConfig(), ...config, updatedAt: Date.now() };
  const clean = sanitizeAppConfig(merged);
  appConfigCache = clean;
  try {
    const tmpFile = `${APP_CONFIG_FILE}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(clean, null, 2), 'utf8');
    fs.renameSync(tmpFile, APP_CONFIG_FILE);
  } catch (err) {
    console.warn('Could not persist app config:', err);
  }
  return clean;
}

// Public read for live application configuration (safe public fields only)
app.get('/api/app-config', (_req: Request, res: Response) => {
  return res.json({
    success: true,
    config: readAppConfig()
  });
});

// Admin-only update for global app settings, feature flags, pricing, announcements & maintenance mode
app.put('/api/admin/app-config', (req: Request, res: Response) => {
  const authUser = authenticateRequest(req);
  const isAdmin = Boolean(
    authUser && (authUser.role === 'admin' || authUser.email === ADMIN_NOTIFICATION_EMAIL)
  );
  if (!isAdmin) {
    return res.status(403).json({
      success: false,
      error: 'Chỉ quản trị viên mới có quyền cập nhật cấu hình ứng dụng toàn hệ thống.'
    });
  }

  const saved = writeAppConfig(req.body?.config ?? req.body ?? {});
  return res.json({
    success: true,
    config: saved
  });
});

// ============================================================================
// INTRO HERO DECORATIVE 10s VIDEO SHOWCASE & AUTHOR CARD VISIBILITY CONFIG
// ============================================================================
const HERO_DECOR_CONFIG_FILE = path.join(DATA_DIR, 'hero-decor-config.json');
const HERO_DECOR_PUBLIC_DIR = path.join(__dirname, 'public', 'assets', 'hero-decor');

interface CustomHeroDecorVideo {
  id: string;
  title: string;
  badge: string;
  subtitle: string;
  videoUrl: string;
  durationSec: number;
  hasAudio: boolean;
  createdAt: number;
}

type HeroDecorBlendMode = 'normal' | 'lighten' | 'screen' | 'soft-light';

interface StoredHeroDecorConfig {
  showAuthorCardOnIntro: boolean;
  activeVideoId: string;
  blendMode: HeroDecorBlendMode;
  videoOpacity: number;
  customVideos: CustomHeroDecorVideo[];
  updatedAt: number;
}

const DEFAULT_HERO_DECOR_CONFIG: StoredHeroDecorConfig = {
  showAuthorCardOnIntro: false,
  activeVideoId: 'vietnam_flag',
  blendMode: 'lighten',
  videoOpacity: 78,
  customVideos: [],
  updatedAt: 0,
};

let heroDecorConfigCache: StoredHeroDecorConfig | null = null;

function sanitizeHeroDecorConfig(raw: any): StoredHeroDecorConfig {
  const customVideos: CustomHeroDecorVideo[] = Array.isArray(raw?.customVideos)
    ? raw.customVideos
        .filter((v: any) => v && typeof v.id === 'string' && typeof v.videoUrl === 'string')
        .slice(0, 12)
        .map((v: any) => ({
          id: String(v.id).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48),
          title: cleanTextField(v.title, 'Video trang trí định kỳ', 80) || 'Video trang trí định kỳ',
          badge: cleanTextField(v.badge, 'Chủ đề định kỳ', 32) || 'Chủ đề định kỳ',
          subtitle: cleanTextField(v.subtitle, 'Điểm nhấn hiện đại trên banner trang giới thiệu', 160),
          videoUrl: String(v.videoUrl).startsWith('/assets/hero-decor/')
            ? String(v.videoUrl).slice(0, 200)
            : '',
          durationSec: clampInt(v.durationSec, 10, 4, 20),
          hasAudio: Boolean(v.hasAudio),
          createdAt: Number.isFinite(Number(v.createdAt)) ? Number(v.createdAt) : Date.now(),
        }))
        .filter((v: CustomHeroDecorVideo) => Boolean(v.id && v.videoUrl))
    : [];

  const allowedBlendModes: HeroDecorBlendMode[] = ['normal', 'lighten', 'screen', 'soft-light'];
  const rawBlend = String(raw?.blendMode || '').trim() as HeroDecorBlendMode;
  const blendMode: HeroDecorBlendMode = allowedBlendModes.includes(rawBlend)
    ? rawBlend
    : DEFAULT_HERO_DECOR_CONFIG.blendMode;

  return {
    showAuthorCardOnIntro:
      typeof raw?.showAuthorCardOnIntro === 'boolean'
        ? raw.showAuthorCardOnIntro
        : DEFAULT_HERO_DECOR_CONFIG.showAuthorCardOnIntro,
    activeVideoId:
      cleanTextField(raw?.activeVideoId, DEFAULT_HERO_DECOR_CONFIG.activeVideoId, 60) ||
      DEFAULT_HERO_DECOR_CONFIG.activeVideoId,
    blendMode,
    videoOpacity: clampInt(raw?.videoOpacity, DEFAULT_HERO_DECOR_CONFIG.videoOpacity, 30, 95),
    customVideos,
    updatedAt: Number.isFinite(Number(raw?.updatedAt)) ? Number(raw.updatedAt) : Date.now(),
  };
}

function readHeroDecorConfig(): StoredHeroDecorConfig {
  if (heroDecorConfigCache) return heroDecorConfigCache;
  ensureAuthStorage();
  try {
    if (fs.existsSync(HERO_DECOR_CONFIG_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(HERO_DECOR_CONFIG_FILE, 'utf8'));
      heroDecorConfigCache = sanitizeHeroDecorConfig(parsed);
      return heroDecorConfigCache;
    }
  } catch {
    // ignore corrupt file
  }
  heroDecorConfigCache = { ...DEFAULT_HERO_DECOR_CONFIG };
  return heroDecorConfigCache;
}

function writeHeroDecorConfig(patch: Partial<StoredHeroDecorConfig>): StoredHeroDecorConfig {
  ensureAuthStorage();
  const merged = { ...readHeroDecorConfig(), ...patch, updatedAt: Date.now() };
  const clean = sanitizeHeroDecorConfig(merged);
  heroDecorConfigCache = clean;
  try {
    const tmpFile = `${HERO_DECOR_CONFIG_FILE}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(clean, null, 2), 'utf8');
    fs.renameSync(tmpFile, HERO_DECOR_CONFIG_FILE);
  } catch (err) {
    console.warn('Could not persist hero decor config:', err);
  }
  return clean;
}

function runFfmpegAsync(args: string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    execFile('ffmpeg', args, { timeout: 60000, maxBuffer: 8 * 1024 * 1024 }, (err, _stdout, stderr) => {
      if (err) {
        reject(new Error(stderr ? String(stderr).slice(-400) : err.message));
      } else {
        resolve();
      }
    });
  });
}

// Public read for intro hero decorative video & author card visibility
app.get('/api/hero-decor', (_req: Request, res: Response) => {
  return res.json({
    success: true,
    config: readHeroDecorConfig(),
  });
});

// Admin-only update for active decorative video, author card default visibility, or removing custom videos
app.put('/api/admin/hero-decor', async (req: Request, res: Response) => {
  const authUser = authenticateRequest(req);
  const sessionAdmin = Boolean(
    authUser && (authUser.role === 'admin' || authUser.email === ADMIN_NOTIFICATION_EMAIL)
  );
  const adminCheck = sessionAdmin ? { ok: true } : await verifyAdminMarketingRequest(req);
  if (!adminCheck.ok) {
    return res.status(403).json({
      success: false,
      error: 'Chỉ quản trị viên mới có quyền đổi video trang trí hoặc cấu hình hiển thị tác giả toàn hệ thống.',
    });
  }

  const curr = readHeroDecorConfig();
  const body = req.body || {};
  let nextCustomVideos = curr.customVideos;
  if (typeof body.deleteCustomVideoId === 'string' && body.deleteCustomVideoId.trim()) {
    const delId = body.deleteCustomVideoId.trim();
    const target = curr.customVideos.find((v) => v.id === delId);
    if (target && target.videoUrl.startsWith('/assets/hero-decor/custom_')) {
      const targetPath = path.join(HERO_DECOR_PUBLIC_DIR, path.basename(target.videoUrl));
      try {
        if (fs.existsSync(targetPath)) fs.unlinkSync(targetPath);
      } catch {
        // ignore
      }
    }
    nextCustomVideos = curr.customVideos.filter((v) => v.id !== delId);
  }

  const nextActiveId =
    typeof body.activeVideoId === 'string' && body.activeVideoId.trim()
      ? body.activeVideoId.trim()
      : curr.activeVideoId === body.deleteCustomVideoId
        ? 'vietnam_flag'
        : curr.activeVideoId;

  const saved = writeHeroDecorConfig({
    showAuthorCardOnIntro:
      typeof body.showAuthorCardOnIntro === 'boolean'
        ? body.showAuthorCardOnIntro
        : curr.showAuthorCardOnIntro,
    activeVideoId: nextActiveId,
    blendMode: typeof body.blendMode === 'string' ? (body.blendMode as HeroDecorBlendMode) : curr.blendMode,
    videoOpacity:
      body.videoOpacity !== undefined ? clampInt(body.videoOpacity, curr.videoOpacity, 30, 95) : curr.videoOpacity,
    customVideos: nextCustomVideos,
  });

  return res.json({
    success: true,
    config: saved,
  });
});

// Admin-only upload of a new periodic decorative video (auto-trimmed to ~10s and optimized for fast hero playback)
app.post(
  '/api/admin/hero-decor/upload',
  express.raw({ type: '*/*', limit: '45mb' }),
  async (req: Request, res: Response) => {
    const authUser = authenticateRequest(req);
    const sessionAdmin = Boolean(
      authUser && (authUser.role === 'admin' || authUser.email === ADMIN_NOTIFICATION_EMAIL)
    );
    const adminCheck = sessionAdmin ? { ok: true } : await verifyAdminMarketingRequest(req);
    if (!adminCheck.ok) {
      return res.status(403).json({
        success: false,
        error: 'Chỉ quản trị viên mới có quyền tải video trang trí định kỳ lên banner.',
      });
    }

    const rawBuf = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
    if (rawBuf.length < 1024) {
      return res.status(400).json({
        success: false,
        error: 'Tệp video tải lên không hợp lệ hoặc quá nhỏ.',
      });
    }

    const decodeHeader = (val: unknown, fallback: string) => {
      try {
        const s = decodeURIComponent(String(val || '')).trim();
        return s || fallback;
      } catch {
        return fallback;
      }
    };

    const rawFileName = decodeHeader(req.headers['x-file-name'], 'video_trang_tri.mp4');
    const title = decodeHeader(req.headers['x-title'], rawFileName.replace(/\.[^.]+$/, '')).slice(0, 80);
    const badge = decodeHeader(req.headers['x-badge'], 'Điểm nhấn định kỳ').slice(0, 32);
    const subtitle = decodeHeader(
      req.headers['x-subtitle'],
      'Video trang trí ngắn 10 giây làm điểm nhấn sinh động cho trang giới thiệu'
    ).slice(0, 160);
    const clipDuration = clampInt(req.headers['x-duration-sec'], 10, 5, 15);

    const ext = path.extname(rawFileName).toLowerCase().replace(/[^a-z0-9.]/g, '') || '.mp4';
    const id = `custom_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
    const tmpInput = path.join(os.tmpdir(), `hero_in_${id}${ext}`);
    const outFileName = `${id}.mp4`;
    const outPath = path.join(HERO_DECOR_PUBLIC_DIR, outFileName);

    try {
      fs.mkdirSync(HERO_DECOR_PUBLIC_DIR, { recursive: true });
      fs.writeFileSync(tmpInput, rawBuf);

      // Trim to clipDuration (default 10s), crisp 854x480 H.264 + AAC with smooth audio fade & faststart
      await runFfmpegAsync([
        '-y',
        '-ss',
        '0',
        '-t',
        String(clipDuration),
        '-i',
        tmpInput,
        '-vf',
        'scale=854:480:force_original_aspect_ratio=decrease,pad=854:480:(ow-iw)/2:(oh-ih)/2,format=yuv420p',
        '-c:v',
        'libx264',
        '-preset',
        'fast',
        '-crf',
        '24',
        '-c:a',
        'aac',
        '-b:a',
        '128k',
        '-movflags',
        '+faststart',
        outPath,
      ]);

      const actualDur = Math.min(clipDuration, Math.max(4, Math.round(await probeBufferDurationSec(fs.readFileSync(outPath)) || clipDuration)));
      const newItem: CustomHeroDecorVideo = {
        id,
        title,
        badge,
        subtitle,
        videoUrl: `/assets/hero-decor/${outFileName}`,
        durationSec: actualDur,
        hasAudio: true,
        createdAt: Date.now(),
      };

      const curr = readHeroDecorConfig();
      const saved = writeHeroDecorConfig({
        activeVideoId: newItem.id,
        customVideos: [newItem, ...curr.customVideos].slice(0, 10),
      });

      return res.json({
        success: true,
        video: newItem,
        config: saved,
      });
    } catch (err: any) {
      console.error('[hero-decor/upload] failed:', err);
      return res.status(500).json({
        success: false,
        error: 'Không thể xử lý tệp video tải lên. Vui lòng chọn video định dạng MP4 hoặc WebM.',
      });
    } finally {
      try {
        if (fs.existsSync(tmpInput)) fs.unlinkSync(tmpInput);
      } catch {
        // ignore
      }
    }
  }
);

// User submits uploaded bank transfer screenshot for admin verification
app.post('/api/payment-requests', (req: Request, res: Response) => {
  const authUser = authenticateRequest(req);
  const rawEmail = String(authUser?.email || req.body?.email || '')
    .replace(/[\s\u200B-\u200D\uFEFF]+/g, '')
    .trim()
    .toLowerCase();

  if (!rawEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)) {
    return res.status(400).json({ success: false, error: 'Vui lòng đăng nhập Email trước khi gửi ảnh chuyển khoản.' });
  }

  const proofImageDataUrl = String(req.body?.proofImageDataUrl || '').trim();
  if (!proofImageDataUrl.startsWith('data:image/') || proofImageDataUrl.length > 2_500_000) {
    return res.status(400).json({
      success: false,
      error: 'Vui lòng tải lên hình ảnh chuyển khoản thành công hợp lệ (dung lượng dưới 2MB).'
    });
  }

  const planIdRaw = String(req.body?.planId || 'week_1') as 'week_1' | 'month_1' | 'semester_1' | 'year_1';
  const planId = SERVER_PLANS[planIdRaw] ? planIdRaw : 'week_1';
  const plan = SERVER_PLANS[planId];
  const now = Date.now();
  const shortCode = crypto.randomBytes(2).toString('hex').toUpperCase();

  const record: StoredPaymentProofRequest = {
    id: `YC-${shortCode}-${String(now).slice(-4)}`,
    userId: authUser?.id || `guest_${rawEmail}`,
    email: rawEmail,
    fullName: String(req.body?.fullName || authUser?.fullName || rawEmail.split('@')[0]).trim().slice(0, 100),
    schoolName: String(req.body?.schoolName || authUser?.schoolName || '').trim().slice(0, 140),
    planId,
    scopeLabel: String(req.body?.scopeLabel || plan.label).trim().slice(0, 120),
    gradeLabel: String(req.body?.gradeLabel || 'Khối 1–5').trim().slice(0, 60),
    amountVnd: Number(req.body?.amountVnd || plan.priceVnd),
    transferNote: String(req.body?.transferNote || '').trim().slice(0, 160),
    proofImageDataUrl,
    viewToken: crypto.randomBytes(12).toString('hex'),
    createdAt: now,
    status: 'pending'
  };

  const list = readPaymentRequests();
  list.unshift(record);
  writePaymentRequests(list);

  return res.json({
    success: true,
    request: { ...record, proofImageDataUrl: undefined }
  });
});

// View uploaded transfer screenshot directly via secure link (for email notification / Admin preview)
app.get('/api/payment-requests/:id/image', (req: Request, res: Response) => {
  const reqId = String(req.params.id || '').trim();
  const keyParam = String(req.query?.k || '').trim();
  const authUser = authenticateRequest(req);
  const isAdmin = Boolean(authUser && authUser.email === ADMIN_NOTIFICATION_EMAIL);

  const item = readPaymentRequests().find((r) => r.id === reqId);
  if (!item || !item.proofImageDataUrl) {
    return res.status(404).send('Không tìm thấy hình ảnh chuyển khoản.');
  }

  const validToken = Boolean(item.viewToken && keyParam && keyParam === item.viewToken);
  if (!isAdmin && !validToken) {
    return res.status(403).send('Liên kết xem ảnh không hợp lệ hoặc đã hết quyền truy cập.');
  }

  const match = item.proofImageDataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!match) {
    return res.status(400).send('Định dạng ảnh không hợp lệ.');
  }
  const mimeType = match[1];
  const buffer = Buffer.from(match[2], 'base64');
  res.setHeader('Content-Type', mimeType);
  res.setHeader('Cache-Control', 'private, max-age=3600');
  return res.send(buffer);
});

// User checks their own payment request status
app.get('/api/payment-requests/mine', (req: Request, res: Response) => {
  const authUser = authenticateRequest(req);
  if (!authUser) {
    return res.status(401).json({ success: false, error: 'Chưa đăng nhập.' });
  }
  const mine = readPaymentRequests()
    .filter((r) => r.email.toLowerCase() === authUser.email.toLowerCase())
    .slice(0, 10)
    .map((r) => ({ ...r, proofImageDataUrl: '' }));
  return res.json({ success: true, requests: mine });
});

// Admin views all uploaded transfer screenshots (pending + approved)
app.get('/api/admin/payment-requests', (req: Request, res: Response) => {
  const authUser = authenticateRequest(req);
  if (!authUser || authUser.email !== ADMIN_NOTIFICATION_EMAIL) {
    return res.status(403).json({ success: false, error: 'Chỉ quản trị viên mới có quyền xem ảnh chuyển khoản.' });
  }
  const requests = readPaymentRequests().sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  return res.json({ success: true, requests });
});

// Admin approves receipt -> auto-generates license key, builds activation link & activates account immediately
app.post('/api/admin/payment-requests/:id/approve', (req: Request, res: Response) => {
  const authUser = authenticateRequest(req);
  if (!authUser || authUser.email !== ADMIN_NOTIFICATION_EMAIL) {
    return res.status(403).json({ success: false, error: 'Chỉ quản trị viên mới được duyệt thanh toán.' });
  }

  const reqId = String(req.params.id || '').trim();
  const requests = readPaymentRequests();
  const idx = requests.findIndex((r) => r.id === reqId);
  if (idx < 0) {
    return res.status(404).json({ success: false, error: 'Không tìm thấy yêu cầu thanh toán.' });
  }

  const item = requests[idx];
  const plan = SERVER_PLANS[item.planId] || SERVER_PLANS.week_1;
  const originRaw = String(req.body?.originUrl || '').trim().replace(/\/+$/, '');
  const origin =
    /^https?:\/\//i.test(originRaw)
      ? originRaw
      : `${isHttpsRequest(req) ? 'https' : 'http'}://${req.headers.host || 'localhost:3000'}`;

  let code = item.licenseCode;
  const now = Date.now();

  const keys = readLicenseKeys();
  let keyRecord: StoredLicenseKey | undefined = code ? keys.find((k) => k.code === code) : undefined;

  if (!code || !keyRecord) {
    code = generateServerLicenseCode(item.planId);
    keyRecord = {
      code,
      planId: item.planId,
      planLabel: plan.label,
      durationDays: plan.durationDays,
      priceVnd: plan.priceVnd,
      targetEmail: item.email,
      note: `Duyệt ảnh CK #${item.id} (${item.scopeLabel})`,
      createdAt: now,
      createdBy: authUser.email
    };
    keys.unshift(keyRecord);
    writeLicenseKeys(keys.slice(0, 500));
  }

  // Ensure teacher account exists; account unlocks package downloads when the teacher enters the code (or clicks the emailed activation link)
  const users = readUsersList();
  let userIdx = users.findIndex((u) => u.email.toLowerCase() === item.email.toLowerCase());
  if (userIdx < 0) {
    const newUser: StoredUser = {
      id: `usr_${now}_${crypto.randomBytes(4).toString('hex')}`,
      email: item.email,
      fullName: item.fullName || item.email.split('@')[0],
      schoolName: item.schoolName || 'TRƯỜNG TIỂU HỌC & THCS',
      role: 'teacher',
      passwordHash: hashPassword(crypto.randomBytes(24).toString('hex')),
      authMethod: 'email_passwordless',
      createdAt: now,
      lastLoginAt: now,
      trialStartedAt: now,
      trialEndsAt: now + TRIAL_DURATION_DAYS * DAY_MS,
      registrationConfirmed: true,
      confirmedAt: now
    };
    users.push(newUser);
    writeUsersList(users);
    userIdx = users.length - 1;
  }

  const activationLink = `${origin}/?activate=${encodeURIComponent(code)}&email=${encodeURIComponent(item.email)}`;

  requests[idx] = {
    ...item,
    status: 'approved',
    licenseCode: code,
    activationLink,
    approvedAt: item.approvedAt || now,
    approvedBy: authUser.email
  };
  writePaymentRequests(requests);

  return res.json({
    success: true,
    request: requests[idx],
    key: keyRecord,
    activationLink,
    user: toPublicUser(users[userIdx])
  });
});

app.post('/api/admin/payment-requests/:id/mark-emailed', (req: Request, res: Response) => {
  const authUser = authenticateRequest(req);
  if (!authUser || authUser.email !== ADMIN_NOTIFICATION_EMAIL) {
    return res.status(403).json({ success: false, error: 'Chỉ quản trị viên mới có quyền cập nhật.' });
  }
  const reqId = String(req.params.id || '').trim();
  const requests = readPaymentRequests();
  const idx = requests.findIndex((r) => r.id === reqId);
  if (idx < 0) {
    return res.status(404).json({ success: false, error: 'Không tìm thấy yêu cầu.' });
  }
  requests[idx].activationEmailSent = true;
  requests[idx].activationEmailSentAt = Date.now();
  writePaymentRequests(requests);
  return res.json({ success: true, request: requests[idx] });
});

// ============================================================================
// ADMIN-ONLY MARKETING HUB: AI Content/Keywords + Facebook Fanpage Graph API
// ============================================================================
let cachedFirebaseWebApiKey: string | null = null;
function getFirebaseWebApiKey(): string {
  if (cachedFirebaseWebApiKey !== null) return cachedFirebaseWebApiKey;
  try {
    const cfgPath = path.resolve(__dirname, 'firebase-applet-config.json');
    if (fs.existsSync(cfgPath)) {
      const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
      const key = typeof parsed?.apiKey === 'string' ? parsed.apiKey.trim() : '';
      cachedFirebaseWebApiKey = key;
      return key;
    }
  } catch {}
  cachedFirebaseWebApiKey = '';
  return '';
}

async function verifyAdminMarketingRequest(req: Request): Promise<{ ok: boolean; email?: string }> {
  const sessionUser = authenticateRequest(req);
  if (sessionUser && sessionUser.email.toLowerCase() === ADMIN_NOTIFICATION_EMAIL.toLowerCase()) {
    return { ok: true, email: sessionUser.email };
  }

  const fbIdToken = String(req.headers['x-firebase-id-token'] || '').trim();
  const webApiKey = getFirebaseWebApiKey();
  if (!fbIdToken || !webApiKey || fbIdToken.length > 4096) {
    return { ok: false };
  }

  try {
    const lookupRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(webApiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: fbIdToken }),
      }
    );
    if (!lookupRes.ok) return { ok: false };
    const data: any = await lookupRes.json();
    const fbUser = Array.isArray(data?.users) ? data.users[0] : null;
    const email = String(fbUser?.email || '').trim().toLowerCase();
    const emailVerified = Boolean(fbUser?.emailVerified);
    if (emailVerified && email === ADMIN_NOTIFICATION_EMAIL.toLowerCase()) {
      return { ok: true, email };
    }
  } catch {
    return { ok: false };
  }
  return { ok: false };
}

function parseValidFacebookPageId(raw: unknown): string | null {
  const cleaned = String(raw || '').trim();
  if (!/^[0-9]{5,32}$/.test(cleaned)) return null;
  return cleaned;
}

function parseSafePublicHttpsUrl(raw: unknown): string | null {
  const cleaned = String(raw || '').trim();
  if (!cleaned) return '';
  if (cleaned.length > 400) return null;
  try {
    const parsed = new URL(cleaned);
    if (parsed.protocol !== 'https:') return null;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '0.0.0.0' ||
      host === '::1' ||
      host.endsWith('.local') ||
      host.endsWith('.internal') ||
      /^127\./.test(host) ||
      /^10\./.test(host) ||
      /^169\.254\./.test(host) ||
      /^192\.168\./.test(host) ||
      /^172\.(1[6-9]|2[0-9]|3[0-1])\./.test(host) ||
      /^\[?(fc|fd|fe80)/i.test(host)
    ) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

function resolveFacebookCredentials(body: any): {
  pageId: string | null;
  pageAccessToken: string;
  source: 'server_env' | 'session_input' | 'none';
} {
  const envPageId = parseValidFacebookPageId(process.env.FACEBOOK_PAGE_ID || '');
  const envToken = String(process.env.FACEBOOK_PAGE_ACCESS_TOKEN || '').trim();
  const bodyPageId = parseValidFacebookPageId(body?.pageId);
  const bodyToken = String(body?.pageAccessToken || '').trim();

  if (bodyToken) {
    return { pageId: bodyPageId || envPageId, pageAccessToken: bodyToken, source: 'session_input' };
  }
  if (envToken) {
    return { pageId: bodyPageId || envPageId, pageAccessToken: envToken, source: 'server_env' };
  }
  return { pageId: bodyPageId || envPageId, pageAccessToken: '', source: 'none' };
}

interface ResolvedFacebookPageInfo {
  id: string;
  name: string;
  fanCount: number | null;
  followersCount: number | null;
  link: string;
}

type ResolvedFacebookPageContext =
  | {
      ok: true;
      tokenType: 'page' | 'user';
      page: ResolvedFacebookPageInfo;
      effectivePageId: string;
      effectivePageToken: string;
      discoveredPages: ResolvedFacebookPageInfo[];
      notice?: string;
    }
  | {
      ok: false;
      error: string;
    };

async function resolveLiveFacebookPageContext(
  rawToken: string,
  preferredPageId: string | null
): Promise<ResolvedFacebookPageContext> {
  const meRes = await fetch('https://graph.facebook.com/v22.0/me?fields=id,name&metadata=1', {
    method: 'GET',
    headers: { Authorization: `Bearer ${rawToken}` },
  });
  const meData: any = await meRes.json().catch(() => ({}));
  if (!meRes.ok || meData?.error || !meData?.id) {
    const code = Number(meData?.error?.code || 0);
    const fbMsg = String(meData?.error?.message || `Facebook trả về mã lỗi ${meRes.status}`);
    if (code === 190) {
      return {
        ok: false,
        error:
          'Mã Access Token đã hết hạn hoặc không hợp lệ. Vui lòng mở lại Graph API Explorer để tạo mã mới rồi dán lại.',
      };
    }
    return {
      ok: false,
      error: `Không xác thực được Access Token với Facebook: ${fbMsg.slice(0, 240)}`,
    };
  }

  const nodeType = String(meData?.metadata?.type || '').toLowerCase();
  const meId = parseValidFacebookPageId(meData.id);
  const meName = String(meData.name || 'Fanpage Facebook');

  // Case 1: The token is already a Page Access Token -> /me IS the Fanpage!
  if (nodeType === 'page' && meId) {
    let fanCount: number | null = null;
    let followersCount: number | null = null;
    let link = `https://www.facebook.com/${meId}`;
    let pageName = meName;
    try {
      const detailRes = await fetch(
        `https://graph.facebook.com/v22.0/${meId}?fields=id,name,fan_count,followers_count,link`,
        {
          method: 'GET',
          headers: { Authorization: `Bearer ${rawToken}` },
        }
      );
      const detailData: any = await detailRes.json().catch(() => ({}));
      if (detailRes.ok && !detailData?.error) {
        if (typeof detailData.name === 'string' && detailData.name.trim()) pageName = detailData.name.trim();
        if (typeof detailData.fan_count === 'number') fanCount = detailData.fan_count;
        if (typeof detailData.followers_count === 'number') followersCount = detailData.followers_count;
        if (typeof detailData.link === 'string' && detailData.link.trim()) link = detailData.link.trim();
      }
    } catch {}

    const page: ResolvedFacebookPageInfo = {
      id: meId,
      name: pageName,
      fanCount,
      followersCount,
      link,
    };

    const notice =
      preferredPageId && preferredPageId !== meId
        ? `Đã tự động nhận đúng Page ID thật của Fanpage (${meId}) thay cho ID cũ (${preferredPageId}). Nếu bạn lưu cố định trong Settings > Secrets, hãy cập nhật FACEBOOK_PAGE_ID thành ${meId}.`
        : undefined;

    return {
      ok: true,
      tokenType: 'page',
      page,
      effectivePageId: meId,
      effectivePageToken: rawToken,
      discoveredPages: [page],
      notice,
    };
  }

  // Case 2: The token is a User Access Token -> look up managed Fanpages via /me/accounts server-side
  try {
    const accRes = await fetch(
      'https://graph.facebook.com/v22.0/me/accounts?fields=id,name,fan_count,followers_count,link,access_token&limit=25',
      {
        method: 'GET',
        headers: { Authorization: `Bearer ${rawToken}` },
      }
    );
    const accData: any = await accRes.json().catch(() => ({}));
    const rawPages: any[] = Array.isArray(accData?.data) ? accData.data : [];
    const validPages = rawPages.filter(
      (p) => parseValidFacebookPageId(p?.id) && typeof p?.access_token === 'string' && p.access_token.trim().length > 10
    );

    if (validPages.length > 0) {
      const discoveredPages: ResolvedFacebookPageInfo[] = validPages.map((p) => {
        const pid = parseValidFacebookPageId(p.id) || String(p.id);
        return {
          id: pid,
          name: String(p.name || 'Fanpage Facebook'),
          fanCount: typeof p.fan_count === 'number' ? p.fan_count : null,
          followersCount: typeof p.followers_count === 'number' ? p.followers_count : null,
          link: typeof p.link === 'string' && p.link.trim() ? p.link.trim() : `https://www.facebook.com/${pid}`,
        };
      });

      const matchedIdx = preferredPageId
        ? validPages.findIndex((p) => parseValidFacebookPageId(p.id) === preferredPageId)
        : -1;
      const chosenRaw = matchedIdx >= 0 ? validPages[matchedIdx] : validPages[0];
      const chosenSafe = matchedIdx >= 0 ? discoveredPages[matchedIdx] : discoveredPages[0];

      const notice =
        preferredPageId && matchedIdx < 0
          ? `Mã của bạn đang ở dạng User Token và Page ID cũ (${preferredPageId}) không khớp Fanpage nào — hệ thống đã tự động chọn Fanpage "${chosenSafe.name}" (ID thật: ${chosenSafe.id}).`
          : `Đã tự động tìm thấy Fanpage "${chosenSafe.name}" (ID thật: ${chosenSafe.id}) từ tài khoản Facebook của bạn.`;

      return {
        ok: true,
        tokenType: 'user',
        page: chosenSafe,
        effectivePageId: chosenSafe.id,
        effectivePageToken: String(chosenRaw.access_token).trim(),
        discoveredPages,
        notice,
      };
    }
  } catch {}

  // Case 2b: Try querying preferredPageId directly in case it's a valid Page accessible without pages_show_list
  if (preferredPageId) {
    try {
      const directRes = await fetch(
        `https://graph.facebook.com/v22.0/${preferredPageId}?fields=id,name,fan_count,followers_count,link,access_token`,
        {
          method: 'GET',
          headers: { Authorization: `Bearer ${rawToken}` },
        }
      );
      const directData: any = await directRes.json().catch(() => ({}));
      const directId = parseValidFacebookPageId(directData?.id);
      if (directRes.ok && !directData?.error && directId && typeof directData?.access_token === 'string') {
        const page: ResolvedFacebookPageInfo = {
          id: directId,
          name: String(directData.name || 'Fanpage Facebook'),
          fanCount: typeof directData.fan_count === 'number' ? directData.fan_count : null,
          followersCount: typeof directData.followers_count === 'number' ? directData.followers_count : null,
          link:
            typeof directData.link === 'string' && directData.link.trim()
              ? directData.link.trim()
              : `https://www.facebook.com/${directId}`,
        };
        return {
          ok: true,
          tokenType: 'user',
          page,
          effectivePageId: directId,
          effectivePageToken: directData.access_token.trim(),
          discoveredPages: [page],
        };
      }
    } catch {}
  }

  // Case 3: User token with no accessible pages — inspect permissions to give an exact, actionable Vietnamese hint
  let grantedPerms: string[] = [];
  try {
    const permRes = await fetch('https://graph.facebook.com/v22.0/me/permissions', {
      method: 'GET',
      headers: { Authorization: `Bearer ${rawToken}` },
    });
    const permData: any = await permRes.json().catch(() => ({}));
    if (Array.isArray(permData?.data)) {
      grantedPerms = permData.data
        .filter((p: any) => p?.status === 'granted' && typeof p?.permission === 'string')
        .map((p: any) => String(p.permission));
    }
  } catch {}

  const requiredPerms = ['pages_show_list', 'pages_manage_posts', 'pages_read_engagement'];
  const missingPerms = requiredPerms.filter((p) => !grantedPerms.includes(p));

  if (missingPerms.length > 0) {
    return {
      ok: false,
      error: `Mã bạn dán đang là Mã cá nhân (${meName}) và còn thiếu quyền: ${missingPerms.join(', ')}. Hãy vào lại Trình khám phá API Đồ thị → mục "Thêm quyền" chọn đủ 3 quyền (pages_show_list, pages_manage_posts, pages_read_engagement) → bấm "Generate Access Token" và TÍCH CHỌN Fanpage của bạn → sau đó ở ô "Người dùng hoặc Trang" chọn đúng tên Fanpage rồi copy lại mã.`,
    };
  }

  return {
    ok: false,
    error: `Mã bạn dán đang là Mã cá nhân (${meName}) nhưng chưa thấy Fanpage nào được cấp quyền (ID ${preferredPageId || 'đang nhập'} không phải Page ID hợp lệ của tài khoản này). Hãy vào lại Trình khám phá API Đồ thị → ô "Người dùng hoặc Trang" → chọn "Lấy mã truy cập Trang" → tích chọn Fanpage bạn đang làm Quản trị viên → rồi chọn lại đúng tên Fanpage ở ô đó trước khi copy mã.`,
  };
}

function maskPageId(pageId: string): string {
  if (pageId.length <= 6) return pageId;
  return `${pageId.slice(0, 4)}••••${pageId.slice(-3)}`;
}

// Ultra-lightweight, free-tier-friendly text model for Marketing Hub (Idea Assistant, Bilingual Rewrite, Copywriting, Comments)
const MARKETING_FREE_TIER_TEXT_MODEL = 'gemini-3.5-flash-lite';

function formatMarketingAiErrorMessage(err: any, fallbackPrefix: string): string {
  const rawMsg = String(err?.message || 'Lỗi AI');
  const lower = rawMsg.toLowerCase();
  if (
    isQuotaExhaustedError(err) ||
    lower.includes('spending limit') ||
    lower.includes('billing') ||
    lower.includes('quota')
  ) {
    return 'API Key hiện tại đã chạm giới hạn chi tiêu hoặc hết hạn mức. Phòng Truyền Thông đã chuyển sang mô hình siêu nhẹ miễn phí (gemini-3.5-flash-lite) — bạn chỉ cần đổi sang API Key thuộc dự án Free Tier (không gắn thẻ thanh toán) hoặc nâng hạn mức trong Settings > Secrets để chạy thử 0đ.';
  }
  return `${fallbackPrefix}: ${rawMsg.slice(0, 220)}`;
}

app.get('/api/admin/marketing/facebook/status', async (req: Request, res: Response) => {
  const adminCheck = await verifyAdminMarketingRequest(req);
  if (!adminCheck.ok) {
    return res.status(403).json({ success: false, error: 'Chỉ quản trị viên mới có quyền truy cập Phòng Truyền thông.' });
  }
  const envPageId = parseValidFacebookPageId(process.env.FACEBOOK_PAGE_ID || '');
  const envToken = String(process.env.FACEBOOK_PAGE_ACCESS_TOKEN || '').trim();
  const hasServerCredentials = Boolean(envToken);
  return res.json({
    success: true,
    hasServerCredentials,
    maskedPageId: envPageId ? maskPageId(envPageId) : '',
    hasAiClient: Boolean(aiClient),
  });
});

app.get('/api/admin/marketing/bridge-info', async (req: Request, res: Response) => {
  const adminCheck = await verifyAdminMarketingRequest(req);
  if (!adminCheck.ok) {
    return res.status(403).json({ success: false, error: 'Chỉ quản trị viên mới có quyền kiểm tra kết nối Phòng Truyền thông.' });
  }
  const envPageId = parseValidFacebookPageId(process.env.FACEBOOK_PAGE_ID || '');
  const envToken = String(process.env.FACEBOOK_PAGE_ACCESS_TOKEN || '').trim();
  let firestoreProjectId = '';
  let firestoreDatabaseId = '';
  try {
    const cfgPath = path.resolve(__dirname, 'firebase-applet-config.json');
    if (fs.existsSync(cfgPath)) {
      const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
      firestoreProjectId = typeof parsed?.projectId === 'string' ? parsed.projectId.trim() : '';
      firestoreDatabaseId = typeof parsed?.firestoreDatabaseId === 'string' ? parsed.firestoreDatabaseId.trim() : '';
    }
  } catch {}
  res.setHeader('Cache-Control', 'no-store');
  return res.json({
    success: true,
    adminEmail: ADMIN_NOTIFICATION_EMAIL,
    hasServerCredentials: Boolean(envToken),
    maskedPageId: envPageId ? maskPageId(envPageId) : '',
    hasAiClient: Boolean(aiClient),
    firestoreProjectId,
    firestoreDatabaseId,
    collections: ['admin_marketing_posts', 'admin_teacher_groups', 'usage_events'],
    standalonePath: '/truyen-thong',
    apiBasePath: '/api/admin/marketing',
    schemaVersion: 'pe_smartplan_marketing_bundle_v1',
    serverTimeMs: Date.now(),
  });
});

app.post('/api/admin/marketing/generate', async (req: Request, res: Response) => {
  const adminCheck = await verifyAdminMarketingRequest(req);
  if (!adminCheck.ok) {
    return res.status(403).json({ success: false, error: 'Chỉ quản trị viên mới có quyền tạo nội dung truyền thông.' });
  }
  if (!aiClient) {
    return res.status(503).json({
      success: false,
      error: 'Chưa có GEMINI_API_KEY trên máy chủ. Vui lòng kiểm tra mục Settings > Secrets.',
    });
  }

  const topic = String(req.body?.topic || '').trim().slice(0, 240);
  const educationLevelRaw = String(req.body?.educationLevel || 'primary').trim();
  const educationLevel = ['primary', 'thcs', 'thpt', 'all'].includes(educationLevelRaw)
    ? educationLevelRaw
    : 'primary';
  const weekNum = Math.max(0, Math.min(35, Math.floor(Number(req.body?.week) || 0)));
  const goal = String(req.body?.goal || 'chia_se_gia_tri').trim().slice(0, 80);
  const tone = String(req.body?.tone || 'gan_gui_dong_nghiep').trim().slice(0, 80);
  const safeLink = parseSafePublicHttpsUrl(req.body?.attachLink ?? 'https://pe-smart-planner.vercel.app/');

  if (!topic) {
    return res.status(400).json({ success: false, error: 'Vui lòng nhập chủ đề hoặc ý tưởng bài viết.' });
  }
  if (safeLink === null) {
    return res.status(400).json({ success: false, error: 'Đường dẫn đính kèm không hợp lệ (chỉ chấp nhận https:// công khai).' });
  }

  const levelLabelMap: Record<string, string> = {
    primary: 'Primary / Elementary PE (Grades 1–5 · SEA & International + GDPT 2018)',
    thcs: 'Middle School / Lower Secondary PE (Grades 6–9)',
    thpt: 'High School / Upper Secondary PE (Grades 10–12)',
    all: 'K–12 Physical Education (Primary, Middle & High School)',
  };

  const goalLabelMap: Record<string, string> = {
    ke_chuyen_nghe:
      'Short, relatable PE teacher moment on the field — warm, human, zero sales pitch',
    kho_khan_met_moi:
      'Empathize briefly with PE teacher fatigue & weekend lesson prep, then invite a lighter way',
    giai_phap_ai:
      'Highlight quick hands-on AI PE lesson planning, court diagrams & PE visuals — invite teachers to try it directly',
    tich_cuc_truyen_cam_hung:
      'Quick positive energy & classroom/field motivation for PE teachers',
    chia_se_gia_tri:
      'Practical time-saving PE teaching tip focused on direct experience',
    tang_giao_an_tuan:
      'Invite PE teachers to try free ready-to-teach lesson plans & court diagrams right now',
    gioi_thieu_tinh_nang:
      'Quick hands-on showcase of PE SmartPlan 2.0 (SEA & International curricula, 1-click Word export, court diagrams, AI PE visuals & demo videos)',
    hoi_tham_tuong_tac:
      'Short 1-question check-in to spark fast comments from PE teachers worldwide & in Vietnam',
  };

  const toneLabelMap: Record<string, string> = {
    ke_chuyen_tam_su: 'Warm, authentic PE teacher voice — brief and heartfelt',
    dong_cam_chan_thanh: 'Empathetic, friendly colleague tone — short and direct',
    nang_luong_tich_cuc: 'Upbeat, energetic, positive PE vibe',
    chuyen_gia_ai_giao_duc: 'Modern, practical, hands-on experience focus — zero jargon or long theory',
    gan_gui_dong_nghiep: 'Friendly, simple peer-to-peer sharing',
    chuyen_nghiep_giao_duc: 'Clean, credible international education style',
    hai_huoc_nhe_nhang: 'Lighthearted, relatable PE humor',
  };

  const systemInstruction = [
    'You are a concise international social media copywriter for PE SmartPlan 2.0 (a K–12 Physical Education lesson planner & visual studio used by PE teachers across Southeast Asia, Vietnam, and worldwide).',
    'STRICT BILINGUAL & BREVITY RULES FOR FANPAGE POSTS (MANDATORY):',
    '1. BILINGUAL FORMAT (ENGLISH PRIMARY ON TOP, VIETNAMESE BELOW):',
    '   - Top block (PRIMARY): Natural, punchy International English — ONLY 2 to 3 ultra-short lines (25–55 words total). Focus on direct hands-on experience ("try it", "pick your country", "export in 1 click").',
    '   - Blank line + separator `🇻🇳` on the Vietnamese block below: Ultra-concise Vietnamese translation/summary — ONLY 2 to 3 short lines (20–45 words total).',
    '2. ZERO LONG ANALYSIS: NEVER write essays, long explanations, theory, or deep analysis. Total combined length MUST stay between 50 and 100 words so mobile readers absorb everything in 3 seconds without clicking "See more".',
    '3. MAX 2–3 ultra-short bullet items if listing features (<= 8 words per bullet). Prioritize feeling & immediate try-it experience over technical specs.',
    '4. STORY VS. APP SEPARATION:',
    '   - If goal is storytelling / empathy / positive energy / quick question: keep it 100% about real PE life & teaching energy — do NOT pitch the app, and NEVER pick layoutStyle="app_showcase".',
    '   - Only mention PE SmartPlan / try-now CTA when the goal is app showcase, AI solution, or free trial.',
    '5. End with 1 short engagement question or experience invitation. Do NOT place raw URLs inside the main Fanpage body (put the link in firstCommentCta).',
    '6. Use 6 to 8 targeted hashtags to reach Primary, Middle School, and High School PE teachers across Southeast Asia (mix matching school-level + ASEAN tags such as #PrimaryPE #MiddleSchoolPE #HighSchoolPE #SEAPETeachers #PETeacher #PhysicalEducation #MAPEHTeacher #GuruPJOK #CikguPJK #SingaporePE #GDTC #PESmartPlan).',
    '7. firstCommentCta: Ultra-short bilingual 2-line comment (1 short English line + 1 short Vietnamese line) with the direct link when relevant.',
    '8. groupVariants: 4 distinct ultra-short bilingual or experience-first variations (45–80 words each, no raw URLs).',
  ].join('\n');

  const prompt = [
    `Topic: ${topic}`,
    `Level: ${levelLabelMap[educationLevel]}`,
    weekNum > 0 ? `Week context: Week ${weekNum}` : 'General K–12 PE context',
    `Goal: ${goalLabelMap[goal] || goal}`,
    `Tone: ${toneLabelMap[tone] || tone}`,
    `Direct App Link (use in firstCommentCta when relevant): ${safeLink || 'https://pe-smart-planner.vercel.app/'}`,
    'REMINDER: Keep fanpageContent VERY SHORT (50–100 words total): English primary on top (25–55 words) + concise Vietnamese below starting with 🇻🇳 (20–45 words). Experience-first, NO long analysis. Return strict JSON matching the schema.',
  ].join('\n');

  try {
    const response = await aiClient.models.generateContent({
      model: MARKETING_FREE_TIER_TEXT_MODEL,
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: {
              type: Type.STRING,
              description: 'Short crisp title (max 72 chars, English first or short EN · VI).',
            },
            keywords: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: '5 to 7 concise international + Vietnamese PE search keywords.',
            },
            hashtags: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: '6 to 8 Southeast Asia PE teacher hashtags starting with # matching the school level (#PrimaryPE, #MiddleSchoolPE, #HighSchoolPE, #SEAPETeachers, #PETeacher, #MAPEHTeacher, #GuruPJOK, #CikguPJK, #GDTC).',
            },
            fanpageContent: {
              type: Type.STRING,
              description: 'ULTRA-SHORT bilingual Fanpage post (50–100 words total): English primary on top (2–3 short lines, 25–55 words), blank line, then 🇻🇳 + concise Vietnamese below (2–3 short lines, 20–45 words). Experience-first, zero long analysis, no raw URL.',
            },
            firstCommentCta: {
              type: Type.STRING,
              description: 'Ultra-short 2-line bilingual first comment (1 short English line + 1 short Vietnamese line).',
            },
            groupVariants: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Exactly 4 distinct ultra-short (45–80 words) bilingual EN+VI variations for PE teacher groups.',
            },
            poster: {
              type: Type.OBJECT,
              description:
                'Thiết kế Poster minh họa khớp hoàn toàn với câu chuyện bài đăng Facebook. Lưu ý: bài kể chuyện nghề / năng lượng / đồng cảm KHÔNG dùng ảnh giao diện app.',
              properties: {
                layoutStyle: {
                  type: Type.STRING,
                  description:
                    'Chọn 1 trong 5 phong cách bố cục: story_editorial (kể chuyện nghề sân tập nắng vàng), positive_energy (năng lượng tích cực cùng học cùng chơi), warm_quote_card (tâm sự khó khăn & đồng cảm mệt mỏi), ai_edu_modern (giải pháp ứng dụng AI dạy học), app_showcase (CHỈ dùng khi bài viết trực tiếp giới thiệu ứng dụng, giao diện hoặc mẹo truy cập PE SmartPlan).',
                },
                badge: {
                  type: Type.STRING,
                  description:
                    'Nhãn ngắn đầu poster viết HOA gọn (tối đa 38 ký tự). VD chuyện nghề: CHUYỆN NGHỀ GIÁO VIÊN GDTC; năng lượng: NĂNG LƯỢNG SÂN TẬP · CÙNG HỌC CÙNG CHƠI; chỉ ghi PE SMARTPLAN khi là bài về ứng dụng.',
                },
                headline: {
                  type: Type.STRING,
                  description: 'Tiêu đề chính cực kỳ thu hút, giàu cảm xúc hoặc nêu bật giải pháp trên Poster (tối đa 56 ký tự).',
                },
                subheadline: {
                  type: Type.STRING,
                  description: 'Câu phụ đề truyền cảm hứng, trích dẫn nghề giáo hoặc giải thích giải pháp (tối đa 100 ký tự).',
                },
                highlights: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: '2 đến 3 ý ngắn gọn, tinh gọn trên Poster (mỗi ý tối đa 52 ký tự).',
                },
                cta: {
                  type: Type.STRING,
                  description:
                    'Dòng kết cuối Poster (tối đa 48 ký tự). Với chuyện nghề/tích cực/đồng cảm hãy viết câu kết ấm áp kêu gọi bình luận; CHỈ viết "DÙNG THỬ MIỄN PHÍ · LINK Ở BÌNH LUẬN #1" khi layoutStyle là app_showcase.',
                },
                theme: {
                  type: Type.STRING,
                  description:
                    'Chọn 1 trong 6 tông màu: golden_sunlight, energy_orange, warm_twilight, campus_emerald, tech_indigo, athletic_navy.',
                },
                visualMotif: {
                  type: Type.STRING,
                  description:
                    'Chọn ảnh/đồ họa khớp nội dung: nhóm ảnh thực tế (sunny_playground, play_together, evening_desk, ai_classroom, rainy_classroom) cho bài kể chuyện/tích cực/đồng cảm/AI; nhóm giao diện app (lesson_table, formation_diagram, rainy_day_tv, multi_grade_rocket) CHỈ cho app_showcase.',
                },
              },
              required: ['layoutStyle', 'badge', 'headline', 'subheadline', 'highlights', 'cta', 'theme', 'visualMotif'],
            },
          },
          required: ['title', 'keywords', 'hashtags', 'fanpageContent', 'firstCommentCta', 'groupVariants', 'poster'],
        },
      },
    });

    const rawText = (response.text || '').trim();
    if (!rawText) {
      return res.status(502).json({ success: false, error: 'AI không trả về nội dung. Vui lòng thử lại.' });
    }
    const parsed = JSON.parse(rawText);
    const keywords = Array.isArray(parsed.keywords)
      ? parsed.keywords.map((k: unknown) => String(k || '').trim().slice(0, 80)).filter(Boolean).slice(0, 20)
      : [];
    const hashtags = Array.isArray(parsed.hashtags)
      ? parsed.hashtags
          .map((h: unknown) => {
            const s = String(h || '').trim().replace(/\s+/g, '');
            if (!s) return '';
            return (s.startsWith('#') ? s : `#${s}`).slice(0, 60);
          })
          .filter(Boolean)
          .slice(0, 20)
      : [];
    const groupVariants = Array.isArray(parsed.groupVariants)
      ? parsed.groupVariants.map((v: unknown) => String(v || '').trim().slice(0, 6000)).filter(Boolean).slice(0, 5)
      : [];

    const rawPoster = parsed.poster && typeof parsed.poster === 'object' ? parsed.poster : {};
    const validLayouts = [
      'story_editorial',
      'positive_energy',
      'warm_quote_card',
      'ai_edu_modern',
      'app_showcase',
    ];
    const validThemes = [
      'golden_sunlight',
      'energy_orange',
      'warm_twilight',
      'campus_emerald',
      'tech_indigo',
      'athletic_navy',
    ];
    const sceneMotifs = [
      'sunny_playground',
      'play_together',
      'evening_desk',
      'ai_classroom',
      'rainy_classroom',
    ];
    const appMotifs = [
      'lesson_table',
      'formation_diagram',
      'rainy_day_tv',
      'multi_grade_rocket',
    ];
    const validMotifs = [...sceneMotifs, ...appMotifs];

    // Enforce editorial authenticity: storytelling / empathy / positivity posts never get app_showcase mockups unless topic explicitly focuses on the app
    const topicLower = `${topic} ${String(parsed.title || '')}`.toLowerCase();
    const isExplicitAppTopic =
      goal === 'gioi_thieu_tinh_nang' ||
      goal === 'tang_giao_an_tuan' ||
      /pe smartplan|smartplan|giao diện ứng dụng|mẹo truy cập|dùng thử ứng dụng|giaoan2018/.test(topicLower);

    let resolvedLayout = validLayouts.includes(String(rawPoster.layoutStyle || ''))
      ? String(rawPoster.layoutStyle)
      : 'story_editorial';

    if (!isExplicitAppTopic && resolvedLayout === 'app_showcase') {
      if (goal === 'kho_khan_met_moi') resolvedLayout = 'warm_quote_card';
      else if (goal === 'tich_cuc_truyen_cam_hung') resolvedLayout = 'positive_energy';
      else if (goal === 'giai_phap_ai') resolvedLayout = 'ai_edu_modern';
      else resolvedLayout = 'story_editorial';
    }

    let resolvedMotif = validMotifs.includes(String(rawPoster.visualMotif || ''))
      ? String(rawPoster.visualMotif)
      : 'sunny_playground';

    if (resolvedLayout !== 'app_showcase' && !sceneMotifs.includes(resolvedMotif)) {
      if (/mưa|trong lớp/.test(topicLower)) resolvedMotif = 'rainy_classroom';
      else if (resolvedLayout === 'warm_quote_card') resolvedMotif = 'evening_desk';
      else if (resolvedLayout === 'positive_energy') resolvedMotif = 'play_together';
      else if (resolvedLayout === 'ai_edu_modern') resolvedMotif = 'ai_classroom';
      else resolvedMotif = 'sunny_playground';
    } else if (resolvedLayout === 'app_showcase' && !appMotifs.includes(resolvedMotif)) {
      resolvedMotif = /mưa|giáo viên ảo/.test(topicLower)
        ? 'rainy_day_tv'
        : /sơ đồ|đội hình/.test(topicLower)
          ? 'formation_diagram'
          : 'lesson_table';
    }

    const defaultThemeByLayout: Record<string, string> = {
      story_editorial: 'golden_sunlight',
      positive_energy: 'energy_orange',
      warm_quote_card: 'warm_twilight',
      ai_edu_modern: 'tech_indigo',
      app_showcase: 'athletic_navy',
    };
    const resolvedTheme = validThemes.includes(String(rawPoster.theme || ''))
      ? String(rawPoster.theme)
      : defaultThemeByLayout[resolvedLayout] || 'golden_sunlight';

    const posterHighlights = Array.isArray(rawPoster.highlights)
      ? rawPoster.highlights.map((h: unknown) => String(h || '').trim().slice(0, 64)).filter(Boolean).slice(0, 3)
      : [];

    const rawCta = String(rawPoster.cta || '').trim();
    const defaultCtaByLayout: Record<string, string> = {
      story_editorial: 'Chia sẻ kỷ niệm sân tập của thầy cô ở bình luận nhé!',
      positive_energy: 'Mỗi tiết học khỏe mạnh · Một ngày vui đến trường',
      warm_quote_card: 'Gửi thầy cô một cái ôm thật ấm · Bạn không đơn độc',
      ai_edu_modern: 'Lưu lại để áp dụng ngay cho tuần dạy học nhẹ nhàng hơn',
      app_showcase: 'DÙNG THỬ MIỄN PHÍ · LINK Ở BÌNH LUẬN #1',
    };
    const cleanCta =
      resolvedLayout !== 'app_showcase' && /dùng thử|bình luận #1|link/i.test(rawCta)
        ? defaultCtaByLayout[resolvedLayout]
        : rawCta || defaultCtaByLayout[resolvedLayout];

    const defaultBadgeByLayout: Record<string, string> = {
      story_editorial: 'CHUYỆN NGHỀ GIÁO VIÊN GDTC',
      positive_energy: 'NĂNG LƯỢNG SÂN TẬP · CÙNG HỌC CÙNG CHƠI',
      warm_quote_card: 'TÂM SỰ NGHỀ GIÁO · ĐỒNG CẢM & SẺ CHIA',
      ai_edu_modern: 'GIẢI PHÁP ỨNG DỤNG AI DẠY HỌC',
      app_showcase: weekNum > 0 ? `MẸO DÙNG APP · TUẦN ${weekNum}` : 'PE SMARTPLAN 2.0 · GDPT 2018',
    };

    const poster = {
      layoutStyle: resolvedLayout,
      badge: String(rawPoster.badge || defaultBadgeByLayout[resolvedLayout]).trim().slice(0, 44),
      headline: String(rawPoster.headline || parsed.title || topic).trim().slice(0, 68),
      subheadline: String(
        rawPoster.subheadline || 'Mỗi giờ học đầy năng lượng là niềm vui lớn nhất của thầy cô trên sân tập.'
      )
        .trim()
        .slice(0, 110),
      highlights:
        posterHighlights.length > 0
          ? posterHighlights
          : resolvedLayout === 'app_showcase'
            ? [
                'Chuẩn Công văn 2345 & 5512, xuất Word sạch đẹp',
                'Tự động gộp bảng và kho sơ đồ đội hình trực quan',
                'Tiết kiệm hàng giờ soạn giáo án mỗi cuối tuần',
              ]
            : [
                'Nắng vàng sân tập, tiếng cười giòn tan cùng học trò',
                'Thầy cô cùng học, cùng chơi và giữ trọn lửa yêu nghề',
              ],
      cta: cleanCta.slice(0, 56),
      theme: resolvedTheme,
      visualMotif: resolvedMotif,
    };

    return res.json({
      success: true,
      result: {
        title: String(parsed.title || topic).trim().slice(0, 180),
        keywords,
        hashtags,
        fanpageContent: String(parsed.fanpageContent || '').trim().slice(0, 8000),
        firstCommentCta: String(parsed.firstCommentCta || '').trim().slice(0, 2000),
        groupVariants,
        poster,
      },
    });
  } catch (err: any) {
    const errMsg = String(err?.message || 'Lỗi không xác định khi tạo nội dung AI.');
    const status = isQuotaExhaustedError(err) ? 429 : 500;
    return res.status(status).json({
      success: false,
      error: isQuotaExhaustedError(err)
        ? 'Hạn mức AI tạm hết lượt trong phút này. Vui lòng thử lại sau ít phút hoặc kiểm tra API key trong Settings > Secrets.'
        : `Không thể tạo nội dung AI: ${errMsg.slice(0, 240)}`,
    });
  }
});

// Admin-only: Deeply analyze an existing/edited post to design the most fitting Poster style & visual scene
app.post('/api/admin/marketing/rewrite-bilingual', async (req: Request, res: Response) => {
  const adminCheck = await verifyAdminMarketingRequest(req);
  if (!adminCheck.ok) {
    return res.status(403).json({ success: false, error: 'Chỉ quản trị viên mới có quyền rút gọn song ngữ.' });
  }
  if (!aiClient) {
    return res.status(503).json({
      success: false,
      error: 'Chưa có GEMINI_API_KEY trên máy chủ.',
    });
  }

  const title = String(req.body?.title || '').trim().slice(0, 200);
  const fanpageContent = String(req.body?.fanpageContent || '').trim().slice(0, 6000);
  const safeLink =
    parseSafePublicHttpsUrl(req.body?.attachLink ?? 'https://pe-smart-planner.vercel.app/') ||
    'https://pe-smart-planner.vercel.app/';

  if (!title && !fanpageContent) {
    return res.status(400).json({ success: false, error: 'Chưa có nội dung bài viết để rút gọn song ngữ.' });
  }

  const systemInstruction = [
    'You condense Facebook Fanpage posts for PE SmartPlan 2.0 into an ULTRA-SHORT, EXPERIENCE-FIRST BILINGUAL format.',
    'MANDATORY STRUCTURE:',
    '1. ENGLISH PRIMARY (TOP): 2 to 3 crisp, natural lines (25–55 words max). Direct hands-on value & invitation to try — ZERO long explanations, ZERO theory, ZERO essays.',
    '2. Blank line, then `🇻🇳` followed by CONCISE VIETNAMESE (BOTTOM): 2 to 3 ultra-short lines (20–45 words max) capturing the exact same experience hook.',
    '3. Total length: 50–100 words combined. No raw URLs inside fanpageContent (put the link in firstCommentCta).',
    '4. hashtags: 3 to 5 crisp tags (e.g. #PESmartPlan #PETeacher #PhysicalEducation #GDTC).',
    '5. firstCommentCta: Ultra-short 2-line bilingual CTA (1 short English line + 1 short Vietnamese line) including the app link.',
  ].join('\n');

  const prompt = [
    `Original title: ${title || '(Untitled)'}`,
    `Original draft:\n${fanpageContent || title}`,
    `Direct link for firstCommentCta: ${safeLink}`,
    'Rewrite into an ultra-short, punchy, experience-first bilingual post (English primary on top, concise Vietnamese below). Return strict JSON.',
  ].join('\n\n');

  try {
    const response = await aiClient.models.generateContent({
      model: MARKETING_FREE_TIER_TEXT_MODEL,
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            fanpageContent: { type: Type.STRING },
            firstCommentCta: { type: Type.STRING },
            hashtags: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: ['title', 'fanpageContent', 'firstCommentCta', 'hashtags'],
        },
      },
    });

    const parsed = JSON.parse((response.text || '{}').trim());
    const hashtags = Array.isArray(parsed.hashtags)
      ? parsed.hashtags
          .map((h: unknown) => {
            const s = String(h || '').trim().replace(/\s+/g, '');
            if (!s) return '';
            return (s.startsWith('#') ? s : `#${s}`).slice(0, 50);
          })
          .filter(Boolean)
          .slice(0, 6)
      : ['#PESmartPlan', '#PETeacher', '#PhysicalEducation', '#GDTC'];

    return res.json({
      success: true,
      result: {
        title: String(parsed.title || title).trim().slice(0, 140),
        fanpageContent: String(parsed.fanpageContent || '').trim().slice(0, 3000),
        firstCommentCta: String(parsed.firstCommentCta || '').trim().slice(0, 800),
        hashtags,
      },
    });
  } catch (err: any) {
    return res.status(isQuotaExhaustedError(err) ? 429 : 500).json({
      success: false,
      error: formatMarketingAiErrorMessage(err, 'Không thể rút gọn song ngữ lúc này'),
    });
  }
});

// Admin-only: Conversational Marketing Idea Assistant (generates short bilingual EN -> VI campaign ideas & practical growth advice)
app.post('/api/admin/marketing/idea-assistant', async (req: Request, res: Response) => {
  const adminCheck = await verifyAdminMarketingRequest(req);
  if (!adminCheck.ok) {
    return res.status(403).json({ success: false, error: 'Chỉ quản trị viên mới có quyền sử dụng Trợ lý Ý tưởng.' });
  }
  if (!aiClient) {
    return res.status(503).json({
      success: false,
      error: 'Chưa có GEMINI_API_KEY trên máy chủ.',
    });
  }

  const message = String(req.body?.message || '').trim().slice(0, 1500);
  const market = String(req.body?.market || 'sea_vn').trim().slice(0, 80);
  const goal = String(req.body?.goal || 'traffic_trial').trim().slice(0, 80);
  const format = String(req.body?.format || 'mixed').trim().slice(0, 80);
  const safeLink =
    parseSafePublicHttpsUrl(req.body?.attachLink ?? 'https://pe-smart-planner.vercel.app/') ||
    'https://pe-smart-planner.vercel.app/';

  const rawHistory = Array.isArray(req.body?.history) ? req.body.history.slice(-8) : [];
  const historyLines = rawHistory
    .map((turn: any) => {
      const role = turn?.role === 'assistant' ? 'Assistant' : 'Admin';
      const text = String(turn?.text || '').trim().slice(0, 600);
      return text ? `${role}: ${text}` : '';
    })
    .filter(Boolean)
    .join('\n');

  if (!message) {
    return res.status(400).json({ success: false, error: 'Vui lòng nhập yêu cầu hoặc chọn gợi ý để Trợ lý lên ý tưởng.' });
  }

  const recentPublishedTitles = Array.isArray(req.body?.recentTitles)
    ? req.body.recentTitles
        .map((t: unknown) => String(t || '').trim().slice(0, 120))
        .filter(Boolean)
        .slice(0, 10)
    : [];

  const marketLabelMap: Record<string, string> = {
    sea_vn: 'Southeast Asia International + Vietnam (Bilingual EN primary + VI below)',
    philippines: 'Philippines PE Teachers (DepEd MATATAG PEH) + Vietnam bilingual below',
    singapore: 'Singapore PE Teachers (MOE PE Syllabus) + Vietnam bilingual below',
    malaysia: 'Malaysia PE Teachers (KPM KSSR/KSSM PJPK) + Vietnam bilingual below',
    indonesia: 'Indonesia PE Teachers (Kurikulum Merdeka PJOK) + Vietnam bilingual below',
    thailand: 'Thailand PE Teachers (MOE Thailand PE) + Vietnam bilingual below',
    vietnam_en: 'Vietnam & Global PE Teachers (Bilingual EN primary + VI below)',
  };

  const goalLabelMap: Record<string, string> = {
    traffic_trial: 'Drive clicks & free hands-on trials immediately',
    reach_recovery: 'Recover low reach with ultra-relatable questions & quick saves/comments',
    engagement_comments: 'Spark fast teacher comments & peer tags',
    demo_showcase: 'Show a 10–15 second real product experience (country selector, A4 Word export, drill diagrams, rainy-day PE)',
    weekend_series: 'Plan a 3-day weekend/Sunday-night lesson prep push',
  };

  const formatLabelMap: Record<string, string> = {
    mixed: 'Mix of real UI screenshot, quick 15s Reel clip, and 1-question engagement post',
    screenshot_post: 'Short post + real app screenshot',
    short_reel: '10–15 second screen-recording / Reels clip + short caption',
    poll_question: 'Ultra-short teacher question / poll to revive comments',
    before_after: 'Before/After time-saving comparison visual + short caption',
  };

  const systemInstruction = [
    'You are the dedicated Creative & Growth Idea Assistant for PE SmartPlan 2.0 Marketing Hub (Phòng Truyền Thông).',
    'PRODUCT CONTEXT:',
    '- PE SmartPlan 2.0 (https://pe-smart-planner.vercel.app/) is a free-to-try Physical Education lesson planner web app.',
    '- Key features: Instant country/curriculum picker (Singapore MOE, Philippines DepEd MATATAG, Malaysia KSSR/KSSM, Indonesia Kurikulum Merdeka, Thailand, Brunei, Cambodia, Laos, IB/SHAPE Global, Vietnam GDPT 2018), ready-to-teach PE lesson plans, A4 Word (.DOC) & PDF export, visual formation/drill diagrams, rainy-day indoor PE backup lessons, built-in chill focus music.',
    '- Direct visitors land on the International English interface automatically.',
    '',
    'MANDATORY CONTENT RULES FOR EVERY IDEA DRAFT:',
    '1. assistantReply: Reply in concise, practical, encouraging Vietnamese (2–4 short sentences max). Give direct actionable guidance without long essays.',
    '2. Generate 3 distinct, creative, non-repetitive ideas tailored to the Admin request, selected market, goal, and format.',
    '3. EVERY idea draftBilingual MUST follow the Fanpage bilingual format:',
    '   - ENGLISH PRIMARY (TOP): 2–3 crisp, punchy, experience-first lines (25–50 words). Zero long theory or analysis.',
    '   - Blank line, then `🇻🇳` followed by CONCISE VIETNAMESE (BOTTOM): 2–3 ultra-short lines (20–45 words) matching the exact hook.',
    '   - Combined length: 50–95 words. Never put raw URLs inside draftBilingual (put the link in firstCommentCta).',
    '4. firstCommentCta: Ultra-short 2-line bilingual CTA (1 English line + 1 Vietnamese line) containing the direct link.',
    '5. visualIdea: Concrete, easy-to-execute visual instruction in Vietnamese (e.g. exact screen to screenshot or 12-second phone clip to record).',
    '6. whyItWorks: 1 concise Vietnamese sentence explaining why teachers will stop scrolling or click.',
    '7. followUpPrompts: 3 short, natural Vietnamese follow-up buttons the Admin can click next.',
  ].join('\n');

  const prompt = [
    `Target Market: ${marketLabelMap[market] || market}`,
    `Campaign Goal: ${goalLabelMap[goal] || goal}`,
    `Preferred Format: ${formatLabelMap[format] || format}`,
    `Direct App Link: ${safeLink}`,
    recentPublishedTitles.length > 0
      ? `Recent posts already in library/schedule (avoid repeating these angles): ${recentPublishedTitles.join(' | ')}`
      : '',
    historyLines ? `Conversation so far:\n${historyLines}` : '',
    `Admin's current request:\n${message}`,
    'Return strict JSON matching the schema.',
  ]
    .filter(Boolean)
    .join('\n\n');

  try {
    const response = await aiClient.models.generateContent({
      model: MARKETING_FREE_TIER_TEXT_MODEL,
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            assistantReply: { type: Type.STRING },
            ideas: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  angleLabel: { type: Type.STRING },
                  targetMarket: { type: Type.STRING },
                  format: { type: Type.STRING },
                  bestTimeSlot: { type: Type.STRING },
                  title: { type: Type.STRING },
                  hookEn: { type: Type.STRING },
                  draftBilingual: { type: Type.STRING },
                  firstCommentCta: { type: Type.STRING },
                  visualIdea: { type: Type.STRING },
                  whyItWorks: { type: Type.STRING },
                  hashtags: { type: Type.ARRAY, items: { type: Type.STRING } },
                },
                required: [
                  'angleLabel',
                  'targetMarket',
                  'format',
                  'bestTimeSlot',
                  'title',
                  'hookEn',
                  'draftBilingual',
                  'firstCommentCta',
                  'visualIdea',
                  'whyItWorks',
                  'hashtags',
                ],
              },
            },
            followUpPrompts: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
          },
          required: ['assistantReply', 'ideas', 'followUpPrompts'],
        },
      },
    });

    const parsed = JSON.parse((response.text || '{}').trim());
    const rawIdeas = Array.isArray(parsed.ideas) ? parsed.ideas : [];
    const ideas = rawIdeas.slice(0, 4).map((item: any, idx: number) => {
      const hashtags = Array.isArray(item?.hashtags)
        ? item.hashtags
            .map((h: unknown) => {
              const s = String(h || '').trim().replace(/\s+/g, '');
              if (!s) return '';
              return (s.startsWith('#') ? s : `#${s}`).slice(0, 50);
            })
            .filter(Boolean)
            .slice(0, 6)
        : ['#PESmartPlan', '#PETeacher', '#PhysicalEducation', '#GDTC'];

      return {
        id: `idea_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
        angleLabel: String(item?.angleLabel || 'Góc tiếp cận mới').trim().slice(0, 80),
        targetMarket: String(item?.targetMarket || 'SEA + VN').trim().slice(0, 60),
        format: String(item?.format || 'Ảnh giao diện + Caption ngắn').trim().slice(0, 80),
        bestTimeSlot: String(item?.bestTimeSlot || 'Tối 20:00 (GMT+7)').trim().slice(0, 60),
        title: String(item?.title || 'PE SmartPlan Idea').trim().slice(0, 140),
        hookEn: String(item?.hookEn || '').trim().slice(0, 220),
        draftBilingual: String(item?.draftBilingual || '').trim().slice(0, 2500),
        firstCommentCta: String(item?.firstCommentCta || `Try it free: ${safeLink}\n🇻🇳 Trải nghiệm miễn phí: ${safeLink}`)
          .trim()
          .slice(0, 600),
        visualIdea: String(item?.visualIdea || '').trim().slice(0, 400),
        whyItWorks: String(item?.whyItWorks || '').trim().slice(0, 300),
        hashtags,
      };
    });

    const followUpPrompts = Array.isArray(parsed.followUpPrompts)
      ? parsed.followUpPrompts
          .map((s: unknown) => String(s || '').trim().slice(0, 120))
          .filter(Boolean)
          .slice(0, 4)
      : [
          'Viết thêm 3 ý tưởng clip ngắn 15 giây quay màn hình',
          'Đổi góc nhìn riêng cho giáo viên Philippines & Malaysia',
          'Gợi ý 3 câu hỏi ngắn kéo bình luận cho tối Chủ nhật',
        ];

    return res.json({
      success: true,
      result: {
        assistantReply: String(parsed.assistantReply || 'Dưới đây là 3 ý tưởng ngắn gọn, dễ triển khai ngay cho Fanpage:').trim().slice(0, 1200),
        ideas,
        followUpPrompts,
      },
    });
  } catch (err: any) {
    return res.status(isQuotaExhaustedError(err) ? 429 : 500).json({
      success: false,
      error: formatMarketingAiErrorMessage(err, 'Trợ lý Ý tưởng tạm thời gặp lỗi'),
    });
  }
});

app.post('/api/admin/marketing/analyze-poster', async (req: Request, res: Response) => {
  const adminCheck = await verifyAdminMarketingRequest(req);
  if (!adminCheck.ok) {
    return res.status(403).json({ success: false, error: 'Chỉ quản trị viên mới có quyền phân tích bài viết tạo ảnh.' });
  }
  if (!aiClient) {
    return res.status(503).json({
      success: false,
      error: 'Chưa có GEMINI_API_KEY trên máy chủ. Vui lòng kiểm tra mục Settings > Secrets.',
    });
  }

  const fanpageContent = String(req.body?.fanpageContent || '').trim().slice(0, 8000);
  const title = String(req.body?.title || '').trim().slice(0, 200);
  const topic = String(req.body?.topic || '').trim().slice(0, 300);
  const goal = String(req.body?.goal || '').trim().slice(0, 80);
  const educationLevel = String(req.body?.educationLevel || 'primary').trim().slice(0, 30);
  const weekNum = Math.max(0, Math.min(35, Math.floor(Number(req.body?.week) || 0)));

  if (!fanpageContent && !title && !topic) {
    return res.status(400).json({
      success: false,
      error: 'Chưa có nội dung bài viết để phân tích. Vui lòng tạo hoặc nhập bài viết trước.',
    });
  }

  const systemInstruction = [
    'Bạn là Giám đốc Mỹ thuật (Art Director) chuyên thiết kế hình ảnh truyền thông giáo dục Việt Nam cho cộng đồng giáo viên Giáo dục thể chất (GDTC).',
    'Nhiệm vụ: ĐỌC KỸ toàn bộ nội dung bài viết Facebook dưới đây, phân tích mạch cảm xúc, bối cảnh, đối tượng và xem bài viết có thực sự đang giới thiệu ứng dụng phần mềm hay không để đề xuất thiết kế Poster minh họa CHÍNH XÁC và TỰ NHIÊN NHẤT.',
    'Quy tắc lựa chọn phong cách BẮT BUỘC (KHÔNG DÙNG GIAO DIỆN APP NHÀM CHÁN):',
    '1. Nếu bài viết là KỂ CHUYỆN NGHỀ, kỷ niệm sân tập, tình cảm thầy trò, nắng vàng ngoài sân → layoutStyle="story_editorial", theme="golden_sunlight".',
    '2. Nếu bài viết lan tỏa NĂNG LƯỢNG TÍCH CỰC, trò chơi khởi động, thầy cô vui vẻ cùng học cùng chơi → layoutStyle="positive_energy", theme="energy_orange" hoặc "campus_emerald".',
    '3. Nếu bài viết TÂM SỰ KHÓ KHĂN, MỆT MỎI, áp lực sổ sách, khản tiếng, thu nhập, đồng cảm nỗi vất vả của thầy cô → layoutStyle="warm_quote_card", theme="warm_twilight".',
    '4. Nếu bài viết chia sẻ GIẢI PHÁP AI, bài toán chi phí, so sánh hiệu quả, mẹo soạn giáo án thông minh, đổi mới phương pháp → layoutStyle="ai_edu_modern", theme="tech_indigo" hoặc "campus_emerald".',
    '5. Nếu bài viết đậm chất THỂ THAO BÙNG NỔ, chạy tiếp sức, hội khỏe Phù Đổng, thi đấu, kỹ thuật vận động mạnh → layoutStyle="sports_impact", theme="energy_orange" hoặc "athletic_navy".',
    '6. Nếu bài viết mang tính NGHỆ THUẬT, TRIẾT LÝ GIÁO DỤC, câu trích dẫn truyền cảm hứng sâu sắc → layoutStyle="editorial_poster", theme="golden_sunlight" hoặc "warm_twilight".',
    '7. KHÔNG BAO GIỜ chọn layoutStyle="app_showcase" hoặc các ảnh giao diện phần mềm cũ. Luôn chọn 1 trong 6 phong cách thiết kế sáng tạo trên.',
    '8. Rút trích tiêu đề lớn (headline), câu phụ đề đắt giá (subheadline), 2-3 ý ngắn gọn (highlights) và câu kết (cta) trực tiếp từ BÀI VIẾT NÀY, ngắn gọn, sắc nét, giàu cảm xúc bằng tiếng Việt.',
  ].join('\n');

  const prompt = [
    `Tiêu đề bài viết: ${title || '(chưa đặt)'}`,
    `Chủ đề ban đầu: ${topic || '(chưa đặt)'}`,
    `Mục tiêu đã chọn: ${goal || '(tự nhận diện từ bài viết)'}`,
    `Cấp học: ${educationLevel}${weekNum > 0 ? ` · Tuần ${weekNum}` : ''}`,
    '--- NỘI DUNG BÀI VIẾT FACEBOOK CẦN PHÂN TÍCH ---',
    fanpageContent || title || topic,
    '--- HẾT BÀI VIẾT ---',
    'Hãy phân tích kỹ bài viết trên và trả về JSON thiết kế Poster sáng tạo, chuyên nghiệp nhất.',
  ].join('\n');

  try {
    const response = await aiClient.models.generateContent({
      model: MARKETING_FREE_TIER_TEXT_MODEL,
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            analysisSummary: {
              type: Type.STRING,
              description:
                '1-2 câu ngắn gọn bằng tiếng Việt giải thích mạch nội dung bài viết và vì sao chọn phong cách Poster này.',
            },
            mentionsApp: {
              type: Type.BOOLEAN,
              description: 'true nếu bài viết có nhắc giải pháp PE SmartPlan, ngược lại false.',
            },
            poster: {
              type: Type.OBJECT,
              properties: {
                layoutStyle: {
                  type: Type.STRING,
                  description:
                    '1 trong 6 giá trị: story_editorial, positive_energy, warm_quote_card, ai_edu_modern, sports_impact, editorial_poster.',
                },
                badge: {
                  type: Type.STRING,
                  description: 'Nhãn ngắn đầu poster viết HOA gọn (tối đa 40 ký tự).',
                },
                headline: {
                  type: Type.STRING,
                  description: 'Tiêu đề chính cực kỳ ăn khớp với bài viết (tối đa 58 ký tự).',
                },
                subheadline: {
                  type: Type.STRING,
                  description: 'Câu phụ đề / trích dẫn cảm xúc rút từ bài viết (tối đa 105 ký tự).',
                },
                highlights: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: '2 đến 3 ý đắt giá ngắn gọn rút từ bài viết (mỗi ý tối đa 56 ký tự).',
                },
                cta: {
                  type: Type.STRING,
                  description: 'Câu kết cuối Poster (tối đa 54 ký tự) tự nhiên, cuốn hút.',
                },
                theme: {
                  type: Type.STRING,
                  description:
                    '1 trong 6 tông màu: golden_sunlight, energy_orange, warm_twilight, campus_emerald, tech_indigo, athletic_navy.',
                },
                visualMotif: {
                  type: Type.STRING,
                  description:
                    'Bối cảnh gợi ý: sunny_playground, play_together, evening_desk, ai_classroom, rainy_classroom.',
                },
              },
              required: ['layoutStyle', 'badge', 'headline', 'subheadline', 'highlights', 'cta', 'theme', 'visualMotif'],
            },
          },
          required: ['analysisSummary', 'mentionsApp', 'poster'],
        },
      },
    });

    const rawText = (response.text || '').trim();
    if (!rawText) {
      return res.status(502).json({ success: false, error: 'AI không trả về kết quả phân tích. Vui lòng thử lại.' });
    }
    const parsed = JSON.parse(rawText);
    const mentionsApp = Boolean(parsed.mentionsApp);
    const rawPoster = parsed.poster && typeof parsed.poster === 'object' ? parsed.poster : {};

    const validLayouts = [
      'story_editorial',
      'positive_energy',
      'warm_quote_card',
      'ai_edu_modern',
      'sports_impact',
      'editorial_poster',
    ];
    const validThemes = [
      'golden_sunlight',
      'energy_orange',
      'warm_twilight',
      'campus_emerald',
      'tech_indigo',
      'athletic_navy',
    ];
    const sceneMotifs = [
      'sunny_playground',
      'play_together',
      'evening_desk',
      'ai_classroom',
      'rainy_classroom',
    ];

    const bodyLower = `${title} ${topic} ${fanpageContent}`.toLowerCase();
    let resolvedLayout = validLayouts.includes(String(rawPoster.layoutStyle || ''))
      ? String(rawPoster.layoutStyle)
      : 'story_editorial';

    if (String(rawPoster.layoutStyle || '') === 'app_showcase') {
      resolvedLayout = 'ai_edu_modern';
    }

    let resolvedMotif = sceneMotifs.includes(String(rawPoster.visualMotif || ''))
      ? String(rawPoster.visualMotif)
      : 'sunny_playground';

    if (/trời mưa|ngày mưa|trong lớp/.test(bodyLower)) resolvedMotif = 'rainy_classroom';
    else if (resolvedLayout === 'warm_quote_card') resolvedMotif = 'evening_desk';
    else if (resolvedLayout === 'positive_energy' || resolvedLayout === 'sports_impact') resolvedMotif = 'play_together';
    else if (resolvedLayout === 'ai_edu_modern') resolvedMotif = 'ai_classroom';

    const defaultThemeByLayout: Record<string, string> = {
      story_editorial: 'golden_sunlight',
      positive_energy: 'energy_orange',
      warm_quote_card: 'warm_twilight',
      ai_edu_modern: 'tech_indigo',
      sports_impact: 'energy_orange',
      editorial_poster: 'golden_sunlight',
    };
    const resolvedTheme = validThemes.includes(String(rawPoster.theme || ''))
      ? String(rawPoster.theme)
      : defaultThemeByLayout[resolvedLayout] || 'golden_sunlight';

    const defaultCtaByLayout: Record<string, string> = {
      story_editorial: 'Chia sẻ kỷ niệm sân tập của thầy cô ở bình luận nhé!',
      positive_energy: 'Mỗi tiết học khỏe mạnh · Một ngày vui đến trường',
      warm_quote_card: 'Gửi thầy cô một cái ôm thật ấm · Bạn không đơn độc',
      ai_edu_modern: 'Lưu lại để áp dụng ngay cho tuần dạy học nhẹ nhàng hơn',
      sports_impact: 'BỨT PHÁ NĂNG LƯỢNG · TRUYỀN LỬA ĐAM MÊ VẬN ĐỘNG',
      editorial_poster: 'Gửi tặng quý thầy cô luôn tận tâm trên sân tập',
    };
    const rawCta = String(rawPoster.cta || '').trim();
    const cleanCta = rawCta || defaultCtaByLayout[resolvedLayout] || defaultCtaByLayout.story_editorial;

    const posterHighlights = Array.isArray(rawPoster.highlights)
      ? rawPoster.highlights.map((h: unknown) => String(h || '').trim().slice(0, 64)).filter(Boolean).slice(0, 3)
      : [];

    return res.json({
      success: true,
      result: {
        analysisSummary: String(
          parsed.analysisSummary ||
            'Đã phân tích nội dung bài viết và chọn bố cục Poster sáng tạo phù hợp nhất.'
        )
          .trim()
          .slice(0, 320),
        mentionsApp,
        poster: {
          layoutStyle: resolvedLayout,
          badge: String(rawPoster.badge || 'CHUYỆN NGHỀ GIÁO VIÊN GDTC').trim().slice(0, 44),
          headline: String(rawPoster.headline || title || topic || 'GIỜ HỌC ĐẦY NĂNG LƯỢNG TRÊN SÂN TẬP')
            .trim()
            .slice(0, 68),
          subheadline: String(
            rawPoster.subheadline || 'Mỗi giờ học vui vẻ, khỏe mạnh cùng học trò là niềm hạnh phúc lớn nhất của người thầy.'
          )
            .trim()
            .slice(0, 110),
          highlights: posterHighlights,
          cta: cleanCta.slice(0, 56),
          theme: resolvedTheme,
          visualMotif: resolvedMotif,
        },
      },
    });
  } catch (err: any) {
    const errMsg = String(err?.message || 'Lỗi không xác định khi phân tích bài viết tạo ảnh.');
    const status = isQuotaExhaustedError(err) ? 429 : 500;
    return res.status(status).json({
      success: false,
      error: isQuotaExhaustedError(err)
        ? 'Hạn mức AI tạm hết lượt trong phút này. Vui lòng thử lại sau ít phút.'
        : `Không thể phân tích bài viết tạo ảnh: ${errMsg.slice(0, 240)}`,
    });
  }
});

// Admin-only: Generate a 100% BRAND-NEW, unique AI illustration + tailored Poster copy for each post (no recycled old photos, no app UI mockups)
app.post('/api/admin/marketing/generate-poster-art', async (req: Request, res: Response) => {
  const adminCheck = await verifyAdminMarketingRequest(req);
  if (!adminCheck.ok) {
    return res.status(403).json({ success: false, error: 'Chỉ quản trị viên mới có quyền tạo minh họa AI cho Poster.' });
  }
  if (!aiClient) {
    return res.status(503).json({
      success: false,
      error: 'Chưa có GEMINI_API_KEY trên máy chủ. Vui lòng kiểm tra mục Settings > Secrets.',
    });
  }

  const fanpageContent = String(req.body?.fanpageContent || '').trim().slice(0, 8000);
  const title = String(req.body?.title || '').trim().slice(0, 200);
  const topic = String(req.body?.topic || '').trim().slice(0, 300);
  const goal = String(req.body?.goal || '').trim().slice(0, 80);
  const educationLevel = String(req.body?.educationLevel || 'all').trim().slice(0, 30);
  const requestedArtStyle = String(req.body?.artStyle || 'auto').trim().slice(0, 40);
  const requestedLayout = String(req.body?.layoutStyle || 'auto').trim().slice(0, 40);
  const aspectRatioRaw = String(req.body?.aspectRatio || '4:5').trim();
  const aspectRatio: '4:5' | '1:1' | '16:9' =
    aspectRatioRaw === '1:1' || aspectRatioRaw === '16:9' ? aspectRatioRaw : '4:5';
  const variationSeed = Math.max(1, Math.floor(Number(req.body?.variationSeed) || Date.now() % 10000));
  const customArtNote = String(req.body?.customArtNote || '').trim().slice(0, 300);

  if (!fanpageContent && !title && !topic) {
    return res.status(400).json({
      success: false,
      error: 'Vui lòng nhập hoặc chọn một bài viết trước khi yêu cầu AI vẽ minh họa Poster mới.',
    });
  }

  const ART_STYLE_DIRECTIVES: Record<string, { labelVi: string; promptDirective: string }> = {
    cinematic_photo: {
      labelVi: 'Nhiếp ảnh điện ảnh 35mm',
      promptDirective:
        'Award-winning 35mm documentary editorial photography, authentic Vietnamese school & physical education atmosphere, golden-hour sunlit bokeh, shallow depth of field, Kodak Portra 400 natural film grain, candid human warmth, magazine-cover composition.',
    },
    editorial_vector: {
      labelVi: 'Minh họa tạp chí hiện đại',
      promptDirective:
        'High-craft modern editorial vector illustration in the style of The New Yorker & Monocle magazine, bold expressive silhouettes, warm harmonious color blocking, subtle risograph paper texture, imaginative storytelling scene with zero clutter.',
    },
    pixar_3d: {
      labelVi: 'Đồ họa 3D sáng tạo (Pixar / Clay)',
      promptDirective:
        'Charming stylized 3D miniature diorama art (Pixar meets tactile handcrafted claymorphism), soft global illumination, volumetric warm sunbeams, expressive character & sports/teaching props, whimsical elevated storytelling, ultra-clean studio finish.',
    },
    watercolor_ink: {
      labelVi: 'Màu nước & nét mực nghệ thuật',
      promptDirective:
        'Poetic contemporary Vietnamese watercolor and fine sepia ink illustration on textured cold-press cotton paper, luminous amber sunlight washes, delicate botanical schoolyard trees, lyrical warmth and heartfelt emotion.',
    },
    visual_metaphor: {
      labelVi: 'Ẩn dụ & So sánh sáng tạo',
      promptDirective:
        'Clever conceptual studio art photography / surreal editorial visual metaphor (inspired by Harvard Business Review & Pentagram posters): symbolic sculptural objects telling the exact core insight of the article (e.g. luminous golden balance scale, glowing prism uniting scattered sparks into one radiant beam, folded paper planes soaring over a sunlit track, whistle & glowing hourglass). Dramatic sculptural lighting, ultra-memorable single focal idea.',
    },
    sports_editorial: {
      labelVi: 'Thể thao tạp chí bùng nổ',
      promptDirective:
        'Dynamic high-energy Nike/ESPN editorial sports photography & graphic motion art, dramatic golden-cyan rim lighting, crisp athletic action freeze-frame, subtle luminous kinetic motion arcs, heroic low-angle perspective, exhilarating vitality.',
    },
    retro_vietnam: {
      labelVi: 'Tranh cổ động VN hiện đại',
      promptDirective:
        'Contemporary Neo-Vintage Vietnamese fine-art silkscreen poster illustration, bold optimistic geometric composition, rich vermilion red, sunlit ochre gold, deep emerald teal and warm ivory palette, heroic joyful schoolyard spirit, museum print quality (strictly NO text or lettering).',
    },
    minimal_glass_3d: {
      labelVi: 'Công nghệ ánh sáng 3D tối giản',
      promptDirective:
        'Sleek futuristic abstract 3D translucent glass & brushed-gold sculptural art with warm aurora light beams, floating geometric crystal spheres and athletic track curves representing clarity, intelligence, and effortless teaching efficiency. Ultra-clean luxury minimalism, strictly NO screens, NO UI, NO text.',
    },
  };

  const CREATIVE_ANGLE_SEEDS = [
    'Use an unexpected low-angle heroic perspective with luminous rim light and clean negative space.',
    'Use an artistic overhead / isometric storytelling composition with rich depth and warm highlights.',
    'Use a poetic symbolic close-up focal object paired with a softly glowing atmospheric background.',
    'Use a dynamic diagonal visual rhythm leading the eye gracefully across the frame.',
    'Use an intimate golden-hour silhouette and warm atmospheric rays for deep emotional resonance.',
    'Use a playful bold color-contrast spotlight framing one unforgettable creative visual metaphor.',
  ];
  const angleHint = CREATIVE_ANGLE_SEEDS[variationSeed % CREATIVE_ANGLE_SEEDS.length];

  const validArtStyleIds = Object.keys(ART_STYLE_DIRECTIVES);
  const isSpecificStyle = validArtStyleIds.includes(requestedArtStyle);
  const styleInstructionBlock = isSpecificStyle
    ? `Người dùng ĐÃ CHỌN phong cách mỹ thuật: "${requestedArtStyle}" (${ART_STYLE_DIRECTIVES[requestedArtStyle].labelVi}). BẮT BUỘC bám sát phong cách này: ${ART_STYLE_DIRECTIVES[requestedArtStyle].promptDirective}`
    : `Người dùng để chế độ Tự động ("auto"). Hãy chọn 1 trong 8 phong cách phù hợp và SÁNG TẠO, ĐỘC ĐÁO nhất cho bài viết này (ưu tiên visual_metaphor cho bài so sánh chi phí/giá trị, editorial_vector hoặc minimal_glass_3d cho bài giải pháp AI, sports_editorial cho bài vận động/thể thao, watercolor_ink hoặc cinematic_photo cho chuyện nghề cảm xúc, pixar_3d cho trò chơi/tiểu học, retro_vietnam cho tinh thần cộng đồng): ${validArtStyleIds.join(', ')}.`;

  const artDirectorSystem = [
    'Bạn là Giám đốc Sáng tạo (Executive Creative Director) của một Agency truyền thông giáo dục hàng đầu.',
    'Nhiệm vụ: Đọc thật kỹ nội dung bài viết Facebook dưới đây và sáng tạo ra MỘT Ý TƯỞNG HÌNH MINH HỌA ĐỘC BẢN HOÀN TOÀN MỚI (không lặp lại ảnh cũ, tuyệt đối không vẽ giao diện phần mềm/bảng biểu/màn hình app) cùng bộ chữ Poster tiếng Việt sắc nét, chuyên nghiệp, thu hút người đọc dừng lại ngay trên bảng tin Facebook.',
    styleInstructionBlock,
    `Biến thể sáng tạo #${variationSeed}: ${angleHint}`,
    'QUY TẮC SỐNG CÒN CHO imagePromptEn (tiếng Anh, 70–130 từ):',
    '1. TUYỆT ĐỐI KHÔNG chứa chữ viết, ký tự, con số, logo, nhãn dán, bảng chữ cái, watermark trong tranh ("zero text, no letters, no numbers, no typography, no logos, no watermarks").',
    '2. TUYỆT ĐỐI KHÔNG vẽ màn hình máy tính, màn hình điện thoại, bảng Word, giao diện phần mềm hay dashboard ("no UI screens, no software interface, no spreadsheets, no laptop mockups").',
    '3. Minh họa phải trực tiếp phản ánh CÂU CHUYỆN / ẨN DỤ CỐT LÕI của bài viết (ví dụ: bài toán chi phí → ẩn dụ nghệ thuật về chiếc cân ánh sáng / nhiều mảnh ghép rời rạc tụ lại thành một viên ngọc sáng rực; bài kinh doanh & tâm huyết nghề → hình ảnh ẩn dụ rực rỡ về ngọn lửa đam mê song hành cùng hạt mầm thịnh vượng; bài trò chơi sân tập → khung cảnh vận động rực rỡ sáng tạo).',
    '4. Bố cục ảnh có khoảng thở thị giác đẹp (clean negative space near bottom or top) để khi ghép chữ Poster tiếng Việt lên trên sẽ đạt đẳng cấp bìa tạp chí.',
    '5. Chọn layoutStyle thuộc 1 trong 6 mẫu chuyên nghiệp: story_editorial, positive_energy, warm_quote_card, ai_edu_modern, sports_impact, editorial_poster (KHÔNG bao giờ dùng app_showcase).',
  ].join('\n');

  const artDirectorPrompt = [
    `Tiêu đề bài viết: ${title || '(chưa đặt)'}`,
    `Chủ đề: ${topic || '(chưa đặt)'}`,
    `Mục tiêu: ${goal || '(tự nhận diện)'} · Cấp học: ${educationLevel}`,
    `Tỷ lệ khung Poster: ${aspectRatio}`,
    customArtNote ? `Yêu cầu sáng tạo thêm từ người dùng: ${customArtNote}` : '',
    '--- NỘI DUNG BÀI VIẾT ---',
    fanpageContent || title || topic,
    '--- HẾT BÀI VIẾT ---',
    'Hãy sáng tạo ý tưởng hình ảnh độc bản hoàn toàn mới (imagePromptEn) và nội dung chữ Poster tiếng Việt thật ấn tượng.',
  ]
    .filter(Boolean)
    .join('\n');

  try {
    // Step 1: Creative Art Director (free-tier lightweight text model)
    const dirResponse = await aiClient.models.generateContent({
      model: MARKETING_FREE_TIER_TEXT_MODEL,
      contents: artDirectorPrompt,
      config: {
        systemInstruction: artDirectorSystem,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            chosenArtStyle: {
              type: Type.STRING,
              description: `1 trong 8 mã: ${validArtStyleIds.join(', ')}`,
            },
            artConceptVi: {
              type: Type.STRING,
              description:
                '1-2 câu tiếng Việt mô tả ngắn gọn ý tưởng mỹ thuật độc bản vừa sáng tạo cho bài viết này.',
            },
            imagePromptEn: {
              type: Type.STRING,
              description:
                'Detailed, vivid English art-direction prompt for an original illustration/artwork matching chosenArtStyle. Must explicitly forbid any text, letters, numbers, logos, watermarks, or software UI screens.',
            },
            layoutStyle: {
              type: Type.STRING,
              description:
                '1 trong 6 giá trị: story_editorial, positive_energy, warm_quote_card, ai_edu_modern, sports_impact, editorial_poster.',
            },
            theme: {
              type: Type.STRING,
              description:
                '1 trong 6 tông màu: golden_sunlight, energy_orange, warm_twilight, campus_emerald, tech_indigo, athletic_navy.',
            },
            badge: { type: Type.STRING, description: 'Nhãn ngắn đầu poster viết HOA (tối đa 38 ký tự).' },
            headline: { type: Type.STRING, description: 'Tiêu đề chính sắc bén, giàu cảm xúc (tối đa 56 ký tự).' },
            subheadline: { type: Type.STRING, description: 'Câu phụ đề sắc nét tóm gọn giá trị bài viết (tối đa 100 ký tự).' },
            highlights: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: '3 ý ngắn gọn đắt giá nhất rút từ bài viết (mỗi ý tối đa 52 ký tự).',
            },
            cta: { type: Type.STRING, description: 'Dòng kết cuối Poster cuốn hút (tối đa 52 ký tự).' },
          },
          required: [
            'chosenArtStyle',
            'artConceptVi',
            'imagePromptEn',
            'layoutStyle',
            'theme',
            'badge',
            'headline',
            'subheadline',
            'highlights',
            'cta',
          ],
        },
      },
    });

    const dirRaw = (dirResponse.text || '').trim();
    if (!dirRaw) {
      return res.status(502).json({ success: false, error: 'AI đạo diễn mỹ thuật không trả về kết quả. Vui lòng thử lại.' });
    }
    const dir = JSON.parse(dirRaw);

    const resolvedArtStyle = isSpecificStyle
      ? requestedArtStyle
      : validArtStyleIds.includes(String(dir.chosenArtStyle || ''))
        ? String(dir.chosenArtStyle)
        : 'editorial_vector';

    const styleSpec = ART_STYLE_DIRECTIVES[resolvedArtStyle] || ART_STYLE_DIRECTIVES.editorial_vector;
    const validLayouts = [
      'story_editorial',
      'positive_energy',
      'warm_quote_card',
      'ai_edu_modern',
      'sports_impact',
      'editorial_poster',
    ];
    const resolvedLayout =
      requestedLayout !== 'auto' && validLayouts.includes(requestedLayout)
        ? requestedLayout
        : validLayouts.includes(String(dir.layoutStyle || ''))
          ? String(dir.layoutStyle)
          : 'story_editorial';

    const validThemes = [
      'golden_sunlight',
      'energy_orange',
      'warm_twilight',
      'campus_emerald',
      'tech_indigo',
      'athletic_navy',
    ];
    const resolvedTheme = validThemes.includes(String(dir.theme || ''))
      ? String(dir.theme)
      : 'golden_sunlight';

    const baseImagePrompt = String(dir.imagePromptEn || '').trim();
    const finalImagePrompt = [
      baseImagePrompt,
      `Art direction style: ${styleSpec.promptDirective}`,
      `Composition note: ${angleHint}`,
      'CRITICAL CONSTRAINTS: Strictly NO text, NO letters, NO words, NO numbers, NO captions, NO watermarks, NO logos, NO software UI, NO spreadsheets, NO computer/phone screens. Pure visual art illustration with crisp editorial composition and breathing room for typography overlay.',
    ].join(' ');

    // Step 2: Generate brand-new unique artwork via gemini-3.1-flash-lite-image
    const imgResponse = await aiClient.models.generateContent({
      model: 'gemini-3.1-flash-lite-image',
      contents: finalImagePrompt,
      config: {
        imageConfig: {
          aspectRatio,
        },
      },
    });

    const parts = imgResponse.candidates?.[0]?.content?.parts || [];
    let generatedBase64 = '';
    let generatedMime = 'image/png';
    for (const part of parts) {
      if ((part as any).thought) continue;
      if (part.inlineData?.data) {
        generatedBase64 = part.inlineData.data;
        generatedMime = part.inlineData.mimeType || 'image/png';
        break;
      }
    }

    if (!generatedBase64) {
      return res.status(502).json({
        success: false,
        error: 'AI chưa tạo được hình minh họa ở lượt này. Vui lòng bấm thử lại để vẽ tác phẩm mới.',
      });
    }

    const imageDataUrl = `data:${generatedMime};base64,${generatedBase64}`;
    const posterHighlights = Array.isArray(dir.highlights)
      ? dir.highlights.map((h: unknown) => String(h || '').trim().slice(0, 58)).filter(Boolean).slice(0, 3)
      : [];

    return res.json({
      success: true,
      result: {
        imageDataUrl,
        artStyle: resolvedArtStyle,
        artStyleLabel: styleSpec.labelVi,
        artConceptVi: String(dir.artConceptVi || 'Đã vẽ minh họa độc bản hoàn toàn mới dành riêng cho bài viết này.')
          .trim()
          .slice(0, 320),
        imagePromptEn: baseImagePrompt.slice(0, 600),
        poster: {
          layoutStyle: resolvedLayout,
          theme: resolvedTheme,
          badge: String(dir.badge || 'SÁNG TẠO GDTC').trim().slice(0, 44),
          headline: String(dir.headline || title || topic || 'GIỜ HỌC SÁNG TẠO ĐẦY CẢM HỨNG').trim().slice(0, 68),
          subheadline: String(dir.subheadline || 'Lan tỏa giá trị thiết thực và năng lượng tích cực tới cộng đồng thầy cô GDTC.')
            .trim()
            .slice(0, 110),
          highlights: posterHighlights,
          cta: String(dir.cta || 'Lưu lại & chia sẻ cùng đồng nghiệp GDTC nhé!').trim().slice(0, 56),
        },
      },
    });
  } catch (err: any) {
    const errMsg = String(err?.message || 'Lỗi không xác định khi AI vẽ minh họa Poster.');
    const status = isQuotaExhaustedError(err) ? 429 : 500;
    return res.status(status).json({
      success: false,
      error: isQuotaExhaustedError(err)
        ? 'Hạn mức tạo ảnh AI tạm hết lượt trong phút này. Vui lòng thử lại sau ít phút.'
        : `Không thể tạo minh họa AI cho Poster: ${errMsg.slice(0, 240)}`,
    });
  }
});

// Admin-only: Analyze post content with Gemini to direct a 4-scene Facebook Reels / Video Storyboard (0 VND)
app.post('/api/admin/marketing/analyze-video', async (req: Request, res: Response) => {
  const adminCheck = await verifyAdminMarketingRequest(req);
  if (!adminCheck.ok) {
    return res.status(403).json({ success: false, error: 'Chỉ quản trị viên mới có quyền tạo kịch bản video AI.' });
  }
  if (!aiClient) {
    return res.status(503).json({
      success: false,
      error: 'Chưa có GEMINI_API_KEY trên máy chủ. Vui lòng kiểm tra mục Settings > Secrets.',
    });
  }

  const fanpageContent = String(req.body?.fanpageContent || '').trim().slice(0, 8000);
  const title = String(req.body?.title || '').trim().slice(0, 200);
  const topic = String(req.body?.topic || '').trim().slice(0, 300);
  const goal = String(req.body?.goal || '').trim().slice(0, 80);
  const educationLevel = String(req.body?.educationLevel || 'primary').trim().slice(0, 30);
  const weekNum = Math.max(0, Math.min(35, Math.floor(Number(req.body?.week) || 0)));

  if (!fanpageContent && !title && !topic) {
    return res.status(400).json({
      success: false,
      error: 'Chưa có nội dung bài viết để dựng kịch bản video. Vui lòng tạo hoặc nhập bài viết trước.',
    });
  }

  const systemInstruction = [
    'Bạn là Đạo diễn Video ngắn (Facebook Reels / TikTok) chuyên về nội dung giáo dục Việt Nam dành cho cộng đồng Giáo viên Giáo dục thể chất (GDTC).',
    'Nhiệm vụ: Đọc kỹ toàn bộ bài viết Facebook dưới đây rồi chuyển thể thành một KỊCH BẢN VIDEO NGẮN ĐÚNG 4 PHÂN CẢNH (tổng 15–18 giây), giàu cảm xúc, nhịp điệu thu hút người xem ngay 3 giây đầu.',
    'Quy tắc bắt buộc:',
    '- Cảnh 1 (3.5–4s): Câu HOOK mở đầu cực hút mắt trên màn hình điện thoại.',
    '- Cảnh 2 (4–4.5s): Câu chuyện thực tế / bối cảnh sân tập / nỗi đồng cảm sâu sắc.',
    '- Cảnh 3 (4–4.5s): Điểm sáng cảm xúc, niềm vui học trò hoặc giải pháp dạy học thực tế.',
    '- Cảnh 4 (3.5–4s): Lời nhắn ấm áp & câu kêu gọi tương tác bình luận (CHỈ nhắc ứng dụng PE SmartPlan 2.0 nếu bài viết gốc trực tiếp nói về ứng dụng!).',
    '- Mỗi cảnh có: tag (ngắn viết HOA 2–4 từ), headline (tiêu đề động tối đa 46 ký tự, ngắn mạnh dễ đọc), caption (phụ đề cảm xúc 1–2 dòng tối đa 95 ký tự), durationSec (3.5 đến 4.5), sceneMotif (chọn từ 5 bối cảnh thật: sunny_playground, play_together, evening_desk, ai_classroom, rainy_classroom), motion (zoom_in, zoom_out, pan_left, pan_right — nên xen kẽ đa dạng giữa các cảnh).',
  ].join('\n');

  const prompt = [
    `Tiêu đề bài viết: ${title || '(chưa đặt)'}`,
    `Chủ đề: ${topic || '(chưa đặt)'}`,
    `Mục tiêu: ${goal || '(tự nhận diện)'}`,
    `Cấp học: ${educationLevel}${weekNum > 0 ? ` · Tuần ${weekNum}` : ''}`,
    '--- BÀI VIẾT CẦN CHUYỂN THỂ THÀNH VIDEO 4 CẢNH ---',
    fanpageContent || title || topic,
    '--- HẾT BÀI VIẾT ---',
    'Hãy trả về JSON kịch bản video 4 phân cảnh khớp hoàn toàn nội dung trên.',
  ].join('\n');

  try {
    const response = await aiClient.models.generateContent({
      model: MARKETING_FREE_TIER_TEXT_MODEL,
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            analysisSummary: {
              type: Type.STRING,
              description: '1-2 câu ngắn gọn giải thích nhịp điệu video, nhạc nền và bối cảnh 4 phân cảnh đã chọn.',
            },
            musicMood: {
              type: Type.STRING,
              description: 'Chọn 1 trong 3 nhạc nền: uplifting_sunlight, warm_empathy, modern_ai.',
            },
            accentTheme: {
              type: Type.STRING,
              description: 'Chọn 1 trong 5 màu nhấn: golden, coral, twilight, indigo, emerald.',
            },
            footerLabel: {
              type: Type.STRING,
              description:
                'Chữ ký nhỏ cuối khung hình (tối đa 48 ký tự, VD: "Cộng đồng Giáo viên GDTC · Năng lượng sân tập", chỉ ghi PE SmartPlan 2.0 nếu bài nói về app).',
            },
            scenes: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  tag: { type: Type.STRING },
                  headline: { type: Type.STRING },
                  caption: { type: Type.STRING },
                  durationSec: { type: Type.NUMBER },
                  sceneMotif: { type: Type.STRING },
                  motion: { type: Type.STRING },
                },
                required: ['tag', 'headline', 'caption', 'durationSec', 'sceneMotif', 'motion'],
              },
              description: 'Đúng 4 phân cảnh video nối tiếp nhau.',
            },
          },
          required: ['analysisSummary', 'musicMood', 'accentTheme', 'footerLabel', 'scenes'],
        },
      },
    });

    const rawText = (response.text || '').trim();
    if (!rawText) {
      return res.status(502).json({ success: false, error: 'AI không trả về kịch bản video. Vui lòng thử lại.' });
    }
    const parsed = JSON.parse(rawText);
    const validMoods = ['uplifting_sunlight', 'warm_empathy', 'modern_ai'];
    const validAccents = ['golden', 'coral', 'twilight', 'indigo', 'emerald'];
    const validScenes = ['sunny_playground', 'play_together', 'evening_desk', 'ai_classroom', 'rainy_classroom'];
    const validMotions = ['zoom_in', 'zoom_out', 'pan_left', 'pan_right'];

    const rawScenes = Array.isArray(parsed.scenes) ? parsed.scenes.slice(0, 5) : [];
    const scenes = rawScenes.map((s: any, idx: number) => ({
      id: `s${idx + 1}`,
      tag: String(s?.tag || `PHÂN CẢNH ${idx + 1}`).trim().slice(0, 32),
      headline: String(s?.headline || title || topic || 'Giờ học đầy năng lượng').trim().slice(0, 58),
      caption: String(s?.caption || '').trim().slice(0, 115),
      durationSec: Math.max(3, Math.min(5.5, Number(s?.durationSec) || 4)),
      sceneMotif: validScenes.includes(String(s?.sceneMotif || ''))
        ? String(s.sceneMotif)
        : validScenes[idx % validScenes.length],
      motion: validMotions.includes(String(s?.motion || ''))
        ? String(s.motion)
        : validMotions[idx % validMotions.length],
    }));

    return res.json({
      success: true,
      result: {
        analysisSummary: String(
          parsed.analysisSummary || 'Đã dựng kịch bản video 4 phân cảnh kèm nhịp chuyển động và nhạc nền phù hợp bài viết.'
        )
          .trim()
          .slice(0, 320),
        musicMood: validMoods.includes(String(parsed.musicMood || ''))
          ? String(parsed.musicMood)
          : 'uplifting_sunlight',
        accentTheme: validAccents.includes(String(parsed.accentTheme || ''))
          ? String(parsed.accentTheme)
          : 'golden',
        footerLabel: String(parsed.footerLabel || 'Cộng đồng Giáo viên GDTC · Năng lượng sân tập')
          .trim()
          .slice(0, 56),
        scenes,
      },
    });
  } catch (err: any) {
    const errMsg = String(err?.message || 'Lỗi không xác định khi dựng kịch bản video AI.');
    const status = isQuotaExhaustedError(err) ? 429 : 500;
    return res.status(status).json({
      success: false,
      error: isQuotaExhaustedError(err)
        ? 'Hạn mức AI tạm hết lượt trong phút này. Vui lòng thử lại sau ít phút.'
        : `Không thể dựng kịch bản video AI: ${errMsg.slice(0, 240)}`,
    });
  }
});

// Helper: Compute upcoming Vietnam (UTC+7) Teacher Golden Time Slots for auto-scheduled drafts pending Admin approval
// Guarantees >= 18 hours spacing (max 1 post/day) and avoids colliding with any already-occupied scheduled timestamps.
function computeUpcomingTeacherGoldenSlots(
  count: number,
  occupiedTimestampsMs: number[] = []
): Array<{
  scheduledAtMs: number;
  slotLabel: string;
  pillarKey: string;
  pillarLabel: string;
  pillarBrief: string;
  isStoryOnly: boolean;
}> {
  const VN_OFFSET_MS = 7 * 60 * 60 * 1000;
  const MIN_GAP_MS = 18 * 60 * 60 * 1000; // At least 18 hours apart (1 post/day)
  const nowMs = Date.now();
  const minValidMs = nowMs + 30 * 60 * 1000; // Always safely ahead for Facebook scheduling

  const validOccupied = occupiedTimestampsMs
    .map((n) => Number(n))
    .filter((n) => Number.isFinite(n) && n > nowMs - 24 * 60 * 60 * 1000);

  const pillars = [
    {
      pillarKey: 'ke_chuyen_nghe',
      pillarLabel: 'Kể chuyện nghề giáo',
      slotHour: 20,
      slotMin: 0,
      slotLabel: 'Tối vàng giáo viên (20:00)',
      isStoryOnly: true,
      pillarBrief:
        'BÀI KỂ CHUYỆN THUẦN TÚY (KHÔNG nhắc ứng dụng/phần mềm/mẫu giáo án): Kể một khoảnh khắc nhỏ đời thật, ấm áp dưới nắng vàng sân tập với học trò (tiếng còi, nụ cười, câu nói ngây ngô) rồi hỏi đồng nghiệp kỷ niệm vui nhất của họ.',
    },
    {
      pillarKey: 'kho_khan_met_moi',
      pillarLabel: 'Đồng cảm khó khăn & mệt mỏi',
      slotHour: 11,
      slotMin: 50,
      slotLabel: 'Giờ nghỉ trưa tại trường (11:50)',
      isStoryOnly: true,
      pillarBrief:
        'BÀI TÂM SỰ ĐỒNG CẢM THUẦN TÚY (KHÔNG bán hàng/KHÔNG nhắc ứng dụng): Chia sẻ ngắn gọn nỗi vất vả rất thật của thầy cô thể dục (nắng gắt ngoài sân, khản tiếng sau 5 tiết, áp lực hồ sơ cuối tuần) và gửi lời động viên nhau giữ sức khỏe.',
    },
    {
      pillarKey: 'giai_phap_ai',
      pillarLabel: 'Giải pháp ứng dụng AI dạy học',
      slotHour: 20,
      slotMin: 15,
      slotLabel: 'Tối vàng soạn bài (20:15)',
      isStoryOnly: false,
      pillarBrief:
        'BÀI CHIA SẺ GIẢI PHÁP AI: Chia sẻ gọn 2–3 mẹo ứng dụng AI thực tế giúp thầy cô GDTC soạn bài nhanh chuẩn CV 2345/5512, tự động gộp bảng Word, giảm áp lực cuối tuần (link để ở bình luận #1).',
    },
    {
      pillarKey: 'tich_cuc_truyen_cam_hung',
      pillarLabel: 'Tích cực & Truyền cảm hứng',
      slotHour: 6,
      slotMin: 45,
      slotLabel: 'Sáng sớm trước giờ lên lớp (06:45)',
      isStoryOnly: true,
      pillarBrief:
        'BÀI NĂNG LƯỢNG TÍCH CỰC THUẦN TÚY (KHÔNG nhắc ứng dụng/phần mềm): Chia sẻ 1 mẹo khởi động vui nhộn 3 phút đầu giờ giúp cả sân tập rộn ràng tiếng cười và chúc thầy cô một ngày đứng lớp tràn đầy năng lượng.',
    },
    {
      pillarKey: 'tang_giao_an_tuan',
      pillarLabel: 'Tặng mẫu & Sơ đồ tuần mới',
      slotHour: 20,
      slotMin: 0,
      slotLabel: 'Tối cao điểm chuẩn bị tuần mới (20:00)',
      isStoryOnly: false,
      pillarBrief:
        'BÀI TẶNG MẪU GIÁO ÁN & SƠ ĐỒ: Mời thầy cô dùng thử bộ mẫu Kế hoạch bài dạy GDTC chuẩn GDPT 2018 trên PE SmartPlan 2.0 (đã gộp bảng gọn gàng, kèm sơ đồ đội hình sắc nét) — để link dùng thử ở bình luận #1.',
    },
    {
      pillarKey: 'giai_phap_ngay_mua',
      pillarLabel: 'Xử lý tình huống trời mưa',
      slotHour: 11,
      slotMin: 50,
      slotLabel: 'Giờ nghỉ trưa tại trường (11:50)',
      isStoryOnly: false,
      pillarBrief:
        'BÀI GỠ RỐI NGÀY MƯA: Gợi ý cách xoay sở nhẹ nhàng khi trời đổ mưa bất chợt không có nhà đa năng — cho học sinh vận động tại chỗ trong lớp học vui vẻ, an toàn kết hợp Giáo viên Ảo chiếu lên TV.',
    },
    {
      pillarKey: 'hoi_tham_tuong_tac',
      pillarLabel: 'Hỏi thăm & Kết nối đồng nghiệp',
      slotHour: 20,
      slotMin: 15,
      slotLabel: 'Tối thư giãn giao lưu (20:15)',
      isStoryOnly: true,
      pillarBrief:
        'BÀI HỎI THĂM CỘNG ĐỒNG THUẦN TÚY (KHÔNG quảng cáo/KHÔNG nhắc ứng dụng): Đặt 1 câu hỏi cực gần gũi để thầy cô GDTC cùng tám chuyện cuối ngày (ví dụ: mẹo giữ giọng trên sân nắng hoặc môn học sinh mê nhất).',
    },
  ];

  // Calculate Vietnam calendar date parts for today
  const vnNow = new Date(nowMs + VN_OFFSET_MS);
  const baseYear = vnNow.getUTCFullYear();
  const baseMonth = vnNow.getUTCMonth();
  const baseDay = vnNow.getUTCDate();

  const slots: Array<{
    scheduledAtMs: number;
    slotLabel: string;
    pillarKey: string;
    pillarLabel: string;
    pillarBrief: string;
    isStoryOnly: boolean;
  }> = [];

  const allReservedMs = [...validOccupied];
  let dayOffset = 0;

  for (let i = 0; i < count; i++) {
    const p = pillars[i % pillars.length];
    let candidateUtcMs =
      Date.UTC(baseYear, baseMonth, baseDay + dayOffset, p.slotHour, p.slotMin, 0, 0) - VN_OFFSET_MS;

    const minFromPrev = slots.length > 0 ? slots[slots.length - 1].scheduledAtMs + MIN_GAP_MS : minValidMs;

    // Advance day-by-day until strictly >= minFromPrev AND at least MIN_GAP_MS away from any already-scheduled post
    let safetyDays = 0;
    while (
      safetyDays < 27 &&
      (candidateUtcMs < minFromPrev ||
        allReservedMs.some((occupied) => Math.abs(candidateUtcMs - occupied) < MIN_GAP_MS))
    ) {
      dayOffset += 1;
      safetyDays += 1;
      candidateUtcMs =
        Date.UTC(baseYear, baseMonth, baseDay + dayOffset, p.slotHour, p.slotMin, 0, 0) - VN_OFFSET_MS;
    }

    slots.push({
      scheduledAtMs: candidateUtcMs,
      slotLabel: p.slotLabel,
      pillarKey: p.pillarKey,
      pillarLabel: p.pillarLabel,
      pillarBrief: p.pillarBrief,
      isStoryOnly: p.isStoryOnly,
    });
    allReservedMs.push(candidateUtcMs);
    // Guarantee next post lands on at least the next day
    dayOffset += 1;
  }

  return slots;
}

app.post('/api/admin/marketing/auto-plan', async (req: Request, res: Response) => {
  const adminCheck = await verifyAdminMarketingRequest(req);
  if (!adminCheck.ok) {
    return res.status(403).json({ success: false, error: 'Chỉ quản trị viên mới có quyền lập lịch chiến dịch tự động.' });
  }
  if (!aiClient) {
    return res.status(503).json({
      success: false,
      error: 'Chưa có GEMINI_API_KEY trên máy chủ. Vui lòng kiểm tra mục Settings > Secrets.',
    });
  }

  const rawCount = Math.floor(Number(req.body?.count) || 5);
  const count = Math.max(2, Math.min(7, rawCount));
  const educationLevelRaw = String(req.body?.educationLevel || 'all').trim();
  const educationLevel = ['primary', 'thcs', 'thpt', 'all'].includes(educationLevelRaw)
    ? educationLevelRaw
    : 'all';
  const weekNum = Math.max(0, Math.min(35, Math.floor(Number(req.body?.week) || 0)));
  const safeLink = parseSafePublicHttpsUrl(req.body?.attachLink ?? 'https://pe-smart-planner.vercel.app/');
  if (safeLink === null) {
    return res.status(400).json({ success: false, error: 'Đường dẫn đính kèm không hợp lệ (chỉ chấp nhận https:// công khai).' });
  }

  const occupiedTimestampsMs: number[] = Array.isArray(req.body?.occupiedTimestampsMs)
    ? req.body.occupiedTimestampsMs.map((v: unknown) => Number(v)).filter((n: number) => Number.isFinite(n) && n > 0)
    : [];

  const slots = computeUpcomingTeacherGoldenSlots(count, occupiedTimestampsMs);
  const levelLabelMap: Record<string, string> = {
    primary: 'Primary PE (Grades 1–5)',
    thcs: 'Middle School PE (Grades 6–9)',
    thpt: 'High School PE (Grades 10–12)',
    all: 'K–12 Physical Education (Primary, Middle & High School)',
  };

  const slotPlanText = slots
    .map(
      (s, idx) =>
        `Post ${idx + 1} [${s.pillarLabel} · Slot: ${s.slotLabel} · ${s.isStoryOnly ? 'STORY/VIBE ONLY — DO NOT PITCH APP' : 'EXPERIENCE & TOOL SHOWCASE OK'}]: ${s.pillarBrief}`
    )
    .join('\n');

  const systemInstruction = [
    'You are the international PE community content editor for PE SmartPlan 2.0 (serving PE teachers across Southeast Asia, Vietnam, and worldwide).',
    'MANDATORY FORMAT FOR EVERY FANPAGE POST:',
    '1. BILINGUAL (ENGLISH PRIMARY ON TOP, VIETNAMESE CONCISE BELOW):',
    '   - Top (English primary): 2 to 3 crisp, natural lines (25–55 words max). Focus on real experience and trying it — ZERO long explanations or heavy analysis.',
    '   - Blank line + `🇻🇳` + Concise Vietnamese below: 2 to 3 ultra-short lines (20–45 words max).',
    '   - Combined total: 50–100 words max per post so teachers read it effortlessly on mobile.',
    '2. STORY VS. APP SEPARATION:',
    '   - For [STORY/VIBE ONLY] posts: 100% real PE life/energy, no app name or link in body or firstCommentCta.',
    '   - For [EXPERIENCE & TOOL SHOWCASE OK] posts: invite hands-on trial & place link in firstCommentCta.',
    '3. Every post has a fresh hook & ends with 1 quick question or experience invite. No raw URLs in fanpageContent.',
    '4. Only 3 to 5 crisp hashtags (mix of international + Vietnamese PE tags like #PESmartPlan #PETeacher #PhysicalEducation #GDTC).',
    '5. Include 3 ultra-short bilingual groupVariants (45–80 words each) per post.',
  ].join('\n');

  const prompt = [
    `Create exactly ${count} ULTRA-SHORT bilingual (English primary on top + concise Vietnamese below, 50–100 words total) Fanpage posts for these upcoming slots:`,
    slotPlanText,
    `Target level: ${levelLabelMap[educationLevel]}`,
    weekNum > 0 ? `Current week: Week ${weekNum}` : 'Flexible year-round K–12 PE',
    `Direct PE SmartPlan 2.0 link (use ONLY in firstCommentCta for tool/trial posts): ${safeLink || 'https://pe-smart-planner.vercel.app/'}`,
    'Return strict JSON array items matching the schema.',
  ].join('\n\n');

  try {
    const response = await aiClient.models.generateContent({
      model: MARKETING_FREE_TIER_TEXT_MODEL,
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            items: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING, description: 'Short crisp title (max 72 chars).' },
                  keywords: { type: Type.ARRAY, items: { type: Type.STRING }, description: '5 to 7 keywords.' },
                  hashtags: { type: Type.ARRAY, items: { type: Type.STRING }, description: '3 to 5 crisp hashtags with #.' },
                  fanpageContent: {
                    type: Type.STRING,
                    description: 'ULTRA-SHORT bilingual post (50–100 words total): English primary on top (25–55 words) + blank line + 🇻🇳 concise Vietnamese below (20–45 words). Experience-first, no long analysis, no raw URL.',
                  },
                  firstCommentCta: { type: Type.STRING, description: 'Short 2-line bilingual first comment (EN + VI).' },
                  groupVariants: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                    description: '3 distinct ultra-short (45–80 words) bilingual variations for teacher groups.',
                  },
                },
                required: ['title', 'keywords', 'hashtags', 'fanpageContent', 'firstCommentCta', 'groupVariants'],
              },
            },
          },
          required: ['items'],
        },
      },
    });

    const rawText = (response.text || '').trim();
    if (!rawText) {
      return res.status(502).json({ success: false, error: 'AI chưa trả về lịch chiến dịch. Vui lòng thử lại.' });
    }
    const parsed = JSON.parse(rawText);
    const rawItems: any[] = Array.isArray(parsed?.items) ? parsed.items : [];
    if (rawItems.length === 0) {
      return res.status(502).json({ success: false, error: 'AI không tạo được danh sách bài viết.' });
    }

    const plannedItems = rawItems.slice(0, count).map((item, idx) => {
      const slot = slots[idx] || slots[slots.length - 1];
      const keywords = Array.isArray(item.keywords)
        ? item.keywords.map((k: unknown) => String(k || '').trim().slice(0, 80)).filter(Boolean).slice(0, 10)
        : [];
      const hashtags = Array.isArray(item.hashtags)
        ? item.hashtags
            .map((h: unknown) => {
              const s = String(h || '').trim().replace(/\s+/g, '');
              if (!s) return '';
              return (s.startsWith('#') ? s : `#${s}`).slice(0, 50);
            })
            .filter(Boolean)
            .slice(0, 5)
        : [];
      const groupVariants = Array.isArray(item.groupVariants)
        ? item.groupVariants.map((v: unknown) => String(v || '').trim().slice(0, 4000)).filter(Boolean).slice(0, 4)
        : [];

      return {
        pillarKey: slot.pillarKey,
        pillarLabel: slot.pillarLabel,
        slotLabel: slot.slotLabel,
        scheduledAtMs: slot.scheduledAtMs,
        title: String(item.title || `${slot.pillarLabel} - Tuần ${weekNum || ''}`).trim().slice(0, 120),
        topic: `[${slot.pillarLabel} · ${slot.slotLabel}] ${String(item.title || '').trim()}`.slice(0, 240),
        educationLevel,
        week: weekNum,
        keywords,
        hashtags,
        fanpageContent: String(item.fanpageContent || '').trim().slice(0, 4000),
        firstCommentCta: String(item.firstCommentCta || '').trim().slice(0, 1000),
        groupVariants,
        attachLink: safeLink || 'https://pe-smart-planner.vercel.app/',
      };
    });

    return res.json({
      success: true,
      items: plannedItems,
    });
  } catch (err: any) {
    const errMsg = String(err?.message || 'Lỗi khi tạo lịch chiến dịch tự động.');
    const status = isQuotaExhaustedError(err) ? 429 : 500;
    return res.status(status).json({
      success: false,
      error: isQuotaExhaustedError(err)
        ? 'Hạn mức AI tạm hết lượt trong phút này. Vui lòng thử lại sau ít phút.'
        : `Không thể lập lịch tự động: ${errMsg.slice(0, 240)}`,
    });
  }
});

app.post('/api/admin/marketing/facebook/verify', async (req: Request, res: Response) => {
  const adminCheck = await verifyAdminMarketingRequest(req);
  if (!adminCheck.ok) {
    return res.status(403).json({ success: false, error: 'Chỉ quản trị viên mới có quyền kiểm tra Fanpage.' });
  }

  const creds = resolveFacebookCredentials(req.body);
  if (!creds.pageAccessToken) {
    return res.status(400).json({
      success: false,
      error: 'Thiếu Page Access Token. Bạn chỉ cần dán mã Token (Page ID sẽ được tự động nhận diện từ Facebook).',
    });
  }

  try {
    const resolved = await resolveLiveFacebookPageContext(creds.pageAccessToken, creds.pageId);
    if (!resolved.ok) {
      return res.status(400).json({
        success: false,
        error: resolved.error,
      });
    }

    return res.json({
      success: true,
      source: creds.source,
      tokenType: resolved.tokenType,
      page: resolved.page,
      discoveredPages: resolved.discoveredPages,
      notice: resolved.notice || '',
    });
  } catch (err: any) {
    return res.status(502).json({
      success: false,
      error: `Không kết nối được tới máy chủ Facebook: ${String(err?.message || 'Lỗi mạng').slice(0, 200)}`,
    });
  }
});

interface MarketingCinematicVideoJob {
  id: string;
  status: 'running' | 'completed' | 'failed';
  createdAt: number;
  completedAt?: number;
  progressLabel: string;
  aspectRatio: '9:16' | '16:9';
  resolution: '720p' | '1080p';
  durationSec: number;
  hasVoiceover: boolean;
  hasBgm: boolean;
  videoBuffer?: Buffer;
  mimeType: string;
  error?: string;
}

const marketingCinematicVideoJobs = new Map<string, MarketingCinematicVideoJob>();

function cleanupExpiredMarketingCinematicJobs() {
  const now = Date.now();
  for (const [id, job] of marketingCinematicVideoJobs.entries()) {
    if (now - job.createdAt > 45 * 60 * 1000) {
      marketingCinematicVideoJobs.delete(id);
    }
  }
}

async function normalizeVideoBufferForFacebookMp4(
  inputBuffer: Buffer,
  sourceMime: string
): Promise<{ buffer: Buffer; mimeType: 'video/mp4' | 'video/webm' }> {
  const stamp = `${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
  const inExt = sourceMime.includes('webm') ? 'webm' : 'mp4';
  const inFile = path.join(os.tmpdir(), `fb_vid_in_${stamp}.${inExt}`);
  const outFile = path.join(os.tmpdir(), `fb_vid_out_${stamp}.mp4`);
  try {
    await fs.promises.writeFile(inFile, inputBuffer);
    await new Promise<void>((resolve, reject) => {
      execFile(
        'ffmpeg',
        [
          '-y',
          '-i',
          inFile,
          '-c:v',
          'libx264',
          '-preset',
          'veryfast',
          '-crf',
          '23',
          '-pix_fmt',
          'yuv420p',
          '-c:a',
          'aac',
          '-b:a',
          '128k',
          '-ar',
          '44100',
          '-movflags',
          '+faststart',
          outFile,
        ],
        { timeout: 60000, maxBuffer: 8 * 1024 * 1024 },
        (err) => {
          if (err) reject(err);
          else resolve();
        }
      );
    });
    const outBuf = await fs.promises.readFile(outFile);
    if (outBuf.byteLength > 1000) {
      return { buffer: outBuf, mimeType: 'video/mp4' };
    }
  } catch (err: any) {
    console.warn('[marketing/fb-video-normalize] ffmpeg fallback to original buffer:', err?.message || err);
  } finally {
    fs.promises.unlink(inFile).catch(() => {});
    fs.promises.unlink(outFile).catch(() => {});
  }
  return {
    buffer: inputBuffer,
    mimeType: sourceMime.includes('mp4') ? 'video/mp4' : 'video/webm',
  };
}

// Admin-only: AI Cinema Director — writes a cohesive 15-second continuous storytelling script with smooth camera movement
app.post('/api/admin/marketing/analyze-cinematic-video', async (req: Request, res: Response) => {
  const adminCheck = await verifyAdminMarketingRequest(req);
  if (!adminCheck.ok) {
    return res.status(403).json({ success: false, error: 'Chỉ quản trị viên mới có quyền tạo kịch bản phim AI.' });
  }
  if (!aiClient) {
    return res.status(503).json({
      success: false,
      error: 'Chưa có GEMINI_API_KEY trên máy chủ. Vui lòng kiểm tra mục Settings > Secrets.',
    });
  }

  const fanpageContent = String(req.body?.fanpageContent || '').trim().slice(0, 8000);
  const title = String(req.body?.title || '').trim().slice(0, 200);
  const topic = String(req.body?.topic || '').trim().slice(0, 300);
  const goal = String(req.body?.goal || '').trim().slice(0, 80);
  const educationLevel = String(req.body?.educationLevel || 'primary').trim().slice(0, 30);
  const aspectRatio: '9:16' | '16:9' = req.body?.aspectRatio === '16:9' ? '16:9' : '9:16';
  const durationSec = [10, 12, 15].includes(Number(req.body?.durationSec)) ? Number(req.body?.durationSec) : 15;

  if (!fanpageContent && !title && !topic) {
    return res.status(400).json({
      success: false,
      error: 'Hãy tạo hoặc nhập nội dung bài viết trước khi AI đạo diễn kịch bản phim điện ảnh.',
    });
  }

  const systemInstruction = [
    'Bạn là Đạo diễn Phim Ngắn Điện Ảnh & Chuyên gia Truyền thông Giáo dục Việt Nam (chuyên về Facebook Reels / TikTok cho cộng đồng Giáo viên GDTC).',
    `Nhiệm vụ: Chuyển thể bài viết sau thành MỘT KỊCH BẢN PHIM NGẮN ĐIỆN ẢNH LIỀN MẠCH DÀI ĐÚNG ${durationSec} GIÂY (tỷ lệ ${aspectRatio}) có câu chuyện cảm xúc rõ ràng (Mở đầu chạm cảm xúc → Chuyển biến/Hành động → Kết thúc tươi sáng), chuyển động máy quay steadicam/dolly mượt mà — TUYỆT ĐỐI KHÔNG phải các tấm ảnh ghép rời rạc.`,
    'Quy tắc bắt buộc:',
    '1. storyTitle: Tên câu chuyện ngắn gọn, giàu sức hút bằng tiếng Việt (<= 70 ký tự).',
    '2. directorConcept: 1–2 câu tiếng Việt giải thích ý đồ đạo diễn, ánh sáng, nhịp cảm xúc và chuyển động máy quay.',
    '3. cameraMovement: Mô tả tiếng Việt về cú máy liên tục mượt mà (VD: steadicam đẩy chậm, tracking song song, dolly xoay mở rộng khung hình...).',
    `4. beats: Đúng 3 nhịp thời gian liên tiếp phủ đủ ${durationSec}s (ví dụ 0s–5s, 5s–10s, 10s–15s), mỗi nhịp có timeRange, visualAction (mô tả cảnh hành động sống động bằng tiếng Việt), và cameraMove (chuyển động máy quay mượt mà).`,
    `5. cinematicPromptEn: MỘT ĐOẠN PROMPT TIẾNG ANH CHẤT LƯỢNG ĐIỆN ẢNH (120–185 từ) dành riêng cho mô hình sinh video Gemini Omni Flash ${durationSec}s:`,
    '   - Mô tả câu chuyện hành động sống động có nhân vật thật (Vietnamese Physical Education teacher & Vietnamese students in neat school PE uniforms, authentic Vietnamese public school courtyard with trees, warm golden-hour sunlight, or cozy Vietnamese teacher home desk).',
    '   - Ghi rõ chuyển động máy quay mượt mà liên tục (smooth cinematic gimbal/steadicam tracking shot, gentle dolly-in and graceful continuous camera glide, natural 24fps filmic motion blur, shallow depth of field, 35mm cinema lens).',
    '   - Nhấn mạnh: ONE cohesive cinematic narrative film with smooth organic transitions, natural human facial expressions and real physical movement, ZERO slideshow still frames, ZERO split screens, ZERO on-screen text, ZERO captions, ZERO logos or watermarks, silent natural ambient sound (no speech).',
    `6. voiceoverScriptVi: Lời bình tiếng Việt truyền cảm, tự nhiên như người đồng nghiệp tâm sự (${durationSec <= 10 ? '24–32 từ' : durationSec <= 12 ? '30–38 từ' : '36–48 từ'}) đọc vừa khít trong ${durationSec} giây — không dùng dấu ngoặc, không markdown, không emoji, chỉ nhắc PE SmartPlan 2.0 nếu bài viết gốc nhắc đến.`,
    '7. recommendedVoice: "female" hoặc "male"; recommendedMusicMood: "upbeat_primary" (ấm áp tươi sáng) hoặc "energetic_sport" (năng động thể thao).',
  ].join('\n');

  const prompt = [
    `Tiêu đề bài viết: ${title || '(chưa đặt)'}`,
    `Chủ đề: ${topic || '(chưa đặt)'}`,
    `Mục tiêu: ${goal || '(tự nhận diện)'}`,
    `Cấp học: ${educationLevel} · Tỷ lệ khung hình: ${aspectRatio} · Độ dài phim: ${durationSec} giây`,
    '--- BÀI VIẾT GỐC ---',
    fanpageContent || title || topic,
    '--- HẾT BÀI VIẾT ---',
    'Hãy trả về JSON kịch bản phim ngắn điện ảnh liền mạch đúng theo schema.',
  ].join('\n');

  try {
    const response = await aiClient.models.generateContent({
      model: MARKETING_FREE_TIER_TEXT_MODEL,
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            storyTitle: { type: Type.STRING },
            directorConcept: { type: Type.STRING },
            cameraMovement: { type: Type.STRING },
            beats: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  timeRange: { type: Type.STRING },
                  visualAction: { type: Type.STRING },
                  cameraMove: { type: Type.STRING },
                },
                required: ['timeRange', 'visualAction', 'cameraMove'],
              },
            },
            cinematicPromptEn: { type: Type.STRING },
            voiceoverScriptVi: { type: Type.STRING },
            recommendedVoice: { type: Type.STRING },
            recommendedMusicMood: { type: Type.STRING },
          },
          required: [
            'storyTitle',
            'directorConcept',
            'cameraMovement',
            'beats',
            'cinematicPromptEn',
            'voiceoverScriptVi',
            'recommendedVoice',
            'recommendedMusicMood',
          ],
        },
      },
    });

    const parsed = JSON.parse((response.text || '{}').trim());
    const beats = Array.isArray(parsed?.beats)
      ? parsed.beats.slice(0, 4).map((b: any, idx: number) => ({
          timeRange: String(b?.timeRange || `${idx * 5}s–${(idx + 1) * 5}s`).trim(),
          visualAction: String(b?.visualAction || '').trim(),
          cameraMove: String(b?.cameraMove || 'Steadicam mượt mà').trim(),
        }))
      : [];

    const recommendedVoice: 'female' | 'male' = parsed?.recommendedVoice === 'male' ? 'male' : 'female';
    const recommendedMusicMood: 'upbeat_primary' | 'energetic_sport' | 'none' =
      parsed?.recommendedMusicMood === 'energetic_sport'
        ? 'energetic_sport'
        : parsed?.recommendedMusicMood === 'none'
          ? 'none'
          : 'upbeat_primary';

    return res.json({
      success: true,
      result: {
        storyTitle: String(parsed?.storyTitle || title || 'Câu chuyện sân tập GDTC').trim().slice(0, 100),
        directorConcept: String(parsed?.directorConcept || '').trim().slice(0, 400),
        cameraMovement: String(parsed?.cameraMovement || '').trim().slice(0, 300),
        beats:
          beats.length >= 2
            ? beats
            : [
                { timeRange: '0s–5s', visualAction: 'Mở đầu khung cảnh sân trường nắng sớm đầy sức sống.', cameraMove: 'Steadicam đẩy chậm' },
                { timeRange: '5s–10s', visualAction: 'Thầy cô hướng dẫn học sinh vận động sôi nổi, nụ cười rạng rỡ.', cameraMove: 'Tracking ngang mượt' },
                { timeRange: '10s–15s', visualAction: 'Khoảnh khắc đồng đội vui vẻ kết thúc tiết học đầy năng lượng.', cameraMove: 'Kéo lùi góc rộng điện ảnh' },
              ],
        cinematicPromptEn: String(parsed?.cinematicPromptEn || '').trim().slice(0, 2200),
        voiceoverScriptVi: String(parsed?.voiceoverScriptVi || '').trim().slice(0, 800),
        recommendedVoice,
        recommendedMusicMood,
        durationSec,
      },
    });
  } catch (err: any) {
    const formatted = formatGeminiErrorForClient(err);
    return res.status(formatted.status).json({ success: false, error: formatted.message });
  }
});

// Admin-only: Generate Real 10s–15s Continuous Cinematic AI Video (gemini-omni-1.2-flash + Vietnamese Voiceover + BGM + H.264 MP4)
app.post('/api/admin/marketing/generate-cinematic-video', async (req: Request, res: Response) => {
  const adminCheck = await verifyAdminMarketingRequest(req);
  if (!adminCheck.ok) {
    return res.status(403).json({ success: false, error: 'Chỉ quản trị viên mới có quyền tạo phim AI.' });
  }

  const videoCtx = getHocLieuVideoAiClient();
  if (!videoCtx) {
    return res.status(503).json({
      success: false,
      error: 'Chưa cấu hình GEMINI_API_KEY trên máy chủ để dựng phim AI điện ảnh.',
    });
  }

  const cinematicPromptEn = String(req.body?.cinematicPromptEn || '').trim().slice(0, 2400);
  if (!cinematicPromptEn) {
    return res.status(400).json({
      success: false,
      error: 'Vui lòng bấm "AI Viết Kịch Bản Điện Ảnh 15s" hoặc nhập mô tả cảnh quay trước khi tạo phim.',
    });
  }

  const aspectRatio: '9:16' | '16:9' = req.body?.aspectRatio === '16:9' ? '16:9' : '9:16';
  const resolution: '720p' | '1080p' = req.body?.resolution === '1080p' ? '1080p' : '720p';
  const durationNum = [10, 12, 15].includes(Number(req.body?.durationSec)) ? Number(req.body?.durationSec) : 15;
  const durationToken = `${durationNum}s`;
  const voiceGender: TeacherVoiceGender =
    req.body?.teacherVoice === 'male'
      ? 'male'
      : req.body?.teacherVoice === 'none'
        ? 'none'
        : 'female';
  const bgmMood: PeBgmMood =
    req.body?.bgmMood === 'energetic_sport'
      ? 'energetic_sport'
      : req.body?.bgmMood === 'none'
        ? 'none'
        : 'upbeat_primary';
  const voiceoverScriptVi = String(req.body?.voiceoverScriptVi || '').trim().slice(0, 900);
  const educationLevel = String(req.body?.educationLevel || 'primary').trim().slice(0, 30);

  cleanupExpiredMarketingCinematicJobs();
  const jobId = `mktvid_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
  const job: MarketingCinematicVideoJob = {
    id: jobId,
    status: 'running',
    createdAt: Date.now(),
    progressLabel: `Đang quay phim AI điện ảnh ${durationNum}s (${resolution} · ${aspectRatio}) với chuyển động máy quay mượt mà...`,
    aspectRatio,
    resolution,
    durationSec: durationNum,
    hasVoiceover: false,
    hasBgm: false,
    mimeType: 'video/mp4',
  };
  marketingCinematicVideoJobs.set(jobId, job);

  const enhancedPrompt = [
    cinematicPromptEn,
    'CINEMATOGRAPHY QUALITY MANDATES: Authentic real-life cinematic live-action film shot on 35mm cinema camera, smooth continuous steadicam/gimbal camera movement, natural 24fps filmic motion blur, realistic Vietnamese people and authentic Vietnamese school environment, warm cinematic color grading. STRICTLY ZERO slideshow still frames, ZERO abrupt photo cuts, ZERO embedded text/subtitles/watermarks inside the video frame, silent natural ambient sound (no AI speech or music).',
  ].join('\n\n');

  (async () => {
    try {
      const interaction = await createOmniVideoInteractionWithRetry(
        videoCtx.client,
        {
          model: 'gemini-omni-1.2-flash',
          input: enhancedPrompt,
          background: false,
          store: true,
          stream: false,
          response_format: {
            type: 'video',
            aspect_ratio: aspectRatio,
            duration: durationToken,
            resolution,
          },
        },
        (label) => {
          job.progressLabel = label;
        },
        `Đang hoàn thiện cảnh quay điện ảnh ${durationNum}s (${resolution})...`
      );

      job.progressLabel = 'Đang tải luồng phim gốc chất lượng cao...';
      const rawMedia = await downloadOmniVideoBuffer(interaction, videoCtx.apiKey);
      let finalBuffer = rawMedia.buffer;
      let finalDuration = await probeBufferDurationSec(rawMedia.buffer, durationNum);

      if (voiceGender !== 'none' || bgmMood !== 'none') {
        job.progressLabel = 'Đang lồng giọng bình tiếng Việt & hòa âm nhạc nền điện ảnh...';
        const mastered = await masterHocLieuVideoWithFfmpeg({
          clips: [
            {
              buffer: rawMedia.buffer,
              teacherScript: voiceGender !== 'none' ? voiceoverScriptVi : '',
              customAudio: null,
            },
          ],
          resolution,
          aspectRatio,
          teacherVoice: voiceGender,
          bgmMood,
          educationLevel,
          applyWatermark: false,
          watermarkPath: null,
          v1betaClient: videoCtx.client,
          defaultClient: aiClient,
          onProgress: (label) => {
            job.progressLabel = label;
          },
        });
        finalBuffer = mastered.buffer;
        finalDuration = mastered.durationSec || finalDuration;
        job.hasVoiceover = mastered.hasVoiceover;
        job.hasBgm = mastered.hasBgm;
      } else {
        job.progressLabel = 'Đang tối ưu định dạng MP4 chuẩn Facebook Reels...';
        const norm = await normalizeVideoBufferForFacebookMp4(rawMedia.buffer, rawMedia.mimeType || 'video/mp4');
        finalBuffer = norm.buffer;
      }

      job.videoBuffer = finalBuffer;
      job.mimeType = 'video/mp4';
      job.durationSec = Number(finalDuration.toFixed(1));
      job.status = 'completed';
      job.completedAt = Date.now();
      job.progressLabel = `Đã hoàn tất phim điện ảnh ${job.durationSec}s chuẩn Facebook Reels!`;
    } catch (err: any) {
      const formatted = formatGeminiErrorForClient(err);
      console.error(`[marketing/generate-cinematic-video:${jobId}] error:`, err?.message || err);
      job.status = 'failed';
      job.error = formatted.message || 'Không thể dựng phim AI điện ảnh lúc này.';
      job.completedAt = Date.now();
    }
  })();

  return res.status(202).json({
    success: true,
    jobId,
    status: 'running',
    durationSec: durationNum,
    resolution,
  });
});

app.get('/api/admin/marketing/video-job/:jobId', async (req: Request, res: Response) => {
  const adminCheck = await verifyAdminMarketingRequest(req);
  if (!adminCheck.ok) {
    return res.status(403).json({ success: false, error: 'Không có quyền truy cập tác vụ phim AI.' });
  }
  cleanupExpiredMarketingCinematicJobs();
  const job = marketingCinematicVideoJobs.get(String(req.params.jobId || ''));
  if (!job) {
    return res.status(404).json({ success: false, error: 'Không tìm thấy tác vụ phim AI hoặc phiên đã hết hạn.' });
  }
  const elapsedSec = Math.max(1, Math.round(((job.completedAt || Date.now()) - job.createdAt) / 1000));
  if (job.status === 'completed') {
    return res.json({
      success: true,
      status: 'completed',
      jobId: job.id,
      elapsedSec,
      durationSec: job.durationSec,
      resolution: job.resolution,
      aspectRatio: job.aspectRatio,
      sizeBytes: job.videoBuffer?.byteLength || 0,
      hasVoiceover: job.hasVoiceover,
      hasBgm: job.hasBgm,
      progressLabel: job.progressLabel,
      videoUrl: `/api/admin/marketing/video-file/${job.id}`,
    });
  }
  if (job.status === 'failed') {
    return res.json({
      success: false,
      status: 'failed',
      jobId: job.id,
      elapsedSec,
      error: job.error || 'Tạo phim AI thất bại.',
    });
  }
  return res.json({
    success: true,
    status: 'running',
    jobId: job.id,
    elapsedSec,
    progressLabel: job.progressLabel,
  });
});

app.get('/api/admin/marketing/video-file/:jobId', (req: Request, res: Response) => {
  cleanupExpiredMarketingCinematicJobs();
  const job = marketingCinematicVideoJobs.get(String(req.params.jobId || ''));
  if (!job || job.status !== 'completed' || !job.videoBuffer) {
    return res.status(404).json({ error: 'File video AI chưa sẵn sàng hoặc đã hết hạn.' });
  }
  const buf = job.videoBuffer;
  const total = buf.byteLength;
  const range = req.headers.range;
  res.setHeader('Content-Type', 'video/mp4');
  res.setHeader('Accept-Ranges', 'bytes');
  res.setHeader('Cache-Control', 'private, max-age=1800');
  if (range) {
    const match = /bytes=(\d*)-(\d*)/.exec(range);
    if (match) {
      const start = match[1] ? parseInt(match[1], 10) : 0;
      const end = match[2] ? Math.min(total - 1, parseInt(match[2], 10)) : total - 1;
      if (start <= end && start < total) {
        const chunk = buf.subarray(start, end + 1);
        res.status(206);
        res.setHeader('Content-Range', `bytes ${start}-${end}/${total}`);
        res.setHeader('Content-Length', String(chunk.byteLength));
        return res.end(chunk);
      }
    }
  }
  res.setHeader('Content-Length', String(total));
  return res.end(buf);
});

// ============================================================================
// PE SMARTPLAN TUTORIAL MEDIA LIBRARY (Images & Walkthrough Videos + AI Dub)
// ============================================================================
const tutorialDubJobs = new Map<string, TutorialDubJobState & { item?: any }>();

function cleanupExpiredTutorialDubJobs() {
  const now = Date.now();
  for (const [id, job] of tutorialDubJobs.entries()) {
    if (now - job.createdAt > 45 * 60 * 1000) {
      tutorialDubJobs.delete(id);
    }
  }
}

app.get('/api/admin/marketing/tutorial-media', async (req: Request, res: Response) => {
  const adminCheck = await verifyAdminMarketingRequest(req);
  if (!adminCheck.ok) {
    return res.status(403).json({ success: false, error: 'Chỉ quản trị viên mới có quyền truy cập thư viện tư liệu PE SmartPlan.' });
  }
  try {
    const items = await listTutorialMediaItems(__dirname);
    return res.json({ success: true, items });
  } catch (err: any) {
    console.error('[tutorial-media] list error:', err);
    return res.status(500).json({ success: false, error: err?.message || 'Không thể tải danh sách tư liệu.' });
  }
});

app.post(
  '/api/admin/marketing/tutorial-media/upload',
  express.raw({ type: () => true, limit: '100mb' }),
  async (req: Request, res: Response) => {
    const adminCheck = await verifyAdminMarketingRequest(req);
    if (!adminCheck.ok) {
      return res.status(403).json({ success: false, error: 'Chỉ quản trị viên mới có quyền tải tư liệu lên.' });
    }
    try {
      const buf = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
      if (!buf || buf.byteLength < 100) {
        return res.status(400).json({ success: false, error: 'Tệp tải lên rỗng hoặc không hợp lệ.' });
      }
      if (buf.byteLength > 100 * 1024 * 1024) {
        return res.status(400).json({ success: false, error: 'Dung lượng tệp vượt quá giới hạn 100MB.' });
      }
      const decodeHeader = (val: unknown) => {
        const s = String(val || '').trim();
        if (!s) return '';
        try {
          return decodeURIComponent(s);
        } catch {
          return s;
        }
      };
      const originalName = decodeHeader(req.headers['x-file-name'] || req.query.fileName || 'tutorial_media.mp4');
      const mimeType = String(req.headers['content-type'] || req.query.mimeType || 'application/octet-stream').split(';')[0].trim();
      const title = decodeHeader(req.headers['x-title'] || req.query.title || '');
      const description = decodeHeader(req.headers['x-description'] || req.query.description || '');
      const featureCategory = decodeHeader(req.headers['x-category'] || req.query.category || 'tong_quan');

      const item = await saveUploadedTutorialFile({
        rootDir: __dirname,
        buffer: buf,
        originalName,
        mimeType,
        title,
        description,
        featureCategory,
      });
      return res.json({ success: true, item });
    } catch (err: any) {
      console.error('[tutorial-media] upload error:', err);
      return res.status(500).json({ success: false, error: err?.message || 'Tải tệp lên thư viện thất bại.' });
    }
  }
);

app.patch('/api/admin/marketing/tutorial-media/:id', async (req: Request, res: Response) => {
  const adminCheck = await verifyAdminMarketingRequest(req);
  if (!adminCheck.ok) {
    return res.status(403).json({ success: false, error: 'Không có quyền cập nhật tư liệu.' });
  }
  try {
    const id = String(req.params.id || '').trim();
    const patch: Record<string, any> = {};
    if (typeof req.body?.title === 'string') patch.title = req.body.title.trim().slice(0, 180);
    if (typeof req.body?.description === 'string') patch.description = req.body.description.trim().slice(0, 1500);
    if (typeof req.body?.featureCategory === 'string') patch.featureCategory = req.body.featureCategory.trim();
    if (typeof req.body?.fullVoiceoverScriptVi === 'string') {
      patch.fullVoiceoverScriptVi = req.body.fullVoiceoverScriptVi.trim().slice(0, 12000);
    }
    if (typeof req.body?.suggestedFacebookPost === 'string') {
      patch.suggestedFacebookPost = req.body.suggestedFacebookPost.trim().slice(0, 6000);
    }
    if (Array.isArray(req.body?.suggestedHighlights)) {
      patch.suggestedHighlights = req.body.suggestedHighlights.map((s: any) => String(s || '').trim()).filter(Boolean).slice(0, 5);
    }
    if (Array.isArray(req.body?.steps)) {
      patch.steps = req.body.steps.slice(0, 20).map((st: any) => ({
        timeRange: String(st?.timeRange || '').trim().slice(0, 30),
        startSec: Math.max(0, Number(st?.startSec) || 0),
        endSec: Math.max(0, Number(st?.endSec) || 0),
        stepTitle: String(st?.stepTitle || '').trim().slice(0, 180),
        actionDetail: String(st?.actionDetail || '').trim().slice(0, 600),
        narrationVi: String(st?.narrationVi || '').trim().slice(0, 1000),
      }));
    }
    const updated = await updateTutorialMediaItem(__dirname, id, patch);
    if (!updated) {
      return res.status(404).json({ success: false, error: 'Không tìm thấy mục tư liệu cần sửa.' });
    }
    return res.json({ success: true, item: updated });
  } catch (err: any) {
    console.error('[tutorial-media] patch error:', err);
    return res.status(500).json({ success: false, error: err?.message || 'Không thể lưu chỉnh sửa tư liệu.' });
  }
});

app.delete('/api/admin/marketing/tutorial-media/:id', async (req: Request, res: Response) => {
  const adminCheck = await verifyAdminMarketingRequest(req);
  if (!adminCheck.ok) {
    return res.status(403).json({ success: false, error: 'Không có quyền xóa tư liệu.' });
  }
  try {
    const id = String(req.params.id || '').trim();
    const ok = await deleteTutorialMediaItem(__dirname, id);
    if (!ok) {
      return res.status(404).json({ success: false, error: 'Không tìm thấy tư liệu cần xóa.' });
    }
    return res.json({ success: true });
  } catch (err: any) {
    console.error('[tutorial-media] delete error:', err);
    return res.status(500).json({ success: false, error: err?.message || 'Không thể xóa tư liệu.' });
  }
});

app.post('/api/admin/marketing/tutorial-media/:id/analyze', async (req: Request, res: Response) => {
  const adminCheck = await verifyAdminMarketingRequest(req);
  if (!adminCheck.ok) {
    return res.status(403).json({ success: false, error: 'Không có quyền phân tích AI.' });
  }
  if (!aiClient) {
    return res.status(500).json({ success: false, error: 'Chưa cấu hình GEMINI_API_KEY trên máy chủ.' });
  }
  try {
    const id = String(req.params.id || '').trim();
    const items = await listTutorialMediaItems(__dirname);
    const target = items.find((x) => x.id === id);
    if (!target) {
      return res.status(404).json({ success: false, error: 'Không tìm thấy mục tư liệu để phân tích.' });
    }
    const userNote = typeof req.body?.userNote === 'string' ? req.body.userNote.trim().slice(0, 800) : '';
    const updated = await analyzeTutorialMediaWithAI({
      rootDir: __dirname,
      item: target,
      userNote,
      aiClient,
    });
    return res.json({ success: true, item: updated });
  } catch (err: any) {
    console.error('[tutorial-media] analyze error:', err);
    return res.status(500).json({
      success: false,
      error: err?.message || 'Không thể phân tích nội dung hình ảnh/video bằng AI lúc này.',
    });
  }
});

app.post('/api/admin/marketing/tutorial-media/:id/dub-video', async (req: Request, res: Response) => {
  const adminCheck = await verifyAdminMarketingRequest(req);
  if (!adminCheck.ok) {
    return res.status(403).json({ success: false, error: 'Không có quyền ghép âm thanh video.' });
  }
  cleanupExpiredTutorialDubJobs();
  const id = String(req.params.id || '').trim();
  const items = await listTutorialMediaItems(__dirname);
  const target = items.find((x) => x.id === id);
  if (!target) {
    return res.status(404).json({ success: false, error: 'Không tìm thấy video cần lồng tiếng.' });
  }
  if (target.mediaType !== 'video') {
    return res.status(400).json({ success: false, error: 'Tính năng ghép âm thanh chỉ áp dụng cho Video.' });
  }

  const syncMode: 'synced_steps' | 'continuous' =
    req.body?.syncMode === 'continuous' ? 'continuous' : 'synced_steps';
  const voiceGender: 'female' | 'male' | 'custom' | 'none' =
    req.body?.voiceGender === 'male'
      ? 'male'
      : req.body?.voiceGender === 'custom'
        ? 'custom'
        : req.body?.voiceGender === 'none'
          ? 'none'
          : 'female';
  const bgmMood: PeBgmMood =
    req.body?.bgmMood === 'featured_remix'
      ? 'featured_remix'
      : req.body?.bgmMood === 'custom_file'
        ? 'custom_file'
        : req.body?.bgmMood === 'energetic_sport'
          ? 'energetic_sport'
          : req.body?.bgmMood === 'none'
            ? 'none'
            : 'upbeat_primary';
  const customBgmDataUrl =
    typeof req.body?.customBgmDataUrl === 'string' ? req.body.customBgmDataUrl.trim() : undefined;
  const bgmVolume = Math.max(0.05, Math.min(0.75, Number(req.body?.bgmVolume) || 0.16));
  const keepOriginalAudio = Boolean(req.body?.keepOriginalAudio);
  const voiceoverScriptVi = String(req.body?.voiceoverScriptVi || target.fullVoiceoverScriptVi || '').trim();
  const steps: TutorialOperationStep[] = Array.isArray(req.body?.steps)
    ? req.body.steps
    : Array.isArray(target.steps)
      ? target.steps
      : [];
  const customAudioDataUrl =
    typeof req.body?.customAudioDataUrl === 'string' ? req.body.customAudioDataUrl.trim() : undefined;

  if ((voiceGender === 'female' || voiceGender === 'male') && !voiceoverScriptVi && steps.length === 0) {
    return res.status(400).json({
      success: false,
      error: 'Vui lòng bấm "AI Phân Tích Video" hoặc nhập lời thuyết minh trước khi lồng tiếng.',
    });
  }
  if (voiceGender === 'custom' && !customAudioDataUrl) {
    return res.status(400).json({
      success: false,
      error: 'Vui lòng tải file âm thanh hoặc ghi âm giọng đọc trước khi ghép vào video.',
    });
  }
  if ((voiceGender === 'female' || voiceGender === 'male') && !ttsAi && !aiClient) {
    return res.status(500).json({
      success: false,
      error: 'Chưa cấu hình GEMINI_API_KEY để tổng hợp giọng đọc AI.',
    });
  }

  const jobId = `tutdub_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
  const jobState: TutorialDubJobState & { item?: any } = {
    jobId,
    itemId: target.id,
    status: 'running',
    progressPct: 5,
    progressLabel: 'Đang khởi tạo tiến trình tạo giọng đọc & ghép âm thanh...',
    createdAt: Date.now(),
  };
  tutorialDubJobs.set(jobId, jobState);

  // Run dubbing asynchronously so long 2–3 min videos never hit HTTP request timeout
  (async () => {
    try {
      const result = await dubTutorialVideoWithAudio({
        rootDir: __dirname,
        item: target,
        voiceoverScriptVi,
        steps,
        syncMode,
        voiceGender,
        customAudioDataUrl,
        bgmMood,
        customBgmDataUrl,
        bgmVolume,
        keepOriginalAudio,
        v1betaClient: ttsAi,
        defaultClient: aiClient,
        onProgress: (pct, label) => {
          jobState.progressPct = Math.max(0, Math.min(99, Math.round(pct)));
          jobState.progressLabel = label;
        },
      });
      jobState.status = 'completed';
      jobState.progressPct = 100;
      jobState.progressLabel = 'Hoàn tất lồng tiếng & xuất Video MP4 chuẩn Facebook!';
      jobState.dubbedVideoUrl = result.dubbedVideoUrl;
      jobState.durationSec = result.durationSec;
      jobState.sizeBytes = result.sizeBytes;
      jobState.hasVoiceover = result.hasVoiceover;
      jobState.hasBgm = result.hasBgm;
      jobState.item = result.item;
      jobState.completedAt = Date.now();
    } catch (err: any) {
      console.error(`[tutorial-media] dub job ${jobId} failed:`, err);
      jobState.status = 'failed';
      jobState.error = err?.message || 'Ghép âm thanh vào video thất bại.';
      jobState.completedAt = Date.now();
    }
  })();

  return res.status(202).json({
    success: true,
    jobId,
    status: 'running',
  });
});

app.get('/api/admin/marketing/tutorial-media/dub-job/:jobId', async (req: Request, res: Response) => {
  const adminCheck = await verifyAdminMarketingRequest(req);
  if (!adminCheck.ok) {
    return res.status(403).json({ success: false, error: 'Không có quyền kiểm tra tiến độ lồng tiếng.' });
  }
  cleanupExpiredTutorialDubJobs();
  const job = tutorialDubJobs.get(String(req.params.jobId || ''));
  if (!job) {
    return res.status(404).json({ success: false, error: 'Không tìm thấy tiến trình lồng tiếng hoặc phiên đã hết hạn.' });
  }
  return res.json({
    success: job.status !== 'failed',
    ...job,
  });
});

app.post('/api/admin/marketing/facebook/publish', async (req: Request, res: Response) => {
  const adminCheck = await verifyAdminMarketingRequest(req);
  if (!adminCheck.ok) {
    return res.status(403).json({ success: false, error: 'Chỉ quản trị viên mới có quyền đăng bài lên Fanpage.' });
  }

  const creds = resolveFacebookCredentials(req.body);
  if (!creds.pageAccessToken) {
    return res.status(400).json({
      success: false,
      error: 'Chưa có Page Access Token của Fanpage. Vui lòng thiết lập ở tab Kết nối Fanpage trước.',
    });
  }

  const message = String(req.body?.message || '').trim();
  if (!message || message.length > 7800) {
    return res.status(400).json({
      success: false,
      error: 'Nội dung bài đăng không hợp lệ (cần từ 1 đến 7.800 ký tự).',
    });
  }

  const includeLinkInPost = Boolean(req.body?.includeLinkInPost);
  const safeLink = includeLinkInPost ? parseSafePublicHttpsUrl(req.body?.link) : '';
  if (includeLinkInPost && safeLink === null) {
    return res.status(400).json({
      success: false,
      error: 'Đường dẫn đính kèm không hợp lệ (chỉ chấp nhận URL https:// công khai).',
    });
  }

  const firstComment = String(req.body?.firstComment || '').trim().slice(0, 2000);
  const videoTitle = String(req.body?.videoTitle || '').trim().slice(0, 160);
  const marketingVideoJobId = typeof req.body?.marketingVideoJobId === 'string' ? req.body.marketingVideoJobId.trim() : '';
  const tutorialVideoUrl = typeof req.body?.tutorialVideoUrl === 'string' ? req.body.tutorialVideoUrl.trim() : '';
  const rawVideoDataUrl = typeof req.body?.videoBase64 === 'string' ? req.body.videoBase64.trim() : '';
  let videoBuffer: Buffer | null = null;
  let videoMimeType: 'video/mp4' | 'video/webm' = 'video/mp4';

  if (marketingVideoJobId) {
    cleanupExpiredMarketingCinematicJobs();
    const job = marketingCinematicVideoJobs.get(marketingVideoJobId);
    if (!job || job.status !== 'completed' || !job.videoBuffer) {
      return res.status(404).json({
        success: false,
        error: 'Phim AI 15s đã hết phiên lưu tạm trên máy chủ. Vui lòng bấm tạo lại phim trước khi đăng.',
      });
    }
    videoBuffer = job.videoBuffer;
    videoMimeType = 'video/mp4';
  } else if (tutorialVideoUrl) {
    const absTutorialPath = resolveSafeTutorialMediaPath(__dirname, tutorialVideoUrl);
    if (!absTutorialPath) {
      return res.status(404).json({
        success: false,
        error: 'Không tìm thấy tệp Video hướng dẫn PE SmartPlan trên máy chủ.',
      });
    }
    const stat = fs.statSync(absTutorialPath);
    if (stat.size < 1000 || stat.size > 95 * 1024 * 1024) {
      return res.status(400).json({
        success: false,
        error: 'Video hướng dẫn có dung lượng không hợp lệ (tối đa 95MB để đăng trực tiếp Fanpage).',
      });
    }
    const fileBuf = fs.readFileSync(absTutorialPath);
    const ext = path.extname(absTutorialPath).toLowerCase();
    if (ext === '.mp4') {
      videoBuffer = fileBuf;
      videoMimeType = 'video/mp4';
    } else {
      const normalized = await normalizeVideoBufferForFacebookMp4(
        fileBuf,
        ext === '.webm' ? 'video/webm' : 'video/quicktime'
      );
      videoBuffer = normalized.buffer;
      videoMimeType = normalized.mimeType;
    }
  } else if (rawVideoDataUrl) {
    // Robust data-URL parser that cleanly handles MediaRecorder codecs with commas (e.g. data:video/mp4;codecs=avc1.42E01E,mp4a.40.2;base64,...)
    const base64Marker = ';base64,';
    const markerIdx = rawVideoDataUrl.indexOf(base64Marker);
    const headerPart = markerIdx > 0 ? rawVideoDataUrl.slice(0, markerIdx).toLowerCase() : '';
    const mimeMatch = headerPart.match(/^data:(video\/(?:mp4|webm|quicktime|x-matroska))(?:;.*)?$/);
    if (!mimeMatch || markerIdx < 0) {
      return res.status(400).json({
        success: false,
        error: 'Video đính kèm không đúng định dạng (chỉ hỗ trợ MP4 hoặc WebM).',
      });
    }
    const rawMime = mimeMatch[1];
    const b64Clean = rawVideoDataUrl.slice(markerIdx + base64Marker.length).replace(/\s+/g, '');
    if (!/^[A-Za-z0-9+/=]+$/.test(b64Clean)) {
      return res.status(400).json({
        success: false,
        error: 'Dữ liệu Video đính kèm không hợp lệ.',
      });
    }
    if (b64Clean.length > 34_000_000) {
      return res.status(400).json({
        success: false,
        error: 'Dung lượng Video vượt quá giới hạn tải lên trực tiếp (tối đa 24MB). Vui lòng tải file Video về máy để đăng thủ công.',
      });
    }
    const decodedBuf = Buffer.from(b64Clean, 'base64');
    if (decodedBuf.byteLength < 1000 || decodedBuf.byteLength > 24 * 1024 * 1024) {
      return res.status(400).json({
        success: false,
        error: 'File Video không hợp lệ hoặc vượt quá 24MB.',
      });
    }
    // Remux/transcode browser-recorded WebM or fragmented MP4 into clean H.264/AAC faststart MP4 for Facebook Graph API
    const normalized = await normalizeVideoBufferForFacebookMp4(decodedBuf, rawMime);
    videoBuffer = normalized.buffer;
    videoMimeType = normalized.mimeType;
  }

  const rawImageDataUrl = !videoBuffer && typeof req.body?.imageBase64 === 'string' ? req.body.imageBase64.trim() : '';
  let photoBuffer: Buffer | null = null;
  let photoMimeType: 'image/png' | 'image/jpeg' = 'image/png';

  if (rawImageDataUrl) {
    const imgMatch = rawImageDataUrl.match(/^data:(image\/(?:png|jpeg|jpg));base64,([A-Za-z0-9+/=\s]+)$/);
    if (!imgMatch) {
      return res.status(400).json({
        success: false,
        error: 'Ảnh Poster đính kèm không đúng định dạng (chỉ hỗ trợ PNG hoặc JPG).',
      });
    }
    photoMimeType = imgMatch[1] === 'image/png' ? 'image/png' : 'image/jpeg';
    const b64Clean = imgMatch[2].replace(/\s+/g, '');
    if (b64Clean.length > 8_500_000) {
      return res.status(400).json({
        success: false,
        error: 'Dung lượng ảnh Poster quá lớn (tối đa 6MB).',
      });
    }
    photoBuffer = Buffer.from(b64Clean, 'base64');
    if (photoBuffer.byteLength < 100 || photoBuffer.byteLength > 6 * 1024 * 1024) {
      return res.status(400).json({
        success: false,
        error: 'Ảnh Poster không hợp lệ hoặc vượt quá giới hạn 6MB.',
      });
    }
  }

  const scheduledMsRaw = Number(req.body?.scheduledAtMs || 0);
  const isScheduled = Number.isFinite(scheduledMsRaw) && scheduledMsRaw > 0;
  let scheduledPublishTimeSec = 0;

  if (isScheduled) {
    scheduledPublishTimeSec = Math.floor(scheduledMsRaw / 1000);
    const nowSec = Math.floor(Date.now() / 1000);
    const minSec = nowSec + 11 * 60; // Facebook requires at least 10 minutes ahead
    const maxSec = nowSec + 29 * 24 * 60 * 60; // Safe within 30 days native limit
    if (scheduledPublishTimeSec < minSec || scheduledPublishTimeSec > maxSec) {
      return res.status(400).json({
        success: false,
        error: 'Facebook yêu cầu giờ hẹn đăng tự động phải cách hiện tại tối thiểu 11 phút và tối đa 29 ngày.',
      });
    }
  }

  try {
    const resolved = await resolveLiveFacebookPageContext(creds.pageAccessToken, creds.pageId);
    if (!resolved.ok) {
      return res.status(400).json({
        success: false,
        error: resolved.error,
      });
    }

    let fbRes: globalThis.Response;
    if (videoBuffer) {
      const formData = new FormData();
      const blob = new Blob([new Uint8Array(videoBuffer)], { type: videoMimeType });
      formData.append(
        'source',
        blob,
        videoMimeType === 'video/mp4' ? 'pe-smartplan-reels.mp4' : 'pe-smartplan-reels.webm'
      );
      formData.append('description', safeLink ? `${message}\n\n${safeLink}` : message);
      if (videoTitle) {
        formData.append('title', videoTitle);
      }
      if (isScheduled) {
        formData.append('published', 'false');
        formData.append('scheduled_publish_time', String(scheduledPublishTimeSec));
        formData.append('unpublished_content_type', 'SCHEDULED');
      } else {
        formData.append('published', 'true');
      }

      fbRes = await fetch(`https://graph-video.facebook.com/v22.0/${resolved.effectivePageId}/videos`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resolved.effectivePageToken}`,
        },
        body: formData,
      });
    } else if (photoBuffer) {
      const formData = new FormData();
      const blob = new Blob([new Uint8Array(photoBuffer)], { type: photoMimeType });
      formData.append('source', blob, photoMimeType === 'image/png' ? 'pe-smartplan-poster.png' : 'pe-smartplan-poster.jpg');
      formData.append('caption', safeLink ? `${message}\n\n${safeLink}` : message);
      if (isScheduled) {
        formData.append('published', 'false');
        formData.append('scheduled_publish_time', String(scheduledPublishTimeSec));
        formData.append('unpublished_content_type', 'SCHEDULED');
      } else {
        formData.append('published', 'true');
      }

      fbRes = await fetch(`https://graph.facebook.com/v22.0/${resolved.effectivePageId}/photos`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resolved.effectivePageToken}`,
        },
        body: formData,
      });
    } else {
      const form = new URLSearchParams();
      form.set('message', message);
      if (safeLink) {
        form.set('link', safeLink);
      }
      if (isScheduled) {
        form.set('published', 'false');
        form.set('scheduled_publish_time', String(scheduledPublishTimeSec));
        form.set('unpublished_content_type', 'SCHEDULED');
      }

      fbRes = await fetch(`https://graph.facebook.com/v22.0/${resolved.effectivePageId}/feed`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resolved.effectivePageToken}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: form.toString(),
      });
    }

    const fbData: any = await fbRes.json().catch(() => ({}));
    const rawPostId = String(fbData?.post_id || fbData?.id || '').trim();
    if (!fbRes.ok || fbData?.error || !rawPostId) {
      const fbErr = fbData?.error?.message || `Facebook trả về mã lỗi ${fbRes.status}`;
      return res.status(400).json({
        success: false,
        error: `Facebook từ chối đăng bài: ${String(fbErr).slice(0, 280)}`,
      });
    }

    const fbPostId = rawPostId;
    let firstCommentPosted = false;
    let firstCommentId = '';
    let firstCommentError = '';

    // Automatically add First Comment (containing app link) right after immediate publish to preserve reach
    if (!isScheduled && firstComment && /^[0-9_]+$/.test(fbPostId)) {
      try {
        const cForm = new URLSearchParams();
        cForm.set('message', firstComment);
        const cRes = await fetch(`https://graph.facebook.com/v22.0/${fbPostId}/comments`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${resolved.effectivePageToken}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: cForm.toString(),
        });
        const cData: any = await cRes.json().catch(() => ({}));
        if (cRes.ok && cData?.id) {
          firstCommentPosted = true;
          firstCommentId = String(cData.id);
        } else {
          firstCommentError = String(cData?.error?.message || 'Chưa tự động thêm được bình luận đầu tiên.').slice(0, 200);
        }
      } catch (cErr: any) {
        firstCommentError = String(cErr?.message || 'Lỗi mạng khi gửi bình luận đầu tiên.').slice(0, 200);
      }
    }

    return res.json({
      success: true,
      fbPostId,
      hasPhoto: Boolean(photoBuffer),
      hasVideo: Boolean(videoBuffer),
      mode: isScheduled ? 'fb_scheduled' : 'immediate',
      scheduledAtMs: isScheduled ? scheduledPublishTimeSec * 1000 : 0,
      firstCommentPosted,
      firstCommentId,
      firstCommentError,
    });
  } catch (err: any) {
    return res.status(502).json({
      success: false,
      error: `Không thể gửi bài tới Facebook Graph API: ${String(err?.message || 'Lỗi mạng').slice(0, 200)}`,
    });
  }
});

app.post('/api/admin/marketing/generate-comments', async (req: Request, res: Response) => {
  const adminCheck = await verifyAdminMarketingRequest(req);
  if (!adminCheck.ok) {
    return res.status(403).json({ success: false, error: 'Chỉ quản trị viên mới có quyền tạo bộ bình luận tương tác.' });
  }
  if (!aiClient) {
    return res.status(503).json({
      success: false,
      error: 'Chưa có GEMINI_API_KEY trên máy chủ.',
    });
  }

  const title = String(req.body?.title || '').trim().slice(0, 200);
  const fanpageContent = String(req.body?.fanpageContent || '').trim().slice(0, 4500);
  const safeLink = parseSafePublicHttpsUrl(req.body?.attachLink ?? 'https://pe-smart-planner.vercel.app/') || 'https://pe-smart-planner.vercel.app/';

  if (!title && !fanpageContent) {
    return res.status(400).json({ success: false, error: 'Vui lòng chọn bài viết hoặc dán nội dung bài đăng trước khi tạo bình luận.' });
  }

  const systemInstruction = [
    'You generate SHORT, natural, experience-first Facebook comment interactions for PE SmartPlan 2.0 Fanpage posts.',
    'STRICT RULES:',
    '1. Keep every comment VERY SHORT (1–2 crisp sentences, no long explanations).',
    '2. Use BILINGUAL format (English primary first, concise Vietnamese below) for pinnedComments and pageReply so both international and Vietnamese PE teachers immediately feel welcome to try the app.',
    '3. Create 6 realistic Q&A pairs covering quick verification [skeptic_verify], hands-on features [features_deep], easy-to-use for busy teachers [older_busy_teacher], and quick poll/comment prompt [engagement_poll].',
    '4. Create 2 ultra-short bilingual pinnedComments (EN first + 🇻🇳 VI below) inviting teachers to click and try directly at the link.',
  ].join('\n');

  const prompt = [
    `Tiêu đề bài đã đăng: ${title || '(Không tiêu đề)'}`,
    `Nội dung bài đã đăng:\n${fanpageContent || title}`,
    `Link trải nghiệm PE SmartPlan 2.0 (miễn phí 120 ngày): ${safeLink}`,
    'Trả về đúng JSON theo schema.',
  ].join('\n\n');

  try {
    const response = await aiClient.models.generateContent({
      model: MARKETING_FREE_TIER_TEXT_MODEL,
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            pairs: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  angle: { type: Type.STRING, description: 'skeptic_verify | features_deep | older_busy_teacher | engagement_poll | cost_comparison' },
                  title: { type: Type.STRING },
                  teacherPersona: { type: Type.STRING },
                  teacherQuestion: { type: Type.STRING },
                  pageReply: { type: Type.STRING },
                },
                required: ['angle', 'title', 'teacherPersona', 'teacherQuestion', 'pageReply'],
              },
            },
            pinnedComments: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  content: { type: Type.STRING },
                },
                required: ['title', 'content'],
              },
            },
          },
          required: ['pairs', 'pinnedComments'],
        },
      },
    });

    const parsed = JSON.parse((response.text || '{}').trim());
    const validAngles = new Set(['skeptic_verify', 'features_deep', 'older_busy_teacher', 'engagement_poll', 'cost_comparison']);
    const pairs = (Array.isArray(parsed?.pairs) ? parsed.pairs : []).slice(0, 8).map((p: any, idx: number) => ({
      id: `ai_cmt_${Date.now()}_${idx}`,
      angle: validAngles.has(String(p?.angle)) ? String(p.angle) : 'features_deep',
      title: String(p?.title || `Câu hỏi tương tác #${idx + 1}`).trim().slice(0, 160),
      teacherPersona: String(p?.teacherPersona || 'Giáo viên GDTC').trim().slice(0, 120),
      teacherQuestion: String(p?.teacherQuestion || '').trim().slice(0, 1800),
      pageReply: String(p?.pageReply || '').trim().slice(0, 2200),
    })).filter((p: any) => p.teacherQuestion && p.pageReply);

    const pinnedComments = (Array.isArray(parsed?.pinnedComments) ? parsed.pinnedComments : []).slice(0, 4).map((c: any, idx: number) => ({
      id: `ai_pin_${Date.now()}_${idx}`,
      title: String(c?.title || `Bình luận ghim mở rộng #${idx + 1}`).trim().slice(0, 140),
      content: String(c?.content || '').trim().slice(0, 2500),
    })).filter((c: any) => c.content);

    return res.json({ success: true, pairs, pinnedComments });
  } catch (err: any) {
    return res.status(isQuotaExhaustedError(err) ? 429 : 500).json({
      success: false,
      error: `Không thể sinh bộ bình luận AI: ${String(err?.message || 'Lỗi AI').slice(0, 220)}`,
    });
  }
});

app.post('/api/admin/marketing/facebook/comment', async (req: Request, res: Response) => {
  const adminCheck = await verifyAdminMarketingRequest(req);
  if (!adminCheck.ok) {
    return res.status(403).json({ success: false, error: 'Chỉ quản trị viên mới có quyền đăng bình luận Fanpage.' });
  }

  const creds = resolveFacebookCredentials(req.body);
  if (!creds.pageAccessToken) {
    return res.status(400).json({
      success: false,
      error: 'Chưa có Page Access Token của Fanpage. Vui lòng thiết lập ở tab Kết nối Fanpage trước.',
    });
  }

  const fbPostId = String(req.body?.fbPostId || '').trim();
  const parentCommentId = String(req.body?.parentCommentId || '').trim();
  const targetObjectId = parentCommentId || fbPostId;
  if (!/^[0-9_]{5,80}$/.test(targetObjectId)) {
    return res.status(400).json({
      success: false,
      error: 'Mã bài đăng Facebook (Post ID) hoặc Comment ID không hợp lệ (chỉ gồm chữ số và dấu _).',
    });
  }

  const message = String(req.body?.message || '').trim();
  if (!message || message.length > 3000) {
    return res.status(400).json({
      success: false,
      error: 'Nội dung bình luận không hợp lệ (cần từ 1 đến 3.000 ký tự).',
    });
  }

  try {
    const resolved = await resolveLiveFacebookPageContext(creds.pageAccessToken, creds.pageId);
    if (!resolved.ok) {
      return res.status(400).json({ success: false, error: resolved.error });
    }

    const postCommentToTarget = async (idToUse: string) => {
      const cForm = new URLSearchParams();
      cForm.set('message', message);
      const r = await fetch(`https://graph.facebook.com/v22.0/${idToUse}/comments`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resolved.effectivePageToken}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: cForm.toString(),
      });
      const d: any = await r.json().catch(() => ({}));
      return { res: r, data: d, usedId: idToUse };
    };

    let attempt = await postCommentToTarget(targetObjectId);
    // If user pasted a bare numeric post/photo ID without pageId prefix, retry with "{pageId}_{id}"
    if (
      (!attempt.res.ok || attempt.data?.error || !attempt.data?.id) &&
      !parentCommentId &&
      !targetObjectId.includes('_') &&
      resolved.effectivePageId
    ) {
      const prefixed = `${resolved.effectivePageId}_${targetObjectId}`;
      const retryAttempt = await postCommentToTarget(prefixed);
      if (retryAttempt.res.ok && !retryAttempt.data?.error && retryAttempt.data?.id) {
        attempt = retryAttempt;
      }
    }

    const commentId = String(attempt.data?.id || '').trim();
    if (!attempt.res.ok || attempt.data?.error || !commentId) {
      const fbCode = Number(attempt.data?.error?.code || 0);
      const fbErr = String(attempt.data?.error?.message || `Facebook trả về mã lỗi ${attempt.res.status}`);
      if (fbCode === 200 || /sufficient permissions|pages_manage_engagement/i.test(fbErr)) {
        return res.status(400).json({
          success: false,
          code: 'MISSING_COMMENT_PERMISSION',
          error:
            'Mã Token Fanpage hiện tại mới có quyền đăng bài (pages_manage_posts) nhưng CHƯA có quyền đăng bình luận (pages_manage_engagement). Bạn hãy mở Trình khám phá API Đồ thị → mục "Thêm quyền" chọn thêm "pages_manage_engagement" → bấm "Generate Access Token" → chọn lại tên Fanpage → copy mã mới dán vào tab "Fanpage · Đã kết nối" (hoặc bấm "Copy & Mở bài FB" để dán bình luận ngay trong 2 giây).',
        });
      }
      return res.status(400).json({
        success: false,
        error: `Facebook từ chối đăng bình luận: ${fbErr.slice(0, 260)}`,
      });
    }

    return res.json({
      success: true,
      commentId,
      targetObjectId: attempt.usedId,
      permalink: `https://www.facebook.com/${commentId}`,
    });
  } catch (err: any) {
    return res.status(502).json({
      success: false,
      error: `Không thể gửi bình luận tới Facebook Graph API: ${String(err?.message || 'Lỗi mạng').slice(0, 200)}`,
    });
  }
});

app.post('/api/admin/marketing/generate-group-reply', async (req: Request, res: Response) => {
  const adminCheck = await verifyAdminMarketingRequest(req);
  if (!adminCheck.ok) {
    return res.status(403).json({ success: false, error: 'Chỉ quản trị viên mới có quyền dùng trợ lý tương tác nhóm.' });
  }
  if (!aiClient) {
    return res.status(503).json({ success: false, error: 'Chưa cấu hình GEMINI_API_KEY trên máy chủ.' });
  }

  const memberPost = String(req.body?.memberPost || '').trim().slice(0, 3500);
  const platform = String(req.body?.platform || 'facebook').trim() === 'zalo' ? 'zalo' : 'facebook';
  const safeAppLink =
    parseSafePublicHttpsUrl(req.body?.attachLink ?? 'https://pe-smart-planner.vercel.app/') ||
    'https://pe-smart-planner.vercel.app/';
  const safePageLink =
    parseSafePublicHttpsUrl(req.body?.fanpageLink ?? '') || '';

  if (!memberPost) {
    return res.status(400).json({ success: false, error: 'Vui lòng dán nội dung bài đăng/câu hỏi của thành viên trong nhóm.' });
  }

  const systemInstruction = [
    'Bạn là một Giáo viên Giáo dục thể chất (GDTC) nhiệt tình, giàu kinh nghiệm và thân thiện trong các nhóm Facebook & Zalo giáo viên Việt Nam.',
    'Nhiệm vụ: Đọc bài đăng/câu hỏi của một thành viên trong nhóm và viết 3 kiểu bình luận phản hồi CHÂN THẬT, TỰ NHIÊN, HỮU ÍCH, KHÔNG mang giọng quảng cáo thô hay spam.',
    'QUY TẮC BẮT BUỘC:',
    '1. "pureHelpful" (Giúp thật 100%, TUYỆT ĐỐI KHÔNG chèn link, KHÔNG nhắc tên phần mềm): Cho lời khuyên chuyên môn GDTC thực tế, đồng cảm ấm áp và đặt 1 câu hỏi nhỏ mở rộng để tăng sự hiện diện tự nhiên & uy tín trong nhóm (3–4 câu ngắn).',
    '2. "valueWithLink" (Hữu ích + Gắn link lợi ích tự nhiên): Trước hết giải quyết đúng nỗi khó của thành viên, sau đó giới thiệu nhẹ nhàng quyền lợi dùng thử miễn phí 120 ngày trên PE SmartPlan 2.0 (chuẩn CV 2345/5512, xuất Word không vỡ bảng, có sơ đồ & học liệu) kèm link trải nghiệm tự nhiên để thành viên thấy có lợi thật sự (3–5 câu).',
    '3. "zaloShort" (Bản gọn ấm áp cho nhóm Zalo): Ngắn 2–3 câu thân thiện, dễ đọc trên điện thoại, lịch sự, kèm link lợi ích nếu phù hợp.',
    '4. Không dùng từ ngữ quảng cáo phản cảm ("siêu phẩm", "mua ngay", "cam kết 100%"). Xưng hô gần gũi kiểu đồng nghiệp giáo viên (mình/em/thầy/cô).',
  ].join('\n');

  const prompt = [
    `Kênh thành viên đang hỏi: ${platform === 'zalo' ? 'Nhóm Zalo Giáo viên' : 'Nhóm Facebook Giáo viên'}`,
    `Nội dung bài đăng / câu hỏi của thành viên:\n"""\n${memberPost}\n"""`,
    `Đường dẫn lợi ích (PE SmartPlan 2.0 miễn phí 120 ngày): ${safeAppLink}`,
    safePageLink ? `Đường dẫn Fanpage (tùy chọn nhắc nếu hợp ngữ cảnh): ${safePageLink}` : '',
    'Trả về đúng định dạng JSON theo schema.',
  ]
    .filter(Boolean)
    .join('\n\n');

  try {
    const response = await aiClient.models.generateContent({
      model: MARKETING_FREE_TIER_TEXT_MODEL,
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            scenarioTitle: { type: Type.STRING, description: 'Tóm tắt ngắn 5-10 từ về nhu cầu của thành viên' },
            pureHelpful: { type: Type.STRING },
            valueWithLink: { type: Type.STRING },
            zaloShort: { type: Type.STRING },
          },
          required: ['scenarioTitle', 'pureHelpful', 'valueWithLink', 'zaloShort'],
        },
      },
    });

    const parsed = JSON.parse((response.text || '{}').trim());
    const result = {
      scenarioTitle: String(parsed?.scenarioTitle || 'Phản hồi bài thành viên nhóm').trim().slice(0, 140),
      pureHelpful: String(parsed?.pureHelpful || '').trim().slice(0, 2000),
      valueWithLink: String(parsed?.valueWithLink || '').trim().slice(0, 2200),
      zaloShort: String(parsed?.zaloShort || '').trim().slice(0, 1400),
    };

    if (!result.pureHelpful && !result.valueWithLink) {
      return res.status(502).json({ success: false, error: 'AI chưa sinh được bình luận phù hợp. Vui lòng thử lại.' });
    }

    return res.json({ success: true, result });
  } catch (err: any) {
    return res.status(isQuotaExhaustedError(err) ? 429 : 500).json({
      success: false,
      error: `Không thể tạo bình luận nhóm bằng AI: ${String(err?.message || 'Lỗi AI').slice(0, 220)}`,
    });
  }
});

app.post('/api/admin/marketing/analyze-group-feed', async (req: Request, res: Response) => {
  const adminCheck = await verifyAdminMarketingRequest(req);
  if (!adminCheck.ok) {
    return res.status(403).json({ success: false, error: 'Chỉ quản trị viên mới có quyền lọc tin bài cộng đồng.' });
  }
  if (!aiClient) {
    return res.status(503).json({ success: false, error: 'Chưa cấu hình GEMINI_API_KEY trên máy chủ.' });
  }

  const rawItems: any[] = Array.isArray(req.body?.items) ? req.body.items.slice(0, 12) : [];
  const items = rawItems
    .map((it, idx) => ({
      index: idx,
      authorName: String(it?.authorName || `Thành viên #${idx + 1}`).trim().slice(0, 80),
      schoolOrGroupHint: String(it?.schoolOrGroupHint || '').trim().slice(0, 80),
      rawContent: String(it?.rawContent || '').trim().slice(0, 1800),
    }))
    .filter((it) => it.rawContent.length >= 8);

  if (items.length === 0) {
    return res.status(400).json({ success: false, error: 'Vui lòng dán ít nhất 1 tin bài từ nhóm Facebook/Zalo để phân tích.' });
  }

  const systemInstruction = [
    'Bạn là chuyên gia phân tích cộng đồng Giáo viên Giáo dục thể chất (GDTC) Việt Nam.',
    'Nhiệm vụ: Đọc danh sách các bài đăng trong nhóm Facebook/Zalo giáo viên để:',
    '1. PHÁT HIỆN CHÍNH XÁC bài của GIÁO VIÊN GDTC THẬT đang công tác tại trường học vs. thành viên BÁN HÀNG / QUẢNG CÁO / MÔI GIỚI / SPAM.',
    '   - "real_teacher_life": Giáo viên GDTC thật chia sẻ đời sống sân tập, học sinh, trường học, Hội khỏe Phù Đổng, hội thao, ngày mưa nắng, cảm xúc nghề.',
    '   - "real_teacher_pro": Giáo viên GDTC thật hỏi hoặc chia sẻ chuyên môn (giáo án CV 2345/5512, động tác, sơ đồ, khởi động, đánh giá TT27/TT22, thi GVDG, SKKN).',
    '   - "seller_spam": Tài khoản bán hàng (quần áo thể thao, còi, dụng cụ, giá sỉ/lẻ, ship COD, inbox giá, tuyển CTV, vay vốn, bảo hiểm, viết thuê, bán chứng chỉ, quảng cáo).',
    '   - "uncertain": Bài quá ngắn hoặc chưa đủ căn cứ.',
    '2. Chấm điểm "teacherConfidence" từ 0 đến 100 (bán hàng <= 20, GV thật >= 75).',
    '3. Với MỌI bài của GIÁO VIÊN THẬT ("real_teacher_life" hoặc "real_teacher_pro"), soạn 2 câu bình luận XÂY DỰNG MỐI QUAN HỆ CHÂN THÀNH:',
    '   - "thankYouReply": 2–3 câu ấm áp, cảm ơn bài chia sẻ/câu hỏi của thầy cô, đồng cảm nghề giáo viên GDTC. TUYỆT ĐỐI KHÔNG BÁN HÀNG, KHÔNG CHÈN LINK, KHÔNG NHẮC PHẦN MỀM.',
    '   - "deepenRelationReply": 2–3 câu hỏi thăm chuyên môn hoặc sân tập trường thầy cô để gợi mở cuộc trò chuyện thân thiết giữa đồng nghiệp (KHÔNG bán hàng, KHÔNG link).',
    '4. Với bài "seller_spam", để trống thankYouReply và deepenRelationReply ("").',
  ].join('\n');

  const prompt = [
    'Phân tích danh sách bài đăng sau và trả về đúng JSON mảng results khớp theo index:',
    JSON.stringify(items, null, 2),
  ].join('\n\n');

  try {
    const response = await aiClient.models.generateContent({
      model: MARKETING_FREE_TIER_TEXT_MODEL,
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            results: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  index: { type: Type.INTEGER },
                  classification: {
                    type: Type.STRING,
                    description: 'real_teacher_life | real_teacher_pro | seller_spam | uncertain',
                  },
                  teacherConfidence: { type: Type.INTEGER },
                  topicTag: { type: Type.STRING },
                  signals: { type: Type.ARRAY, items: { type: Type.STRING } },
                  thankYouReply: { type: Type.STRING },
                  deepenRelationReply: { type: Type.STRING },
                },
                required: [
                  'index',
                  'classification',
                  'teacherConfidence',
                  'topicTag',
                  'signals',
                  'thankYouReply',
                  'deepenRelationReply',
                ],
              },
            },
          },
          required: ['results'],
        },
      },
    });

    const parsed = JSON.parse((response.text || '{}').trim());
    const validClass = new Set(['real_teacher_life', 'real_teacher_pro', 'seller_spam', 'uncertain']);
    const results = (Array.isArray(parsed?.results) ? parsed.results : []).map((r: any) => ({
      index: Math.max(0, Math.min(items.length - 1, Math.floor(Number(r?.index) || 0))),
      classification: validClass.has(String(r?.classification)) ? String(r.classification) : 'uncertain',
      teacherConfidence: Math.max(0, Math.min(100, Math.round(Number(r?.teacherConfidence) || 50))),
      topicTag: String(r?.topicTag || 'Trao đổi nhóm GV').trim().slice(0, 80),
      signals: Array.isArray(r?.signals)
        ? r.signals.map((s: unknown) => String(s || '').trim().slice(0, 140)).filter(Boolean).slice(0, 4)
        : [],
      thankYouReply: String(r?.thankYouReply || '').trim().slice(0, 1200),
      deepenRelationReply: String(r?.deepenRelationReply || '').trim().slice(0, 1200),
    }));

    return res.json({ success: true, results });
  } catch (err: any) {
    return res.status(isQuotaExhaustedError(err) ? 429 : 500).json({
      success: false,
      error: `Không thể phân tích danh sách tin bài bằng AI: ${String(err?.message || 'Lỗi AI').slice(0, 220)}`,
    });
  }
});

const FB_GRAPH_OBJECT_ID_REGEX = /^[0-9]{5,40}(_[0-9]{5,40})?$/;

function toSafeHttpsFacebookUrl(raw: unknown, fallback = ''): string {
  const s = String(raw || '').trim();
  if (!s) return fallback;
  try {
    const u = new URL(s);
    if (u.protocol !== 'https:') return fallback;
    return u.toString().slice(0, 500);
  } catch {
    return fallback;
  }
}

app.post('/api/admin/marketing/facebook/feed', async (req: Request, res: Response) => {
  const adminCheck = await verifyAdminMarketingRequest(req);
  if (!adminCheck.ok) {
    return res.status(403).json({ success: false, error: 'Chỉ quản trị viên mới có quyền đọc bài viết Fanpage.' });
  }

  const creds = resolveFacebookCredentials(req.body);
  if (!creds.pageAccessToken) {
    return res.status(400).json({
      success: false,
      code: 'MISSING_TOKEN',
      error: 'Chưa kết nối Page Access Token của Fanpage. Vui lòng thiết lập ở tab "Kết Nối Fanpage" trước.',
    });
  }

  const limitNum = Math.max(5, Math.min(25, Math.floor(Number(req.body?.limit) || 12)));

  try {
    const resolved = await resolveLiveFacebookPageContext(creds.pageAccessToken, creds.pageId);
    if (!resolved.ok) {
      return res.status(400).json({ success: false, error: resolved.error });
    }

    const richFields = [
      'id',
      'message',
      'story',
      'created_time',
      'permalink_url',
      'full_picture',
      'from{id,name}',
      'likes.summary(true).limit(0)',
      'comments.order(reverse_chronological).limit(20).summary(true){id,message,created_time,like_count,user_likes,from{id,name},comments.limit(5){id,message,created_time,from{id,name}}}',
    ].join(',');

    const fallbackFields = [
      'id',
      'message',
      'story',
      'created_time',
      'permalink_url',
      'full_picture',
      'likes.summary(true).limit(0)',
      'comments.order(reverse_chronological).limit(20).summary(true){id,message,created_time,like_count,comments.limit(5){id,message,created_time}}',
    ].join(',');

    const fetchFeed = async (fields: string) => {
      const url = `https://graph.facebook.com/v22.0/${resolved.effectivePageId}/feed?fields=${encodeURIComponent(fields)}&limit=${limitNum}`;
      const r = await fetch(url, {
        method: 'GET',
        headers: { Authorization: `Bearer ${resolved.effectivePageToken}` },
      });
      const d: any = await r.json().catch(() => ({}));
      return { res: r, data: d };
    };

    let permissionHint = '';
    let attempt = await fetchFeed(richFields);
    if (!attempt.res.ok || attempt.data?.error) {
      const firstCode = Number(attempt.data?.error?.code || 0);
      if (firstCode !== 190) {
        const fallbackAttempt = await fetchFeed(fallbackFields);
        if (fallbackAttempt.res.ok && !fallbackAttempt.data?.error) {
          attempt = fallbackAttempt;
          permissionHint =
            'Đang đọc bài viết & bình luận ở chế độ cơ bản. Nếu muốn hiển thị đầy đủ tên người bình luận và bài khách đăng lên Trang, hãy cấp thêm quyền "pages_read_user_content" khi tạo Token.';
        } else {
          attempt = fallbackAttempt;
        }
      }
    }

    if (!attempt.res.ok || attempt.data?.error) {
      const fbCode = Number(attempt.data?.error?.code || 0);
      const fbErr = String(attempt.data?.error?.message || `Facebook trả về mã lỗi ${attempt.res.status}`);
      if (fbCode === 190) {
        return res.status(401).json({
          success: false,
          code: 'TOKEN_EXPIRED',
          error: 'Mã Page Access Token đã hết hạn hoặc bị thu hồi. Vui lòng vào tab "Kết Nối Fanpage" để lấy mã mới.',
        });
      }
      if (fbCode === 10 || fbCode === 200 || /pages_read_engagement|pages_read_user_content|permission/i.test(fbErr)) {
        return res.status(400).json({
          success: false,
          code: 'MISSING_READ_PERMISSION',
          error:
            'Mã Token Fanpage chưa đủ quyền đọc bài viết & bình luận. Hãy vào Graph API Explorer → chọn thêm quyền "pages_read_engagement", "pages_read_user_content" và "pages_manage_engagement" → Generate Access Token → chọn lại Fanpage và dán vào tab "Kết Nối Fanpage".',
        });
      }
      return res.status(400).json({
        success: false,
        error: `Facebook không trả về danh sách bài đăng: ${fbErr.slice(0, 260)}`,
      });
    }

    const rawPosts: any[] = Array.isArray(attempt.data?.data) ? attempt.data.data : [];
    const pageId = resolved.effectivePageId;
    const pageName = resolved.page.name;

    let visitorPostsCount = 0;
    let totalComments = 0;
    let unansweredCommentsCount = 0;

    const posts = rawPosts
      .filter((p) => p && typeof p.id === 'string' && FB_GRAPH_OBJECT_ID_REGEX.test(p.id.trim()))
      .map((p) => {
        const postId = String(p.id).trim();
        const authorId = String(p.from?.id || '').trim();
        const authorName = String(
          p.from?.name || (authorId && authorId !== pageId ? 'Giáo viên / Khách truy cập' : pageName)
        ).trim();
        const isFromVisitor = Boolean(authorId && authorId !== pageId);
        if (isFromVisitor) visitorPostsCount += 1;

        const rawComments: any[] = Array.isArray(p.comments?.data) ? p.comments.data : [];
        const comments = rawComments
          .filter((c) => c && typeof c.id === 'string' && FB_GRAPH_OBJECT_ID_REGEX.test(c.id.trim()))
          .map((c) => {
            const cId = String(c.id).trim();
            const cAuthorId = String(c.from?.id || '').trim();
            const isFromPage = Boolean(cAuthorId && cAuthorId === pageId);
            const cAuthorName = String(c.from?.name || (isFromPage ? pageName : 'Thầy/Cô (Khách Fanpage)')).trim();

            const rawReplies: any[] = Array.isArray(c.comments?.data) ? c.comments.data : [];
            const pageReplies = rawReplies
              .filter((r) => r && typeof r.id === 'string')
              .map((r) => ({
                id: String(r.id).trim(),
                message: String(r.message || '').trim().slice(0, 1500),
                createdTime: String(r.created_time || ''),
                authorName: String(
                  r.from?.name || (String(r.from?.id || '') === pageId ? pageName : 'Phản hồi')
                ).trim(),
                isFromPage: String(r.from?.id || '') === pageId,
              }));

            const alreadyRepliedByPage = pageReplies.some((r) => r.isFromPage);
            if (!isFromPage) {
              totalComments += 1;
              if (!alreadyRepliedByPage) unansweredCommentsCount += 1;
            }

            return {
              id: cId,
              postId,
              message: String(c.message || '').trim().slice(0, 2000),
              createdTime: String(c.created_time || ''),
              authorId: cAuthorId,
              authorName: cAuthorName.slice(0, 120),
              isFromPage,
              likesCount: Math.max(0, Number(c.like_count) || 0),
              userLikes: Boolean(c.user_likes),
              alreadyRepliedByPage,
              pageReplies,
            };
          });

        return {
          id: postId,
          message: String(p.message || '').trim().slice(0, 4000),
          story: String(p.story || '').trim().slice(0, 300),
          createdTime: String(p.created_time || ''),
          permalinkUrl: toSafeHttpsFacebookUrl(p.permalink_url, `https://www.facebook.com/${postId}`),
          fullPicture: toSafeHttpsFacebookUrl(p.full_picture, ''),
          authorId: authorId || pageId,
          authorName: authorName.slice(0, 120),
          isFromVisitor,
          likesCount: Math.max(0, Number(p.likes?.summary?.total_count) || 0),
          commentsCount: Math.max(comments.length, Number(p.comments?.summary?.total_count) || 0),
          comments,
        };
      });

    return res.json({
      success: true,
      page: resolved.page,
      scannedAtMs: Date.now(),
      permissionHint,
      summary: {
        totalPosts: posts.length,
        visitorPostsCount,
        totalComments,
        unansweredCommentsCount,
      },
      posts,
    });
  } catch (err: any) {
    return res.status(502).json({
      success: false,
      error: `Không thể quét bài viết Fanpage từ Facebook: ${String(err?.message || 'Lỗi mạng').slice(0, 200)}`,
    });
  }
});

app.post('/api/admin/marketing/seo/ping-indexnow', async (req: Request, res: Response) => {
  const adminCheck = await verifyAdminMarketingRequest(req);
  if (!adminCheck.ok) {
    return res.status(403).json({ success: false, error: 'Chỉ quản trị viên mới có quyền gửi tín hiệu IndexNow.' });
  }

  const INDEXNOW_KEY = 'pesmartplan2026indexnowkey';
  const targets = [
    {
      host: 'pe-smart-planner.vercel.app',
      urlList: [
        'https://pe-smart-planner.vercel.app/',
        'https://pe-smart-planner.vercel.app/about.html',
        'https://pe-smart-planner.vercel.app/?tab=intro',
        'https://pe-smart-planner.vercel.app/?tab=generator',
        'https://pe-smart-planner.vercel.app/?tab=export',
        'https://pe-smart-planner.vercel.app/?tab=library',
      ],
    },
    {
      host: 'giaoan2018.vercel.app',
      urlList: [
        'https://giaoan2018.vercel.app/',
        'https://giaoan2018.vercel.app/gioi-thieu.html',
        'https://giaoan2018.vercel.app/?tab=intro',
        'https://giaoan2018.vercel.app/?tab=generator',
        'https://giaoan2018.vercel.app/?tab=export',
        'https://giaoan2018.vercel.app/?tab=scan',
        'https://giaoan2018.vercel.app/?tab=library',
      ],
    },
  ];

  const results = await Promise.all(
    targets.map(async (target) => {
      try {
        const payload = JSON.stringify({
          host: target.host,
          key: INDEXNOW_KEY,
          keyLocation: `https://${target.host}/${INDEXNOW_KEY}.txt`,
          urlList: target.urlList,
        });
        const [resp] = await Promise.all([
          fetch('https://api.indexnow.org/indexnow', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json; charset=utf-8' },
            body: payload,
          }),
          fetch('https://www.bing.com/indexnow', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json; charset=utf-8' },
            body: payload,
          }).catch(() => null),
        ]);
        const ok = resp.status === 200 || resp.status === 202;
        const rawText = await resp.text().catch(() => '');
        return {
          host: target.host,
          ok,
          httpStatus: resp.status,
          submittedCount: target.urlList.length,
          message: ok
            ? `IndexNow đã tiếp nhận ${target.urlList.length} URL (HTTP ${resp.status}) — sẽ tự đồng bộ sang Bing, DuckDuckGo, Yahoo, Yandex, Naver.`
            : `IndexNow phản hồi HTTP ${resp.status}${rawText ? `: ${rawText.slice(0, 140)}` : ''}. Hãy đảm bảo bản mới đã deploy lên Vercel để tệp /${INDEXNOW_KEY}.txt truy cập công khai được.`,
        };
      } catch (err: any) {
        return {
          host: target.host,
          ok: false,
          httpStatus: 0,
          submittedCount: target.urlList.length,
          message: `Lỗi kết nối IndexNow: ${String(err?.message || 'Network error').slice(0, 140)}`,
        };
      }
    })
  );

  const anyOk = results.some((r) => r.ok);
  return res.json({
    success: anyOk,
    results,
    message: anyOk
      ? 'Đã gửi tín hiệu IndexNow thành công tới Bing, DuckDuckGo, Yahoo, Yandex & Naver!'
      : 'IndexNow chưa xác minh được tệp khóa trên tên miền live — hãy deploy bản mới lên Vercel rồi bấm thử lại.',
  });
});

app.post('/api/admin/marketing/facebook/interact', async (req: Request, res: Response) => {
  const adminCheck = await verifyAdminMarketingRequest(req);
  if (!adminCheck.ok) {
    return res.status(403).json({ success: false, error: 'Chỉ quản trị viên mới có quyền tương tác Fanpage.' });
  }

  const creds = resolveFacebookCredentials(req.body);
  if (!creds.pageAccessToken) {
    return res.status(400).json({
      success: false,
      error: 'Chưa có Page Access Token của Fanpage. Vui lòng kết nối ở tab "Kết Nối Fanpage" trước.',
    });
  }

  const objectId = String(req.body?.objectId || '').trim();
  if (!FB_GRAPH_OBJECT_ID_REGEX.test(objectId)) {
    return res.status(400).json({
      success: false,
      error: 'Mã bài viết hoặc bình luận Facebook không hợp lệ.',
    });
  }

  const actionRaw = String(req.body?.action || '').trim().toLowerCase();
  if (actionRaw !== 'like' && actionRaw !== 'unlike' && actionRaw !== 'comment') {
    return res.status(400).json({
      success: false,
      error: 'Hành động tương tác không hợp lệ (chỉ hỗ trợ like, unlike, comment).',
    });
  }

  const message = String(req.body?.message || '').trim();
  if (actionRaw === 'comment' && (!message || message.length > 2000)) {
    return res.status(400).json({
      success: false,
      error: 'Nội dung bình luận cần từ 1 đến 2.000 ký tự.',
    });
  }

  try {
    const resolved = await resolveLiveFacebookPageContext(creds.pageAccessToken, creds.pageId);
    if (!resolved.ok) {
      return res.status(400).json({ success: false, error: resolved.error });
    }

    let fbRes: globalThis.Response;
    if (actionRaw === 'like' || actionRaw === 'unlike') {
      fbRes = await fetch(`https://graph.facebook.com/v22.0/${objectId}/likes`, {
        method: actionRaw === 'like' ? 'POST' : 'DELETE',
        headers: {
          Authorization: `Bearer ${resolved.effectivePageToken}`,
        },
      });
    } else {
      const form = new URLSearchParams();
      form.set('message', message);
      fbRes = await fetch(`https://graph.facebook.com/v22.0/${objectId}/comments`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resolved.effectivePageToken}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: form.toString(),
      });
    }

    const fbData: any = await fbRes.json().catch(() => ({}));
    if (!fbRes.ok || fbData?.error) {
      const fbCode = Number(fbData?.error?.code || 0);
      const fbErr = String(fbData?.error?.message || `Facebook trả về mã lỗi ${fbRes.status}`);
      if (fbCode === 190) {
        return res.status(401).json({
          success: false,
          code: 'TOKEN_EXPIRED',
          error: 'Mã Page Access Token đã hết hạn. Vui lòng cập nhật lại ở tab "Kết Nối Fanpage".',
        });
      }
      if (fbCode === 10 || fbCode === 200 || /pages_manage_engagement|permission/i.test(fbErr)) {
        return res.status(400).json({
          success: false,
          code: 'MISSING_ENGAGEMENT_PERMISSION',
          error:
            'Mã Token Fanpage chưa có quyền "pages_manage_engagement" để Thích / Trả lời bình luận trực tiếp. Hãy cấp thêm quyền này trong Graph API Explorer và cập nhật Token ở tab "Kết Nối Fanpage".',
        });
      }
      return res.status(400).json({
        success: false,
        error: `Facebook từ chối thao tác tương tác: ${fbErr.slice(0, 260)}`,
      });
    }

    const commentId = actionRaw === 'comment' ? String(fbData?.id || '').trim() : '';
    return res.json({
      success: true,
      action: actionRaw,
      objectId,
      commentId,
      permalink: commentId ? `https://www.facebook.com/${commentId}` : `https://www.facebook.com/${objectId}`,
    });
  } catch (err: any) {
    return res.status(502).json({
      success: false,
      error: `Không thể gửi tương tác tới Facebook Graph API: ${String(err?.message || 'Lỗi mạng').slice(0, 200)}`,
    });
  }
});

app.post('/api/admin/marketing/facebook/suggest-reply', async (req: Request, res: Response) => {
  const adminCheck = await verifyAdminMarketingRequest(req);
  if (!adminCheck.ok) {
    return res.status(403).json({ success: false, error: 'Chỉ quản trị viên mới có quyền gợi ý phản hồi AI.' });
  }
  if (!aiClient) {
    return res.status(503).json({ success: false, error: 'Chưa cấu hình GEMINI_API_KEY trên máy chủ.' });
  }

  const mode = String(req.body?.mode || 'reply_comment').trim() === 'comment_post' ? 'comment_post' : 'reply_comment';
  const postText = String(req.body?.postText || '').trim().slice(0, 1800);
  const commentText = String(req.body?.commentText || '').trim().slice(0, 1200);
  const authorName = String(req.body?.authorName || 'Thầy/Cô').trim().slice(0, 80);
  const pageName = String(req.body?.pageName || 'Fanpage Giáo dục thể chất').trim().slice(0, 100);
  const includeSoftMention = Boolean(req.body?.includeSoftMention);

  if (mode === 'reply_comment' && !commentText && !postText) {
    return res.status(400).json({ success: false, error: 'Cần có nội dung bình luận hoặc bài viết để AI gợi ý phản hồi.' });
  }
  if (mode === 'comment_post' && !postText) {
    return res.status(400).json({ success: false, error: 'Cần có nội dung bài viết để AI gợi ý bình luận.' });
  }

  const systemInstruction = [
    `Bạn là chủ Fanpage "${pageName}" — một giáo viên Giáo dục thể chất (GDTC) Việt Nam chân thành, thân thiện đang tự tay tương tác lại với đồng nghiệp trên chính Fanpage của mình.`,
    'Hãy viết 3 phương án phản hồi tiếng Việt TỰ NHIÊN NHƯ NGƯỜI THẬT GÕ TAY (2–3 câu ngắn gọn, ấm áp, xưng hô lễ phép "thầy/cô" - "mình/em/ad"), KHÔNG dùng giọng máy móc hay quảng cáo lộ liễu:',
    '1. tone="chan_thanh": Cảm ơn ấm áp, đồng cảm chân thành với chia sẻ/câu hỏi của đồng nghiệp.',
    '2. tone="chuyen_mon": Hỏi thăm nhẹ nhàng hoặc trao đổi thêm một ý chuyên môn sân tập / dạy học GDTC rất thực tế để kéo dài cuộc trò chuyện.',
    '3. tone="gan_gui": Ngắn gọn (1–2 câu), gần gũi, dễ mến như đồng nghiệp cùng tổ chuyên môn đang trò chuyện.',
    includeSoftMention
      ? 'Chỉ ở phương án "chuyen_mon", có thể nhắc rất khéo và nhẹ nhàng rằng thầy cô có thể trải nghiệm miễn phí trên PE SmartPlan nếu cần hỗ trợ soạn giáo án/sơ đồ — tuyệt đối không bán hàng gay gắt.'
      : 'TUYỆT ĐỐI KHÔNG chèn link, KHÔNG quảng cáo, KHÔNG nhắc tên phần mềm hay bán hàng — 100% tương tác tự nhiên như làm thủ công.',
  ].join('\n');

  const prompt =
    mode === 'reply_comment'
      ? [
          `Ngữ cảnh bài viết trên Fanpage:\n"""${postText || '(Bài viết trên Fanpage)'}"""`,
          `Bình luận của ${authorName}:\n"""${commentText}"""`,
          'Hãy gợi ý đúng 3 câu trả lời bình luận tự nhiên dưới dạng JSON.',
        ].join('\n\n')
      : [
          `Bài đăng trên Fanpage (từ ${authorName}):\n"""${postText}"""`,
          'Hãy gợi ý đúng 3 bình luận tương tác tự nhiên của chủ Fanpage dành cho bài viết này dưới dạng JSON.',
        ].join('\n\n');

  try {
    const response = await aiClient.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            suggestions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  tone: { type: Type.STRING, description: 'chan_thanh | chuyen_mon | gan_gui' },
                  label: { type: Type.STRING },
                  text: { type: Type.STRING },
                },
                required: ['tone', 'label', 'text'],
              },
            },
          },
          required: ['suggestions'],
        },
      },
    });

    const parsed = JSON.parse((response.text || '{}').trim());
    const validTones = new Set(['chan_thanh', 'chuyen_mon', 'gan_gui']);
    const suggestions = (Array.isArray(parsed?.suggestions) ? parsed.suggestions : [])
      .slice(0, 3)
      .map((s: any, idx: number) => ({
        tone: validTones.has(String(s?.tone))
          ? String(s.tone)
          : idx === 0
            ? 'chan_thanh'
            : idx === 1
              ? 'chuyen_mon'
              : 'gan_gui',
        label: String(
          s?.label || (idx === 0 ? 'Chân thành & ấm áp' : idx === 1 ? 'Trao đổi chuyên môn' : 'Ngắn gọn gần gũi')
        )
          .trim()
          .slice(0, 60),
        text: String(s?.text || '').trim().slice(0, 1200),
      }))
      .filter((s: { text: string }) => s.text.length > 0);

    if (suggestions.length === 0) {
      return res.status(502).json({ success: false, error: 'AI chưa tạo được gợi ý phản hồi. Vui lòng thử lại.' });
    }

    return res.json({ success: true, suggestions });
  } catch (err: any) {
    return res.status(isQuotaExhaustedError(err) ? 429 : 500).json({
      success: false,
      error: isQuotaExhaustedError(err)
        ? 'Hạn mức AI tạm hết lượt trong phút này. Vui lòng thử lại sau ít phút.'
        : `Không thể gợi ý câu trả lời bằng AI: ${String(err?.message || 'Lỗi AI').slice(0, 220)}`,
    });
  }
});

app.get('/api/workspace', (req: Request, res: Response) => {
  const user = authenticateRequest(req);
  if (!user) {
    return res.status(401).json({ success: false, error: 'Chưa đăng nhập.' });
  }
  ensureAuthStorage();
  const safeId = user.id.replace(/[^a-zA-Z0-9_-]/g, '');
  const wsPath = path.join(WORKSPACES_DIR, `${safeId}.json`);
  if (!fs.existsSync(wsPath)) {
    return res.json({ success: true, workspace: null });
  }
  try {
    const data = JSON.parse(fs.readFileSync(wsPath, 'utf8'));
    return res.json({ success: true, workspace: data });
  } catch {
    return res.json({ success: true, workspace: null });
  }
});

app.put('/api/workspace', (req: Request, res: Response) => {
  const user = authenticateRequest(req);
  if (!user) {
    return res.status(401).json({ success: false, error: 'Chưa đăng nhập.' });
  }
  ensureAuthStorage();
  const safeId = user.id.replace(/[^a-zA-Z0-9_-]/g, '');
  const wsPath = path.join(WORKSPACES_DIR, `${safeId}.json`);
  const tmpPath = `${wsPath}.tmp`;

  const payload = {
    ...(req.body?.workspace || req.body || {}),
    userId: user.id,
    updatedAt: Date.now()
  };

  fs.writeFileSync(tmpPath, JSON.stringify(payload), 'utf8');
  fs.renameSync(tmpPath, wsPath);

  return res.json({ success: true, updatedAt: payload.updatedAt });
});

// ============================================================================
// USER FEEDBACK & REVIEWS SPACE (/api/feedback)
// ============================================================================
const FEEDBACK_FILE = path.join(DATA_DIR, 'feedback.json');

interface StoredFeedbackReply {
  id: string;
  authorName: string;
  role: string;
  schoolName?: string;
  content: string;
  createdAt: number;
  isAuthor?: boolean;
}

interface StoredFeedbackItem {
  id: string;
  authorName: string;
  schoolName: string;
  role: string;
  email?: string;
  category: 'review' | 'feature' | 'bug' | 'resource';
  ratings: {
    usefulness: number;
    curriculum: number;
    easeOfUse: number;
    innovation: number;
    dedication: number;
  };
  averageRating: number;
  strengths: string;
  suggestion: string;
  comment: string;
  helpfulCount: number;
  heartCount?: number;
  replies?: StoredFeedbackReply[];
  createdAt: number;
  userId?: string;
}

function readFeedbackList(): StoredFeedbackItem[] {
  ensureAuthStorage();
  if (!fs.existsSync(FEEDBACK_FILE)) return [];
  try {
    const raw = JSON.parse(fs.readFileSync(FEEDBACK_FILE, 'utf8'));
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

function writeFeedbackList(items: StoredFeedbackItem[]) {
  ensureAuthStorage();
  const tmpPath = `${FEEDBACK_FILE}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(items, null, 2), 'utf8');
  fs.renameSync(tmpPath, FEEDBACK_FILE);
}

app.get('/api/feedback', (_req: Request, res: Response) => {
  const items = readFeedbackList().sort((a, b) => b.createdAt - a.createdAt);
  return res.json({ success: true, items });
});

app.post('/api/feedback', (req: Request, res: Response) => {
  const authUser = authenticateRequest(req);
  const body = req.body || {};

  const authorName = String(body.authorName || authUser?.fullName || '').trim().slice(0, 100);
  const schoolName = String(body.schoolName || authUser?.schoolName || '').trim().slice(0, 140);
  const role = String(body.role || 'Giáo viên GDTC Tiểu học').trim().slice(0, 80);
  const email = String(body.email || authUser?.email || '').trim().slice(0, 120);
  const allowedCategories = ['review', 'feature', 'bug', 'resource'] as const;
  const category = allowedCategories.includes(body.category) ? body.category : 'review';

  const clampStar = (val: unknown) => {
    const num = Number(val);
    if (!Number.isFinite(num)) return 5;
    return Math.max(1, Math.min(5, Math.round(num)));
  };

  const ratings = {
    usefulness: clampStar(body.ratings?.usefulness),
    curriculum: clampStar(body.ratings?.curriculum),
    easeOfUse: clampStar(body.ratings?.easeOfUse),
    innovation: clampStar(body.ratings?.innovation),
    dedication: clampStar(body.ratings?.dedication)
  };
  const averageRating = Number(
    (
      (ratings.usefulness +
        ratings.curriculum +
        ratings.easeOfUse +
        ratings.innovation +
        ratings.dedication) /
      5
    ).toFixed(1)
  );

  const strengths = String(body.strengths || '').trim().slice(0, 1200);
  const suggestion = String(body.suggestion || '').trim().slice(0, 1200);
  const comment = String(body.comment || '').trim().slice(0, 2000);

  if (!authorName) {
    return res.status(400).json({ success: false, error: 'Vui lòng nhập họ tên thầy/cô.' });
  }
  if (!comment && !strengths && !suggestion) {
    return res.status(400).json({
      success: false,
      error: 'Vui lòng nhập ít nhất một nội dung nhận xét hoặc góp ý.'
    });
  }

  const newItem: StoredFeedbackItem = {
    id: `fb_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
    authorName,
    schoolName: schoolName || 'Giáo viên GDTC',
    role,
    email: email || undefined,
    category,
    ratings,
    averageRating,
    strengths,
    suggestion,
    comment,
    helpfulCount: 0,
    heartCount: 0,
    replies: [],
    createdAt: Date.now(),
    userId: authUser?.id
  };

  const list = readFeedbackList();
  list.unshift(newItem);
  writeFeedbackList(list.slice(0, 500));

  return res.json({ success: true, item: newItem });
});

app.post('/api/feedback/:id/helpful', (req: Request, res: Response) => {
  const { id } = req.params;
  const list = readFeedbackList();
  const idx = list.findIndex((it) => it.id === id);
  if (idx < 0) {
    return res.status(404).json({ success: false, error: 'Không tìm thấy đánh giá.' });
  }
  list[idx].helpfulCount = (list[idx].helpfulCount || 0) + 1;
  writeFeedbackList(list);
  return res.json({ success: true, item: list[idx] });
});

app.post('/api/feedback/:id/react', (req: Request, res: Response) => {
  const { id } = req.params;
  const reaction = String(req.body?.reaction || 'heart').trim();
  const list = readFeedbackList();
  const idx = list.findIndex((it) => it.id === id);
  if (idx < 0) {
    return res.status(404).json({ success: false, error: 'Không tìm thấy bài viết.' });
  }
  if (reaction === 'heart') {
    list[idx].heartCount = (list[idx].heartCount || 0) + 1;
  } else {
    list[idx].helpfulCount = (list[idx].helpfulCount || 0) + 1;
  }
  writeFeedbackList(list);
  return res.json({ success: true, item: list[idx] });
});

app.post('/api/feedback/:id/reply', (req: Request, res: Response) => {
  const authUser = authenticateRequest(req);
  const { id } = req.params;
  const body = req.body || {};
  const content = String(body.content || '').trim().slice(0, 1200);
  const authorName = String(body.authorName || authUser?.fullName || '').trim().slice(0, 100);
  const role = String(body.role || 'Giáo viên GDTC').trim().slice(0, 80);
  const schoolName = String(body.schoolName || authUser?.schoolName || '').trim().slice(0, 140);

  if (!authorName) {
    return res.status(400).json({ success: false, error: 'Vui lòng nhập họ tên trước khi bình luận.' });
  }
  if (!content) {
    return res.status(400).json({ success: false, error: 'Vui lòng nhập nội dung bình luận.' });
  }

  const list = readFeedbackList();
  const idx = list.findIndex((it) => it.id === id);
  if (idx < 0) {
    return res.status(404).json({ success: false, error: 'Không tìm thấy bài viết.' });
  }

  const isAuthor =
    authUser?.role === 'admin' ||
    authUser?.email?.toLowerCase() === 'lehung840110@gmail.com' ||
    Boolean(body.isAuthor && authorName.toLowerCase().includes('lê quốc hưng'));

  const reply: StoredFeedbackReply = {
    id: `rp_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
    authorName,
    role,
    schoolName: schoolName || undefined,
    content,
    createdAt: Date.now(),
    isAuthor
  };

  const replies = Array.isArray(list[idx].replies) ? list[idx].replies! : [];
  replies.push(reply);
  list[idx].replies = replies.slice(-100);
  writeFeedbackList(list);
  return res.json({ success: true, reply, item: list[idx] });
});

app.delete('/api/feedback/:id', (req: Request, res: Response) => {
  const authUser = authenticateRequest(req);
  const { id } = req.params;
  const list = readFeedbackList();
  const target = list.find((it) => it.id === id);
  if (!target) {
    return res.status(404).json({ success: false, error: 'Không tìm thấy đánh giá.' });
  }
  const isAdmin =
    authUser?.role === 'admin' ||
    authUser?.email?.toLowerCase() === 'lehung840110@gmail.com';
  const isOwner = Boolean(authUser?.id && target.userId && authUser.id === target.userId);
  if (!isAdmin && !isOwner) {
    return res.status(403).json({ success: false, error: 'Bạn không có quyền xóa đánh giá này.' });
  }
  writeFeedbackList(list.filter((it) => it.id !== id));
  return res.json({ success: true });
});

// ============================================================================
// MULTI-TASK LESSON PLAN ANALYZER (EXTRACT FULL 5512 CUSTOM USER TEMPLATE)
// ============================================================================
app.post('/api/ai/analyze-lesson-template', async (req: Request, res: Response) => {
  const { rawText, fileName, extractedDraft } = req.body || {};

  // If Gemini is configured and rawText is substantial, enhance missing fields via AI
  if (aiClient && typeof rawText === 'string' && rawText.trim().length > 80) {
    try {
      const response = await aiClient.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: `Bạn là chuyên gia phân tích Kế hoạch bài dạy môn Giáo dục Thể chất (GDPT 2018 - Công văn 5512).
Hãy phân tích văn bản giáo án sau và trích xuất chuẩn xác thành JSON gồm:
- templateName: tên ngắn gọn đại diện cho mẫu giáo án này
- subject: môn học (mặc định "Giáo dục thể chất")
- grade: số khối lớp (1, 2, 3, 4 hoặc 5)
- week: số tuần
- lessonNum: số tiết PPCT
- topic: Chủ đề bài học
- title: Tên bài học
- dateRange: thời gian thực hiện (nếu có)
- specialCompetencies: { healthCare, basicMovement, sportsCompetency, disabledStudents }
- generalCompetencies: { autonomy, collaboration, problemSolving, disabledStudents }
- qualities: { diligence, honesty, responsibility, disabledStudents }
- integrations: { digitalSkill, digitalDescription, lifeSkills, environmentalEducation }
- locationEquipment: { location, teacherTools, studentTools }
- postLessonAdjustment: nội dung mục IV Điều chỉnh sau bài dạy (nếu có)

Tên file: ${fileName || 'giao_an'}
Nội dung thô (cắt gọn tối đa 9000 ký tự):
${rawText.slice(0, 9000)}`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              templateName: { type: Type.STRING },
              subject: { type: Type.STRING },
              grade: { type: Type.NUMBER },
              week: { type: Type.NUMBER },
              lessonNum: { type: Type.NUMBER },
              topic: { type: Type.STRING },
              title: { type: Type.STRING },
              dateRange: { type: Type.STRING },
              specialCompetencies: {
                type: Type.OBJECT,
                properties: {
                  healthCare: { type: Type.STRING },
                  basicMovement: { type: Type.STRING },
                  sportsCompetency: { type: Type.STRING },
                  disabledStudents: { type: Type.STRING }
                }
              },
              generalCompetencies: {
                type: Type.OBJECT,
                properties: {
                  autonomy: { type: Type.STRING },
                  collaboration: { type: Type.STRING },
                  problemSolving: { type: Type.STRING },
                  disabledStudents: { type: Type.STRING }
                }
              },
              qualities: {
                type: Type.OBJECT,
                properties: {
                  diligence: { type: Type.STRING },
                  honesty: { type: Type.STRING },
                  responsibility: { type: Type.STRING },
                  disabledStudents: { type: Type.STRING }
                }
              },
              integrations: {
                type: Type.OBJECT,
                properties: {
                  digitalSkill: { type: Type.STRING },
                  digitalDescription: { type: Type.STRING },
                  lifeSkills: { type: Type.STRING },
                  environmentalEducation: { type: Type.STRING }
                }
              },
              locationEquipment: {
                type: Type.OBJECT,
                properties: {
                  location: { type: Type.STRING },
                  teacherTools: { type: Type.STRING },
                  studentTools: { type: Type.STRING }
                }
              },
              postLessonAdjustment: { type: Type.STRING }
            }
          }
        }
      });

      if (response.text) {
        const aiParsed = JSON.parse(response.text);
        return res.json({
          success: true,
          source: 'gemini-ai',
          analysis: aiParsed
        });
      }
    } catch (e: any) {
      console.warn('Multi-task AI lesson analysis fallback:', e?.message);
    }
  }

  return res.json({
    success: true,
    source: 'heuristic',
    analysis: extractedDraft || null
  });
});

// ============================================================================
// SGV PDF READER & VERBATIM LESSON UNIT EXTRACTOR (NO HALLUCINATION / INVENTION)
// ============================================================================
app.post('/api/ai/parse-sgv-lesson', async (req: Request, res: Response) => {
  const { grade, pageImages, rawText, pageRangeLabel } = req.body || {};

  if (!aiClient) {
    return res.status(503).json({
      success: false,
      error: 'Dịch vụ AI đọc Sách Giáo Viên chưa được cấu hình GEMINI_API_KEY trên máy chủ.'
    });
  }

  const validImages = Array.isArray(pageImages)
    ? pageImages
        .filter((img: unknown): img is string => typeof img === 'string' && img.length > 40)
        .slice(0, 8)
    : [];
  const cleanText = typeof rawText === 'string' ? rawText.trim().slice(0, 14000) : '';

  if (validImages.length === 0 && cleanText.length < 40) {
    return res.status(400).json({
      success: false,
      error: 'Vui lòng cung cấp ít nhất 1 trang ảnh PDF Sách Giáo Viên hoặc nội dung văn bản bài học.'
    });
  }

  try {
    const parts: any[] = [];
    for (const imgData of validImages) {
      const match = imgData.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
      if (match) {
        parts.push({
          inlineData: {
            mimeType: match[1],
            data: match[2]
          }
        });
      } else {
        parts.push({
          inlineData: {
            mimeType: 'image/jpeg',
            data: imgData
          }
        });
      }
    }

    parts.push({
      text: `Bạn là chuyên gia số hóa Sách Giáo Viên (SGV) môn Giáo dục Thể chất Tiểu học (GDPT 2018 - bộ Kết nối tri thức với cuộc sống).
NHIỆM VỤ: Đọc CHÍNH XÁC NGUYÊN VĂN các trang Sách Giáo Viên đính kèm (Khối lớp ${grade || ''}${pageRangeLabel ? `, ${pageRangeLabel}` : ''}) và trích xuất đầy đủ thành 1 đơn vị bài học chuẩn JSON.

NGUYÊN TẮC BẮT BUỘC (TUYỆT ĐỐI KHÔNG VI PHẠM):
1. TRÍCH XUẤT NGUYÊN VĂN 100% từ SGV: tên bài, chủ đề, số tiết, số trang SGV, mục tiêu, chuẩn bị, khởi động, trò chơi bổ trợ khởi động (tên, mục đích, chuẩn bị, cách chơi), từng động tác/kĩ thuật ở mục 2. Kiến thức mới (đúng nguyên văn TTCB, Khẩu lệnh, từng nhịp 1-8 hoặc từng bước/giai đoạn thực hiện), câu hỏi làm quen, bước hình thành động tác, tổ chức luyện tập, trò chơi vận động (tên, mục đích, chuẩn bị, cách chơi, các trường hợp phạm quy), bài tập phát triển thể lực, đáp án & gợi ý mục 4. Vận dụng, và bảng IV. Gợi ý đánh giá (Hoàn thành tốt / Hoàn thành / Chưa hoàn thành).
2. TUYỆT ĐỐI KHÔNG tự bịa thêm kỹ thuật động tác, không tự sáng tạo tên trò chơi khác, không thay đổi luật chơi so với trang SGV.
3. Tạo mảng keywords gồm 3–6 cụm từ khóa đặc trưng nhất của bài học để hệ thống nhận diện tự động theo PPCT.
${cleanText ? `\nVăn bản phụ trợ trích từ PDF:\n${cleanText}` : ''}`
    });

    const response = await aiClient.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: { parts },
      config: {
        systemInstruction:
          'Bạn là bộ trích xuất nguyên văn Sách Giáo Viên Giáo dục Thể chất Tiểu học Việt Nam. Chỉ trích xuất chính xác nội dung có trong tài liệu, tuyệt đối không sáng tạo thêm.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            topic: { type: Type.STRING, description: 'Tên Chủ đề (VD: Chủ đề 1: Đội hình đội ngũ)' },
            lessonNumber: { type: Type.INTEGER, description: 'Số thứ tự bài trong chủ đề' },
            title: { type: Type.STRING, description: 'Tên bài học đầy đủ (VD: Bài 1: ...)' },
            periods: { type: Type.INTEGER, description: 'Số tiết dự kiến trong SGV (mặc định 2)' },
            sgvPages: { type: Type.STRING, description: 'Khoảng trang SGV (VD: Tr. 23–26)' },
            keywords: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Các cụm từ khóa chính của tên bài và động tác'
            },
            objectives: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            },
            preparation: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            },
            warmupExercises: { type: Type.STRING },
            warmupGame: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                purpose: { type: Type.STRING },
                preparation: { type: Type.STRING },
                rules: { type: Type.STRING },
                fouls: { type: Type.STRING }
              }
            },
            movements: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  ttcb: { type: Type.STRING },
                  command: { type: Type.STRING },
                  execution: { type: Type.STRING }
                }
              }
            },
            introQuestions: { type: Type.STRING },
            formationSteps: { type: Type.STRING },
            practiceOrg: { type: Type.STRING },
            practiceGame: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                purpose: { type: Type.STRING },
                preparation: { type: Type.STRING },
                rules: { type: Type.STRING },
                fouls: { type: Type.STRING }
              }
            },
            fitnessExercises: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            },
            applicationGuide: { type: Type.STRING },
            evaluationRubric: {
              type: Type.OBJECT,
              properties: {
                htt: { type: Type.STRING },
                ht: { type: Type.STRING },
                cht: { type: Type.STRING }
              }
            }
          }
        }
      }
    });

    const jsonText = (response.text || '').trim();
    if (!jsonText) {
      return res.status(502).json({
        success: false,
        error: 'AI không trả về dữ liệu trích xuất từ trang SGV. Vui lòng thử lại với trang rõ nét hơn.'
      });
    }

    const parsed = JSON.parse(jsonText);
    const parsedGrade = Number(grade) >= 1 && Number(grade) <= 5 ? (Number(grade) as 1 | 2 | 3 | 4 | 5) : 3;

    const lesson = {
      id: `sgv_custom_g${parsedGrade}_${Date.now()}`,
      grade: parsedGrade,
      topic: parsed.topic || 'Chủ đề SGV',
      lessonNumber: Number(parsed.lessonNumber) || 1,
      title: parsed.title || 'Bài học trích xuất từ SGV',
      periods: Number(parsed.periods) || 2,
      sgvPages: parsed.sgvPages || pageRangeLabel || '',
      source: 'uploaded-sgv-pdf',
      keywords: Array.isArray(parsed.keywords) ? parsed.keywords.filter(Boolean) : [],
      objectives: Array.isArray(parsed.objectives) ? parsed.objectives.filter(Boolean) : [],
      preparation: Array.isArray(parsed.preparation) ? parsed.preparation.filter(Boolean) : [],
      warmupExercises: parsed.warmupExercises || '',
      warmupGame: {
        name: parsed.warmupGame?.name || '',
        purpose: parsed.warmupGame?.purpose || '',
        preparation: parsed.warmupGame?.preparation || '',
        rules: parsed.warmupGame?.rules || '',
        fouls: parsed.warmupGame?.fouls || ''
      },
      movements: Array.isArray(parsed.movements)
        ? parsed.movements.map((m: any) => ({
            name: m?.name || '',
            ttcb: m?.ttcb || '',
            command: m?.command || '',
            execution: m?.execution || ''
          }))
        : [],
      introQuestions: parsed.introQuestions || '',
      formationSteps: parsed.formationSteps || '',
      practiceOrg: parsed.practiceOrg || '',
      practiceGame: {
        name: parsed.practiceGame?.name || '',
        purpose: parsed.practiceGame?.purpose || '',
        preparation: parsed.practiceGame?.preparation || '',
        rules: parsed.practiceGame?.rules || '',
        fouls: parsed.practiceGame?.fouls || ''
      },
      fitnessExercises: Array.isArray(parsed.fitnessExercises) ? parsed.fitnessExercises.filter(Boolean) : [],
      applicationGuide: parsed.applicationGuide || '',
      evaluationRubric: {
        htt: parsed.evaluationRubric?.htt || '',
        ht: parsed.evaluationRubric?.ht || '',
        cht: parsed.evaluationRubric?.cht || ''
      }
    };

    return res.json({
      success: true,
      source: 'gemini-sgv-ocr',
      lesson
    });
  } catch (err: any) {
    console.error('[parse-sgv-lesson] error:', err?.message || err);
    return res.status(500).json({
      success: false,
      error: `Không thể phân tích trang SGV: ${err?.message || 'Lỗi máy chủ AI'}`
    });
  }
});

// ============================================================================
// SGK PDF STRUCTURE ANALYZER (GRADES 1–12: TIỂU HỌC, THCS, THPT)
// ============================================================================
app.post('/api/ai/parse-sgk-structure', async (req: Request, res: Response) => {
  if (!aiClient) {
    return res.status(503).json({
      success: false,
      error: 'Dịch vụ AI phân tích mục lục SGK chưa được cấu hình GEMINI_API_KEY trên máy chủ.'
    });
  }
  const result = await analyzeSgkStructureWithGemini(aiClient, req.body || {});
  if (result.success) {
    return res.status(200).json({ success: true, structure: result.structure });
  }
  return res.status(result.status || 502).json({
    success: false,
    error: result.error || 'Không thể phân tích cấu trúc SGK.'
  });
});

// =========================================================================
// OPEN EDUCATIONAL RESOURCES (OER) PLATFORM SEARCH: Free / Login-Only Upload
// =========================================================================
function sanitizeExternalHttpUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 500) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '0.0.0.0' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host === '169.254.169.254'
    ) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

app.post('/api/resources/search-upload-platforms', async (req: Request, res: Response) => {
  const rawQuery = typeof req.body?.query === 'string' ? req.body.query.trim().slice(0, 160) : '';
  const filterMode = typeof req.body?.filterMode === 'string' ? req.body.filterMode : 'all';

  const searchQuery =
    rawQuery ||
    'hệ thống học liệu kho giáo án cho phép tải lên chia sẻ giáo án miễn phí hoặc đăng nhập tài khoản';

  if (!aiClient) {
    return res.json({
      success: true,
      source: 'curated_offline',
      query: searchQuery,
      summary:
        'Hiển thị danh sách các hệ thống học liệu đã kiểm chứng cho phép tải lên giáo án miễn phí hoặc chỉ cần tài khoản đăng nhập.',
      platforms: [],
      groundingSources: []
    });
  }

  try {
    const filterInstruction =
      filterMode === 'vietnam'
        ? 'Ưu tiên các hệ thống, cổng học liệu và cộng đồng giáo viên tại Việt Nam.'
        : filterMode === 'international'
        ? 'Ưu tiên các kho học liệu mở (OER) quốc tế uy tín hỗ trợ chia sẻ giáo án miễn phí.'
        : filterMode === 'free_open'
        ? 'Chỉ chọn các nền tảng hoàn toàn miễn phí để đăng tải và chia sẻ giáo án (không thu phí đăng bài).'
        : filterMode === 'login_only'
        ? 'Chỉ chọn các nền tảng chỉ yêu cầu đăng ký/đăng nhập tài khoản giáo viên hoặc thành viên miễn phí để tải giáo án lên.'
        : 'Bao gồm cả hệ thống học liệu tại Việt Nam và quốc tế cho phép đăng tải miễn phí hoặc chỉ cần tài khoản đăng nhập.';

    const prompt = `Bạn là chuyên gia công nghệ giáo dục. Hãy tìm kiếm trên web các hệ thống học liệu số, kho bài giảng và cổng chia sẻ giáo án phù hợp với yêu cầu sau của giáo viên môn Giáo dục Thể chất tiểu học:
Từ khóa tìm kiếm: "${searchQuery}"
Điều kiện lọc bắt buộc: ${filterInstruction}
QUAN TRỌNG:
- CHỈ liệt kê các trang web/hệ thống thực sự tồn tại trên web, cho phép giáo viên tải lên/chia sẻ giáo án miễn phí hoặc chỉ cần đăng nhập tài khoản (KHÔNG đưa vào các trang bắt buộc trả phí VIP mới được đăng tải).
- Ghi rõ tên hệ thống, URL chính thức (https://...), khu vực ("vn" hoặc "global"), hình thức yêu cầu tài khoản ("free_login" nếu đăng ký tài khoản miễn phí, "edu_account" nếu dùng tài khoản ngành/trường, "open_cc" nếu mở theo giấy phép CC), định dạng file hỗ trợ (ví dụ .docx, .pdf, .pptx), và 2-3 bước tải lên ngắn gọn.

Trả về kết quả gồm phần tóm tắt ngắn 1-2 câu và một khối JSON hợp lệ bọc trong \`\`\`json ... \`\`\` theo cấu trúc:
{
  "summary": "Tóm tắt ngắn gọn kết quả tìm kiếm",
  "platforms": [
    {
      "name": "Tên hệ thống học liệu",
      "url": "https://...",
      "uploadUrl": "https://...",
      "region": "vn" | "global",
      "accessType": "free_login" | "edu_account" | "open_cc",
      "accessLabel": "Miễn phí · Chỉ cần đăng nhập",
      "acceptedFormats": [".docx", ".pdf"],
      "description": "Mô tả ngắn 1-2 câu về khả năng tải lên giáo án",
      "uploadSteps": ["Bước 1...", "Bước 2..."]
    }
  ]
}`;

    const response = await aiClient.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }]
      }
    });

    const rawText = (response.text || '').trim();
    let parsedSummary = '';
    let parsedPlatforms: any[] = [];

    const jsonMatch = rawText.match(/```json\s*([\s\S]*?)```/i) || rawText.match(/\{[\s\S]*"platforms"[\s\S]*\}/);
    if (jsonMatch) {
      try {
        const jsonCandidate = jsonMatch[1] ? jsonMatch[1] : jsonMatch[0];
        const parsed = JSON.parse(jsonCandidate);
        if (typeof parsed?.summary === 'string') parsedSummary = parsed.summary.trim();
        if (Array.isArray(parsed?.platforms)) parsedPlatforms = parsed.platforms;
      } catch {
        // Fallback to grounding chunks below if JSON formatting varied
      }
    }

    const sanitizedPlatforms = parsedPlatforms
      .map((item, idx) => {
        const safeUrl = sanitizeExternalHttpUrl(item?.url);
        const safeUpload = sanitizeExternalHttpUrl(item?.uploadUrl) || safeUrl;
        if (!safeUrl || !item?.name) return null;
        return {
          id: `live_${idx}_${Date.now()}`,
          name: String(item.name).slice(0, 120),
          url: safeUrl,
          uploadUrl: safeUpload || safeUrl,
          region: item.region === 'global' ? 'global' : 'vn',
          accessType:
            item.accessType === 'edu_account' || item.accessType === 'open_cc'
              ? item.accessType
              : 'free_login',
          accessLabel: String(item.accessLabel || 'Miễn phí · Chỉ cần đăng nhập').slice(0, 80),
          acceptedFormats: Array.isArray(item.acceptedFormats)
            ? item.acceptedFormats.slice(0, 6).map((f: unknown) => String(f).slice(0, 16))
            : ['.docx', '.pdf'],
          description: String(item.description || '').slice(0, 280),
          uploadSteps: Array.isArray(item.uploadSteps)
            ? item.uploadSteps.slice(0, 5).map((s: unknown) => String(s).slice(0, 180))
            : []
        };
      })
      .filter(Boolean);

    const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    const seenUris = new Set<string>();
    const groundingSources = chunks
      .map((chunk: any) => {
        const safeUri = sanitizeExternalHttpUrl(chunk?.web?.uri);
        if (!safeUri || seenUris.has(safeUri)) return null;
        seenUris.add(safeUri);
        return {
          title: String(chunk?.web?.title || safeUri).slice(0, 120),
          uri: safeUri
        };
      })
      .filter(Boolean);

    return res.json({
      success: true,
      source: 'gemini_google_search',
      query: searchQuery,
      summary:
        parsedSummary ||
        `Đã tìm thấy ${sanitizedPlatforms.length} hệ thống học liệu và ${groundingSources.length} nguồn web phù hợp với từ khóa "${searchQuery}".`,
      platforms: sanitizedPlatforms,
      groundingSources
    });
  } catch (err: any) {
    console.warn('[search-upload-platforms] fallback notice:', err?.message || err);
    return res.json({
      success: true,
      source: 'curated_fallback',
      query: searchQuery,
      summary:
        'Tạm thời chưa truy vấn trực tuyến được — đang hiển thị các hệ thống học liệu đã kiểm chứng sẵn có trong ứng dụng.',
      platforms: [],
      groundingSources: []
    });
  }
});

// =========================================================================
// HỌC LIỆU SỐ GDTC AI: Reference Image -> HD Image (gemini-nano-banana-2.1)
// & HD PE Demonstration Video (gemini-omni-1.2-flash via Interactions API)
// =========================================================================
interface HocLieuVideoJob {
  id: string;
  status: 'running' | 'completed' | 'failed';
  createdAt: number;
  completedAt?: number;
  videoBuffer?: Buffer;
  rawVideoBuffer?: Buffer;
  mimeType?: string;
  watermarked?: boolean;
  hasVoiceover?: boolean;
  hasBgm?: boolean;
  sceneCount?: number;
  durationSec?: number;
  resolution?: VideoResolutionOption;
  aspectRatio?: '16:9' | '9:16';
  interactionId?: string;
  canExtend?: boolean;
  teacherVoice?: TeacherVoiceGender;
  bgmMood?: PeBgmMood;
  educationLevel?: string;
  teacherScript?: string;
  motionPreset?: string;
  stepHoldSeconds?: number;
  progressLabel?: string;
  error?: string;
  model: string;
}

function resolveWatermarkPngPath(): string | null {
  const candidates = [
    path.join(__dirname, 'public', 'assets', 'smartplan-watermark.png'),
    path.join(process.cwd(), 'public', 'assets', 'smartplan-watermark.png'),
    path.join(__dirname, 'dist', 'assets', 'smartplan-watermark.png')
  ];
  for (const p of candidates) {
    try {
      if (fs.existsSync(p) && fs.statSync(p).isFile()) return p;
    } catch {}
  }
  return null;
}

async function burnSmartPlanVideoWatermark(
  rawMp4: Buffer
): Promise<{ buffer: Buffer; watermarked: boolean }> {
  const wmPath = resolveWatermarkPngPath();
  if (!wmPath || !rawMp4 || rawMp4.length < 1024) {
    return { buffer: rawMp4, watermarked: false };
  }

  const stamp = `${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
  const inFile = path.join(os.tmpdir(), `hlv_in_${stamp}.mp4`);
  const outFile = path.join(os.tmpdir(), `hlv_out_${stamp}.mp4`);

  try {
    await fs.promises.writeFile(inFile, rawMp4);
    await new Promise<void>((resolve, reject) => {
      execFile(
        'ffmpeg',
        [
          '-y',
          '-i',
          inFile,
          '-i',
          wmPath,
          '-filter_complex',
          "[1:v][0:v]scale2ref=w='min(max(main_w*0.21,175),560)':h='ow/mdar'[wm][base];[base][wm]overlay=W-w-max(14\\,W*0.018):H-h-max(14\\,H*0.022)[outv]",
          '-map',
          '[outv]',
          '-map',
          '0:a?',
          '-c:v',
          'libx264',
          '-preset',
          'veryfast',
          '-crf',
          '20',
          '-threads',
          '0',
          '-pix_fmt',
          'yuv420p',
          '-c:a',
          'copy',
          '-movflags',
          '+faststart',
          outFile
        ],
        { timeout: 120000, maxBuffer: 10 * 1024 * 1024 },
        (err) => {
          if (err) reject(err);
          else resolve();
        }
      );
    });

    const outBuf = await fs.promises.readFile(outFile);
    if (outBuf.length > 1024) {
      return { buffer: outBuf, watermarked: true };
    }
    return { buffer: rawMp4, watermarked: false };
  } catch (err: any) {
    console.warn('[hoc-lieu/watermark-video] ffmpeg fallback to raw MP4:', err?.message || err);
    return { buffer: rawMp4, watermarked: false };
  } finally {
    fs.promises.unlink(inFile).catch(() => {});
    fs.promises.unlink(outFile).catch(() => {});
  }
}

const hocLieuVideoJobs = new Map<string, HocLieuVideoJob>();

function cleanupExpiredHocLieuVideoJobs(): void {
  const cutoff = Date.now() - 30 * 60 * 1000;
  for (const [id, job] of hocLieuVideoJobs.entries()) {
    if (job.createdAt < cutoff) {
      hocLieuVideoJobs.delete(id);
    }
  }
}

function getHocLieuAiClient(): GoogleGenAI | null {
  const liveKey = process.env.GEMINI_API_KEY;
  if (liveKey && liveKey !== 'MY_GEMINI_API_KEY') {
    return new GoogleGenAI({
      apiKey: liveKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build'
        }
      }
    });
  }
  return aiClient;
}

// Dedicated v1beta client required by gemini-omni-1.2-flash Interactions API, TTS, and Lyria preview models on @google/genai >= 3.x
function getHocLieuVideoAiClient(): { client: GoogleGenAI; apiKey: string } | null {
  const liveKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!liveKey || liveKey === 'MY_GEMINI_API_KEY') return null;
  return {
    apiKey: liveKey,
    client: new GoogleGenAI({
      apiKey: liveKey,
      apiVersion: 'v1beta',
      httpOptions: {
        apiVersion: 'v1beta',
        headers: {
          'User-Agent': 'aistudio-build'
        }
      }
    })
  };
}

function extractVideoFromInteraction(interaction: any): { data?: string; uri?: string; mime_type?: string } | null {
  if (interaction?.output_video?.data || interaction?.output_video?.uri) {
    return interaction.output_video;
  }
  for (const step of interaction?.steps ?? []) {
    if (step?.type === 'model_output') {
      for (const block of step?.content ?? []) {
        if (block?.type === 'video' && (block?.data || block?.uri)) {
          return block;
        }
      }
    }
  }
  return null;
}

function formatGeminiErrorForClient(err: any): { status: number; message: string } {
  const rawStatus = Number(err?.status || err?.code || 500);
  const rawMsg = String(err?.message || err || 'Lỗi kết nối dịch vụ AI');
  if (rawStatus === 403 || rawMsg.includes('PERMISSION_DENIED') || rawMsg.includes('API_KEY_INVALID')) {
    return {
      status: 403,
      message:
        'Khóa API chưa hợp lệ hoặc chưa có quyền truy cập mô hình này. Vui lòng kiểm tra GEMINI_API_KEY trong Settings > Secrets.'
    };
  }
  const lowerMsg = rawMsg.toLowerCase();
  if (lowerMsg.includes('spending cap') || lowerMsg.includes('spend cap')) {
    return {
      status: 429,
      message:
        'Dự án Google Cloud / API Key hiện đã chạm hạn mức chi tiêu tháng (Monthly spending cap) nên máy chủ AI tạm khóa lượt tạo video. Thầy/cô vui lòng tăng Spend Cap trong Google AI Studio / Google Cloud Billing hoặc đổi sang API Key khác rồi thử lại.'
    };
  }
  if (
    rawStatus === 429 ||
    rawMsg.includes('RESOURCE_EXHAUSTED') ||
    lowerMsg.includes('rate exceeded') ||
    lowerMsg.includes('rate limit') ||
    lowerMsg.includes('too many requests') ||
    lowerMsg.includes('quota')
  ) {
    return {
      status: 429,
      message:
        'Đã vượt giới hạn số lượt gọi AI trong phút (Rate exceeded). Hệ thống AI chỉ cho phép tạo một số lượng video nhất định mỗi phút — thầy/cô vui lòng đợi 30–60 giây rồi bấm thử lại cảnh này (các cảnh đã tạo xong vẫn được giữ nguyên).'
    };
  }
  if (rawStatus === 503 || rawMsg.includes('UNAVAILABLE') || lowerMsg.includes('high demand') || lowerMsg.includes('overloaded')) {
    return {
      status: 503,
      message:
        'Máy chủ mô hình AI đang quá tải tạm thời (503). Thầy/cô hãy chọn chế độ Miễn phí (Vector SGK · Gemini 4 Hydrogen) để tạo hình ngay hoặc thử lại sau 15–30 giây.'
    };
  }
  if (rawStatus === 404 || rawMsg.includes('NOT_FOUND')) {
    return {
      status: 404,
      message: `Không tìm thấy mô hình AI yêu cầu: ${rawMsg}`
    };
  }
  return {
    status: rawStatus >= 400 && rawStatus < 600 ? rawStatus : 500,
    message: rawMsg
  };
}

function parseSafePerformerType(raw: unknown): PePerformerType {
  if (raw === 'thay_giao' || raw === 'co_giao' || raw === 'ca_lop') return raw;
  return 'hoc_sinh';
}

function parseSafePeBgmMood(raw: unknown, fallback: PeBgmMood = 'none'): PeBgmMood {
  if (
    raw === 'featured_remix' ||
    raw === 'upbeat_primary' ||
    raw === 'energetic_sport' ||
    raw === 'custom_file' ||
    raw === 'none'
  ) {
    return raw;
  }
  return fallback;
}

function parseSafeCustomAudioPayload(raw: any): { data: string; mimeType?: string } | null {
  if (typeof raw === 'string' && raw.trim().length > 64) {
    return { data: raw.trim() };
  }
  if (raw && typeof raw === 'object' && typeof raw.data === 'string' && raw.data.trim().length > 64) {
    return {
      data: String(raw.data).trim(),
      mimeType: raw.mimeType ? String(raw.mimeType) : undefined
    };
  }
  return null;
}

function getEducationLevelPeContext(level: string, performerType: PePerformerType = 'hoc_sinh'): string {
  const studentGroup =
    level === 'thpt'
      ? 'Vietnamese high school students (grades 10-12, age 16-18) wearing matching Vietnamese school PE uniforms'
      : level === 'thcs'
        ? 'Vietnamese middle school students (grades 6-9, age 12-15) wearing matching Vietnamese school PE uniforms'
        : 'Vietnamese primary school students (grades 1-5, age 7-10) wearing matching Vietnamese primary school PE uniforms';

  if (performerType === 'thay_giao') {
    return 'ONE athletic, friendly Vietnamese adult male PE teacher (Thầy giáo GDTC, age 28-38) wearing a neat sporty collared PE polo shirt, dark athletic track pants/shorts, white sneakers, and a sports whistle on a lanyard, demonstrating crisp textbook-standard technique';
  }
  if (performerType === 'co_giao') {
    return 'ONE athletic, friendly Vietnamese adult female PE teacher (Cô giáo GDTC, age 26-36, hair neatly tied in a ponytail) wearing a neat sporty collared PE polo shirt, athletic track pants/shorts, white sneakers, and a sports whistle on a lanyard, demonstrating crisp textbook-standard technique';
  }
  if (performerType === 'ca_lop') {
    return `A FULL VIETNAMESE PE CLASS practicing in unison: 12-16 ${studentGroup} arranged in 3 crisp, evenly spaced rows on a bright sunlit school courtyard with ONE Vietnamese PE teacher in front-center leading the rhythm; everyone performs the exact same movement synchronized together`;
  }

  if (level === 'thpt') {
    return 'Vietnamese high school student/athlete (grades 10-12, age 16-18) wearing neat Vietnamese school PE sportswear (clean polo/t-shirt, athletic shorts/track pants, sports sneakers)';
  }
  if (level === 'thcs') {
    return 'Vietnamese middle school student (grades 6-9, age 12-15) wearing neat Vietnamese school PE uniform (short-sleeve PE shirt, dark athletic shorts, white sports sneakers)';
  }
  return 'Vietnamese primary school student (grades 1-5, age 7-10) wearing neat Vietnamese primary school PE uniform (clean collared PE shirt, navy athletic shorts, white sneakers)';
}

app.post('/api/hoc-lieu/analyze-reference', async (req: Request, res: Response) => {
  const client = getHocLieuAiClient();
  if (!client) {
    return res.status(503).json({
      error: 'Chưa cấu hình GEMINI_API_KEY trên máy chủ. Vui lòng kiểm tra Settings > Secrets.'
    });
  }

  try {
    const { referenceImage, educationLevel = 'primary', sportTopic = '', language = 'vi' } = req.body || {};
    const isEnLang = String(language).toLowerCase() === 'en';
    const parsedImg = extractBase64Data(referenceImage);
    if (!parsedImg) {
      return res.status(400).json({
        error: isEnLang
          ? 'Please upload or choose a valid reference image (PNG/JPG/WebP).'
          : 'Vui lòng tải lên hoặc chọn một ảnh tham chiếu hợp lệ (PNG/JPG/WebP).'
      });
    }

    const levelLabel = isEnLang
      ? educationLevel === 'thpt'
        ? 'High School (Grades 10–12)'
        : educationLevel === 'thcs'
          ? 'Middle School (Grades 6–9)'
          : 'Primary School (Grades 1–5)'
      : educationLevel === 'thpt'
        ? 'THPT (Lớp 10–12)'
        : educationLevel === 'thcs'
          ? 'THCS (Lớp 6–9)'
          : 'Tiểu học (Lớp 1–5)';

    const promptText = isEnLang
      ? `You are a senior Physical Education (PE) curriculum specialist for ${levelLabel}${sportTopic ? `, topic: ${sportTopic}` : ''}.
Carefully inspect this reference image and analyze the exact movement technique or active PE game, biomechanics, court spacing, and equipment.
Return a strict JSON object with ALL text fields written in clear, natural international English (zero Vietnamese text):
- contentCategory: "game" (active relay/group game) or "technique" (movement/skill demonstration).
- title: Short clear PE lesson/drill title (max 10 words, English).
- suggestedTopic: Pick the closest topic from: Calisthenics & Posture, Formations & Marching, Track & Field, Soccer, Volleyball, Basketball, Badminton, Agility & Balance, Active PE Games.
- postureAnalysis: 2–3 sentences describing body posture, joint angles, court markings, spacing, and equipment visible in the reference image.
- keyTeachingPoints: 2–3 sentences highlighting key coaching cues, tempo, safety notes, and common mistakes to avoid.
- sgkTechnicalGuide: 4 clear numbered lines: (1) Setup & Spacing; (2) Teacher Whistle/Voice Cues; (3) Step-by-Step Execution; (4) Safety & Finish.
- teacherCommandScript: Short, energetic PE teacher spoken coaching cue for a 8–12s video clip (18–26 English words).
- imagePrompt: Precise 2–3 sentence English visual prompt to recreate this PE posture/drill with clean school court lines and accurate anatomy (no extra unrelated equipment).
- videoPrompt: Precise 2–3 sentence English motion prompt describing smooth, realistic PE movement from ready stance through full execution with wide stable camera framing.
- sceneBible: Object locking settingDescription, allowedEquipment (array), forbiddenElements (array), charactersAndFormation, and physicsAndTempo (all in English).
- storyboardScenes: Array of 2–3 connected scenes (title, role, duration, visualPrompt, teacherScript) in English.`
      : `Bạn là Tổng chủ biên & chuyên gia Sách Giáo Viên (SGV) Giáo dục thể chất (GDTC) phổ thông Việt Nam chuẩn Chương trình GDPT 2018 cấp ${levelLabel}${sportTopic ? `, chuyên đề ${sportTopic}` : ''}.
Hãy quan sát THẬT KỸ ảnh tham chiếu này và phân tích NGHIÊM NGẶT theo đúng luật chơi / kỹ thuật trong Sách giáo viên GDTC, quy luật vật lý thực tế, thể chất, thể lực, không gian và bối cảnh sân trường Việt Nam.

NGUYÊN TẮC BẮT BUỘC (KHÔNG ĐƯỢC VI PHẠM):
1. PHÂN LOẠI CHÍNH XÁC BẢN CHẤT BÀI HỌC (contentCategory):
   - "game" (Trò chơi vận động — VD: Cướp cờ, Chạy tiếp sức, Mèo đuổi chuột, Nhảy ô, Ném bóng trúng đích, Chuyền bóng nhanh...):
     + Tốc độ thực hiện PHẢI NHANH NHẸN, LINH HOẠT, PHẢN XẠ CHÍNH XÁC, TỐC ĐỘ THẬT ĐÚNG TÍNH CHẤT TRÒ CHƠI (VD Cướp cờ: 2 học sinh ở 2 đội phải chạy bứt tốc lao vào vòng tròn giữa sân để phán đoán, giành giật nhanh lá cờ và chạy rút về vạch an toàn đội mình — TUYỆT ĐỐI KHÔNG đi bộ chậm rãi!).
     + Chỉ vẽ đúng sân chơi, số học sinh, đội hình và dụng cụ có trong luật chơi SGV (VD Cướp cờ chỉ có 2 vạch giới hạn song song của 2 đội, 1 vòng tròn giữa sân, 1 lá cờ đỏ — KHÔNG thêm vạch "Đích", KHÔNG thêm cọc nấm cam, KHÔNG bịa ra cảnh đi vòng trụ!).
   - "technique" (Thị phạm kỹ thuật động tác — VD: Bài thể dục, Đội hình đội ngũ, Điền kinh, Bóng đá, Bóng rổ, Bóng chuyền, Cầu lông, Đá cầu, Bài tập đi/chạy vượt chướng ngại vật...):
     + Nếu ảnh tham chiếu có nhiều nhịp/cử động (Nhịp 1, Nhịp 2, Nhịp 3...): PHẢI phân tích tách bạch từng nhịp một (nêu rõ chân nào bước, chân nào đứng trụ yên, gối khuỵu hay thẳng, tay co hay dang ngang, lòng bàn tay hướng đâu) theo đúng mô tả trong tranh SGK.
     + Trong videoPrompt: BẮT BUỘC mô tả theo nhịp TÁCH TỪNG CỬ ĐỘNG DỨT KHOÁT → KẾT THÚC MỖI CỬ ĐỘNG DỪNG GIỮ TƯ THẾ ĐỨNG YÊN 3 GIÂY (hai bàn chân đặt sát mặt sân hoàn toàn đứng yên, tuyệt đối không nhấp chân hay bước qua lại liên tục) rồi mới chuyển dứt khoát sang cử động tiếp theo cho đến hết động tác!
     + Lần 1 (Phân cảnh 1 - role "slow_breakdown"): Thị phạm CHẬM RÃI, tách rõ từng cử động chuẩn SGV và dừng giữ tĩnh ~3 giây cuối mỗi cử động để học sinh quan sát rõ góc khớp, tư thế, biên độ tay chân.
     + Lần 2 (Phân cảnh 2 - role "realtime_flow"): Thực hiện LIỀN MẠCH, DỨT KHOÁT Ở TỐC ĐỘ THỰC TẾ ngoài sân tập (bước chân chắc chắn, không nhấp chân thừa).
     + Chỉ có Phân cảnh 3 (role "return_finish") NẾU bài tập trong SGV thực sự có quy định vòng về vạch xuất phát (VD đi vượt chướng ngại vật vòng về XP). Nếu là kỹ thuật tại chỗ (vươn thở, tay ngực, đệm bóng, đá cầu tại chỗ...) thì CHỈ tạo ĐÚNG 2 phân cảnh, TUYỆT ĐỐI KHÔNG bịa thêm cảnh đi vòng trụ thừa!
2. CHỐNG BỊA ĐẶT BỐI CẢNH & DỤNG CỤ (ANTI-HALLUCINATION):
   - Liệt kê chính xác danh sách dụng cụ & vạch kẻ được phép có (allowedEquipment) và danh sách vật thể CẤM xuất hiện (forbiddenElements — luôn cấm khung thành bóng đá, cột bóng rổ, lưới bóng chuyền, cọc nấm/vật cản thừa nếu không thuộc bài học này).
3. TÍNH NHẤT QUÁN ĐỒNG BỘ GIỮA CÁC PHÂN CẢNH:
   - Toàn bộ các phân cảnh PHẢI diễn ra trên CÙNG MỘT SÂN TẬP, CÙNG GÓC MÁY CỐ ĐỊNH, CÙNG ĐỘI HÌNH & HỌC SINH, nối tiếp liên tục như một thước phim quay liền mạch.
4. CỰ LY SÂN BÃI THỰC TẾ CHUẨN SGV (CHỐNG CO NGẮN KHOẢNG CÁCH THEO TRANH SGK):
   - Tranh minh họa SGK thường vẽ nén khoảng cách cho vừa trang sách — khi lập kịch bản video, BẮT BUỘC quy đổi ra CỰ LY THỰC TẾ ngoài sân trường (VD trò chơi chạy tiếp sức / trao gậy tiếp sức / chạy con thoi: vạch CB cách XP 1–1,5m, vạch XP cách chóp nón quay đầu 8–10m; kéo lùi góc máy toàn cảnh rộng để học sinh chạy thực tế 6–8 bước dài mỗi lượt, KHÔNG đặt chóp nón sát vạch XP chỉ 2–3m!).
5. LỜI KHẨU LỆNH GIÁO VIÊN NGẮN GỌN ĐÚNG KHUNG GIÂY (KHÔNG TRÀN TIẾNG):
   - Cảnh 5s–6s: tối đa 10–15 từ tiếng Việt dứt khoát, rõ ràng.
   - Cảnh 8s–10s: tối đa 15–22 từ tiếng Việt ngắn gọn, đúng trọng tâm SGV (hô "Chuẩn bị — Bắt đầu!" sớm để khớp chuyển động thực tế).

Trả về JSON gồm đầy đủ các trường sau:
- contentCategory: "game" hoặc "technique".
- title: Tên ngắn gọn chuẩn SGV của trò chơi / kỹ thuật (tiếng Việt, tối đa 10 từ).
- suggestedTopic: Chọn 1 chuyên đề khớp nhất trong danh sách: Bài thể dục, Đội hình đội ngũ, Điền kinh, Bóng đá, Bóng chuyền, Bóng rổ, Cầu lông, Đá cầu, Trò chơi vận động.
- postureAnalysis: Phân tích chi tiết không gian sân bãi, cự ly thực tế chuẩn SGV (bằng mét), đội hình, dụng cụ và kỹ thuật / luật chơi thực tế trong ảnh tham chiếu (2-4 câu tiếng Việt).
- keyTeachingPoints: Yêu cầu thể chất/tốc độ thực tế, điểm trọng tâm sư phạm và các lỗi sai cần tránh (2-3 câu tiếng Việt).
- sgkTechnicalGuide: Hướng dẫn chuẩn Sách giáo viên GDTC gồm 4 mục rõ ràng trên từng dòng: (1) Chuẩn bị sân bãi, cự ly (mét) & đội hình; (2) Khẩu lệnh / Hiệu lệnh GV; (3) Cách thực hiện / Luật chơi chuẩn SGV (nêu rõ từng nhịp/cử động hoặc tốc độ thực tế); (4) Kết thúc & quy tắc hợp lệ (tuyệt đối không thêm chi tiết ngoài SGV).
- teacherCommandScript: Lời dẫn + khẩu lệnh ngắn gọn, súc tích cho video đơn (18–28 từ tiếng Việt, hô khẩu lệnh bắt đầu dứt khoát, khớp bản chất trò chơi hoặc kỹ thuật).
- imagePrompt: Mô tả chính xác hình ảnh học liệu GDTC chuẩn xác theo đúng bối cảnh, đội hình và dụng cụ trong ảnh tham chiếu (tiếng Việt, 2-3 câu, không thêm đồ vật ngoài SGV).
- videoPrompt: Mô tả chuyển động thực tế chuẩn SGV cho video đơn (Nếu là kỹ thuật nhiều nhịp: ghi rõ từng cử động dứt khoát theo thứ tự Nhịp 1, Nhịp 2, Nhịp 3... và kết thúc mỗi cử động dừng giữ tư thế hoàn toàn đứng yên 3 giây, 2 chân đặt chắc trên sân không di chuyển thừa; nếu là trò chơi/chạy tiếp sức: nêu rõ cự ly sân thực tế 8–10m, kéo góc máy toàn cảnh rộng, đứng chuẩn bị 2 giây rồi chạy bứt tốc thực tế, chỉ dùng đúng dụng cụ SGV, 2-4 câu tiếng Việt).
- sceneBible: Hồ sơ khóa cứng bối cảnh chung cho mọi phân cảnh gồm:
  + settingDescription: Mô tả 1 sân trường Việt Nam rộng thoáng, sạch sẽ cố định với góc máy toàn cảnh rộng (cấm khung thành/cột rổ thừa).
  + allowedEquipment: Mảng chuỗi liệt kê CHỈ những vạch kẻ & dụng cụ thực sự có trong bài SGV này.
  + forbiddenElements: Mảng chuỗi liệt kê những vật thể CẤM xuất hiện (VD: khung thành bóng đá, cột bóng rổ, cọc nấm cam thừa, vạch XP/Đích nếu bài không dùng...).
  + charactersAndFormation: Khóa cứng số lượng học sinh, độ tuổi, đồng phục và đội hình đứng cố định cho mọi phân cảnh.
  + physicsAndTempo: Quy luật vật lý, cự ly khoảng cách chuẩn SGV bằng mét (VD vạch CB cách XP 1,5m; XP cách chóp nón 8–10m) và tốc độ vận động thực tế của bài học này.
- storyboardScenes: Mảng 2 đến 3 phân cảnh LIÊN KẾT LIỀN MẠCH với nhau trên CÙNG MỘT SÂN VÀ ĐỘI HÌNH:
  + Nếu contentCategory === "game": Đúng 3 cảnh nối tiếp (1: role "game_setup", 6s — đội hình chuẩn bị & hiệu lệnh; 2: role "game_action", 10s — diễn biến lượt chơi ở tốc độ nhanh trên đủ cự ly 8–10m thực tế; 3: role "game_finish", 6s — ghi điểm/trao gậy/về vạch an toàn & kết thúc lượt chơi hợp lệ trên CÙNG sân đó).
  + Nếu contentCategory === "technique": Cảnh 1 (role "slow_breakdown", 6s–8s — thị phạm chậm & phân tích từng pha chuẩn SGV); Cảnh 2 (role "realtime_flow", 8s–10s — thực hiện liền mạch nhịp nhàng ở tốc độ thực tế trên CÙNG sân và học sinh đó); chỉ thêm Cảnh 3 (role "return_finish", 6s) nếu bài SGV thực sự có pha vòng về vị trí cũ.`;

    const analyzeRequestPayload = {
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: parsedImg.mimeType,
              data: parsedImg.data
            }
          },
          {
            text: promptText
          }
        ]
      },
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            contentCategory: { type: Type.STRING },
            title: { type: Type.STRING },
            suggestedTopic: { type: Type.STRING },
            postureAnalysis: { type: Type.STRING },
            keyTeachingPoints: { type: Type.STRING },
            sgkTechnicalGuide: { type: Type.STRING },
            teacherCommandScript: { type: Type.STRING },
            imagePrompt: { type: Type.STRING },
            videoPrompt: { type: Type.STRING },
            sceneBible: {
              type: Type.OBJECT,
              properties: {
                settingDescription: { type: Type.STRING },
                allowedEquipment: { type: Type.ARRAY, items: { type: Type.STRING } },
                forbiddenElements: { type: Type.ARRAY, items: { type: Type.STRING } },
                charactersAndFormation: { type: Type.STRING },
                physicsAndTempo: { type: Type.STRING }
              }
            },
            storyboardScenes: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  role: { type: Type.STRING },
                  duration: { type: Type.STRING },
                  visualPrompt: { type: Type.STRING },
                  teacherScript: { type: Type.STRING }
                }
              }
            }
          }
        }
      }
    };

    let response: any;
    try {
      response = await client.models.generateContent({
        model: 'gemini-4-neon',
        ...analyzeRequestPayload
      });
    } catch (neonErr: any) {
      const m = String(neonErr?.message || '').toLowerCase();
      if (m.includes('spending cap') || m.includes('spend cap')) throw neonErr;
      console.warn('[hoc-lieu/analyze-reference] gemini-4-neon fallback to gemini-4-hydrogen:', neonErr?.message || neonErr);
      response = await client.models.generateContent({
        model: 'gemini-4-hydrogen',
        ...analyzeRequestPayload
      });
    }

    const parsed = JSON.parse((response.text || '{}').trim());
    const resolvedCategory: PeContentCategory = detectPeContentCategory(
      String(parsed.suggestedTopic || sportTopic || ''),
      `${parsed.title || ''} ${parsed.postureAnalysis || ''}`,
      parsed.contentCategory === 'game' || parsed.contentCategory === 'technique'
        ? parsed.contentCategory
        : undefined
    );

    const allowedRoles = new Set([
      'slow_breakdown',
      'realtime_flow',
      'game_setup',
      'game_action',
      'game_finish',
      'intro_ready',
      'main_technique',
      'return_finish'
    ]);
    const allowedSceneDurs = new Set(['5s', '6s', '8s', '10s', '12s', '15s']);
    const rawScenes = Array.isArray(parsed.storyboardScenes) ? parsed.storyboardScenes : [];
    const normalizedScenes = rawScenes
      .slice(0, 6)
      .map((sc: any, idx: number) => {
        const defaultRole: VideoSceneRole =
          resolvedCategory === 'game'
            ? idx === 0
              ? 'game_setup'
              : idx === 1
                ? 'game_action'
                : 'game_finish'
            : idx === 0
              ? 'slow_breakdown'
              : idx === 1
                ? 'realtime_flow'
                : 'return_finish';
        const defaultTitle =
          resolvedCategory === 'game'
            ? idx === 0
              ? 'Cảnh 1: Đội hình chuẩn bị & Hiệu lệnh bắt đầu'
              : idx === 1
                ? 'Cảnh 2: Lượt chơi thực tế (Nhanh, chính xác)'
                : 'Cảnh 3: Ghi điểm & Kết thúc lượt chơi đúng luật'
            : idx === 0
              ? 'Cảnh 1: Thị phạm chậm & Phân tích kỹ thuật chuẩn SGV'
              : idx === 1
                ? 'Cảnh 2: Thực hiện liền mạch nhịp nhàng tốc độ thực tế'
                : 'Cảnh 3: Hoàn tất động tác đúng quy định SGV';
        return {
          title: String(sc?.title || '').trim() || defaultTitle,
          role: allowedRoles.has(String(sc?.role)) ? String(sc.role) : defaultRole,
          duration: allowedSceneDurs.has(String(sc?.duration))
            ? String(sc.duration)
            : resolvedCategory === 'game'
              ? idx === 1
                ? '8s'
                : '5s'
              : idx === 0
                ? '6s'
                : idx === 1
                  ? '8s'
                  : '5s',
          visualPrompt: String(sc?.visualPrompt || '').trim(),
          teacherScript: String(sc?.teacherScript || '').trim()
        };
      })
      .filter((s: any) => s.visualPrompt || s.teacherScript);

    const rawBible = parsed.sceneBible && typeof parsed.sceneBible === 'object' ? parsed.sceneBible : {};
    const sceneBible: PeSceneBible = {
      contentCategory: resolvedCategory,
      settingDescription: String(rawBible.settingDescription || '').trim(),
      allowedEquipment: Array.isArray(rawBible.allowedEquipment)
        ? rawBible.allowedEquipment.map((x: any) => String(x || '').trim()).filter(Boolean).slice(0, 12)
        : [],
      forbiddenElements: Array.isArray(rawBible.forbiddenElements)
        ? rawBible.forbiddenElements.map((x: any) => String(x || '').trim()).filter(Boolean).slice(0, 12)
        : [],
      charactersAndFormation: String(rawBible.charactersAndFormation || '').trim(),
      physicsAndTempo: String(rawBible.physicsAndTempo || '').trim()
    };

    return res.json({
      success: true,
      contentCategory: resolvedCategory,
      title: String(parsed.title || '').trim(),
      suggestedTopic: String(parsed.suggestedTopic || '').trim(),
      postureAnalysis: String(parsed.postureAnalysis || '').trim(),
      keyTeachingPoints: String(parsed.keyTeachingPoints || '').trim(),
      sgkTechnicalGuide: String(parsed.sgkTechnicalGuide || '').trim(),
      teacherCommandScript: String(parsed.teacherCommandScript || '').trim(),
      imagePrompt: String(parsed.imagePrompt || '').trim(),
      videoPrompt: String(parsed.videoPrompt || '').trim(),
      sceneBible,
      storyboardScenes: normalizedScenes
    });
  } catch (err: any) {
    console.error('[hoc-lieu/analyze-reference] error:', err?.message || err);
    const formatted = formatGeminiErrorForClient(err);
    return res.status(formatted.status).json({ error: formatted.message });
  }
});

function resolvePeSvgDimensions(aspectRatio: string, imageSize: string): { width: number; height: number } {
  const scale = imageSize === '4K' ? 2 : imageSize === '2K' ? 1.3333 : 1;
  const baseMap: Record<string, [number, number]> = {
    '4:3': [1200, 900],
    '1:1': [1024, 1024],
    '16:9': [1280, 720],
    '3:4': [900, 1200],
    '9:16': [720, 1280]
  };
  const [bw, bh] = baseMap[aspectRatio] || baseMap['4:3'];
  return {
    width: Math.round(bw * scale),
    height: Math.round(bh * scale)
  };
}

function extractAndSanitizeSvgMarkup(rawText: string, width: number, height: number): string | null {
  if (!rawText) return null;
  const cleaned = rawText
    .replace(/```(?:svg|xml|html)?/gi, '')
    .replace(/```/g, '')
    .trim();
  const svgMatch = /<svg\b[\s\S]*?<\/svg>/i.exec(cleaned);
  if (!svgMatch) return null;
  let svg = svgMatch[0]
    .replace(/<script\b[\s\S]*?<\/script>/gi, '')
    .replace(/<foreignObject\b[\s\S]*?<\/foreignObject>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/(?:xlink:)?href\s*=\s*(?:"(?:javascript:|https?:|\/\/)[^"]*"|'(?:javascript:|https?:|\/\/)[^']*')/gi, '');

  const openTagMatch = /^<svg\b([^>]*)>/i.exec(svg);
  if (!openTagMatch) return null;
  let attrs = openTagMatch[1];
  if (!/\bxmlns\s*=/i.test(attrs)) {
    attrs += ' xmlns="http://www.w3.org/2000/svg"';
  }
  if (!/\bviewBox\s*=/i.test(attrs)) {
    attrs += ` viewBox="0 0 ${width} ${height}"`;
  }
  if (/\bwidth\s*=/i.test(attrs)) {
    attrs = attrs.replace(/\bwidth\s*=\s*(?:"[^"]*"|'[^']*')/i, `width="${width}"`);
  } else {
    attrs += ` width="${width}"`;
  }
  if (/\bheight\s*=/i.test(attrs)) {
    attrs = attrs.replace(/\bheight\s*=\s*(?:"[^"]*"|'[^']*')/i, `height="${height}"`);
  } else {
    attrs += ` height="${height}"`;
  }
  svg = `<svg${attrs}>${svg.slice(openTagMatch[0].length)}`;
  return svg;
}

app.post('/api/hoc-lieu/generate-image', async (req: Request, res: Response) => {
  const client = getHocLieuAiClient();
  if (!client) {
    return res.status(503).json({
      error: 'Chưa cấu hình GEMINI_API_KEY trên máy chủ. Vui lòng kiểm tra Settings > Secrets.'
    });
  }

  try {
    const {
      referenceImage,
      prompt = '',
      stylePreset = 'sgk_vector',
      educationLevel = 'primary',
      performerType = 'hoc_sinh',
      sportTopic = '',
      aspectRatio = '4:3',
      imageSize = '2K',
      imageEngine = 'free_vector',
      language = 'vi'
    } = req.body || {};
    const isEnLang = String(language).toLowerCase() === 'en';
    const resolvedEngine = String(imageEngine) === 'lite_image' ? 'lite_image' : 'free_vector';

    const parsedImg = referenceImage ? extractBase64Data(referenceImage) : null;
    if (!parsedImg && !String(prompt).trim()) {
      return res.status(400).json({
        error: isEnLang
          ? 'Please upload a reference image or describe the PE exercise.'
          : 'Vui lòng chọn ảnh tham chiếu hoặc nhập mô tả động tác GDTC.'
      });
    }

    const allowedRatios = new Set(['1:1', '3:4', '4:3', '9:16', '16:9']);
    const allowedSizes = new Set(['1K', '2K', '4K']);
    const safeRatio = allowedRatios.has(String(aspectRatio)) ? String(aspectRatio) : '4:3';
    const safeSize = allowedSizes.has(String(imageSize)) ? String(imageSize) : '2K';
    const safePerformer = parseSafePerformerType(performerType);

    const subjectDesc = isEnLang
      ? safePerformer === 'thay_giao'
        ? 'An athletic adult male Physical Education teacher wearing a clean sports polo shirt, athletic shorts, sneakers, and a whistle lanyard'
        : safePerformer === 'co_giao'
          ? 'An athletic adult female Physical Education teacher wearing a clean sports t-shirt, track pants, sneakers, and a whistle lanyard'
          : safePerformer === 'ca_lop'
            ? `A diverse international school PE class (12–16 ${educationLevel === 'thpt' ? 'high school' : educationLevel === 'thcs' ? 'middle school' : 'elementary'} students in neat sports t-shirts and sneakers in tidy rows) guided by 1 PE teacher`
            : `An energetic ${educationLevel === 'thpt' ? 'high school (ages 15–17)' : educationLevel === 'thcs' ? 'middle school (ages 11–14)' : 'primary school (ages 7–10)'} student wearing neat PE sports t-shirt, athletic shorts, and sneakers`
      : getEducationLevelPeContext(String(educationLevel), safePerformer);

    const styleInstructions: Record<string, string> = isEnLang
      ? {
          sgk_vector:
            'Clean, crisp international Physical Education textbook illustration on pure bright white background (#FFFFFF), sharp vector-like ink outlines, vibrant flat-shaded colors, anatomically accurate limb angles, subtle directional motion arrows if helpful, ZERO watermarks, 300 DPI print clarity.',
          photo_court:
            'Crisp educational sports illustration on a bright sunlit international school sports court / gymnasium with painted court lines, natural daylight, authentic athletic proportions, clean uncluttered background, ZERO watermarks.',
          sequence_4beat:
            'Clean educational Physical Education 4-step movement breakdown sheet on pure white background, arranged left-to-right in 4 clear sequential poses showing the exact biomechanical progression of the exercise, subtle curved red/blue motion arrows showing limb trajectory, crisp textbook illustration style.',
          poster_print:
            'High-contrast large-format printable PE gym wall chart illustration (poster quality, 300 DPI crispness), clean studio background, bold silhouette and accurate joint alignment, vivid colors.'
        }
      : {
          sgk_vector:
            'Clean, crisp Vietnamese Physical Education textbook educational illustration (chuẩn tranh SGK GDPT 2018), pure bright white background (#FFFFFF), ultra-sharp clean vector-like ink outlines, vibrant flat-shaded colors, anatomically accurate limb angles, clear subtle directional arrows if helpful, zero watermarks, print-ready 300 DPI clarity.',
          photo_court:
            'Crisp educational sports visual on a clean sunny Vietnamese school sports courtyard / gymnasium with painted court lines, sharp focus on exact body posture and technique, natural daylight, authentic athletic proportions, clean uncluttered background, zero watermarks.',
          sequence_4beat:
            'Clean educational Physical Education 4-step movement breakdown sheet on pure white background, arranged left-to-right in 4 clear sequential poses showing the exact biomechanical progression of the exercise, subtle curved red/blue motion arrows showing limb trajectory, crisp textbook illustration style.',
          poster_print:
            'High-contrast large-format printable PE wall chart illustration (40x60cm poster quality, 300 DPI crispness), pure clean studio background, bold clear silhouette and accurate joint/limb alignment, vivid colors, professional Vietnamese PE visual aid style.'
        };

    const selectedStyle = styleInstructions[String(stylePreset)] || styleInstructions.sgk_vector;
    const topicClause = sportTopic ? `Sport / PE topic: ${sportTopic}.` : '';
    const userInstructions = String(prompt).trim();

    const performerOverrideLine = isEnLang
      ? ''
      : safePerformer === 'thay_giao'
        ? 'IMPORTANT CHARACTER OVERRIDE: Depict the adult Vietnamese MALE PE teacher (Thầy giáo GDTC) performing the exact textbook posture and equipment instead of a student.'
        : safePerformer === 'co_giao'
          ? 'IMPORTANT CHARACTER OVERRIDE: Depict the adult Vietnamese FEMALE PE teacher (Cô giáo GDTC) performing the exact textbook posture and equipment instead of a student.'
          : safePerformer === 'ca_lop'
            ? 'IMPORTANT FORMATION OVERRIDE: Depict a WHOLE VIETNAMESE CLASS (multiple students in tidy rows + 1 PE teacher in front) performing the exact movement in synchronized unison.'
            : '';

    const fullPrompt = [
      parsedImg
        ? isEnLang
          ? 'Strictly preserve the exact physical education exercise posture, body geometry, limb angles, equipment, and painted court markings shown in the attached reference image, while upgrading visual quality into a crisp, clean international Physical Education teaching visual.'
          : 'Strictly preserve the exact physical education exercise posture, body geometry, limb angles, equipment, and ALL painted ground/court markings (starting line "XP", straight/zigzag/curved path lines, lanes, cones, obstacles, baskets, finish/turnaround line "Đích") shown in the attached reference image, while upgrading visual quality into a professional Vietnamese Physical Education (GDTC) digital teaching visual.'
        : isEnLang
          ? 'Create a professional, anatomically accurate international Physical Education teaching illustration with crisp painted white court lines and clear spacing markers when applicable.'
          : 'Create a professional, anatomically accurate Vietnamese Physical Education (GDTC) teaching illustration with crisp, clearly visible painted white court lines and exercise markings on the ground when applicable.',
      `Subject: ${subjectDesc}.`,
      performerOverrideLine,
      topicClause,
      userInstructions ? `Specific movement, court markings & details: ${userInstructions}.` : '',
      'Court & spatial accuracy: If the exercise uses a track, course, starting line, path line, or obstacles, draw crisp painted court lines and clear markers directly on the ground so students can follow the exact path.',
      `Visual style & quality: ${selectedStyle}`
    ]
      .filter(Boolean)
      .join('\n');

    // ENGINE 1 (DEFAULT · 100% FREE TIER): Gemini 4 Hydrogen high-detail Vector Textbook Illustration
    if (resolvedEngine === 'free_vector') {
      const dims = resolvePeSvgDimensions(safeRatio, safeSize);
      const svgSystemInstruction = [
        'You are an award-winning Physical Education textbook vector illustrator (chuyên gia vẽ tranh minh họa SGK GDTC chuẩn 300 DPI).',
        'Your job is to output ONLY one complete, self-contained, richly detailed SVG illustration (<svg xmlns="http://www.w3.org/2000/svg" ...>...</svg>).',
        'QUALITY STANDARDS:',
        '- NEVER draw crude stick figures! Draw expressive, well-proportioned illustrated human characters using layered smooth <path>, <ellipse>, <circle>, <rect>, and <linearGradient> shapes: head, neat hair, friendly face, collared PE sports shirt, athletic shorts, distinct upper/lower arms & legs with natural knee/elbow bends, hands, athletic sneakers, and soft elliptical ground shadows.',
        '- Accurately depict the exact exercise posture, relay game formation, equipment (balls, hoops, cones, boxes, flags, batons, nets), and court ground lines (such as "XP", "Đích", lanes, circles) matching the user prompt and any attached reference image.',
        '- Include clean curved directional motion arrows (with <defs><marker> arrowheads) in vibrant red/blue when showing movement trajectory or relay paths.',
        '- If stylePreset is "sequence_4beat", organize the canvas into 4 neat left-to-right framed panels (1, 2, 3, 4) showing the exact 4-step biomechanical sequence.',
        '- Use crisp textbook ink outlines (stroke="#1e293b", stroke-width="2.5" to "4", stroke-linecap="round", stroke-linejoin="round") and harmonious vibrant flat-shaded colors.',
        '- Return ONLY valid raw <svg>...</svg> markup with zero markdown explanations or extra text.'
      ].join('\n');

      const svgPrompt = [
        `Canvas viewBox: "0 0 ${dims.width} ${dims.height}" (aspect ratio ${safeRatio}, crisp ${safeSize} vector export).`,
        `Style preset: ${String(stylePreset)}.`,
        fullPrompt,
        'Output ONLY the complete <svg ...>...</svg> markup now.'
      ].join('\n\n');

      const interactionInput: Array<any> = [];
      if (parsedImg) {
        interactionInput.push({
          type: 'image',
          mime_type: parsedImg.mimeType,
          data: parsedImg.data
        });
      }
      interactionInput.push({ type: 'text', text: svgPrompt });

      const interaction = await client.interactions.create({
        model: 'gemini-4-hydrogen',
        system_instruction: svgSystemInstruction,
        input: interactionInput,
        store: false
      });

      const rawSvgText = interaction.output_text || '';
      const sanitizedSvg = extractAndSanitizeSvgMarkup(rawSvgText, dims.width, dims.height);
      if (!sanitizedSvg) {
        return res.status(502).json({
          error: isEnLang
            ? 'Free Vector AI did not return a valid illustration. Please adjust the movement description and try again.'
            : 'Mô hình vẽ miễn phí chưa trả về đồ họa hợp lệ ở lượt này. Thầy/cô vui lòng thử bấm tạo lại nhé.'
        });
      }

      const svgBase64 = Buffer.from(sanitizedSvg, 'utf-8').toString('base64');
      return res.json({
        success: true,
        imageDataUrl: `data:image/svg+xml;base64,${svgBase64}`,
        mimeType: 'image/svg+xml',
        model: 'gemini-4-hydrogen (Miễn phí · Vector SGK)',
        engine: 'free_vector',
        resolution: safeSize,
        aspectRatio: safeRatio,
        notes: isEnLang
          ? 'Generated with Free-Tier Gemini 4 Hydrogen Vector Engine (infinite crisp scaling).'
          : 'Đã tạo bằng mô hình Miễn phí 0đ (Gemini 4 Hydrogen Vector SGK — sắc nét chuẩn in 2K/4K).'
      });
    }

    // ENGINE 2 (OPTIONAL): Lightweight Raster AI via gemini-3.1-flash-lite-image (replaces overloaded gemini-nano-banana-3)
    const interactionInput: Array<any> = [];
    if (parsedImg) {
      interactionInput.push({
        type: 'image',
        mime_type: parsedImg.mimeType,
        data: parsedImg.data
      });
    }
    interactionInput.push({ type: 'text', text: fullPrompt });

    let interaction: any = null;
    let lastErr: any = null;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        interaction = await client.interactions.create({
          model: 'gemini-3.1-flash-lite-image',
          input: interactionInput,
          response_format: {
            type: 'image',
            aspect_ratio: safeRatio as any
          },
          store: false
        });
        lastErr = null;
        break;
      } catch (e: any) {
        lastErr = e;
        const status = Number(e?.status || e?.code || 0);
        const msg = String(e?.message || '').toLowerCase();
        if (attempt === 0 && (status === 503 || msg.includes('unavailable') || msg.includes('high demand'))) {
          await new Promise((r) => setTimeout(r, 1600));
          continue;
        }
        throw e;
      }
    }
    if (lastErr) throw lastErr;

    let imageDataUrl = '';
    let mimeType = 'image/png';
    let notes = '';

    const outImg = interaction?.output_image;
    if (outImg?.data) {
      mimeType = outImg.mime_type || 'image/png';
      imageDataUrl = `data:${mimeType};base64,${outImg.data}`;
    } else {
      for (const step of interaction?.steps ?? []) {
        if (step?.type === 'model_output') {
          for (const block of step?.content ?? []) {
            if (block?.type === 'image' && block?.data && !imageDataUrl) {
              mimeType = block.mime_type || 'image/png';
              imageDataUrl = `data:${mimeType};base64,${block.data}`;
            } else if (block?.type === 'text' && block?.text) {
              notes += block.text;
            }
          }
        }
      }
    }

    if (!imageDataUrl) {
      return res.status(502).json({
        error: 'Mô hình AI không trả về dữ liệu hình ảnh. Vui lòng điều chỉnh mô tả động tác hoặc chuyển sang chế độ Miễn phí (Vector SGK) và thử lại.'
      });
    }

    return res.json({
      success: true,
      imageDataUrl,
      mimeType,
      model: 'gemini-3.1-flash-lite-image',
      engine: 'lite_image',
      resolution: safeSize,
      aspectRatio: safeRatio,
      notes: notes.trim()
    });
  } catch (err: any) {
    console.error('[hoc-lieu/generate-image] error:', err?.message || err);
    const formatted = formatGeminiErrorForClient(err);
    return res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/hoc-lieu/generate-free-video', async (req: Request, res: Response) => {
  const client = getHocLieuAiClient();
  if (!client) {
    return res.status(503).json({
      error: 'Chưa cấu hình GEMINI_API_KEY trên máy chủ. Vui lòng kiểm tra Settings > Secrets.'
    });
  }

  try {
    const {
      referenceImage,
      prompt = '',
      title = '',
      educationLevel = 'primary',
      performerType = 'hoc_sinh',
      sportTopic = '',
      aspectRatio = '16:9',
      duration = '10s',
      language = 'vi'
    } = req.body || {};

    const isEnLang = String(language).toLowerCase() === 'en';
    const parsedImg = referenceImage ? extractBase64Data(referenceImage) : null;
    if (!parsedImg && !String(prompt).trim() && !String(title).trim()) {
      return res.status(400).json({
        error: isEnLang
          ? 'Please upload a reference image or enter a PE exercise description.'
          : 'Vui lòng chọn ảnh tham chiếu hoặc nhập mô tả động tác GDTC.'
      });
    }

    const safeRatio: '16:9' | '9:16' = String(aspectRatio) === '9:16' ? '9:16' : '16:9';
    const dims = safeRatio === '9:16' ? { width: 720, height: 1280 } : { width: 1280, height: 720 };
    const safePerformer = parseSafePerformerType(performerType);
    const parsedDur = parseInt(String(duration || '10'), 10);
    const safeDurationSec = Number.isFinite(parsedDur) ? Math.max(8, Math.min(16, parsedDur)) : 10;

    const subjectDesc = isEnLang
      ? safePerformer === 'thay_giao'
        ? 'Athletic male PE teacher in sports polo, shorts, sneakers & whistle'
        : safePerformer === 'co_giao'
          ? 'Athletic female PE teacher in sports shirt, track pants, sneakers & whistle'
          : safePerformer === 'ca_lop'
            ? 'Neat row of school PE students with 1 PE teacher in front'
            : `${educationLevel === 'thpt' ? 'High school' : educationLevel === 'thcs' ? 'Middle school' : 'Primary school'} PE student in clean sports uniform & sneakers`
      : getEducationLevelPeContext(String(educationLevel), safePerformer);

    const systemInstruction = [
      'You are an expert Physical Education motion-storyboard illustrator creating a 4-keyframe animated instructional video sequence.',
      'Return ONLY a valid JSON object matching the schema with EXACTLY 4 sequential keyframes (stepNumber 1, 2, 3, 4).',
      'Each keyframe MUST contain a complete, self-contained, richly illustrated <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + dims.width + ' ' + dims.height + '" width="' + dims.width + '" height="' + dims.height + '">...</svg> showing the progressive motion across the 4 beats:',
      '- Step 1: Starting/Ready stance on a clean bright school court or white studio floor with painted court markings (XP / start line, cones, props).',
      '- Step 2: Initiation / Mid-action motion with clear limb progression and curved red/blue directional arrows (<defs><marker>).',
      '- Step 3: Peak execution / Key technical checkpoint with clear body geometry and active energy.',
      '- Step 4: Follow-through / Finish & recovery stance cleanly completing the drill or game.',
      'CRITICAL ART QUALITY:',
      '- Keep character identity, uniform colors, court background, and props CONSISTENT across all 4 frames so it plays smoothly like an animated demo!',
      '- NEVER draw stick figures — use smooth layered vector shapes (head, hair, face, collared PE shirt, shorts, bent arms/legs, sneakers, soft ground shadow).',
      isEnLang
        ? '- Write concise English step labels (<= 34 chars) and clear coaching cues (<= 88 chars).'
        : '- Viết nhãn nhịp tiếng Việt ngắn gọn (<= 34 ký tự, VD: "Nhịp 1 · Tư thế chuẩn bị") và phụ đề hướng dẫn kỹ thuật tiếng Việt dễ hiểu (<= 88 ký tự).'
    ].join('\n');

    const userText = [
      `Exercise / Game Title: ${String(title || sportTopic || 'PE Demonstration').trim()}`,
      `Topic: ${String(sportTopic || 'General PE').trim()}`,
      `Subject: ${subjectDesc}`,
      `Canvas: ${dims.width}x${dims.height} (${safeRatio})`,
      `Movement Details: ${String(prompt || title).trim()}`,
      'Generate the 4 sequential SVG keyframes + step labels + coaching cues in JSON now.'
    ].join('\n');

    const interactionInput: Array<any> = [];
    if (parsedImg) {
      interactionInput.push({
        type: 'image',
        mime_type: parsedImg.mimeType,
        data: parsedImg.data
      });
    }
    interactionInput.push({ type: 'text', text: userText });

    const interaction = await client.interactions.create({
      model: 'gemini-4-hydrogen',
      system_instruction: systemInstruction,
      input: interactionInput,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            videoTitle: { type: 'string' },
            frames: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  stepNumber: { type: 'integer' },
                  label: { type: 'string' },
                  cue: { type: 'string' },
                  svgMarkup: { type: 'string' }
                },
                required: ['stepNumber', 'label', 'cue', 'svgMarkup']
              }
            }
          },
          required: ['videoTitle', 'frames']
        }
      }
    });

    const parsed = JSON.parse((interaction.output_text || '{}').trim());
    const rawFrames = Array.isArray(parsed?.frames) ? parsed.frames.slice(0, 4) : [];
    const frames = rawFrames
      .map((f: any, idx: number) => {
        const cleanSvg = extractAndSanitizeSvgMarkup(String(f?.svgMarkup || ''), dims.width, dims.height);
        if (!cleanSvg) return null;
        return {
          stepNumber: Number(f?.stepNumber) || idx + 1,
          label: String(f?.label || (isEnLang ? `Step ${idx + 1}` : `Nhịp ${idx + 1}`)).trim().slice(0, 48),
          cue: String(f?.cue || '').trim().slice(0, 120),
          svgDataUrl: `data:image/svg+xml;base64,${Buffer.from(cleanSvg, 'utf-8').toString('base64')}`
        };
      })
      .filter(Boolean);

    if (frames.length === 0) {
      return res.status(502).json({
        error: isEnLang
          ? 'Free Video AI did not return valid animation frames. Please try again.'
          : 'Mô hình Video miễn phí chưa dựng được khung hình hợp lệ. Thầy/cô vui lòng bấm thử lại nhé.'
      });
    }

    return res.json({
      success: true,
      videoTitle: String(parsed?.videoTitle || title || sportTopic || 'Video Thị Phạm GDTC').trim(),
      frames,
      aspectRatio: safeRatio,
      durationSec: safeDurationSec,
      model: 'gemini-4-hydrogen (Miễn phí · Video 4 Nhịp)',
      engine: 'free_anim'
    });
  } catch (err: any) {
    console.error('[hoc-lieu/generate-free-video] error:', err?.message || err);
    const formatted = formatGeminiErrorForClient(err);
    return res.status(formatted.status).json({ error: formatted.message });
  }
});

function isRetryableOmniRateLimitErr(e: any): boolean {
  const s = Number(e?.status || e?.code || 0);
  const m = String(e?.message || e || '').toLowerCase();
  if (m.includes('spending cap') || m.includes('spend cap')) {
    return false;
  }
  return (
    s === 429 ||
    m.includes('rate exceeded') ||
    m.includes('rate limit') ||
    m.includes('resource_exhausted') ||
    m.includes('too many requests')
  );
}

async function createOmniVideoInteractionWithRetry(
  client: GoogleGenAI,
  payload: Record<string, any>,
  onProgress: (label: string) => void,
  resumeLabel: string
): Promise<any> {
  const retryDelaysSec = [18, 30];
  for (let attempt = 0; attempt <= retryDelaysSec.length; attempt++) {
    try {
      return await client.interactions.create(payload as any, { timeout: 360000 });
    } catch (createErr: any) {
      if (attempt < retryDelaysSec.length && isRetryableOmniRateLimitErr(createErr)) {
        const waitSec = retryDelaysSec[attempt];
        onProgress(
          `Máy chủ AI đang giới hạn lượt/phút — tự động chờ ${waitSec}s rồi thử lại (lần ${attempt + 1}/${retryDelaysSec.length})...`
        );
        await new Promise((r) => setTimeout(r, waitSec * 1000));
        onProgress(resumeLabel);
        continue;
      }
      throw createErr;
    }
  }
  throw new Error('Không thể kết nối máy chủ tạo video AI.');
}

async function downloadOmniVideoBuffer(
  interaction: any,
  apiKey: string
): Promise<{ buffer: Buffer; mimeType: string }> {
  const videoPart = extractVideoFromInteraction(interaction);
  let buf: Buffer | null = null;
  if (videoPart?.data) {
    buf = Buffer.from(videoPart.data, 'base64');
  } else if (videoPart?.uri) {
    const fetchHeaders: Record<string, string> = {};
    if (videoPart.uri.startsWith('https://generativelanguage.googleapis.com/')) {
      fetchHeaders['x-goog-api-key'] = apiKey;
    }
    const fetched = await fetch(videoPart.uri, { headers: fetchHeaders });
    if (!fetched.ok) {
      throw new Error(`Không tải được luồng video từ máy chủ AI (HTTP ${fetched.status}).`);
    }
    buf = Buffer.from(await fetched.arrayBuffer());
  }
  if (!buf || buf.length < 1024) {
    throw new Error('Mô hình video không trả về dữ liệu MP4. Vui lòng thử lại với mô tả ngắn gọn hơn.');
  }
  return { buffer: buf, mimeType: videoPart?.mime_type || 'video/mp4' };
}

async function mergeOmniExtensionSegment(
  prevBuf: Buffer,
  nextBuf: Buffer,
  resolution: VideoResolutionOption,
  aspectRatio: '16:9' | '9:16'
): Promise<Buffer> {
  const prevDur = await probeBufferDurationSec(prevBuf, 8);
  const nextDur = await probeBufferDurationSec(nextBuf, 8);
  if (nextDur >= prevDur + 3) {
    return nextBuf;
  }
  return concatRawVideoBuffers([prevBuf, nextBuf], resolution, aspectRatio);
}

function resolveOmniTurnPlan(durationStr: string): string[] {
  if (durationStr === '20s') return ['10s', '10s'];
  if (durationStr === '25s') return ['15s', '10s'];
  if (durationStr === '30s') return ['10s', '10s', '10s'];
  const allowedSingle = new Set(['5s', '6s', '8s', '10s', '12s', '15s']);
  return [allowedSingle.has(durationStr) ? durationStr : '10s'];
}

app.post('/api/hoc-lieu/generate-video', async (req: Request, res: Response) => {
  const videoCtx = getHocLieuVideoAiClient();
  if (!videoCtx) {
    return res.status(503).json({
      error: 'Chưa cấu hình GEMINI_API_KEY trên máy chủ. Vui lòng kiểm tra Settings > Secrets.'
    });
  }
  const { client, apiKey } = videoCtx;

  cleanupExpiredHocLieuVideoJobs();

  const {
    referenceImage,
    continueFromJobId = '',
    prompt = '',
    motionPreset = 'step_hold_3s',
    stepHoldSeconds = 3,
    educationLevel = 'primary',
    performerType = 'hoc_sinh',
    sportTopic = '',
    aspectRatio = '16:9',
    duration = '10s',
    resolution = '720p',
    fullCourseReturn = false,
    teacherVoice = 'none',
    teacherScript = '',
    customVoiceAudio = null,
    bgmMood = 'none',
    customBgmAudio = null,
    bgmStartSec = 0,
    bgmVolume,
    sceneRole = 'single',
    contentCategory = '',
    sceneBible = null,
    courtDistance = 'auto',
    skipAudioMix = false
  } = req.body || {};

  // Seamless last-frame visual continuity chaining when generating Storyboard Scene 2..6 after Scene N-1
  let anchorImg = referenceImage ? extractBase64Data(referenceImage) : null;
  let isContinuationFromPrevScene = false;
  const cleanPrevJobId = String(continueFromJobId || '').trim();
  if (cleanPrevJobId) {
    const prevJob = hocLieuVideoJobs.get(cleanPrevJobId);
    const prevBuf = prevJob?.rawVideoBuffer || prevJob?.videoBuffer;
    if (prevJob && prevJob.status === 'completed' && prevBuf) {
      const extractedFrame = await extractLastFrameFromVideoBuffer(prevBuf);
      if (extractedFrame) {
        anchorImg = extractedFrame;
        isContinuationFromPrevScene = true;
      }
    }
  }

  if (!anchorImg && !String(prompt).trim()) {
    return res.status(400).json({
      error: 'Vui lòng chọn ảnh tham chiếu hoặc nhập mô tả động tác GDTC để tạo video.'
    });
  }

  const safeRatio: '16:9' | '9:16' = aspectRatio === '9:16' ? '9:16' : '16:9';
  const turnPlan = resolveOmniTurnPlan(String(duration || '10s'));
  const requestedTotalSec = turnPlan.reduce((sum, d) => sum + parseInt(d, 10), 0);
  const safeResolution: VideoResolutionOption =
    resolution === '4k' ? '4k' : resolution === '1080p' ? '1080p' : '720p';
  const includeFullCourseReturn = Boolean(fullCourseReturn);
  const safePerformer = parseSafePerformerType(performerType);
  const parsedCustomVoiceAudio = parseSafeCustomAudioPayload(customVoiceAudio);
  const parsedCustomBgmAudio = parseSafeCustomAudioPayload(customBgmAudio);
  const safeBgmStartSec = Math.max(0, Math.min(3600, Number(bgmStartSec) || 0));
  const safeBgmVolume =
    typeof bgmVolume === 'number' && Number.isFinite(bgmVolume)
      ? Math.max(0.05, Math.min(0.95, bgmVolume))
      : undefined;
  const safeVoice: TeacherVoiceGender =
    !skipAudioMix &&
    (teacherVoice === 'male' || teacherVoice === 'female' || teacherVoice === 'custom')
      ? teacherVoice
      : 'none';
  const safeBgm: PeBgmMood = skipAudioMix ? 'none' : parseSafePeBgmMood(bgmMood, 'none');
  const allowedSceneRoles = new Set<VideoSceneRole>([
    'single',
    'slow_breakdown',
    'realtime_flow',
    'game_setup',
    'game_action',
    'game_finish',
    'intro_ready',
    'main_technique',
    'return_finish'
  ]);
  const safeSceneRole: VideoSceneRole = allowedSceneRoles.has(sceneRole as VideoSceneRole)
    ? (sceneRole as VideoSceneRole)
    : 'single';
  const cleanTeacherScript = String(teacherScript || '').trim().slice(0, 900);

  const resolvedCategory: PeContentCategory = detectPeContentCategory(
    String(sportTopic || ''),
    String(prompt || ''),
    contentCategory === 'game' || contentCategory === 'technique' ? contentCategory : undefined
  );

  const parsedBible: PeSceneBible | null =
    sceneBible && typeof sceneBible === 'object'
      ? {
          contentCategory:
            sceneBible.contentCategory === 'game' || sceneBible.contentCategory === 'technique'
              ? sceneBible.contentCategory
              : resolvedCategory,
          settingDescription: String(sceneBible.settingDescription || '').trim(),
          allowedEquipment: Array.isArray(sceneBible.allowedEquipment)
            ? sceneBible.allowedEquipment.map((x: any) => String(x || '').trim()).filter(Boolean)
            : [],
          forbiddenElements: Array.isArray(sceneBible.forbiddenElements)
            ? sceneBible.forbiddenElements.map((x: any) => String(x || '').trim()).filter(Boolean)
            : [],
          charactersAndFormation: String(sceneBible.charactersAndFormation || '').trim(),
          physicsAndTempo: String(sceneBible.physicsAndTempo || '').trim()
        }
      : null;

  const allowedCourtDistances = new Set<PeCourtDistancePreset>([
    'auto',
    'compact',
    'standard_8m',
    'wide_12m'
  ]);
  const safeCourtDistance: PeCourtDistancePreset = allowedCourtDistances.has(
    courtDistance as PeCourtDistancePreset
  )
    ? (courtDistance as PeCourtDistancePreset)
    : 'auto';

  const safeMotionPreset = String(motionPreset || 'step_hold_3s');
  const safeHoldSeconds = Number.isFinite(Number(stepHoldSeconds))
    ? Math.max(1.5, Math.min(5, Number(stepHoldSeconds)))
    : 3;

  const subjectDesc = getEducationLevelPeContext(String(educationLevel), safePerformer);
  const fullVideoPrompt = buildStrictPeVideoPrompt({
    hasReferenceImage: Boolean(anchorImg),
    isContinuationFromPrevScene,
    subjectDesc,
    performerType: safePerformer,
    sportTopic: String(sportTopic || '').trim(),
    userInstructions: String(prompt).trim(),
    motionPreset: safeMotionPreset,
    safeRatio,
    fullCourseReturn: includeFullCourseReturn,
    sceneRole: safeSceneRole,
    contentCategory: resolvedCategory,
    sceneBible: parsedBible,
    willMixTeacherAudio: safeVoice !== 'none' || safeBgm !== 'none' || Boolean(skipAudioMix),
    courtDistance: safeCourtDistance,
    durationSec: requestedTotalSec,
    stepHoldSeconds: safeHoldSeconds
  });

  const resBadge = safeResolution === '4k' ? '4K Ultra HD' : safeResolution === '1080p' ? '1080p Full HD' : '720p HD';
  const jobId = `hlv_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
  const job: HocLieuVideoJob = {
    id: jobId,
    status: 'running',
    createdAt: Date.now(),
    resolution: safeResolution,
    aspectRatio: safeRatio,
    teacherVoice: safeVoice,
    bgmMood: safeBgm,
    educationLevel: String(educationLevel || 'primary'),
    teacherScript: cleanTeacherScript,
    motionPreset: safeMotionPreset,
    stepHoldSeconds: safeHoldSeconds,
    progressLabel:
      turnPlan.length > 1
        ? `Đang dựng video ${resBadge} (${requestedTotalSec}s nối dài tự động — Lượt 1/${turnPlan.length}: ${turnPlan[0]})...`
        : isContinuationFromPrevScene
          ? `Đang nối tiếp liền mạch ${resBadge} (${turnPlan[0]}) từ khung hình cuối cảnh trước...`
          : resolvedCategory === 'game'
            ? `Đang dựng cảnh Trò chơi vận động ${resBadge} (${turnPlan[0]}) chuẩn SGV...`
            : safeMotionPreset === 'step_hold_3s'
              ? `Đang dựng video tách từng cử động · dừng ${safeHoldSeconds}s (${resBadge} · ${turnPlan[0]})...`
              : `Đang dựng video thị phạm ${resBadge} (${turnPlan[0]}) chuẩn kỹ thuật SGV...`,
    model: 'gemini-omni-1.2-flash'
  };
  hocLieuVideoJobs.set(jobId, job);

  // Fire-and-forget server-side execution so client polls cleanly without proxy timeouts
  (async () => {
    try {
      // SPEED OPTIMIZATION: Pre-warm Teacher TTS voiceover + BGM track IN PARALLEL while Omni renders the video
      // so post-production has ZERO extra API wait once the MP4 completes!
      const prewarmVoicePromise: Promise<Buffer | null> =
        !parsedCustomVoiceAudio &&
        (safeVoice === 'male' || safeVoice === 'female') &&
        Boolean(cleanTeacherScript)
          ? synthesizePeTeacherVoiceWav(
              cleanTeacherScript,
              safeVoice,
              String(educationLevel || 'primary'),
              client
            ).catch(() => null)
          : Promise.resolve(null);

      const prewarmBgmPromise: Promise<string | null> =
        safeBgm === 'featured_remix' ||
        safeBgm === 'upbeat_primary' ||
        safeBgm === 'energetic_sport'
          ? getOrGeneratePeBgmFile(safeBgm, client, requestedTotalSec > 24).catch(() => null)
          : Promise.resolve(null);

      const inputPayload: any = anchorImg
        ? [
            {
              type: 'image',
              mime_type: anchorImg.mimeType,
              data: anchorImg.data
            },
            {
              type: 'text',
              text: fullVideoPrompt
            }
          ]
        : fullVideoPrompt;

      // Turn 1: Always set store: true to enable native multi-turn Video Extension (up to 30s)
      const firstInteraction = await createOmniVideoInteractionWithRetry(
        client,
        {
          model: 'gemini-omni-1.2-flash',
          input: inputPayload,
          background: false,
          store: true,
          stream: false,
          response_format: {
            type: 'video',
            aspect_ratio: safeRatio,
            duration: turnPlan[0],
            resolution: safeResolution
          }
        },
        (label) => {
          job.progressLabel = label;
        },
        `Đang tiếp tục dựng video ${resBadge} (${turnPlan[0]})...`
      );

      let currentInteractionId = String(firstInteraction?.id || '').trim();
      const firstMedia = await downloadOmniVideoBuffer(firstInteraction, apiKey);
      let rawVideoBuffer = firstMedia.buffer;
      let latestMimeType = firstMedia.mimeType;

      // Auto multi-turn native Video Extension for 20s / 25s / 30s single-shot production videos
      for (let turnIdx = 1; turnIdx < turnPlan.length; turnIdx++) {
        if (!currentInteractionId) break;
        const extDur = turnPlan[turnIdx];
        const isLastTurn = turnIdx === turnPlan.length - 1;
        job.progressLabel = `Đang nối dài mượt thêm +${extDur} chuẩn ${resBadge} (Lượt ${turnIdx + 1}/${turnPlan.length})...`;
        await new Promise((r) => setTimeout(r, 1200));

        const stepHoldExtClause =
          resolvedCategory !== 'game' && safeMotionPreset === 'step_hold_3s'
            ? `STRICTLY PRESERVE THE EXACT CRISP STEP-AND-HOLD CADENCE: snap sharply (~0.6s) into each remaining textbook beat sequentially, then FREEZE THE ENTIRE BODY COMPLETELY STILL for a full ${safeHoldSeconds}.0 seconds on each pose with BOTH sneaker soles planted flat and motionless on the ground (ZERO idle foot shuffling, ZERO bouncing, ZERO swaying).`
            : '';

        const continuationInstruction = [
          'SEAMLESS CONTINUOUS VIDEO EXTENSION — DO NOT CUT, DO NOT CHANGE CAMERA ANGLE, DO NOT ZOOM IN, DO NOT SHRINK COURT DISTANCE OR CHANGE STUDENTS.',
          'Continue smoothly from the exact final frame and motion momentum of the previous video on the exact same wide-angle Vietnamese schoolyard with the exact same students, uniforms, full-length painted court lines, cone positions, and SGV equipment whitelist.',
          stepHoldExtClause,
          resolvedCategory === 'game'
            ? isLastTurn
              ? 'Continue the authentic fast-paced Vietnamese PE movement game smoothly across the full 8–10m lane until the current round cleanly finishes with the runner crossing back to the safe team line and teammates cheering in formation.'
              : 'Continue the authentic fast-paced Vietnamese PE movement game smoothly across the full 8–10m lane with full-stride sprinting speed, crisp turns/handoffs, and strict solid-body physics.'
            : isLastTurn
              ? 'Continue the remaining textbook Vietnamese PE movement beats cleanly and finish in the proper SGV ending attention posture with both feet planted firmly and zero hallucinated props.'
              : 'Continue the next sequential textbook Vietnamese PE movement beats cleanly on the exact same court with crisp posture and grounded footwork.',
          'STRICTLY MAINTAIN SOLID-BODY PHYSICS (zero clipping), ZERO hallucinated soccer goals or extra cones, ZERO text overlays, SILENT ambient audio (no AI speech or music).'
        ]
          .filter(Boolean)
          .join('\n');

        const nextInteraction = await createOmniVideoInteractionWithRetry(
          client,
          {
            model: 'gemini-omni-1.2-flash',
            previous_interaction_id: currentInteractionId,
            input: continuationInstruction,
            background: false,
            store: true,
            stream: false,
            response_format: {
              type: 'video',
              aspect_ratio: safeRatio,
              duration: extDur,
              resolution: safeResolution
            }
          },
          (label) => {
            job.progressLabel = label;
          },
          `Đang hoàn thiện lượt nối dài ${turnIdx + 1}/${turnPlan.length} (+${extDur})...`
        );

        const nextMedia = await downloadOmniVideoBuffer(nextInteraction, apiKey);
        job.progressLabel = `Đang ghép liền mạch lượt ${turnIdx + 1}/${turnPlan.length}...`;
        rawVideoBuffer = await mergeOmniExtensionSegment(
          rawVideoBuffer,
          nextMedia.buffer,
          safeResolution,
          safeRatio
        );
        latestMimeType = nextMedia.mimeType || latestMimeType;
        if (nextInteraction?.id) {
          currentInteractionId = String(nextInteraction.id).trim();
        }
      }

      // Preserve clean raw clip so compose-video or extend-video can chain without double-watermarking
      job.rawVideoBuffer = rawVideoBuffer;
      job.interactionId = currentInteractionId || undefined;
      const [rawDurationSec, prewarmedVoiceBuf, prewarmedBgmPath] = await Promise.all([
        probeBufferDurationSec(rawVideoBuffer, requestedTotalSec),
        prewarmVoicePromise,
        prewarmBgmPromise
      ]);
      job.canExtend = Boolean(currentInteractionId) && rawDurationSec < 27;

      if (safeVoice !== 'none' || safeBgm !== 'none') {
        const mastered = await masterHocLieuVideoWithFfmpeg({
          clips: [
            {
              buffer: rawVideoBuffer,
              teacherScript: cleanTeacherScript,
              customAudio: safeVoice !== 'none' ? parsedCustomVoiceAudio : null,
              knownDurationSec: rawDurationSec
            }
          ],
          resolution: safeResolution,
          aspectRatio: safeRatio,
          teacherVoice: safeVoice,
          bgmMood: safeBgm,
          customBgmAudio: parsedCustomBgmAudio,
          bgmStartSec: safeBgmStartSec,
          bgmVolume: safeBgmVolume,
          educationLevel: String(educationLevel || 'primary'),
          applyWatermark: true,
          watermarkPath: resolveWatermarkPngPath(),
          v1betaClient: client,
          defaultClient: getHocLieuAiClient(),
          precomputedVoiceBuffers: prewarmedVoiceBuf ? [prewarmedVoiceBuf] : undefined,
          precomputedBgmPath: prewarmedBgmPath,
          onProgress: (label) => {
            job.progressLabel = label;
          }
        });
        job.videoBuffer = mastered.buffer;
        job.watermarked = mastered.watermarked;
        job.hasVoiceover = mastered.hasVoiceover;
        job.hasBgm = mastered.hasBgm;
        job.durationSec = mastered.durationSec;
        job.sceneCount = 1;
      } else {
        job.progressLabel = `Đang gắn logo bản quyền PE SmartPlan (${resBadge})...`;
        const stamped = await burnSmartPlanVideoWatermark(rawVideoBuffer);
        job.videoBuffer = stamped.buffer;
        job.watermarked = stamped.watermarked;
        job.hasVoiceover = false;
        job.hasBgm = false;
        job.durationSec = Math.round(rawDurationSec);
        job.sceneCount = 1;
      }

      job.mimeType = latestMimeType;
      job.status = 'completed';
      job.progressLabel = 'Hoàn tất!';
      job.completedAt = Date.now();
    } catch (err: any) {
      const formatted = formatGeminiErrorForClient(err);
      if (formatted.status === 429) {
        console.warn(`[hoc-lieu/generate-video:${jobId}] rate/quota limited:`, err?.message || err);
      } else {
        console.error(`[hoc-lieu/generate-video:${jobId}] error:`, err?.message || err);
      }
      job.status = 'failed';
      job.error = formatted.message;
      job.completedAt = Date.now();
    }
  })();

  return res.status(202).json({
    success: true,
    jobId,
    status: 'running',
    resolution: safeResolution,
    requestedDurationSec: requestedTotalSec,
    model: 'gemini-omni-1.2-flash'
  });
});

app.post('/api/hoc-lieu/extend-video', async (req: Request, res: Response) => {
  const videoCtx = getHocLieuVideoAiClient();
  if (!videoCtx) {
    return res.status(503).json({
      error: 'Chưa cấu hình GEMINI_API_KEY trên máy chủ. Vui lòng kiểm tra Settings > Secrets.'
    });
  }
  const { client, apiKey } = videoCtx;
  cleanupExpiredHocLieuVideoJobs();

  const {
    sourceJobId = '',
    extendDuration = '10s',
    continuationPrompt = '',
    teacherScript = '',
    teacherVoice,
    bgmMood,
    customBgmAudio = null,
    bgmStartSec = 0,
    bgmVolume,
    educationLevel
  } = req.body || {};

  const cleanSourceId = String(sourceJobId || '').trim();
  const sourceJob = hocLieuVideoJobs.get(cleanSourceId);
  if (!sourceJob || sourceJob.status !== 'completed' || !sourceJob.rawVideoBuffer) {
    return res.status(404).json({
      error: 'Không tìm thấy video gốc hoặc phiên lưu tạm đã hết hạn. Vui lòng tạo video mới.'
    });
  }
  if (!sourceJob.interactionId) {
    return res.status(400).json({
      error: 'Video này không hỗ trợ nối dài trực tiếp (ví dụ video ghép đa cảnh). Hãy dùng tính năng Ghép phân cảnh để thêm cảnh mới.'
    });
  }

  const currentDur = await probeBufferDurationSec(sourceJob.rawVideoBuffer, sourceJob.durationSec || 10);
  if (currentDur >= 28) {
    return res.status(400).json({
      error: 'Video đã đạt độ dài tối đa 30 giây của chế độ nối dài liền mạch. Thầy/cô có thể dùng chế độ Ghép phân cảnh để tạo bài giảng dài 60–90 giây.'
    });
  }

  const allowedExtDurs = new Set(['5s', '6s', '8s', '10s']);
  const safeExtDur = allowedExtDurs.has(String(extendDuration)) ? String(extendDuration) : '10s';
  const safeResolution: VideoResolutionOption = sourceJob.resolution || '1080p';
  const safeRatio: '16:9' | '9:16' = sourceJob.aspectRatio || '16:9';
  const safeVoice: TeacherVoiceGender =
    teacherVoice === 'male' || teacherVoice === 'female' || teacherVoice === 'none'
      ? teacherVoice
      : sourceJob.teacherVoice || 'none';
  const safeBgm: PeBgmMood = parseSafePeBgmMood(bgmMood, sourceJob.bgmMood || 'none');
  const parsedCustomBgmAudio = parseSafeCustomAudioPayload(customBgmAudio);
  const safeBgmStartSec = Math.max(0, Math.min(3600, Number(bgmStartSec) || 0));
  const safeBgmVolume =
    typeof bgmVolume === 'number' && Number.isFinite(bgmVolume)
      ? Math.max(0.05, Math.min(0.95, bgmVolume))
      : undefined;
  const safeEduLevel = String(educationLevel || sourceJob.educationLevel || 'primary');
  const combinedTeacherScript = [
    String(sourceJob.teacherScript || '').trim(),
    String(teacherScript || '').trim()
  ]
    .filter(Boolean)
    .join(' ')
    .slice(0, 1100);

  const jobId = `hlv_ext_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
  const job: HocLieuVideoJob = {
    id: jobId,
    status: 'running',
    createdAt: Date.now(),
    resolution: safeResolution,
    aspectRatio: safeRatio,
    teacherVoice: safeVoice,
    bgmMood: safeBgm,
    educationLevel: safeEduLevel,
    teacherScript: combinedTeacherScript,
    motionPreset: sourceJob.motionPreset,
    stepHoldSeconds: sourceJob.stepHoldSeconds,
    progressLabel: `Đang nối dài liền mạch thêm +${safeExtDur} (${safeResolution.toUpperCase()})...`,
    model: 'gemini-omni-1.2-flash'
  };
  hocLieuVideoJobs.set(jobId, job);

  (async () => {
    try {
      // Pre-warm combined TTS + BGM concurrently with Omni extension
      const prewarmVoicePromise: Promise<Buffer | null> =
        (safeVoice === 'male' || safeVoice === 'female') && Boolean(combinedTeacherScript)
          ? synthesizePeTeacherVoiceWav(combinedTeacherScript, safeVoice, safeEduLevel, client).catch(
              () => null
            )
          : Promise.resolve(null);
      const prewarmBgmPromise: Promise<string | null> =
        safeBgm === 'featured_remix' ||
        safeBgm === 'upbeat_primary' ||
        safeBgm === 'energetic_sport'
          ? getOrGeneratePeBgmFile(safeBgm, client, currentDur + parseInt(safeExtDur, 10) > 24).catch(
              () => null
            )
          : Promise.resolve(null);

      const userExtra = String(continuationPrompt || '').trim();
      const sourceHoldSec = sourceJob.stepHoldSeconds || 3;
      const holdExtDirective =
        sourceJob.motionPreset === 'step_hold_3s'
          ? `KEEP THE EXACT CRISP STEP-AND-HOLD CADENCE: snap sharply (~0.6s) into each remaining textbook beat sequentially and FREEZE THE ENTIRE BODY COMPLETELY STILL for a full ${sourceHoldSec}.0 seconds per beat with both feet planted flat and motionless on the ground (ZERO continuous foot shuffling or bouncing).`
          : '';
      const extPrompt = [
        'SEAMLESS CONTINUOUS VIDEO EXTENSION FROM PREVIOUS INTERACTION — ZERO CAMERA CUTS, EXACT SAME SCHOOLYARD, STUDENTS, UNIFORMS, AND PAINTED LINES.',
        holdExtDirective,
        userExtra
          ? `Next continuous action (strictly consistent with SGV physical education): ${userExtra}`
          : 'Continue the next sequential beats of the Physical Education exercise cleanly on the exact same marked schoolyard until a clean, authoritative SGV finish posture.',
        'Maintain 100% solid-body physics (no clipping), keep ONLY existing court equipment (no hallucinated goals or extra cones), no text overlays, silent background audio.'
      ]
        .filter(Boolean)
        .join('\n');

      const nextInteraction = await createOmniVideoInteractionWithRetry(
        client,
        {
          model: 'gemini-omni-1.2-flash',
          previous_interaction_id: sourceJob.interactionId,
          input: extPrompt,
          background: false,
          store: true,
          stream: false,
          response_format: {
            type: 'video',
            aspect_ratio: safeRatio,
            duration: safeExtDur,
            resolution: safeResolution
          }
        },
        (label) => {
          job.progressLabel = label;
        },
        `Đang hoàn thiện đoạn nối dài +${safeExtDur}...`
      );

      const nextMedia = await downloadOmniVideoBuffer(nextInteraction, apiKey);
      job.progressLabel = 'Đang hợp nhất video nối dài liền mạch...';
      const mergedRawBuffer = await mergeOmniExtensionSegment(
        sourceJob.rawVideoBuffer!,
        nextMedia.buffer,
        safeResolution,
        safeRatio
      );

      const newInteractionId = String(nextInteraction?.id || sourceJob.interactionId || '').trim();
      const [newRawDur, prewarmedVoiceBuf, prewarmedBgmPath] = await Promise.all([
        probeBufferDurationSec(mergedRawBuffer, currentDur + parseInt(safeExtDur, 10)),
        prewarmVoicePromise,
        prewarmBgmPromise
      ]);

      job.rawVideoBuffer = mergedRawBuffer;
      job.interactionId = newInteractionId || undefined;
      job.canExtend = Boolean(newInteractionId) && newRawDur < 27;

      if (safeVoice !== 'none' || safeBgm !== 'none') {
        const mastered = await masterHocLieuVideoWithFfmpeg({
          clips: [
            {
              buffer: mergedRawBuffer,
              teacherScript: combinedTeacherScript,
              knownDurationSec: newRawDur
            }
          ],
          resolution: safeResolution,
          aspectRatio: safeRatio,
          teacherVoice: safeVoice,
          bgmMood: safeBgm,
          customBgmAudio: parsedCustomBgmAudio,
          bgmStartSec: safeBgmStartSec,
          bgmVolume: safeBgmVolume,
          educationLevel: safeEduLevel,
          applyWatermark: true,
          watermarkPath: resolveWatermarkPngPath(),
          v1betaClient: client,
          defaultClient: getHocLieuAiClient(),
          precomputedVoiceBuffers: prewarmedVoiceBuf ? [prewarmedVoiceBuf] : undefined,
          precomputedBgmPath: prewarmedBgmPath,
          onProgress: (label) => {
            job.progressLabel = label;
          }
        });
        job.videoBuffer = mastered.buffer;
        job.watermarked = mastered.watermarked;
        job.hasVoiceover = mastered.hasVoiceover;
        job.hasBgm = mastered.hasBgm;
        job.durationSec = mastered.durationSec;
        job.sceneCount = 1;
      } else {
        job.progressLabel = 'Đang gắn logo bản quyền PE SmartPlan...';
        const stamped = await burnSmartPlanVideoWatermark(mergedRawBuffer);
        job.videoBuffer = stamped.buffer;
        job.watermarked = stamped.watermarked;
        job.hasVoiceover = false;
        job.hasBgm = false;
        job.durationSec = Math.round(newRawDur);
        job.sceneCount = 1;
      }

      job.mimeType = nextMedia.mimeType || 'video/mp4';
      job.status = 'completed';
      job.progressLabel = 'Đã nối dài video hoàn tất!';
      job.completedAt = Date.now();
    } catch (err: any) {
      const formatted = formatGeminiErrorForClient(err);
      if (formatted.status === 429) {
        console.warn(`[hoc-lieu/extend-video:${jobId}] rate/quota limited:`, err?.message || err);
      } else {
        console.error(`[hoc-lieu/extend-video:${jobId}] error:`, err?.message || err);
      }
      job.status = 'failed';
      job.error = formatted.message;
      job.completedAt = Date.now();
    }
  })();

  return res.status(202).json({
    success: true,
    jobId,
    status: 'running',
    resolution: safeResolution,
    model: 'gemini-omni-1.2-flash'
  });
});

app.post('/api/hoc-lieu/compose-video', async (req: Request, res: Response) => {
  cleanupExpiredHocLieuVideoJobs();
  const {
    sceneJobIds = [],
    sceneScripts = [],
    sceneCustomAudios = [],
    teacherVoice = 'female',
    bgmMood = 'featured_remix',
    customBgmAudio = null,
    bgmStartSec = 0,
    bgmVolume,
    educationLevel = 'primary',
    aspectRatio = '16:9',
    resolution = '1080p'
  } = req.body || {};

  if (!Array.isArray(sceneJobIds) || sceneJobIds.length === 0) {
    return res.status(400).json({ error: 'Vui lòng tạo ít nhất 1 phân cảnh video trước khi ghép.' });
  }
  if (sceneJobIds.length > 8) {
    return res.status(400).json({ error: 'Tối đa 8 phân cảnh trong một video hoàn chỉnh.' });
  }

  const clips: Array<{
    buffer: Buffer;
    teacherScript?: string;
    customAudio?: { data: string; mimeType?: string } | null;
  }> = [];
  for (let i = 0; i < sceneJobIds.length; i++) {
    const sid = String(sceneJobIds[i] || '').trim();
    const sJob = hocLieuVideoJobs.get(sid);
    const buf = sJob?.rawVideoBuffer || sJob?.videoBuffer;
    if (!sJob || sJob.status !== 'completed' || !buf) {
      return res.status(404).json({
        error: `Phân cảnh #${i + 1} chưa sẵn sàng hoặc đã hết hạn lưu tạm. Vui lòng tạo lại phân cảnh này.`
      });
    }
    const rawCustom = Array.isArray(sceneCustomAudios) ? sceneCustomAudios[i] : null;
    const parsedCustom = parseSafeCustomAudioPayload(rawCustom);
    clips.push({
      buffer: buf,
      teacherScript: Array.isArray(sceneScripts) ? String(sceneScripts[i] || '').trim() : '',
      customAudio: parsedCustom
    });
  }

  const videoCtx = getHocLieuVideoAiClient();
  const safeRatio: '16:9' | '9:16' = aspectRatio === '9:16' ? '9:16' : '16:9';
  const safeResolution: VideoResolutionOption =
    resolution === '4k' ? '4k' : resolution === '1080p' ? '1080p' : '720p';
  const safeVoice: TeacherVoiceGender =
    teacherVoice === 'male' || teacherVoice === 'female' || teacherVoice === 'custom'
      ? teacherVoice
      : 'none';
  const safeBgm: PeBgmMood = parseSafePeBgmMood(bgmMood, 'none');
  const parsedCustomBgmAudio = parseSafeCustomAudioPayload(customBgmAudio);
  const safeBgmStartSec = Math.max(0, Math.min(3600, Number(bgmStartSec) || 0));
  const safeBgmVolume =
    typeof bgmVolume === 'number' && Number.isFinite(bgmVolume)
      ? Math.max(0.05, Math.min(0.95, bgmVolume))
      : undefined;

  const jobId = `hlv_mix_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
  const job: HocLieuVideoJob = {
    id: jobId,
    status: 'running',
    createdAt: Date.now(),
    resolution: safeResolution,
    aspectRatio: safeRatio,
    sceneCount: clips.length,
    progressLabel: `Đang chuẩn bị ghép ${clips.length} phân cảnh (${safeResolution.toUpperCase()})...`,
    model: 'pe-smartplan-studio-composer'
  };
  hocLieuVideoJobs.set(jobId, job);

  (async () => {
    try {
      const mastered = await masterHocLieuVideoWithFfmpeg({
        clips,
        resolution: safeResolution,
        aspectRatio: safeRatio,
        teacherVoice: safeVoice,
        bgmMood: safeBgm,
        customBgmAudio: parsedCustomBgmAudio,
        bgmStartSec: safeBgmStartSec,
        bgmVolume: safeBgmVolume,
        educationLevel: String(educationLevel || 'primary'),
        applyWatermark: true,
        watermarkPath: resolveWatermarkPngPath(),
        v1betaClient: videoCtx?.client || null,
        defaultClient: getHocLieuAiClient(),
        onProgress: (label) => {
          job.progressLabel = label;
        }
      });

      job.videoBuffer = mastered.buffer;
      job.rawVideoBuffer = mastered.buffer;
      job.watermarked = mastered.watermarked;
      job.hasVoiceover = mastered.hasVoiceover;
      job.hasBgm = mastered.hasBgm;
      job.durationSec = mastered.durationSec;
      job.mimeType = 'video/mp4';
      job.status = 'completed';
      job.progressLabel = 'Hoàn tất video ghép!';
      job.completedAt = Date.now();
    } catch (err: any) {
      console.error(`[hoc-lieu/compose-video:${jobId}] error:`, err?.message || err);
      job.status = 'failed';
      job.error = String(err?.message || 'Lỗi ghép video hoàn chỉnh.');
      job.completedAt = Date.now();
    }
  })();

  return res.status(202).json({
    success: true,
    jobId,
    status: 'running',
    resolution: safeResolution,
    sceneCount: clips.length
  });
});

app.post('/api/hoc-lieu/remaster-audio', async (req: Request, res: Response) => {
  cleanupExpiredHocLieuVideoJobs();
  const {
    sourceJobId = '',
    teacherVoice = 'custom',
    teacherScript = '',
    customVoiceAudio = null,
    bgmMood = 'featured_remix',
    customBgmAudio = null,
    bgmStartSec = 0,
    bgmVolume,
    educationLevel = 'primary'
  } = req.body || {};

  const cleanSourceId = String(sourceJobId || '').trim();
  const sourceJob = hocLieuVideoJobs.get(cleanSourceId);
  const rawBuf = sourceJob?.rawVideoBuffer || sourceJob?.videoBuffer;
  if (!sourceJob || sourceJob.status !== 'completed' || !rawBuf) {
    return res.status(404).json({
      error: 'Không tìm thấy video gốc hoặc phiên lưu tạm đã hết hạn. Vui lòng tạo lại video.'
    });
  }

  const parsedCustom = parseSafeCustomAudioPayload(customVoiceAudio);
  const parsedCustomBgmAudio = parseSafeCustomAudioPayload(customBgmAudio);
  const safeBgmStartSec = Math.max(0, Math.min(3600, Number(bgmStartSec) || 0));
  const safeBgmVolume =
    typeof bgmVolume === 'number' && Number.isFinite(bgmVolume)
      ? Math.max(0.05, Math.min(0.95, bgmVolume))
      : undefined;

  const safeVoice: TeacherVoiceGender =
    teacherVoice === 'male' || teacherVoice === 'female' || teacherVoice === 'custom'
      ? teacherVoice
      : 'none';
  const safeBgm: PeBgmMood = parseSafePeBgmMood(bgmMood, 'none');
  const safeRes: VideoResolutionOption = sourceJob.resolution || '1080p';
  const safeRatio: '16:9' | '9:16' = sourceJob.aspectRatio || '16:9';
  const videoCtx = getHocLieuVideoAiClient();

  const jobId = `hlv_aud_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
  const job: HocLieuVideoJob = {
    id: jobId,
    status: 'running',
    createdAt: Date.now(),
    resolution: safeRes,
    aspectRatio: safeRatio,
    rawVideoBuffer: rawBuf,
    interactionId: sourceJob.interactionId,
    canExtend: sourceJob.canExtend,
    teacherVoice: safeVoice,
    bgmMood: safeBgm,
    educationLevel: String(educationLevel || sourceJob.educationLevel || 'primary'),
    teacherScript: String(teacherScript || '').trim().slice(0, 900),
    progressLabel: 'Đang lồng giọng Thầy/Cô & ghép nhạc mới vào video...',
    model: 'pe-smartplan-audio-remaster'
  };
  hocLieuVideoJobs.set(jobId, job);

  (async () => {
    try {
      const mastered = await masterHocLieuVideoWithFfmpeg({
        clips: [
          {
            buffer: rawBuf,
            teacherScript: String(teacherScript || '').trim().slice(0, 900),
            customAudio: safeVoice !== 'none' ? parsedCustom : null
          }
        ],
        resolution: safeRes,
        aspectRatio: safeRatio,
        teacherVoice: safeVoice,
        bgmMood: safeBgm,
        customBgmAudio: parsedCustomBgmAudio,
        bgmStartSec: safeBgmStartSec,
        bgmVolume: safeBgmVolume,
        educationLevel: String(educationLevel || sourceJob.educationLevel || 'primary'),
        applyWatermark: !sourceJob.watermarked || (sourceJob.sceneCount || 1) === 1,
        watermarkPath: resolveWatermarkPngPath(),
        v1betaClient: videoCtx?.client || null,
        defaultClient: getHocLieuAiClient(),
        onProgress: (label) => {
          job.progressLabel = label;
        }
      });
      job.videoBuffer = mastered.buffer;
      job.watermarked = mastered.watermarked;
      job.hasVoiceover = mastered.hasVoiceover;
      job.hasBgm = mastered.hasBgm;
      job.durationSec = mastered.durationSec;
      job.sceneCount = sourceJob.sceneCount || 1;
      job.mimeType = 'video/mp4';
      job.status = 'completed';
      job.progressLabel = 'Đã cập nhật âm thanh hoàn tất!';
      job.completedAt = Date.now();
    } catch (err: any) {
      console.error(`[hoc-lieu/remaster-audio:${jobId}] error:`, err?.message || err);
      job.status = 'failed';
      job.error = String(err?.message || 'Lỗi lồng lại âm thanh cho video.');
      job.completedAt = Date.now();
    }
  })();

  return res.status(202).json({
    success: true,
    jobId,
    status: 'running',
    resolution: safeRes
  });
});

app.post('/api/hoc-lieu/preview-voice', async (req: Request, res: Response) => {
  const videoCtx = getHocLieuVideoAiClient();
  if (!videoCtx) {
    return res.status(503).json({
      error: 'Chưa cấu hình GEMINI_API_KEY trên máy chủ để tạo giọng đọc Giáo viên.'
    });
  }
  try {
    const { text = '', teacherVoice = 'female', educationLevel = 'primary' } = req.body || {};
    const cleanText = String(text || '').trim().slice(0, 1200);
    if (!cleanText) {
      return res.status(400).json({ error: 'Vui lòng nhập lời khẩu lệnh / hướng dẫn để nghe thử.' });
    }
    const voiceGender: 'male' | 'female' = teacherVoice === 'male' ? 'male' : 'female';
    const wavBuf = await synthesizePeTeacherVoiceWav(
      cleanText,
      voiceGender,
      String(educationLevel || 'primary'),
      videoCtx.client
    );
    if (!wavBuf) {
      return res.status(502).json({
        error: 'Không thể tạo giọng đọc AI lúc này. Vui lòng thử lại sau vài giây.'
      });
    }
    return res.json({
      success: true,
      audioDataUrl: `data:audio/wav;base64,${wavBuf.toString('base64')}`
    });
  } catch (err: any) {
    const formatted = formatGeminiErrorForClient(err);
    return res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/hoc-lieu/analyze-game-diagram', async (req: Request, res: Response) => {
  if (!aiClient) {
    return res.status(503).json({
      error: 'Chưa cấu hình GEMINI_API_KEY trên máy chủ để phân tích trò chơi bằng AI.'
    });
  }
  try {
    const {
      gameName = '',
      instructions = '',
      educationLevel = 'primary',
      aspectRatio = '9:16'
    } = req.body || {};

    const cleanGameName = String(gameName || '').trim().slice(0, 200);
    const cleanInstructions = String(instructions || '').trim().slice(0, 3000);
    if (!cleanGameName && !cleanInstructions) {
      return res.status(400).json({
        error: 'Vui lòng nhập tên trò chơi hoặc mô tả cách chơi để AI phân tích và dựng sơ đồ.'
      });
    }

    const safeLevel: 'primary' | 'thcs' | 'thpt' =
      educationLevel === 'thpt' ? 'thpt' : educationLevel === 'thcs' ? 'thcs' : 'primary';
    const safeRatio: '9:16' | '16:9' = aspectRatio === '16:9' ? '16:9' : '9:16';
    const levelLabel =
      safeLevel === 'thpt'
        ? 'THPT (lớp 10–12)'
        : safeLevel === 'thcs'
          ? 'THCS (lớp 6–9)'
          : 'Tiểu học (lớp 1–5)';

    const prompt = [
      'Bạn là chuyên gia Giáo dục thể chất (GDTC) Việt Nam và đạo diễn đồ họa sơ đồ chiến thuật Broadcast 2D.',
      `Hãy phân tích trò chơi vận động sau cho cấp học ${levelLabel} và thiết kế sơ đồ chuyển động 2D tỷ lệ ${safeRatio}:`,
      `Tên trò chơi: ${cleanGameName || '(Tự đặt tên phù hợp theo hướng dẫn)'}`,
      `Hướng dẫn / Luật chơi giáo viên cung cấp:\n${cleanInstructions || 'Thiết kế theo chuẩn GDTC phổ thông Việt Nam.'}`,
      '',
      'Yêu cầu bắt buộc:',
      '1. Phân tích sư phạm đầy đủ bằng tiếng Việt: objective (mục tiêu), preparation (chuẩn bị sân bãi/dụng cụ), rulesSummary (tóm tắt luật chơi ngắn gọn), safetyNote (lưu ý an toàn), và stepCues (đúng 4 bước ngắn gọn <= 85 ký tự/bước để hiển thị phụ đề trực tiếp trên video).',
      '2. Viết narrationScript (lời thoại tiếng Việt tự nhiên, hào hứng, 75–125 từ) như giáo viên GDTC hướng dẫn học sinh ngoài sân và kết thúc bằng khẩu lệnh "Chuẩn bị... Bắt đầu!" (không dùng markdown, không ký tự đặc biệt).',
      '3. Thiết kế bố cục sân 2D rõ ràng trong hệ tọa độ chuẩn hóa x từ 8 đến 92, y từ 10 đến 90 (góc trên-trái là 0,0; góc dưới-phải là 100,100):',
      '   - surface: chọn 1 trong ["turf_pro", "schoolyard", "wood_court", "track_pro"] phù hợp trò chơi.',
      '   - markers (5–16 phần tử): dùng "station" (nhãn ngắn "1".."8"), "cone" (chóp nón), "gate" (rào/cổng), "flag" (cờ đích), "line_label" (nhãn vạch ngắn như "XP", "CB", "ĐÍCH", "GV"). Không đặt chồng đè lên nhau.',
      '   - measurements (1–3 đoạn đo cự ly thực tế như "15 m", "2 m", "10 m").',
      '   - routes (1–3 tuyến di chuyển có mũi tên): mỗi tuyến phải có >= 2 điểm tọa độ mượt, phản ánh đúng cách học sinh chạy/chuyền/vòng cọc/đuổi bắt trong trò chơi.',
      '   - actors (2–6 học sinh chuyển động): mỗi actor phải gắn routeId trùng khớp 1 id trong routes, có màu sắc nổi bật (#0284c7, #ef4444, #f59e0b, #10b981, #8b5cf6), phaseOffset rải đều từ 0 đến 0.9, speedCyclesPerMin từ 2.2 đến 6.0, prop chọn 1 trong ["none", "soccer_ball", "basketball", "baton_blue", "baton_orange"].',
      '   - metrics: ĐÚNG 4 thẻ định lượng ngắn gọn ở chân video (vd: value "15 m" / label "Cự ly", value "2 ĐỘI" / label "Đội hình", value "8–10 P" / label "Thời lượng", value "LỚP 3–5" / label "Đối tượng").',
      '   - durationSec: số nguyên 15, 20 hoặc 25 phù hợp độ dài lời đọc hướng dẫn.'
    ].join('\n');

    const response = await aiClient.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            subtitle: { type: Type.STRING },
            surface: { type: Type.STRING },
            durationSec: { type: Type.INTEGER },
            intensityPct: { type: Type.INTEGER },
            intensityZone: { type: Type.INTEGER },
            gameAnalysis: {
              type: Type.OBJECT,
              properties: {
                objective: { type: Type.STRING },
                preparation: { type: Type.STRING },
                rulesSummary: { type: Type.STRING },
                safetyNote: { type: Type.STRING },
                stepCues: { type: Type.ARRAY, items: { type: Type.STRING } }
              },
              required: ['objective', 'preparation', 'rulesSummary', 'safetyNote', 'stepCues']
            },
            narrationScript: { type: Type.STRING },
            markers: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  kind: { type: Type.STRING },
                  x: { type: Type.NUMBER },
                  y: { type: Type.NUMBER },
                  label: { type: Type.STRING },
                  orientation: { type: Type.STRING }
                },
                required: ['id', 'kind', 'x', 'y']
              }
            },
            measurements: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  x1: { type: Type.NUMBER },
                  y1: { type: Type.NUMBER },
                  x2: { type: Type.NUMBER },
                  y2: { type: Type.NUMBER },
                  label: { type: Type.STRING }
                },
                required: ['id', 'x1', 'y1', 'x2', 'y2', 'label']
              }
            },
            routes: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  name: { type: Type.STRING },
                  color: { type: Type.STRING },
                  style: { type: Type.STRING },
                  closed: { type: Type.BOOLEAN },
                  showArrows: { type: Type.BOOLEAN },
                  width: { type: Type.NUMBER },
                  points: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        x: { type: Type.NUMBER },
                        y: { type: Type.NUMBER }
                      },
                      required: ['x', 'y']
                    }
                  }
                },
                required: ['id', 'name', 'color', 'style', 'points']
              }
            },
            actors: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  label: { type: Type.STRING },
                  routeId: { type: Type.STRING },
                  color: { type: Type.STRING },
                  phaseOffset: { type: Type.NUMBER },
                  speedCyclesPerMin: { type: Type.NUMBER },
                  prop: { type: Type.STRING },
                  showTrail: { type: Type.BOOLEAN }
                },
                required: ['id', 'label', 'routeId', 'color', 'phaseOffset', 'speedCyclesPerMin', 'prop']
              }
            },
            metrics: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  value: { type: Type.STRING },
                  label: { type: Type.STRING }
                },
                required: ['id', 'value', 'label']
              }
            }
          },
          required: [
            'title',
            'subtitle',
            'surface',
            'durationSec',
            'intensityPct',
            'intensityZone',
            'gameAnalysis',
            'narrationScript',
            'markers',
            'measurements',
            'routes',
            'actors',
            'metrics'
          ]
        }
      }
    });

    const rawText = (response.text || '').trim();
    const parsed = JSON.parse(rawText);

    const clampCoord = (v: unknown, fallback = 50): number => {
      const n = Number(v);
      if (!Number.isFinite(n)) return fallback;
      return Number(Math.max(6, Math.min(94, n)).toFixed(1));
    };

    const allowedSurfaces = new Set(['turf_pro', 'schoolyard', 'wood_court', 'track_pro']);
    const allowedKinds = new Set(['station', 'cone', 'gate', 'flag', 'line_label']);
    const allowedStyles = new Set(['solid', 'dashed', 'dotted']);
    const allowedProps = new Set(['none', 'soccer_ball', 'basketball', 'baton_blue', 'baton_orange']);

    const safeSurface = allowedSurfaces.has(parsed?.surface) ? parsed.surface : 'schoolyard';
    const rawDuration = Number(parsed?.durationSec);
    const safeDuration = Number.isFinite(rawDuration)
      ? Math.max(10, Math.min(35, Math.round(rawDuration)))
      : 20;
    const rawIntensity = Number(parsed?.intensityPct);
    const safeIntensity = Number.isFinite(rawIntensity)
      ? Math.max(65, Math.min(96, Math.round(rawIntensity)))
      : 86;
    const rawZone = Number(parsed?.intensityZone);
    const safeZone = (
      Number.isFinite(rawZone) ? Math.max(1, Math.min(5, Math.round(rawZone))) : 4
    ) as 1 | 2 | 3 | 4 | 5;

    const markers = Array.isArray(parsed?.markers)
      ? parsed.markers.slice(0, 24).map((m: any, idx: number) => ({
          id: String(m?.id || `mk_${idx + 1}`),
          kind: allowedKinds.has(m?.kind) ? m.kind : 'station',
          x: clampCoord(m?.x, 50),
          y: clampCoord(m?.y, 50),
          label: m?.label ? String(m.label).trim().slice(0, 14) : undefined,
          orientation: m?.orientation === 'v' ? 'v' : 'h'
        }))
      : [];

    const measurements = Array.isArray(parsed?.measurements)
      ? parsed.measurements.slice(0, 4).map((m: any, idx: number) => ({
          id: String(m?.id || `ms_${idx + 1}`),
          x1: clampCoord(m?.x1, 15),
          y1: clampCoord(m?.y1, 88),
          x2: clampCoord(m?.x2, 85),
          y2: clampCoord(m?.y2, 88),
          label: String(m?.label || '15 m').trim().slice(0, 20)
        }))
      : [];

    let routes = Array.isArray(parsed?.routes)
      ? parsed.routes
          .slice(0, 4)
          .map((r: any, idx: number) => {
            const pts = Array.isArray(r?.points)
              ? r.points.slice(0, 20).map((p: any) => ({
                  x: clampCoord(p?.x, 50),
                  y: clampCoord(p?.y, 50)
                }))
              : [];
            return {
              id: String(r?.id || `route_${idx + 1}`),
              name: String(r?.name || `Tuyến ${idx + 1}`).trim().slice(0, 60),
              color: typeof r?.color === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(r.color) ? r.color : '#38bdf8',
              style: allowedStyles.has(r?.style) ? r.style : 'solid',
              closed: Boolean(r?.closed),
              showArrows: r?.showArrows !== false,
              width: Number.isFinite(Number(r?.width)) ? Math.max(2, Math.min(5, Number(r.width))) : 3.2,
              points: pts
            };
          })
          .filter((r: any) => r.points.length >= 2)
      : [];

    if (routes.length === 0) {
      routes = [
        {
          id: 'route_main',
          name: 'Tuyến di chuyển chính',
          color: '#38bdf8',
          style: 'solid',
          closed: true,
          showArrows: true,
          width: 3.4,
          points: [
            { x: 25, y: 80 },
            { x: 25, y: 20 },
            { x: 75, y: 20 },
            { x: 75, y: 80 }
          ]
        }
      ];
    }

    const validRouteIds = new Set(routes.map((r: any) => r.id));
    const fallbackRouteId = routes[0].id;
    const defaultColors = ['#0284c7', '#ef4444', '#f59e0b', '#10b981', '#8b5cf6', '#ec4899'];

    let actors = Array.isArray(parsed?.actors)
      ? parsed.actors.slice(0, 8).map((a: any, idx: number) => {
          const phase = Number(a?.phaseOffset);
          const speed = Number(a?.speedCyclesPerMin);
          return {
            id: String(a?.id || `actor_${idx + 1}`),
            label: String(a?.label || idx + 1).trim().slice(0, 3) || String(idx + 1),
            routeId: validRouteIds.has(a?.routeId) ? a.routeId : fallbackRouteId,
            color:
              typeof a?.color === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(a.color)
                ? a.color
                : defaultColors[idx % defaultColors.length],
            phaseOffset: Number.isFinite(phase) ? Number((((phase % 1) + 1) % 1).toFixed(2)) : Number(((idx * 0.22) % 1).toFixed(2)),
            speedCyclesPerMin: Number.isFinite(speed) ? Number(Math.max(1.5, Math.min(8, speed)).toFixed(1)) : 3.8,
            prop: allowedProps.has(a?.prop) ? a.prop : 'none',
            showTrail: a?.showTrail !== false
          };
        })
      : [];

    if (actors.length === 0) {
      actors = [
        {
          id: 'actor_1',
          label: '1',
          routeId: fallbackRouteId,
          color: '#0284c7',
          phaseOffset: 0,
          speedCyclesPerMin: 3.8,
          prop: 'none',
          showTrail: true
        },
        {
          id: 'actor_2',
          label: '2',
          routeId: fallbackRouteId,
          color: '#ef4444',
          phaseOffset: 0.5,
          speedCyclesPerMin: 3.8,
          prop: 'none',
          showTrail: true
        }
      ];
    }

    const rawMetrics = Array.isArray(parsed?.metrics) ? parsed.metrics : [];
    const defaultMetrics = [
      { id: 'm1', value: '15 m', label: 'Cự ly' },
      { id: 'm2', value: '2 ĐỘI', label: 'Đội hình' },
      { id: 'm3', value: '8–10 P', label: 'Thời lượng' },
      {
        id: 'm4',
        value: safeLevel === 'thpt' ? 'LỚP 10–12' : safeLevel === 'thcs' ? 'LỚP 6–9' : 'LỚP 1–5',
        label: 'Đối tượng'
      }
    ];
    const metrics = [0, 1, 2, 3].map((i) => ({
      id: String(rawMetrics[i]?.id || defaultMetrics[i].id),
      value: String(rawMetrics[i]?.value || defaultMetrics[i].value).trim().slice(0, 14),
      label: String(rawMetrics[i]?.label || defaultMetrics[i].label).trim().slice(0, 16)
    }));

    const rawCues = Array.isArray(parsed?.gameAnalysis?.stepCues)
      ? parsed.gameAnalysis.stepCues
          .map((c: unknown) => String(c || '').trim().slice(0, 110))
          .filter(Boolean)
          .slice(0, 5)
      : [];
    const stepCues =
      rawCues.length >= 2
        ? rawCues
        : [
            'Chuẩn bị: Chia đội và đứng đúng vị trí vạch xuất phát trên sân.',
            'Xuất phát: Nghe tiếng còi giáo viên, thực hiện di chuyển theo mũi tên.',
            'Phối hợp: Hoàn thành nhiệm vụ kỹ thuật và vòng về trao lượt cho đồng đội.',
            'Kết thúc: Tập hợp an toàn, tính điểm và tuyên dương đội hoàn thành tốt.'
          ];

    const finalTitle = String(parsed?.title || cleanGameName || 'TRÒ CHƠI VẬN ĐỘNG GDTC')
      .trim()
      .toUpperCase()
      .slice(0, 80);

    const spec = {
      id: `ai_game_${Date.now()}`,
      name: cleanGameName || finalTitle,
      title: finalTitle,
      subtitle: String(parsed?.subtitle || `Trò chơi vận động ${levelLabel}`).trim().slice(0, 110),
      surface: safeSurface,
      aspectRatio: safeRatio,
      durationSec: safeDuration,
      intensityPct: safeIntensity,
      intensityZone: safeZone,
      brandLabel: 'PE SMARTPLAN 2.0',
      markers,
      measurements,
      routes,
      actors,
      metrics,
      gameAnalysis: {
        objective: String(parsed?.gameAnalysis?.objective || '').trim() || 'Phát triển thể lực, sự nhanh nhẹn và tinh thần đồng đội.',
        preparation: String(parsed?.gameAnalysis?.preparation || '').trim() || 'Sân tập bằng phẳng, chóp nón, còi điều khiển và dụng cụ theo sơ đồ.',
        rulesSummary: String(parsed?.gameAnalysis?.rulesSummary || '').trim() || 'Học sinh nghe còi xuất phát và di chuyển theo đúng hướng mũi tên.',
        safetyNote: String(parsed?.gameAnalysis?.safetyNote || '').trim() || 'Khởi động kỹ trước khi chơi, chạy đúng làn và giữ khoảng cách an toàn.',
        stepCues
      },
      narrationScript:
        String(parsed?.narrationScript || '').trim().slice(0, 1200) ||
        `Xin chào các em! Hôm nay chúng ta cùng chơi trò chơi ${cleanGameName || finalTitle}. Khi nghe tiếng còi, các em di chuyển theo đúng mũi tên trên sơ đồ và cổ vũ đồng đội nhé. Chuẩn bị, bắt đầu!`,
      showStepBanner: true,
      isCustom: true,
      updatedAtMs: Date.now()
    };

    return res.json({ success: true, spec });
  } catch (err: any) {
    const formatted = formatGeminiErrorForClient(err);
    return res.status(formatted.status).json({ error: formatted.message });
  }
});

app.get('/api/hoc-lieu/video-job/:jobId', (req: Request, res: Response) => {
  cleanupExpiredHocLieuVideoJobs();
  const job = hocLieuVideoJobs.get(String(req.params.jobId || ''));
  if (!job) {
    return res.status(404).json({ error: 'Không tìm thấy tác vụ tạo video hoặc phiên đã hết hạn.' });
  }
  const elapsedSec = Math.max(1, Math.round(((job.completedAt || Date.now()) - job.createdAt) / 1000));
  if (job.status === 'completed') {
    return res.json({
      status: 'completed',
      elapsedSec,
      model: job.model,
      mimeType: job.mimeType || 'video/mp4',
      watermarked: Boolean(job.watermarked),
      hasVoiceover: Boolean(job.hasVoiceover),
      hasBgm: Boolean(job.hasBgm),
      sceneCount: job.sceneCount || 1,
      durationSec: job.durationSec,
      resolution: job.resolution || '1080p',
      canExtend: Boolean(job.canExtend),
      progressLabel: job.progressLabel || 'Hoàn tất!',
      videoUrl: `/api/hoc-lieu/video-file/${job.id}`
    });
  }
  if (job.status === 'failed') {
    return res.json({
      status: 'failed',
      elapsedSec,
      error: job.error || 'Tạo video thất bại.'
    });
  }
  return res.json({
    status: 'running',
    elapsedSec,
    progressLabel: job.progressLabel || 'Đang xử lý video thị phạm...',
    model: job.model
  });
});

app.get('/api/hoc-lieu/video-file/:jobId', (req: Request, res: Response) => {
  const job = hocLieuVideoJobs.get(String(req.params.jobId || ''));
  if (!job || job.status !== 'completed' || !job.videoBuffer) {
    return res.status(404).send('Video not found');
  }
  const buf = job.videoBuffer;
  const total = buf.length;
  const mimeType = job.mimeType || 'video/mp4';
  const range = req.headers.range;

  res.setHeader('Accept-Ranges', 'bytes');
  res.setHeader('Content-Type', mimeType);
  res.setHeader('Cache-Control', 'private, max-age=1800');
  res.setHeader('X-SmartPlan-Watermarked', job.watermarked ? '1' : '0');

  if (range) {
    const match = /bytes=(\d+)-(\d*)/.exec(range);
    if (match) {
      const start = parseInt(match[1], 10);
      const end = match[2] ? Math.min(parseInt(match[2], 10), total - 1) : total - 1;
      if (start < total && start <= end) {
        const chunk = buf.subarray(start, end + 1);
        res.status(206);
        res.setHeader('Content-Range', `bytes ${start}-${end}/${total}`);
        res.setHeader('Content-Length', String(chunk.length));
        return res.end(chunk);
      }
    }
  }

  res.setHeader('Content-Length', String(total));
  return res.status(200).end(buf);
});

// =========================================================================
// SEO DISCOVERY: Dynamic robots.txt & sitemap.xml for Search Engines & Portals
// =========================================================================
function resolvePublicBaseUrl(req: express.Request): string {
  const configured = (process.env.APP_URL || '').trim().replace(/\/+$/, '');
  if (configured && /^https?:\/\//i.test(configured)) {
    return configured;
  }
  const forwardedProto = (req.headers['x-forwarded-proto'] as string | undefined)?.split(',')[0]?.trim();
  const proto = forwardedProto || req.protocol || 'https';
  const host = req.get('host') || 'localhost:3000';
  return `${proto}://${host}`;
}

app.get('/robots.txt', (req, res) => {
  const baseUrl = resolvePublicBaseUrl(req);
  res
    .type('text/plain; charset=utf-8')
    .set('Cache-Control', 'public, max-age=3600')
    .send(
      [
        'User-agent: *',
        'Allow: /',
        'Disallow: /api/',
        '',
        `Sitemap: ${baseUrl}/sitemap.xml`,
        ''
      ].join('\n')
    );
});

app.get('/google8e07999c132fba55.html', (_req, res) => {
  res
    .type('text/html; charset=utf-8')
    .set('Cache-Control', 'public, max-age=3600')
    .send('google-site-verification: google8e07999c132fba55.html');
});

app.get('/sitemap.xml', (req, res) => {
  const baseUrl = resolvePublicBaseUrl(req);
  const today = new Date().toISOString().slice(0, 10);

  const entries: Array<{ path: string; changefreq: string; priority: string }> = [
    { path: '/', changefreq: 'weekly', priority: '1.0' },
    { path: '/?tab=intro', changefreq: 'weekly', priority: '0.95' },
    { path: '/?tab=generator', changefreq: 'weekly', priority: '0.95' },
    { path: '/?tab=export', changefreq: 'weekly', priority: '0.95' },
    { path: '/?tab=scan', changefreq: 'monthly', priority: '0.90' },
    { path: '/?tab=extract', changefreq: 'monthly', priority: '0.90' },
    { path: '/?tab=library', changefreq: 'monthly', priority: '0.85' },
    { path: '/?tab=feedback', changefreq: 'monthly', priority: '0.70' },
  ];

  // Grade 1-5: Full Semester 1, Semester 2, Full Year Integrated Plans & Textbook Hubs
  for (let g = 1; g <= 5; g++) {
    entries.push({ path: `/?tab=export&khoi=${g}&hocky=1`, changefreq: 'monthly', priority: '0.92' });
    entries.push({ path: `/?tab=export&khoi=${g}&hocky=2`, changefreq: 'monthly', priority: '0.92' });
    entries.push({ path: `/?tab=export&khoi=${g}&hocky=all`, changefreq: 'monthly', priority: '0.95' });
    entries.push({ path: `/?tab=scan&khoi=${g}`, changefreq: 'monthly', priority: '0.88' });
    entries.push({ path: `/?tab=extract&khoi=${g}`, changefreq: 'monthly', priority: '0.86' });
  }

  // All 35 Weekly Teaching Plan URLs
  for (let w = 1; w <= 35; w++) {
    entries.push({ path: `/?tab=export&tuan=${w}`, changefreq: 'monthly', priority: '0.80' });
  }

  const escapeXml = (str: string) =>
    str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');

  const urlNodes = entries
    .map(
      (item) =>
        `  <url>\n    <loc>${escapeXml(baseUrl + item.path)}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>${item.changefreq}</changefreq>\n    <priority>${item.priority}</priority>\n  </url>`
    )
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlNodes}\n</urlset>\n`;
  res
    .type('application/xml; charset=utf-8')
    .set('Cache-Control', 'public, max-age=3600')
    .send(xml);
});

// ============================================================================
// FREE ZERO-QUOTA QUICK TRANSLATION PROXY (EN <-> VI) FOR FLOATING HINT POPOVER
// ============================================================================
const quickTranslateCache = new Map<string, string>();
const QUICK_TRANSLATE_CACHE_MAX = 500;
const VIETNAMESE_DIACRITIC_RE =
  /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i;

function splitTextForQuickTranslate(line: string, maxLen = 400): string[] {
  const trimmed = line.trim();
  if (trimmed.length <= maxLen) return [trimmed];
  const parts: string[] = [];
  const sentences = trimmed.split(/(?<=[.!?;])\s+/);
  let bucket = '';
  for (const s of sentences) {
    if (!bucket) {
      bucket = s;
    } else if (bucket.length + 1 + s.length <= maxLen) {
      bucket += ' ' + s;
    } else {
      parts.push(bucket);
      bucket = s;
    }
  }
  if (bucket) parts.push(bucket);
  const finalParts: string[] = [];
  for (const p of parts) {
    if (p.length <= maxLen) {
      finalParts.push(p);
    } else {
      for (let i = 0; i < p.length; i += maxLen) {
        finalParts.push(p.slice(i, i + maxLen));
      }
    }
  }
  return finalParts;
}

async function translateChunkFree(chunk: string, src: 'en' | 'vi', dst: 'en' | 'vi'): Promise<string> {
  if (!chunk.trim() || src === dst) return chunk;
  const cacheKey = `${src}|${dst}|${chunk}`;
  const cached = quickTranslateCache.get(cacheKey);
  if (cached) return cached;

  // 1. Primary: MyMemory free translation API (zero Gemini quota, fast, crisp EN <-> VI)
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5500);
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(chunk)}&langpair=${src}|${dst}`;
    const resp = await fetch(url, {
      headers: { Accept: 'application/json', 'User-Agent': 'PESmartPlan/2.0' },
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (resp.ok) {
      const json: any = await resp.json().catch(() => null);
      const translated = String(json?.responseData?.translatedText || '').trim();
      const status = Number(json?.responseStatus || 200);
      if (translated && status === 200 && !translated.toUpperCase().includes('MYMEMORY WARNING')) {
        if (quickTranslateCache.size >= QUICK_TRANSLATE_CACHE_MAX) {
          const oldestKey = quickTranslateCache.keys().next().value;
          if (oldestKey) quickTranslateCache.delete(oldestKey);
        }
        quickTranslateCache.set(cacheKey, translated);
        return translated;
      }
    }
  } catch {
    // fall through to secondary
  }

  // 2. Secondary fallback: Google Translate public GTX endpoint
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const gtxUrl = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${src}&tl=${dst}&dt=t&q=${encodeURIComponent(chunk)}`;
    const resp = await fetch(gtxUrl, {
      headers: { 'User-Agent': 'Mozilla/5.0' },
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (resp.ok) {
      const textBody = await resp.text();
      if (textBody.trim().startsWith('[')) {
        const parsed = JSON.parse(textBody);
        if (Array.isArray(parsed?.[0])) {
          const translated = parsed[0]
            .map((seg: any) => (Array.isArray(seg) ? String(seg[0] || '') : ''))
            .join('')
            .trim();
          if (translated) {
            quickTranslateCache.set(cacheKey, translated);
            return translated;
          }
        }
      }
    }
  } catch {
    // fall through
  }

  return chunk;
}

app.post('/api/translate-quick', async (req: Request, res: Response) => {
  const rawText = String(req.body?.text || '').trim().slice(0, 2500);
  if (!rawText) {
    return res.status(400).json({ success: false, error: 'Vui lòng chọn hoặc nhập nội dung cần dịch.' });
  }

  const rawFrom = String(req.body?.from || 'auto').trim().toLowerCase();
  const rawTo = String(req.body?.to || 'vi').trim().toLowerCase();
  const dst: 'en' | 'vi' = rawTo === 'en' ? 'en' : 'vi';
  let src: 'en' | 'vi';
  if (rawFrom === 'en' || rawFrom === 'vi') {
    src = rawFrom;
  } else {
    src = VIETNAMESE_DIACRITIC_RE.test(rawText) ? 'vi' : 'en';
  }

  if (src === dst) {
    return res.json({
      success: true,
      translatedText: rawText,
      detectedSource: src,
      targetLang: dst,
    });
  }

  try {
    const lines = rawText.split('\n');
    const translatedLines = await Promise.all(
      lines.map(async (line) => {
        if (!line.trim()) return '';
        const prefixMatch = line.match(/^(\s*(?:[•\-–—*]|\d+[.)])\s*)/);
        const prefix = prefixMatch ? prefixMatch[1] : '';
        const body = line.slice(prefix.length);
        if (!body.trim()) return line;
        const chunks = splitTextForQuickTranslate(body, 400);
        const translatedChunks = await Promise.all(
          chunks.map((c) => translateChunkFree(c, src, dst))
        );
        return `${prefix}${translatedChunks.join(' ')}`;
      })
    );

    return res.json({
      success: true,
      translatedText: translatedLines.join('\n'),
      detectedSource: src,
      targetLang: dst,
    });
  } catch (err: any) {
    return res.status(502).json({
      success: false,
      error: `Tạm thời chưa kết nối được dịch nhanh: ${String(err?.message || 'Lỗi mạng').slice(0, 140)}`,
    });
  }
});

app.post('/api/translate-quick-batch', async (req: Request, res: Response) => {
  const rawItems = Array.isArray(req.body?.items) ? req.body.items : [];
  if (rawItems.length === 0) {
    return res.status(400).json({ success: false, error: 'Không có nội dung cần dịch.' });
  }

  const items: string[] = rawItems
    .slice(0, 45)
    .map((v: unknown) => String(v || '').trim().slice(0, 1400));

  const rawFrom = String(req.body?.from || 'auto').trim().toLowerCase();
  const rawTo = String(req.body?.to || 'vi').trim().toLowerCase();
  const dst: 'en' | 'vi' = rawTo === 'en' ? 'en' : 'vi';

  const translateSingleBlock = async (text: string): Promise<string> => {
    if (!text) return '';
    const src: 'en' | 'vi' =
      rawFrom === 'en' || rawFrom === 'vi'
        ? rawFrom
        : VIETNAMESE_DIACRITIC_RE.test(text)
          ? 'vi'
          : 'en';
    if (src === dst) return text;

    const lines = text.split('\n');
    const outLines: string[] = [];
    for (const line of lines) {
      if (!line.trim()) {
        outLines.push('');
        continue;
      }
      const prefixMatch = line.match(/^(\s*(?:[•\-–—*]|\d+[.)])\s*)/);
      const prefix = prefixMatch ? prefixMatch[1] : '';
      const body = line.slice(prefix.length);
      if (!body.trim()) {
        outLines.push(line);
        continue;
      }
      const chunks = splitTextForQuickTranslate(body, 400);
      const translatedChunks = await Promise.all(
        chunks.map((c) => translateChunkFree(c, src, dst))
      );
      outLines.push(`${prefix}${translatedChunks.join(' ')}`);
    }
    return outLines.join('\n');
  };

  try {
    // Deduplicate identical texts in the batch and process with concurrency limit = 6
    const uniqueTexts = Array.from(new Set(items.filter(Boolean)));
    const resultMap = new Map<string, string>();
    const CONCURRENCY = 6;
    for (let i = 0; i < uniqueTexts.length; i += CONCURRENCY) {
      const slice = uniqueTexts.slice(i, i + CONCURRENCY);
      const translatedSlice = await Promise.all(slice.map((t) => translateSingleBlock(t)));
      slice.forEach((orig, idx) => {
        resultMap.set(orig, translatedSlice[idx] || orig);
      });
    }

    const translations = items.map((t) => (t ? resultMap.get(t) ?? t : ''));
    return res.json({
      success: true,
      translations,
      targetLang: dst,
    });
  } catch (err: any) {
    return res.status(502).json({
      success: false,
      error: `Không thể dịch toàn màn hình lúc này: ${String(err?.message || 'Lỗi mạng').slice(0, 140)}`,
    });
  }
});

// Fast recursive mtime check so AI Studio preview can serve prebuilt, minified dist/
// immediately (<1s boot vs 24MB+ unbundled dev waterfall) while automatically falling
// back to live Vite dev middleware the instant any source file is edited without a rebuild.
function getLatestMtimeMs(targetPath: string): number {
  try {
    const stat = fs.statSync(targetPath);
    if (!stat.isDirectory()) return stat.mtimeMs;
    let latest = stat.mtimeMs;
    const entries = fs.readdirSync(targetPath, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.name.startsWith('.') || entry.name === 'node_modules' || entry.name === 'dist') {
        continue;
      }
      const childPath = path.join(targetPath, entry.name);
      const childMtime = entry.isDirectory()
        ? getLatestMtimeMs(childPath)
        : fs.statSync(childPath).mtimeMs;
      if (childMtime > latest) latest = childMtime;
    }
    return latest;
  } catch {
    return 0;
  }
}

// =========================================================================
// HARDENED EMAIL EXISTENCE & DNS MX VERIFICATION API (/api/verify-email)
// =========================================================================
interface ServerMxCacheEntry {
  hasMx: boolean;
  mxHost?: string;
  lookupFailed?: boolean;
  expiresAt: number;
}
const serverMxCache = new Map<string, ServerMxCacheEntry>();
const serverEmailVerifyRateMap = new Map<string, { count: number; resetAt: number }>();

function checkEmailVerifyRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = serverEmailVerifyRateMap.get(ip);
  if (!entry || now > entry.resetAt) {
    if (serverEmailVerifyRateMap.size > 1000) serverEmailVerifyRateMap.clear();
    serverEmailVerifyRateMap.set(ip, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (entry.count >= 35) return false;
  entry.count += 1;
  return true;
}

async function resolvePublicDomainMxServer(domain: string): Promise<ServerMxCacheEntry> {
  const cleanDomain = domain.trim().toLowerCase();
  const now = Date.now();
  const cached = serverMxCache.get(cleanDomain);
  if (cached && cached.expiresAt > now) return cached;

  if (!isSafePublicEmailDomain(cleanDomain)) {
    return { hasMx: false, expiresAt: now + 10 * 60_000 };
  }

  const withTimeout = async <T,>(promise: Promise<T>, ms: number): Promise<T> => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      return await Promise.race([
        promise,
        new Promise<T>((_res, rej) => {
          timer = setTimeout(() => rej(new Error('DNS_TIMEOUT')), ms);
        })
      ]);
    } finally {
      if (timer) clearTimeout(timer);
    }
  };

  let entry: ServerMxCacheEntry = { hasMx: false, expiresAt: now + 10 * 60_000 };
  try {
    const records = await withTimeout(dns.promises.resolveMx(cleanDomain), 3200);
    if (Array.isArray(records) && records.length > 0) {
      const sorted = [...records].sort((a, b) => a.priority - b.priority);
      const topHost = String(sorted[0]?.exchange || '').trim();
      entry =
        topHost && topHost !== '.'
          ? { hasMx: true, mxHost: topHost, expiresAt: now + 10 * 60_000 }
          : { hasMx: false, expiresAt: now + 10 * 60_000 };
    }
  } catch (err: any) {
    const code = String(err?.code || err?.message || '');
    if (code === 'ENOTFOUND' || code === 'NXDOMAIN') {
      entry = { hasMx: false, expiresAt: now + 10 * 60_000 };
    } else if (code === 'ENODATA' || code === 'NODATA') {
      try {
        const aRecords = await withTimeout(dns.promises.resolve4(cleanDomain), 2000);
        entry =
          Array.isArray(aRecords) && aRecords.length > 0
            ? { hasMx: true, mxHost: cleanDomain, expiresAt: now + 10 * 60_000 }
            : { hasMx: false, expiresAt: now + 10 * 60_000 };
      } catch {
        entry = { hasMx: false, expiresAt: now + 10 * 60_000 };
      }
    } else {
      entry = { hasMx: true, lookupFailed: true, expiresAt: now + 60_000 };
    }
  }

  if (serverMxCache.size >= 500) serverMxCache.clear();
  serverMxCache.set(cleanDomain, entry);
  return entry;
}

app.post('/api/verify-email', async (req: Request, res: Response) => {
  const forwarded = String(req.headers['x-forwarded-for'] || '').split(',')[0]?.trim();
  const clientIp = forwarded || String(req.socket?.remoteAddress || 'unknown');
  if (!checkEmailVerifyRateLimit(clientIp)) {
    res.status(429).json({
      success: false,
      error: 'Bạn kiểm tra email quá nhanh. Vui lòng đợi vài giây rồi thử lại.'
    });
    return;
  }

  const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
  const isBatch = Array.isArray(body.emails);
  const rawList: string[] = isBatch
    ? (body.emails as unknown[])
        .slice(0, 80)
        .map((e) => normalizeEmailInput(String(e || '')).slice(0, 160))
        .filter(Boolean)
    : [normalizeEmailInput(String(body.email || '')).slice(0, 160)].filter(Boolean);

  if (rawList.length === 0) {
    res.status(400).json({ success: false, error: 'Vui lòng cung cấp địa chỉ email cần kiểm tra.' });
    return;
  }

  const uniqueEmails = Array.from(new Set(rawList));
  const domainsToCheck = new Set<string>();
  for (const email of uniqueEmails) {
    const local = evaluateEmailLocally(email);
    if (local.status === 'valid' || local.status === 'suspicious') {
      const atIdx = local.email.lastIndexOf('@');
      const dom = atIdx >= 0 ? local.email.slice(atIdx + 1) : '';
      if (dom && isSafePublicEmailDomain(dom)) {
        domainsToCheck.add(dom);
      }
    }
  }

  const domainMxMap = new Map<string, ServerMxCacheEntry>();
  const domainArr = Array.from(domainsToCheck);
  for (let i = 0; i < domainArr.length; i += 6) {
    const slice = domainArr.slice(i, i + 6);
    const resolved = await Promise.all(slice.map((d) => resolvePublicDomainMxServer(d)));
    slice.forEach((d, idx) => domainMxMap.set(d, resolved[idx]));
  }

  const now = Date.now();
  const results: EmailVerificationResult[] = uniqueEmails.map((rawEmail) => {
    const base = evaluateEmailLocally(rawEmail);
    if (
      base.status === 'invalid_syntax' ||
      base.status === 'disposable' ||
      base.status === 'typo'
    ) {
      return base;
    }
    const atIndex = base.email.lastIndexOf('@');
    const domain = atIndex >= 0 ? base.email.slice(atIndex + 1) : '';
    const mxInfo = domainMxMap.get(domain);
    if (!mxInfo) return base;
    if (!mxInfo.hasMx) {
      return {
        email: base.email,
        status: 'no_mx',
        label: 'Tên miền không tồn tại',
        reason: `Tên miền "@${domain}" không có máy chủ nhận thư (DNS MX). Email này không tồn tại hoặc không thể nhận thư.`,
        checkedAt: now,
        source: 'dns_mx'
      };
    }
    if (base.status === 'suspicious') {
      return {
        ...base,
        mxHost: mxInfo.mxHost,
        checkedAt: now,
        source: 'dns_mx'
      };
    }
    if (mxInfo.lookupFailed) {
      return {
        email: base.email,
        status: 'unknown',
        label: 'Chưa xác minh DNS',
        reason: `Cú pháp hợp lệ nhưng tạm thời chưa tra cứu được máy chủ thư của "@${domain}".`,
        checkedAt: now,
        source: 'dns_mx'
      };
    }
    return {
      email: base.email,
      status: 'valid',
      label: 'Email hợp lệ (MX)',
      reason: `Tên miền "@${domain}" có máy chủ nhận thư hoạt động (${mxInfo.mxHost || domain}).`,
      mxHost: mxInfo.mxHost,
      checkedAt: now,
      source: 'dns_mx'
    };
  });

  if (isBatch) {
    res.status(200).json({ success: true, results });
    return;
  }
  res.status(200).json({ success: true, result: results[0] });
});

// API: Trạng thái & gửi thư thông báo trực tiếp từ hộp thư chính thức quantri@smartplan.pro.vn (SMTP)
function extractExpressFirebaseIdToken(req: Request): string {
  const headerToken = String(req.headers['x-firebase-id-token'] || '').trim();
  if (headerToken) return headerToken;
  const authHeader = String(req.headers.authorization || '').trim();
  if (authHeader.toLowerCase().startsWith('bearer ')) {
    return authHeader.slice(7).trim();
  }
  return '';
}

app.get('/api/mail/status', (_req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json({ success: true, ...getSmtpMailboxStatus() });
});

app.post('/api/mail/send', async (req: Request, res: Response) => {
  try {
    const caller = await verifyMailCallerFromToken(extractExpressFirebaseIdToken(req));
    if (!caller.ok) {
      res.status(401).json({ success: false, code: 'UNAUTHORIZED', error: caller.reason });
      return;
    }
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const result = await validateAndSendSmtpNotification({
      caller,
      payload: {
        to: body.to,
        subject: body.subject,
        htmlBody: body.htmlBody,
        replyTo: body.replyTo,
        attachments: Array.isArray(body.attachments) ? body.attachments : undefined,
      },
    });
    res.status(result.status).json({
      success: result.ok,
      code: result.code,
      id: result.messageId,
      fromEmail: result.fromEmail,
      error: result.error,
    });
  } catch (err: any) {
    console.error('[/api/mail/send] Error:', err?.message || err);
    res.status(500).json({ success: false, error: 'Lỗi máy chủ khi gửi thư thông báo.' });
  }
});

app.post('/api/mail/test', async (req: Request, res: Response) => {
  try {
    const caller = await verifyMailCallerFromToken(extractExpressFirebaseIdToken(req));
    if (!caller.ok) {
      res.status(401).json({ success: false, code: 'UNAUTHORIZED', error: caller.reason });
      return;
    }
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const result = await sendAdminSmtpTestEmail({
      caller,
      targetEmail: typeof body.to === 'string' ? body.to : undefined,
    });
    res.status(result.status).json({
      success: result.ok,
      code: result.code,
      messageId: result.messageId,
      fromEmail: result.fromEmail,
      toEmail: result.toEmail,
      error: result.error,
    });
  } catch (err: any) {
    console.error('[/api/mail/test] Error:', err?.message || err);
    res.status(500).json({ success: false, error: 'Lỗi máy chủ khi kiểm tra hộp thư.' });
  }
});

// Setup Vite middleware in dev or static files in production / fresh AI Studio build
async function startServer() {
  const distDir = path.resolve(__dirname, 'dist');
  const distIndex = path.resolve(distDir, 'index.html');
  const srcDir = path.resolve(__dirname, 'src');
  const rootIndexHtml = path.resolve(__dirname, 'index.html');
  const disableHmr = process.env.DISABLE_HMR === 'true';
  const forceProd = process.env.NODE_ENV === 'production';

  let cachedDistFresh = false;
  let lastFreshCheckAt = 0;

  const isDistFresh = (forceCheck = false): boolean => {
    if (!fs.existsSync(distIndex)) {
      cachedDistFresh = false;
      return false;
    }
    if (forceProd) return true;
    const now = Date.now();
    if (!forceCheck && now - lastFreshCheckAt < 2500) {
      return cachedDistFresh;
    }
    lastFreshCheckAt = now;
    try {
      const distMtime = fs.statSync(distIndex).mtimeMs;
      const rootHtmlMtime = fs.existsSync(rootIndexHtml) ? fs.statSync(rootIndexHtml).mtimeMs : 0;
      if (rootHtmlMtime > distMtime + 500) {
        cachedDistFresh = false;
        return false;
      }
      const srcLatestMtime = getLatestMtimeMs(srcDir);
      cachedDistFresh = distMtime + 500 >= srcLatestMtime;
      return cachedDistFresh;
    } catch {
      cachedDistFresh = false;
      return false;
    }
  };

  const canUsePrebuiltFastPath = (forceProd && fs.existsSync(distIndex)) || (disableHmr && isDistFresh(true));
  const httpServer = http.createServer(app);

  // Always serve runtime-updated audio & SGK library files first in both dev and prebuilt modes
  app.use(
    '/audio/intro-tts',
    express.static(PERMANENT_INTRO_TTS_DIR, {
      etag: true,
      setHeaders: (res, filePath) => {
        if (path.basename(filePath) === 'manifest.json') {
          res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        } else {
          res.setHeader('Cache-Control', 'public, max-age=2592000');
        }
      },
    })
  );

  app.use(
    '/sgk-library',
    express.static(PUBLIC_SGK_LIB_DIR, {
      etag: true,
      setHeaders: (res, filePath) => {
        if (path.basename(filePath) === 'catalog.json') {
          res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        } else {
          res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        }
      },
    })
  );

  const PUBLIC_PDFJS_DIR = path.resolve(__dirname, 'public', 'pdfjs');
  app.use(
    '/pdfjs',
    express.static(PUBLIC_PDFJS_DIR, {
      etag: true,
      setHeaders: (res, filePath) => {
        if (filePath.endsWith('.wasm')) {
          res.setHeader('Content-Type', 'application/wasm');
        }
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      },
    })
  );

  let viteMiddlewarePromise: Promise<any> | null = null;
  const getViteMiddlewares = () => {
    if (!viteMiddlewarePromise) {
      viteMiddlewarePromise = (async () => {
        const { createServer: createViteServer } = await import('vite');
        const enableHmr = process.env.ENABLE_HMR === 'true' && !disableHmr;
        const vite = await createViteServer({
          server: {
            middlewareMode: true,
            ws: enableHmr ? undefined : false,
            hmr: enableHmr ? { server: httpServer } : false,
          },
          appType: 'spa',
        });
        return vite.middlewares;
      })();
    }
    return viteMiddlewarePromise;
  };

  if (disableHmr && !forceProd) {
    // Ensure AI Studio preview never stays pinned to an old cached Workbox service worker
    app.get('/sw.js', (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.type('application/javascript; charset=utf-8').send(`
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    try {
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => caches.delete(k)));
    } catch {}
    await self.registration.unregister();
    const clients = await self.clients.matchAll({ type: 'window' });
    clients.forEach((client) => client.navigate(client.url));
  })());
});
`);
    });

    app.get('/@vite/client', (_req, res) => {
      res.type('application/javascript; charset=utf-8').send(`
const sheetsMap = new Map();
export function updateStyle(id, content) {
  if (typeof document === 'undefined') return;
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  } else {
    style.textContent = content;
  }
}
export function removeStyle(id) {
  if (typeof document === 'undefined') return;
  const style = sheetsMap.get(id);
  if (style) {
    document.head.removeChild(style);
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    decline() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url, queryToInject) {
  if (!url || !queryToInject) return url;
  const sep = url.includes('?') ? '&' : '?';
  return url + sep + queryToInject;
}
const BaseErrorOverlay = typeof HTMLElement !== 'undefined' ? HTMLElement : class {};
export class ErrorOverlay extends BaseErrorOverlay {}
`);
    });
  }

  const distStaticMiddleware = express.static(distDir, {
    etag: true,
    setHeaders: (res, filePath) => {
      const base = path.basename(filePath);
      if (
        base === 'index.html' ||
        base === 'sw.js' ||
        base === 'registerSW.js' ||
        base === 'manifest.webmanifest' ||
        base === 'catalog.json' ||
        base === 'manifest.json'
      ) {
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      } else if (
        filePath.includes(`${path.sep}sgk-library${path.sep}files${path.sep}`) ||
        (filePath.includes(`${path.sep}assets${path.sep}`) && !filePath.includes(`${path.sep}aistudio${path.sep}`))
      ) {
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      } else {
        res.setHeader('Cache-Control', 'public, max-age=604800');
      }
    },
  });

  const publicAssetsStaticMiddleware = express.static(path.resolve(__dirname, 'public', 'assets'), {
    maxAge: '7d',
    etag: true,
  });

  const sendDistIndexOrFallbackToVite = (
    req: Request,
    res: Response,
    next: express.NextFunction
  ) => {
    if (!fs.existsSync(distIndex)) {
      cachedDistFresh = false;
      getViteMiddlewares()
        .then((mw) => mw(req, res, next))
        .catch(next);
      return;
    }
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.sendFile(distIndex, (err) => {
      if (!err) return;
      cachedDistFresh = false;
      if (res.headersSent) return;
      getViteMiddlewares()
        .then((mw) => mw(req, res, next))
        .catch(next);
    });
  };

  if (forceProd) {
    app.use(distStaticMiddleware);
    app.use('/assets', publicAssetsStaticMiddleware);
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) {
        next();
        return;
      }
      sendDistIndexOrFallbackToVite(req, res, next);
    });
  } else if (disableHmr) {
    // AI Studio container mode: serve fast prebuilt dist/ whenever it's up-to-date,
    // and seamlessly switch to lazy Vite dev middleware if source files are edited live.
    if (!canUsePrebuiltFastPath) {
      // Pre-warm Vite middleware in background only when dist/ is missing or stale
      void getViteMiddlewares();
    }
    app.use((req, res, next) => {
      if (req.path.startsWith('/api/')) {
        next();
        return;
      }
      if (isDistFresh()) {
        distStaticMiddleware(req, res, () => {
          if (req.path.startsWith('/assets/')) {
            publicAssetsStaticMiddleware(req, res, () => next());
            return;
          }
          if (req.method === 'GET' && !path.extname(req.path)) {
            sendDistIndexOrFallbackToVite(req, res, next);
            return;
          }
          next();
        });
        return;
      }
      // Fallback to Vite dev middleware when source files are newer than dist/
      if (req.path.startsWith('/assets/')) {
        publicAssetsStaticMiddleware(req, res, () => {
          getViteMiddlewares()
            .then((mw) => mw(req, res, next))
            .catch(next);
        });
        return;
      }
      getViteMiddlewares()
        .then((mw) => mw(req, res, next))
        .catch(next);
    });
  } else {
    const viteMiddlewares = await getViteMiddlewares();
    app.use('/assets', publicAssetsStaticMiddleware);
    app.use(viteMiddlewares);
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(
      `PE SmartPlan 2.0 server running on http://0.0.0.0:${PORT} (${
        forceProd ? 'production' : canUsePrebuiltFastPath ? 'prebuilt-fast' : 'vite-dev'
      })`
    );
  });
}

startServer();
