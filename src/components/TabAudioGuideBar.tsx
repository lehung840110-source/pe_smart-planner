import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Headphones,
  Play,
  Pause,
  Loader2,
  CheckCircle2,
  FileText,
  ChevronDown,
  ChevronUp,
  AlertCircle,
  RefreshCw,
  Volume2,
  Users,
  User,
  X,
  Download
} from 'lucide-react';
import {
  getTabAudioGuideChapter,
  INTRO_VOICE_OPTIONS,
  IntroVoiceMode
} from '../data/introAudioScripts';
import { getAppStateDB, setAppStateDB } from '../utils/db';
import { useLanguage } from '../contexts/LanguageContext';
import {
  AUDIO_CTX_RESUME_TIMEOUT_MS,
  base64ToBlob,
  base64ToBlobUrl,
  buildWavBlobFromPcmChunks,
  CachedTtsPayload,
  downloadAudioBlob,
  fetchSavedTtsKeys,
  findSavedVoiceFallbackForChapter,
  formatAudioSeconds,
  getClientTtsCacheKey,
  getServerTtsCacheKey,
  getStoredVoiceMode,
  IDB_READ_TIMEOUT_MS,
  isQuotaErrorMessage,
  isSpeechSynthesisSupported,
  markServerTtsKeySaved,
  pcmInt16ToFloat32,
  raceWithTimeout,
  saveStoredVoiceMode,
  startBrowserVietnameseSpeech,
  stopBrowserVietnameseSpeech,
  STREAM_CHUNK_READ_TIMEOUT_MS,
  STREAM_FIRST_CHUNK_TIMEOUT_MS,
  STREAM_SAMPLE_RATE,
  subscribeVoiceModeChange,
  tryFetchPermanentStaticWav,
  WAV_FALLBACK_TIMEOUT_MS
} from '../utils/aiAudioEngine';

interface TabAudioGuideBarProps {
  activeTab: string;
  showToast?: (msg: string) => void;
}

