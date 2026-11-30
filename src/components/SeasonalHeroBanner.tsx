import React, { useState, useEffect, useCallback, useRef, useMemo, lazy, Suspense } from 'react';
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
  Volume2,
  Sliders
} from 'lucide-react';
import {
  HERO_BANNER_SLIDES,
  HeroBannerSlide,
  SEASON_THEMES,
  SeasonThemeId,
  useSeasonTheme
} from '../contexts/SeasonThemeContext';
import { SOUND_TRACKS } from '../utils/ambientSoundEngine';
import type { AuthUser } from '../contexts/AuthContext';
import { isAdminUser } from '../services/usageStatsService';
import {
  BANNER_CONFIG_EVENT,
  BannerCustomConfig,
  BannerMediaType,
  DEFAULT_BANNER_CONFIG,
  loadCachedBannerConfig,
  fetchServerBannerConfig,
  saveAdminBannerConfig
} from '../services/bannerConfigService';
const AdminBannerCustomizerModal = lazy(() =>
  import('./AdminBannerCustomizerModal').then((m) => ({ default: m.AdminBannerCustomizerModal }))
);

interface SeasonalHeroBannerProps {
  currentWeek: number;
  onOpenRelaxLounge: (initialTab?: 'audio' | 'video' | 'break') => void;
  onQuickActionGenerator?: () => void;
  showToast?: (msg: string) => void;
  authUser?: AuthUser | null;
  authToken?: string | null;
}

type EffectiveBannerSlide = HeroBannerSlide & {
  mediaType: BannerMediaType;
};

const SEASON_ICONS: Record<SeasonThemeId, React.ComponentType<{ className?: string }>> = {
  xuan: Flower2,
  ha: Sun,
  thu: Leaf,
  dong: Snowflake
};

