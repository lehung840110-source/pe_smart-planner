import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState
} from 'react';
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
  User,
  Download,
  HardDriveDownload
} from 'lucide-react';
import {
  INTRO_AUDIO_CHAPTERS,
  INTRO_AUDIO_SCRIPT_VERSION,
  INTRO_VOICE_OPTIONS,
  IntroAudioChapter,
  IntroVoiceMode
} from '../data/introAudioScripts';
import { getAppStateDB, setAppStateDB } from '../utils/db';
import {
  base64ToBlob,
  downloadAudioBlob,
  fetchSavedTtsKeys,
  findSavedVoiceFallbackForChapter,
  getClientTtsCacheKey,
  getServerTtsCacheKey,
  getStoredVoiceMode,
  isQuotaErrorMessage,
  isSpeechSynthesisSupported,
  markServerTtsKeySaved,
  saveStoredVoiceMode,
  startBrowserVietnameseSpeech,
  stopBrowserVietnameseSpeech,
  subscribeVoiceModeChange,
  tryFetchPermanentStaticWav
} from '../utils/aiAudioEngine';

export interface IntroAudioGuidePlayerHandle {
  playCurrentTrack: () => void;
}

interface IntroAudioGuidePlayerProps {
  playTriggerNonce?: number;
  showToast?: (msg: string) => void;
}

interface CachedTtsPayload {
  audioBlob?: Blob;
  audioBase64?: string;
  mimeType: string;
  savedAt: number;
}

const STREAM_SAMPLE_RATE = 24000;
const IDB_READ_TIMEOUT_MS = 1200;
const AUDIO_CTX_RESUME_TIMEOUT_MS = 350;
const STREAM_FIRST_CHUNK_TIMEOUT_MS = 8500;
const STREAM_CHUNK_READ_TIMEOUT_MS = 15000;
const WAV_FALLBACK_TIMEOUT_MS = 24000;

function getClientCacheKey(chapterId: string, voiceMode: IntroVoiceMode): string {
  return getClientTtsCacheKey(chapterId, voiceMode);
}

