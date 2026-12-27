import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Music2,
  Film,
  HeartPulse,
  Play,
  Pause,
  Volume2,
  VolumeX,
  Timer,
  Sparkles,
  RefreshCw,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Flower2,
  Sun,
  Leaf,
  Snowflake,
  Activity,
  Quote,
  Upload
} from 'lucide-react';
import { ENGLISH_HERO_BANNER_SLIDES, SEASON_THEMES, SeasonThemeId, useSeasonTheme } from '../contexts/SeasonThemeContext';
import {
  ambientSoundEngine,
  FEATURED_RELAX_TRACK_ID,
  OFFICIAL_THEME_SONG,
  SOUND_TRACKS,
  SoundTrackId,
} from '../utils/ambientSoundEngine';
import { useLanguage } from '../contexts/LanguageContext';

interface RelaxationLoungeModalProps {
  isOpen: boolean;
  initialTab?: 'audio' | 'video' | 'break';
  onClose: () => void;
  showToast?: (msg: string) => void;
}

const TEACHER_QUOTES = [
  {
    text: 'Thầy cô khỏe mạnh và vui tươi chính là bài học thể chất truyền cảm hứng mạnh mẽ nhất cho học sinh.',
    author: 'Góc Truyền Cảm Hứng · Giáo dục Thể chất Tiểu học',
  },
  {
    text: 'Đừng quên đứng dậy vươn vai, uống một ngụm nước ấm và nhìn ra khoảng xanh sau mỗi 25 phút soạn giáo án.',
    author: 'Nhắc nhở chăm sóc sức khỏe giáo viên',
  },
  {
    text: 'Mỗi tiếng còi giòn giã và nụ cười trên sân tập đều là kỷ niệm tuổi thơ đẹp đẽ các em nhớ mãi.',
    author: 'Tinh thần GDPT 2018 · Dạy học vì sự phát triển của trẻ',
  },
  {
    text: 'Học động tác không phải để rập khuôn, mà để mỗi học sinh cảm nhận được sự tự tin và năng lượng tích cực của chính mình.',
    author: 'Triết lý PE SmartPlan',
  },
  {
    text: 'Nghỉ ngơi đúng lúc giúp tâm trí sáng suốt hơn — một giáo án hay luôn bắt đầu từ một tinh thần thư thái.',
    author: 'Góc Thư Giãn Giáo Viên',
  },
];

const DESK_STRETCH_STEPS = [
  {
    title: '1. Thả lỏng cổ & vai gáy',
    duration: 12,
    guide: 'Ngồi thẳng lưng, nghiêng đầu nhẹ sang trái 6 giây rồi đổi sang phải 6 giây. Thả lỏng hoàn toàn hai bờ vai.',
    benefit: 'Giảm căng cứng đốt sống cổ khi ngồi nhìn màn hình lâu.',
  },
  {
    title: '2. Đan tay vươn cao mở ngực',
    duration: 12,
    guide: 'Đan các ngón tay lại, lật lòng bàn tay hướng lên trần nhà, hít sâu vươn dài cột sống và giữ nhẹ.',
    benefit: 'Giải phóng áp lực lưng trên và giúp phổi nạp nhiều oxy hơn.',
  },
  {
    title: '3. Xoay khớp cổ tay & cánh tay',
    duration: 12,
    guide: 'Xoay tròn cổ tay nhẹ nhàng 5 vòng xuôi, 5 vòng ngược, sau đó mở xòe và nắm nhẹ các ngón tay.',
    benefit: 'Thư giãn cổ tay sau khi gõ phím và chỉnh sửa giáo án.',
  },
  {
    title: '4. Vặn mình nhẹ trên ghế',
    duration: 12,
    guide: 'Đặt tay phải lên thành ghế trái, xoay nhẹ thân trên nhìn qua vai, hít thở đều rồi đổi bên.',
    benefit: 'Làm mềm cột sống thắt lưng và tăng tuần hoàn máu.',
  },
  {
    title: '5. Quy tắc 20-20-20 thư giãn mắt',
    duration: 12,
    guide: 'Rời mắt khỏi màn hình, nhìn ra một điểm xa ngoài cửa sổ hoặc nhắm mắt nhẹ 10 giây, chớp mắt đều.',
    benefit: 'Giảm mỏi mắt, khô mắt tức thì trước khi tiếp tục công việc.',
  },
];

const TEACHER_QUOTES_EN = [
  {
    text: 'An energized, joyful PE educator is the single most inspiring movement lesson students will ever witness.',
    author: 'PE Educator Inspiration · Primary Physical Education',
  },
  {
    text: 'Stand up, stretch your shoulders, sip warm water, and look at something distant every 25 minutes of lesson planning.',
    author: 'Teacher Wellness Reminder',
  },
  {
    text: 'Every whistle blow, relay cheer, and smile on the field becomes a lifelong childhood memory.',
    author: 'Global Quality Physical Education Philosophy',
  },
  {
    text: 'Teaching movement is never about rigid drills — it is about helping every child discover confidence and joy in motion.',
    author: 'PE SmartPlan Studio',
  },
  {
    text: 'Rest is part of great teaching — a clear, creative lesson plan always begins with a calm mind.',
    author: 'Teacher Focus Lounge',
  },
];

const DESK_STRETCH_STEPS_EN = [
  {
    title: '1. Neck & Shoulder Release',
    duration: 12,
    guide: 'Sit tall, gently tilt your head left for 6 seconds, then right for 6 seconds. Drop both shoulders away from your ears.',
    benefit: 'Relieves cervical tension built up while typing lesson plans.',
  },
  {
    title: '2. Overhead Chest Opener',
    duration: 12,
    guide: 'Interlace your fingers, press palms toward the ceiling, inhale deeply, and lengthen your upper spine.',
    benefit: 'Releases upper-back stiffness and expands lung capacity.',
  },
  {
    title: '3. Wrist & Forearm Circles',
    duration: 12,
    guide: 'Circle both wrists smoothly 5 times forward and 5 times back, then open wide and gently close your fingers.',
    benefit: 'Refreshes hands and wrists after keyboard and mouse work.',
  },
  {
    title: '4. Seated Thoracic Twist',
    duration: 12,
    guide: 'Place your right hand on the outer left thigh, gently rotate your torso to look over your shoulder, breathe evenly, then switch.',
    benefit: 'Mobilizes the spine and boosts circulation.',
  },
  {
    title: '5. 20-20-20 Eye Reset',
    duration: 12,
    guide: 'Look away from the screen toward a distant window point — or gently close your eyes for 10 seconds and blink slowly.',
    benefit: 'Relieves digital eye strain before returning to planning.',
  },
];

const SEASON_ICONS: Record<SeasonThemeId, React.ComponentType<{ className?: string }>> = {
  xuan: Flower2,
  ha: Sun,
  thu: Leaf,
  dong: Snowflake,
};

