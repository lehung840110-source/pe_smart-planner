import { GoogleGenAI } from '@google/genai';
import {
  getIntroAudioChapter,
  INTRO_AUDIO_SCRIPT_VERSION,
  IntroVoiceMode
} from '../../src/data/introAudioScripts';

// Dedicated module-scope Gemini TTS client (v1beta required for speechMetadata & speechConfig)
const apiKey = process.env.GEMINI_API_KEY;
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

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST' && req.method !== 'GET') {
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    const body =
      req.method === 'POST'
        ? typeof req.body === 'string'
          ? JSON.parse(req.body)
          : req.body || {}
        : {};
    const chapterId = String(body.chapterId || req.query?.chapterId || 'overview');
    const voiceMode = String(body.voiceMode || req.query?.voiceMode || 'female') as IntroVoiceMode;

    if (!['female', 'male', 'dialogue'].includes(voiceMode)) {
      return res.status(400).json({ error: 'Chế độ giọng đọc không hợp lệ.' });
    }

    const chapter = getIntroAudioChapter(chapterId);
    if (!chapter) {
      return res.status(404).json({ error: 'Không tìm thấy mục nội dung cần đọc.' });
    }

    const wantsBinaryWav =
      String(req.headers?.accept || '').includes('audio/wav') ||
      String(req.query?.format || body.format || '').toLowerCase() === 'wav';

    const cacheKey = `${INTRO_AUDIO_SCRIPT_VERSION}_${chapter.id}_${voiceMode}`;
    let wavBuf = ttsMemoryCache.get(cacheKey)?.wav || null;
    let cached = Boolean(wavBuf);

    if (!wavBuf) {
      const pending = ttsInFlight.get(cacheKey);
      if (pending) {
        wavBuf = await pending;
        cached = true;
      } else {
        if (!ttsAi) {
          return res.status(503).json({
            error: 'Chưa cấu hình khóa Gemini API (GEMINI_API_KEY) trên máy chủ để tạo giọng đọc AI.'
          });
        }

        const job = (async () => {
          let response: any;
          if (voiceMode === 'dialogue') {
            response = await ttsAi.models.generateContent({
              model: 'gemini-3.8-flash-tts',
              contents: [
                {
                  role: 'user',
                  parts: chapter.dialogueTurns.map((turn) => ({
                    text: `${turn.speaker}: ${turn.text}`,
                    speechMetadata: {
                      speaker: turn.speaker,
                      style:
                        turn.speaker === 'MinhAnh'
                          ? 'Bright, warm, friendly 26-year-old Vietnamese female educator speaking natural Vietnamese in an engaging podcast co-host tone'
                          : 'Warm, confident, articulate 28-year-old Vietnamese male teacher speaking natural Vietnamese in a calm, friendly podcast host tone'
                    }
                  }))
                }
              ],
              config: {
                responseModalities: ['AUDIO'],
                speechConfig: {
                  multiSpeakerVoiceConfig: {
                    speakerVoiceConfigs: [
                      {
                        speaker: 'MinhAnh',
                        voiceConfig: {
                          prebuiltVoiceConfig: { voiceName: 'Kore' }
                        }
                      },
                      {
                        speaker: 'QuocBao',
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
                          ? 'Warm, bright, clear 26-year-old Vietnamese female educator speaking natural Vietnamese with friendly studio narration pace'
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
            const err: any = new Error('AI chưa trả về dữ liệu âm thanh cho mục này. Vui lòng thử lại.');
            err.status = 502;
            throw err;
          }
          const buf = Buffer.from(base64Audio, 'base64');
          ttsMemoryCache.set(cacheKey, { wav: buf, createdAt: Date.now() });
          return buf;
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
      res.setHeader('Content-Type', 'audio/wav');
      res.setHeader('Content-Length', String(wavBuf.length));
      res.setHeader('X-Audio-Cached', cached ? '1' : '0');
      res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=86400, stale-while-revalidate=604800');
      return res.status(200).send(wavBuf);
    }

    return res.status(200).json({
      success: true,
      chapterId: chapter.id,
      voiceMode,
      mimeType: 'audio/wav',
      audioBase64: wavBuf.toString('base64'),
      cached
    });
  } catch (err: any) {
    const status = Number(err?.status || err?.code) || 500;
    const msg = String(err?.message || 'Lỗi tạo giọng đọc AI');
    if (status === 429 || msg.includes('RESOURCE_EXHAUSTED')) {
      return res.status(429).json({
        error: 'Hết hạn mức gọi AI tạm thời. Vui lòng thử lại sau ít phút.'
      });
    }
    return res.status(status >= 400 && status < 600 ? status : 500).json({
      error: `Không thể tạo giọng đọc AI: ${msg}`
    });
  }
}