function raceWithTimeout<T>(promise: Promise<T>, ms: number, fallback: T): Promise<T> {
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

function buildWavBlobFromPcmChunks(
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

function pcmInt16ToFloat32(pcmBytes: Uint8Array): Float32Array<ArrayBuffer> {
  const sampleCount = pcmBytes.byteLength >> 1;
  const float32 = new Float32Array(new ArrayBuffer(sampleCount * 4));
  const view = new DataView(pcmBytes.buffer, pcmBytes.byteOffset, sampleCount * 2);
  for (let i = 0; i < sampleCount; i++) {
    float32[i] = view.getInt16(i * 2, true) / 32768;
  }
  return float32;
}

function formatSeconds(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '00:00';
  const total = Math.floor(sec);
  const mins = Math.floor(total / 60);
  const rem = total % 60;
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export const IntroAudioGuidePlayer = React.memo(
  forwardRef<IntroAudioGuidePlayerHandle, IntroAudioGuidePlayerProps>(
    function IntroAudioGuidePlayerInner({ playTriggerNonce = 0, showToast }, ref) {
      const [voiceMode, setVoiceMode] = useState<IntroVoiceMode>(() => getStoredVoiceMode());
      const [activeChapterId, setActiveChapterId] = useState<IntroAudioChapter['id']>('overview');
      const [playbackRate, setPlaybackRate] = useState<number>(1.0);
      const [autoPlayNext, setAutoPlayNext] = useState<boolean>(true);
      const [showTranscript, setShowTranscript] = useState<boolean>(false);

      const [isLoadingAudio, setIsLoadingAudio] = useState<boolean>(false);
      const [isStreamingLive, setIsStreamingLive] = useState<boolean>(false);
      const [isPlaying, setIsPlaying] = useState<boolean>(false);
      const [currentTime, setCurrentTime] = useState<number>(0);
      const [duration, setDuration] = useState<number>(0);
      const [errorMessage, setErrorMessage] = useState<string | null>(null);
      const [cachedKeys, setCachedKeys] = useState<Record<string, boolean>>({});
      const [savedServerKeys, setSavedServerKeys] = useState<Set<string>>(() => new Set());
      const [isSyncingOffline, setIsSyncingOffline] = useState<boolean>(false);
      const savedServerKeysRef = useRef<Set<string>>(savedServerKeys);
      savedServerKeysRef.current = savedServerKeys;

      // Classic <audio> playback (used for cached tracks + fallback -> 0ms start & full seeking)
      const audioRef = useRef<HTMLAudioElement | null>(null);
      // Web Audio API streaming engine (used for uncached tracks -> <1s start!)
      const audioCtxRef = useRef<AudioContext | null>(null);
      const activeFetchAbortRef = useRef<AbortController | null>(null);
      const prefetchAbortMapRef = useRef<Map<string, AbortController>>(new Map());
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

      const ensureAudioContext = useCallback((): AudioContext | null => {
        if (typeof window === 'undefined') return null;
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        if (!AudioCtx) return null;
        if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') {
          audioCtxRef.current = new AudioCtx();
        }
        if (audioCtxRef.current.state === 'suspended') {
          // Kick off resume synchronously inside click gesture, never block forever
          audioCtxRef.current.resume().catch(() => {});
        }
        return audioCtxRef.current;
      }, []);

      const abortAllPrefetches = useCallback(() => {
        prefetchAbortMapRef.current.forEach((ctrl) => {
          try {
            ctrl.abort();
          } catch {}
        });
        prefetchAbortMapRef.current.clear();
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

      // Silent low-priority background prefetch (caches binary WAV directly to IndexedDB -> 0ms playback!)
      const prefetchChapterInBackground = useCallback(
        async (targetChapterId: IntroAudioChapter['id'], targetVoice: IntroVoiceMode) => {
          if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
          const key = getClientCacheKey(targetChapterId, targetVoice);
          if (blobUrlCacheRef.current.has(key) || prefetchAbortMapRef.current.has(key)) return;

          const ctrl = new AbortController();
          prefetchAbortMapRef.current.set(key, ctrl);
          const timeoutId = window.setTimeout(() => ctrl.abort(), 18000);

          try {
            const stored = await raceWithTimeout(
              getAppStateDB<CachedTtsPayload | null>(key, null),
              IDB_READ_TIMEOUT_MS,
              null
            );
            if (ctrl.signal.aborted) return;
            if (stored?.audioBlob || stored?.audioBase64) {
              setCachedKeys((prev) => (prev[key] ? prev : { ...prev, [key]: true }));
              return;
            }

            const staticBlob = await tryFetchPermanentStaticWav(
              targetChapterId,
              targetVoice,
              savedServerKeysRef.current
            );
            if (staticBlob && staticBlob.size > 44 && !ctrl.signal.aborted) {
              const url = URL.createObjectURL(staticBlob);
              blobUrlCacheRef.current.set(key, url);
              setCachedKeys((prev) => ({ ...prev, [key]: true }));
              setAppStateDB(key, {
                audioBlob: staticBlob,
                mimeType: 'audio/wav',
                savedAt: Date.now()
              }).catch(() => {});
              return;
            }

            const resp = await fetch('/api/tts/intro', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Accept: 'audio/wav'
              },
              body: JSON.stringify({
                chapterId: targetChapterId,
                voiceMode: targetVoice,
                format: 'wav',
                cacheOnly: true
              }),
              signal: ctrl.signal
            });
            if (!resp.ok || resp.status === 204 || ctrl.signal.aborted) return;

            const contentType = resp.headers.get('content-type') || '';
            let wavBlob: Blob | null = null;
            if (contentType.includes('audio/')) {
              wavBlob = await resp.blob();
            } else {
              const data = await resp.json().catch(() => null);
              if (data?.audioBase64) {
                const url = base64ToBlobUrl(data.audioBase64, data.mimeType || 'audio/wav');
                blobUrlCacheRef.current.set(key, url);
                setCachedKeys((prev) => ({ ...prev, [key]: true }));
                setAppStateDB(key, {
                  audioBase64: data.audioBase64,
                  mimeType: data.mimeType || 'audio/wav',
                  savedAt: Date.now()
                }).catch(() => {});
                return;
              }
            }

            if (wavBlob && wavBlob.size > 44 && !ctrl.signal.aborted) {
              const url = URL.createObjectURL(wavBlob);
              blobUrlCacheRef.current.set(key, url);
              setCachedKeys((prev) => ({ ...prev, [key]: true }));
              setAppStateDB(key, {
                audioBlob: wavBlob,
                mimeType: 'audio/wav',
                savedAt: Date.now()
              }).catch(() => {});
            }
          } catch {
            // Silent background prefetch failure is harmless
          } finally {
            window.clearTimeout(timeoutId);
            if (prefetchAbortMapRef.current.get(key) === ctrl) {
              prefetchAbortMapRef.current.delete(key);
            }
          }
        },
        []
      );

      // Load list of permanently saved server WAV files (0 quota needed to play!)
      useEffect(() => {
        let cancelled = false;
        fetchSavedTtsKeys().then((keys) => {
          if (cancelled) return;
          setSavedServerKeys(keys);
        });
        return () => {
          cancelled = true;
        };
      }, []);

      // Check IndexedDB cache badges in parallel + warm up Chapter 1 gently when idle
      useEffect(() => {
        let cancelled = false;
        let warmTimer: number | null = null;

        (async () => {
          const results = await Promise.all(
            INTRO_AUDIO_CHAPTERS.map(async (ch) => {
              const key = getClientCacheKey(ch.id, voiceMode);
              if (blobUrlCacheRef.current.has(key)) return [key, true] as const;
              const stored = await raceWithTimeout(
                getAppStateDB<CachedTtsPayload | null>(key, null),
                IDB_READ_TIMEOUT_MS,
                null
              );
              return [key, Boolean(stored?.audioBlob || stored?.audioBase64)] as const;
            })
          );

          if (cancelled) return;
          const nextMap: Record<string, boolean> = {};
          for (const [k, hit] of results) {
            if (hit) nextMap[k] = true;
          }
          setCachedKeys((prev) => ({ ...prev, ...nextMap }));

          // Warm up Chapter 1 ("overview") after 2.2s idle so it never competes with immediate clicks
          const firstKey = getClientCacheKey('overview', voiceMode);
          if (!nextMap[firstKey]) {
            warmTimer = window.setTimeout(() => {
              if (!cancelled && requestSeqRef.current === 0) {
                prefetchChapterInBackground('overview', voiceMode);
              }
            }, 2200);
          }
        })();

        return () => {
          cancelled = true;
          if (warmTimer !== null) window.clearTimeout(warmTimer);
        };
      }, [voiceMode, prefetchChapterInBackground]);

      // Cleanup on unmount
      useEffect(() => {
        return () => {
          abortAllPrefetches();
          stopStreamEngine();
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
      }, [abortAllPrefetches, stopStreamEngine]);

      // Sync playback rate live for both <audio> and active stream nodes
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

      const scheduleNextChapterPrefetch = useCallback(
        (currentChapterId: IntroAudioChapter['id'], currentVoice: IntroVoiceMode) => {
          const idx = INTRO_AUDIO_CHAPTERS.findIndex((c) => c.id === currentChapterId);
          if (idx >= 0 && idx < INTRO_AUDIO_CHAPTERS.length - 1) {
            const nextChapter = INTRO_AUDIO_CHAPTERS[idx + 1];
            prefetchChapterInBackground(nextChapter.id, currentVoice);
          }
        },
        [prefetchChapterInBackground]
      );

      const playCachedBlobUrl = useCallback(
        async (
          audioUrl: string,
          cacheKey: string,
          targetChapterId: IntroAudioChapter['id'],
          targetVoice: IntroVoiceMode,
          onAutoAdvance: (nextChId: IntroAudioChapter['id'], nextVoice: IntroVoiceMode) => void
        ) => {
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
                onAutoAdvance(INTRO_AUDIO_CHAPTERS[curIdx + 1].id, voiceModeRef.current);
              }
            }
          };

          try {
            await audio.play();
            setIsPlaying(true);
            scheduleNextChapterPrefetch(targetChapterId, targetVoice);
          } catch (playErr: any) {
            setIsPlaying(false);
            setErrorMessage('Âm thanh đã sẵn sàng! Trình duyệt yêu cầu bấm lại nút "Nghe phần này" để bắt đầu phát.');
            console.warn('[IntroAudioGuidePlayer] play blocked:', playErr);
          }
        },
        [scheduleNextChapterPrefetch]
      );

      const loadAndPlayTrack = useCallback(
        async (targetChapterId: IntroAudioChapter['id'], targetVoice: IntroVoiceMode) => {
          const cacheKey = getClientCacheKey(targetChapterId, targetVoice);
          const reqId = ++requestSeqRef.current;
          setErrorMessage(null);
          setActiveChapterId(targetChapterId);
          setVoiceMode(targetVoice);

          // Free bandwidth from any competing idle prefetches immediately
          abortAllPrefetches();

          // Unlock AudioContext synchronously inside the click gesture
          const audioCtx = ensureAudioContext();

          // If this exact track is already loaded in <audio>, resume or restart smoothly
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
            await playCachedBlobUrl(audioUrl, cacheKey, targetChapterId, targetVoice, loadAndPlayTrack);
            return;
          }

          setIsLoadingAudio(true);

          // 2. IndexedDB persistent cache (bounded to 1.2s so a busy DB never stalls playback)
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
              await playCachedBlobUrl(audioUrl, cacheKey, targetChapterId, targetVoice, loadAndPlayTrack);
              return;
            }
            if (stored?.audioBase64) {
              audioUrl = base64ToBlobUrl(stored.audioBase64, stored.mimeType || 'audio/wav');
              blobUrlCacheRef.current.set(cacheKey, audioUrl);
              setCachedKeys((prev) => ({ ...prev, [cacheKey]: true }));
              setIsLoadingAudio(false);
              await playCachedBlobUrl(audioUrl, cacheKey, targetChapterId, targetVoice, loadAndPlayTrack);
              return;
            }
          } catch {
            // Ignore IndexedDB error and proceed to static permanent audio
          }

          // 2.5. Permanently saved static WAV on server (/audio/intro-tts/<key>.wav) — 0 API calls, works even when quota = 0!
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
              await playCachedBlobUrl(
                audioUrl,
                cacheKey,
                targetChapterId,
                targetVoice,
                loadAndPlayTrack
              );
              return;
            }
          } catch {
            // Proceed to live network stream
          }

          // Check if AudioContext can actually run (bounded to 350ms so blocked autoplay NEVER hangs!)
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

          // 3. True Progressive PCM Streaming via /api/tts/intro/stream (~0.7s Time-to-First-Audio!)
          //    Guarded by strict 8.5s first-chunk timeout; automatically falls back to binary WAV if anything stalls!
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

              // Surface explicit client/quota/config errors (400/429/503) immediately;
              // fall back to /api/tts/intro if stream route hits 404 or transient 5xx/504 on serverless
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

                  // First audio bytes arrived -> cancel first-chunk watchdog!
                  window.clearTimeout(firstChunkTimer);

                  // Align to even byte count (16-bit LE PCM = 2 bytes/sample)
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
                  // Stream closed empty -> fall back cleanly to binary WAV endpoint
                  stopStreamEngine();
                  shouldFallbackToWav = true;
                } else {
                  // Save assembled WAV Blob immediately to memory + IndexedDB so replay/seek is 0ms!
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

                  scheduleNextChapterPrefetch(targetChapterId, targetVoice);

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

                    if (autoPlayNextRef.current) {
                      const curIdx = INTRO_AUDIO_CHAPTERS.findIndex(
                        (c) => c.id === activeChapterIdRef.current
                      );
                      if (curIdx >= 0 && curIdx < INTRO_AUDIO_CHAPTERS.length - 1) {
                        loadAndPlayTrack(INTRO_AUDIO_CHAPTERS[curIdx + 1].id, voiceModeRef.current);
                      }
                    }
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
                // First chunk didn't arrive within 8.5s -> fall back automatically to binary WAV!
                stopStreamEngine();
                shouldFallbackToWav = true;
              } else if (streamErr?.name === 'AbortError') {
                return;
              } else {
                // If quota is exhausted, check whether another voice of this SAME chapter is already permanently saved!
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
                    showToast?.(
                      `Hạn mức tạo giọng mới tạm hết — đang phát bản ${fallbackLabel} đã lưu sẵn cho phần này.`
                    );
                    loadAndPlayTrack(targetChapterId, fallbackVoice);
                    return;
                  }
                }
                const targetChap = INTRO_AUDIO_CHAPTERS.find((c) => c.id === targetChapterId);
                if (isSpeechSynthesisSupported() && targetChap?.monologueText) {
                  setIsLoadingAudio(false);
                  setErrorMessage(null);
                  setIsUsingBrowserSpeech(true);
                  setShowTranscript(true);
                  showToast?.('Đang đọc hướng dẫn chi tiết bằng giọng đọc trình duyệt dự phòng.');
                  stopSpeechFallbackRef.current = startBrowserVietnameseSpeech(targetChap.monologueText, {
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

          // 4. Fallback: Direct binary WAV fetch from /api/tts/intro (bounded to 24s)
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
              await playCachedBlobUrl(
                audioUrl,
                cacheKey,
                targetChapterId,
                targetVoice,
                loadAndPlayTrack
              );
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
            await playCachedBlobUrl(
              audioUrl,
              cacheKey,
              targetChapterId,
              targetVoice,
              loadAndPlayTrack
            );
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
                showToast?.(
                  `Hạn mức tạo giọng mới tạm hết — đang phát bản ${fallbackLabel} đã lưu sẵn cho phần này.`
                );
                loadAndPlayTrack(targetChapterId, fallbackVoice);
                return;
              }
            }
            const targetChap = INTRO_AUDIO_CHAPTERS.find((c) => c.id === targetChapterId);
            if (isSpeechSynthesisSupported() && targetChap?.monologueText) {
              setIsLoadingAudio(false);
              setErrorMessage(null);
              setIsUsingBrowserSpeech(true);
              setShowTranscript(true);
              showToast?.('Đang đọc hướng dẫn chi tiết bằng giọng đọc trình duyệt dự phòng.');
              stopSpeechFallbackRef.current = startBrowserVietnameseSpeech(targetChap.monologueText, {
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
          abortAllPrefetches,
          currentTime,
          duration,
          ensureAudioContext,
          playCachedBlobUrl,
          scheduleNextChapterPrefetch,
          showToast,
          stopAllPlayback,
          stopStreamEngine
        ]
      );

      // Expose synchronous imperative trigger so Hero button preserves browser user-gesture token!
      useImperativeHandle(
        ref,
        () => ({
          playCurrentTrack: () => {
            loadAndPlayTrack(activeChapterIdRef.current, voiceModeRef.current);
          }
        }),
        [loadAndPlayTrack]
      );

      // Sync voice mode changes made in other tabs
      useEffect(() => {
        return subscribeVoiceModeChange((nextVoice) => {
          setVoiceMode(nextVoice);
        });
      }, []);

      // Backward-compatible fallback for playTriggerNonce prop
      useEffect(() => {
        if (playTriggerNonce > 0 && playTriggerNonce !== lastHandledTriggerRef.current) {
          lastHandledTriggerRef.current = playTriggerNonce;
          loadAndPlayTrack(activeChapterIdRef.current, voiceModeRef.current);
        }
      }, [playTriggerNonce, loadAndPlayTrack]);

      const handleTogglePlayPause = () => {
        // Never trap user while loading: clicking while loading cancels so they can retry immediately
        if (isLoadingAudio) {
          requestSeqRef.current += 1;
          stopAllPlayback();
          setIsLoadingAudio(false);
          return;
        }

        // Pause/resume active Web Audio streaming playback cleanly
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
        loadAndPlayTrack(activeChapterId, voiceMode);
      };

      const handleSelectVoice = (nextVoice: IntroVoiceMode) => {
        if (nextVoice === voiceMode) return;
        const wasPlaying = isPlaying || isLoadingAudio;
        requestSeqRef.current += 1;
        stopAllPlayback();
        setIsLoadingAudio(false);
        activeTrackKeyRef.current = '';
        setCurrentTime(0);
        setDuration(0);
        setErrorMessage(null);
        setVoiceMode(nextVoice);
        saveStoredVoiceMode(nextVoice);
        if (wasPlaying) {
          loadAndPlayTrack(activeChapterId, nextVoice);
        }
      };

      const handleSelectChapter = (chapterId: IntroAudioChapter['id']) => {
        if (chapterId === activeChapterId && isPlaying) {
          handleTogglePlayPause();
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
        if (isStreamSessionActiveRef.current) return;
        const nextTime = Number(e.target.value);
        setCurrentTime(nextTime);
        if (audioRef.current && Number.isFinite(nextTime)) {
          audioRef.current.currentTime = nextTime;
        }
      };

      const currentCacheKey = getClientCacheKey(activeChapter.id, voiceMode);
      const currentServerKey = getServerTtsCacheKey(activeChapter.id, voiceMode);
      const isCurrentCached =
        Boolean(cachedKeys[currentCacheKey]) || savedServerKeys.has(currentServerKey);

      const savedIntroTrackCount = useMemo(() => {
        let count = 0;
        for (const ch of INTRO_AUDIO_CHAPTERS) {
          for (const opt of INTRO_VOICE_OPTIONS) {
            if (savedServerKeys.has(getServerTtsCacheKey(ch.id, opt.id))) {
              count += 1;
            }
          }
        }
        return count;
      }, [savedServerKeys]);

      const handleDownloadActiveWav = async () => {
        const key = getClientCacheKey(activeChapter.id, voiceMode);
        try {
          const stored = await raceWithTimeout(
            getAppStateDB<CachedTtsPayload | null>(key, null),
            IDB_READ_TIMEOUT_MS,
            null
          );
          let blob: Blob | null = null;
          if (stored?.audioBlob instanceof Blob && stored.audioBlob.size > 44) {
            blob = stored.audioBlob;
          } else if (stored?.audioBase64) {
            blob = base64ToBlob(stored.audioBase64, stored.mimeType || 'audio/wav');
          } else {
            blob = await tryFetchPermanentStaticWav(
              activeChapter.id,
              voiceMode,
              savedServerKeysRef.current
            );
            if (blob && blob.size > 44) {
              setAppStateDB(key, {
                audioBlob: blob,
                mimeType: 'audio/wav',
                savedAt: Date.now()
              }).catch(() => {});
              setCachedKeys((prev) => ({ ...prev, [key]: true }));
            }
          }
          if (!blob) {
            showToast?.('Bản âm thanh này chưa được tạo sẵn. Hãy bấm nghe trước hoặc chọn giọng đã lưu sẵn.');
            return;
          }
          downloadAudioBlob(blob, `GDTC_${activeChapter.id}_${voiceMode}.wav`);
          showToast?.(`Đã tải âm thanh ${activeChapter.shortTitle} (.wav) về máy.`);
        } catch {
          showToast?.('Không thể tải file âm thanh lúc này.');
        }
      };

      const handleSyncAllSavedOffline = async () => {
        if (isSyncingOffline) return;
        setIsSyncingOffline(true);
        try {
          const keys = await fetchSavedTtsKeys(true);
          setSavedServerKeys(keys);
          let synced = 0;
          for (const ch of INTRO_AUDIO_CHAPTERS) {
            for (const opt of INTRO_VOICE_OPTIONS) {
              const serverKey = getServerTtsCacheKey(ch.id, opt.id);
              if (!keys.has(serverKey)) continue;
              const clientKey = getClientCacheKey(ch.id, opt.id);
              const existing = await raceWithTimeout(
                getAppStateDB<CachedTtsPayload | null>(clientKey, null),
                IDB_READ_TIMEOUT_MS,
                null
              );
              if (existing?.audioBlob || existing?.audioBase64) {
                synced += 1;
                setCachedKeys((prev) => (prev[clientKey] ? prev : { ...prev, [clientKey]: true }));
                continue;
              }
              const blob = await tryFetchPermanentStaticWav(ch.id, opt.id, keys);
              if (blob && blob.size > 44) {
                await setAppStateDB(clientKey, {
                  audioBlob: blob,
                  mimeType: 'audio/wav',
                  savedAt: Date.now()
                }).catch(() => {});
                setCachedKeys((prev) => ({ ...prev, [clientKey]: true }));
                synced += 1;
              }
            }
          }
          showToast?.(
            synced > 0
              ? `Đã lưu offline ${synced} bản ghi âm AI trên máy — nghe được ngay cả khi hết hạn mức hoặc mất mạng.`
              : 'Chưa có bản ghi âm nào để lưu offline.'
          );
        } finally {
          setIsSyncingOffline(false);
        }
      };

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
                const chServerKey = getServerTtsCacheKey(chapter.id, voiceMode);
                const isCached = Boolean(cachedKeys[chKey]) || savedServerKeys.has(chServerKey);
                const hasOtherSavedVoice =
                  !isCached &&
                  Boolean(findSavedVoiceFallbackForChapter(chapter.id, voiceMode, savedServerKeys));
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
                      {isCached ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Đã lưu sẵn</span>
                        </span>
                      ) : hasOtherSavedVoice ? (
                        <span className="inline-flex items-center gap-1 text-blue-700">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Có giọng lưu sẵn</span>
                        </span>
                      ) : null}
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
                    disabled={activeChapterIndex <= 0}
                    className="w-8 h-8 rounded-lg bg-white hover:bg-slate-100 disabled:opacity-40 border border-slate-300 text-slate-700 flex items-center justify-center transition cursor-pointer"
                    title="Phần trước"
                    aria-label="Phần trước"
                  >
                    <SkipBack className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={handleTogglePlayPause}
                    className="h-9 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-2 shadow-xs transition cursor-pointer"
                    title={isLoadingAudio ? 'Bấm để dừng kết nối' : undefined}
                  >
                    {isLoadingAudio ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Đang khởi tạo giọng AI...</span>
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
                    disabled={activeChapterIndex >= INTRO_AUDIO_CHAPTERS.length - 1}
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
                    {showTranscript ? (
                      <ChevronUp className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                  </button>

                  {isCurrentCached && (
                    <button
                      type="button"
                      onClick={handleDownloadActiveWav}
                      className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 text-slate-700 hover:text-emerald-800 text-[11px] font-bold flex items-center gap-1 transition cursor-pointer"
                      title="Tải file âm thanh (.wav) về máy để nghe ngoại tuyến"
                    >
                      <Download className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Tải .WAV</span>
                    </button>
                  )}

                  {savedIntroTrackCount > 0 && (
                    <button
                      type="button"
                      onClick={handleSyncAllSavedOffline}
                      disabled={isSyncingOffline}
                      className="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 disabled:opacity-60 border border-emerald-200 text-emerald-800 text-[11px] font-bold flex items-center gap-1 transition cursor-pointer"
                      title="Lưu toàn bộ bản âm thanh đã tạo sẵn vào bộ nhớ trình duyệt để nghe không cần mạng hoặc khi hết hạn mức API"
                    >
                      {isSyncingOffline ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-700" />
                      ) : (
                        <HardDriveDownload className="w-3.5 h-3.5 text-emerald-700" />
                      )}
                      <span>Lưu offline ({savedIntroTrackCount})</span>
                    </button>
                  )}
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
                  disabled={duration <= 0 || isStreamingLive}
                  onChange={handleSeek}
                  aria-label="Tiến độ đọc âm thanh"
                  className="flex-1 h-1.5 bg-slate-200 rounded-lg accent-blue-600 cursor-pointer disabled:cursor-default"
                />
                <span className="w-10">
                  {duration > 0 ? formatSeconds(duration) : activeChapter.estimatedDuration.replace('~', '')}
                </span>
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
    }
  )
);
