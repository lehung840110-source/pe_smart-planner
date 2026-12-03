import { GoogleGenAI } from '@google/genai';
import {
  getIntroAudioChapter,
  IntroVoiceMode
} from '../../../src/data/introAudioScripts';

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

    if (!ttsAi) {
      return res.status(503).json({
        error: 'Chưa cấu hình khóa Gemini API (GEMINI_API_KEY) trên máy chủ để tạo giọng đọc AI.'
      });
    }

    const requestParams: any =
      voiceMode === 'dialogue'
        ? {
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
                    { speaker: 'MinhAnh', voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } } },
                    { speaker: 'QuocBao', voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Puck' } } }
                  ]
                }
              }
            }
          }
        : {
            model: 'gemini-3.8-flash-lite-tts',
            contents: [
              {
                role: 'user',
                parts: [
                  {
                    text: chapter.monologueText,
                    speechMetadata: {
                      style:
                        voiceMode === 'female'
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
                    voiceName: voiceMode === 'female' ? 'Kore' : 'Puck'
                  }
                }
              }
            }
          };

    const stream = await ttsAi.models.generateContentStream(requestParams);
    let headersSent = false;
    let firstChunk = true;

    for await (const chunk of stream) {
      const part = (chunk as any)?.candidates?.[0]?.content?.parts?.[0]?.inlineData;
      const b64 = part?.data;
      if (!b64) continue;

      let pcmBuf = Buffer.from(b64, 'base64');
      if (firstChunk && pcmBuf.length > 44 && pcmBuf.subarray(0, 4).toString('ascii') === 'RIFF') {
        pcmBuf = pcmBuf.subarray(44);
      }
      firstChunk = false;
      if (pcmBuf.length === 0) continue;

      if (!headersSent) {
        headersSent = true;
        res.status(200);
        res.setHeader('Content-Type', 'application/octet-stream');
        res.setHeader('X-Audio-Format', 'pcm-s16le');
        res.setHeader('X-Audio-Sample-Rate', '24000');
        res.setHeader('Cache-Control', 'no-store');
        res.setHeader('X-Accel-Buffering', 'no');
        res.flushHeaders?.();
      }
      res.write(pcmBuf);
    }

    if (!headersSent) {
      return res.status(502).json({
        error: 'AI chưa trả về dữ liệu âm thanh cho mục này. Vui lòng thử lại.'
      });
    }

    return res.end();
  } catch (err: any) {
    if (res.headersSent) {
      try {
        res.end();
      } catch {}
      return;
    }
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
