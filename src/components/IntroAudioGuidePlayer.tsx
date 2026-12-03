import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Volume2,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Loader2,
  CheckCircle2,
  FileText,
  ChevronDown,
  ChevronUp,
  AlertCircle,
  RefreshCw,
  Headphones,
  Users,
  User
} from 'lucide-react';
import {
  INTRO_AUDIO_CHAPTERS,
  INTRO_AUDIO_SCRIPT_VERSION,
  INTRO_VOICE_OPTIONS,
  IntroAudioChapter,
  IntroVoiceMode
} from '../data/introAudioScripts';
import { getAppStateDB, setAppStateDB } from '../utils/db';

interface IntroAudioGuidePlayerProps {
  playTriggerNonce?: number;
  showToast?: (msg: string) => void;
}

interface CachedTtsPayload {
  audioBase64: string;
  mimeType: string;
  savedAt: number;
}

function getClientCacheKey(chapterId: string, voiceMode: IntroVoiceMode): string {
  return `gdtc_intro_tts_${INTRO_AUDIO_SCRIPT_VERSION}_${chapterId}_${voiceMode}`;
}

function base64ToBlobUrl(base64: string, mimeType: string = 'audio/wav'): string {
  const binary = window.atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: mimeType });
  return URL.createObjectURL(blob);
}

