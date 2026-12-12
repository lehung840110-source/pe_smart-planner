import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Clapperboard,
  Download,
  Film,
  Loader2,
  Mic,
  Music,
  Play,
  Sparkles,
  Wand2,
} from 'lucide-react';
import {
  CinematicVideoScriptResult,
  MarketingEducationLevel,
  analyzePostForCinematicVideoWithAI,
  pollCinematicMarketingVideoJob,
  startCinematicMarketingVideoWithAI,
} from '../services/adminMarketingService';

export interface ReadyCinematicMarketingVideo {
  jobId: string;
  videoUrl: string;
  durationSec: number;
  resolution: '720p' | '1080p';
  aspectRatio: '9:16' | '16:9';
  sizeBytes: number;
  hasVoiceover: boolean;
  hasBgm: boolean;
}

interface MarketingCinematicVideoPanelProps {
  title: string;
  topic: string;
  fanpageContent: string;
  goal: string;
  educationLevel: MarketingEducationLevel;
  authToken?: string | null;
  activeVideo: ReadyCinematicMarketingVideo | null;
  attachVideoToFb: boolean;
  onAttachVideoChange: (val: boolean) => void;
  onVideoReady: (video: ReadyCinematicMarketingVideo) => void;
  onNotify: (type: 'success' | 'error' | 'info', msg: string) => void;
}

