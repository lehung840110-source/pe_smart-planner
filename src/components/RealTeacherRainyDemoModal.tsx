import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  X,
  Play,
  Pause,
  RotateCcw,
  Maximize2,
  Minimize2,
  Volume2,
  Loader2,
  AlertCircle,
  Trophy,
  Plus,
  CloudRain,
  Wind,
  CheckCircle2,
  Film,
  Download,
  Upload,
  Trash2,
  Copy,
  Check,
  ExternalLink,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Repeat,
  GraduationCap,
  Video,
  Lock
} from 'lucide-react';
import teacherReadyImg from '../assets/images/quoc_hung_ready_1796305401942.jpg';
import teacherBeat1Img from '../assets/images/quoc_hung_beat1_1796305402585.jpg';
import teacherBeat2Img from '../assets/images/quoc_hung_beat2_sgk_1796307783460.jpg';
import teacherBeat3Img from '../assets/images/quoc_hung_beat3_sgk_1796307783904.jpg';
import { getIntroAudioChapter, IntroVoiceMode } from '../data/introAudioScripts';
import { SgkGradeKey, SgkHalfKey, VUON_THO_SGK_SPECS } from '../data/vuonThoSgkSpecs';
import {
  normalizeVirtualTeacherGrade,
  VIRTUAL_TEACHER_GRADE_LIST,
  VIRTUAL_TEACHER_GRADE_VIDEOS,
  VirtualTeacherGradeId
} from '../data/virtualTeacherGradeVideos';
import { getAppStateDB, setAppStateDB } from '../utils/db';
import {
  AUDIO_CTX_RESUME_TIMEOUT_MS,
  base64ToBlobUrl,
  buildWavBlobFromPcmChunks,
  CachedTtsPayload,
  fetchSavedTtsKeys,
  findSavedVoiceFallbackForChapter,
  formatAudioSeconds,
  getClientTtsCacheKey,
  IDB_READ_TIMEOUT_MS,
  markServerTtsKeySaved,
  pcmInt16ToFloat32,
  raceWithTimeout,
  STREAM_CHUNK_READ_TIMEOUT_MS,
  STREAM_FIRST_CHUNK_TIMEOUT_MS,
  STREAM_SAMPLE_RATE,
  tryFetchPermanentStaticWav,
  WAV_FALLBACK_TIMEOUT_MS
} from '../utils/aiAudioEngine';

interface RealTeacherRainyDemoModalProps {
  isOpen: boolean;
  onClose: () => void;
  showToast?: (msg: string) => void;
  initialGrade?: number;
}

type DemoPoseKey = 'ready' | 'beat1' | 'beat2' | 'beat3' | 'beat4';
type DemoMode = 'teach' | 'cadence';

const POSE_IMAGES: Record<DemoPoseKey, string> = {
  ready: teacherReadyImg,
  beat1: teacherBeat1Img,
  beat2: teacherBeat2Img,
  beat3: teacherBeat3Img,
  beat4: teacherReadyImg
};

interface PoseStepMeta {
  key: DemoPoseKey;
  beatLabel: string;
  shortLabel: string;
  image: string;
  command: string;
  breathCue: 'Hít vào sâu (bằng mũi)' | 'Thở ra chậm (bằng miệng)' | 'Giữ nhịp đều';
  breathType: 'inhale' | 'exhale' | 'neutral';
  techniqueDetail: string;
  commonMistake: string;
}

const VUON_THO_POSES: PoseStepMeta[] = [
  {
    key: 'ready',
    beatLabel: 'TTCB',
    shortLabel: 'Chuẩn bị',
    image: teacherReadyImg,
    command: 'Đứng nghiêm cạnh bàn học, lưng thẳng, mắt nhìn thẳng về phía trước.',
    breathCue: 'Giữ nhịp đều',
    breathType: 'neutral',
    techniqueDetail: 'Hai gót chân chạm nhau, mũi bàn chân mở chữ V nhẹ, hai tay thả lỏng tự nhiên sát đùi.',
    commonMistake: 'Đứng quá sát bàn ghế dễ va tay khi vươn lên cao.'
  },
  {
    key: 'beat1',
    beatLabel: 'Nhịp 1 / 5',
    shortLabel: 'Nhịp 1',
    image: teacherBeat1Img,
    command: 'Bước chân sang ngang rộng bằng vai, đưa hai tay lên cao chữ V, lòng bàn tay hướng vào nhau.',
    breathCue: 'Hít vào sâu (bằng mũi)',
    breathType: 'inhale',
    techniqueDetail: 'Duỗi thẳng khuỷu tay, mở rộng lồng ngực, hơi ngẩng đầu và hít sâu chậm rãi bằng mũi.',
    commonMistake: 'Gập khuỷu tay hoặc rụt vai khiến lồng ngực không mở hết.'
  },
  {
    key: 'beat2',
    beatLabel: 'Nhịp 2 / 6',
    shortLabel: 'Nhịp 2',
    image: teacherBeat2Img,
    command: 'Giữ nguyên chân rộng bằng vai, hai tay chuyển động sang hai bên rồi bắt chéo trước bụng, cúi đầu.',
    breathCue: 'Thở ra chậm (bằng miệng)',
    breathType: 'exhale',
    techniqueDetail: 'Hai chân giữ nguyên rộng bằng vai (không thu chân), tay vòng hai bên xuống bắt chéo trước bụng, cúi đầu thở hết hơi chậm rãi qua miệng.',
    commonMistake: 'Thu chân về quá sớm hoặc gập lưng quá sâu thay vì giữ chân rộng và chỉ cúi nhẹ đầu.'
  },
  {
    key: 'beat3',
    beatLabel: 'Nhịp 3 / 7',
    shortLabel: 'Nhịp 3',
    image: teacherBeat3Img,
    command: 'Giữ nguyên chân rộng bằng vai, đưa hai tay dang ngang cao bằng vai, bàn tay úp.',
    breathCue: 'Hít vào sâu (bằng mũi)',
    breathType: 'inhale',
    techniqueDetail: 'Chân vẫn đứng rộng bằng vai vững vàng, hai cánh tay duỗi thẳng ngang vai, lòng bàn tay úp xuống sàn, mở ngực hít sâu bằng mũi.',
    commonMistake: 'Để tay thấp dưới vai, thu chân lại hoặc ngửa lòng bàn tay thay vì bàn tay úp.'
  },
  {
    key: 'beat4',
    beatLabel: 'Nhịp 4 / 8',
    shortLabel: 'Nhịp 4',
    image: teacherReadyImg,
    command: 'Thu chân về tư thế chuẩn bị đứng nghiêm ban đầu, hạ hai tay sát đùi nhẹ nhàng.',
    breathCue: 'Thở ra chậm (bằng miệng)',
    breathType: 'exhale',
    techniqueDetail: 'Nhịp 4 thu chân trái về TTCB; nhịp 5–8 làm giống nhịp 1–4 nhưng đổi chân phải bước sang ngang và nhịp 8 thu chân phải về TTCB.',
    commonMistake: 'Thu chân vội vàng gây mất thăng bằng hoặc quên đổi sang chân phải ở nhịp 5.'
  }
];

const CADENCE_SEQUENCE: Array<{ countText: string; round: number; beat: number; poseIdx: number }> = [
  { countText: 'Chuẩn bị!', round: 0, beat: 0, poseIdx: 0 },
  { countText: '1', round: 1, beat: 1, poseIdx: 1 },
  { countText: '2', round: 1, beat: 2, poseIdx: 2 },
  { countText: '3', round: 1, beat: 3, poseIdx: 3 },
  { countText: '4', round: 1, beat: 4, poseIdx: 4 },
  { countText: '5', round: 1, beat: 5, poseIdx: 1 },
  { countText: '6', round: 1, beat: 6, poseIdx: 2 },
  { countText: '7', round: 1, beat: 7, poseIdx: 3 },
  { countText: '8', round: 1, beat: 8, poseIdx: 4 },
  { countText: '2 (Lần 2)', round: 2, beat: 1, poseIdx: 1 },
  { countText: '2', round: 2, beat: 2, poseIdx: 2 },
  { countText: '3', round: 2, beat: 3, poseIdx: 3 },
  { countText: '4', round: 2, beat: 4, poseIdx: 4 },
  { countText: '5', round: 2, beat: 5, poseIdx: 1 },
  { countText: '6', round: 2, beat: 6, poseIdx: 2 },
  { countText: '7', round: 2, beat: 7, poseIdx: 3 },
  { countText: '8 — Thôi!', round: 2, beat: 8, poseIdx: 0 }
];

function playPeWhistle(ctx: AudioContext | null) {
  if (!ctx || ctx.state !== 'running') return;
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(2850, now);
    lfo.frequency.setValueAtTime(36, now);
    lfoGain.gain.setValueAtTime(110, now);
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.03);
    gain.gain.setValueAtTime(0.1, now + 0.24);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    lfo.start(now);
    osc.stop(now + 0.36);
    lfo.stop(now + 0.36);
  } catch {
    // ignore audio synth error
  }
}

function playMetronomeTick(ctx: AudioContext | null, accent: boolean) {
  if (!ctx || ctx.state !== 'running') return;
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(accent ? 880 : 620, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(accent ? 0.08 : 0.045, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.1);
  } catch {
    // ignore audio synth error
  }
}