function formatSeconds(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '00:00';
  const total = Math.floor(sec);
  const mins = Math.floor(total / 60);
  const rem = total % 60;
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export const IntroAudioGuidePlayer: React.FC<IntroAudioGuidePlayerProps> = ({
  playTriggerNonce = 0,
  showToast
}) => {
  const [voiceMode, setVoiceMode] = useState<IntroVoiceMode>('female');
  const [activeChapterId, setActiveChapterId] = useState<IntroAudioChapter['id']>('overview');
  const [playbackRate, setPlaybackRate] = useState<number>(1.0);
  const [autoPlayNext, setAutoPlayNext] = useState<boolean>(true);
  const [showTranscript, setShowTranscript] = useState<boolean>(false);

  const [isLoadingAudio, setIsLoadingAudio] = useState<boolean>(false);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [cachedKeys, setCachedKeys] = useState<Record<string, boolean>>({});

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const blobUrlCacheRef = useRef<Map<string, string>>(new Map());
  const activeTrackKeyRef = useRef<string>('');
  const requestSeqRef = useRef<number>(0);
  const autoPlayNextRef = useRef<boolean>(autoPlayNext);
  autoPlayNextRef.current = autoPlayNext;
  const voiceModeRef = useRef<IntroVoiceMode>(voiceMode);
  voiceModeRef.current = voiceMode;
  const activeChapterIdRef = useRef<IntroAudioChapter['id']>(activeChapterId);
  activeChapterIdRef.current = activeChapterId;
  const playbackRateRef = useRef<number>(playbackRate);
  playbackRateRef.current = playbackRate;
  const lastHandledTriggerRef = useRef<number>(0);

  const activeChapterIndex = useMemo(
    () => Math.max(0, INTRO_AUDIO_CHAPTERS.findIndex((c) => c.id === activeChapterId)),
    [activeChapterId]
  );
  const activeChapter = INTRO_AUDIO_CHAPTERS[activeChapterIndex] || INTRO_AUDIO_CHAPTERS[0];
  const activeVoiceMeta = useMemo(
    () => INTRO_VOICE_OPTIONS.find((v) => v.id === voiceMode) || INTRO_VOICE_OPTIONS[0],
    [voiceMode]
  );

  // Check IndexedDB cache badges for current voiceMode so users see which chapters play offline instantly
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const nextMap: Record<string, boolean> = {};
      for (const ch of INTRO_AUDIO_CHAPTERS) {
        const key = getClientCacheKey(ch.id, voiceMode);
        if (blobUrlCacheRef.current.has(key)) {
          nextMap[key] = true;
          continue;
        }
        try {
          const stored = await getAppStateDB<CachedTtsPayload | null>(key, null);
          if (stored?.audioBase64) {
            nextMap[key] = true;
          }
        } catch {
          // ignore IndexedDB check errors
        }
      }
      if (!cancelled) {
        setCachedKeys((prev) => ({ ...prev, ...nextMap }));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [voiceMode]);

  // Cleanup audio element and object URLs on unmount
  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = '';
      }
      blobUrlCacheRef.current.forEach((url) => URL.revokeObjectURL(url));
      blobUrlCacheRef.current.clear();
    };
  }, []);

  // Sync playback rate live when changed
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate]);

  const stopCurrentAudio = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
    }
    setIsPlaying(false);
  }, []);

  const loadAndPlayTrack = useCallback(
    async (targetChapterId: IntroAudioChapter['id'], targetVoice: IntroVoiceMode) => {
      const cacheKey = getClientCacheKey(targetChapterId, targetVoice);
      const reqId = ++requestSeqRef.current;
      setErrorMessage(null);
      setActiveChapterId(targetChapterId);
      setVoiceMode(targetVoice);

      // If this exact track is already loaded in <audio>, resume or restart smoothly
      if (activeTrackKeyRef.current === cacheKey && audioRef.current && audioRef.current.src) {
        try {
          if (audioRef.current.ended || (duration > 0 && currentTime >= duration - 0.3)) {
            audioRef.current.currentTime = 0;
          }
          audioRef.current.playbackRate = playbackRateRef.current;
          await audioRef.current.play();
          setIsPlaying(true);
          return;
        } catch {
          // fall through to reload
        }
      }

      stopCurrentAudio();
      setCurrentTime(0);
      setDuration(0);

      let audioUrl = blobUrlCacheRef.current.get(cacheKey);

      if (!audioUrl) {
        setIsLoadingAudio(true);
        try {
          // 1. Check persistent IndexedDB cache first (0ms offline playback!)
          const stored = await getAppStateDB<CachedTtsPayload | null>(cacheKey, null);
          if (reqId !== requestSeqRef.current) return;

          if (stored?.audioBase64) {
            audioUrl = base64ToBlobUrl(stored.audioBase64, stored.mimeType || 'audio/wav');
            blobUrlCacheRef.current.set(cacheKey, audioUrl);
            setCachedKeys((prev) => ({ ...prev, [cacheKey]: true }));
          } else {
            // 2. Call server-side Gemini 3.8 TTS API
            const resp = await fetch('/api/tts/intro', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                chapterId: targetChapterId,
                voiceMode: targetVoice
              })
            });
            const data = await resp.json().catch(() => ({}));
            if (reqId !== requestSeqRef.current) return;

            if (!resp.ok || !data?.audioBase64) {
              throw new Error(data?.error || 'Không thể tạo giọng đọc AI lúc này.');
            }

            const mimeType = data.mimeType || 'audio/wav';
            audioUrl = base64ToBlobUrl(data.audioBase64, mimeType);
            blobUrlCacheRef.current.set(cacheKey, audioUrl);
            setCachedKeys((prev) => ({ ...prev, [cacheKey]: true }));

            // Save to IndexedDB in background so future plays are instant
            setAppStateDB(cacheKey, {
              audioBase64: data.audioBase64,
              mimeType,
              savedAt: Date.now()
            }).catch(() => {});
          }
        } catch (err: any) {
          if (reqId !== requestSeqRef.current) return;
          setIsLoadingAudio(false);
          const msg = err?.message || 'Không thể kết nối máy chủ giọng đọc AI.';
          setErrorMessage(msg);
          showToast?.(`⚠️ ${msg}`);
          return;
        } finally {
          if (reqId === requestSeqRef.current) {
            setIsLoadingAudio(false);
          }
        }
      }

      if (reqId !== requestSeqRef.current || !audioUrl) return;

      if (!audioRef.current) {
        audioRef.current = new Audio();
      }
      const audio = audioRef.current;
      activeTrackKeyRef.current = cacheKey;
      audio.src = audioUrl;
      audio.playbackRate = playbackRateRef.current;

      audio.onloadedmetadata = () => {
        if (activeTrackKeyRef.current !== cacheKey) return;
        setDuration(Number.isFinite(audio.duration) ? audio.duration : 0);
      };
      audio.ontimeupdate = () => {
        if (activeTrackKeyRef.current !== cacheKey) return;
        setCurrentTime(audio.currentTime || 0);
      };
      audio.onpause = () => {
        if (activeTrackKeyRef.current !== cacheKey) return;
        setIsPlaying(false);
      };
      audio.onplay = () => {
        if (activeTrackKeyRef.current !== cacheKey) return;
        setIsPlaying(true);
      };
      audio.onended = () => {
        if (activeTrackKeyRef.current !== cacheKey) return;
        setIsPlaying(false);
        if (autoPlayNextRef.current) {
          const curIdx = INTRO_AUDIO_CHAPTERS.findIndex((c) => c.id === activeChapterIdRef.current);
          if (curIdx >= 0 && curIdx < INTRO_AUDIO_CHAPTERS.length - 1) {
            const nextChapter = INTRO_AUDIO_CHAPTERS[curIdx + 1];
            loadAndPlayTrack(nextChapter.id, voiceModeRef.current);
          }
        }
      };

      try {
        await audio.play();
        setIsPlaying(true);
      } catch (playErr: any) {
        setIsPlaying(false);
        setErrorMessage('Trình duyệt đã chặn tự động phát âm thanh. Vui lòng bấm nút Phát để nghe.');
        console.warn('[IntroAudioGuidePlayer] play blocked:', playErr);
      }
    },
    [currentTime, duration, showToast, stopCurrentAudio]
  );

  // Handle external trigger from Hero button ("Nghe AI Giới Thiệu")
  useEffect(() => {
    if (playTriggerNonce > 0 && playTriggerNonce !== lastHandledTriggerRef.current) {
      lastHandledTriggerRef.current = playTriggerNonce;
      loadAndPlayTrack(activeChapterIdRef.current, voiceModeRef.current);
    }
  }, [playTriggerNonce, loadAndPlayTrack]);

  const handleTogglePlayPause = () => {
    if (isLoadingAudio) return;
    if (isPlaying && audioRef.current) {
      audioRef.current.pause();
      setIsPlaying(false);
      return;
    }
    loadAndPlayTrack(activeChapterId, voiceMode);
  };

  const handleSelectVoice = (nextVoice: IntroVoiceMode) => {
    if (nextVoice === voiceMode) return;
    const wasPlaying = isPlaying;
    stopCurrentAudio();
    activeTrackKeyRef.current = '';
    setCurrentTime(0);
    setDuration(0);
    setErrorMessage(null);
    setVoiceMode(nextVoice);
    if (wasPlaying) {
      loadAndPlayTrack(activeChapterId, nextVoice);
    }
  };

  const handleSelectChapter = (chapterId: IntroAudioChapter['id']) => {
    if (chapterId === activeChapterId && isPlaying) {
      audioRef.current?.pause();
      setIsPlaying(false);
      return;
    }
    loadAndPlayTrack(chapterId, voiceMode);
  };

  const handleStepChapter = (delta: -1 | 1) => {
    const nextIdx = activeChapterIndex + delta;
    if (nextIdx < 0 || nextIdx >= INTRO_AUDIO_CHAPTERS.length) return;
    loadAndPlayTrack(INTRO_AUDIO_CHAPTERS[nextIdx].id, voiceMode);
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nextTime = Number(e.target.value);
    setCurrentTime(nextTime);
    if (audioRef.current && Number.isFinite(nextTime)) {
      audioRef.current.currentTime = nextTime;
    }
  };

  const currentCacheKey = getClientCacheKey(activeChapter.id, voiceMode);
  const isCurrentCached = Boolean(cachedKeys[currentCacheKey]);

  return (
    <section
      id="intro-ai-audio-guide"
      className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden"
    >
      {/* Header & Voice Switcher */}
      <div className="px-4 sm:px-5 py-3.5 bg-slate-50/90 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-xs">
            <Headphones className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                Nghe AI Đọc Giới Thiệu &amp; Hướng Dẫn Nhanh
              </h3>
              <span className="text-[11px] font-bold text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-md">
                Tiếng Việt · 25–30 tuổi
              </span>
            </div>
            <p className="text-xs text-slate-600 mt-0.5">
              Chọn giọng Nam, giọng Nữ hoặc chế độ Đối thoại Nam – Nữ để nghe nhanh thay vì đọc văn bản dài.
            </p>
          </div>
        </div>

        {/* 3 Voice Mode Selector */}
        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          {INTRO_VOICE_OPTIONS.map((opt) => {
            const selected = opt.id === voiceMode;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleSelectVoice(opt.id)}
                title={opt.description}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition flex items-center gap-1.5 cursor-pointer ${
                  selected
                    ? 'bg-blue-600 text-white border-blue-600 shadow-2xs'
                    : 'bg-white text-slate-700 border-slate-300 hover:border-blue-400 hover:text-blue-700'
                }`}
              >
                {opt.id === 'dialogue' ? (
                  <Users className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <User className="w-3.5 h-3.5 shrink-0" />
                )}
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Body: Chapter Cards + Active Audio Bar */}
      <div className="p-4 sm:p-5 space-y-4">
        {/* 4 Audio Chapters Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {INTRO_AUDIO_CHAPTERS.map((chapter) => {
            const isSelected = chapter.id === activeChapter.id;
            const chKey = getClientCacheKey(chapter.id, voiceMode);
            const isCached = Boolean(cachedKeys[chKey]);
            const isThisPlaying = isSelected && isPlaying;
            const isThisLoading = isSelected && isLoadingAudio;

            return (
              <button
                key={chapter.id}
                type="button"
                onClick={() => handleSelectChapter(chapter.id)}
                className={`text-left p-3 rounded-xl border transition flex flex-col justify-between gap-2 cursor-pointer ${
                  isSelected
                    ? 'bg-blue-50/80 border-blue-400 shadow-2xs'
                    : 'bg-slate-50/60 hover:bg-slate-50 border-slate-200 hover:border-blue-300'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span
                    className={`text-xs font-extrabold leading-snug ${
                      isSelected ? 'text-blue-950' : 'text-slate-900'
                    }`}
                  >
                    {chapter.shortTitle}
                  </span>
                  <span
                    className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${
                      isThisPlaying
                        ? 'bg-blue-600 text-white'
                        : isSelected
                        ? 'bg-blue-100 text-blue-700'
                        : 'bg-white text-slate-600 border border-slate-200'
                    }`}
                  >
                    {isThisLoading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : isThisPlaying ? (
                      <Pause className="w-3.5 h-3.5" />
                    ) : (
                      <Play className="w-3.5 h-3.5 ml-0.5" />
                    )}
                  </span>
                </div>

                <p className="text-[11px] text-slate-600 leading-relaxed line-clamp-2">
                  {chapter.summary}
                </p>

                <div className="flex items-center justify-between gap-2 text-[10.5px] font-semibold text-slate-500 tabular-nums pt-0.5">
                  <span>{chapter.estimatedDuration}</span>
                  {isCached && (
                    <span className="inline-flex items-center gap-1 text-emerald-700">
                      <CheckCircle2 className="w-3 h-3" />
                      <span>Phát ngay</span>
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Active Playback Control Strip */}
        <div className="bg-slate-50 rounded-xl border border-slate-200 p-3 sm:p-3.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            {/* Transport Buttons */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleStepChapter(-1)}
                disabled={activeChapterIndex <= 0 || isLoadingAudio}
                className="w-8 h-8 rounded-lg bg-white hover:bg-slate-100 disabled:opacity-40 border border-slate-300 text-slate-700 flex items-center justify-center transition cursor-pointer"
                title="Phần trước"
                aria-label="Phần trước"
              >
                <SkipBack className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={handleTogglePlayPause}
                disabled={isLoadingAudio}
                className="h-9 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-75 text-white text-xs font-bold flex items-center gap-2 shadow-xs transition cursor-pointer"
              >
                {isLoadingAudio ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Đang tạo giọng AI...</span>
                  </>
                ) : isPlaying ? (
                  <>
                    <Pause className="w-4 h-4" />
                    <span>Tạm dừng</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4" />
                    <span>{currentTime > 0 ? 'Tiếp tục nghe' : 'Nghe phần này'}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => handleStepChapter(1)}
                disabled={activeChapterIndex >= INTRO_AUDIO_CHAPTERS.length - 1 || isLoadingAudio}
                className="w-8 h-8 rounded-lg bg-white hover:bg-slate-100 disabled:opacity-40 border border-slate-300 text-slate-700 flex items-center justify-center transition cursor-pointer"
                title="Phần tiếp theo"
                aria-label="Phần tiếp theo"
              >
                <SkipForward className="w-4 h-4" />
              </button>
            </div>

            {/* Active Track Info */}
            <div className="flex-1 min-w-[200px]">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                <Volume2 className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                <span className="truncate">{activeChapter.title}</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Người đọc: <strong className="text-slate-700">{activeVoiceMeta.persona}</strong> ({activeVoiceMeta.badge})
                {isCurrentCached ? ' · Đã lưu phát tức thì trên máy' : ''}
              </p>
            </div>

            {/* Speed + Auto-next + Transcript */}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <div className="inline-flex items-center bg-white border border-slate-200 rounded-lg p-0.5 tabular-nums">
                {[0.9, 1.0, 1.15, 1.25].map((rate) => (
                  <button
                    key={rate}
                    type="button"
                    onClick={() => setPlaybackRate(rate)}
                    className={`px-2 py-1 rounded-md text-[11px] font-bold transition cursor-pointer ${
                      playbackRate === rate
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {rate}x
                  </button>
                ))}
              </div>

              <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 bg-white border border-slate-200 px-2.5 py-1.5 rounded-lg cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={autoPlayNext}
                  onChange={(e) => setAutoPlayNext(e.target.checked)}
                  className="w-3.5 h-3.5 rounded accent-blue-600"
                />
                <span>Tự phát tiếp</span>
              </label>

              <button
                type="button"
                onClick={() => setShowTranscript((v) => !v)}
                className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-[11px] font-bold flex items-center gap-1 transition cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5 text-blue-600" />
                <span>Lời thoại</span>
                {showTranscript ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          {/* Seek Bar */}
          <div className="flex items-center gap-2.5 text-[11px] font-semibold text-slate-500 tabular-nums">
            <span className="w-10 text-right">{formatSeconds(currentTime)}</span>
            <input
              type="range"
              min={0}
              max={duration > 0 ? duration : 100}
              step={0.1}
              value={duration > 0 ? Math.min(currentTime, duration) : 0}
              disabled={duration <= 0}
              onChange={handleSeek}
              aria-label="Tiến độ đọc âm thanh"
              className="flex-1 h-1.5 bg-slate-200 rounded-lg accent-blue-600 cursor-pointer disabled:cursor-default"
            />
            <span className="w-10">{duration > 0 ? formatSeconds(duration) : activeChapter.estimatedDuration.replace('~', '')}</span>
          </div>

          {/* Inline Error Alert (never silently masks API/network errors) */}
          {errorMessage && (
            <div className="flex flex-wrap items-center justify-between gap-2 bg-rose-50 border border-rose-200 text-rose-800 rounded-lg px-3 py-2 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span className="font-medium">{errorMessage}</span>
              </div>
              <button
                type="button"
                onClick={() => loadAndPlayTrack(activeChapter.id, voiceMode)}
                className="px-2.5 py-1 rounded-md bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold flex items-center gap-1 shrink-0 cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Thử lại</span>
              </button>
            </div>
          )}
        </div>

        {/* Collapsible Transcript Viewer */}
        {showTranscript && (
          <div className="bg-slate-50/80 border border-slate-200 rounded-xl p-3.5 text-xs text-slate-700 space-y-2 leading-relaxed">
            <div className="font-bold text-slate-900 flex items-center justify-between gap-2">
              <span>Nội dung lời thoại — {activeChapter.title}</span>
              <span className="text-[11px] font-semibold text-blue-700">{activeVoiceMeta.label}</span>
            </div>
            {voiceMode === 'dialogue' ? (
              <div className="space-y-2">
                {activeChapter.dialogueTurns.map((turn, idx) => (
                  <p key={idx} className="leading-relaxed">
                    <strong className={turn.speaker === 'MinhAnh' ? 'text-blue-800' : 'text-emerald-800'}>
                      {turn.speakerLabel}:
                    </strong>{' '}
                    {turn.text}
                  </p>
                ))}
              </div>
            ) : (
              <p>{activeChapter.monologueText}</p>
            )}
          </div>
        )}
      </div>
    </section>
  );
};