export const MarketingCinematicVideoPanel: React.FC<MarketingCinematicVideoPanelProps> = ({
  title,
  topic,
  fanpageContent,
  goal,
  educationLevel,
  authToken,
  activeVideo,
  attachVideoToFb,
  onAttachVideoChange,
  onVideoReady,
  onNotify,
}) => {
  const [durationSec, setDurationSec] = useState<10 | 12 | 15>(15);
  const [aspectRatio, setAspectRatio] = useState<'9:16' | '16:9'>('9:16');
  const [resolution, setResolution] = useState<'720p' | '1080p'>('720p');
  const [teacherVoice, setTeacherVoice] = useState<'female' | 'male' | 'none'>('female');
  const [bgmMood, setBgmMood] = useState<'upbeat_primary' | 'energetic_sport' | 'none'>('upbeat_primary');

  const [isWritingScript, setIsWritingScript] = useState<boolean>(false);
  const [scriptResult, setScriptResult] = useState<CinematicVideoScriptResult | null>(null);
  const [cinematicPromptEn, setCinematicPromptEn] = useState<string>('');
  const [voiceoverScriptVi, setVoiceoverScriptVi] = useState<string>('');
  const [showPromptEditor, setShowPromptEditor] = useState<boolean>(false);

  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [progressLabel, setProgressLabel] = useState<string>('');
  const [elapsedSec, setElapsedSec] = useState<number>(0);
  const [genError, setGenError] = useState<string | null>(null);

  const pollTimerRef = useRef<number | null>(null);
  const cancelledRef = useRef<boolean>(false);

  useEffect(() => {
    return () => {
      cancelledRef.current = true;
      if (pollTimerRef.current) {
        window.clearTimeout(pollTimerRef.current);
      }
    };
  }, []);

  const handleWriteCinematicScript = async (): Promise<CinematicVideoScriptResult | null> => {
    const content = fanpageContent.trim() || topic.trim() || title.trim();
    if (!content) {
      onNotify('error', 'Hãy tạo hoặc nhập nội dung bài viết trước khi AI đạo diễn kịch bản phim 15 giây.');
      return null;
    }
    setIsWritingScript(true);
    setGenError(null);
    try {
      const result = await analyzePostForCinematicVideoWithAI(
        {
          title: title.trim(),
          topic: topic.trim(),
          fanpageContent: content,
          goal,
          educationLevel,
          aspectRatio,
          durationSec,
        },
        authToken
      );
      setScriptResult(result);
      setCinematicPromptEn(result.cinematicPromptEn);
      setVoiceoverScriptVi(result.voiceoverScriptVi);
      setTeacherVoice(result.recommendedVoice);
      setBgmMood(result.recommendedMusicMood);
      onNotify(
        'success',
        `AI đã viết xong kịch bản phim điện ảnh ${durationSec}s "${result.storyTitle}" với chuyển động máy quay liền mạch!`
      );
      return result;
    } catch (err: any) {
      const msg = String(err?.message || 'Không thể đạo diễn kịch bản phim AI lúc này.');
      setGenError(msg);
      onNotify('error', msg);
      return null;
    } finally {
      setIsWritingScript(false);
    }
  };

  const handleGenerateCinematicFilm = async () => {
    let promptToUse = cinematicPromptEn.trim();
    let voiceTextToUse = voiceoverScriptVi.trim();
    let voiceToUse = teacherVoice;
    let bgmToUse = bgmMood;

    if (!promptToUse) {
      const generated = await handleWriteCinematicScript();
      if (!generated?.cinematicPromptEn) return;
      promptToUse = generated.cinematicPromptEn;
      voiceTextToUse = generated.voiceoverScriptVi;
      voiceToUse = generated.recommendedVoice;
      bgmToUse = generated.recommendedMusicMood;
    }

    cancelledRef.current = false;
    setIsGenerating(true);
    setGenError(null);
    setElapsedSec(1);
    setProgressLabel(`Đang khởi tạo máy quay AI điện ảnh ${durationSec}s (${resolution} · ${aspectRatio})...`);

    try {
      const started = await startCinematicMarketingVideoWithAI(
        {
          cinematicPromptEn: promptToUse,
          voiceoverScriptVi: voiceTextToUse,
          aspectRatio,
          resolution,
          durationSec,
          teacherVoice: voiceToUse,
          bgmMood: bgmToUse,
          educationLevel,
        },
        authToken
      );

      const startedAt = Date.now();
      const pollLoop = async () => {
        if (cancelledRef.current) return;
        try {
          const st = await pollCinematicMarketingVideoJob(started.jobId, authToken);
          if (cancelledRef.current) return;
          setElapsedSec(st.elapsedSec || Math.max(1, Math.round((Date.now() - startedAt) / 1000)));
          if (st.progressLabel) setProgressLabel(st.progressLabel);

          if (st.status === 'completed' && st.videoUrl) {
            setIsGenerating(false);
            const ready: ReadyCinematicMarketingVideo = {
              jobId: st.jobId,
              videoUrl: st.videoUrl,
              durationSec: st.durationSec || durationSec,
              resolution: st.resolution || resolution,
              aspectRatio: st.aspectRatio || aspectRatio,
              sizeBytes: st.sizeBytes || 0,
              hasVoiceover: Boolean(st.hasVoiceover),
              hasBgm: Boolean(st.hasBgm),
            };
            onVideoReady(ready);
            onAttachVideoChange(true);
            onNotify(
              'success',
              `Đã quay xong phim AI điện ảnh ${ready.durationSec}s chuẩn MP4 Facebook Reels! Thầy cô có thể xem trước, tải về hoặc bấm Đăng thẳng lên Fanpage ngay.`
            );
            return;
          }

          if (st.status === 'failed') {
            setIsGenerating(false);
            const errMsg = st.error || 'Dựng phim AI thất bại. Vui lòng thử lại.';
            setGenError(errMsg);
            onNotify('error', errMsg);
            return;
          }

          pollTimerRef.current = window.setTimeout(pollLoop, 4000);
        } catch (err: any) {
          if (cancelledRef.current) return;
          setIsGenerating(false);
          const errMsg = String(err?.message || 'Mất kết nối khi theo dõi tiến độ phim AI.');
          setGenError(errMsg);
          onNotify('error', errMsg);
        }
      };

      pollTimerRef.current = window.setTimeout(pollLoop, 3500);
    } catch (err: any) {
      setIsGenerating(false);
      const errMsg = String(err?.message || 'Không thể bắt đầu dựng phim AI.');
      setGenError(errMsg);
      onNotify('error', errMsg);
    }
  };

  const handleDownloadFilm = () => {
    if (!activeVideo) return;
    const link = document.createElement('a');
    link.href = activeVideo.videoUrl;
    const slug = (scriptResult?.storyTitle || title || topic || 'phim-ai-gdtc-15s')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 44);
    link.download = `${slug || 'phim-ai-15s'}.mp4`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-3.5">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleWriteCinematicScript()}
            disabled={isWritingScript || isGenerating || (!fanpageContent.trim() && !title.trim() && !topic.trim())}
            className="min-h-[38px] px-3.5 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer disabled:opacity-45 shadow-sm"
          >
            {isWritingScript ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Wand2 className="w-3.5 h-3.5" />
            )}
            <span>
              {isWritingScript
                ? `AI đang viết kịch bản phim ${durationSec}s...`
                : `1. AI Viết Kịch Bản Điện Ảnh ${durationSec}s`}
            </span>
          </button>

          <button
            type="button"
            onClick={handleGenerateCinematicFilm}
            disabled={isGenerating || isWritingScript}
            className="min-h-[38px] px-4 py-2 rounded-xl bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-700 hover:to-amber-700 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer disabled:opacity-45 shadow-sm"
          >
            {isGenerating ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Clapperboard className="w-3.5 h-3.5" />
            )}
            <span>
              {isGenerating
                ? `Đang quay phim AI (${elapsedSec}s)...`
                : `2. Quay Phim AI Thật (${durationSec}s · ${resolution})`}
            </span>
          </button>
        </div>

        {activeVideo && (
          <button
            type="button"
            onClick={handleDownloadFilm}
            className="min-h-[36px] px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer shadow-2xs"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Tải Phim (.MP4)</span>
          </button>
        )}
      </div>

      {/* Info Highlight Banner */}
      <div className="rounded-xl border border-indigo-200 bg-indigo-50/80 px-3.5 py-2.5 text-xs text-indigo-950 flex items-start gap-2">
        <Sparkles className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
        <div className="leading-relaxed">
          <span className="font-extrabold">Phim AI Điện Ảnh liền mạch (không phải ảnh ghép rời rạc): </span>
          <span>
            AI tự chuyển thể bài viết thành câu chuyện 3 nhịp dài tới 15 giây, quay bằng cú máy steadicam mượt mà có chuyển động nhân vật thật, tự lồng giọng bình tiếng Việt & xuất chuẩn MP4 H.264/AAC đăng thẳng Facebook Reels không lỗi định dạng.
          </span>
        </div>
      </div>

      {genError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-900 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <span className="font-semibold leading-relaxed">{genError}</span>
        </div>
      )}

      {/* Main 2-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left: Cinema Player & Attach to Facebook */}
        <div className="lg:col-span-5 flex flex-col items-center gap-2.5">
          <div
            className={`w-full rounded-2xl border border-slate-200 bg-slate-950 p-2 shadow-md relative overflow-hidden ${
              aspectRatio === '9:16' ? 'max-w-[270px]' : 'max-w-[430px]'
            }`}
          >
            {activeVideo && !isGenerating ? (
              <video
                key={activeVideo.videoUrl}
                src={activeVideo.videoUrl}
                controls
                playsInline
                className="w-full h-auto rounded-xl block bg-black"
              />
            ) : (
              <div
                className={`${
                  aspectRatio === '9:16' ? 'aspect-[9/16]' : 'aspect-video'
                } w-full rounded-xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-950 p-4 flex flex-col justify-between text-white relative overflow-hidden`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2 py-0.5 rounded-md bg-rose-500 text-white text-[10px] font-black uppercase">
                    CINEMA AI · {durationSec}S
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-white/10 text-slate-200 text-[10px] font-bold">
                    {aspectRatio} · {resolution}
                  </span>
                </div>

                <div className="my-auto text-center space-y-2.5 px-2">
                  <div className="w-14 h-14 mx-auto rounded-full bg-gradient-to-br from-rose-500 to-amber-500 flex items-center justify-center shadow-lg">
                    {isGenerating ? (
                      <Loader2 className="w-7 h-7 animate-spin text-white" />
                    ) : (
                      <Play className="w-6 h-6 fill-current text-white ml-0.5" />
                    )}
                  </div>
                  <p className="text-xs font-extrabold text-white leading-snug">
                    {isGenerating
                      ? progressLabel || 'Đang quay phim AI điện ảnh...'
                      : scriptResult?.storyTitle || 'Chưa có phim AI — bấm "Quay Phim AI Thật"'}
                  </p>
                  <p className="text-[11px] text-slate-300 leading-relaxed">
                    {isGenerating
                      ? `Đã chạy ${elapsedSec} giây · Máy chủ đang quay cảnh chuyển động mượt mà và hòa âm giọng bình tiếng Việt (thường mất 45–90 giây).`
                      : 'Chuyển động máy quay steadicam liên tục, ánh sáng điện ảnh tự nhiên và lời bình tiếng Việt giàu cảm xúc.'}
                  </p>
                </div>

                <div className="text-[10px] text-slate-400 text-center font-semibold">
                  Chuẩn MP4 (H.264 + AAC) · Đăng thẳng Facebook Reels
                </div>
              </div>
            )}
          </div>

          {activeVideo && (
            <div className="flex flex-wrap items-center justify-center gap-1.5 text-[11px] font-bold text-slate-600">
              <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200">
                {activeVideo.durationSec}s · {activeVideo.resolution}
              </span>
              {activeVideo.sizeBytes > 0 && (
                <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200">
                  {(activeVideo.sizeBytes / (1024 * 1024)).toFixed(1)} MB · MP4
                </span>
              )}
              {activeVideo.hasVoiceover && (
                <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Có giọng bình AI
                </span>
              )}
              {activeVideo.hasBgm && (
                <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200">
                  Có nhạc nền
                </span>
              )}
            </div>
          )}

          <label
            className={`inline-flex items-center gap-2 text-xs font-extrabold px-3 py-2 rounded-xl border ${
              activeVideo
                ? 'text-rose-900 bg-rose-50 border-rose-200 cursor-pointer'
                : 'text-slate-400 bg-slate-100 border-slate-200 cursor-not-allowed'
            }`}
          >
            <input
              type="checkbox"
              checked={attachVideoToFb && Boolean(activeVideo)}
              disabled={!activeVideo}
              onChange={(e) => onAttachVideoChange(e.target.checked)}
              className="rounded border-rose-300 text-rose-600"
            />
            <span>Đính kèm Phim AI 15s này khi Đăng / Hẹn giờ Fanpage</span>
          </label>
        </div>

        {/* Right: Director Settings + 3-Act Narrative Script + Voiceover */}
        <div className="lg:col-span-7 space-y-3">
          {/* Technical Settings Row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="space-y-1">
              <label className="text-[11px] font-extrabold text-slate-700">Độ dài phim liền mạch</label>
              <div className="grid grid-cols-3 gap-1">
                {([10, 12, 15] as const).map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => setDurationSec(sec)}
                    className={`py-1.5 rounded-lg text-xs font-extrabold border cursor-pointer transition ${
                      durationSec === sec
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {sec}s
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-extrabold text-slate-700">Khung hình</label>
              <div className="grid grid-cols-2 gap-1">
                {(
                  [
                    { id: '9:16', label: '9:16 Reels' },
                    { id: '16:9', label: '16:9 Ngang' },
                  ] as const
                ).map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setAspectRatio(r.id)}
                    className={`py-1.5 rounded-lg text-xs font-extrabold border cursor-pointer transition ${
                      aspectRatio === r.id
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-extrabold text-slate-700">Độ nét xuất phim</label>
              <div className="grid grid-cols-2 gap-1">
                {(
                  [
                    { id: '720p', label: '720p Nhanh' },
                    { id: '1080p', label: '1080p HD' },
                  ] as const
                ).map((q) => (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setResolution(q.id)}
                    className={`py-1.5 rounded-lg text-xs font-extrabold border cursor-pointer transition ${
                      resolution === q.id
                        ? 'bg-rose-600 text-white border-rose-600'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {q.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Voiceover & Music Settings */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="space-y-1">
              <label className="text-[11px] font-extrabold text-slate-700 flex items-center gap-1">
                <Mic className="w-3.5 h-3.5 text-indigo-600" />
                <span>Giọng bình tiếng Việt (TTS AI)</span>
              </label>
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    { id: 'female', label: 'Cô giáo' },
                    { id: 'male', label: 'Thầy giáo' },
                    { id: 'none', label: 'Tắt tiếng' },
                  ] as const
                ).map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setTeacherVoice(v.id)}
                    className={`py-1.5 rounded-lg text-xs font-extrabold border cursor-pointer ${
                      teacherVoice === v.id
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {v.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-extrabold text-slate-700 flex items-center gap-1">
                <Music className="w-3.5 h-3.5 text-emerald-600" />
                <span>Nhạc nền hòa âm không bản quyền</span>
              </label>
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    { id: 'upbeat_primary', label: 'Ấm áp' },
                    { id: 'energetic_sport', label: 'Năng động' },
                    { id: 'none', label: 'Không nhạc' },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setBgmMood(m.id)}
                    className={`py-1.5 rounded-lg text-xs font-extrabold border cursor-pointer ${
                      bgmMood === m.id
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* 3-Act Cinematic Storyboard Preview */}
          {scriptResult && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs font-black text-emerald-950 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Kịch bản phim: {scriptResult.storyTitle}</span>
                  </div>
                  <p className="text-[11px] text-emerald-900 mt-0.5 leading-relaxed">
                    {scriptResult.directorConcept}
                  </p>
                </div>
              </div>

              <div className="rounded-lg bg-white/90 border border-emerald-200/80 px-2.5 py-1.5 text-[11px] text-slate-700 flex items-start gap-1.5">
                <Camera className="w-3.5 h-3.5 text-indigo-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-extrabold text-indigo-900">Chuyển động máy quay mượt mà: </span>
                  <span>{scriptResult.cameraMovement}</span>
                </div>
              </div>

              <div className="space-y-1.5">
                {scriptResult.beats.map((beat, idx) => (
                  <div
                    key={idx}
                    className="rounded-lg bg-white border border-slate-200/80 px-2.5 py-2 text-[11px] flex items-start gap-2"
                  >
                    <span className="px-1.5 py-0.5 rounded bg-slate-900 text-white font-black text-[10px] shrink-0">
                      {beat.timeRange}
                    </span>
                    <div className="min-w-0 leading-snug">
                      <p className="font-bold text-slate-800">{beat.visualAction}</p>
                      <p className="text-[10px] text-indigo-700 font-semibold mt-0.5">
                        Máy quay: {beat.cameraMove}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Editable Vietnamese Voiceover Script */}
          <div className="space-y-1">
            <label className="text-[11px] font-extrabold text-slate-700">
              Lời bình tiếng Việt lồng vào phim ({durationSec}s · có thể sửa tự do trước khi quay)
            </label>
            <textarea
              rows={3}
              value={voiceoverScriptVi}
              onChange={(e) => setVoiceoverScriptVi(e.target.value)}
              placeholder='Bấm "1. AI Viết Kịch Bản Điện Ảnh 15s" để AI tự sáng tác lời bình giàu cảm xúc khớp với bài viết...'
              className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs text-slate-800 leading-relaxed focus:outline-none focus:border-indigo-500"
            />
          </div>

          {/* Optional Cinema Prompt Editor */}
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => setShowPromptEditor((v) => !v)}
              className="text-[11px] font-extrabold text-indigo-700 hover:text-indigo-900 flex items-center gap-1 cursor-pointer"
            >
              <Film className="w-3.5 h-3.5" />
              <span>
                {showPromptEditor
                  ? 'Ẩn kịch bản quay phim chi tiết (EN)'
                  : 'Xem / chỉnh sửa kịch bản quay phim chi tiết (EN)'}
              </span>
            </button>
            {showPromptEditor && (
              <textarea
                rows={4}
                value={cinematicPromptEn}
                onChange={(e) => setCinematicPromptEn(e.target.value)}
                placeholder="Cinematic English film prompt for continuous smooth camera motion..."
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-slate-50 text-[11px] text-slate-700 leading-relaxed focus:outline-none focus:border-indigo-500"
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