export const RealTeacherRainyDemoModal: React.FC<RealTeacherRainyDemoModalProps> = ({
  isOpen,
  onClose,
  showToast,
  initialGrade
}) => {
  const [modalView, setModalView] = useState<'gradeVideos' | 'vuonThoDemo'>('gradeVideos');
  const [selectedGrade, setSelectedGrade] = useState<VirtualTeacherGradeId>(() =>
    normalizeVirtualTeacherGrade(initialGrade)
  );
  const [gradeVideoTime, setGradeVideoTime] = useState<number>(0);
  const [isGradeVideoPlaying, setIsGradeVideoPlaying] = useState<boolean>(false);
  const [gradeVideoRate, setGradeVideoRate] = useState<number>(1.0);
  const [loopChapterIdx, setLoopChapterIdx] = useState<number | null>(null);

  const [activePoseIdx, setActivePoseIdx] = useState<number>(0);
  const [demoMode, setDemoMode] = useState<DemoMode>('teach');
  const [voiceMode, setVoiceMode] = useState<IntroVoiceMode>('male');
  const [cadenceSpeed, setCadenceSpeed] = useState<'slow' | 'normal' | 'fast'>('normal');
  const [cadenceStepIdx, setCadenceStepIdx] = useState<number>(0);
  const [isCadenceRunning, setIsCadenceRunning] = useState<boolean>(false);

  const [isLoadingVoice, setIsLoadingVoice] = useState<boolean>(false);
  const [isVoicePlaying, setIsVoicePlaying] = useState<boolean>(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [teamScores, setTeamScores] = useState<number[]>([0, 0, 0, 0]);
  const [stageMode, setStageMode] = useState<'poses' | 'video'>('poses');
  const [customVideoUrl, setCustomVideoUrl] = useState<string | null>(null);
  const [customVideoName, setCustomVideoName] = useState<string>('');
  const [isExportingVideo, setIsExportingVideo] = useState<boolean>(false);
  const [exportVideoProgress, setExportVideoProgress] = useState<number>(0);
  const [copiedFlowPrompt, setCopiedFlowPrompt] = useState<boolean>(false);
  const [flowSgkGrade, setFlowSgkGrade] = useState<SgkGradeKey>('chuan_thay');
  const [flowSgkHalf, setFlowSgkHalf] = useState<SgkHalfKey>('beats1to4');
  const [showFlowSgkBreakdown, setShowFlowSgkBreakdown] = useState<boolean>(true);

  const stageContainerRef = useRef<HTMLDivElement | null>(null);
  const gradeVideoRef = useRef<HTMLVideoElement | null>(null);
  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const customVideoUrlRef = useRef<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const fetchAbortRef = useRef<AbortController | null>(null);
  const streamSourcesRef = useRef<AudioBufferSourceNode[]>([]);
  const poseSyncTimerRef = useRef<number | null>(null);
  const cadenceTimerRef = useRef<number | null>(null);
  const blobUrlCacheRef = useRef<Map<string, string>>(new Map());
  const reqSeqRef = useRef<number>(0);

  const activeGradeVideo = VIRTUAL_TEACHER_GRADE_VIDEOS[selectedGrade];
  const activeGradeChapterIdx = useMemo(() => {
    const chs = activeGradeVideo.chapters;
    for (let i = chs.length - 1; i >= 0; i -= 1) {
      if (gradeVideoTime >= chs[i].startSec - 0.25) {
        return i;
      }
    }
    return 0;
  }, [activeGradeVideo, gradeVideoTime]);
  const activeGradeChapter =
    activeGradeVideo.chapters[activeGradeChapterIdx] || activeGradeVideo.chapters[0];

  const activePose = VUON_THO_POSES[activePoseIdx] || VUON_THO_POSES[0];
  const currentCadenceItem = CADENCE_SEQUENCE[cadenceStepIdx] || CADENCE_SEQUENCE[0];
  const activeAvatarImages = POSE_IMAGES;

  // Sync selected grade when modal opens from a specific grade workspace
  useEffect(() => {
    if (isOpen && initialGrade) {
      setSelectedGrade(normalizeVirtualTeacherGrade(initialGrade));
      setGradeVideoTime(0);
      setLoopChapterIdx(null);
    }
  }, [isOpen, initialGrade]);

  // Keep grade video playback rate in sync
  useEffect(() => {
    if (gradeVideoRef.current) {
      gradeVideoRef.current.playbackRate = gradeVideoRate;
    }
  }, [gradeVideoRate, selectedGrade, modalView]);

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

  const stopAllMedia = useCallback(() => {
    reqSeqRef.current += 1;
    if (fetchAbortRef.current) {
      try {
        fetchAbortRef.current.abort();
      } catch {}
      fetchAbortRef.current = null;
    }
    if (poseSyncTimerRef.current !== null) {
      window.clearInterval(poseSyncTimerRef.current);
      poseSyncTimerRef.current = null;
    }
    if (cadenceTimerRef.current !== null) {
      window.clearInterval(cadenceTimerRef.current);
      cadenceTimerRef.current = null;
    }
    for (const src of streamSourcesRef.current) {
      try {
        src.onended = null;
        src.stop();
        src.disconnect();
      } catch {}
    }
    streamSourcesRef.current = [];
    if (audioRef.current) {
      audioRef.current.pause();
    }
    if (gradeVideoRef.current) {
      gradeVideoRef.current.pause();
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {}
    }
    setIsLoadingVoice(false);
    setIsVoicePlaying(false);
    setIsCadenceRunning(false);
    setIsGradeVideoPlaying(false);
  }, []);

  // Cleanup when modal closes or unmounts
  useEffect(() => {
    if (!isOpen) {
      stopAllMedia();
    }
    return () => {
      stopAllMedia();
    };
  }, [isOpen, stopAllMedia]);

  // Escape key & fullscreen listener
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !document.fullscreenElement) {
        onClose();
      }
    };
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('fullscreenchange', onFsChange);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('fullscreenchange', onFsChange);
    };
  }, [isOpen, onClose]);

  const handleToggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement && stageContainerRef.current) {
        await stageContainerRef.current.requestFullscreen();
      } else if (document.fullscreenElement) {
        await document.exitFullscreen();
      }
    } catch {
      showToast?.('Trình duyệt không cho phép toàn màn hình trong khung xem thử này.');
    }
  };

  // Sync visual poses smoothly during detailed coaching playback
  const startPoseChoreography = useCallback((mode: DemoMode, startTimeMs: number) => {
    if (poseSyncTimerRef.current !== null) {
      window.clearInterval(poseSyncTimerRef.current);
    }
    const beatScheduleTeach = [
      { afterSec: 0, pose: 0 },
      { afterSec: 9.5, pose: 1 },
      { afterSec: 17.5, pose: 2 },
      { afterSec: 23.0, pose: 3 },
      { afterSec: 28.5, pose: 4 }
    ];
    poseSyncTimerRef.current = window.setInterval(() => {
      const elapsedSec = (Date.now() - startTimeMs) / 1000;
      if (mode === 'teach') {
        let nextPose = 0;
        for (const item of beatScheduleTeach) {
          if (elapsedSec >= item.afterSec) nextPose = item.pose;
        }
        setActivePoseIdx(nextPose);
      } else {
        // Cadence spoken mode: cycle through 2x8 beats cleanly
        if (elapsedSec < 3.5) {
          setActivePoseIdx(0);
          setCadenceStepIdx(0);
        } else {
          const step = Math.min(
            CADENCE_SEQUENCE.length - 1,
            1 + Math.floor((elapsedSec - 3.5) / 1.55)
          );
          setCadenceStepIdx(step);
          setActivePoseIdx(CADENCE_SEQUENCE[step].poseIdx);
        }
      }
    }, 180);
  }, []);

  const speakWithBrowserFallback = useCallback(
    (chapterId: string, mode: DemoMode, reqId: number): boolean => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
      const chapter = getIntroAudioChapter(chapterId);
      if (!chapter?.monologueText) return false;
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(chapter.monologueText);
        utter.lang = 'vi-VN';
        utter.rate = mode === 'cadence' ? 0.96 : 1.0;
        const voices = window.speechSynthesis.getVoices?.() || [];
        const viVoice = voices.find((v) => v.lang?.toLowerCase().startsWith('vi'));
        if (viVoice) utter.voice = viVoice;
        utter.onstart = () => {
          if (reqId !== reqSeqRef.current) return;
          setIsLoadingVoice(false);
          setIsVoicePlaying(true);
          startPoseChoreography(mode, Date.now());
        };
        utter.onend = () => {
          if (reqId !== reqSeqRef.current) return;
          if (poseSyncTimerRef.current !== null) {
            window.clearInterval(poseSyncTimerRef.current);
            poseSyncTimerRef.current = null;
          }
          setIsVoicePlaying(false);
          setActivePoseIdx(0);
        };
        utter.onerror = () => {
          if (reqId !== reqSeqRef.current) return;
          setIsLoadingVoice(false);
          setIsVoicePlaying(false);
        };
        setIsLoadingVoice(false);
        setIsVoicePlaying(true);
        startPoseChoreography(mode, Date.now());
        window.speechSynthesis.speak(utter);
        return true;
      } catch {
        return false;
      }
    },
    [startPoseChoreography]
  );

  const playVoiceLesson = useCallback(
    async (mode: DemoMode, targetVoice: IntroVoiceMode) => {
      stopAllMedia();
      setDemoMode(mode);
      setVoiceError(null);
      setActivePoseIdx(0);
      setCadenceStepIdx(0);

      const chapterId = mode === 'teach' ? 'demo-vuon-tho-teach-qh2' : 'demo-vuon-tho-cadence-qh2';
      const cacheKey = getClientTtsCacheKey(chapterId, targetVoice);
      const reqId = ++reqSeqRef.current;

      const audioCtx = ensureAudioContext();
      if (mode === 'cadence') {
        playPeWhistle(audioCtx);
      }

      const playBlobUrl = async (url: string) => {
        if (!audioRef.current) audioRef.current = new Audio();
        const audio = audioRef.current;
        audio.src = url;
        audio.onended = () => {
          if (reqId !== reqSeqRef.current) return;
          if (poseSyncTimerRef.current !== null) {
            window.clearInterval(poseSyncTimerRef.current);
            poseSyncTimerRef.current = null;
          }
          setIsVoicePlaying(false);
          setActivePoseIdx(0);
        };
        try {
          await audio.play();
          setIsVoicePlaying(true);
          startPoseChoreography(mode, Date.now());
        } catch {
          setIsVoicePlaying(false);
          setVoiceError('Âm thanh đã sẵn sàng — bấm lại nút Phát để bắt đầu.');
        }
      };

      // 1. Memory cache
      const memUrl = blobUrlCacheRef.current.get(cacheKey);
      if (memUrl) {
        await playBlobUrl(memUrl);
        return;
      }

      setIsLoadingVoice(true);

      // 2. IndexedDB cache
      const stored = await raceWithTimeout(
        getAppStateDB<CachedTtsPayload | null>(cacheKey, null),
        IDB_READ_TIMEOUT_MS,
        null
      );
      if (reqId !== reqSeqRef.current) return;

      if (stored?.audioBlob instanceof Blob && stored.audioBlob.size > 44) {
        const url = URL.createObjectURL(stored.audioBlob);
        blobUrlCacheRef.current.set(cacheKey, url);
        setIsLoadingVoice(false);
        await playBlobUrl(url);
        return;
      }
      if (stored?.audioBase64) {
        const url = base64ToBlobUrl(stored.audioBase64, stored.mimeType || 'audio/wav');
        blobUrlCacheRef.current.set(cacheKey, url);
        setIsLoadingVoice(false);
        await playBlobUrl(url);
        return;
      }

      // 2.5. Permanently saved static WAV on server (/audio/intro-tts/<key>.wav) — 0 API calls!
      const savedKeys = await fetchSavedTtsKeys();
      if (reqId !== reqSeqRef.current) return;

      const tryPlaySavedStaticFallback = async (
        fallbackChapterId: string,
        fallbackVoice: IntroVoiceMode,
        notice?: string
      ): Promise<boolean> => {
        const staticBlob = await tryFetchPermanentStaticWav(
          fallbackChapterId,
          fallbackVoice,
          savedKeys
        );
        if (reqId !== reqSeqRef.current) return true;
        if (!staticBlob || staticBlob.size <= 44) return false;
        const fbKey = getClientTtsCacheKey(fallbackChapterId, fallbackVoice);
        const url = URL.createObjectURL(staticBlob);
        blobUrlCacheRef.current.set(fbKey, url);
        setAppStateDB(fbKey, {
          audioBlob: staticBlob,
          mimeType: 'audio/wav',
          savedAt: Date.now()
        }).catch(() => {});
        setIsLoadingVoice(false);
        if (notice) setVoiceError(notice);
        await playBlobUrl(url);
        return true;
      };

      if (await tryPlaySavedStaticFallback(chapterId, targetVoice)) {
        return;
      }

      // 3. Stream live PCM (~0.7s TTFA)
      let canStream = false;
      if (audioCtx) {
        if (audioCtx.state === 'suspended') {
          await raceWithTimeout(
            audioCtx.resume().then(() => true).catch(() => false),
            AUDIO_CTX_RESUME_TIMEOUT_MS,
            false
          );
        }
        canStream = audioCtx.state === 'running';
      }
      if (reqId !== reqSeqRef.current) return;

      let shouldFallback = !canStream;

      const handleQuotaFallback = async (): Promise<boolean> => {
        // 1. Try another saved voice of the exact same chapter
        const altVoice = findSavedVoiceFallbackForChapter(chapterId, targetVoice, savedKeys);
        if (
          altVoice &&
          (await tryPlaySavedStaticFallback(
            chapterId,
            altVoice,
            'Hạn mức tạo giọng mới tạm hết — đang phát bản ghi âm AI đã lưu sẵn cho bài này.'
          ))
        ) {
          return true;
        }
        // 2. If teaching demo v2 hasn't been generated yet, fall back to saved v1 AI teaching voice
        if (
          chapterId === 'demo-vuon-tho-teach-qh2' &&
          (await tryPlaySavedStaticFallback(
            'demo-vuon-tho-teach',
            'male',
            'Hạn mức tạo giọng mới tạm hết — đang phát bản thuyết minh AI Thầy hướng dẫn đã lưu sẵn.'
          ))
        ) {
          return true;
        }
        // 3. Final fallback: browser Vietnamese TTS
        if (speakWithBrowserFallback(chapterId, mode, reqId)) {
          setVoiceError(
            'Hạn mức giọng AI miễn phí hôm nay đã hết (10 lượt/ngày) — đang phát tạm bằng giọng đọc tiếng Việt của trình duyệt.'
          );
          return true;
        }
        return false;
      };

      if (canStream && audioCtx) {
        const abortCtrl = new AbortController();
        fetchAbortRef.current = abortCtrl;
        let firstTimedOut = false;
        const firstTimer = window.setTimeout(() => {
          firstTimedOut = true;
          abortCtrl.abort();
        }, STREAM_FIRST_CHUNK_TIMEOUT_MS);

        try {
          const resp = await fetch('/api/tts/intro-stream', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ chapterId, voiceMode: targetVoice }),
            signal: abortCtrl.signal
          });
          if (reqId !== reqSeqRef.current) {
            window.clearTimeout(firstTimer);
            return;
          }

          if (!resp.ok) {
            window.clearTimeout(firstTimer);
            const errJson = await resp.json().catch(() => null);
            if (resp.status === 429) {
              if (await handleQuotaFallback()) {
                return;
              }
              throw new Error(errJson?.error || 'Hạn mức giọng đọc AI miễn phí tạm thời đã hết.');
            }
            if (resp.status === 503 || resp.status === 400) {
              throw new Error(errJson?.error || 'Không thể tạo giọng thầy hướng dẫn lúc này.');
            }
            shouldFallback = true;
          } else if (!resp.body) {
            window.clearTimeout(firstTimer);
            shouldFallback = true;
          } else {
            const sampleRate = Number(resp.headers.get('x-audio-sample-rate')) || STREAM_SAMPLE_RATE;
            const reader = resp.body.getReader();
            const collected: Uint8Array<ArrayBuffer>[] = [];
            let leftover: Uint8Array | null = null;
            let nextStart = 0;
            let started = false;
            let lastSrc: AudioBufferSourceNode | null = null;

            while (true) {
              let chunkTimer: number | null = null;
              if (started) {
                chunkTimer = window.setTimeout(() => abortCtrl.abort(), STREAM_CHUNK_READ_TIMEOUT_MS);
              }
              let readRes: ReadableStreamReadResult<Uint8Array>;
              try {
                readRes = await reader.read();
              } finally {
                if (chunkTimer !== null) window.clearTimeout(chunkTimer);
              }

              if (reqId !== reqSeqRef.current) {
                window.clearTimeout(firstTimer);
                reader.cancel().catch(() => {});
                return;
              }
              const { done, value } = readRes;
              if (done) break;
              if (!value || value.byteLength === 0) continue;

              window.clearTimeout(firstTimer);

              let merged: Uint8Array;
              if (leftover) {
                merged = new Uint8Array(leftover.byteLength + value.byteLength);
                merged.set(leftover, 0);
                merged.set(value, leftover.byteLength);
                leftover = null;
              } else {
                merged = value;
              }
              if (merged.byteLength % 2 === 1) {
                leftover = merged.slice(merged.byteLength - 1);
                merged = merged.subarray(0, merged.byteLength - 1);
              }
              if (merged.byteLength < 2) continue;

              const copy = new Uint8Array(new ArrayBuffer(merged.byteLength));
              copy.set(merged);
              collected.push(copy);

              const float32 = pcmInt16ToFloat32(copy);
              if (float32.length === 0) continue;

              const buf = audioCtx.createBuffer(1, float32.length, sampleRate);
              buf.copyToChannel(float32, 0);
              const src = audioCtx.createBufferSource();
              src.buffer = buf;
              src.connect(audioCtx.destination);

              const now = audioCtx.currentTime;
              if (!started) {
                started = true;
                nextStart = now + 0.04;
                setIsLoadingVoice(false);
                setIsVoicePlaying(true);
                startPoseChoreography(mode, Date.now());
              } else if (nextStart < now + 0.01) {
                nextStart = now + 0.01;
              }
              src.start(nextStart);
              nextStart += buf.duration;
              streamSourcesRef.current.push(src);
              lastSrc = src;
            }

            window.clearTimeout(firstTimer);
            if (reqId !== reqSeqRef.current) return;

            if (!started || collected.length === 0) {
              shouldFallback = true;
            } else {
              const wavBlob = buildWavBlobFromPcmChunks(collected, sampleRate, 1, 16);
              const cachedUrl = URL.createObjectURL(wavBlob);
              blobUrlCacheRef.current.set(cacheKey, cachedUrl);
              markServerTtsKeySaved(chapterId, targetVoice);
              setAppStateDB(cacheKey, {
                audioBlob: wavBlob,
                mimeType: 'audio/wav',
                savedAt: Date.now()
              }).catch(() => {});

              if (lastSrc) {
                lastSrc.onended = () => {
                  if (reqId !== reqSeqRef.current) return;
                  if (poseSyncTimerRef.current !== null) {
                    window.clearInterval(poseSyncTimerRef.current);
                    poseSyncTimerRef.current = null;
                  }
                  setIsVoicePlaying(false);
                  setActivePoseIdx(0);
                };
              }
              return;
            }
          }
        } catch (err: any) {
          window.clearTimeout(firstTimer);
          if (reqId !== reqSeqRef.current) return;
          if (firstTimedOut) {
            shouldFallback = true;
          } else if (err?.name === 'AbortError') {
            return;
          } else {
            setIsLoadingVoice(false);
            setVoiceError(err?.message || 'Không thể kết nối giọng đọc AI.');
            return;
          }
        }
      }

      if (!shouldFallback || reqId !== reqSeqRef.current) return;

      // 4. Binary WAV fallback
      const wavAbort = new AbortController();
      fetchAbortRef.current = wavAbort;
      const wavTimer = window.setTimeout(() => wavAbort.abort(), WAV_FALLBACK_TIMEOUT_MS);
      try {
        const resp = await fetch('/api/tts/intro', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'audio/wav' },
          body: JSON.stringify({ chapterId, voiceMode: targetVoice, format: 'wav' }),
          signal: wavAbort.signal
        });
        window.clearTimeout(wavTimer);
        if (reqId !== reqSeqRef.current) return;

        const ct = resp.headers.get('content-type') || '';
        if (resp.ok && ct.includes('audio/')) {
          const blob = await resp.blob();
          const url = URL.createObjectURL(blob);
          blobUrlCacheRef.current.set(cacheKey, url);
          markServerTtsKeySaved(chapterId, targetVoice);
          setAppStateDB(cacheKey, { audioBlob: blob, mimeType: 'audio/wav', savedAt: Date.now() }).catch(() => {});
          setIsLoadingVoice(false);
          await playBlobUrl(url);
          return;
        }
        const errJson = await resp.json().catch(() => ({}));
        if (resp.status === 429 && (await handleQuotaFallback())) {
          return;
        }
        throw new Error(errJson?.error || 'Không thể tạo giọng thầy hướng dẫn lúc này.');
      } catch (err: any) {
        window.clearTimeout(wavTimer);
        if (reqId !== reqSeqRef.current) return;
        setIsLoadingVoice(false);
        if (err?.name !== 'AbortError') {
          setVoiceError(err?.message || 'Không thể kết nối máy chủ giọng đọc AI.');
        }
      }
    },
    [ensureAudioContext, speakWithBrowserFallback, startPoseChoreography, stopAllMedia]
  );

  // Offline rhythmic drill with sports whistle + visual beat cadence (works 100% offline with 0 API calls!)
  const handleToggleOfflineCadence = () => {
    if (isCadenceRunning) {
      stopAllMedia();
      return;
    }
    stopAllMedia();
    setDemoMode('cadence');
    setVoiceError(null);
    const ctx = ensureAudioContext();
    playPeWhistle(ctx);

    let step = 0;
    setCadenceStepIdx(0);
    setActivePoseIdx(0);
    setIsCadenceRunning(true);

    const intervalMs = cadenceSpeed === 'slow' ? 2100 : cadenceSpeed === 'fast' ? 1200 : 1600;
    cadenceTimerRef.current = window.setInterval(() => {
      step += 1;
      if (step >= CADENCE_SEQUENCE.length) {
        if (cadenceTimerRef.current !== null) {
          window.clearInterval(cadenceTimerRef.current);
          cadenceTimerRef.current = null;
        }
        playPeWhistle(ctx);
        setIsCadenceRunning(false);
        setActivePoseIdx(0);
        return;
      }
      const next = CADENCE_SEQUENCE[step];
      setCadenceStepIdx(step);
      setActivePoseIdx(next.poseIdx);
      playMetronomeTick(ctx, next.beat === 1 || next.beat === 5);
    }, intervalMs);
  };

  const handleSelectManualPose = (idx: number) => {
    stopAllMedia();
    setActivePoseIdx(idx);
  };

  const addTeamPoint = (teamIdx: number) => {
    setTeamScores((prev) => prev.map((v, i) => (i === teamIdx ? v + 1 : v)));
  };

  const resetAll = () => {
    stopAllMedia();
    setActivePoseIdx(0);
    setCadenceStepIdx(0);
    setVoiceError(null);
  };

  // Load locally saved teacher motion video (offline IndexedDB)
  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    (async () => {
      try {
        const saved = await getAppStateDB<{ blob: Blob; name?: string } | null>(
          'pe_rainy_demo_custom_video_v1',
          null
        );
        if (!cancelled && saved && saved.blob instanceof Blob) {
          const url = URL.createObjectURL(saved.blob);
          if (customVideoUrlRef.current) {
            try {
              URL.revokeObjectURL(customVideoUrlRef.current);
            } catch {}
          }
          customVideoUrlRef.current = url;
          setCustomVideoUrl(url);
          setCustomVideoName(typeof saved.name === 'string' ? saved.name : 'Video cử động của thầy');
        }
      } catch {
        // ignore IDB read error
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  useEffect(() => {
    return () => {
      if (customVideoUrlRef.current) {
        try {
          URL.revokeObjectURL(customVideoUrlRef.current);
        } catch {}
        customVideoUrlRef.current = null;
      }
    };
  }, []);

  const handleUploadCustomVideo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('video/')) {
      showToast?.('Vui lòng chọn tệp video (.mp4, .webm hoặc .mov).');
      return;
    }
    try {
      const url = URL.createObjectURL(file);
      if (customVideoUrlRef.current) {
        try {
          URL.revokeObjectURL(customVideoUrlRef.current);
        } catch {}
      }
      customVideoUrlRef.current = url;
      setCustomVideoUrl(url);
      setCustomVideoName(file.name);
      setStageMode('video');
      stopAllMedia();
      await setAppStateDB('pe_rainy_demo_custom_video_v1', {
        blob: file,
        name: file.name,
        updatedAt: Date.now()
      });
      showToast?.('Đã nạp & lưu offline video cử động của thầy vào màn hình chiếu lớp học!');
    } catch {
      showToast?.('Đã nạp video vào trình phát tạm thời.');
    }
  };

  const handleClearCustomVideo = async () => {
    if (customVideoUrlRef.current) {
      try {
        URL.revokeObjectURL(customVideoUrlRef.current);
      } catch {}
      customVideoUrlRef.current = null;
    }
    setCustomVideoUrl(null);
    setCustomVideoName('');
    setStageMode('poses');
    try {
      await setAppStateDB('pe_rainy_demo_custom_video_v1', null);
    } catch {}
    showToast?.('Đã chuyển về chế độ 4 nhịp ảnh.');
  };

  const handleDownloadAllPoses = () => {
    const uniqueKeys: DemoPoseKey[] = ['ready', 'beat1', 'beat2', 'beat3'];
    uniqueKeys.forEach((k, idx) => {
      window.setTimeout(() => {
        const a = document.createElement('a');
        a.href = activeAvatarImages[k];
        a.download = `thay_quoc_hung_vuon_tho_${idx + 1}_${k}.jpg`;
        document.body.appendChild(a);
        a.click();
        a.remove();
      }, idx * 240);
    });
    showToast?.('Đang tải xuống đủ 4 ảnh nhịp chuẩn (TTCB, Nhịp 1, 2, 3) của Thầy Quốc Hưng.');
  };

  const activeFlowSpec = VUON_THO_SGK_SPECS[flowSgkGrade];
  const activeFlowHalfSpec = activeFlowSpec.halves[flowSgkHalf];

  const handleDownloadReadyFrame = () => {
    const a = document.createElement('a');
    a.href = activeAvatarImages.ready;
    a.download = `thay_quoc_hung_TTCB_start_frame_${flowSgkGrade}.jpg`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    showToast?.('Đã tải ảnh gốc TTCB (Đứng nghiêm) — dùng làm First Frame (Start Frame) trong Google Flow.');
  };

  const handleCopyFlowPrompt = async () => {
    const promptText = activeFlowHalfSpec.veo3Prompt;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(promptText);
      } else {
        const ta = document.createElement('textarea');
        ta.value = promptText;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }
      setCopiedFlowPrompt(true);
      window.setTimeout(() => setCopiedFlowPrompt(false), 2600);
      showToast?.(
        `Đã copy Prompt chuẩn ${activeFlowSpec.label} (${activeFlowHalfSpec.shortLabel})! Nạp duy nhất ảnh TTCB làm First Frame trong Google Flow rồi dán.`
      );
    } catch {
      showToast?.('Không copy tự động được. Vui lòng thử lại.');
    }
  };

  const handleExportMotionVideo = async () => {
    if (isExportingVideo) return;
    if (typeof window === 'undefined' || typeof MediaRecorder === 'undefined') {
      showToast?.('Trình duyệt hiện tại chưa hỗ trợ xuất video WebM.');
      return;
    }
    stopAllMedia();
    setIsExportingVideo(true);
    setExportVideoProgress(4);

    try {
      // Preload all 5 pose bitmaps cleanly
      const loadedImgs = await Promise.all(
        VUON_THO_POSES.map(
          (pose) =>
            new Promise<HTMLImageElement>((resolve, reject) => {
              const img = new Image();
              img.crossOrigin = 'anonymous';
              img.onload = () => resolve(img);
              img.onerror = () => reject(new Error(`Không tải được ảnh ${pose.shortLabel}`));
              img.src = activeAvatarImages[pose.key];
            })
        )
      );

      const canvas = document.createElement('canvas');
      canvas.width = 1280;
      canvas.height = 720;
      const ctx2d = canvas.getContext('2d');
      if (!ctx2d) throw new Error('Không khởi tạo được bộ dựng khung hình video.');

      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const exportAudioCtx = AudioCtx ? new AudioCtx() : null;
      const audioDest = exportAudioCtx ? exportAudioCtx.createMediaStreamDestination() : null;
      if (exportAudioCtx && exportAudioCtx.state === 'suspended') {
        await exportAudioCtx.resume().catch(() => {});
      }

      // Attempt to attach Thầy Quốc Hưng's real AI cadence voice (cached in IDB or fetched via free TTS endpoint)
      let voiceBuffer: AudioBuffer | null = null;
      if (exportAudioCtx) {
        try {
          const cacheKey = getClientTtsCacheKey('demo-vuon-tho-cadence-qh2', voiceMode);
          const stored = await raceWithTimeout(
            getAppStateDB<CachedTtsPayload | null>(cacheKey, null),
            IDB_READ_TIMEOUT_MS,
            null
          );

          let rawArrayBuf: ArrayBuffer | null = null;
          if (stored?.audioBlob instanceof Blob && stored.audioBlob.size > 44) {
            rawArrayBuf = await stored.audioBlob.arrayBuffer();
          } else {
            const savedKeys = await fetchSavedTtsKeys();
            let staticBlob = await tryFetchPermanentStaticWav(
              'demo-vuon-tho-cadence-qh2',
              voiceMode,
              savedKeys
            );
            if (!staticBlob && voiceMode !== 'male') {
              staticBlob = await tryFetchPermanentStaticWav(
                'demo-vuon-tho-cadence-qh2',
                'male',
                savedKeys
              );
            }
            if (staticBlob && staticBlob.size > 44) {
              rawArrayBuf = await staticBlob.arrayBuffer();
              setAppStateDB(cacheKey, {
                audioBlob: staticBlob,
                mimeType: 'audio/wav',
                savedAt: Date.now()
              } satisfies CachedTtsPayload).catch(() => {});
            } else if (typeof navigator === 'undefined' || navigator.onLine !== false) {
              const resp = await raceWithTimeout(
                fetch('/api/tts/intro', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ chapterId: 'demo-vuon-tho-cadence-qh2', voiceMode })
                }),
                12000,
                null
              );
              if (resp && resp.ok) {
                const data = await resp.json().catch(() => null);
                if (data?.audioBase64) {
                  const binStr = atob(data.audioBase64);
                  const rawBytes = new Uint8Array(binStr.length);
                  for (let i = 0; i < binStr.length; i += 1) {
                    rawBytes[i] = binStr.charCodeAt(i);
                  }
                  const blob = new Blob([rawBytes], { type: data.mimeType || 'audio/wav' });
                  rawArrayBuf = rawBytes.buffer.slice(0);
                  setAppStateDB(cacheKey, {
                    audioBlob: blob,
                    mimeType: data.mimeType || 'audio/wav',
                    savedAt: Date.now()
                  } satisfies CachedTtsPayload).catch(() => {});
                }
              }
            }
          }

          if (rawArrayBuf) {
            voiceBuffer = await exportAudioCtx.decodeAudioData(rawArrayBuf);
          }
        } catch {
          voiceBuffer = null;
        }
      }

      const scheduleSound = (type: 'whistle' | 'accent' | 'tick') => {
        if (!exportAudioCtx || !audioDest) return;
        const now = exportAudioCtx.currentTime;
        const osc = exportAudioCtx.createOscillator();
        const gain = exportAudioCtx.createGain();
        if (type === 'whistle') {
          const lfo = exportAudioCtx.createOscillator();
          const lfoGain = exportAudioCtx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(2850, now);
          lfo.frequency.setValueAtTime(36, now);
          lfoGain.gain.setValueAtTime(110, now);
          lfo.connect(lfoGain);
          lfoGain.connect(osc.frequency);
          gain.gain.setValueAtTime(0.001, now);
          gain.gain.linearRampToValueAtTime(0.11, now + 0.03);
          gain.gain.setValueAtTime(0.09, now + 0.22);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
          osc.connect(gain);
          gain.connect(audioDest);
          osc.start(now);
          lfo.start(now);
          osc.stop(now + 0.34);
          lfo.stop(now + 0.34);
        } else {
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(type === 'accent' ? 980 : 700, now);
          const vol = voiceBuffer ? (type === 'accent' ? 0.045 : 0.025) : type === 'accent' ? 0.14 : 0.08;
          gain.gain.setValueAtTime(0.001, now);
          gain.gain.linearRampToValueAtTime(vol, now + 0.01);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
          osc.connect(gain);
          gain.connect(audioDest);
          osc.start(now);
          osc.stop(now + 0.1);
        }
      };

      const canvasStream = canvas.captureStream(30);
      const tracks: MediaStreamTrack[] = [...canvasStream.getVideoTracks()];
      if (audioDest) {
        tracks.push(...audioDest.stream.getAudioTracks());
      }
      const combinedStream = new MediaStream(tracks);
      const mimeCandidate = MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
        ? 'video/webm;codecs=vp9,opus'
        : MediaRecorder.isTypeSupported('video/webm;codecs=vp8,opus')
        ? 'video/webm;codecs=vp8,opus'
        : 'video/webm';

      const recorder = new MediaRecorder(combinedStream, {
        mimeType: mimeCandidate,
        videoBitsPerSecond: 3_600_000
      });
      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunks.push(ev.data);
      };

      const recordingDone = new Promise<Blob>((resolve) => {
        recorder.onstop = () => resolve(new Blob(chunks, { type: mimeCandidate }));
      });

      const totalSteps = CADENCE_SEQUENCE.length;
      const defaultStepMs = cadenceSpeed === 'slow' ? 1650 : cadenceSpeed === 'fast' ? 1050 : 1350;
      const voiceDurationMs = voiceBuffer ? Math.round(voiceBuffer.duration * 1000) : 0;
      const totalDurationMs =
        voiceDurationMs > 8000 ? voiceDurationMs + 700 : totalSteps * defaultStepMs + 600;
      const stepMs = (totalDurationMs - 500) / totalSteps;
      const transitionMs = Math.min(420, stepMs * 0.36);

      const drawFrame = (
        prevImg: HTMLImageElement,
        currImg: HTMLImageElement,
        alpha: number,
        beatTitle: string,
        breathCue: string,
        breathType: 'inhale' | 'exhale' | 'neutral',
        command: string,
        stepRatio: number,
        activeRound: number,
        activeBeat: number
      ) => {
        ctx2d.clearRect(0, 0, 1280, 720);

        // Smooth biomechanical breathing motion curve (gentle upward lift on inhale, settle on exhale)
        const wave = Math.sin(stepRatio * Math.PI);
        const zoom =
          breathType === 'inhale'
            ? 1 + wave * 0.016
            : breathType === 'exhale'
            ? 1.008 - wave * 0.008
            : 1 + wave * 0.004;
        const shiftY = breathType === 'inhale' ? -wave * 6 : breathType === 'exhale' ? wave * 4 : 0;

        const drawCover = (img: HTMLImageElement, opacity: number, scale: number, dy: number) => {
          ctx2d.save();
          ctx2d.globalAlpha = opacity;
          const w = 1280 * scale;
          const h = 720 * scale;
          const x = (1280 - w) / 2;
          const y = (720 - h) / 2 + dy;
          ctx2d.drawImage(img, x, y, w, h);
          ctx2d.restore();
        };

        drawCover(prevImg, 1, 1, 0);
        if (alpha > 0.01) {
          drawCover(currImg, alpha, zoom, shiftY);
        }

        // Top-left Teacher + Beat HUD
        ctx2d.fillStyle = 'rgba(2, 6, 23, 0.8)';
        ctx2d.beginPath();
        ctx2d.roundRect(24, 24, 276, 76, 14);
        ctx2d.fill();
        ctx2d.fillStyle = '#93c5fd';
        ctx2d.font = '700 14px system-ui, sans-serif';
        ctx2d.fillText('THẦY QUỐC HƯNG · VƯƠN THỞ', 42, 49);
        ctx2d.fillStyle = '#ffffff';
        ctx2d.font = '800 26px system-ui, sans-serif';
        ctx2d.fillText(beatTitle, 42, 84);

        // Top-right Breath cue HUD + animated breathing pulse ring
        ctx2d.fillStyle = 'rgba(2, 6, 23, 0.8)';
        ctx2d.beginPath();
        ctx2d.roundRect(920, 24, 336, 76, 14);
        ctx2d.fill();

        const ringRadius = breathType === 'inhale' ? 12 + wave * 9 : breathType === 'exhale' ? 20 - wave * 8 : 14;
        ctx2d.beginPath();
        ctx2d.arc(956, 62, ringRadius, 0, Math.PI * 2);
        ctx2d.fillStyle =
          breathType === 'inhale'
            ? 'rgba(56, 189, 248, 0.28)'
            : breathType === 'exhale'
            ? 'rgba(251, 191, 36, 0.28)'
            : 'rgba(148, 163, 184, 0.25)';
        ctx2d.fill();
        ctx2d.lineWidth = 3;
        ctx2d.strokeStyle =
          breathType === 'inhale' ? '#38bdf8' : breathType === 'exhale' ? '#fbbf24' : '#cbd5e1';
        ctx2d.stroke();

        ctx2d.fillStyle = breathType === 'inhale' ? '#7dd3fc' : breathType === 'exhale' ? '#fde68a' : '#cbd5e1';
        ctx2d.font = '700 14px system-ui, sans-serif';
        ctx2d.fillText(activeRound > 0 ? `Lần ${activeRound} / 2 · Nhịp thở` : 'Chuẩn bị nhịp thở', 990, 49);
        ctx2d.fillStyle = '#ffffff';
        ctx2d.font = '700 18px system-ui, sans-serif';
        ctx2d.fillText(breathCue, 990, 81);

        // Bottom gradient scrim + 8-beat timeline bar + live command
        const grad = ctx2d.createLinearGradient(0, 560, 0, 720);
        grad.addColorStop(0, 'rgba(2, 6, 23, 0)');
        grad.addColorStop(1, 'rgba(2, 6, 23, 0.94)');
        ctx2d.fillStyle = grad;
        ctx2d.fillRect(0, 560, 1280, 160);

        // 8-beat visual tracker pills
        const barStartX = 32;
        const barY = 626;
        const segW = 144;
        const segGap = 9;
        for (let b = 1; b <= 8; b += 1) {
          const sx = barStartX + (b - 1) * (segW + segGap);
          const isCurrent = activeBeat === b;
          const isPassed = activeBeat > b;
          ctx2d.fillStyle = isCurrent
            ? '#2563eb'
            : isPassed
            ? 'rgba(16, 185, 129, 0.72)'
            : 'rgba(148, 163, 184, 0.28)';
          ctx2d.beginPath();
          ctx2d.roundRect(sx, barY, segW, 12, 6);
          ctx2d.fill();
        }

        ctx2d.fillStyle = '#ffffff';
        ctx2d.font = '700 22px system-ui, sans-serif';
        ctx2d.fillText(command, 32, 686, 1216);
      };

      recorder.start(200);
      scheduleSound('whistle');

      // Mix Thầy Quốc Hưng's real AI cadence audio track into the video recording
      if (voiceBuffer && exportAudioCtx && audioDest) {
        const vSrc = exportAudioCtx.createBufferSource();
        vSrc.buffer = voiceBuffer;
        vSrc.connect(audioDest);
        vSrc.start(exportAudioCtx.currentTime + 0.35);
      }

      const startTime = performance.now();
      let lastSoundStep = 0;

      await new Promise<void>((resolve) => {
        const tick = (now: number) => {
          const elapsed = now - startTime;
          if (elapsed >= totalDurationMs) {
            scheduleSound('whistle');
            resolve();
            return;
          }
          const stepIdx = Math.min(totalSteps - 1, Math.floor(elapsed / stepMs));
          const stepLocalMs = elapsed - stepIdx * stepMs;
          const stepRatio = Math.max(0, Math.min(1, stepLocalMs / stepMs));
          const prevIdx = Math.max(0, stepIdx - 1);
          const currItem = CADENCE_SEQUENCE[stepIdx];
          const prevItem = CADENCE_SEQUENCE[prevIdx];
          const currPose = VUON_THO_POSES[currItem.poseIdx];

          if (stepIdx > lastSoundStep) {
            lastSoundStep = stepIdx;
            scheduleSound(currItem.beat === 1 || currItem.beat === 5 ? 'accent' : 'tick');
          }

          const alpha = stepIdx === 0 ? 1 : Math.min(1, stepLocalMs / transitionMs);
          const smoothAlpha = alpha * alpha * (3 - 2 * alpha);

          drawFrame(
            loadedImgs[prevItem.poseIdx],
            loadedImgs[currItem.poseIdx],
            smoothAlpha,
            currItem.round === 0 ? 'Chuẩn bị!' : `Nhịp ${currItem.countText}`,
            currPose.breathCue,
            currPose.breathType,
            currPose.command,
            stepRatio,
            currItem.round,
            currItem.beat
          );

          setExportVideoProgress(Math.min(98, Math.round((elapsed / totalDurationMs) * 100)));
          requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });

      recorder.stop();
      const videoBlob = await recordingDone;
      if (exportAudioCtx) {
        exportAudioCtx.close().catch(() => {});
      }

      // Preview inside player AND trigger automatic download
      const videoUrl = URL.createObjectURL(videoBlob);
      if (customVideoUrlRef.current) {
        try {
          URL.revokeObjectURL(customVideoUrlRef.current);
        } catch {}
      }
      customVideoUrlRef.current = videoUrl;
      setCustomVideoUrl(videoUrl);
      setCustomVideoName('gdtc_vuon_tho_2x8_thay_quoc_hung.webm');
      setStageMode('video');

      const a = document.createElement('a');
      a.href = videoUrl;
      a.download = 'gdtc_vuon_tho_2x8_thay_quoc_hung.webm';
      document.body.appendChild(a);
      a.click();
      a.remove();

      try {
        await setAppStateDB('pe_rainy_demo_custom_video_v1', {
          blob: videoBlob,
          name: 'gdtc_vuon_tho_2x8_thay_quoc_hung.webm',
          updatedAt: Date.now()
        });
      } catch {}

      setExportVideoProgress(100);
      showToast?.(
        voiceBuffer
          ? 'Đã tạo xong Video HD liền mạch kèm giọng Thầy Quốc Hưng hô 2×8 nhịp!'
          : 'Đã tạo xong Video HD liền mạch 2×8 nhịp kèm tiếng còi chuẩn!'
      );
    } catch (err: any) {
      showToast?.(err?.message || 'Không thể xuất video trên trình duyệt này.');
    } finally {
      setIsExportingVideo(false);
    }
  };

  const handleSelectGradeVideo = (nextGrade: VirtualTeacherGradeId) => {
    if (nextGrade === selectedGrade && modalView === 'gradeVideos') return;
    stopAllMedia();
    setSelectedGrade(nextGrade);
    setGradeVideoTime(0);
    setLoopChapterIdx(null);
    setModalView('gradeVideos');
  };

  const handleJumpToGradeChapter = (chapterIdx: number) => {
    const ch = activeGradeVideo.chapters[chapterIdx];
    if (!ch) return;
    const vid = gradeVideoRef.current;
    if (vid) {
      vid.currentTime = ch.startSec;
      vid.playbackRate = gradeVideoRate;
      vid.play().catch(() => {});
    }
    setGradeVideoTime(ch.startSec);
    if (loopChapterIdx !== null) {
      setLoopChapterIdx(chapterIdx);
    }
  };

  const handleToggleGradeVideoPlay = () => {
    const vid = gradeVideoRef.current;
    if (!vid) return;
    if (vid.paused) {
      vid.playbackRate = gradeVideoRate;
      vid.play().catch(() => {});
    } else {
      vid.pause();
    }
  };

  const handleToggleLoopActiveChapter = () => {
    if (loopChapterIdx !== null) {
      setLoopChapterIdx(null);
      showToast?.('Đã tắt chế độ lặp riêng 1 động tác — video phát liên tục trọn bài.');
      return;
    }
    setLoopChapterIdx(activeGradeChapterIdx);
    const ch = activeGradeVideo.chapters[activeGradeChapterIdx];
    if (ch && gradeVideoRef.current) {
      if (
        gradeVideoRef.current.currentTime < ch.startSec ||
        gradeVideoRef.current.currentTime >= ch.endSec
      ) {
        gradeVideoRef.current.currentTime = ch.startSec;
      }
      gradeVideoRef.current.playbackRate = gradeVideoRate;
      gradeVideoRef.current.play().catch(() => {});
    }
    showToast?.(`Đang bật lặp liên tục ${ch?.name || 'động tác hiện tại'} để học sinh tập theo.`);
  };

  const handleGradeVideoTimeUpdate = () => {
    const vid = gradeVideoRef.current;
    if (!vid) return;
    const t = vid.currentTime || 0;
    if (loopChapterIdx !== null) {
      const ch = activeGradeVideo.chapters[loopChapterIdx];
      if (ch && t >= ch.endSec - 0.15) {
        vid.currentTime = ch.startSec;
        setGradeVideoTime(ch.startSec);
        return;
      }
    }
    setGradeVideoTime(t);
  };

  const handleDownloadActiveGradeVideo = () => {
    showToast?.('Video chỉ hỗ trợ xem & chiếu trực tiếp trên ứng dụng (đã khóa tải file .MP4).');
  };

  const paceLabel = useMemo(
    () => (cadenceSpeed === 'slow' ? 'Chậm (Khối 1–2)' : cadenceSpeed === 'fast' ? 'Nhanh (Khối 4–5)' : 'Chuẩn (1.0x)'),
    [cadenceSpeed]
  );

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[90] bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 no-print"
      onClick={onClose}
    >
      <div
        ref={stageContainerRef}
        className="w-full max-w-6xl bg-slate-950 text-slate-100 rounded-2xl border border-slate-800 shadow-2xl overflow-hidden max-h-[95vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top TV Header Bar */}
        <div className="px-4 sm:px-6 py-3 bg-slate-900 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
              {modalView === 'gradeVideos' ? (
                <GraduationCap className="w-5 h-5" />
              ) : (
                <CloudRain className="w-5 h-5" />
              )}
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-white truncate">
                {modalView === 'gradeVideos'
                  ? `GV Ảo GDTC 5 Khối — ${activeGradeVideo.title}`
                  : 'Thầy Quốc Hưng — Hướng Dẫn GDTC Trong Lớp Khi Trời Mưa'}
              </h2>
              <p className="text-xs text-slate-400 truncate">
                {modalView === 'gradeVideos'
                  ? `${activeGradeVideo.gradeLabel} · ${activeGradeVideo.movementCount} động tác (${activeGradeVideo.equipment}) · Chiếu trực tiếp lên Tivi lớp học`
                  : 'Động tác Vươn thở (Khối 1–5) · Tập an toàn cạnh bàn học · Chiếu trực tiếp lên Tivi lớp'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            {/* Switch between 5-Grade Exercise Videos & Interactive Vươn Thở Demo */}
            <div className="inline-flex items-center bg-slate-950 border border-slate-800 rounded-lg p-0.5">
              <button
                type="button"
                onClick={() => {
                  stopAllMedia();
                  setModalView('gradeVideos');
                }}
                className={`px-2.5 py-1.5 rounded-md text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                  modalView === 'gradeVideos'
                    ? 'bg-blue-600 text-white shadow-2xs'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Video className="w-3.5 h-3.5" />
                <span>Video Bài TD 5 Khối</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  stopAllMedia();
                  setModalView('vuonThoDemo');
                }}
                className={`px-2.5 py-1.5 rounded-md text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                  modalView === 'vuonThoDemo'
                    ? 'bg-sky-600 text-white shadow-2xs'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <CloudRain className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">GV Người Thật (Vươn thở)</span>
                <span className="sm:hidden">Vươn thở</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleToggleFullscreen}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
              title="Phóng toàn màn hình chiếu Tivi lớp học"
            >
              {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{isFullscreen ? 'Thu nhỏ' : 'Chiếu Tivi toàn màn hình'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg bg-slate-800 hover:bg-rose-600 text-slate-200 hover:text-white transition cursor-pointer"
              aria-label="Đóng GV Ảo"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 5-Grade Quick Switcher Strip (Visible in 5-Grade Videos Mode) */}
        {modalView === 'gradeVideos' && (
          <div className="px-4 sm:px-6 py-2.5 bg-slate-900/70 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 shrink-0">
            <div className="flex flex-wrap items-center gap-1.5">
              {VIRTUAL_TEACHER_GRADE_LIST.map((gv) => {
                const isSelected = gv.grade === selectedGrade;
                return (
                  <button
                    key={gv.grade}
                    type="button"
                    onClick={() => handleSelectGradeVideo(gv.grade)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition flex items-center gap-1.5 cursor-pointer ${
                      isSelected
                        ? 'bg-blue-600 text-white border-blue-500 shadow-sm'
                        : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-600 hover:text-white'
                    }`}
                  >
                    <span>{gv.shortLabel}</span>
                    <span
                      className={`text-[10.5px] font-semibold px-1.5 py-0.5 rounded-md ${
                        isSelected
                          ? 'bg-white/15 text-blue-50'
                          : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {gv.movementCount} ĐT{gv.equipment !== 'Tay không' ? ` · ${gv.equipment}` : ''}
                    </span>
                  </button>
                );
              })}
            </div>
            <span className="text-[11px] font-semibold text-slate-400 hidden md:inline">
              Lưu sẵn offline trong ứng dụng · Đầy đủ 5 khối tiểu học (Lớp 1 – Lớp 5)
            </span>
          </div>
        )}

        {/* Main Split Classroom TV Stage */}
        {modalView === 'gradeVideos' ? (
          <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 gap-5 p-4 sm:p-6">
            {/* LEFT: Dedicated Portrait Classroom TV Video Stage */}
            <div className="lg:col-span-7 flex flex-col gap-3">
              <div className="relative w-full h-[430px] sm:h-[520px] rounded-2xl overflow-hidden bg-slate-900 border border-slate-800 shadow-lg flex items-center justify-center">
                <video
                  ref={gradeVideoRef}
                  key={activeGradeVideo.videoUrl}
                  src={activeGradeVideo.videoUrl}
                  controls
                  controlsList="nodownload noremoteplayback"
                  disablePictureInPicture
                  draggable={false}
                  onContextMenu={(e) => e.preventDefault()}
                  playsInline
                  preload="metadata"
                  onTimeUpdate={handleGradeVideoTimeUpdate}
                  onPlay={() => setIsGradeVideoPlaying(true)}
                  onPause={() => setIsGradeVideoPlaying(false)}
                  onEnded={() => setIsGradeVideoPlaying(false)}
                  onLoadedMetadata={() => {
                    if (gradeVideoRef.current) {
                      gradeVideoRef.current.playbackRate = gradeVideoRate;
                    }
                  }}
                  className="h-full w-auto max-w-full object-contain bg-black select-none"
                />

                {/* Top-left Active Grade & Movement Overlay */}
                <div className="pointer-events-none absolute top-3 left-3 z-20 bg-slate-950/85 backdrop-blur-xs border border-white/15 rounded-xl px-3 py-2 max-w-[68%]">
                  <div className="text-[10.5px] font-bold text-sky-300 uppercase tracking-wide">
                    {activeGradeVideo.gradeLabel} · {activeGradeVideo.equipment}
                  </div>
                  <div className="text-xs sm:text-sm font-extrabold text-white leading-snug truncate">
                    {activeGradeChapter.index}. {activeGradeChapter.name}
                  </div>
                </div>

                {/* Top-right Loop Badge (only when single-movement loop is enabled) */}
                {loopChapterIdx !== null && (
                  <div className="pointer-events-none absolute top-3 right-3 z-20 bg-emerald-600/95 border border-emerald-400/50 rounded-xl px-3 py-1.5 text-[11px] font-bold text-white flex items-center gap-1.5 shadow-sm">
                    <Repeat className="w-3.5 h-3.5" />
                    <span>Đang lặp riêng ĐT {loopChapterIdx + 1}</span>
                  </div>
                )}
              </div>

              {/* Playback Transport, Single-Movement Loop, Speed & Download Controls */}
              <div className="bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleToggleGradeVideoPlay}
                    className="px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
                  >
                    {isGradeVideoPlaying ? (
                      <>
                        <Pause className="w-3.5 h-3.5" />
                        <span>Tạm dừng</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5" />
                        <span>Phát video {activeGradeVideo.shortLabel}</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleToggleLoopActiveChapter}
                    className={`px-3 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 border transition cursor-pointer ${
                      loopChapterIdx !== null
                        ? 'bg-emerald-600 text-white border-emerald-500'
                        : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
                    }`}
                    title="Lặp liên tục chỉ riêng động tác đang chọn để học sinh tập thuần thục"
                  >
                    <Repeat className="w-3.5 h-3.5" />
                    <span>
                      {loopChapterIdx !== null
                        ? `Đang lặp ĐT ${loopChapterIdx + 1}`
                        : 'Lặp riêng động tác này'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setLoopChapterIdx(null);
                      if (gradeVideoRef.current) {
                        gradeVideoRef.current.currentTime = 0;
                        gradeVideoRef.current.play().catch(() => {});
                      }
                      setGradeVideoTime(0);
                    }}
                    className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition cursor-pointer"
                    title="Phát lại từ đầu bài thể dục"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex items-center bg-slate-950 border border-slate-800 rounded-lg p-0.5 tabular-nums">
                    {[
                      { rate: 0.75, label: '0.75x Chậm' },
                      { rate: 1.0, label: '1.0x' },
                      { rate: 1.15, label: '1.15x' }
                    ].map((sp) => (
                      <button
                        key={sp.rate}
                        type="button"
                        onClick={() => setGradeVideoRate(sp.rate)}
                        className={`px-2 py-1 rounded-md text-[11px] font-bold transition cursor-pointer ${
                          gradeVideoRate === sp.rate
                            ? 'bg-blue-600 text-white'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {sp.label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={handleDownloadActiveGradeVideo}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-900 text-slate-400 border border-slate-800 text-xs font-semibold flex items-center gap-1.5 cursor-not-allowed"
                    title="Đã khóa tải video — chỉ xem & chiếu trực tiếp trên ứng dụng"
                  >
                    <Lock className="w-3.5 h-3.5 text-amber-400" />
                    <span>Đã khóa tải</span>
                  </button>
                </div>
              </div>
            </div>

            {/* RIGHT: Movement Chapters Navigator + Classroom Team Scoreboard */}
            <div className="lg:col-span-5 flex flex-col justify-between gap-4">
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm sm:text-base font-bold text-white">
                      Mục lục {activeGradeVideo.movementCount} động tác — {activeGradeVideo.gradeLabel}
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Bấm trực tiếp vào từng động tác để nhảy đúng đoạn thị phạm trên video
                    </p>
                  </div>
                  <span className="text-[11px] font-bold text-sky-300 bg-sky-950/70 border border-sky-800/70 px-2 py-1 rounded-lg tabular-nums shrink-0">
                    {activeGradeVideo.durationLabel}
                  </span>
                </div>

                <div className="space-y-1.5 max-h-[340px] overflow-y-auto pr-1">
                  {activeGradeVideo.chapters.map((ch, idx) => {
                    const isActive = idx === activeGradeChapterIdx;
                    const isLooped = loopChapterIdx === idx;
                    return (
                      <button
                        key={ch.index}
                        type="button"
                        onClick={() => handleJumpToGradeChapter(idx)}
                        className={`w-full text-left px-3 py-2.5 rounded-xl border transition flex items-start justify-between gap-2.5 cursor-pointer ${
                          isActive
                            ? 'bg-blue-600/20 border-blue-500/80 text-white'
                            : 'bg-slate-950/70 hover:bg-slate-800/80 border-slate-800/90 text-slate-300'
                        }`}
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          <span
                            className={`w-6 h-6 rounded-lg text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5 tabular-nums ${
                              isActive
                                ? 'bg-blue-600 text-white'
                                : 'bg-slate-800 text-slate-300'
                            }`}
                          >
                            {ch.index}
                          </span>
                          <div className="min-w-0">
                            <div className="text-xs sm:text-[13px] font-bold leading-snug flex items-center gap-1.5 flex-wrap">
                              <span>{ch.name}</span>
                              {isLooped && (
                                <span className="text-[10px] font-bold text-emerald-300 bg-emerald-950 border border-emerald-700/70 px-1.5 py-0.5 rounded">
                                  Đang lặp
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-slate-400 leading-snug mt-0.5">
                              {ch.cue}
                            </p>
                          </div>
                        </div>
                        <span className="text-[11px] font-semibold text-slate-400 tabular-nums shrink-0 mt-0.5">
                          {formatAudioSeconds(ch.startSec)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Classroom Team Scoreboard */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-200">
                    <Trophy className="w-4 h-4 text-amber-400" />
                    <span>Chấm điểm thi đua tập đều trong lớp</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTeamScores([0, 0, 0, 0])}
                    className="text-[11px] text-slate-400 hover:text-white transition cursor-pointer"
                  >
                    Đặt lại điểm
                  </button>
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {teamScores.map((score, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => addTeamPoint(idx)}
                      className="rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-blue-500/60 p-2.5 text-center transition cursor-pointer group"
                    >
                      <div className="text-[11px] font-semibold text-slate-400">Tổ {idx + 1}</div>
                      <div className="text-lg font-extrabold text-white tabular-nums mt-0.5 flex items-center justify-center gap-1">
                        <span>{score}</span>
                        <Plus className="w-3.5 h-3.5 text-emerald-400 opacity-70 group-hover:opacity-100" />
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ) : (
        <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 gap-5 p-4 sm:p-6">
          {/* LEFT: Photorealistic Human PE Teacher Stage (16:9 Widescreen TV Frame) */}
          <div className="lg:col-span-7 flex flex-col gap-3">
            <div className="relative w-full aspect-video rounded-2xl overflow-hidden bg-slate-900 border border-slate-800 shadow-lg">
              {stageMode === 'video' && customVideoUrl ? (
                <video
                  key={customVideoUrl}
                  src={customVideoUrl}
                  controls
                  controlsList="nodownload noremoteplayback"
                  disablePictureInPicture
                  draggable={false}
                  onContextMenu={(e) => e.preventDefault()}
                  autoPlay
                  loop
                  playsInline
                  className="w-full h-full object-contain bg-black select-none"
                />
              ) : (
                <>
                  {/* Pre-rendered stacked photorealistic poses for zero-flicker smooth GPU crossfade */}
                  {VUON_THO_POSES.map((pose, idx) => {
                    const isActive = idx === activePoseIdx;
                    return (
                      <img
                        key={pose.key}
                        src={activeAvatarImages[pose.key]}
                        alt={`Thầy Quốc Hưng thị phạm ${pose.beatLabel} — Động tác Vươn thở`}
                        referrerPolicy="no-referrer"
                        className={`absolute inset-0 w-full h-full object-cover object-center transition-all duration-500 ease-out will-change-transform ${
                          isActive
                            ? 'opacity-100 scale-100 z-10'
                            : 'opacity-0 scale-[1.02] z-0 pointer-events-none'
                        }`}
                      />
                    );
                  })}

                  {/* Top-left crisp beat counter overlay */}
                  <div className="absolute top-3 left-3 z-20 bg-slate-950/80 backdrop-blur-xs border border-white/15 rounded-xl px-3.5 py-2">
                    <div className="text-[11px] font-medium text-slate-300">Tư thế hiện tại</div>
                    <div className="text-lg sm:text-xl font-extrabold text-white tabular-nums leading-tight">
                      {isCadenceRunning || (demoMode === 'cadence' && isVoicePlaying)
                        ? `Nhịp ${currentCadenceItem.countText}`
                        : activePose.beatLabel}
                    </div>
                  </div>

                  {/* Top-right breathing cue */}
                  <div className="absolute top-3 right-3 z-20 bg-slate-950/80 backdrop-blur-xs border border-white/15 rounded-xl px-3 py-2 text-right">
                    <div className="text-[11px] font-medium text-slate-300 flex items-center justify-end gap-1">
                      <Wind className="w-3.5 h-3.5 text-sky-300" />
                      <span>Nhịp thở</span>
                    </div>
                    <div
                      className={`text-xs sm:text-sm font-bold ${
                        activePose.breathType === 'inhale'
                          ? 'text-sky-300'
                          : activePose.breathType === 'exhale'
                          ? 'text-amber-300'
                          : 'text-slate-200'
                      }`}
                    >
                      {activePose.breathCue}
                    </div>
                  </div>

                  {/* Bottom measured scrim with live classroom command */}
                  <div className="absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-slate-950 via-slate-950/80 to-transparent pt-14 pb-4 px-4 sm:px-5">
                    <p className="text-sm sm:text-base font-bold text-white leading-snug">
                      {activePose.command}
                    </p>
                  </div>
                </>
              )}
            </div>

            {/* Interactive 5-Pose Frame Selector */}
            <div className="grid grid-cols-5 gap-2">
              {VUON_THO_POSES.map((pose, idx) => {
                const selected = stageMode === 'poses' && idx === activePoseIdx;
                return (
                  <button
                    key={pose.key}
                    type="button"
                    onClick={() => {
                      setStageMode('poses');
                      handleSelectManualPose(idx);
                    }}
                    className={`rounded-xl overflow-hidden border text-center transition cursor-pointer ${
                      selected
                        ? 'border-blue-500 ring-2 ring-blue-500/40 bg-slate-800'
                        : 'border-slate-800 bg-slate-900 hover:border-slate-600 opacity-80 hover:opacity-100'
                    }`}
                  >
                    <div className="aspect-video w-full overflow-hidden bg-slate-950">
                      <img
                        src={activeAvatarImages[pose.key]}
                        alt={pose.shortLabel}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover object-center"
                      />
                    </div>
                    <div
                      className={`py-1.5 text-[11px] font-bold tabular-nums ${
                        selected ? 'text-white bg-blue-600' : 'text-slate-300'
                      }`}
                    >
                      {pose.shortLabel}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Motion Video Export, Google Flow Helper & Custom Teacher Video Bar */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleExportMotionVideo}
                    disabled={isExportingVideo}
                    className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
                    title="Tự động ghép liền mạch 5 tư thế thành Video HD 16:9 kèm giọng Thầy Quốc Hưng hô 2×8 nhịp & tiếng còi (Miễn phí)"
                  >
                    {isExportingVideo ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span className="tabular-nums">Đang dựng Video ({exportVideoProgress}%)...</span>
                      </>
                    ) : (
                      <>
                        <Film className="w-3.5 h-3.5" />
                        <span>Tạo Video liền mạch 2×8 (.WebM)</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => videoInputRef.current?.click()}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
                    title="Nạp clip video cử động (.MP4/.WebM) tạo từ Google Flow để phát offline trên màn hình lớp học"
                  >
                    <Upload className="w-3.5 h-3.5 text-sky-400" />
                    <span>Nạp Video (.MP4)</span>
                  </button>
                  <input
                    ref={videoInputRef}
                    type="file"
                    accept="video/*"
                    onChange={handleUploadCustomVideo}
                    className="hidden"
                  />

                  <button
                    type="button"
                    onClick={handleDownloadAllPoses}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold flex items-center gap-1 transition cursor-pointer"
                    title="Tải xuống đủ 4 ảnh nhịp chuẩn (TTCB, Nhịp 1, 2, 3) để đưa vào Google Flow"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Tải 4 ảnh nhịp</span>
                  </button>
                </div>

                {customVideoUrl && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setStageMode((m) => (m === 'video' ? 'poses' : 'video'))}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                        stageMode === 'video'
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-800 text-emerald-300 border border-emerald-700/60 hover:bg-slate-700'
                      }`}
                      title={customVideoName || 'Chuyển giữa chế độ xem Video và 4 nhịp ảnh'}
                    >
                      {stageMode === 'video' ? 'Đang phát Video' : 'Mở lại Video'}
                    </button>
                    <button
                      type="button"
                      onClick={handleClearCustomVideo}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-600 text-slate-400 hover:text-white transition cursor-pointer"
                      title="Gỡ video đã nạp"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>

              {/* Google Flow (Veo 3) SGK-Accurate Biomechanical Prompt Builder */}
              <div className="pt-2.5 border-t border-slate-800/80 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-sky-300">
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>Prompt Google Flow chuẩn SGK:</span>
                    </span>
                    <div className="inline-flex items-center bg-slate-950 border border-slate-800 rounded-lg p-0.5">
                      {(['chuan_thay', 'lop1', 'lop2', 'lop3'] as SgkGradeKey[]).map((gk) => {
                        const spec = VUON_THO_SGK_SPECS[gk];
                        const isActive = flowSgkGrade === gk;
                        return (
                          <button
                            key={gk}
                            type="button"
                            onClick={() => {
                              setFlowSgkGrade(gk);
                              setCopiedFlowPrompt(false);
                            }}
                            className={`px-2 py-0.5 rounded-md text-[11px] font-bold transition cursor-pointer ${
                              isActive
                                ? 'bg-sky-600 text-white'
                                : 'text-slate-400 hover:text-white'
                            }`}
                          >
                            {spec.shortLabel}
                          </button>
                        );
                      })}
                    </div>

                    <div className="inline-flex items-center bg-slate-950 border border-slate-800 rounded-lg p-0.5">
                      {(['beats1to4', 'beats5to8'] as SgkHalfKey[]).map((hk) => {
                        const isActive = flowSgkHalf === hk;
                        return (
                          <button
                            key={hk}
                            type="button"
                            onClick={() => {
                              setFlowSgkHalf(hk);
                              setCopiedFlowPrompt(false);
                            }}
                            className={`px-2 py-0.5 rounded-md text-[11px] font-semibold transition cursor-pointer ${
                              isActive
                                ? 'bg-indigo-600 text-white'
                                : 'text-slate-400 hover:text-white'
                            }`}
                          >
                            {hk === 'beats1to4' ? 'Nhịp 1–4' : 'Nhịp 5–8'}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={handleDownloadReadyFrame}
                      className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-[11px] font-semibold flex items-center gap-1 transition cursor-pointer"
                      title="Tải duy nhất 1 ảnh gốc TTCB (Đứng nghiêm) làm First Frame trên Google Flow"
                    >
                      <Download className="w-3 h-3 text-amber-400" />
                      <span>Ảnh TTCB gốc</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleCopyFlowPrompt}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1.5 transition cursor-pointer ${
                        copiedFlowPrompt
                          ? 'bg-emerald-600/20 text-emerald-300 border border-emerald-500/40'
                          : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                      }`}
                      title={`Copy câu lệnh phân tích kỹ thuật Chân–Tay + thầy tự đếm nhịp tiếng Việt chuẩn ${activeFlowSpec.label}`}
                    >
                      {copiedFlowPrompt ? (
                        <>
                          <Check className="w-3 h-3" />
                          <span>Đã copy Prompt</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Copy Prompt ({activeFlowSpec.shortLabel})</span>
                        </>
                      )}
                    </button>
                    <a
                      href="https://labs.google/fx/tools/flow"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 py-1 rounded-lg bg-sky-600/20 hover:bg-sky-600/35 text-sky-300 border border-sky-500/40 text-[11px] font-semibold flex items-center gap-1 transition"
                      title="Mở Google Flow trong tab mới"
                    >
                      <span>Mở Flow</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                    <button
                      type="button"
                      onClick={() => setShowFlowSgkBreakdown((v) => !v)}
                      className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition cursor-pointer"
                      title={showFlowSgkBreakdown ? 'Thu gọn bảng phân tích nhịp SGK' : 'Mở bảng phân tích Chân–Tay từng nhịp SGK'}
                    >
                      {showFlowSgkBreakdown ? (
                        <ChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>

                {showFlowSgkBreakdown && (
                  <div className="bg-slate-950/90 border border-slate-800 rounded-xl p-3 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-1 text-[11px]">
                      <span className="font-bold text-slate-200">
                        {activeFlowSpec.sourceNote} — {activeFlowHalfSpec.label}
                      </span>
                      <span className="text-amber-300/90 font-medium">
                        Mẹo Flow: nạp 1 ảnh TTCB gốc (First Frame) · Veo 3 tự khớp tiếng thầy đếm nhịp
                      </span>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-[11px]">
                        <thead>
                          <tr className="border-b border-slate-800 text-slate-400">
                            <th className="py-1.5 pr-2 font-semibold whitespace-nowrap">Nhịp / Đếm</th>
                            <th className="py-1.5 px-2 font-semibold">Kỹ thuật Chân</th>
                            <th className="py-1.5 px-2 font-semibold">Kỹ thuật Tay &amp; Bàn tay</th>
                            <th className="py-1.5 pl-2 font-semibold">Đầu &amp; Hô hấp</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/70">
                          {activeFlowHalfSpec.beats.map((b) => (
                            <tr key={b.beatLabel} className="align-top text-slate-300">
                              <td className="py-1.5 pr-2 whitespace-nowrap">
                                <div className="font-bold text-sky-300">{b.beatLabel}</div>
                                <div className="text-[10px] font-semibold text-amber-300">{b.spokenCount}</div>
                                <div className="text-[10px] text-slate-500 tabular-nums">{b.timeRange}</div>
                              </td>
                              <td className="py-1.5 px-2 leading-snug">{b.feet}</td>
                              <td className="py-1.5 px-2 leading-snug">{b.arms}</td>
                              <td className="py-1.5 pl-2 leading-snug text-emerald-300/90">{b.headAndBreath}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* RIGHT: Voice Coaching, Cadence Controls & Classroom Scoreboard */}
          <div className="lg:col-span-5 flex flex-col justify-between gap-5">
            <div className="space-y-5">
              {/* Primary Action Controls */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-white">Điều khiển Giáo viên Lên lớp</h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Chọn giọng AI thật để thầy tự giảng kỹ thuật hoặc tự hô khẩu lệnh cho cả lớp tập
                    </p>
                  </div>

                  {/* Voice switcher */}
                  <div className="inline-flex items-center bg-slate-950 border border-slate-800 rounded-lg p-1">
                    {(
                      [
                        { id: 'male', label: 'Thầy Quốc Hưng' },
                        { id: 'female', label: 'Cô Minh Anh' }
                      ] as const
                    ).map((v) => (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => setVoiceMode(v.id)}
                        className={`px-3 py-1.5 rounded-md text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                          voiceMode === v.id
                            ? 'bg-blue-600 text-white'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {v.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 2 Main Teaching Triggers */}
                <div className="grid sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      isVoicePlaying && demoMode === 'teach'
                        ? stopAllMedia()
                        : playVoiceLesson('teach', voiceMode)
                    }
                    className={`py-3 px-4 rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition cursor-pointer ${
                      isVoicePlaying && demoMode === 'teach'
                        ? 'bg-amber-500 hover:bg-amber-600 text-slate-950'
                        : 'bg-blue-600 hover:bg-blue-500 text-white'
                    }`}
                  >
                    {isLoadingVoice && demoMode === 'teach' ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Đang gọi giọng thầy AI...</span>
                      </>
                    ) : isVoicePlaying && demoMode === 'teach' ? (
                      <>
                        <Pause className="w-4 h-4" />
                        <span>Dừng phần giảng giải</span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="w-4 h-4" />
                        <span>1. Thầy giảng kỹ thuật (AI)</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      isVoicePlaying && demoMode === 'cadence'
                        ? stopAllMedia()
                        : playVoiceLesson('cadence', voiceMode)
                    }
                    className={`py-3 px-4 rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition cursor-pointer ${
                      isVoicePlaying && demoMode === 'cadence'
                        ? 'bg-amber-500 hover:bg-amber-600 text-slate-950'
                        : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                    }`}
                  >
                    {isLoadingVoice && demoMode === 'cadence' ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Đang khởi tạo khẩu lệnh...</span>
                      </>
                    ) : isVoicePlaying && demoMode === 'cadence' ? (
                      <>
                        <Pause className="w-4 h-4" />
                        <span>Dừng hô nhịp</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-4 h-4" />
                        <span>2. Hô 2×8 nhịp cùng tập (AI)</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Offline Metronome Cadence Row (0 API calls, works 100% offline!) */}
                <div className="pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleToggleOfflineCadence}
                      className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                        isCadenceRunning
                          ? 'bg-rose-600 hover:bg-rose-500 text-white'
                          : 'bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700'
                      }`}
                    >
                      {isCadenceRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                      <span>{isCadenceRunning ? 'Dừng nhịp còi' : 'Chạy nhịp còi Offline (2×8)'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={resetAll}
                      className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition cursor-pointer"
                      title="Đưa về tư thế chuẩn bị"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5 text-xs">
                    <span className="text-slate-400">Tốc độ:</span>
                    <div className="inline-flex bg-slate-950 border border-slate-800 rounded-lg p-0.5">
                      {(
                        [
                          { id: 'slow', label: 'Chậm' },
                          { id: 'normal', label: 'Chuẩn' },
                          { id: 'fast', label: 'Nhanh' }
                        ] as const
                      ).map((sp) => (
                        <button
                          key={sp.id}
                          type="button"
                          onClick={() => setCadenceSpeed(sp.id)}
                          className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition cursor-pointer ${
                            cadenceSpeed === sp.id
                              ? 'bg-slate-700 text-white'
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          {sp.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {voiceError && (
                  <div className="flex items-center gap-2 rounded-xl bg-rose-950/70 border border-rose-700/60 px-3 py-2 text-xs text-rose-200">
                    <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                    <span>{voiceError}</span>
                  </div>
                )}
              </div>

              {/* Active Technique & Error Check Card */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-3">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Phân tích kỹ thuật — {activePose.beatLabel}</span>
                  <span className="tabular-nums">{paceLabel}</span>
                </div>
                <div className="space-y-2.5 text-sm">
                  <p className="text-slate-100 leading-relaxed flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>
                      <strong className="text-white">Đúng kỹ thuật:</strong> {activePose.techniqueDetail}
                    </span>
                  </p>
                  <p className="text-slate-300 leading-relaxed flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <span>
                      <strong className="text-amber-300">Lỗi hay gặp cần sửa:</strong> {activePose.commonMistake}
                    </span>
                  </p>
                </div>
              </div>
            </div>

            {/* Classroom Team Scoreboard (Interactive bonus for indoor TV lessons) */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-200">
                  <Trophy className="w-4 h-4 text-amber-400" />
                  <span>Chấm điểm thi đua tập đều trong lớp</span>
                </div>
                <button
                  type="button"
                  onClick={() => setTeamScores([0, 0, 0, 0])}
                  className="text-[11px] text-slate-400 hover:text-white transition cursor-pointer"
                >
                  Đặt lại điểm
                </button>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {teamScores.map((score, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => addTeamPoint(idx)}
                    className="rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-blue-500/60 p-2.5 text-center transition cursor-pointer group"
                  >
                    <div className="text-[11px] font-semibold text-slate-400">Tổ {idx + 1}</div>
                    <div className="text-lg font-extrabold text-white tabular-nums mt-0.5 flex items-center justify-center gap-1">
                      <span>{score}</span>
                      <Plus className="w-3.5 h-3.5 text-emerald-400 opacity-70 group-hover:opacity-100" />
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
        )}
      </div>
    </div>
  );
};
