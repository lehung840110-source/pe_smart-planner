import { GoogleGenAI } from '@google/genai';
import {
  AudioGuideLang,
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

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store'
    }
  });
}

export async function POST(request: Request): Promise<Response> {
  let isEn = false;
  try {
    let body: Record<string, any> = {};
    try {
      body = (await request.json()) || {};
    } catch {
      body = {};
    }

    const chapterId = String(body.chapterId || 'overview');
    const voiceMode = String(body.voiceMode || 'female') as IntroVoiceMode;
    const lang: AudioGuideLang = String(body.lang || 'vi').toLowerCase() === 'en' ? 'en' : 'vi';
    isEn = lang === 'en';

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

    const femaleSpeaker = isEn ? 'Claire' : 'MinhAnh';
    const maleSpeaker = isEn ? 'Daniel' : 'QuocBao';

    const requestParams: any =
      voiceMode === 'dialogue'
        ? {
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
                      voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } }
                    },
                    {
                      speaker: maleSpeaker,
                      voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Puck' } }
                    }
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
                    voiceName: voiceMode === 'female' ? 'Kore' : 'Puck'
                  }
                }
              }
            }
          };

    const geminiStream = await ttsAi.models.generateContentStream(requestParams);
    const iterator = geminiStream[Symbol.asyncIterator]();

    // Pull first valid PCM chunk BEFORE returning HTTP 200 so upstream 429/500 errors return clean JSON
    let firstPcm: Uint8Array | null = null;
    while (!firstPcm) {
      const next = await iterator.next();
      if (next.done) break;
      const b64 = (next.value as any)?.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!b64) continue;
      let buf = Buffer.from(b64, 'base64');
      if (buf.length > 44 && buf.subarray(0, 4).toString('ascii') === 'RIFF') {
        buf = buf.subarray(44);
      }
      if (buf.length > 0) {
        firstPcm = new Uint8Array(buf);
      }
    }

    if (!firstPcm) {
      return jsonResponse(
        {
          error: isEn
            ? 'AI did not return audio data for this chapter. Please try again.'
            : 'AI chưa trả về dữ liệu âm thanh cho mục này. Vui lòng thử lại.'
        },
        502
      );
    }

    const readable = new ReadableStream<Uint8Array>({
      async start(controller) {
        try {
          controller.enqueue(firstPcm!);
          while (true) {
            const next = await iterator.next();
            if (next.done) break;
            const b64 = (next.value as any)?.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
            if (!b64) continue;
            const buf = Buffer.from(b64, 'base64');
            if (buf.length > 0) {
              controller.enqueue(new Uint8Array(buf));
            }
          }
          controller.close();
        } catch (err) {
          controller.error(err);
        }
      },
      async cancel() {
        try {
          await iterator.return?.(undefined);
        } catch {}
      }
    });

    return new Response(readable, {
      status: 200,
      headers: {
        'Content-Type': 'application/octet-stream',
        'X-Audio-Format': 'pcm-s16le',
        'X-Audio-Sample-Rate': '24000',
        'Cache-Control': 'no-store',
        'X-Accel-Buffering': 'no'
      }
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
