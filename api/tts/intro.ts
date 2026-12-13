import { GoogleGenAI } from '@google/genai';
import {
  AudioGuideLang,
  getChapterScriptVersion,
  getIntroAudioChapter,
  IntroVoiceMode
} from '../../src/data/introAudioScripts.js';

export const maxDuration = 60;

// Dedicated module-scope Gemini TTS client (v1beta required for speechMetadata & speechConfig)
const apiKey =
  process.env.GEMINI_API_KEY ||
  process.env.GOOGLE_API_KEY ||
  process.env.VITE_GEMINI_API_KEY;

const ttsAi =
  apiKey && apiKey !== 'MY_GEMINI_API_KEY'
    ? new GoogleGenAI({
        apiKey,
        apiVersion: 'v1beta',
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build'
          }
        }
      })
    : null;

const ttsMemoryCache = new Map<string, { wav: Buffer; createdAt: number }>();
const ttsInFlight = new Map<string, Promise<Buffer>>();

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
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36, 'ascii');
  header.writeUInt32LE(pcmData.length, 40);
  return Buffer.concat([header, pcmData]);
}

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store'
    }
  });
}

async function handleIntroTts(request: Request): Promise<Response> {
  let isEn = false;
  try {
    const url = new URL(request.url);
    let body: Record<string, any> = {};
    if (request.method === 'POST') {
      try {
        body = (await request.json()) || {};
      } catch {
        body = {};
      }
    }

    const chapterId = String(body.chapterId || url.searchParams.get('chapterId') || 'overview');
    const voiceMode = String(
      body.voiceMode || url.searchParams.get('voiceMode') || 'female'
    ) as IntroVoiceMode;
    const lang: AudioGuideLang =
      String(body.lang || url.searchParams.get('lang') || 'vi').toLowerCase() === 'en'
        ? 'en'
        : 'vi';
    isEn = lang === 'en';
    const cacheOnly =
      body.cacheOnly === true || String(url.searchParams.get('cacheOnly') || '').toLowerCase() === 'true';

    if (!['female', 'male', 'dialogue'].includes(voiceMode)) {
      return jsonResponse(
        { error: isEn ? 'Invalid voice mode.' : 'Chế độ giọng đọc không hợp lệ.' },
        400
      );
    }

    const chapter = getIntroAudioChapter(chapterId, lang);
    if (!chapter) {
      return jsonResponse(
        { error: isEn ? 'Audio guide chapter not found.' : 'Không tìm thấy mục nội dung cần đọc.' },
        404
      );
    }

    const wantsBinaryWav =
      (request.headers.get('accept') || '').includes('audio/wav') ||
      String(url.searchParams.get('format') || body.format || '').toLowerCase() === 'wav';

    const version = getChapterScriptVersion(chapter.id);
    const cacheKey = isEn
      ? `${version}_en_${chapter.id}_${voiceMode}`
      : `${version}_${chapter.id}_${voiceMode}`;
    let wavBuf = ttsMemoryCache.get(cacheKey)?.wav || null;
    let cached = Boolean(wavBuf);

    if (cacheOnly) {
      if (!wavBuf) {
        return new Response(null, { status: 204 });
      }
      return new Response(new Uint8Array(wavBuf), {
        status: 200,
        headers: {
          'Content-Type': 'audio/wav',
          'Content-Length': String(wavBuf.length),
          'X-Audio-Cached': '1',
          'Cache-Control': 'public, max-age=86400, s-maxage=86400, stale-while-revalidate=604800'
        }
      });
    }

    if (!wavBuf) {
      const pending = ttsInFlight.get(cacheKey);
      if (pending) {
        wavBuf = await pending;
        cached = true;
      } else {
        if (!ttsAi) {
          return jsonResponse(
            {
              error: isEn
                ? 'GEMINI_API_KEY is not configured on Vercel yet. Falling back to browser voice.'
                : 'Chưa cấu hình biến môi trường GEMINI_API_KEY trên Vercel (Vào Vercel → Settings → Environment Variables → thêm GEMINI_API_KEY rồi Redeploy).'
            },
            503
          );
        }

        const job = (async () => {
          let response: any;
          if (voiceMode === 'dialogue') {
            const femaleSpeaker = isEn ? 'Claire' : 'MinhAnh';
            const maleSpeaker = isEn ? 'Daniel' : 'QuocBao';
            response = await ttsAi.models.generateContent({
              model: 'gemini-3.8-flash-tts',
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
            });
          } else {
            const isFemale = voiceMode === 'female';
            response = await ttsAi.models.generateContent({
              model: 'gemini-3.8-flash-lite-tts',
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
            });
          }

          const inlinePart = response?.candidates?.[0]?.content?.parts?.[0]?.inlineData;
          const base64Audio = inlinePart?.data;
          if (!base64Audio) {
            const err: any = new Error(
              isEn
                ? 'AI did not return audio data for this chapter. Please try again.'
                : 'AI chưa trả về dữ liệu âm thanh cho mục này. Vui lòng thử lại.'
            );
            err.status = 502;
            throw err;
          }
          const rawBuf = Buffer.from(base64Audio, 'base64');
          const finalWav =
            rawBuf.length > 44 && rawBuf.subarray(0, 4).toString('ascii') === 'RIFF'
              ? rawBuf
              : createWavBufferFromPcm(rawBuf, 24000, 1, 16);
          ttsMemoryCache.set(cacheKey, { wav: finalWav, createdAt: Date.now() });
          return finalWav;
        })();

        ttsInFlight.set(cacheKey, job);
        try {
          wavBuf = await job;
        } finally {
          ttsInFlight.delete(cacheKey);
        }
      }
    }

    if (wantsBinaryWav) {
      return new Response(new Uint8Array(wavBuf), {
        status: 200,
        headers: {
          'Content-Type': 'audio/wav',
          'Content-Length': String(wavBuf.length),
          'X-Audio-Cached': cached ? '1' : '0',
          'Cache-Control': 'public, max-age=86400, s-maxage=86400, stale-while-revalidate=604800'
        }
      });
    }

    return jsonResponse({
      success: true,
      chapterId: chapter.id,
      voiceMode,
      lang,
      mimeType: 'audio/wav',
      audioBase64: wavBuf.toString('base64'),
      cached
    });
  } catch (err: any) {
    const status = Number(err?.status || err?.code) || 500;
    const msg = String(err?.message || (isEn ? 'AI voice generation failed' : 'Lỗi tạo giọng đọc AI'));
    if (status === 429 || msg.includes('RESOURCE_EXHAUSTED')) {
      return jsonResponse(
        {
          error: isEn
            ? 'AI voice quota is temporarily busy. Please try again shortly.'
            : 'Hết hạn mức gọi AI tạm thời. Vui lòng thử lại sau ít phút.'
        },
        429
      );
    }
    return jsonResponse(
      {
        error: isEn ? `Could not generate AI audio: ${msg}` : `Không thể tạo giọng đọc AI: ${msg}`
      },
      status >= 400 && status < 600 ? status : 500
    );
  }
}

export async function GET(request: Request): Promise<Response> {
  return handleIntroTts(request);
}

export async function POST(request: Request): Promise<Response> {
  return handleIntroTts(request);
}