export const TabAudioGuideBar: React.FC<TabAudioGuideBarProps> = React.memo(
  ({ activeTab, showToast }) => {
    const { isEn } = useLanguage();
    const chapter = useMemo(() => getTabAudioGuideChapter(activeTab), [activeTab]);

    const [voiceMode, setVoiceMode] = useState<IntroVoiceMode>(() => getStoredVoiceMode());
    const [isExpanded, setIsExpanded] = useState<boolean>(false);
    const [showTranscript, setShowTranscript] = useState<boolean>(false);
    const [playbackRate, setPlaybackRate] = useState<number>(1.0);

    const [isLoadingAudio, setIsLoadingAudio] = useState<boolean>(false);
    const [isStreamingLive, setIsStreamingLive] = useState<boolean>(false);
    const [isPlaying, setIsPlaying] = useState<boolean>(false);
    const [currentTime, setCurrentTime] = useState<number>(0);
    const [duration, setDuration] = useState<number>(0);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [cachedKeys, setCachedKeys] = useState<Record<string, boolean>>({});
    const [savedServerKeys, setSavedServerKeys] = useState<Set<string>>(() => new Set());
    const savedServerKeysRef = useRef<Set<string>>(savedServerKeys);
    savedServerKeysRef.current = savedServerKeys;

    const audioRef = useRef<HTMLAudioElement | null>(null);
    const audioCtxRef = useRef<AudioContext | null>(null);
    const activeFetchAbortRef = useRef<AbortController | null>(null);
    const streamSourcesRef = useRef<AudioBufferSourceNode[]>([]);
    const streamProgressTimerRef = useRef<number | null>(null);
    const streamStartCtxTimeRef = useRef<number>(0);
    const streamTotalDurationRef = useRef<number>(0);
    const isStreamSessionActiveRef = useRef<boolean>(false);
    const stopSpeechFallbackRef = useRef<(() => void) | null>(null);
    const [isUsingBrowserSpeech, setIsUsingBrowserSpeech] = useState<boolean>(false);

    const blobUrlCacheRef = useRef<Map<string, string>>(new Map());
    const activeTrackKeyRef = useRef<string>('');
    const requestSeqRef = useRef<number>(0);
    const playbackRateRef = useRef<number>(playbackRate);
    playbackRateRef.current = playbackRate;

    const activeVoiceMeta = useMemo(
      () => INTRO_VOICE_OPTIONS.find((v) => v.id === voiceMode) || INTRO_VOICE_OPTIONS[0],
      [voiceMode]
    );

    // Sync voice mode changes made in TabIntro or elsewhere
    useEffect(() => {
      return subscribeVoiceModeChange((nextMode) => {
        setVoiceMode(nextMode);
      });
    }, []);

    const ensureAudioContext = useCallback((): AudioContext | null => {
      if (typeof window === 'undefined') return null;
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return null;
      if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') {
        audioCtxRef.current = new AudioCtx();
      }
      if (audioCtxRef.current.state === 'suspended') {
        audioCtxRef.current.resume().catch(() => {});
      }
      return audioCtxRef.current;
    }, []);

    const stopStreamEngine = useCallback(() => {
      if (activeFetchAbortRef.current) {
        try {
          activeFetchAbortRef.current.abort();
        } catch {}
        activeFetchAbortRef.current = null;
      }
      if (streamProgressTimerRef.current !== null) {
        window.clearInterval(streamProgressTimerRef.current);
        streamProgressTimerRef.current = null;
      }
      for (const src of streamSourcesRef.current) {
        try {
          src.onended = null;
          src.stop();
          src.disconnect();
        } catch {}
      }
      streamSourcesRef.current = [];
      isStreamSessionActiveRef.current = false;
      setIsStreamingLive(false);
    }, []);

    const stopAllPlayback = useCallback(() => {
      stopStreamEngine();
      if (stopSpeechFallbackRef.current) {
        try {
          stopSpeechFallbackRef.current();
        } catch {}
        stopSpeechFallbackRef.current = null;
      }
      stopBrowserVietnameseSpeech();
      setIsUsingBrowserSpeech(false);
      if (audioRef.current) {
        audioRef.current.pause();
      }
      setIsPlaying(false);
    }, [stopStreamEngine]);

    // When switching to another tab: stop active voice cleanly, reset bar to compact state, and check IDB cache badge (NO auto-prefetch -> 0 wasted API calls!)
    useEffect(() => {
      requestSeqRef.current += 1;
      stopAllPlayback();
      activeTrackKeyRef.current = '';
      setIsLoadingAudio(false);
      setCurrentTime(0);
      setDuration(0);
      setErrorMessage(null);
      setIsExpanded(false);
      setShowTranscript(false);
    }, [activeTab, stopAllPlayback]);

    // Load permanently saved server WAV list once
    useEffect(() => {
      let cancelled = false;
      fetchSavedTtsKeys().then((keys) => {
        if (!cancelled) setSavedServerKeys(keys);
      });
      return () => {
        cancelled = true;
      };
    }, []);

    // Check IndexedDB cache badge for current tab + voice (pure local read, zero network call)
    useEffect(() => {
      if (!chapter) return;
      let cancelled = false;
      const key = getClientTtsCacheKey(chapter.id, voiceMode);
      if (blobUrlCacheRef.current.has(key)) {
        setCachedKeys((prev) => (prev[key] ? prev : { ...prev, [key]: true }));
        return;
      }
      (async () => {
        const stored = await raceWithTimeout(
          getAppStateDB<CachedTtsPayload | null>(key, null),
          IDB_READ_TIMEOUT_MS,
          null
        );
        if (!cancelled && (stored?.audioBlob || stored?.audioBase64)) {
          setCachedKeys((prev) => (prev[key] ? prev : { ...prev, [key]: true }));
        }
      })();
      return () => {
        cancelled = true;
      };
    }, [chapter, voiceMode]);

    // Cleanup on unmount
    useEffect(() => {
      return () => {
        stopStreamEngine();
        if (stopSpeechFallbackRef.current) {
          try {
            stopSpeechFallbackRef.current();
          } catch {}
          stopSpeechFallbackRef.current = null;
        }
        stopBrowserVietnameseSpeech();
        if (audioRef.current) {
          audioRef.current.pause();
          audioRef.current.src = '';
        }
        if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
          audioCtxRef.current.close().catch(() => {});
        }
        blobUrlCacheRef.current.forEach((url) => URL.revokeObjectURL(url));
        blobUrlCacheRef.current.clear();
      };
    }, [stopStreamEngine]);

    // Sync playback rate live
    useEffect(() => {
      if (audioRef.current) {
        audioRef.current.playbackRate = playbackRate;
      }
      for (const src of streamSourcesRef.current) {
        try {
          src.playbackRate.value = playbackRate;
        } catch {}
      }
    }, [playbackRate]);

    const playCachedBlobUrl = useCallback(async (audioUrl: string, cacheKey: string) => {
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
      };

      try {
        await audio.play();
        setIsPlaying(true);
      } catch (playErr: any) {
        setIsPlaying(false);
        setErrorMessage('Âm thanh đã sẵn sàng! Vui lòng bấm lại nút Phát để bắt đầu nghe.');
        console.warn('[TabAudioGuideBar] play blocked:', playErr);
      }
    }, []);

    const loadAndPlayTabGuide = useCallback(
      async (targetVoice: IntroVoiceMode) => {
        if (!chapter) return;
        const targetChapterId = chapter.id;
        const cacheKey = getClientTtsCacheKey(targetChapterId, targetVoice);
        const reqId = ++requestSeqRef.current;
        setErrorMessage(null);
        setIsExpanded(true);

        const audioCtx = ensureAudioContext();

        // Resume or replay if already loaded in <audio>
        if (
          !isStreamSessionActiveRef.current &&
          activeTrackKeyRef.current === cacheKey &&
          audioRef.current &&
          audioRef.current.src
        ) {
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

        stopAllPlayback();
        setCurrentTime(0);
        setDuration(0);

        // 1. In-memory Blob URL cache (0ms!)
        let audioUrl = blobUrlCacheRef.current.get(cacheKey);
        if (audioUrl) {
          await playCachedBlobUrl(audioUrl, cacheKey);
          return;
        }

        setIsLoadingAudio(true);

        // 2. IndexedDB persistent cache (<15ms offline, 0 API calls!)
        try {
          const stored = await raceWithTimeout(
            getAppStateDB<CachedTtsPayload | null>(cacheKey, null),
            IDB_READ_TIMEOUT_MS,
            null
          );
          if (reqId !== requestSeqRef.current) return;

          if (stored?.audioBlob instanceof Blob && stored.audioBlob.size > 44) {
            audioUrl = URL.createObjectURL(stored.audioBlob);
            blobUrlCacheRef.current.set(cacheKey, audioUrl);
            setCachedKeys((prev) => ({ ...prev, [cacheKey]: true }));
            setIsLoadingAudio(false);
            await playCachedBlobUrl(audioUrl, cacheKey);
            return;
          }
          if (stored?.audioBase64) {
            audioUrl = base64ToBlobUrl(stored.audioBase64, stored.mimeType || 'audio/wav');
            blobUrlCacheRef.current.set(cacheKey, audioUrl);
            setCachedKeys((prev) => ({ ...prev, [cacheKey]: true }));
            setIsLoadingAudio(false);
            await playCachedBlobUrl(audioUrl, cacheKey);
            return;
          }
        } catch {
          // Proceed to permanent static audio
        }

        // 2.5. Permanently saved static WAV on server (/audio/intro-tts/<key>.wav) — 0 API calls!
        try {
          const knownSaved =
            savedServerKeysRef.current.size > 0
              ? savedServerKeysRef.current
              : await fetchSavedTtsKeys();
          if (reqId !== requestSeqRef.current) return;
          if (knownSaved.size > 0 && savedServerKeysRef.current.size === 0) {
            setSavedServerKeys(knownSaved);
          }
          const staticBlob = await tryFetchPermanentStaticWav(
            targetChapterId,
            targetVoice,
            knownSaved
          );
          if (reqId !== requestSeqRef.current) return;
          if (staticBlob && staticBlob.size > 44) {
            audioUrl = URL.createObjectURL(staticBlob);
            blobUrlCacheRef.current.set(cacheKey, audioUrl);
            setCachedKeys((prev) => ({ ...prev, [cacheKey]: true }));
            setAppStateDB(cacheKey, {
              audioBlob: staticBlob,
              mimeType: 'audio/wav',
              savedAt: Date.now()
            }).catch(() => {});
            setIsLoadingAudio(false);
            await playCachedBlobUrl(audioUrl, cacheKey);
            return;
          }
        } catch {
          // Proceed to network stream
        }

        // Bounded AudioContext resume (350ms max — never hangs!)
        let canUseWebAudioStream = false;
        if (audioCtx) {
          if (audioCtx.state === 'suspended') {
            await raceWithTimeout(
              audioCtx.resume().then(() => true).catch(() => false),
              AUDIO_CTX_RESUME_TIMEOUT_MS,
              false
            );
          }
          canUseWebAudioStream = audioCtx.state === 'running';
        }
        if (reqId !== requestSeqRef.current) return;

        // 3. True progressive PCM streaming (~0.7s TTFA)
        let shouldFallbackToWav = !canUseWebAudioStream;

        if (canUseWebAudioStream && audioCtx) {
          const streamAbort = new AbortController();
          activeFetchAbortRef.current = streamAbort;
          let timedOutWaitingFirstChunk = false;
          const firstChunkTimer = window.setTimeout(() => {
            timedOutWaitingFirstChunk = true;
            streamAbort.abort();
          }, STREAM_FIRST_CHUNK_TIMEOUT_MS);

          try {
            const streamResp = await fetch('/api/tts/intro-stream', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                chapterId: targetChapterId,
                voiceMode: targetVoice
              }),
              signal: streamAbort.signal
            });

            if (reqId !== requestSeqRef.current) {
              window.clearTimeout(firstChunkTimer);
              return;
            }

            if (!streamResp.ok) {
              window.clearTimeout(firstChunkTimer);
              const errData = await streamResp.json().catch(() => null);
              if (
                streamResp.status === 429 ||
                streamResp.status === 503 ||
                streamResp.status === 400
              ) {
                throw new Error(errData?.error || 'Không thể tạo giọng đọc AI lúc này.');
              }
              shouldFallbackToWav = true;
            } else {
              const isPcmStream =
                Boolean(streamResp.body) &&
                (streamResp.headers.get('x-audio-format') === 'pcm-s16le' ||
                  (streamResp.headers.get('content-type') || '').includes('application/octet-stream'));

              if (!isPcmStream || !streamResp.body) {
                window.clearTimeout(firstChunkTimer);
                shouldFallbackToWav = true;
              } else {
                const sampleRate =
                  Number(streamResp.headers.get('x-audio-sample-rate')) || STREAM_SAMPLE_RATE;
                const reader = streamResp.body.getReader();
                const collectedPcm: Uint8Array<ArrayBuffer>[] = [];
                let leftoverByte: Uint8Array | null = null;
                let nextStartTime = 0;
                let totalAudioDuration = 0;
                let startedPlayback = false;
                let lastScheduledSource: AudioBufferSourceNode | null = null;

                isStreamSessionActiveRef.current = true;
                activeTrackKeyRef.current = cacheKey;
                setIsStreamingLive(true);

                const startProgressLoop = () => {
                  if (streamProgressTimerRef.current !== null) return;
                  streamProgressTimerRef.current = window.setInterval(() => {
                    if (!audioCtxRef.current || !isStreamSessionActiveRef.current) return;
                    if (audioCtxRef.current.state === 'running') {
                      const elapsed = Math.max(
                        0,
                        (audioCtxRef.current.currentTime - streamStartCtxTimeRef.current) *
                          playbackRateRef.current
                      );
                      const estTotal = streamTotalDurationRef.current;
                      setCurrentTime(estTotal > 0 ? Math.min(elapsed, estTotal) : elapsed);
                    }
                  }, 150);
                };

                while (true) {
                  let chunkTimer: number | null = null;
                  if (startedPlayback) {
                    chunkTimer = window.setTimeout(() => {
                      streamAbort.abort();
                    }, STREAM_CHUNK_READ_TIMEOUT_MS);
                  }

                  let readResult: ReadableStreamReadResult<Uint8Array>;
                  try {
                    readResult = await reader.read();
                  } finally {
                    if (chunkTimer !== null) window.clearTimeout(chunkTimer);
                  }

                  if (reqId !== requestSeqRef.current) {
                    window.clearTimeout(firstChunkTimer);
                    reader.cancel().catch(() => {});
                    return;
                  }

                  const { done, value } = readResult;
                  if (done) break;
                  if (!value || value.byteLength === 0) continue;

                  window.clearTimeout(firstChunkTimer);

                  let merged: Uint8Array;
                  if (leftoverByte) {
                    merged = new Uint8Array(leftoverByte.byteLength + value.byteLength);
                    merged.set(leftoverByte, 0);
                    merged.set(value, leftoverByte.byteLength);
                    leftoverByte = null;
                  } else {
                    merged = value;
                  }

                  if (merged.byteLength % 2 === 1) {
                    leftoverByte = merged.slice(merged.byteLength - 1);
                    merged = merged.subarray(0, merged.byteLength - 1);
                  }
                  if (merged.byteLength < 2) continue;

                  const chunkCopy = new Uint8Array(new ArrayBuffer(merged.byteLength));
                  chunkCopy.set(merged);
                  collectedPcm.push(chunkCopy);

                  const float32 = pcmInt16ToFloat32(chunkCopy);
                  if (float32.length === 0) continue;

                  const audioBuffer = audioCtx.createBuffer(1, float32.length, sampleRate);
                  audioBuffer.copyToChannel(float32, 0);

                  const source = audioCtx.createBufferSource();
                  source.buffer = audioBuffer;
                  const rate = playbackRateRef.current;
                  source.playbackRate.value = rate;
                  source.connect(audioCtx.destination);

                  const now = audioCtx.currentTime;
                  if (!startedPlayback) {
                    startedPlayback = true;
                    const startAt = now + 0.04;
                    nextStartTime = startAt;
                    streamStartCtxTimeRef.current = startAt;
                    setIsLoadingAudio(false);
                    setIsPlaying(true);
                    startProgressLoop();
                  } else if (nextStartTime < now + 0.01) {
                    nextStartTime = now + 0.01;
                  }

                  source.start(nextStartTime);
                  const scaledDur = audioBuffer.duration / rate;
                  nextStartTime += scaledDur;
                  totalAudioDuration += audioBuffer.duration;
                  streamTotalDurationRef.current = totalAudioDuration;
                  setDuration(totalAudioDuration);

                  streamSourcesRef.current.push(source);
                  lastScheduledSource = source;
                }

                window.clearTimeout(firstChunkTimer);
                if (reqId !== requestSeqRef.current) return;

                if (!startedPlayback || collectedPcm.length === 0) {
                  stopStreamEngine();
                  shouldFallbackToWav = true;
                } else {
                  const wavBlob = buildWavBlobFromPcmChunks(collectedPcm, sampleRate, 1, 16);
                  const cachedUrl = URL.createObjectURL(wavBlob);
                  blobUrlCacheRef.current.set(cacheKey, cachedUrl);
                  setCachedKeys((prev) => ({ ...prev, [cacheKey]: true }));
                  markServerTtsKeySaved(targetChapterId, targetVoice);
                  setSavedServerKeys((prev) => {
                    const next = new Set(prev);
                    next.add(getServerTtsCacheKey(targetChapterId, targetVoice));
                    return next;
                  });
                  setAppStateDB(cacheKey, {
                    audioBlob: wavBlob,
                    mimeType: 'audio/wav',
                    savedAt: Date.now()
                  }).catch(() => {});

                  const finishStreamPlayback = () => {
                    if (reqId !== requestSeqRef.current) return;
                    if (streamProgressTimerRef.current !== null) {
                      window.clearInterval(streamProgressTimerRef.current);
                      streamProgressTimerRef.current = null;
                    }
                    isStreamSessionActiveRef.current = false;
                    streamSourcesRef.current = [];
                    setIsStreamingLive(false);
                    setIsPlaying(false);
                    setCurrentTime(totalAudioDuration);

                    if (!audioRef.current) {
                      audioRef.current = new Audio();
                    }
                    audioRef.current.src = cachedUrl;
                  };

                  if (lastScheduledSource) {
                    lastScheduledSource.onended = finishStreamPlayback;
                  } else {
                    finishStreamPlayback();
                  }
                  return;
                }
              }
            }
          } catch (streamErr: any) {
            window.clearTimeout(firstChunkTimer);
            if (reqId !== requestSeqRef.current) return;

            if (timedOutWaitingFirstChunk) {
              stopStreamEngine();
              shouldFallbackToWav = true;
            } else if (streamErr?.name === 'AbortError') {
              return;
            } else {
              stopStreamEngine();
              const msg = streamErr?.message || 'Không thể kết nối máy chủ giọng đọc AI.';
              if (isQuotaErrorMessage(msg)) {
                const fallbackVoice = findSavedVoiceFallbackForChapter(
                  targetChapterId,
                  targetVoice,
                  savedServerKeysRef.current
                );
                if (fallbackVoice) {
                  const fallbackLabel =
                    INTRO_VOICE_OPTIONS.find((v) => v.id === fallbackVoice)?.label || fallbackVoice;
                  setVoiceMode(fallbackVoice);
                  showToast?.(
                    `Hạn mức tạo giọng mới tạm hết — đang phát bản ${fallbackLabel} đã lưu sẵn.`
                  );
                  loadAndPlayTabGuide(fallbackVoice);
                  return;
                }
              }
              if (isSpeechSynthesisSupported() && chapter?.monologueText) {
                setIsLoadingAudio(false);
                setErrorMessage(null);
                setIsUsingBrowserSpeech(true);
                setShowTranscript(true);
                showToast?.('Đang phát hướng dẫn bằng giọng đọc trình duyệt dự phòng tức thì.');
                stopSpeechFallbackRef.current = startBrowserVietnameseSpeech(chapter.monologueText, {
                  rate: playbackRateRef.current,
                  onStart: () => setIsPlaying(true),
                  onProgress: (el, tot) => {
                    setCurrentTime(el);
                    setDuration(tot);
                  },
                  onEnd: () => {
                    setIsPlaying(false);
                    setIsUsingBrowserSpeech(false);
                    stopSpeechFallbackRef.current = null;
                  },
                  onError: () => {
                    setIsPlaying(false);
                    setIsUsingBrowserSpeech(false);
                    stopSpeechFallbackRef.current = null;
                    setErrorMessage(msg);
                  }
                });
                return;
              }
              setIsLoadingAudio(false);
              setErrorMessage(msg);
              showToast?.(`⚠️ ${msg}`);
              return;
            }
          }
        }

        if (!shouldFallbackToWav || reqId !== requestSeqRef.current) return;

        // 4. Fallback: Binary WAV endpoint (/api/tts/intro)
        const wavAbort = new AbortController();
        activeFetchAbortRef.current = wavAbort;
        let wavTimedOut = false;
        const wavTimer = window.setTimeout(() => {
          wavTimedOut = true;
          wavAbort.abort();
        }, WAV_FALLBACK_TIMEOUT_MS);

        try {
          const wavResp = await fetch('/api/tts/intro', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Accept: 'audio/wav'
            },
            body: JSON.stringify({
              chapterId: targetChapterId,
              voiceMode: targetVoice,
              format: 'wav'
            }),
            signal: wavAbort.signal
          });

          window.clearTimeout(wavTimer);
          if (reqId !== requestSeqRef.current) return;

          const ct = wavResp.headers.get('content-type') || '';
          if (wavResp.ok && ct.includes('audio/')) {
            const wavBlob = await wavResp.blob();
            if (reqId !== requestSeqRef.current) return;
            audioUrl = URL.createObjectURL(wavBlob);
            blobUrlCacheRef.current.set(cacheKey, audioUrl);
            setCachedKeys((prev) => ({ ...prev, [cacheKey]: true }));
            markServerTtsKeySaved(targetChapterId, targetVoice);
            setSavedServerKeys((prev) => {
              const next = new Set(prev);
              next.add(getServerTtsCacheKey(targetChapterId, targetVoice));
              return next;
            });
            setAppStateDB(cacheKey, {
              audioBlob: wavBlob,
              mimeType: 'audio/wav',
              savedAt: Date.now()
            }).catch(() => {});
            setIsLoadingAudio(false);
            await playCachedBlobUrl(audioUrl, cacheKey);
            return;
          }

          const data = await wavResp.json().catch(() => ({}));
          if (!wavResp.ok || !data?.audioBase64) {
            throw new Error(data?.error || 'Không thể tạo giọng đọc AI lúc này.');
          }

          const mimeType = data.mimeType || 'audio/wav';
          audioUrl = base64ToBlobUrl(data.audioBase64, mimeType);
          blobUrlCacheRef.current.set(cacheKey, audioUrl);
          setCachedKeys((prev) => ({ ...prev, [cacheKey]: true }));
          markServerTtsKeySaved(targetChapterId, targetVoice);
          setSavedServerKeys((prev) => {
            const next = new Set(prev);
            next.add(getServerTtsCacheKey(targetChapterId, targetVoice));
            return next;
          });
          setAppStateDB(cacheKey, {
            audioBase64: data.audioBase64,
            mimeType,
            savedAt: Date.now()
          }).catch(() => {});
          setIsLoadingAudio(false);
          await playCachedBlobUrl(audioUrl, cacheKey);
        } catch (err: any) {
          window.clearTimeout(wavTimer);
          if (reqId !== requestSeqRef.current) return;
          stopStreamEngine();
          if (err?.name === 'AbortError' && !wavTimedOut) {
            setIsLoadingAudio(false);
            return;
          }
          const msg = wavTimedOut
            ? 'Máy chủ giọng đọc AI phản hồi chậm hơn bình thường. Vui lòng bấm "Thử lại".'
            : err?.message || 'Không thể kết nối máy chủ giọng đọc AI.';
          if (isQuotaErrorMessage(msg)) {
            const fallbackVoice = findSavedVoiceFallbackForChapter(
              targetChapterId,
              targetVoice,
              savedServerKeysRef.current
            );
            if (fallbackVoice) {
              const fallbackLabel =
                INTRO_VOICE_OPTIONS.find((v) => v.id === fallbackVoice)?.label || fallbackVoice;
              setVoiceMode(fallbackVoice);
              showToast?.(
                `Hạn mức tạo giọng mới tạm hết — đang phát bản ${fallbackLabel} đã lưu sẵn.`
              );
              loadAndPlayTabGuide(fallbackVoice);
              return;
            }
          }
          if (isSpeechSynthesisSupported() && chapter?.monologueText) {
            setIsLoadingAudio(false);
            setErrorMessage(null);
            setIsUsingBrowserSpeech(true);
            setShowTranscript(true);
            showToast?.('Đang phát hướng dẫn bằng giọng đọc trình duyệt dự phòng tức thì.');
            stopSpeechFallbackRef.current = startBrowserVietnameseSpeech(chapter.monologueText, {
              rate: playbackRateRef.current,
              onStart: () => setIsPlaying(true),
              onProgress: (el, tot) => {
                setCurrentTime(el);
                setDuration(tot);
              },
              onEnd: () => {
                setIsPlaying(false);
                setIsUsingBrowserSpeech(false);
                stopSpeechFallbackRef.current = null;
              },
              onError: () => {
                setIsPlaying(false);
                setIsUsingBrowserSpeech(false);
                stopSpeechFallbackRef.current = null;
                setErrorMessage(msg);
              }
            });
            return;
          }
          setIsLoadingAudio(false);
          setErrorMessage(msg);
          showToast?.(`⚠️ ${msg}`);
        }
      },
      [
        chapter,
        currentTime,
        duration,
        ensureAudioContext,
        playCachedBlobUrl,
        showToast,
        stopAllPlayback,
        stopStreamEngine
      ]
    );

    if (isEn || !chapter) return null;

    const currentCacheKey = getClientTtsCacheKey(chapter.id, voiceMode);
    const currentServerKey = getServerTtsCacheKey(chapter.id, voiceMode);
    const isCurrentCached =
      Boolean(cachedKeys[currentCacheKey]) || savedServerKeys.has(currentServerKey);

    const handleDownloadTabWav = async () => {
      try {
        const stored = await raceWithTimeout(
          getAppStateDB<CachedTtsPayload | null>(currentCacheKey, null),
          IDB_READ_TIMEOUT_MS,
          null
        );
        let blob: Blob | null = null;
        if (stored?.audioBlob instanceof Blob && stored.audioBlob.size > 44) {
          blob = stored.audioBlob;
        } else if (stored?.audioBase64) {
          blob = base64ToBlob(stored.audioBase64, stored.mimeType || 'audio/wav');
        } else {
          blob = await tryFetchPermanentStaticWav(chapter.id, voiceMode, savedServerKeysRef.current);
          if (blob && blob.size > 44) {
            setAppStateDB(currentCacheKey, {
              audioBlob: blob,
              mimeType: 'audio/wav',
              savedAt: Date.now()
            }).catch(() => {});
            setCachedKeys((prev) => ({ ...prev, [currentCacheKey]: true }));
          }
        }
        if (!blob) {
          showToast?.('Bản âm thanh này chưa được lưu sẵn.');
          return;
        }
        downloadAudioBlob(blob, `GDTC_${chapter.id}_${voiceMode}.wav`);
        showToast?.(`Đã tải âm thanh ${chapter.shortTitle} (.wav) về máy.`);
      } catch {
        showToast?.('Không thể tải file âm thanh lúc này.');
      }
    };

    const handleTogglePlayPause = () => {
      if (isLoadingAudio) {
        requestSeqRef.current += 1;
        stopAllPlayback();
        setIsLoadingAudio(false);
        return;
      }

      if (isStreamSessionActiveRef.current && audioCtxRef.current) {
        if (isPlaying) {
          audioCtxRef.current.suspend().catch(() => {});
          setIsPlaying(false);
        } else {
          audioCtxRef.current.resume().catch(() => {});
          setIsPlaying(true);
        }
        return;
      }

      if (isUsingBrowserSpeech) {
        stopAllPlayback();
        setCurrentTime(0);
        return;
      }

      if (isPlaying && audioRef.current) {
        audioRef.current.pause();
        setIsPlaying(false);
        return;
      }

      loadAndPlayTabGuide(voiceMode);
    };

    const handleSelectVoice = (nextVoice: IntroVoiceMode) => {
      if (nextVoice === voiceMode) return;
      const wasActive = isPlaying || isLoadingAudio;
      requestSeqRef.current += 1;
      stopAllPlayback();
      setIsLoadingAudio(false);
      activeTrackKeyRef.current = '';
      setCurrentTime(0);
      setDuration(0);
      setErrorMessage(null);
      setVoiceMode(nextVoice);
      saveStoredVoiceMode(nextVoice);
      if (wasActive) {
        loadAndPlayTabGuide(nextVoice);
      }
    };

    const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
      if (isStreamSessionActiveRef.current) return;
      const nextTime = Number(e.target.value);
      setCurrentTime(nextTime);
      if (audioRef.current && Number.isFinite(nextTime)) {
        audioRef.current.currentTime = nextTime;
      }
    };

    const handleCollapse = () => {
      requestSeqRef.current += 1;
      stopAllPlayback();
      setIsLoadingAudio(false);
      setIsExpanded(false);
      setShowTranscript(false);
    };

    return (
      <div className="mb-3 sm:mb-4 no-print">
        <div className="bg-white/95 border border-slate-200 rounded-xl shadow-2xs overflow-hidden">
          {/* Compact Top Strip (always sleek, single-row on desktop) */}
          <div className="px-3 sm:px-4 py-2 flex flex-wrap items-center justify-between gap-2 bg-slate-50/80">
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              <div className="w-7 h-7 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
                <Headphones className="w-3.5 h-3.5" />
              </div>
              <div className="min-w-0 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span className="text-xs font-extrabold text-slate-900 truncate">
                  AI Hướng dẫn {chapter.shortTitle}
                </span>
                <span className="text-[11px] text-slate-500 hidden sm:inline truncate">
                  {chapter.summary}
                </span>
                <span className="text-[10.5px] font-semibold text-slate-500 tabular-nums">
                  ({chapter.estimatedDuration})
                </span>
                {isCurrentCached && (
                  <span className="inline-flex items-center gap-1 text-[10.5px] font-bold text-emerald-700">
                    <CheckCircle2 className="w-3 h-3" />
                    <span className="hidden md:inline">Đã lưu sẵn</span>
                  </span>
                )}
              </div>
            </div>

            {/* Right Controls: Compact Voice Switcher + Play Button */}
            <div className="flex items-center gap-1.5 shrink-0">
              <div className="inline-flex items-center bg-white border border-slate-200 rounded-lg p-0.5">
                {INTRO_VOICE_OPTIONS.map((opt) => {
                  const selected = opt.id === voiceMode;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleSelectVoice(opt.id)}
                      title={opt.label}
                      className={`px-2 py-1 rounded-md text-[11px] font-bold transition flex items-center gap-1 cursor-pointer ${
                        selected
                          ? 'bg-blue-600 text-white'
                          : 'text-slate-600 hover:text-blue-700'
                      }`}
                    >
                      {opt.id === 'dialogue' ? (
                        <Users className="w-3 h-3 shrink-0" />
                      ) : (
                        <User className="w-3 h-3 shrink-0" />
                      )}
                      <span>{opt.shortLabel}</span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={handleTogglePlayPause}
                className="h-7 sm:h-8 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-2xs transition cursor-pointer"
                title={isLoadingAudio ? 'Bấm để dừng kết nối' : 'Nghe AI hướng dẫn thao tác tab này'}
              >
                {isLoadingAudio ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Đang tạo...</span>
                  </>
                ) : isPlaying ? (
                  <>
                    <Pause className="w-3.5 h-3.5" />
                    <span>Tạm dừng</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5" />
                    <span>{currentTime > 0 ? 'Tiếp tục' : 'Nghe hướng dẫn'}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  if (!isExpanded) {
                    setIsExpanded(true);
                    setShowTranscript(true);
                  } else {
                    setShowTranscript((v) => !v);
                  }
                }}
                className="h-7 sm:h-8 px-2.5 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1 transition cursor-pointer"
                title="Mở xem chi tiết hướng dẫn từng bước dạng văn bản"
              >
                <FileText className="w-3.5 h-3.5 text-blue-600" />
                <span className="hidden sm:inline">Xem lời thoại</span>
              </button>

              {isExpanded && (
                <button
                  type="button"
                  onClick={handleCollapse}
                  className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition cursor-pointer"
                  title="Thu gọn thanh hướng dẫn"
                  aria-label="Thu gọn thanh hướng dẫn"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Expanded Playback Strip (only visible when user clicks Play) */}
          {isExpanded && (
            <div className="px-3 sm:px-4 py-2.5 border-t border-slate-200/80 space-y-2 bg-white">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-[11px] text-slate-600 min-w-0">
                  <Volume2 className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                  <span className="font-bold text-slate-800 truncate">{chapter.title}</span>
                  <span className="text-slate-400 hidden sm:inline">·</span>
                  <span className="hidden sm:inline text-slate-500">
                    {activeVoiceMeta.persona} ({activeVoiceMeta.badge})
                  </span>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <div className="inline-flex items-center bg-slate-50 border border-slate-200 rounded-lg p-0.5 tabular-nums">
                    {[0.9, 1.0, 1.15, 1.25].map((rate) => (
                      <button
                        key={rate}
                        type="button"
                        onClick={() => setPlaybackRate(rate)}
                        className={`px-1.5 py-0.5 rounded text-[10.5px] font-bold transition cursor-pointer ${
                          playbackRate === rate
                            ? 'bg-blue-600 text-white'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {rate}x
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowTranscript((v) => !v)}
                    className="px-2 py-1 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 text-[11px] font-bold flex items-center gap-1 transition cursor-pointer"
                  >
                    <FileText className="w-3 h-3 text-blue-600" />
                    <span>Lời thoại</span>
                    {showTranscript ? (
                      <ChevronUp className="w-3 h-3" />
                    ) : (
                      <ChevronDown className="w-3 h-3" />
                    )}
                  </button>

                  {isCurrentCached && (
                    <button
                      type="button"
                      onClick={handleDownloadTabWav}
                      className="px-2 py-1 rounded-lg bg-slate-50 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 text-slate-700 hover:text-emerald-800 text-[11px] font-bold flex items-center gap-1 transition cursor-pointer"
                      title="Tải file âm thanh (.wav) về máy"
                    >
                      <Download className="w-3 h-3 text-emerald-600" />
                      <span>Tải .WAV</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Progress Bar */}
              <div className="flex items-center gap-2 text-[10.5px] font-semibold text-slate-500 tabular-nums">
                <span className="w-9 text-right">{formatAudioSeconds(currentTime)}</span>
                <input
                  type="range"
                  min={0}
                  max={duration > 0 ? duration : 100}
                  step={0.1}
                  value={duration > 0 ? Math.min(currentTime, duration) : 0}
                  disabled={duration <= 0 || isStreamingLive}
                  onChange={handleSeek}
                  aria-label="Tiến độ hướng dẫn âm thanh"
                  className="flex-1 h-1.5 bg-slate-200 rounded-lg accent-blue-600 cursor-pointer disabled:cursor-default"
                />
                <span className="w-9">
                  {duration > 0 ? formatAudioSeconds(duration) : chapter.estimatedDuration.replace('~', '')}
                </span>
              </div>

              {/* Error Alert */}
              {errorMessage && (
                <div className="flex flex-wrap items-center justify-between gap-2 bg-rose-50 border border-rose-200 text-rose-800 rounded-lg px-2.5 py-1.5 text-xs">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <AlertCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                    <span className="font-medium">{errorMessage}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => loadAndPlayTabGuide(voiceMode)}
                    className="px-2 py-1 rounded-md bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>Thử lại</span>
                  </button>
                </div>
              )}

              {/* Collapsible Transcript */}
              {showTranscript && (
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs text-slate-700 space-y-1.5 leading-relaxed">
                  {voiceMode === 'dialogue' ? (
                    chapter.dialogueTurns.map((turn, idx) => (
                      <p key={idx}>
                        <strong
                          className={turn.speaker === 'MinhAnh' ? 'text-blue-800' : 'text-emerald-800'}
                        >
                          {turn.speakerLabel}:
                        </strong>{' '}
                        {turn.text}
                      </p>
                    ))
                  ) : (
                    <p>{chapter.monologueText}</p>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }
);
