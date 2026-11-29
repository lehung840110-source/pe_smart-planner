import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Music2,
  Film,
  Sparkles,
  ChevronUp,
  ChevronDown,
  Flower2,
  Sun,
  Leaf,
  Snowflake,
  Wand2,
  Check,
  Volume2,
} from 'lucide-react';
import { SEASON_THEMES, SeasonThemeId, useSeasonTheme } from '../contexts/SeasonThemeContext';

interface SeasonalHeroBannerProps {
  currentWeek: number;
  onOpenRelaxLounge: (initialTab?: 'audio' | 'video' | 'break') => void;
  onQuickActionGenerator?: () => void;
  showToast?: (msg: string) => void;
}

const SEASON_ICONS: Record<SeasonThemeId, React.ComponentType<{ className?: string }>> = {
  xuan: Flower2,
  ha: Sun,
  thu: Leaf,
  dong: Snowflake,
};

export const SeasonalHeroBanner: React.FC<SeasonalHeroBannerProps> = ({
  currentWeek,
  onOpenRelaxLounge,
  onQuickActionGenerator,
  showToast,
}) => {
  const {
    season,
    seasonMeta,
    setSeason,
    effectsEnabled,
    toggleEffects,
    bannerCollapsed,
    toggleBannerCollapsed,
    activeSoundTrack,
    playSoundTrack,
  } = useSeasonTheme();

  const [slideIdx, setSlideIdx] = useState<number>(() =>
    Math.max(0, SEASON_THEMES.findIndex((t) => t.id === season))
  );
  const [direction, setDirection] = useState<number>(1);
  const [isAutoPlaying, setIsAutoPlaying] = useState<boolean>(true);
  const [isHovered, setIsHovered] = useState<boolean>(false);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  // Sync displayed slide whenever the user explicitly changes season from Header
  useEffect(() => {
    const idx = SEASON_THEMES.findIndex((t) => t.id === season);
    if (idx >= 0) {
      setSlideIdx(idx);
    }
  }, [season]);

  const goToSlide = useCallback(
    (nextIndex: number) => {
      const total = SEASON_THEMES.length;
      const wrapped = ((nextIndex % total) + total) % total;
      setDirection(wrapped >= slideIdx ? 1 : -1);
      setSlideIdx(wrapped);
    },
    [slideIdx]
  );

  // Smooth auto-play every 8 seconds when expanded & not hovered
  useEffect(() => {
    if (bannerCollapsed || !isAutoPlaying || isHovered) return;
    const timer = window.setInterval(() => {
      setDirection(1);
      setSlideIdx((prev) => (prev + 1) % SEASON_THEMES.length);
    }, 8000);
    return () => window.clearInterval(timer);
  }, [bannerCollapsed, isAutoPlaying, isHovered]);

  const currentSlide = SEASON_THEMES[slideIdx] || SEASON_THEMES[0];
  const SlideIcon = SEASON_ICONS[currentSlide.id];
  const isCurrentSeasonApplied = season === currentSlide.id;

  const handleApplySlideSeason = () => {
    setSeason(currentSlide.id);
    if (showToast) {
      showToast(`Đã áp dụng giao diện ${currentSlide.name} đồng bộ cho cả 9 tab!`);
    }
  };

  const handleQuickPlaySeasonMusic = () => {
    playSoundTrack(currentSlide.recommendedTrack);
    if (showToast) {
      showToast(`Đang phát âm thanh thư giãn chủ đề ${currentSlide.name} — Bấm Góc Thư Giãn để tùy chỉnh.`);
    }
  };

  // Collapsed Compact Modern Strip (Zero vertical bloat when teacher wants pure table focus)
  if (bannerCollapsed) {
    const ActiveIcon = SEASON_ICONS[season];
    return (
      <div className="mb-4 rounded-2xl bg-white/90 border border-[var(--season-border)] px-4 py-2.5 shadow-2xs flex flex-wrap items-center justify-between gap-3 no-print">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="w-8 h-8 rounded-xl flex items-center justify-center text-white shrink-0"
            style={{ backgroundColor: seasonMeta.swatchPrimary }}
          >
            <ActiveIcon className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-slate-900 truncate">
              {seasonMeta.name} · Tuần {currentWeek}
            </p>
            <p className="text-xs text-slate-600 truncate hidden sm:block">
              “{seasonMeta.quote}”
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onOpenRelaxLounge('audio')}
            className="min-h-[36px] px-3 py-1.5 rounded-xl bg-[var(--season-surface-soft)] hover:bg-blue-100 text-blue-800 border border-[var(--season-border)] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Music2 className="w-3.5 h-3.5" />
            <span>{activeSoundTrack ? 'Đang phát nhạc' : 'Góc Thư Giãn'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              const next = toggleEffects();
              showToast?.(next ? 'Đã bật hiệu ứng thời tiết 4 mùa nhẹ nhàng.' : 'Đã tắt hiệu ứng rơi 4 mùa.');
            }}
            className={`min-h-[36px] px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
              effectsEnabled
                ? 'bg-blue-50 text-blue-800 border-blue-200'
                : 'bg-slate-50 text-slate-600 border-slate-200'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{effectsEnabled ? 'Hiệu ứng: Bật' : 'Hiệu ứng: Tắt'}</span>
          </button>

          <button
            type="button"
            onClick={toggleBannerCollapsed}
            className="min-h-[36px] px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-[var(--season-border)] text-xs font-bold flex items-center gap-1 cursor-pointer"
          >
            <ChevronDown className="w-4 h-4" />
            <span>Mở Banner 4 Mùa</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <section
      aria-label="Banner minh họa slide trượt 4 mùa PE SmartPlan"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="mb-5 relative rounded-3xl overflow-hidden border border-[var(--season-border-strong)] shadow-md no-print bg-slate-900"
    >
      {/* Main 16:9 / Responsive Showcase Stage */}
      <div className="relative min-h-[250px] sm:min-h-[270px] lg:min-h-[290px] flex items-stretch overflow-hidden">
        <AnimatePresence initial={false} mode="wait" custom={direction}>
          <motion.div
            key={currentSlide.id}
            custom={direction}
            initial={{ opacity: 0.25, x: direction > 0 ? 36 : -36 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0.25, x: direction > 0 ? -36 : 36 }}
            transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full flex flex-col justify-between p-5 sm:p-7 lg:px-9 lg:py-7"
          >
            {/* Full-bleed bespoke generated artwork with zero-broken-image fallback */}
            <div
              className="absolute inset-0 z-0"
              style={{
                background: `linear-gradient(125deg, ${currentSlide.swatchPrimary} 0%, ${currentSlide.swatchSecondary} 100%)`,
              }}
            >
              {!brokenImages[currentSlide.id] && (
                <img
                  src={currentSlide.bannerImage}
                  alt={`Minh họa sân trường GDTC tiểu học ${currentSlide.name}`}
                  referrerPolicy="no-referrer"
                  onError={() =>
                    setBrokenImages((prev) => ({ ...prev, [currentSlide.id]: true }))
                  }
                  className="w-full h-full object-cover object-right sm:object-center"
                />
              )}
              {/* Measured WCAG AA contrast scrim on left & bottom */}
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'linear-gradient(95deg, rgba(10, 18, 32, 0.90) 0%, rgba(10, 18, 32, 0.74) 44%, rgba(10, 18, 32, 0.28) 76%, rgba(10, 18, 32, 0.14) 100%)',
                }}
              />
            </div>

            {/* Top Row: Clean Seasonal Kicker + Utility Controls */}
            <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-white/90">
                <SlideIcon className="w-4 h-4 text-amber-300 shrink-0" />
                <span>Không gian 4 mùa GDTC</span>
                <span aria-hidden="true">·</span>
                <span>{currentSlide.name}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">Tuần {currentWeek}</span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    const next = toggleEffects();
                    showToast?.(
                      next
                        ? 'Đã bật hiệu ứng rơi nhẹ nhàng theo mùa.'
                        : 'Đã tắt hiệu ứng rơi theo mùa.'
                    );
                  }}
                  className={`min-h-[34px] px-2.5 py-1 rounded-xl text-xs font-bold flex items-center gap-1.5 backdrop-blur-md border cursor-pointer ${
                    effectsEnabled
                      ? 'bg-white/20 text-white border-white/30 hover:bg-white/30'
                      : 'bg-black/30 text-white/80 border-white/15 hover:bg-black/45'
                  }`}
                  title="Bật hoặc tắt hiệu ứng hoa đào / nắng / lá thu / tuyết rơi"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">
                    {effectsEnabled ? 'Hiệu ứng: Bật' : 'Hiệu ứng: Tắt'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsAutoPlaying((v) => !v)}
                  className="min-h-[34px] min-w-[34px] px-2.5 py-1 rounded-xl bg-black/30 hover:bg-black/50 text-white border border-white/20 backdrop-blur-md flex items-center justify-center gap-1 text-xs font-bold cursor-pointer"
                  title={isAutoPlaying ? 'Tạm dừng tự động trượt slide' : 'Tiếp tục tự động trượt slide'}
                  aria-label={isAutoPlaying ? 'Tạm dừng slide' : 'Chạy slide'}
                >
                  {isAutoPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                </button>

                <button
                  type="button"
                  onClick={toggleBannerCollapsed}
                  className="min-h-[34px] px-2.5 py-1 rounded-xl bg-black/30 hover:bg-black/50 text-white border border-white/20 backdrop-blur-md text-xs font-bold flex items-center gap-1 cursor-pointer"
                  title="Thu gọn banner để mở rộng không gian soạn bảng giáo án"
                >
                  <ChevronUp className="w-4 h-4" />
                  <span className="hidden sm:inline">Thu gọn</span>
                </button>
              </div>
            </div>

            {/* Center Content: Bold Editorial Headline + Description + Action Bar */}
            <div className="relative z-10 max-w-2xl my-4 space-y-2.5">
              <h2 className="text-xl sm:text-2xl lg:text-[28px] font-extrabold text-white tracking-tight leading-tight [text-wrap:balance]">
                {currentSlide.heroTitle}
              </h2>
              <p className="text-sm sm:text-[15px] text-white/90 leading-relaxed max-w-xl">
                {currentSlide.heroDescription}
              </p>

              {/* High-clarity Primary & Entertainment Actions */}
              <div className="pt-2 flex flex-wrap items-center gap-2.5">
                {!isCurrentSeasonApplied ? (
                  <button
                    type="button"
                    onClick={handleApplySlideSeason}
                    style={{ backgroundColor: currentSlide.swatchPrimary }}
                    className="min-h-[42px] px-4 py-2 rounded-xl text-white font-bold text-sm shadow-md hover:brightness-110 flex items-center gap-2 cursor-pointer"
                  >
                    <SlideIcon className="w-4 h-4" />
                    <span>Áp dụng chủ đề {currentSlide.shortLabel}</span>
                  </button>
                ) : (
                  onQuickActionGenerator && (
                    <button
                      type="button"
                      onClick={onQuickActionGenerator}
                      style={{ backgroundColor: currentSlide.swatchPrimary }}
                      className="min-h-[42px] px-4 py-2 rounded-xl text-white font-bold text-sm shadow-md hover:brightness-110 flex items-center gap-2 cursor-pointer"
                    >
                      <Wand2 className="w-4 h-4" />
                      <span>Soạn Giáo Án Tuần {currentWeek}</span>
                    </button>
                  )
                )}

                <button
                  type="button"
                  onClick={() => onOpenRelaxLounge('audio')}
                  className="min-h-[42px] px-4 py-2 rounded-xl bg-white text-slate-900 hover:bg-slate-100 font-bold text-sm shadow-sm flex items-center gap-2 cursor-pointer"
                >
                  <Music2 className="w-4 h-4 text-blue-600" />
                  <span>Góc Thư Giãn &amp; Âm Thanh</span>
                </button>

                <button
                  type="button"
                  onClick={handleQuickPlaySeasonMusic}
                  className="min-h-[42px] px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/30 backdrop-blur-md font-bold text-sm flex items-center gap-2 cursor-pointer"
                  title={`Phát ngay giai điệu thư giãn của ${currentSlide.name}`}
                >
                  <Volume2 className="w-4 h-4 text-amber-300" />
                  <span className="hidden sm:inline">Nghe nhạc {currentSlide.shortLabel}</span>
                  <span className="sm:hidden">Nhạc</span>
                </button>

                <button
                  type="button"
                  onClick={() => onOpenRelaxLounge('video')}
                  className="min-h-[42px] px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/30 backdrop-blur-md font-bold text-sm flex items-center gap-2 cursor-pointer"
                >
                  <Film className="w-4 h-4 text-sky-300" />
                  <span>Xem Video</span>
                </button>
              </div>
            </div>

            {/* Bottom Row: Quote + Slide Selector Pills + Prev/Next */}
            <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/15">
              <p className="text-xs sm:text-sm text-white/85 italic truncate max-w-lg">
                “{currentSlide.quote}”
              </p>

              <div className="flex items-center gap-2 shrink-0">
                {/* 4 Season Slide Dots */}
                <div className="flex items-center gap-1.5 bg-black/35 backdrop-blur-md p-1 rounded-xl border border-white/15">
                  {SEASON_THEMES.map((item, idx) => {
                    const active = idx === slideIdx;
                    const applied = item.id === season;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => goToSlide(idx)}
                        className={`min-h-[30px] px-2.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                          active
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-white/80 hover:text-white hover:bg-white/10'
                        }`}
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: item.swatchPrimary }}
                        />
                        <span>{item.shortLabel}</span>
                        {applied && <Check className="w-3 h-3 text-emerald-600 shrink-0" />}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => goToSlide(slideIdx - 1)}
                    className="min-h-[34px] min-w-[34px] rounded-xl bg-black/35 hover:bg-black/55 text-white border border-white/20 flex items-center justify-center cursor-pointer"
                    aria-label="Slide mùa trước"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => goToSlide(slideIdx + 1)}
                    className="min-h-[34px] min-w-[34px] rounded-xl bg-black/35 hover:bg-black/55 text-white border border-white/20 flex items-center justify-center cursor-pointer"
                    aria-label="Slide mùa tiếp theo"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
};
