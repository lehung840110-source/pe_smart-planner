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

const ttsMemoryCache = new Map<string, { audioBase64: string; mimeType: string; createdAt: number }>();

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
    const chapterId = String(body.chapterId || 'overview');
    const voiceMode = String(body.voiceMode || 'female') as IntroVoiceMode;

    if (!['female', 'male', 'dialogue'].includes(voiceMode)) {
      return res.status(400).json({ error: 'Chế độ giọng đọc không hợp lệ.' });
    }

    const chapter = getIntroAudioChapter(chapterId);
    if (!chapter) {
      return res.status(404).json({ error: 'Không tìm thấy mục nội dung cần đọc.' });
    }

    const cacheKey = `${INTRO_AUDIO_SCRIPT_VERSION}_${chapter.id}_${voiceMode}`;
    const cached = ttsMemoryCache.get(cacheKey);
    if (cached) {
      return res.status(200).json({
        success: true,
        chapterId: chapter.id,
        voiceMode,
        mimeType: cached.mimeType,
        audioBase64: cached.audioBase64,
        cached: true
      });
    }

    if (!ttsAi) {
      return res.status(503).json({
        error: 'Chưa cấu hình khóa Gemini API (GEMINI_API_KEY) trên máy chủ để tạo giọng đọc AI.'
      });
    }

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
      return res.status(502).json({
        error: 'AI chưa trả về dữ liệu âm thanh cho mục này. Vui lòng thử lại.'
      });
    }

    const mimeType = inlinePart?.mimeType || 'audio/wav';
    ttsMemoryCache.set(cacheKey, {
      audioBase64: base64Audio,
      mimeType,
      createdAt: Date.now()
    });

    return res.status(200).json({
      success: true,
      chapterId: chapter.id,
      voiceMode,
      mimeType,
      audioBase64: base64Audio,
      cached: false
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
