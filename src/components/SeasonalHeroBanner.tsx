import React, { useState, useEffect, useCallback, useRef, useMemo, lazy, Suspense } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Music2,
  Film,
  Sparkles,
  Flower2,
  Sun,
  Leaf,
  Snowflake,
  Wand2,
  Volume2,
  Sliders,
  Hand,
  Check,
  X,
  RotateCcw,
  ZoomIn,
  ZoomOut,
  Eye,
  EyeOff
} from 'lucide-react';
import {
  ENGLISH_HERO_BANNER_SLIDES,
  HERO_BANNER_SLIDES,
  HeroBannerSlide,
  SEASON_THEMES,
  SeasonThemeId,
  useSeasonTheme
} from '../contexts/SeasonThemeContext';
import { SOUND_TRACKS } from '../utils/ambientSoundEngine';
import { useLanguage } from '../contexts/LanguageContext';
import type { AuthUser } from '../contexts/AuthContext';
import { isAdminUser } from '../services/usageStatsService';
import {
  BANNER_CONFIG_EVENT,
  BannerCustomConfig,
  BannerMediaType,
  BannerSlidePosition,
  DEFAULT_BANNER_CONFIG,
  DEFAULT_SLIDE_POSITION,
  computeDraggedSlidePosition,
  getBannerMediaTransformStyle,
  getSlidePosition,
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

export const SeasonalHeroBanner: React.FC<SeasonalHeroBannerProps> = React.memo(({
  currentWeek,
  onOpenRelaxLounge,
  onQuickActionGenerator,
  showToast,
  authUser = null,
  authToken = null
}) => {
  const { isEn } = useLanguage();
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

  const [slideIdx, setSlideIdx] = useState<number>(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState<boolean>(true);
  const [isHovered, setIsHovered] = useState<boolean>(false);
  const [isCornerToolbarOpen, setIsCornerToolbarOpen] = useState<boolean>(false);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const [isRepositionMode, setIsRepositionMode] = useState<boolean>(false);
  const [draftSlidePos, setDraftSlidePos] = useState<BannerSlidePosition | null>(null);
  const [isDraggingLive, setIsDraggingLive] = useState<boolean>(false);
  const [isSavingPosition, setIsSavingPosition] = useState<boolean>(false);
  const touchStartXRef = useRef<number | null>(null);
  const prevSeasonRef = useRef<SeasonThemeId>(season);
  const heroStageRef = useRef<HTMLDivElement | null>(null);
  const heroImgRef = useRef<HTMLImageElement | null>(null);
  const heroVideoRef = useRef<HTMLVideoElement | null>(null);
  const liveDragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    startPos: BannerSlidePosition;
  } | null>(null);

  useEffect(() => {
    setSlideIdx((prev) => (prev >= effectiveSlides.length ? 0 : prev));
  }, [effectiveSlides.length]);

  useEffect(() => {
    if (prevSeasonRef.current === season) return;
    prevSeasonRef.current = season;
    const idx = effectiveSlides.findIndex((s) => s.id === season);
    setSlideIdx(idx >= 0 ? idx : 0);
  }, [season, effectiveSlides]);

  const goToSlide = useCallback(
    (nextIndex: number) => {
      const total = effectiveSlides.length;
      if (total <= 1) return;
      const wrapped = ((nextIndex % total) + total) % total;
      setSlideIdx(wrapped);
    },
    [effectiveSlides.length]
  );

  const [isTurboPerfMode, setIsTurboPerfMode] = useState<boolean>(() => {
    try {
      return typeof window !== 'undefined' && window.localStorage.getItem('pe_smartplan_perf_mode') === 'turbo';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const syncPerf = () => {
      try {
        setIsTurboPerfMode(window.localStorage.getItem('pe_smartplan_perf_mode') === 'turbo');
      } catch {
        setIsTurboPerfMode(false);
      }
    };
    window.addEventListener('pe_smartplan_perf_mode_changed', syncPerf);
    return () => window.removeEventListener('pe_smartplan_perf_mode_changed', syncPerf);
  }, []);

  useEffect(() => {
    const activeCount = isEn ? ENGLISH_HERO_BANNER_SLIDES.length : effectiveSlides.length;
    if (
      bannerCollapsed ||
      !isAutoPlaying ||
      isTurboPerfMode ||
      isHovered ||
      isRepositionMode ||
      activeCount <= 1
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
      setSlideIdx((prev) => (prev + 1) % activeCount);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [isEn, bannerCollapsed, isAutoPlaying, isTurboPerfMode, isHovered, isRepositionMode, effectiveSlides.length]);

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
    if (isRepositionMode) return;
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLElement>) => {
    if (isRepositionMode || touchStartXRef.current === null || !hasMultipleSlides) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
    const delta = endX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(delta) > 40) {
      goToSlide(delta < 0 ? slideIdx + 1 : slideIdx - 1);
    }
  };

  const enterRepositionMode = () => {
    if (!isAdmin || !currentSlide) return;
    setIsCornerToolbarOpen(false);
    setDraftSlidePos(getSlidePosition(bannerConfig, currentSlide.id));
    setIsRepositionMode(true);
  };

  const cancelRepositionMode = () => {
    liveDragRef.current = null;
    setIsDraggingLive(false);
    setDraftSlidePos(null);
    setIsRepositionMode(false);
  };

  const saveRepositionMode = async () => {
    if (!currentSlide || !draftSlidePos) {
      cancelRepositionMode();
      return;
    }
    setIsSavingPosition(true);
    try {
      const nextConfig: BannerCustomConfig = {
        ...bannerConfig,
        slidePositions: {
          ...(bannerConfig.slidePositions || {}),
          [currentSlide.id]: draftSlidePos
        }
      };
      const result = await saveAdminBannerConfig(nextConfig, authToken);
      if (!result.success) {
        showToast?.(result.error || 'Không thể lưu vị trí ảnh banner.');
        return;
      }
      setBannerConfig(result.config);
      setDraftSlidePos(null);
      setIsRepositionMode(false);
      showToast?.('Đã lưu vị trí căn khung ảnh Banner cho toàn bộ ứng dụng!');
    } finally {
      setIsSavingPosition(false);
    }
  };

  const handleHeroPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isRepositionMode || !currentSlide) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.preventDefault();
    const startPos = draftSlidePos || getSlidePosition(bannerConfig, currentSlide.id);
    liveDragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startPos
    };
    setIsDraggingLive(true);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}
  };

  const handleHeroPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = liveDragRef.current;
    if (!drag || drag.pointerId !== e.pointerId || !currentSlide) return;
    const stage = heroStageRef.current;
    if (!stage) return;

    const cw = stage.clientWidth || 1;
    const ch = stage.clientHeight || 1;
    let nw = cw;
    let nh = ch;
    if (currentSlide.mediaType === 'video' && heroVideoRef.current) {
      nw = heroVideoRef.current.videoWidth || cw;
      nh = heroVideoRef.current.videoHeight || ch;
    } else if (heroImgRef.current) {
      nw = heroImgRef.current.naturalWidth || cw;
      nh = heroImgRef.current.naturalHeight || ch;
    }

    const effectiveFit: 'cover' | 'contain' =
      currentSlide.preserveFullGraphic || bannerConfig.objectFit === 'contain'
        ? 'contain'
        : 'cover';

    const nextPos = computeDraggedSlidePosition({
      startPos: drag.startPos,
      dxPx: e.clientX - drag.startX,
      dyPx: e.clientY - drag.startY,
      containerW: cw,
      containerH: ch,
      mediaNaturalW: nw,
      mediaNaturalH: nh,
      objectFit: effectiveFit
    });
    setDraftSlidePos(nextPos);
  };

  const handleHeroPointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = liveDragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    liveDragRef.current = null;
    setIsDraggingLive(false);
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {}
  };

  // Dedicated 100% Pure English Hero Showcase Banner Carousel when EN mode is active
  if (isEn) {
    const enSlide =
      ENGLISH_HERO_BANNER_SLIDES[slideIdx % ENGLISH_HERO_BANNER_SLIDES.length] ||
      ENGLISH_HERO_BANNER_SLIDES[0];

    if (bannerCollapsed) {
      return (
        <div className="mb-3 rounded-2xl bg-white/95 border border-slate-200 px-3.5 py-2 shadow-2xs flex items-center justify-between gap-2 no-print">
          <div className="flex items-center gap-2 min-w-0">
            <img
              src="/icon.svg"
              alt="PE SmartPlan 2.0"
              className="w-6 h-6 rounded-lg object-contain bg-white ring-1 ring-slate-200 shrink-0"
            />
            <span className="text-xs font-semibold text-slate-700 truncate tabular-nums">
              Banner hidden · Expanded workspace (Week {currentWeek})
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onOpenRelaxLounge('audio')}
              className="min-h-[32px] px-2.5 py-1 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Music2 className="w-3.5 h-3.5 text-blue-600" />
              <span className="hidden sm:inline">{activeSoundTrack ? 'Playing' : 'Focus Music'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                toggleBannerCollapsed();
                showToast?.('Showcase banner restored.');
              }}
              className="min-h-[32px] px-3 py-1 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-2xs cursor-pointer whitespace-nowrap"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Show Banner</span>
            </button>
          </div>
        </div>
      );
    }

    return (
      <section
        aria-label="PE SmartPlan 2.0 International Showcase Banner"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="mb-5 relative rounded-3xl overflow-hidden border border-slate-200/90 shadow-md no-print bg-slate-900 group select-none"
      >
        <div className="relative w-full h-[220px] sm:h-[270px] lg:h-[310px] overflow-hidden">
          <div
            key={enSlide.id}
            className="absolute inset-0 hero-slide-fade"
            style={{
              background: `linear-gradient(125deg, ${enSlide.swatchPrimary} 0%, ${enSlide.swatchSecondary} 100%)`
            }}
          >
            {!brokenImages[enSlide.id] && (
              <img
                src={enSlide.bannerImage}
                alt={enSlide.alt}
                referrerPolicy="no-referrer"
                decoding="async"
                fetchPriority={slideIdx === 0 ? 'high' : 'auto'}
                draggable={false}
                onError={() => setBrokenImages((prev) => ({ ...prev, [enSlide.id]: true }))}
                className="w-full h-full object-cover object-center pointer-events-none select-none"
              />
            )}
          </div>

          {/* Measured WCAG AA contrast scrim */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-slate-950/88 via-slate-950/60 to-slate-950/20"
          />

          {/* Pure English Editorial Copy & Actions */}
          <div className="relative z-10 h-full flex flex-col justify-between p-5 sm:p-7 lg:p-9 max-w-2xl text-white">
            <div className="space-y-2">
              <p className="text-[11px] sm:text-xs font-semibold tracking-wide text-sky-200/95">
                {enSlide.kicker}
              </p>
              <h2 className="text-xl sm:text-2xl lg:text-3xl font-extrabold tracking-tight leading-tight text-white [text-wrap:balance]">
                {enSlide.headline}
              </h2>
              <p className="text-xs sm:text-sm text-slate-200/95 leading-relaxed max-w-xl line-clamp-2">
                {enSlide.subtitle}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-2">
              {onQuickActionGenerator && (
                <button
                  type="button"
                  onClick={onQuickActionGenerator}
                  className="min-h-[38px] px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm transition cursor-pointer whitespace-nowrap"
                >
                  <Wand2 className="w-3.5 h-3.5 shrink-0" />
                  <span>Plan Week {currentWeek}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  playSoundTrack(enSlide.recommendedTrack);
                  const meta = SOUND_TRACKS.find((t) => t.id === enSlide.recommendedTrack);
                  showToast?.(`Now playing: ${meta?.titleEn || 'Focus Ambient Track'}`);
                }}
                className="min-h-[38px] px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 backdrop-blur-xs text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap"
              >
                <Volume2 className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                <span>Play Focus Audio</span>
              </button>
            </div>
          </div>

          {/* Top-Right Compact Controls (100% English) */}
          <div className="absolute top-3.5 right-3.5 z-20 flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setIsAutoPlaying((v) => !v)}
              aria-label={isAutoPlaying ? 'Pause banner rotation' : 'Resume banner rotation'}
              title={isAutoPlaying ? 'Pause slideshow' : 'Play slideshow'}
              className="w-9 h-9 rounded-full bg-slate-950/60 hover:bg-slate-950/85 text-white border border-white/25 backdrop-blur-xs flex items-center justify-center cursor-pointer transition"
            >
              {isAutoPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={() => {
                toggleBannerCollapsed();
                showToast?.('Banner hidden to expand your workspace.');
              }}
              aria-label="Hide showcase banner"
              title="Hide banner for more workspace"
              className="min-h-[36px] px-3 rounded-full bg-slate-950/60 hover:bg-slate-950/85 text-white border border-white/25 backdrop-blur-xs flex items-center gap-1.5 text-xs font-semibold cursor-pointer transition whitespace-nowrap"
            >
              <EyeOff className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">Hide Banner</span>
            </button>
          </div>

          {/* Prev / Next Arrows */}
          <button
            type="button"
            onClick={() =>
              setSlideIdx(
                (prev) =>
                  (prev - 1 + ENGLISH_HERO_BANNER_SLIDES.length) % ENGLISH_HERO_BANNER_SLIDES.length
              )
            }
            aria-label="Previous slide"
            className="absolute left-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-slate-950/45 hover:bg-slate-950/75 text-white border border-white/25 flex items-center justify-center cursor-pointer transition-opacity opacity-0 group-hover:opacity-100 focus:opacity-100"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => setSlideIdx((prev) => (prev + 1) % ENGLISH_HERO_BANNER_SLIDES.length)}
            aria-label="Next slide"
            className="absolute right-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-slate-950/45 hover:bg-slate-950/75 text-white border border-white/25 flex items-center justify-center cursor-pointer transition-opacity opacity-0 group-hover:opacity-100 focus:opacity-100"
          >
            <ChevronRight className="w-5 h-5" />
          </button>

          {/* Bottom-Right Slide Dots */}
          <div
            role="tablist"
            aria-label="Choose showcase banner slide"
            className="absolute bottom-3.5 right-4 z-20 flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-slate-950/50 backdrop-blur-xs"
          >
            {ENGLISH_HERO_BANNER_SLIDES.map((item, idx) => {
              const active = idx === slideIdx % ENGLISH_HERO_BANNER_SLIDES.length;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-label={item.shortLabel}
                  title={item.shortLabel}
                  onClick={() => setSlideIdx(idx)}
                  className={`h-2 rounded-full transition-all cursor-pointer ${
                    active ? 'w-6 bg-white' : 'w-2 bg-white/55 hover:bg-white/85'
                  }`}
                />
              );
            })}
          </div>
        </div>
      </section>
    );
  }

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

  // Collapsed compact strip (when user clicks Ẩn banner to expand workspace)
  if (bannerCollapsed) {
    return (
      <>
        <div className="mb-3 rounded-2xl bg-white/95 border border-[var(--season-border)] px-3 py-1.5 shadow-2xs flex items-center justify-between gap-2 no-print">
          <div className="flex items-center gap-2 min-w-0">
            <img
              src="/icon.svg"
              alt="PE SmartPlan"
              className="w-6 h-6 rounded-lg object-contain bg-white ring-1 ring-blue-200/70 shrink-0"
            />
            <span className="text-xs font-bold text-slate-700 truncate tabular-nums">
              Đã ẩn banner · Không gian làm việc mở rộng (Tuần {currentWeek})
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {isAdmin && (
              <button
                type="button"
                onClick={() => setIsCustomizerOpen(true)}
                title="Quản trị: Xóa/thêm ảnh, GIF, video ~5s & chỉnh kích thước Banner"
                className="min-h-[32px] px-2.5 py-1 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <Sliders className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Sửa Banner</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onOpenRelaxLounge('audio')}
              className="min-h-[32px] px-2.5 py-1 rounded-xl bg-[var(--season-surface-soft)] hover:bg-blue-100 text-blue-800 border border-[var(--season-border)] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Music2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">
                {activeSoundTrack ? 'Đang phát' : 'Thư giãn'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                toggleBannerCollapsed();
                showToast?.('Đã hiện lại banner PE SmartPlan 2.0.');
              }}
              className="min-h-[32px] px-3 py-1 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-2xs cursor-pointer"
              title="Hiện lại banner đầu trang"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Hiện banner</span>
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

  const activeSlidePos: BannerSlidePosition =
    isRepositionMode && draftSlidePos
      ? draftSlidePos
      : getSlidePosition(bannerConfig, currentSlide.id);
  const activeMediaStyle = getBannerMediaTransformStyle(activeSlidePos);

  const isAutoAspect = bannerConfig.objectFit === 'auto';

  return (
    <>
      <section
        aria-label="Banner hình ảnh, GIF & video PE SmartPlan"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        style={{ width: `${bannerConfig.widthPercent}%`, maxWidth: '100%' }}
        className={`mb-5 mx-auto relative rounded-3xl overflow-hidden border shadow-md no-print bg-slate-900 group select-none transition-[width] duration-200 ${
          isRepositionMode
            ? 'border-blue-500 ring-2 ring-blue-400/60'
            : 'border-[var(--season-border-strong)]'
        }`}
      >
        {/* Pure Media Showcase Stage with Auto 16:9 Full-Bleed or Admin-Configurable Height */}
        <div
          ref={heroStageRef}
          style={isAutoAspect ? undefined : stageStyle}
          onPointerDown={handleHeroPointerDown}
          onPointerMove={handleHeroPointerMove}
          onPointerUp={handleHeroPointerEnd}
          onPointerCancel={handleHeroPointerEnd}
          className={`relative w-full overflow-hidden ${
            isAutoAspect
              ? 'aspect-video'
              : 'h-[var(--banner-h-mobile)] sm:h-[var(--banner-h-desktop)]'
          } ${
            isRepositionMode
              ? isDraggingLive
                ? 'cursor-grabbing touch-none'
                : 'cursor-grab touch-none'
              : ''
          }`}
        >
          <div
            key={currentSlide.id}
            className="absolute inset-0 hero-slide-fade"
            style={{
              background:
                currentSlide.preserveFullGraphic || bannerConfig.objectFit === 'contain'
                  ? 'linear-gradient(135deg, #e6f4fc 0%, #dbeefa 55%, #d6f5ec 100%)'
                  : `linear-gradient(125deg, ${currentSlide.swatchPrimary} 0%, ${currentSlide.swatchSecondary} 100%)`
            }}
          >
            {!brokenImages[currentSlide.id] &&
              (currentSlide.mediaType === 'video' ? (
                <video
                  ref={heroVideoRef}
                  src={currentSlide.bannerImage}
                  autoPlay
                  loop
                  muted
                  playsInline
                  controlsList="nodownload noremoteplayback"
                  disablePictureInPicture
                  onContextMenu={(e) => e.preventDefault()}
                  draggable={false}
                  style={activeMediaStyle}
                  onError={() =>
                    setBrokenImages((prev) => ({ ...prev, [currentSlide.id]: true }))
                  }
                  className={`w-full h-full pointer-events-none select-none ${
                    bannerConfig.objectFit === 'contain' ? 'object-contain' : 'object-cover'
                  }`}
                />
              ) : currentSlide.preserveFullGraphic || bannerConfig.objectFit === 'contain' ? (
                <img
                  ref={heroImgRef}
                  src={currentSlide.bannerImage}
                  alt={currentSlide.alt}
                  referrerPolicy="no-referrer"
                  decoding="async"
                  fetchPriority={slideIdx === 0 ? 'high' : 'auto'}
                  draggable={false}
                  style={activeMediaStyle}
                  onError={() =>
                    setBrokenImages((prev) => ({ ...prev, [currentSlide.id]: true }))
                  }
                  className="relative z-[1] w-full h-full object-contain pointer-events-none select-none"
                />
              ) : (
                <img
                  ref={heroImgRef}
                  src={currentSlide.bannerImage}
                  alt={currentSlide.alt}
                  referrerPolicy="no-referrer"
                  decoding="async"
                  fetchPriority={slideIdx === 0 ? 'high' : 'auto'}
                  draggable={false}
                  style={activeMediaStyle}
                  onError={() =>
                    setBrokenImages((prev) => ({ ...prev, [currentSlide.id]: true }))
                  }
                  className="w-full h-full object-cover pointer-events-none select-none"
                />
              ))}
          </div>

          {/* Live Hand-Reposition Overlay Controls for Admin */}
          {isRepositionMode && (
            <>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-10 border-2 border-dashed border-white/80"
              >
                {isDraggingLive && (
                  <>
                    <div className="absolute inset-x-0 top-1/2 h-px bg-white/55" />
                    <div className="absolute inset-y-0 left-1/2 w-px bg-white/55" />
                  </>
                )}
              </div>

              <div className="pointer-events-none absolute top-3 left-3 z-20 px-3 py-1.5 rounded-full bg-blue-600/95 text-white text-xs font-bold flex items-center gap-1.5 shadow-md">
                <Hand className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {isDraggingLive
                    ? `Đang kéo: Ngang ${Math.round(activeSlidePos.posX)}% · Dọc ${Math.round(activeSlidePos.posY)}%`
                    : 'Giữ chuột bàn tay kéo ảnh lên/xuống · trái/phải'}
                </span>
              </div>

              <div
                onPointerDown={(e) => e.stopPropagation()}
                className="absolute bottom-3 left-1/2 -translate-x-1/2 z-30 flex flex-wrap items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-2xl bg-slate-950/85 border border-white/25 text-white shadow-xl max-w-[calc(100%-24px)]"
              >
                <button
                  type="button"
                  onClick={() =>
                    setDraftSlidePos({
                      ...activeSlidePos,
                      scale: Math.max(0.5, Math.round((activeSlidePos.scale - 0.05) * 100) / 100)
                    })
                  }
                  className="w-7 h-7 rounded-lg bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
                  title="Thu nhỏ 5%"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <span className="text-[11px] font-bold tabular-nums min-w-[38px] text-center">
                  {Math.round(activeSlidePos.scale * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setDraftSlidePos({
                      ...activeSlidePos,
                      scale: Math.min(2, Math.round((activeSlidePos.scale + 0.05) * 100) / 100)
                    })
                  }
                  className="w-7 h-7 rounded-lg bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
                  title="Phóng to 5%"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>

                <div className="w-px h-5 bg-white/20 mx-0.5" />

                <button
                  type="button"
                  onClick={() => setDraftSlidePos({ ...DEFAULT_SLIDE_POSITION })}
                  className="min-h-[30px] px-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Căn giữa</span>
                </button>
                <button
                  type="button"
                  onClick={cancelRepositionMode}
                  className="min-h-[30px] px-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Hủy</span>
                </button>
                <button
                  type="button"
                  disabled={isSavingPosition}
                  onClick={saveRepositionMode}
                  className="min-h-[30px] px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-extrabold flex items-center gap-1 shadow-sm cursor-pointer disabled:opacity-60"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{isSavingPosition ? 'Đang lưu...' : 'Lưu vị trí'}</span>
                </button>
              </div>
            </>
          )}

          {hasMultipleSlides && !isRepositionMode && bannerConfig.objectFit === 'cover' && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-black/40 to-transparent z-10"
            />
          )}

          {/* Flexible Top-Right Arrow Drawer Toggle + Admin Customize Shortcut */}
          {!isRepositionMode && (
          <div className="absolute top-3 right-3 z-20 flex items-center gap-1.5">
            {isCornerToolbarOpen && (
              <div className="flex flex-wrap items-center justify-end gap-1.5 p-1.5 rounded-2xl bg-slate-950/75 border border-white/20 shadow-lg max-w-[calc(100vw-68px)]">
                {isAdmin && (
                  <>
                    <button
                      type="button"
                      onClick={enterRepositionMode}
                      className="min-h-[34px] px-2.5 py-1 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                      title="Dùng chuột bàn tay kéo ảnh lên/xuống, trái/phải cho vừa khung"
                    >
                      <Hand className="w-3.5 h-3.5 shrink-0" />
                      <span>Kéo căn ảnh</span>
                    </button>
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
                  </>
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
                  onClick={() => {
                    setIsCornerToolbarOpen(false);
                    toggleBannerCollapsed();
                    showToast?.('Đã ẩn banner để mở rộng không gian làm việc.');
                  }}
                  className="min-h-[34px] px-2.5 py-1 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/20 text-xs font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                  title="Ẩn banner để có thêm không gian soạn giáo án"
                >
                  <EyeOff className="w-3.5 h-3.5" />
                  <span>Ẩn banner</span>
                </button>
              </div>
            )}

            {!isCornerToolbarOpen && (
              <>
                {isAdmin && (
                  <>
                    <button
                      type="button"
                      onClick={enterRepositionMode}
                      aria-label="Dùng chuột bàn tay kéo chỉnh vị trí ảnh banner"
                      title="Dùng chuột bàn tay kéo ảnh lên/xuống, trái/phải cho vừa khung"
                      className="min-h-[36px] px-2.5 rounded-full bg-blue-600/85 hover:bg-blue-600 text-white border border-white/30 flex items-center gap-1.5 text-xs font-bold shadow-sm cursor-pointer transition-opacity opacity-90 hover:opacity-100"
                    >
                      <Hand className="w-3.5 h-3.5 shrink-0" />
                      <span className="hidden sm:inline">Kéo căn ảnh</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsCustomizerOpen(true)}
                      aria-label="Quản trị: Xóa/thêm ảnh, GIF, video và chỉnh kích thước Banner"
                      title="Quản trị: Xóa ảnh mặc định, thêm ảnh/GIF/video ~5s & chỉnh kích thước Banner"
                      className="min-h-[36px] px-2.5 rounded-full bg-indigo-600/85 hover:bg-indigo-600 text-white border border-white/30 flex items-center gap-1.5 text-xs font-bold shadow-sm cursor-pointer transition-opacity opacity-90 hover:opacity-100"
                    >
                      <Sliders className="w-3.5 h-3.5 shrink-0" />
                      <span className="hidden sm:inline">Sửa Banner</span>
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={() => {
                    toggleBannerCollapsed();
                    showToast?.('Đã ẩn banner để mở rộng không gian làm việc.');
                  }}
                  aria-label="Ẩn banner để có thêm không gian làm việc"
                  title="Ẩn banner để mở rộng không gian làm việc"
                  className="min-h-[36px] px-3 rounded-full bg-slate-950/65 hover:bg-slate-950/85 text-white border border-white/30 backdrop-blur-xs flex items-center gap-1.5 text-xs font-bold shadow-sm cursor-pointer transition"
                >
                  <EyeOff className="w-3.5 h-3.5 shrink-0" />
                  <span>Ẩn banner</span>
                </button>
              </>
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
                  : 'Bấm mũi tên để mở nhanh Chủ đề & Thư giãn'
              }
              className="min-h-[36px] min-w-[36px] rounded-full bg-slate-950/50 hover:bg-slate-950/80 text-white border border-white/25 flex items-center justify-center shadow-sm cursor-pointer transition-opacity opacity-85 hover:opacity-100"
            >
              {isCornerToolbarOpen ? (
                <ChevronRight className="w-4 h-4" />
              ) : (
                <ChevronLeft className="w-4 h-4" />
              )}
            </button>
          </div>
          )}

          {hasMultipleSlides && !isRepositionMode && (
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
                className="absolute bottom-2.5 right-3 z-20 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-950/45 backdrop-blur-xs"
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
});
SeasonalHeroBanner.displayName = 'SeasonalHeroBanner';
