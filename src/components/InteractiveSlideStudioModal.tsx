/**
 * Interactive Classroom Slide Studio & Live TV Presenter Modal
 * Serves all 3 school levels (Tiểu học 1–5 · THCS 6–9 · THPT 10–12) with
 * age-calibrated Visual/Text ratios, clickable classroom mini-games, built-in
 * countdown timer + team scoreboard, live image/text customization, and 1-click
 * export to interactive .PPTX (PowerPoint & Google Slides compatible).
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Download,
  Maximize2,
  Minimize2,
  ChevronLeft,
  ChevronRight,
  Timer,
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Edit3,
  Upload,
  CheckCircle2,
  AlertCircle,
  Trophy,
  Plus,
  Loader2,
  MonitorPlay,
} from 'lucide-react';
import {
  ClassroomSlideDeck,
  MysteryChallengeBox,
  SlideQuizItem,
} from '../data/interactiveSlideBuilder';
import { LEVEL_VISUAL_THEMES } from '../utils/slideVisualGenerator';
import { exportClassroomDeckToPptx } from '../utils/pptxSlideExporter';

interface InteractiveSlideStudioModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialDeck: ClassroomSlideDeck;
  showToast?: (msg: string) => void;
}

type StageId =
  | 'cover'
  | 'warmup'
  | 'demo'
  | 'quiz1'
  | 'quiz2'
  | 'mystery'
  | 'game'
  | 'cooldown';

const STAGES: { id: StageId; num: string; label: string }[] = [
  { id: 'cover', num: '01', label: 'Trang bìa' },
  { id: 'warmup', num: '02', label: 'Khởi động & Mục tiêu' },
  { id: 'demo', num: '03', label: 'Kênh hình Thị phạm' },
  { id: 'quiz1', num: '04', label: 'Mini-game Câu 1' },
  { id: 'quiz2', num: '05', label: 'Mini-game Câu 2' },
  { id: 'mystery', num: '06', label: '6 Ô Thử thách' },
  { id: 'game', num: '07', label: 'Trò chơi Vận động' },
  { id: 'cooldown', num: '08', label: 'Thả lỏng & Khen thưởng' },
];

function playFeedbackTone(kind: 'correct' | 'wrong' | 'tick' | 'box', muted: boolean) {
  if (muted || typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (kind === 'correct') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.setValueAtTime(659.25, now + 0.09);
      osc.frequency.setValueAtTime(783.99, now + 0.18);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
      osc.start(now);
      osc.stop(now + 0.42);
    } else if (kind === 'wrong') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(280, now);
      osc.frequency.linearRampToValueAtTime(210, now + 0.24);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.start(now);
      osc.stop(now + 0.28);
    } else if (kind === 'box') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.setValueAtTime(587.33, now + 0.08);
      gain.gain.setValueAtTime(0.13, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.start(now);
      osc.stop(now + 0.22);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, now);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.start(now);
      osc.stop(now + 0.12);
    }
  } catch {
    // ignore audio errors
  }
}

export const InteractiveSlideStudioModal: React.FC<InteractiveSlideStudioModalProps> = ({
  isOpen,
  onClose,
  initialDeck,
  showToast,
}) => {
  const [deck, setDeck] = useState<ClassroomSlideDeck>(initialDeck);
  const [stageIdx, setStageIdx] = useState<number>(0);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [isEditDrawerOpen, setIsEditDrawerOpen] = useState<boolean>(false);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(false);

  // Interactive Quiz State
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, 'A' | 'B' | 'C' | 'D' | null>>({});

  // Interactive 6-Box Mystery Game State
  const [activeBox, setActiveBox] = useState<MysteryChallengeBox | null>(null);
  const [openedBoxes, setOpenedBoxes] = useState<number[]>([]);

  // Classroom Countdown Timer & Team Scoreboard
  const [timerSec, setTimerSec] = useState<number>(30);
  const [isTimerRunning, setIsTimerRunning] = useState<boolean>(false);
  const [teamScores, setTeamScores] = useState<number[]>([0, 0, 0, 0]);
  const [showScoreboard, setShowScoreboard] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setDeck(initialDeck);
    setStageIdx(0);
    setSelectedAnswers({});
    setActiveBox(null);
    setOpenedBoxes([]);
    setIsTimerRunning(false);
    setTimerSec(initialDeck.warmupDurationSec || 30);
  }, [initialDeck]);

  // Countdown tick
  useEffect(() => {
    if (!isTimerRunning) return;
    if (timerSec <= 0) {
      setIsTimerRunning(false);
      playFeedbackTone('correct', isMuted);
      return;
    }
    const id = window.setInterval(() => {
      setTimerSec((prev) => {
        if (prev <= 1) {
          setIsTimerRunning(false);
          playFeedbackTone('correct', isMuted);
          return 0;
        }
        if (prev <= 4) playFeedbackTone('tick', isMuted);
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [isTimerRunning, timerSec, isMuted]);

  // Keyboard navigation when presenting
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (isEditDrawerOpen) return;
      if (e.key === 'ArrowRight') {
        setActiveBox(null);
        setStageIdx((p) => Math.min(STAGES.length - 1, p + 1));
      } else if (e.key === 'ArrowLeft') {
        setActiveBox(null);
        setStageIdx((p) => Math.max(0, p - 1));
      } else if (e.key === 'Escape') {
        if (activeBox) {
          setActiveBox(null);
        } else if (isFullscreen) {
          setIsFullscreen(false);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, isEditDrawerOpen, isFullscreen, activeBox, onClose]);

  const handleExportPptx = useCallback(async () => {
    setIsExporting(true);
    try {
      const fileName = await exportClassroomDeckToPptx(deck);
      showToast?.(
        `Đã tải "${fileName}"! Thầy cô mở bằng PowerPoint hoặc tải lên Google Drive → Google Slides để chiếu tương tác ngay.`
      );
    } catch (err) {
      console.error('PPTX export error:', err);
      showToast?.('Không thể xuất file .PPTX lúc này. Vui lòng thử lại.');
    } finally {
      setIsExporting(false);
    }
  }, [deck, showToast]);

  const handleUploadDemoImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) return;
      setDeck((prev) => ({
        ...prev,
        demoImageUrl: result,
        coverImageUrl: result,
        quizItems: prev.quizItems.map((q, idx) => (idx === 0 ? { ...q, imageUrl: result } : q)),
      }));
      showToast?.('Đã cập nhật hình ảnh minh họa mới cho bộ Slide!');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  useEffect(() => {
    if (!isOpen || typeof document === 'undefined') return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const theme = LEVEL_VISUAL_THEMES[deck.level];
  const isPrimary = deck.level === 'primary';
  const isThpt = deck.level === 'thpt';
  const currentStage = STAGES[stageIdx];

  const handlePickQuizAnswer = (quiz: SlideQuizItem, letter: 'A' | 'B' | 'C' | 'D') => {
    setSelectedAnswers((prev) => ({ ...prev, [quiz.id]: letter }));
    playFeedbackTone(letter === quiz.correctLetter ? 'correct' : 'wrong', isMuted);
  };

  const handleOpenBox = (box: MysteryChallengeBox) => {
    setActiveBox(box);
    setOpenedBoxes((prev) => (prev.includes(box.boxNumber) ? prev : [...prev, box.boxNumber]));
    setTimerSec(box.durationSec);
    setIsTimerRunning(false);
    playFeedbackTone('box', isMuted);
  };

  const renderQuizStage = (quiz: SlideQuizItem, qNum: number) => {
    const picked = selectedAnswers[quiz.id];
    const isCorrect = picked === quiz.correctLetter;
    const optBg: Record<'A' | 'B' | 'C' | 'D', string> = {
      A: 'bg-sky-600 hover:bg-sky-700',
      B: 'bg-emerald-600 hover:bg-emerald-700',
      C: 'bg-orange-600 hover:bg-orange-700',
      D: 'bg-indigo-600 hover:bg-indigo-700',
    };

    return (
      <div className="h-full flex flex-col gap-4">
        <div className="rounded-xl bg-slate-900 text-white px-5 py-3.5 flex items-center justify-between gap-4">
          <p className={`${isPrimary ? 'text-lg md:text-xl' : 'text-base md:text-lg'} font-bold leading-snug`}>
            Câu {qNum}: {quiz.question}
          </p>
          {picked && (
            <button
              type="button"
              onClick={() => setSelectedAnswers((prev) => ({ ...prev, [quiz.id]: null }))}
              className="px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              Chọn lại
            </button>
          )}
        </div>

        <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
          <div className="md:col-span-5 bg-white rounded-xl border border-slate-200 p-3 flex flex-col justify-between">
            <div className="flex-1 min-h-0 flex items-center justify-center overflow-hidden rounded-lg bg-slate-50">
              <img
                src={quiz.imageUrl}
                alt={quiz.imageCaption}
                referrerPolicy="no-referrer"
                className="max-h-full max-w-full object-contain"
              />
            </div>
            <p className="text-xs font-semibold text-slate-500 text-center mt-2 truncate">
              {quiz.imageCaption}
            </p>
          </div>

          <div className="md:col-span-7 flex flex-col justify-between gap-2.5">
            {quiz.options.map((opt) => {
              const isPickedThis = picked === opt.letter;
              const showRight = isPickedThis && isCorrect;
              const showWrong = isPickedThis && !isCorrect;
              return (
                <button
                  key={opt.letter}
                  type="button"
                  onClick={() => handlePickQuizAnswer(quiz, opt.letter)}
                  className={`flex-1 min-h-[54px] px-4 py-2.5 rounded-xl text-left text-white font-bold transition cursor-pointer flex items-center gap-3.5 ${
                    showRight
                      ? 'bg-emerald-600 ring-4 ring-emerald-300'
                      : showWrong
                        ? 'bg-rose-600 ring-4 ring-rose-300'
                        : optBg[opt.letter]
                  }`}
                >
                  <span className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center text-base font-extrabold shrink-0">
                    {opt.letter}
                  </span>
                  <span className={`${isPrimary ? 'text-base' : 'text-sm md:text-[15px]'} leading-snug`}>
                    {opt.text}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {picked && (
          <div
            className={`rounded-xl px-4 py-3 border flex items-center justify-between gap-3 ${
              isCorrect
                ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                : 'bg-amber-50 border-amber-300 text-amber-900'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              {isCorrect ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              ) : (
                <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
              )}
              <p className="text-sm font-semibold">
                {isCorrect
                  ? `Chính xác! ${quiz.explanation}`
                  : 'Chưa đúng rồi — thầy/cô mời bạn khác hoặc cả tổ quan sát lại hình và chọn lại nhé!'}
              </p>
            </div>
            {isCorrect && stageIdx < STAGES.length - 1 && (
              <button
                type="button"
                onClick={() => setStageIdx((s) => Math.min(STAGES.length - 1, s + 1))}
                className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
              >
                Trang tiếp theo
              </button>
            )}
          </div>
        )}
      </div>
    );
  };

  const renderSlideCanvas = () => {
    switch (currentStage.id) {
      case 'cover':
        return (
          <div
            className={`h-full rounded-2xl p-6 md:p-8 grid grid-cols-1 md:grid-cols-12 gap-6 items-center ${
              isThpt ? 'bg-slate-900 text-white' : isPrimary ? 'bg-[#FFFBF2] text-slate-900' : 'bg-slate-50 text-slate-900'
            }`}
          >
            <div className={`${isPrimary ? 'md:col-span-5' : isThpt ? 'md:col-span-6' : 'md:col-span-6'} flex flex-col gap-4`}>
              <div className={`text-xs font-semibold flex items-center gap-2 ${isThpt ? 'text-emerald-400' : 'text-sky-700'}`}>
                <span>{theme.label}</span>
                <span aria-hidden="true">·</span>
                <span>{deck.gradeLabel}</span>
                <span aria-hidden="true">·</span>
                <span>Tuần {deck.week} ({deck.periodLabel})</span>
              </div>
              <h2 className={`${isPrimary ? 'text-3xl md:text-4xl' : 'text-2xl md:text-3xl'} font-extrabold leading-tight text-balance`}>
                {deck.lessonTitle}
              </h2>
              <p className={`${isPrimary ? 'text-base' : 'text-sm md:text-base'} ${isThpt ? 'text-slate-300' : 'text-slate-600'}`}>
                {deck.coverTagline}
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => setStageIdx(1)}
                  className={`px-5 py-3 rounded-xl font-bold text-sm text-white transition cursor-pointer inline-flex items-center gap-2 ${
                    isPrimary
                      ? 'bg-orange-600 hover:bg-orange-700'
                      : isThpt
                        ? 'bg-emerald-600 hover:bg-emerald-700'
                        : 'bg-blue-600 hover:bg-blue-700'
                  }`}
                >
                  <span>Bắt đầu giờ học</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
              <p className={`text-xs pt-2 ${isThpt ? 'text-slate-400' : 'text-slate-500'}`}>
                {deck.schoolName} · GV: {deck.teacherName} · {deck.dateRange}
              </p>
            </div>
            <div className={`${isPrimary ? 'md:col-span-7' : 'md:col-span-6'} h-full max-h-[420px] bg-white rounded-2xl border border-slate-200 p-3 flex items-center justify-center`}>
              <img
                src={deck.coverImageUrl}
                alt={deck.lessonTitle}
                referrerPolicy="no-referrer"
                className="max-h-full max-w-full object-contain rounded-lg"
              />
            </div>
          </div>
        );

      case 'warmup':
        return (
          <div className="h-full grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch">
            <div className={`${isPrimary ? 'md:col-span-7' : isThpt ? 'md:col-span-5' : 'md:col-span-6'} bg-white rounded-2xl border border-slate-200 p-3 flex flex-col justify-between`}>
              <div className="flex-1 min-h-0 flex items-center justify-center overflow-hidden rounded-xl bg-slate-50">
                <img
                  src={deck.warmupImageUrl}
                  alt={deck.warmupTitle}
                  referrerPolicy="no-referrer"
                  className="max-h-full max-w-full object-contain"
                />
              </div>
              <p className="text-xs font-semibold text-slate-500 text-center mt-2">
                {deck.warmupTitle}
              </p>
            </div>

            <div className={`${isPrimary ? 'md:col-span-5' : isThpt ? 'md:col-span-7' : 'md:col-span-6'} flex flex-col gap-4 justify-between`}>
              <div className="bg-white rounded-2xl border border-slate-200 p-4 flex-1">
                <h3 className="text-xs font-bold text-orange-600 mb-3">
                  {isPrimary ? 'Nhịp khởi động nhanh' : 'Trình tự khởi động'}
                </h3>
                <ol className="space-y-2.5">
                  {deck.warmupSteps.map((step, idx) => (
                    <li key={idx} className={`flex items-start gap-2.5 ${isPrimary ? 'text-base font-bold' : 'text-sm font-medium'} text-slate-800`}>
                      <span className="w-6 h-6 rounded-full bg-orange-100 text-orange-700 font-extrabold text-xs flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                        {idx + 1}
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="bg-sky-50/70 rounded-2xl border border-sky-200 p-4 flex-1">
                <h3 className="text-xs font-bold text-sky-800 mb-3">
                  {isPrimary ? 'Mục tiêu hôm nay của chúng mình' : 'Mục tiêu chinh phục tiết học'}
                </h3>
                <ul className="space-y-2">
                  {deck.studentGoals.map((goal, idx) => (
                    <li key={idx} className={`flex items-start gap-2 ${isPrimary ? 'text-[15px] font-semibold' : 'text-sm'} text-slate-800`}>
                      <CheckCircle2 className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                      <span>{goal}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        );

      case 'demo':
        return (
          <div className="h-full grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch">
            {/* Strict age-calibrated column split! Primary 8:4, THCS 7:5, THPT 5:7 */}
            <div
              className={`${
                isPrimary ? 'md:col-span-8' : isThpt ? 'md:col-span-5' : 'md:col-span-7'
              } bg-white rounded-2xl border border-slate-200 p-3 flex flex-col justify-between`}
            >
              <div className="flex-1 min-h-0 flex items-center justify-center overflow-hidden rounded-xl bg-slate-50">
                <img
                  src={deck.demoImageUrl}
                  alt={deck.demoImageCaption}
                  referrerPolicy="no-referrer"
                  className="max-h-full max-w-full object-contain"
                />
              </div>
              <div className="mt-2.5 flex items-center justify-between gap-2 px-1">
                <p className="text-xs font-semibold text-slate-600 truncate">{deck.demoImageCaption}</p>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="text-xs font-semibold text-sky-700 hover:text-sky-900 inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Đổi hình</span>
                </button>
              </div>
            </div>

            <div
              className={`${
                isPrimary ? 'md:col-span-4' : isThpt ? 'md:col-span-7' : 'md:col-span-5'
              } flex flex-col justify-between gap-2.5`}
            >
              <div className="space-y-2.5">
                {deck.demoKeyCues.slice(0, isPrimary ? 3 : 4).map((cue, idx) => (
                  <div key={idx} className="bg-white rounded-xl border border-slate-200 p-3 flex items-start gap-3">
                    <span
                      className={`w-7 h-7 rounded-full text-white font-extrabold text-sm flex items-center justify-center shrink-0 tabular-nums ${
                        isThpt ? 'bg-emerald-600' : isPrimary ? 'bg-sky-600' : 'bg-blue-600'
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <p className={`${isPrimary ? 'text-base font-bold' : 'text-sm font-medium'} text-slate-800 leading-snug`}>
                      {cue}
                    </p>
                  </div>
                ))}
              </div>
              <div className="rounded-xl bg-amber-50 border border-amber-300 px-3.5 py-3 text-xs md:text-sm font-semibold text-amber-900">
                {deck.commonMistakeNote}
              </div>
            </div>
          </div>
        );

      case 'quiz1':
        return renderQuizStage(deck.quizItems[0], 1);

      case 'quiz2':
        return renderQuizStage(deck.quizItems[1], 2);

      case 'mystery': {
        const boxGradients = [
          'bg-sky-600 hover:bg-sky-700',
          'bg-orange-600 hover:bg-orange-700',
          'bg-emerald-600 hover:bg-emerald-700',
          'bg-indigo-600 hover:bg-indigo-700',
          'bg-amber-600 hover:bg-amber-700',
          'bg-teal-600 hover:bg-teal-700',
        ];
        if (activeBox) {
          return (
            <div className="h-full flex flex-col justify-between gap-4">
              <div className="flex items-center justify-between">
                <div className="text-sm font-bold text-slate-700">
                  Ô số {activeBox.boxNumber} · {activeBox.tag} · +{activeBox.points} điểm
                </div>
                <button
                  type="button"
                  onClick={() => setActiveBox(null)}
                  className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Quay lại Bảng 6 Ô</span>
                </button>
              </div>

              <div className="flex-1 bg-white rounded-2xl border-2 border-sky-200 p-6 md:p-10 flex flex-col items-center justify-center text-center gap-4">
                <p className="text-xs font-bold text-orange-600">
                  Nhiệm vụ Ô số {activeBox.boxNumber} ({activeBox.durationSec} giây)
                </p>
                <p className={`${isPrimary ? 'text-2xl md:text-3xl' : 'text-xl md:text-2xl'} font-extrabold text-slate-900 max-w-3xl leading-snug text-balance`}>
                  {activeBox.prompt}
                </p>
                <div className="mt-2 rounded-xl bg-amber-50 border border-amber-200 px-4 py-2.5 text-sm font-semibold text-amber-900 max-w-2xl">
                  Gợi ý: {activeBox.hint}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2">
                <span className="text-xs font-semibold text-slate-500 mr-1">Cộng điểm nhanh:</span>
                {teamScores.map((score, tIdx) => (
                  <button
                    key={tIdx}
                    type="button"
                    onClick={() => {
                      setTeamScores((prev) => prev.map((s, i) => (i === tIdx ? s + activeBox.points : s)));
                      playFeedbackTone('correct', isMuted);
                      showToast?.(`Đã cộng +${activeBox.points} điểm cho Tổ ${tIdx + 1}!`);
                    }}
                    className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold tabular-nums cursor-pointer"
                  >
                    + Tổ {tIdx + 1} ({score})
                  </button>
                ))}
              </div>
            </div>
          );
        }

        return (
          <div className="h-full flex flex-col gap-4">
            <div className="text-center">
              <h3 className={`${isPrimary ? 'text-2xl' : 'text-xl'} font-extrabold text-slate-900`}>
                {deck.mysteryGameTitle}
              </h3>
              <p className="text-sm text-slate-600 mt-0.5">{deck.mysteryGameSubtitle}</p>
            </div>
            <div className="flex-1 grid grid-cols-2 md:grid-cols-3 gap-4">
              {deck.mysteryBoxes.map((box, idx) => {
                const isOpened = openedBoxes.includes(box.boxNumber);
                return (
                  <button
                    key={box.boxNumber}
                    type="button"
                    onClick={() => handleOpenBox(box)}
                    className={`rounded-2xl p-5 text-white flex flex-col items-center justify-center text-center gap-1.5 transition cursor-pointer ${
                      isOpened
                        ? 'bg-slate-400 hover:bg-slate-500'
                        : boxGradients[idx % boxGradients.length]
                    }`}
                  >
                    <span className="text-3xl md:text-4xl font-extrabold tabular-nums">
                      {box.boxNumber}
                    </span>
                    <span className="text-sm md:text-base font-bold">{box.tag}</span>
                    <span className="text-xs text-white/90 tabular-nums">
                      {isOpened ? 'Đã mở · Bấm xem lại' : `+${box.points} điểm · ${box.durationSec}s`}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        );
      }

      case 'game':
        return (
          <div className="h-full grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch">
            <div className="md:col-span-7 bg-white rounded-2xl border border-slate-200 p-3 flex flex-col justify-between">
              <div className="flex-1 min-h-0 flex items-center justify-center overflow-hidden rounded-xl bg-slate-50">
                <img
                  src={deck.activeGameImageUrl}
                  alt={deck.activeGameTitle}
                  referrerPolicy="no-referrer"
                  className="max-h-full max-w-full object-contain"
                />
              </div>
              <p className="text-xs font-semibold text-slate-600 text-center mt-2">
                {deck.activeGameTitle}
              </p>
            </div>
            <div className="md:col-span-5 flex flex-col justify-between gap-3">
              <h3 className="text-sm font-extrabold text-orange-600">Cách chơi & Luật thi đua</h3>
              <div className="flex-1 flex flex-col justify-between gap-3">
                {deck.activeGameRules.map((rule, idx) => (
                  <div key={idx} className="flex-1 bg-white rounded-xl border border-slate-200 p-4 flex flex-col justify-center">
                    <p className="text-xs font-bold text-sky-700 mb-1">Bước {idx + 1}</p>
                    <p className={`${isPrimary ? 'text-base font-semibold' : 'text-sm'} text-slate-800 leading-snug`}>
                      {rule}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        );

      case 'cooldown':
        return (
          <div className="h-full flex flex-col gap-4 justify-between">
            <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch">
              <div className="md:col-span-7 bg-white rounded-2xl border border-emerald-200 p-3 flex items-center justify-center">
                <img
                  src={deck.cooldownImageUrl}
                  alt="Thả lỏng hồi tĩnh"
                  referrerPolicy="no-referrer"
                  className="max-h-full max-w-full object-contain"
                />
              </div>
              <div className="md:col-span-5 flex flex-col justify-between gap-3">
                {deck.cooldownSteps.map((step, idx) => (
                  <div key={idx} className="flex-1 bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3">
                    <span className="w-7 h-7 rounded-full bg-emerald-600 text-white font-bold text-sm flex items-center justify-center shrink-0 tabular-nums">
                      {idx + 1}
                    </span>
                    <p className={`${isPrimary ? 'text-base font-semibold' : 'text-sm'} text-slate-800`}>
                      {step}
                    </p>
                  </div>
                ))}
              </div>
            </div>
            <div className="rounded-2xl bg-emerald-600 text-white px-6 py-4 text-center font-extrabold text-base md:text-lg">
              {deck.closingMessage}
            </div>
          </div>
        );
    }
  };

  const modalContent = (
    <div
      className="fixed inset-0 z-[9999] bg-slate-950/80 flex items-center justify-center p-0 md:p-3 no-print"
      role="dialog"
      aria-modal="true"
      aria-label="Phòng tạo Slide Bài giảng Tương tác"
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={handleUploadDemoImage}
      />

      <div
        className={`bg-slate-100 flex flex-col overflow-hidden shadow-2xl ${
          isFullscreen
            ? 'w-screen h-screen rounded-none'
            : 'w-full max-w-[1380px] h-screen md:h-[94vh] md:rounded-2xl border border-slate-200'
        }`}
      >
        {/* Top Studio Toolbar (Clean, Always Visible Above Header) */}
        <div className="bg-white border-b border-slate-200 px-3 sm:px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <MonitorPlay className="w-5 h-5 text-sky-600 shrink-0" />
            <div className="min-w-0">
              <h2 className="text-sm md:text-base font-extrabold text-slate-900 truncate">
                Slide Bài giảng Tương tác · {deck.gradeLabel}
              </h2>
              <p className="text-xs text-slate-500 truncate">
                {theme.label} · {theme.visualRatioLabel} · PowerPoint &amp; Google Slides
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Classroom Countdown Timer Controls */}
            <div className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-100 border border-slate-200">
              <Timer className="w-4 h-4 text-slate-600 shrink-0" />
              <span
                className={`text-sm font-extrabold tabular-nums w-9 text-center ${
                  timerSec <= 5 && isTimerRunning ? 'text-rose-600' : 'text-slate-900'
                }`}
              >
                {timerSec}s
              </span>
              <button
                type="button"
                onClick={() => setIsTimerRunning((r) => !r)}
                className="p-1.5 rounded-lg bg-white hover:bg-slate-200 text-slate-800 cursor-pointer"
                title={isTimerRunning ? 'Tạm dừng đồng hồ' : 'Bắt đầu đếm ngược'}
              >
                {isTimerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsTimerRunning(false);
                  setTimerSec((prev) => (prev === 15 ? 30 : prev === 30 ? 60 : 15));
                }}
                className="p-1.5 rounded-lg bg-white hover:bg-slate-200 text-slate-700 cursor-pointer"
                title="Đổi mốc thời gian 15s / 30s / 60s"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowScoreboard((s) => !s)}
              className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                showScoreboard
                  ? 'bg-amber-600 text-white border-amber-600'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
              title="Bật/tắt bảng điểm thi đua 4 tổ"
            >
              <Trophy className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">Bảng điểm</span>
            </button>

            <button
              type="button"
              onClick={() => setIsMuted((m) => !m)}
              className="min-h-[38px] min-w-[38px] p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 flex items-center justify-center cursor-pointer"
              title={isMuted ? 'Bật âm thanh trò chơi' : 'Tắt âm thanh'}
              aria-label={isMuted ? 'Bật âm thanh' : 'Tắt âm thanh'}
            >
              {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => setIsEditDrawerOpen((o) => !o)}
              className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                isEditDrawerOpen
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Edit3 className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">Tùy chỉnh</span>
            </button>

            <button
              type="button"
              onClick={() => setIsFullscreen((f) => !f)}
              className="min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              title="Chiếu toàn màn hình trên TV/máy chiếu lớp"
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              <span className="hidden md:inline">{isFullscreen ? 'Thu gọn' : 'Chiếu TV'}</span>
            </button>

            <button
              type="button"
              onClick={handleExportPptx}
              disabled={isExporting}
              className="min-h-[38px] px-4 py-1.5 rounded-xl bg-orange-600 hover:bg-orange-700 disabled:opacity-60 text-white text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              {isExporting ? (
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              ) : (
                <Download className="w-4 h-4 shrink-0" />
              )}
              <span>{isExporting ? 'Đang tạo .PPTX...' : 'Tải .PPTX (GG Slides)'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="min-h-[38px] min-w-[38px] p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center cursor-pointer"
              aria-label="Đóng"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Optional Live Team Scoreboard Bar */}
        {showScoreboard && (
          <div className="bg-amber-50 border-b border-amber-200 px-4 py-2 flex flex-wrap items-center justify-between gap-2 shrink-0">
            <div className="flex flex-wrap items-center gap-2">
              {teamScores.map((score, idx) => (
                <div
                  key={idx}
                  className="bg-white border border-amber-200 rounded-xl px-3 py-1.5 flex items-center gap-2"
                >
                  <span className="text-xs font-extrabold text-slate-700">Tổ {idx + 1}</span>
                  <span className="text-base font-extrabold text-amber-700 tabular-nums min-w-[24px] text-center">
                    {score}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setTeamScores((prev) => prev.map((s, i) => (i === idx ? s + 5 : s)));
                      playFeedbackTone('correct', isMuted);
                    }}
                    className="w-6 h-6 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white flex items-center justify-center cursor-pointer"
                    title={`Cộng 5 điểm cho Tổ ${idx + 1}`}
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setTeamScores([0, 0, 0, 0])}
              className="text-xs font-bold text-amber-800 hover:underline cursor-pointer"
            >
              Đặt lại điểm
            </button>
          </div>
        )}

        {/* Main Body: Left Slide Filmstrip + Center 16:9 Stage + Optional Edit Drawer */}
        <div className="flex-1 min-h-0 flex overflow-hidden">
          {!isFullscreen && (
            <aside className="hidden md:flex w-56 bg-white border-r border-slate-200 flex-col p-3 gap-1.5 overflow-y-auto shrink-0">
              <p className="text-xs font-bold text-slate-500 px-2 pb-1">
                Cấu trúc 8 hoạt động (18 trang PPTX)
              </p>
              {STAGES.map((st, idx) => {
                const isActive = idx === stageIdx;
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => {
                      setActiveBox(null);
                      setStageIdx(idx);
                    }}
                    className={`w-full px-3 py-2.5 rounded-xl text-left text-xs font-bold transition flex items-center gap-2.5 cursor-pointer ${
                      isActive
                        ? 'bg-sky-600 text-white'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span className={`tabular-nums text-[11px] ${isActive ? 'text-sky-100' : 'text-slate-400'}`}>
                      {st.num}
                    </span>
                    <span className="truncate">{st.label}</span>
                  </button>
                );
              })}

              <div className="mt-auto pt-3 border-t border-slate-200 px-1 space-y-2">
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  File <strong className="text-slate-700">.PPTX</strong> tải về đã gắn sẵn liên kết bấm chọn đáp án &amp; mở 6 ô thử thách — mở trực tiếp trên <strong className="text-slate-700">Google Slides</strong> hoặc PowerPoint.
                </p>
              </div>
            </aside>
          )}

          {/* Center 16:9 Interactive Stage */}
          <div className="flex-1 min-w-0 flex flex-col p-3 md:p-5 overflow-y-auto">
            <div
              className="flex-1 min-h-[420px] max-w-[1160px] w-full mx-auto rounded-2xl border border-slate-200 p-4 md:p-6 shadow-sm flex flex-col"
              style={{ backgroundColor: theme.canvasBg }}
            >
              <div className="flex-1 min-h-0">{renderSlideCanvas()}</div>
            </div>

            {/* Bottom Stage Navigation */}
            <div className="max-w-[1160px] w-full mx-auto pt-3 flex items-center justify-between gap-3">
              <button
                type="button"
                disabled={stageIdx === 0}
                onClick={() => {
                  setActiveBox(null);
                  setStageIdx((s) => Math.max(0, s - 1));
                }}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-40 text-xs font-bold text-slate-800 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Trang trước</span>
              </button>

              <div className="text-xs font-bold text-slate-600 tabular-nums">
                {stageIdx + 1} / {STAGES.length} · {currentStage.label}
              </div>

              <button
                type="button"
                disabled={stageIdx === STAGES.length - 1}
                onClick={() => {
                  setActiveBox(null);
                  setStageIdx((s) => Math.min(STAGES.length - 1, s + 1));
                }}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-xs font-bold text-white inline-flex items-center gap-1.5 cursor-pointer"
              >
                <span>Trang tiếp</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Right Quick Customize Drawer */}
          {isEditDrawerOpen && (
            <aside className="w-80 bg-white border-l border-slate-200 p-4 overflow-y-auto space-y-4 shrink-0">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-slate-900">Tùy chỉnh nội dung Slide</h3>
                <button
                  type="button"
                  onClick={() => setIsEditDrawerOpen(false)}
                  className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-700">Tiêu đề bài trình chiếu</label>
                <input
                  type="text"
                  value={deck.lessonTitle}
                  onChange={(e) => setDeck((p) => ({ ...p, lessonTitle: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-900"
                />
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-700">Hình minh họa chính</label>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full py-2.5 px-3 rounded-xl border border-dashed border-sky-400 bg-sky-50 hover:bg-sky-100 text-xs font-bold text-sky-800 inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  <span>Tải ảnh minh họa từ máy tính</span>
                </button>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-700">
                  Các ý chính Kênh chữ ({isPrimary ? 'Tối đa 3 ý ngắn' : '3–4 ý'})
                </label>
                {deck.demoKeyCues.map((cue, idx) => (
                  <input
                    key={idx}
                    type="text"
                    value={cue}
                    onChange={(e) =>
                      setDeck((p) => ({
                        ...p,
                        demoKeyCues: p.demoKeyCues.map((c, i) => (i === idx ? e.target.value : c)),
                      }))
                    }
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs text-slate-800"
                  />
                ))}
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-700">Câu hỏi Mini-game 1</label>
                <textarea
                  rows={2}
                  value={deck.quizItems[0]?.question || ''}
                  onChange={(e) =>
                    setDeck((p) => ({
                      ...p,
                      quizItems: p.quizItems.map((q, i) =>
                        i === 0 ? { ...q, question: e.target.value } : q
                      ),
                    }))
                  }
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs text-slate-800"
                />
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-700">Thử thách 6 Ô Bí Mật</label>
                {deck.mysteryBoxes.map((box, idx) => (
                  <div key={box.boxNumber} className="space-y-1">
                    <span className="text-[11px] font-bold text-slate-500">
                      Ô {box.boxNumber} ({box.tag})
                    </span>
                    <input
                      type="text"
                      value={box.prompt}
                      onChange={(e) =>
                        setDeck((p) => ({
                          ...p,
                          mysteryBoxes: p.mysteryBoxes.map((b, i) =>
                            i === idx ? { ...b, prompt: e.target.value } : b
                          ),
                        }))
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs text-slate-800"
                    />
                  </div>
                ))}
              </div>
            </aside>
          )}
        </div>
      </div>
    </div>
  );

  if (typeof document === 'undefined') return modalContent;
  return createPortal(modalContent, document.body);
};