export const SeasonalHeroBanner: React.FC<SeasonalHeroBannerProps> = ({
  currentWeek,
  onOpenRelaxLounge,
  onQuickActionGenerator,
  showToast,
  authUser = null,
  authToken = null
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
    playSoundTrack
  } = useSeasonTheme();

  const isAdmin = isAdminUser(authUser);
  const [bannerConfig, setBannerConfig] = useState<BannerCustomConfig>(DEFAULT_BANNER_CONFIG);
  const [isCustomizerOpen, setIsCustomizerOpen] = useState<boolean>(false);

  // Load cached custom banner config immediately for instant offline render, then refresh from server
  useEffect(() => {
    let cancelled = false;
    loadCachedBannerConfig().then((cached) => {
      if (!cancelled) setBannerConfig(cached);
    });
    fetchServerBannerConfig().then((remote) => {
      if (!cancelled && remote) {
        setBannerConfig((prev) =>
          remote.updatedAt >= prev.updatedAt || remote.customSlides.length > 0 ? remote : prev
        );
      }
    });

    const handleSyncEvent = (e: Event) => {
      const detail = (e as CustomEvent<BannerCustomConfig>).detail;
      if (detail) {
        setBannerConfig(detail);
      }
    };
    const handleOpenCustomizer = () => {
      if (isAdmin) setIsCustomizerOpen(true);
    };
    window.addEventListener(BANNER_CONFIG_EVENT, handleSyncEvent);
    window.addEventListener('gdtc_open_banner_customizer', handleOpenCustomizer);
    return () => {
      cancelled = true;
      window.removeEventListener(BANNER_CONFIG_EVENT, handleSyncEvent);
      window.removeEventListener('gdtc_open_banner_customizer', handleOpenCustomizer);
    };
  }, [isAdmin]);

  const effectiveSlides = useMemo<EffectiveBannerSlide[]>(() => {
    const posClass =
      bannerConfig.objectPosition === 'top'
        ? 'object-top'
        : bannerConfig.objectPosition === 'bottom'
        ? 'object-bottom'
        : 'object-center';

    const hiddenSet = new Set(bannerConfig.hiddenDefaultIds || []);

    const customHeroSlides: EffectiveBannerSlide[] = bannerConfig.customSlides.map((s) => ({
      id: s.id,
      kind: 'season',
      seasonId: season,
      shortLabel: s.label,
      alt: s.label,
      bannerImage: s.imageUrl,
      mediaType: s.mediaType || 'image',
      objectPosition: posClass,
      recommendedTrack: seasonMeta.recommendedTrack,
      swatchPrimary: seasonMeta.swatchPrimary,
      swatchSecondary: seasonMeta.swatchSecondary
    }));

    const defaultSlidesWithPos: EffectiveBannerSlide[] = HERO_BANNER_SLIDES.filter(
      (s) => !hiddenSet.has(s.id)
    ).map((s) => ({
      ...s,
      mediaType: 'image',
      objectPosition: posClass
    }));

    if (customHeroSlides.length > 0 && bannerConfig.displayMode === 'custom_only') {
      return customHeroSlides;
    }
    return [...customHeroSlides, ...defaultSlidesWithPos];
  }, [bannerConfig, season, seasonMeta]);

  const [slideIdx, setSlideIdx] = useState<number>(() =>
    Math.max(0, HERO_BANNER_SLIDES.findIndex((s) => s.id === season))
  );
  const [direction, setDirection] = useState<number>(1);
  const [isAutoPlaying, setIsAutoPlaying] = useState<boolean>(true);
  const [isHovered, setIsHovered] = useState<boolean>(false);
  const [isCornerToolbarOpen, setIsCornerToolbarOpen] = useState<boolean>(false);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const touchStartXRef = useRef<number | null>(null);

  useEffect(() => {
    setSlideIdx((prev) => (prev >= effectiveSlides.length ? 0 : prev));
  }, [effectiveSlides.length]);

  useEffect(() => {
    const idx = effectiveSlides.findIndex((s) => s.id === season);
    if (idx >= 0) {
      setSlideIdx(idx);
    }
  }, [season, effectiveSlides]);

  const goToSlide = useCallback(
    (nextIndex: number) => {
      const total = effectiveSlides.length;
      if (total <= 1) return;
      const wrapped = ((nextIndex % total) + total) % total;
      setDirection(wrapped >= slideIdx ? 1 : -1);
      setSlideIdx(wrapped);
    },
    [slideIdx, effectiveSlides.length]
  );

  useEffect(() => {
    if (bannerCollapsed || !isAutoPlaying || isHovered || effectiveSlides.length <= 1) return;
    const timer = window.setInterval(() => {
      setDirection(1);
      setSlideIdx((prev) => (prev + 1) % effectiveSlides.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [bannerCollapsed, isAutoPlaying, isHovered, effectiveSlides.length]);

  const currentSlide = effectiveSlides[slideIdx] || effectiveSlides[0] || null;
  const targetSeasonMeta =
    (currentSlide && SEASON_THEMES.find((t) => t.id === currentSlide.seasonId)) || seasonMeta;
  const SlideSeasonIcon = SEASON_ICONS[targetSeasonMeta.id];
  const isCurrentSeasonApplied = !currentSlide || season === currentSlide.seasonId;
  const hasMultipleSlides = effectiveSlides.length > 1;

  const handleApplySlideSeason = () => {
    setSeason(targetSeasonMeta.id);
    if (showToast) {
      showToast(`Đã áp dụng giao diện ${targetSeasonMeta.shortLabel} đồng bộ cho cả 9 tab!`);
    }
  };

  const handleQuickPlaySlideMusic = () => {
    const track = currentSlide?.recommendedTrack || seasonMeta.recommendedTrack;
    playSoundTrack(track);
    const meta = SOUND_TRACKS.find((t) => t.id === track);
    if (showToast) {
      showToast(`Đang phát: ${meta?.title || targetSeasonMeta.shortLabel}`);
    }
  };

  const handleSaveBannerConfig = async (nextConfig: BannerCustomConfig) => {
    const result = await saveAdminBannerConfig(nextConfig, authToken);
    if (!result.success) {
      throw new Error(result.error || 'Không thể lưu cấu hình banner.');
    }
    setBannerConfig(result.config);
    setBrokenImages({});
    setSlideIdx(0);
    if (showToast) {
      showToast(
        result.syncedToServer
          ? 'Đã lưu & đồng bộ Banner (đầu trang & footer) cho toàn bộ ứng dụng!'
          : 'Đã lưu cấu hình Banner mới trên thiết bị này!'
      );
    }
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLElement>) => {
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLElement>) => {
    if (touchStartXRef.current === null || !hasMultipleSlides) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
    const delta = endX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(delta) > 40) {
      goToSlide(delta < 0 ? slideIdx + 1 : slideIdx - 1);
    }
  };

  // If admin deleted all slides and hasn't uploaded any new media yet
  if (!currentSlide) {
    if (!isAdmin) return null;
    return (
      <>
        <div className="mb-4 rounded-2xl border border-dashed border-indigo-300 bg-indigo-50/70 px-4 py-3 flex flex-wrap items-center justify-between gap-2 no-print">
          <span className="text-xs font-bold text-indigo-950">
            Banner đầu trang đang tạm trống (bạn đã xóa hết ảnh mặc định).
          </span>
          <button
            type="button"
            onClick={() => setIsCustomizerOpen(true)}
            className="min-h-[34px] px-3 py-1 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Thêm ảnh / GIF / Video Banner</span>
          </button>
        </div>
        {isCustomizerOpen && (
          <Suspense fallback={null}>
            <AdminBannerCustomizerModal
              isOpen={isCustomizerOpen}
              onClose={() => setIsCustomizerOpen(false)}
              initialConfig={bannerConfig}
              onSave={handleSaveBannerConfig}
            />
          </Suspense>
        )}
      </>
    );
  }

  // Collapsed compact strip (when user clicks Thu gọn)
  if (bannerCollapsed) {
    const ActiveIcon = SEASON_ICONS[season];
    return (
      <>
        <div className="mb-4 rounded-2xl bg-white/90 border border-[var(--season-border)] px-3.5 py-2 shadow-2xs flex items-center justify-between gap-2 no-print">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="w-7 h-7 rounded-lg flex items-center justify-center text-white shrink-0"
              style={{ backgroundColor: seasonMeta.swatchPrimary }}
            >
              <ActiveIcon className="w-3.5 h-3.5" />
            </div>
            <span className="text-xs font-bold text-slate-800 truncate tabular-nums">
              Banner Trang Trí · Tuần {currentWeek}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {isAdmin && (
              <button
                type="button"
                onClick={() => setIsCustomizerOpen(true)}
                title="Quản trị: Xóa/thêm ảnh, GIF, video ~5s & chỉnh kích thước Banner"
                className="min-h-[34px] px-2.5 py-1 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <Sliders className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Sửa Banner</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onOpenRelaxLounge('audio')}
              className="min-h-[34px] px-2.5 py-1 rounded-xl bg-[var(--season-surface-soft)] hover:bg-blue-100 text-blue-800 border border-[var(--season-border)] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Music2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">
                {activeSoundTrack ? 'Đang phát' : 'Thư giãn'}
              </span>
            </button>

            <button
              type="button"
              onClick={toggleBannerCollapsed}
              className="min-h-[34px] px-2.5 py-1 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-[var(--season-border)] text-xs font-bold flex items-center gap-1 cursor-pointer"
            >
              <ChevronDown className="w-4 h-4" />
              <span>Mở Banner</span>
            </button>
          </div>
        </div>

        {isAdmin && isCustomizerOpen && (
          <Suspense fallback={null}>
            <AdminBannerCustomizerModal
              isOpen={isCustomizerOpen}
              onClose={() => setIsCustomizerOpen(false)}
              initialConfig={bannerConfig}
              onSave={handleSaveBannerConfig}
            />
          </Suspense>
        )}
      </>
    );
  }

  const stageStyle = {
    '--banner-h-mobile': `${bannerConfig.heightMobile}px`,
    '--banner-h-desktop': `${bannerConfig.heightDesktop}px`
  } as React.CSSProperties;

  return (
    <>
      <section
        aria-label="Banner hình ảnh, GIF & video PE SmartPlan"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        style={{ width: `${bannerConfig.widthPercent}%`, maxWidth: '100%' }}
        className="mb-5 mx-auto relative rounded-3xl overflow-hidden border border-[var(--season-border-strong)] shadow-md no-print bg-slate-900 group select-none transition-[width] duration-200"
      >
        {/* Pure Media Showcase Stage with Admin-Configurable Height */}
        <div
          style={stageStyle}
          className="relative h-[var(--banner-h-mobile)] sm:h-[var(--banner-h-desktop)] w-full overflow-hidden"
        >
          <AnimatePresence initial={false} mode="wait" custom={direction}>
            <motion.div
              key={currentSlide.id}
              custom={direction}
              initial={{ opacity: 0.3, x: direction > 0 ? 40 : -40 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0.3, x: direction > 0 ? -40 : 40 }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              className="absolute inset-0"
              style={{
                background:
                  bannerConfig.objectFit === 'contain'
                    ? '#0f172a'
                    : `linear-gradient(125deg, ${currentSlide.swatchPrimary} 0%, ${currentSlide.swatchSecondary} 100%)`
              }}
            >
              {!brokenImages[currentSlide.id] &&
                (currentSlide.mediaType === 'video' ? (
                  <video
                    src={currentSlide.bannerImage}
                    autoPlay
                    loop
                    muted
                    playsInline
                    onError={() =>
                      setBrokenImages((prev) => ({ ...prev, [currentSlide.id]: true }))
                    }
                    className={`w-full h-full ${
                      bannerConfig.objectFit === 'contain' ? 'object-contain' : 'object-cover'
                    } ${currentSlide.objectPosition}`}
                  />
                ) : (
                  <img
                    src={currentSlide.bannerImage}
                    alt={currentSlide.alt}
                    referrerPolicy="no-referrer"
                    decoding="async"
                    onError={() =>
                      setBrokenImages((prev) => ({ ...prev, [currentSlide.id]: true }))
                    }
                    className={`w-full h-full ${
                      bannerConfig.objectFit === 'contain' ? 'object-contain' : 'object-cover'
                    } ${currentSlide.objectPosition}`}
                  />
                ))}
            </motion.div>
          </AnimatePresence>

          {hasMultipleSlides && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-black/40 to-transparent z-10"
            />
          )}

          {/* Flexible Top-Right Arrow Drawer Toggle + Admin Customize Shortcut */}
          <div className="absolute top-3 right-3 z-20 flex items-center gap-1.5">
            {isCornerToolbarOpen && (
              <div className="flex flex-wrap items-center justify-end gap-1.5 p-1.5 rounded-2xl bg-slate-950/75 border border-white/20 shadow-lg max-w-[calc(100vw-68px)]">
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsCornerToolbarOpen(false);
                      setIsCustomizerOpen(true);
                    }}
                    className="min-h-[34px] px-2.5 py-1 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    title="Xóa ảnh mặc định, thêm ảnh/GIF/video ~5s & chỉnh kích thước Banner"
                  >
                    <Sliders className="w-3.5 h-3.5 shrink-0" />
                    <span>Tùy chỉnh Banner</span>
                  </button>
                )}

                {!isCurrentSeasonApplied ? (
                  <button
                    type="button"
                    onClick={handleApplySlideSeason}
                    style={{ backgroundColor: targetSeasonMeta.swatchPrimary }}
                    className="min-h-[34px] px-2.5 py-1 rounded-xl text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer hover:brightness-110 whitespace-nowrap"
                  >
                    <SlideSeasonIcon className="w-3.5 h-3.5 shrink-0" />
                    <span>Áp dụng {targetSeasonMeta.shortLabel}</span>
                  </button>
                ) : (
                  onQuickActionGenerator && (
                    <button
                      type="button"
                      onClick={onQuickActionGenerator}
                      style={{ backgroundColor: targetSeasonMeta.swatchPrimary }}
                      className="min-h-[34px] px-2.5 py-1 rounded-xl text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer hover:brightness-110 whitespace-nowrap"
                    >
                      <Wand2 className="w-3.5 h-3.5 shrink-0" />
                      <span>Soạn Tuần {currentWeek}</span>
                    </button>
                  )
                )}

                <button
                  type="button"
                  onClick={() => onOpenRelaxLounge('audio')}
                  className="min-h-[34px] px-2.5 py-1 rounded-xl bg-white text-slate-900 hover:bg-slate-100 font-bold text-xs flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <Music2 className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                  <span>Thư giãn</span>
                </button>

                <button
                  type="button"
                  onClick={handleQuickPlaySlideMusic}
                  className="min-h-[34px] px-2.5 py-1 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/20 font-bold text-xs flex items-center gap-1 cursor-pointer whitespace-nowrap"
                  title="Phát nhạc không lời dịu nhẹ"
                >
                  <Volume2 className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  <span className="hidden sm:inline">Nghe nhạc</span>
                </button>

                <button
                  type="button"
                  onClick={() => onOpenRelaxLounge('video')}
                  className="min-h-[34px] px-2.5 py-1 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/20 font-bold text-xs flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <Film className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                  <span className="hidden sm:inline">Video</span>
                </button>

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
                  className={`min-h-[34px] px-2.5 py-1 rounded-xl border text-xs font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                    effectsEnabled
                      ? 'bg-white/25 text-white border-white/35'
                      : 'bg-black/40 text-white/75 border-white/15'
                  }`}
                  title="Bật / tắt hiệu ứng rơi"
                >
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                </button>

                {hasMultipleSlides && (
                  <button
                    type="button"
                    onClick={() => setIsAutoPlaying((v) => !v)}
                    className="min-h-[34px] min-w-[34px] px-2 py-1 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/20 flex items-center justify-center cursor-pointer"
                    title={isAutoPlaying ? 'Tạm dừng trượt ảnh' : 'Tiếp tục trượt ảnh'}
                    aria-label={isAutoPlaying ? 'Tạm dừng slide' : 'Chạy slide'}
                  >
                    {isAutoPlaying ? (
                      <Pause className="w-3.5 h-3.5" />
                    ) : (
                      <Play className="w-3.5 h-3.5" />
                    )}
                  </button>
                )}

                <button
                  type="button"
                  onClick={toggleBannerCollapsed}
                  className="min-h-[34px] px-2.5 py-1 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/20 text-xs font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                  title="Thu gọn banner"
                >
                  <ChevronUp className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Thu gọn</span>
                </button>
              </div>
            )}

            {isAdmin && !isCornerToolbarOpen && (
              <button
                type="button"
                onClick={() => setIsCustomizerOpen(true)}
                aria-label="Quản trị: Xóa/thêm ảnh, GIF, video và chỉnh kích thước Banner"
                title="Quản trị: Xóa ảnh mặc định, thêm ảnh/GIF/video ~5s & chỉnh kích thước Banner"
                className="min-h-[36px] px-2.5 rounded-full bg-indigo-600/85 hover:bg-indigo-600 text-white border border-white/30 flex items-center gap-1.5 text-xs font-bold shadow-sm cursor-pointer transition-opacity opacity-85 hover:opacity-100"
              >
                <Sliders className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">Sửa Banner</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsCornerToolbarOpen((v) => !v)}
              aria-expanded={isCornerToolbarOpen}
              aria-label={
                isCornerToolbarOpen
                  ? 'Ẩn thanh tùy chọn trên banner'
                  : 'Hiện tùy chọn chủ đề, thư giãn & thu gọn banner'
              }
              title={
                isCornerToolbarOpen
                  ? 'Ẩn thanh tùy chọn'
                  : 'Bấm mũi tên để mở nhanh Chủ đề, Thư giãn & Thu gọn'
              }
              className="min-h-[36px] min-w-[36px] rounded-full bg-slate-950/45 hover:bg-slate-950/75 text-white border border-white/25 flex items-center justify-center shadow-sm cursor-pointer transition-opacity opacity-75 hover:opacity-100"
            >
              {isCornerToolbarOpen ? (
                <ChevronRight className="w-4 h-4" />
              ) : (
                <ChevronLeft className="w-4 h-4" />
              )}
            </button>
          </div>

          {hasMultipleSlides && (
            <>
              <button
                type="button"
                onClick={() => goToSlide(slideIdx - 1)}
                aria-label="Ảnh trước"
                title="Ảnh trước"
                className="absolute left-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-slate-950/40 hover:bg-slate-950/75 text-white border border-white/25 flex items-center justify-center cursor-pointer transition-opacity opacity-70 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>

              <button
                type="button"
                onClick={() => goToSlide(slideIdx + 1)}
                aria-label="Ảnh tiếp theo"
                title="Ảnh tiếp theo"
                className="absolute right-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-slate-950/40 hover:bg-slate-950/75 text-white border border-white/25 flex items-center justify-center cursor-pointer transition-opacity opacity-70 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100"
              >
                <ChevronRight className="w-5 h-5" />
              </button>

              <div
                role="tablist"
                aria-label="Chọn mục trong banner"
                className="absolute bottom-2.5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-950/35"
              >
                {effectiveSlides.map((item, idx) => {
                  const active = idx === slideIdx;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      aria-label={item.shortLabel}
                      title={item.shortLabel}
                      onClick={() => goToSlide(idx)}
                      className={`h-2 rounded-full transition-all cursor-pointer ${
                        active ? 'w-6 bg-white shadow-xs' : 'w-2 bg-white/55 hover:bg-white/85'
                      }`}
                    />
                  );
                })}
              </div>
            </>
          )}
        </div>
      </section>

      {isAdmin && isCustomizerOpen && (
        <Suspense fallback={null}>
          <AdminBannerCustomizerModal
            isOpen={isCustomizerOpen}
            onClose={() => setIsCustomizerOpen(false)}
            initialConfig={bannerConfig}
            onSave={handleSaveBannerConfig}
          />
        </Suspense>
      )}
    </>
  );
};