export const RelaxationLoungeModal: React.FC<RelaxationLoungeModalProps> = ({
  isOpen,
  initialTab = 'audio',
  onClose,
  showToast,
}) => {
  const { isEn, bi } = useLanguage();
  const {
    season,
    seasonMeta,
    setSeason,
    effectsEnabled,
    toggleEffects,
    activeSoundTrack,
    customTrackTitle,
    soundVolume,
    playSoundTrack,
    playCustomSoundFile,
    stopSoundTrack,
    setSoundVolume,
  } = useSeasonTheme();

  const [activeTab, setActiveTab] = useState<'audio' | 'video' | 'break'>(initialTab);
  const [quoteIdx, setQuoteIdx] = useState<number>(0);
  const [galleryIdx, setGalleryIdx] = useState<number>(() =>
    Math.max(0, SEASON_THEMES.findIndex((t) => t.id === season))
  );

  // Focus / Relax countdown timer (seconds)
  const [timerSeconds, setTimerSeconds] = useState<number>(0);
  const [timerRunning, setTimerRunning] = useState<boolean>(false);

  // Breathing 4-4-6 interactive coach
  const [breathRunning, setBreathRunning] = useState<boolean>(false);
  const [breathPhase, setBreathPhase] = useState<'inhale' | 'hold' | 'exhale'>('inhale');
  const [breathCountdown, setBreathCountdown] = useState<number>(4);
  const [breathCycles, setBreathCycles] = useState<number>(0);

  // 60s Teacher Desk-Stretch coach
  const [stretchRunning, setStretchRunning] = useState<boolean>(false);
  const [stretchStepIdx, setStretchStepIdx] = useState<number>(0);
  const [stretchSecLeft, setStretchSecLeft] = useState<number>(DESK_STRETCH_STEPS[0].duration);
  const [stretchDone, setStretchDone] = useState<boolean>(false);

  const [showThemeLyrics, setShowThemeLyrics] = useState<boolean>(false);
  const [showThemeClip, setShowThemeClip] = useState<boolean>(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const themeVideoRef = useRef<HTMLVideoElement | null>(null);
  const customAudioInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
    }
  }, [isOpen, initialTab]);

  // Escape key closes modal
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  // Countdown timer effect
  useEffect(() => {
    if (!timerRunning || timerSeconds <= 0) return;
    const id = window.setInterval(() => {
      setTimerSeconds((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          stopSoundTrack();
          ambientSoundEngine.playGentleChime(true);
          showToast?.(
            bi(
              'Hết giờ hẹn nghỉ thư giãn! Chúc thầy cô tiếp tục soạn bài thật hiệu quả.',
              'Focus timer finished! Wishing you an energized lesson planning session.'
            )
          );
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, timerSeconds, stopSoundTrack, showToast, bi]);

  // Breathing 4-4-6 interval
  useEffect(() => {
    if (!breathRunning) return;
    const id = window.setInterval(() => {
      setBreathCountdown((prev) => {
        if (prev > 1) return prev - 1;
        setBreathPhase((currPhase) => {
          if (currPhase === 'inhale') {
            ambientSoundEngine.playGentleChime(false);
            setBreathCountdown(4);
            return 'hold';
          }
          if (currPhase === 'hold') {
            setBreathCountdown(6);
            return 'exhale';
          }
          ambientSoundEngine.playGentleChime(true);
          setBreathCycles((c) => c + 1);
          setBreathCountdown(4);
          return 'inhale';
        });
        return 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [breathRunning]);

  // 60s Desk-Stretch interval
  useEffect(() => {
    if (!stretchRunning) return;
    const id = window.setInterval(() => {
      setStretchSecLeft((prev) => {
        if (prev > 1) return prev - 1;
        setStretchStepIdx((currStep) => {
          const nextStep = currStep + 1;
          if (nextStep >= DESK_STRETCH_STEPS.length) {
            setStretchRunning(false);
            setStretchDone(true);
            ambientSoundEngine.playGentleChime(true);
            showToast?.(
              bi(
                'Tuyệt vời! Thầy cô đã hoàn thành trọn 60 giây giãn cơ giải lao.',
                'Great job! You completed the full 60-second desk stretch break.'
              )
            );
            return currStep;
          }
          ambientSoundEngine.playGentleChime(false);
          setStretchSecLeft(DESK_STRETCH_STEPS[nextStep].duration);
          return nextStep;
        });
        return 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [stretchRunning, showToast, bi]);

  if (!isOpen) return null;

  const formatMmSs = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const handleToggleTrack = (trackId: SoundTrackId) => {
    if (activeSoundTrack === trackId) {
      stopSoundTrack();
    } else {
      playSoundTrack(trackId);
    }
  };

  const startTimerPreset = (minutes: number) => {
    setTimerSeconds(minutes * 60);
    setTimerRunning(true);
    if (!activeSoundTrack) {
      playSoundTrack(seasonMeta.recommendedTrack);
    }
    showToast?.(
      bi(
        `Đã đặt hẹn giờ thư giãn ${minutes} phút.`,
        `Focus audio timer set for ${minutes} minutes.`
      )
    );
  };

  const startStretchCoach = () => {
    setStretchDone(false);
    setStretchStepIdx(0);
    setStretchSecLeft(DESK_STRETCH_STEPS[0].duration);
    setStretchRunning(true);
    ambientSoundEngine.playGentleChime(false);
  };

  const currentQuote = TEACHER_QUOTES[quoteIdx];
  const currentGallery = SEASON_THEMES[galleryIdx] || SEASON_THEMES[0];
  const currentStretch = DESK_STRETCH_STEPS[stretchStepIdx] || DESK_STRETCH_STEPS[0];

  if (isEn) {
    const enQuote = TEACHER_QUOTES_EN[quoteIdx % TEACHER_QUOTES_EN.length];
    const enSlide = ENGLISH_HERO_BANNER_SLIDES[galleryIdx % ENGLISH_HERO_BANNER_SLIDES.length];
    const enStretch = DESK_STRETCH_STEPS_EN[stretchStepIdx] || DESK_STRETCH_STEPS_EN[0];
    const breathLabel =
      breathPhase === 'inhale'
        ? 'Inhale Slowly'
        : breathPhase === 'hold'
          ? 'Hold Gently'
          : 'Exhale Softly';

    return (
      <div
        className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 no-print"
        onClick={onClose}
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-4xl max-h-[90vh] bg-white rounded-3xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden"
        >
          {/* Header */}
          <div className="px-5 sm:px-7 py-4 bg-gradient-to-r from-emerald-700 via-teal-700 to-sky-700 text-white flex flex-wrap items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
                <Music2 className="w-6 h-6 text-white" />
              </div>
              <div className="min-w-0">
                <h2 className="text-lg sm:text-xl font-extrabold leading-tight">
                  Teacher Focus &amp; Wellness Lounge
                </h2>
                <p className="text-xs sm:text-sm text-white/85 truncate">
                  Calm focus music · Editorial PE scenes · 4-4-6 Breathing &amp; 60s Desk Stretch
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const next = toggleEffects();
                  showToast?.(next ? 'Ambient visual effects enabled.' : 'Ambient visual effects paused.');
                }}
                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>{effectsEnabled ? 'Ambient FX: On' : 'Ambient FX: Off'}</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="min-h-[38px] min-w-[38px] rounded-xl bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
                aria-label="Close Focus Lounge"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Tabs */}
          <div className="px-5 pt-3 pb-2 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setActiveTab('audio')}
                className={`min-h-[38px] px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition ${
                  activeTab === 'audio'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                }`}
              >
                <Music2 className="w-4 h-4" /> Focus Audio
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('video')}
                className={`min-h-[38px] px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition ${
                  activeTab === 'video'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                }`}
              >
                <Film className="w-4 h-4" /> Calm Visuals &amp; Quotes
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('break')}
                className={`min-h-[38px] px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition ${
                  activeTab === 'break'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                }`}
              >
                <HeartPulse className="w-4 h-4" /> Breathing &amp; 60s Stretch
              </button>
            </div>

            {timerSeconds > 0 && (
              <div className="flex items-center gap-2 px-3 py-1 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-bold tabular-nums">
                <Timer className="w-3.5 h-3.5 text-amber-600" />
                <span>{formatMmSs(timerSeconds)}</span>
                <button
                  type="button"
                  onClick={() => setTimerRunning((r) => !r)}
                  className="underline text-amber-700 cursor-pointer"
                >
                  {timerRunning ? 'Pause' : 'Resume'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTimerRunning(false);
                    setTimerSeconds(0);
                  }}
                  className="text-rose-600 cursor-pointer"
                >
                  Clear
                </button>
              </div>
            )}
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-5 space-y-5">
            {activeTab === 'audio' && (
              <>
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() =>
                        activeSoundTrack ? stopSoundTrack() : playSoundTrack(FEATURED_RELAX_TRACK_ID)
                      }
                      className="w-11 h-11 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white flex items-center justify-center shrink-0 cursor-pointer shadow-xs"
                    >
                      {activeSoundTrack ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
                    </button>
                    <div className="min-w-0">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                        {activeSoundTrack ? 'Now Playing' : 'Ready to Play'}
                      </div>
                      <div className="text-sm font-extrabold text-slate-900 truncate">
                        {activeSoundTrack === 'custom_file'
                          ? customTrackTitle || 'Custom Uploaded Audio'
                          : SOUND_TRACKS.find((t) => t.id === activeSoundTrack)?.titleEn ||
                            'Select a focus soundtrack below'}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 flex-wrap">
                    <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-3 py-1.5">
                      {soundVolume === 0 ? (
                        <VolumeX className="w-4 h-4 text-slate-400" />
                      ) : (
                        <Volume2 className="w-4 h-4 text-emerald-600" />
                      )}
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.05}
                        value={soundVolume}
                        onChange={(e) => setSoundVolume(parseFloat(e.target.value))}
                        className="w-24 accent-emerald-600"
                        aria-label="Audio volume"
                      />
                    </div>

                    <input
                      ref={customAudioInputRef}
                      type="file"
                      accept="audio/*"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        try {
                          await playCustomSoundFile(file);
                          showToast?.(`Playing custom audio: ${file.name}`);
                        } catch {
                          showToast?.('Could not play that audio file. Please try MP3, WAV, or M4A.');
                        }
                        e.target.value = '';
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => customAudioInputRef.current?.click()}
                      className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5 text-emerald-600" /> Upload MP3
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {SOUND_TRACKS.map((track) => {
                    const isActive = activeSoundTrack === track.id;
                    return (
                      <button
                        key={track.id}
                        type="button"
                        onClick={() => handleToggleTrack(track.id)}
                        className={`p-3.5 rounded-2xl border text-left transition flex items-start gap-3 cursor-pointer ${
                          track.isOfficialTheme ? 'sm:col-span-2 ' : ''
                        }${
                          isActive
                            ? 'bg-emerald-50 border-emerald-400 ring-1 ring-emerald-300'
                            : 'bg-white border-slate-200 hover:border-emerald-300 hover:bg-slate-50'
                        }`}
                      >
                        {track.coverImage ? (
                          <div className="relative w-12 h-12 rounded-xl overflow-hidden shrink-0 border border-slate-200 bg-slate-900">
                            <img
                              src={track.coverImage}
                              alt={track.titleEn}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                            <div
                              className={`absolute inset-0 flex items-center justify-center transition ${
                                isActive ? 'bg-emerald-900/55 text-white' : 'bg-slate-950/30 text-white'
                              }`}
                            >
                              {isActive ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
                            </div>
                          </div>
                        ) : (
                          <div
                            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                              isActive ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {isActive ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="text-xs font-extrabold text-slate-900">{track.titleEn}</div>
                          <p className="text-[11px] text-slate-600 mt-0.5 leading-relaxed">{track.subtitleEn}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
                    <Timer className="w-4 h-4 text-emerald-600" />
                    <span>Quick Focus Session Timer:</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {[5, 10, 15, 25].map((mins) => (
                      <button
                        key={mins}
                        type="button"
                        onClick={() => startTimerPreset(mins)}
                        className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:border-emerald-400 hover:bg-emerald-50 text-xs font-bold text-slate-800 cursor-pointer"
                      >
                        {mins} min
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            {activeTab === 'video' && (
              <div className="space-y-4">
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 flex flex-col sm:flex-row items-center gap-4">
                  <div className="w-20 h-20 rounded-xl overflow-hidden border border-slate-200 shrink-0 bg-slate-900">
                    <img
                      src={OFFICIAL_THEME_SONG.coverImage}
                      alt={OFFICIAL_THEME_SONG.fullTitleEn}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0 text-center sm:text-left">
                    <div className="text-[11px] font-bold text-emerald-700">
                      Official App Theme Song · {OFFICIAL_THEME_SONG.durationLabel}
                    </div>
                    <h3 className="text-base font-extrabold text-slate-900 mt-0.5">
                      {OFFICIAL_THEME_SONG.title}
                    </h3>
                    <p className="text-xs text-slate-600 mt-0.5">{OFFICIAL_THEME_SONG.subtitleEn}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleTrack(OFFICIAL_THEME_SONG.id)}
                    className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer whitespace-nowrap"
                  >
                    {activeSoundTrack === OFFICIAL_THEME_SONG.id ? (
                      <>
                        <Pause className="w-4 h-4" /> Pause Song
                      </>
                    ) : (
                      <>
                        <Play className="w-4 h-4" /> Play Theme Song
                      </>
                    )}
                  </button>
                </div>

                <div className="relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-900 aspect-[16/9]">
                  <img
                    src={enSlide.bannerImage}
                    alt={enSlide.alt}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent flex flex-col justify-end p-5 text-white">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                      {enSlide.kicker}
                    </div>
                    <h3 className="text-lg sm:text-xl font-extrabold mt-0.5">{enSlide.headline}</h3>
                    <p className="text-xs sm:text-sm text-white/85 mt-1 max-w-2xl">{enSlide.subtitle}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setGalleryIdx((i) => (i - 1 + ENGLISH_HERO_BANNER_SLIDES.length) % ENGLISH_HERO_BANNER_SLIDES.length)
                    }
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-slate-950/60 hover:bg-slate-950/80 text-white flex items-center justify-center cursor-pointer"
                    aria-label="Previous scene"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setGalleryIdx((i) => (i + 1) % ENGLISH_HERO_BANNER_SLIDES.length)
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-slate-950/60 hover:bg-slate-950/80 text-white flex items-center justify-center cursor-pointer"
                    aria-label="Next scene"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>

                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <Quote className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-semibold text-slate-800 italic">“{enQuote.text}”</p>
                      <p className="text-[11px] font-bold text-emerald-800 mt-1">— {enQuote.author}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setQuoteIdx((i) => (i + 1) % TEACHER_QUOTES_EN.length)}
                    className="px-3 py-1.5 rounded-xl bg-white border border-emerald-200 hover:bg-emerald-100 text-emerald-800 text-xs font-bold shrink-0 flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> Next Quote
                  </button>
                </div>
              </div>
            )}

            {activeTab === 'break' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* 4-4-6 Breathing */}
                <div className="rounded-2xl border border-sky-200 bg-sky-50/60 p-5 flex flex-col justify-between gap-4">
                  <div>
                    <div className="text-xs font-extrabold uppercase tracking-wider text-sky-700 flex items-center gap-1.5">
                      <Activity className="w-4 h-4" /> 4-4-6 Guided Breathing
                    </div>
                    <p className="text-xs text-slate-600 mt-1">
                      Inhale 4s · Hold 4s · Exhale 6s — lowers stress and restores focus between classes.
                    </p>
                  </div>

                  <div className="flex flex-col items-center py-4">
                    <div
                      className={`w-32 h-32 rounded-full flex flex-col items-center justify-center border-4 transition-all duration-700 ${
                        breathRunning
                          ? breathPhase === 'inhale'
                            ? 'scale-110 bg-sky-600 text-white border-sky-300'
                            : breathPhase === 'hold'
                              ? 'scale-105 bg-indigo-600 text-white border-indigo-300'
                              : 'scale-95 bg-teal-600 text-white border-teal-300'
                          : 'bg-white text-slate-800 border-sky-200'
                      }`}
                    >
                      <span className="text-2xl font-extrabold tabular-nums">{breathCountdown}s</span>
                      <span className="text-[11px] font-bold mt-0.5">
                        {breathRunning ? breathLabel : 'Ready'}
                      </span>
                    </div>
                    <div className="text-[11px] font-semibold text-slate-500 mt-3">
                      Completed cycles: <strong>{breathCycles}</strong>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      if (breathRunning) {
                        setBreathRunning(false);
                      } else {
                        setBreathPhase('inhale');
                        setBreathCountdown(4);
                        setBreathRunning(true);
                        ambientSoundEngine.playGentleChime(false);
                      }
                    }}
                    className="w-full min-h-[42px] rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-extrabold cursor-pointer"
                  >
                    {breathRunning ? 'Pause Breathing' : 'Start 4-4-6 Breathing'}
                  </button>
                </div>

                {/* 60s Desk Stretch */}
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-5 flex flex-col justify-between gap-4">
                  <div>
                    <div className="text-xs font-extrabold uppercase tracking-wider text-emerald-700 flex items-center gap-1.5">
                      <HeartPulse className="w-4 h-4" /> 60-Second Desk Stretch
                    </div>
                    <p className="text-xs text-slate-600 mt-1">
                      5 quick mobility steps (12s each) designed for PE educators at a laptop.
                    </p>
                  </div>

                  {stretchDone ? (
                    <div className="rounded-xl bg-emerald-600 text-white p-4 text-center space-y-1.5">
                      <CheckCircle2 className="w-8 h-8 mx-auto text-emerald-100" />
                      <div className="text-sm font-extrabold">60-Second Stretch Complete!</div>
                      <p className="text-xs text-emerald-50">
                        Your neck, shoulders, wrists, and eyes are refreshed and ready to go.
                      </p>
                    </div>
                  ) : (
                    <div className="rounded-xl bg-white border border-emerald-200 p-4 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-extrabold text-emerald-900">{enStretch.title}</span>
                        <span className="px-2 py-0.5 rounded-lg bg-emerald-100 text-emerald-800 text-xs font-extrabold tabular-nums">
                          {stretchSecLeft}s
                        </span>
                      </div>
                      <p className="text-xs text-slate-700 leading-relaxed">{enStretch.guide}</p>
                      <p className="text-[11px] font-semibold text-emerald-700">
                        Benefit: {enStretch.benefit}
                      </p>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => (stretchRunning ? setStretchRunning(false) : startStretchCoach())}
                    className="w-full min-h-[42px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold cursor-pointer"
                  >
                    {stretchRunning ? 'Pause Stretch' : stretchDone ? 'Run Again (60s)' : 'Start 60s Stretch'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 no-print"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-5xl max-h-[90vh] bg-white rounded-3xl border border-[var(--season-border-strong)] shadow-2xl flex flex-col overflow-hidden hero-slide-fade"
      >
        {/* Top Modal Header */}
        <div
          className="px-5 sm:px-7 py-4 text-white flex flex-wrap items-center justify-between gap-3 shrink-0"
          style={{
            background: `linear-gradient(120deg, var(--season-hero-from), var(--season-hero-via), var(--season-hero-to))`,
          }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
              <Music2 className="w-6 h-6 text-white" />
            </div>
            <div className="min-w-0">
              <h2 className="text-lg sm:text-xl font-extrabold leading-tight">
                Góc Thư Giãn &amp; Giải Trí Giáo Viên
              </h2>
              <p className="text-xs sm:text-sm text-white/85 truncate">
                Ca khúc chủ đề SmartPlan Ơi · Nhạc nền 4 mùa · Video giải trí · Thở sâu &amp; giãn cơ 60 giây
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                const next = toggleEffects();
                showToast?.(next ? 'Đã bật hiệu ứng rơi 4 mùa.' : 'Đã tắt hiệu ứng rơi 4 mùa.');
              }}
              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>{effectsEnabled ? 'Hiệu ứng mùa: Bật' : 'Hiệu ứng mùa: Tắt'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="min-h-[38px] min-w-[38px] rounded-xl bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
              aria-label="Đóng Góc Thư Giãn"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* 3 Clear Navigation Tabs */}
        <div className="px-5 sm:px-7 py-3 bg-[var(--season-nav-bg)] border-b border-[var(--season-border)] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 overflow-x-auto scrollbar-none">
            <button
              type="button"
              onClick={() => setActiveTab('audio')}
              className={`min-h-[42px] px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 whitespace-nowrap cursor-pointer ${
                activeTab === 'audio'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-white text-slate-700 border border-[var(--season-border)] hover:bg-blue-50'
              }`}
            >
              <Music2 className="w-4 h-4" />
              <span>Âm Thanh &amp; Nhạc Nền ({SOUND_TRACKS.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('video')}
              className={`min-h-[42px] px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 whitespace-nowrap cursor-pointer ${
                activeTab === 'video'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-white text-slate-700 border border-[var(--season-border)] hover:bg-blue-50'
              }`}
            >
              <Film className="w-4 h-4" />
              <span>Video &amp; Trình Chiếu 4 Mùa</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('break')}
              className={`min-h-[42px] px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 whitespace-nowrap cursor-pointer ${
                activeTab === 'break'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-white text-slate-700 border border-[var(--season-border)] hover:bg-blue-50'
              }`}
            >
              <HeartPulse className="w-4 h-4" />
              <span>Giải Lao 60s &amp; Thở Sâu</span>
            </button>
          </div>

          {activeSoundTrack && (
            <button
              type="button"
              onClick={stopSoundTrack}
              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <VolumeX className="w-4 h-4" />
              <span>Tắt âm thanh</span>
            </button>
          )}
        </div>

        {/* Scrollable Content */}
        <div className="overflow-y-auto custom-scrollbar p-5 sm:p-7 space-y-6 flex-1 bg-[var(--season-canvas)]">
          {/* TAB 1: AMBIENT AUDIO & POMODORO RELAX */}
          {activeTab === 'audio' && (
            <div className="space-y-5">
              {/* Volume & Relax Timer Controls */}
              <div className="bg-white rounded-2xl border border-[var(--season-border)] p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex items-center gap-3 flex-1">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
                    {soundVolume === 0 ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between text-sm font-bold text-slate-900 mb-1">
                      <span>Âm lượng nhạc nền</span>
                      <span className="tabular-nums text-blue-700">{Math.round(soundVolume * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={Math.round(soundVolume * 100)}
                      onChange={(e) => setSoundVolume(Number(e.target.value) / 100)}
                      aria-label="Điều chỉnh âm lượng âm thanh thư giãn"
                      className="w-full accent-[var(--season-primary)] cursor-pointer"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-3 lg:pt-0 border-t lg:border-t-0 lg:border-l border-[var(--season-border)] lg:pl-5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 mr-1">
                    <Timer className="w-4 h-4 text-blue-600" />
                    <span>Hẹn giờ nghỉ:</span>
                  </div>
                  {[5, 15, 25].map((mins) => (
                    <button
                      key={mins}
                      type="button"
                      onClick={() => startTimerPreset(mins)}
                      className="min-h-[36px] px-3 py-1.5 rounded-xl bg-[var(--season-surface-soft)] hover:bg-blue-100 text-blue-800 border border-[var(--season-border)] text-xs font-bold tabular-nums cursor-pointer"
                    >
                      {mins} phút
                    </button>
                  ))}
                  {timerSeconds > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setTimerRunning(false);
                        setTimerSeconds(0);
                      }}
                      className="min-h-[36px] px-3 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-extrabold tabular-nums cursor-pointer"
                      title="Bấm để hủy hẹn giờ"
                    >
                      {formatMmSs(timerSeconds)} · Hủy
                    </button>
                  )}
                </div>
              </div>

              {/* Featured Official App Theme Song: SmartPlan Oi */}
              {(() => {
                const isThemePlaying = activeSoundTrack === OFFICIAL_THEME_SONG.id;
                return (
                  <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs">
                    <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-4">
                      <button
                        type="button"
                        onClick={() => handleToggleTrack(OFFICIAL_THEME_SONG.id)}
                        className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-2xl overflow-hidden shrink-0 border border-slate-200 bg-slate-900 group cursor-pointer self-start sm:self-center"
                        aria-label={isThemePlaying ? 'Tạm dừng ca khúc SmartPlan Ơi' : 'Phát ca khúc SmartPlan Ơi'}
                      >
                        <img
                          src={OFFICIAL_THEME_SONG.coverImage}
                          alt={OFFICIAL_THEME_SONG.fullTitle}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                        <div
                          className={`absolute inset-0 flex items-center justify-center transition ${
                            isThemePlaying ? 'bg-slate-950/45' : 'bg-slate-950/25 group-hover:bg-slate-950/45'
                          }`}
                        >
                          {isThemePlaying ? (
                            <div className="flex items-end gap-1 h-5">
                              <span className="w-1 h-5 bg-white rounded-full audio-eq-bar" />
                              <span
                                className="w-1 h-3.5 bg-emerald-300 rounded-full audio-eq-bar"
                                style={{ animationDelay: '0.18s' }}
                              />
                              <span
                                className="w-1 h-5 bg-white rounded-full audio-eq-bar"
                                style={{ animationDelay: '0.36s' }}
                              />
                            </div>
                          ) : (
                            <div className="w-10 h-10 rounded-full bg-white/95 text-emerald-700 flex items-center justify-center shadow-md">
                              <Play className="w-4 h-4 ml-0.5" />
                            </div>
                          )}
                        </div>
                      </button>

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700">
                          <span>Ca khúc chủ đề ứng dụng</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{OFFICIAL_THEME_SONG.durationLabel}</span>
                          {isThemePlaying && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-blue-700">Đang phát</span>
                            </>
                          )}
                        </div>
                        <h3 className="text-lg sm:text-xl font-extrabold text-slate-900 leading-tight">
                          {OFFICIAL_THEME_SONG.title}
                        </h3>
                        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                          {OFFICIAL_THEME_SONG.subtitle}
                        </p>

                        <div className="flex flex-wrap items-center gap-2 pt-2">
                          <button
                            type="button"
                            onClick={() => handleToggleTrack(OFFICIAL_THEME_SONG.id)}
                            className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer transition whitespace-nowrap ${
                              isThemePlaying
                                ? 'bg-blue-600 hover:bg-blue-700 text-white shadow-xs'
                                : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs'
                            }`}
                          >
                            {isThemePlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                            <span>{isThemePlaying ? 'Tạm dừng ca khúc' : 'Nghe ca khúc SmartPlan Ơi'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setShowThemeLyrics((prev) => !prev)}
                            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold cursor-pointer transition whitespace-nowrap"
                          >
                            {showThemeLyrics ? 'Ẩn lời bài hát' : 'Xem lời bài hát'}
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setActiveTab('video');
                              setShowThemeClip(true);
                            }}
                            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition whitespace-nowrap"
                          >
                            <Film className="w-3.5 h-3.5 text-emerald-600" />
                            <span>Xem MV</span>
                          </button>
                        </div>
                      </div>
                    </div>

                    {showThemeLyrics && (
                      <div className="px-4 sm:px-5 py-4 bg-slate-50/90 border-t border-slate-200 grid grid-cols-1 md:grid-cols-3 gap-4">
                        {OFFICIAL_THEME_SONG.lyricsSections.map((sec) => (
                          <div key={sec.label} className="space-y-1">
                            <p className="text-xs font-bold text-emerald-700">{sec.label}</p>
                            <div className="text-xs text-slate-700 leading-relaxed space-y-0.5">
                              {sec.lines.map((line) => (
                                <p key={line}>{line}</p>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Interactive Soundscape Cards + Local MP3 Custom Picker */}
              <input
                ref={customAudioInputRef}
                type="file"
                accept="audio/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) {
                    playCustomSoundFile(f);
                    showToast?.(`🎵 Đang phát nhạc từ máy: ${f.name.replace(/\.[^.]+$/, '')}`);
                  }
                }}
              />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {SOUND_TRACKS.filter((t) => t.id !== OFFICIAL_THEME_SONG.id).map((track) => {
                  const isPlaying = activeSoundTrack === track.id;
                  const seasonMatch = SEASON_THEMES.find((t) => t.id === track.seasonTag);
                  const TrackIcon =
                    track.audioUrl
                      ? Music2
                      : track.seasonTag === 'all'
                        ? Activity
                        : SEASON_ICONS[track.seasonTag];
                  return (
                    <button
                      key={track.id}
                      type="button"
                      onClick={() => handleToggleTrack(track.id)}
                      className={`p-4 rounded-2xl border text-left flex items-center gap-4 cursor-pointer transition-all ${
                        isPlaying
                          ? 'bg-blue-600 text-white border-blue-700 shadow-md'
                          : 'bg-white text-slate-900 border-[var(--season-border)] hover:border-[var(--season-border-strong)] hover:bg-[var(--season-surface-soft)]'
                      }`}
                    >
                      <div
                        className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 ${
                          isPlaying ? 'bg-white/20 text-white' : 'text-white shadow-xs'
                        }`}
                        style={
                          !isPlaying
                            ? { backgroundColor: seasonMatch?.swatchPrimary || 'var(--season-primary)' }
                            : undefined
                        }
                      >
                        {isPlaying ? (
                          <div className="flex items-end gap-1 h-5">
                            <span className="w-1 h-5 bg-white rounded-full audio-eq-bar" />
                            <span
                              className="w-1 h-4 bg-white rounded-full audio-eq-bar"
                              style={{ animationDelay: '0.2s' }}
                            />
                            <span
                              className="w-1 h-5 bg-white rounded-full audio-eq-bar"
                              style={{ animationDelay: '0.4s' }}
                            />
                          </div>
                        ) : (
                          <TrackIcon className="w-6 h-6" />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className={`text-xs font-semibold ${isPlaying ? 'text-white/85' : 'text-blue-700'}`}>
                          {track.moodLabel}
                        </p>
                        <h3 className={`text-base font-extrabold leading-snug ${isPlaying ? 'text-white' : 'text-slate-900'}`}>
                          {track.title}
                        </h3>
                        <p className={`text-xs leading-relaxed mt-0.5 ${isPlaying ? 'text-white/85' : 'text-slate-600'}`}>
                          {track.subtitle}
                        </p>
                      </div>

                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                          isPlaying
                            ? 'bg-white text-blue-700'
                            : 'bg-[var(--season-surface-soft)] text-blue-700'
                        }`}
                      >
                        {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
                      </div>
                    </button>
                  );
                })}

                {/* Custom Local MP3 / Chill Song Upload Card */}
                <button
                  type="button"
                  onClick={() => customAudioInputRef.current?.click()}
                  className={`p-4 rounded-2xl border-2 border-dashed text-left flex items-center gap-4 cursor-pointer transition-all ${
                    activeSoundTrack === 'custom_file'
                      ? 'bg-emerald-600 text-white border-emerald-700 shadow-md'
                      : 'bg-white text-slate-900 border-blue-300 hover:bg-blue-50/70'
                  }`}
                >
                  <div
                    className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 ${
                      activeSoundTrack === 'custom_file'
                        ? 'bg-white/20 text-white'
                        : 'bg-blue-100 text-blue-700'
                    }`}
                  >
                    <Upload className="w-6 h-6" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className={`text-xs font-semibold ${activeSoundTrack === 'custom_file' ? 'text-white/85' : 'text-emerald-700'}`}>
                      Tùy chọn cá nhân · MP3 / WAV / M4A
                    </p>
                    <h3 className={`text-base font-extrabold leading-snug truncate ${activeSoundTrack === 'custom_file' ? 'text-white' : 'text-slate-900'}`}>
                      {activeSoundTrack === 'custom_file' && customTrackTitle
                        ? customTrackTitle
                        : 'Mở Bài Nhạc Riêng Từ Máy'}
                    </h3>
                    <p className={`text-xs leading-relaxed mt-0.5 ${activeSoundTrack === 'custom_file' ? 'text-white/85' : 'text-slate-600'}`}>
                      Chọn bài nhạc không lời yêu thích trên máy (Lập Đông, Chill Lo-Fi...) để nghe lặp lại êm ái
                    </p>
                  </div>

                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      activeSoundTrack === 'custom_file'
                        ? 'bg-white text-emerald-700'
                        : 'bg-blue-50 text-blue-700'
                    }`}
                  >
                    <Music2 className="w-5 h-5" />
                  </div>
                </button>
              </div>

              <p className="text-xs text-slate-600 bg-white/80 border border-[var(--season-border)] rounded-xl px-4 py-3">
                Giai điệu piano, guitar &amp; kalimba được hòa âm qua tiếng vang phòng ấm (không tạp âm, không tiếng rè) hoặc thầy cô có thể mở trực tiếp file nhạc MP3 riêng trên thiết bị.
              </p>
            </div>
          )}

          {/* TAB 2: VIDEO THEATER & 4-SEASON ARTWORK SLIDESHOW */}
          {activeTab === 'video' && (
            <div className="space-y-6">
              {/* Official App Theme Song Entertainment Stage */}
              <div className="bg-white rounded-2xl border border-[var(--season-border)] overflow-hidden shadow-xs">
                <div className="px-5 py-4 border-b border-[var(--season-border)] flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-emerald-700">
                      Ca khúc chính thức PE SmartPlan · {OFFICIAL_THEME_SONG.durationLabel}
                    </p>
                    <h3 className="text-base sm:text-lg font-extrabold text-slate-900 mt-0.5">
                      {OFFICIAL_THEME_SONG.fullTitle}
                    </h3>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (themeVideoRef.current && !themeVideoRef.current.paused) {
                          themeVideoRef.current.pause();
                        }
                        handleToggleTrack(OFFICIAL_THEME_SONG.id);
                      }}
                      className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      {activeSoundTrack === OFFICIAL_THEME_SONG.id ? (
                        <Pause className="w-4 h-4" />
                      ) : (
                        <Play className="w-4 h-4" />
                      )}
                      <span>
                        {activeSoundTrack === OFFICIAL_THEME_SONG.id ? 'Tạm dừng nhạc' : 'Phát nhạc nền'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowThemeClip((prev) => !prev)}
                      className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <Film className="w-4 h-4 text-blue-600" />
                      <span>{showThemeClip ? 'Thu gọn video MV' : 'Xem video MV'}</span>
                    </button>
                  </div>
                </div>

                <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                  {/* Cover Portrait & Quick Story */}
                  <div className="lg:col-span-4 flex flex-col items-center text-center space-y-3">
                    <div className="relative w-full max-w-[240px] aspect-square rounded-2xl overflow-hidden border border-slate-200 shadow-sm bg-slate-900">
                      <img
                        src={OFFICIAL_THEME_SONG.coverImage}
                        alt={OFFICIAL_THEME_SONG.fullTitle}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                      {activeSoundTrack === OFFICIAL_THEME_SONG.id && (
                        <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-slate-950/85 via-slate-950/40 to-transparent flex items-center justify-between text-white">
                          <span className="text-xs font-bold">Đang phát · SmartPlan Ơi</span>
                          <div className="flex items-end gap-0.5 h-3.5">
                            <span className="w-1 h-3.5 bg-emerald-400 rounded-full audio-eq-bar" />
                            <span
                              className="w-1 h-2.5 bg-emerald-300 rounded-full audio-eq-bar"
                              style={{ animationDelay: '0.18s' }}
                            />
                            <span
                              className="w-1 h-3.5 bg-emerald-400 rounded-full audio-eq-bar"
                              style={{ animationDelay: '0.36s' }}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed max-w-[240px]">
                      Giai điệu tươi vui thư giãn bên ly cà phê Sài Gòn — tiếp thêm cảm hứng cho mỗi giờ soạn giáo án GDTC.
                    </p>
                  </div>

                  {/* Lyrics Showcase */}
                  <div className="lg:col-span-8 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                      {OFFICIAL_THEME_SONG.lyricsSections.map((sec) => (
                        <div
                          key={sec.label}
                          className="rounded-xl bg-[var(--season-surface-soft)] border border-[var(--season-border)] p-3.5 space-y-1.5"
                        >
                          <p className="text-xs font-extrabold text-emerald-700">{sec.label}</p>
                          <div className="text-xs text-slate-700 leading-relaxed space-y-1">
                            {sec.lines.map((line) => (
                              <p key={line}>{line}</p>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>

                    {showThemeClip && (
                      <div className="rounded-2xl bg-slate-950 p-3 sm:p-4 flex flex-col items-center gap-2">
                        <video
                          ref={themeVideoRef}
                          src={OFFICIAL_THEME_SONG.videoUrl}
                          poster={OFFICIAL_THEME_SONG.coverImage}
                          controls
                          controlsList="nodownload noremoteplayback"
                          disablePictureInPicture
                          playsInline
                          preload="metadata"
                          onPlay={() => {
                            if (activeSoundTrack) stopSoundTrack();
                          }}
                          className="w-full max-w-[300px] max-h-[460px] rounded-xl bg-black shadow-lg"
                        >
                          Trình duyệt chưa hỗ trợ phát trực tiếp video MP4.
                        </video>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Bundled HD Video Player */}
              <div className="bg-white rounded-2xl border border-[var(--season-border)] overflow-hidden shadow-xs">
                <div className="px-5 py-3.5 border-b border-[var(--season-border)] flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-extrabold text-slate-900">
                      Video Giới Thiệu &amp; Trải Nghiệm PE SmartPlan 2.0
                    </h3>
                    <p className="text-xs text-slate-600">
                      Thước phim trực quan về quy trình soạn giảng GDTC thông minh chuẩn GDPT 2018
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const v = videoRef.current;
                      if (!v) return;
                      if (v.paused) {
                        if (activeSoundTrack) stopSoundTrack();
                        v.play().catch(() => {});
                      } else {
                        v.pause();
                      }
                    }}
                    className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Play className="w-4 h-4" />
                    <span>Phát / Tạm dừng</span>
                  </button>
                </div>
                <div className="bg-slate-950 p-3 sm:p-5 flex justify-center">
                  <video
                    ref={videoRef}
                    src="/assets/aistudio/smartplan_gdtc_pro_gioi_thieu_15413708.mp4"
                    poster={seasonMeta.bannerImage}
                    controls
                    controlsList="nodownload noremoteplayback"
                    disablePictureInPicture
                    draggable={false}
                    onContextMenu={(e) => e.preventDefault()}
                    onPlay={() => {
                      if (activeSoundTrack) stopSoundTrack();
                    }}
                    playsInline
                    preload="metadata"
                    className="w-full max-w-3xl aspect-video rounded-xl bg-black shadow-lg select-none"
                  >
                    Trình duyệt chưa hỗ trợ phát trực tiếp video MP4.
                  </video>
                </div>
              </div>

              {/* 4-Season Visual Gallery Slide Show + Uplifting Quote */}
              <div className="bg-white rounded-2xl border border-[var(--season-border)] p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-extrabold text-slate-900">
                      Bộ Sưu Tập Tranh Minh Họa Sân Trường 4 Mùa
                    </h3>
                    <p className="text-xs text-slate-600">
                      Trượt xem 4 không gian sân tập GDTC tiểu học và chuyển nhanh chủ đề ứng dụng
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setGalleryIdx((prev) => (prev - 1 + SEASON_THEMES.length) % SEASON_THEMES.length)
                      }
                      className="min-h-[38px] min-w-[38px] rounded-xl border border-[var(--season-border)] bg-slate-50 hover:bg-blue-50 text-slate-700 flex items-center justify-center cursor-pointer"
                      aria-label="Ảnh trước"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setGalleryIdx((prev) => (prev + 1) % SEASON_THEMES.length)}
                      className="min-h-[38px] min-w-[38px] rounded-xl border border-[var(--season-border)] bg-slate-50 hover:bg-blue-50 text-slate-700 flex items-center justify-center cursor-pointer"
                      aria-label="Ảnh tiếp theo"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="relative rounded-2xl overflow-hidden aspect-video bg-slate-900 border border-[var(--season-border)]">
                  <img
                    key={currentGallery.id}
                    src={currentGallery.bannerImage}
                    alt={currentGallery.heroTitle}
                    referrerPolicy="no-referrer"
                    decoding="async"
                    className="w-full h-full object-cover hero-slide-fade"
                  />
                  <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5 bg-gradient-to-t from-black/85 via-black/45 to-transparent text-white flex flex-wrap items-end justify-between gap-3">
                    <div className="max-w-xl">
                      <p className="text-xs font-bold text-amber-300">{currentGallery.name}</p>
                      <h4 className="text-base sm:text-lg font-extrabold leading-snug">
                        {currentGallery.heroTitle}
                      </h4>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSeason(currentGallery.id);
                        showToast?.(`Đã đổi giao diện sang ${currentGallery.name}!`);
                      }}
                      style={{ backgroundColor: currentGallery.swatchPrimary }}
                      className="min-h-[38px] px-4 py-1.5 rounded-xl text-white text-xs font-bold shadow-md hover:brightness-110 cursor-pointer"
                    >
                      {season === currentGallery.id ? 'Đang dùng chủ đề này' : `Dùng chủ đề ${currentGallery.shortLabel}`}
                    </button>
                  </div>
                </div>

                {/* Quote Inspiration Bar */}
                <div className="rounded-2xl bg-[var(--season-surface-soft)] border border-[var(--season-border)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <Quote className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-bold text-slate-900 leading-relaxed">
                        “{currentQuote.text}”
                      </p>
                      <p className="text-xs text-slate-600 mt-0.5">{currentQuote.author}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setQuoteIdx((prev) => (prev + 1) % TEACHER_QUOTES.length)}
                    className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-white hover:bg-blue-50 text-blue-700 border border-[var(--season-border)] text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Lời chúc tiếp</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: 60-SECOND GUIDED BREAK & CALM BREATHING */}
          {activeTab === 'break' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Calm 4-4-6 Breathing Visualizer */}
              <div className="bg-white rounded-2xl border border-[var(--season-border)] p-5 sm:p-6 flex flex-col items-center text-center justify-between space-y-5">
                <div>
                  <h3 className="text-lg font-extrabold text-slate-900">
                    Hít Thở Điều Hòa 4 – 4 – 6
                  </h3>
                  <p className="text-xs text-slate-600 mt-1">
                    Nhịp thở giúp hạ nhịp tim và xua tan mệt mỏi chỉ sau 3 chu kỳ
                  </p>
                </div>

                <div className="relative w-52 h-52 flex items-center justify-center my-2">
                  <div
                    className="absolute w-36 h-36 rounded-full"
                    style={{
                      background: `radial-gradient(circle, var(--season-primary) 0%, var(--season-hero-to) 100%)`,
                      boxShadow: '0 12px 35px rgba(15, 23, 42, 0.16)',
                      transform: `scale(${
                        !breathRunning
                          ? 0.92
                          : breathPhase === 'inhale' || breathPhase === 'hold'
                          ? 1.25
                          : 0.82
                      })`,
                      opacity: breathRunning ? 0.95 : 0.75,
                      transition: `transform ${breathPhase === 'exhale' ? 5.5 : 3.6}s ease-in-out, opacity 0.6s ease-in-out`,
                    }}
                  />
                  <div className="relative z-10 text-white">
                    <p className="text-xs font-bold tracking-wide opacity-90">
                      {!breathRunning
                        ? 'Sẵn sàng'
                        : breathPhase === 'inhale'
                        ? 'Hít vào chậm'
                        : breathPhase === 'hold'
                        ? 'Giữ hơi nhẹ'
                        : 'Thở ra êm'}
                    </p>
                    <p className="text-4xl font-extrabold tabular-nums mt-1">
                      {breathRunning ? `${breathCountdown}s` : '4·4·6'}
                    </p>
                  </div>
                </div>

                <div className="w-full space-y-2.5">
                  <p className="text-xs font-semibold text-slate-600 tabular-nums">
                    Đã hoàn thành: <strong className="text-blue-700">{breathCycles}</strong> chu kỳ thở sâu
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      if (breathRunning) {
                        setBreathRunning(false);
                      } else {
                        setBreathPhase('inhale');
                        setBreathCountdown(4);
                        setBreathRunning(true);
                        ambientSoundEngine.playGentleChime(false);
                      }
                    }}
                    className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {breathRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                    <span>{breathRunning ? 'Tạm dừng bài thở' : 'Bắt đầu thở sâu cùng nhịp'}</span>
                  </button>
                </div>
              </div>

              {/* 60-Second Teacher Desk-Stretch Guide */}
              <div className="bg-white rounded-2xl border border-[var(--season-border)] p-5 sm:p-6 flex flex-col justify-between space-y-4">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-lg font-extrabold text-slate-900">
                      Giãn Cơ Nhanh 60 Giây Tại Bàn
                    </h3>
                    <span className="text-xs font-extrabold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-lg tabular-nums">
                      Bước {stretchStepIdx + 1}/{DESK_STRETCH_STEPS.length}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1">
                    5 động tác nhẹ nhàng dành riêng cho giáo viên soạn giáo án lâu trên máy tính
                  </p>
                </div>

                {stretchDone ? (
                  <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-5 text-center space-y-2 my-auto">
                    <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
                    <h4 className="text-base font-extrabold text-emerald-950">
                      Hoàn thành trọn 60 giây thư giãn!
                    </h4>
                    <p className="text-xs text-emerald-800 leading-relaxed">
                      Cơ cổ, vai gáy và đôi mắt của thầy cô đã được nạp lại năng lượng tích cực.
                    </p>
                  </div>
                ) : (
                  <div className="rounded-2xl bg-[var(--season-surface-soft)] border border-[var(--season-border)] p-4 sm:p-5 space-y-3 my-auto">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-base font-extrabold text-slate-900">
                        {currentStretch.title}
                      </h4>
                      <span className="text-2xl font-extrabold text-blue-700 tabular-nums">
                        {stretchSecLeft}s
                      </span>
                    </div>
                    <p className="text-sm text-slate-800 leading-relaxed">
                      {currentStretch.guide}
                    </p>
                    <p className="text-xs font-semibold text-blue-800">
                      Tác dụng: {currentStretch.benefit}
                    </p>
                    <div className="w-full h-2 rounded-full bg-white overflow-hidden border border-[var(--season-border)]">
                      <div
                        className="h-full bg-blue-600 transition-all duration-300"
                        style={{
                          width: `${((currentStretch.duration - stretchSecLeft) / currentStretch.duration) * 100}%`,
                        }}
                      />
                    </div>
                  </div>
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (stretchRunning) {
                        setStretchRunning(false);
                      } else if (stretchDone) {
                        startStretchCoach();
                      } else {
                        setStretchRunning(true);
                      }
                    }}
                    className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {stretchRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                    <span>
                      {stretchRunning
                        ? 'Tạm dừng'
                        : stretchDone
                        ? 'Tập lại 60 giây'
                        : 'Bắt đầu giãn cơ 60s'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const next = (stretchStepIdx + 1) % DESK_STRETCH_STEPS.length;
                      setStretchDone(false);
                      setStretchStepIdx(next);
                      setStretchSecLeft(DESK_STRETCH_STEPS[next].duration);
                    }}
                    className="min-h-[44px] px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-sm cursor-pointer"
                  >
                    Động tác tiếp
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/** Compact floating bar shown ONLY while relaxation audio is actively playing across tabs */
export const FloatingMiniAudioBar: React.FC<{
  onOpenLounge: () => void;
}> = ({ onOpenLounge }) => {
  const { activeSoundTrack, customTrackTitle, stopSoundTrack } = useSeasonTheme();

  if (!activeSoundTrack) return null;
  const meta = SOUND_TRACKS.find((t) => t.id === activeSoundTrack);
  const displayTitle =
    activeSoundTrack === 'custom_file' && customTrackTitle
      ? customTrackTitle
      : meta?.title || 'Nhạc nền thư giãn';

  return (
    <div className="fixed bottom-[76px] md:bottom-5 left-3 md:left-5 z-40 no-print">
      <div className="bg-blue-950/95 text-white border border-blue-700/60 backdrop-blur-md rounded-2xl shadow-xl px-3.5 py-2 flex items-center gap-3">
        <div className="flex items-end gap-0.5 h-4 shrink-0">
          <span className="w-1 h-4 bg-emerald-400 rounded-full audio-eq-bar" />
          <span
            className="w-1 h-3 bg-emerald-300 rounded-full audio-eq-bar"
            style={{ animationDelay: '0.18s' }}
          />
          <span
            className="w-1 h-4 bg-emerald-400 rounded-full audio-eq-bar"
            style={{ animationDelay: '0.36s' }}
          />
        </div>
        <button
          type="button"
          onClick={onOpenLounge}
          className="text-left min-w-0 cursor-pointer hover:opacity-90"
        >
          <p className="text-xs font-extrabold leading-tight max-w-[170px] truncate">
            {displayTitle}
          </p>
          <p className="text-[10.5px] text-white/75 leading-tight">Bấm để mở Góc Thư Giãn</p>
        </button>
        <button
          type="button"
          onClick={stopSoundTrack}
          className="min-h-[30px] min-w-[30px] rounded-xl bg-white/15 hover:bg-white/25 text-white flex items-center justify-center shrink-0 cursor-pointer"
          title="Tắt nhạc nền"
          aria-label="Tắt nhạc nền"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
