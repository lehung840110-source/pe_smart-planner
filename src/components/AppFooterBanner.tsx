import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  School,
  Mail,
  Sliders,
  ChevronLeft,
  ChevronRight,
  FolderArchive,
  MessageSquareHeart,
  Info,
  Settings,
  Wifi,
  WifiOff,
  Images
} from 'lucide-react';
import { HERO_BANNER_SLIDES, useSeasonTheme } from '../contexts/SeasonThemeContext';
import { useAppConfig } from '../contexts/AppConfigContext';
import type { AuthUser } from '../contexts/AuthContext';
import type { SchoolSettings } from '../types/gdtc';
import { isAdminUser } from '../services/usageStatsService';
import {
  BANNER_CONFIG_EVENT,
  BannerCustomConfig,
  BannerMediaType,
  DEFAULT_BANNER_CONFIG,
  getBannerMediaTransformStyle,
  getSlidePosition,
  loadCachedBannerConfig,
  fetchServerBannerConfig
} from '../services/bannerConfigService';

interface AppFooterBannerProps {
  authUser: AuthUser | null;
  schoolSettings: SchoolSettings;
  currentWeek: number;
  imageCount: number;
  savedWeeksCount: number;
  onOpenSettings: () => void;
  onOpenWeeklyLibrary: () => void;
  onSelectTab: (tabId: string) => void;
}

interface FooterSlideItem {
  id: string;
  label: string;
  imageUrl: string;
  mediaType: BannerMediaType;
  preserveFullGraphic?: boolean;
}

export const AppFooterBanner: React.FC<AppFooterBannerProps> = React.memo(({
  authUser,
  schoolSettings,
  currentWeek,
  imageCount,
  savedWeeksCount,
  onOpenSettings,
  onOpenWeeklyLibrary,
  onSelectTab
}) => {
  const { seasonMeta } = useSeasonTheme();
  const { appConfig } = useAppConfig();
  const isAdmin = isAdminUser(authUser);
  const [bannerConfig, setBannerConfig] = useState<BannerCustomConfig>(DEFAULT_BANNER_CONFIG);
  const [slideIdx, setSlideIdx] = useState<number>(0);
  const [isFooterVisible, setIsFooterVisible] = useState<boolean>(false);
  const footerRef = useRef<HTMLElement | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine !== false : true
  );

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
        setSlideIdx(0);
      }
    };
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener(BANNER_CONFIG_EVENT, handleSyncEvent);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      cancelled = true;
      window.removeEventListener(BANNER_CONFIG_EVENT, handleSyncEvent);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const slides = useMemo<FooterSlideItem[]>(() => {
    const hiddenSet = new Set(bannerConfig.hiddenDefaultIds || []);
    const customList: FooterSlideItem[] = bannerConfig.customSlides.map((s) => ({
      id: s.id,
      label: s.label,
      imageUrl: s.imageUrl,
      mediaType: s.mediaType || 'image'
    }));
    const defaultList: FooterSlideItem[] = HERO_BANNER_SLIDES.filter(
      (s) => !hiddenSet.has(s.id)
    ).map((s) => ({
      id: s.id,
      label: s.shortLabel,
      imageUrl: s.bannerImage,
      mediaType: 'image',
      preserveFullGraphic: s.preserveFullGraphic
    }));

    if (customList.length > 0 && bannerConfig.displayMode === 'custom_only') {
      return customList;
    }
    return [...customList, ...defaultList];
  }, [bannerConfig]);

  useEffect(() => {
    if (slideIdx >= slides.length) setSlideIdx(0);
  }, [slides.length, slideIdx]);

  useEffect(() => {
    const el = footerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setIsFooterVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        setIsFooterVisible(Boolean(entries[0]?.isIntersecting));
      },
      { rootMargin: '120px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!bannerConfig.showInFooter || slides.length <= 1 || !isFooterVisible) return;
    const timer = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
      setSlideIdx((prev) => (prev + 1) % slides.length);
    }, 8000);
    return () => window.clearInterval(timer);
  }, [bannerConfig.showInFooter, slides.length, isFooterVisible]);

  const activeSlide = slides[slideIdx] || slides[0] || null;
  const activeSlideMediaStyle = activeSlide
    ? getBannerMediaTransformStyle(getSlidePosition(bannerConfig, activeSlide.id))
    : undefined;

  const footerBannerStyle = {
    '--footer-banner-h-mobile': `${bannerConfig.footerHeightMobile}px`,
    '--footer-banner-h-desktop': `${bannerConfig.footerHeightDesktop}px`
  } as React.CSSProperties;

  const openBannerCustomizer = () => {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('gdtc_open_banner_customizer'));
    }
  };

  return (
    <footer
      ref={footerRef}
      aria-label="Chân trang và thông tin ứng dụng PE SmartPlan GDTC Pro"
      className="mt-8 pt-4 border-t border-[var(--season-border)] space-y-4 no-print cv-auto"
    >
      {/* Footer Visual Banner (synced with Admin Customizer: Image / GIF / ~5s Video) */}
      {bannerConfig.showInFooter && activeSlide && (
        <div
          style={{
            width: `${bannerConfig.widthPercent}%`,
            maxWidth: bannerConfig.objectFit === 'auto' ? '920px' : '100%'
          }}
          className="mx-auto relative rounded-2xl overflow-hidden border border-[var(--season-border-strong)] shadow-sm bg-slate-900 group"
        >
          <div
            style={bannerConfig.objectFit === 'auto' ? undefined : footerBannerStyle}
            className={`relative w-full overflow-hidden ${
              bannerConfig.objectFit === 'auto'
                ? 'aspect-video'
                : 'h-[var(--footer-banner-h-mobile)] sm:h-[var(--footer-banner-h-desktop)]'
            }`}
          >
            {activeSlide.mediaType === 'video' ? (
              <video
                key={activeSlide.id}
                src={activeSlide.imageUrl}
                autoPlay
                loop
                muted
                playsInline
                controlsList="nodownload noremoteplayback"
                disablePictureInPicture
                draggable={false}
                onContextMenu={(e) => e.preventDefault()}
                style={activeSlideMediaStyle}
                className={`w-full h-full pointer-events-none select-none ${
                  bannerConfig.objectFit === 'contain' ? 'object-contain' : 'object-cover'
                }`}
              />
            ) : activeSlide.preserveFullGraphic || bannerConfig.objectFit === 'contain' ? (
              <div
                className="relative w-full h-full"
                style={{
                  background:
                    'linear-gradient(135deg, #e6f4fc 0%, #dbeefa 55%, #d6f5ec 100%)'
                }}
              >
                <img
                  src={activeSlide.imageUrl}
                  alt={activeSlide.label}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  style={activeSlideMediaStyle}
                  className="relative z-[1] w-full h-full object-contain"
                />
              </div>
            ) : (
              <img
                src={activeSlide.imageUrl}
                alt={activeSlide.label}
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                style={activeSlideMediaStyle}
                className="w-full h-full object-cover"
              />
            )}

            {/* Optional Holiday / Greeting Caption Ribbon */}
            {bannerConfig.footerCaption && (
              <div className="absolute inset-x-0 bottom-0 px-3.5 py-2 bg-gradient-to-t from-slate-950/80 via-slate-950/45 to-transparent">
                <p className="text-xs sm:text-sm font-extrabold text-white drop-shadow-xs truncate">
                  {bannerConfig.footerCaption}
                </p>
              </div>
            )}

            {/* Admin-only quick customize button */}
            {isAdmin && (
              <button
                type="button"
                onClick={openBannerCustomizer}
                title="Quản trị: Chỉnh sửa ảnh/GIF/video & kích thước Banner"
                className="absolute top-2.5 right-2.5 z-10 min-h-[32px] px-2.5 rounded-full bg-indigo-600/85 hover:bg-indigo-600 text-white border border-white/30 text-[11px] font-bold flex items-center gap-1 shadow-sm cursor-pointer"
              >
                <Sliders className="w-3 h-3" />
                <span>Sửa Banner</span>
              </button>
            )}

            {/* Slide arrows when multiple slides exist */}
            {slides.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => setSlideIdx((prev) => (prev - 1 + slides.length) % slides.length)}
                  aria-label="Banner footer trước"
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-slate-950/45 hover:bg-slate-950/75 text-white border border-white/25 flex items-center justify-center opacity-70 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setSlideIdx((prev) => (prev + 1) % slides.length)}
                  aria-label="Banner footer tiếp theo"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-slate-950/45 hover:bg-slate-950/75 text-white border border-white/25 flex items-center justify-center opacity-70 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Essential Application & School Information Footer Card */}
      <div className="rounded-2xl bg-white/95 border border-[var(--season-border)] p-4 sm:p-5 shadow-2xs space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          {/* Col 1: App Identity & Curriculum Standard */}
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl overflow-hidden bg-white shadow-xs ring-1 ring-blue-200/80 flex items-center justify-center shrink-0">
                <img
                  src="/icon.svg"
                  alt="Logo PE SmartPlan 2.0"
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-extrabold text-slate-900 truncate">
                  {appConfig.appName} {appConfig.appVersionBadge}
                </p>
                <p className="text-[11px] font-semibold text-slate-500">
                  {appConfig.appSubtitle}
                </p>
              </div>
            </div>
            <p className="text-[11.5px] text-slate-600 leading-relaxed">
              {appConfig.footerDescription}
            </p>
          </div>

          {/* Col 2: Active School / Teacher Info & Offline Readiness */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
                <School className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                <span>Thông tin đơn vị đang soạn</span>
              </p>
              <button
                type="button"
                onClick={onOpenSettings}
                className="text-[11px] font-bold text-blue-700 hover:underline flex items-center gap-1 cursor-pointer"
              >
                <Settings className="w-3 h-3" />
                <span>Cài đặt</span>
              </button>
            </div>
            <div className="space-y-1 text-[11.5px] text-slate-600">
              <p className="truncate">
                <strong className="text-slate-800">Trường:</strong>{' '}
                {schoolSettings.schoolName || 'Chưa thiết lập'}
              </p>
              <p className="truncate">
                <strong className="text-slate-800">Giáo viên:</strong>{' '}
                {schoolSettings.teacherName || authUser?.fullName || 'Giáo viên GDTC'} ·{' '}
                <span className="tabular-nums">Tuần {currentWeek}</span>
              </p>
              <p className="truncate">
                <strong className="text-slate-800">Năm học:</strong>{' '}
                {schoolSettings.schoolYear || '2025 – 2026'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] font-semibold text-slate-600">
              <span className="inline-flex items-center gap-1 text-emerald-700">
                {isOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5 text-amber-600" />}
                <span>{isOnline ? 'Trực tuyến · Hỗ trợ Offline' : 'Đang dùng chế độ Offline'}</span>
              </span>
              <span className="text-slate-300">|</span>
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Images className="w-3.5 h-3.5 text-blue-600" />
                <span>{imageCount} ảnh SGK</span>
              </span>
            </div>
          </div>

          {/* Col 3: Author, Support Email & Quick Links */}
          <div className="space-y-2">
            <p className="text-xs font-extrabold text-slate-900">Tác giả &amp; Hỗ trợ chuyên môn</p>
            <div className="space-y-1 text-[11.5px] text-slate-600">
              <p>
                <strong className="text-slate-800">{appConfig.authorName}</strong>
                {appConfig.authorOrg ? ` — ${appConfig.authorOrg}` : ''}
              </p>
              <p className="flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                <a
                  href={`mailto:${appConfig.supportEmail}`}
                  className="font-bold text-blue-700 hover:underline truncate"
                >
                  {appConfig.supportEmail}
                </a>
              </p>
              {appConfig.supportPhone && (
                <p className="text-[11px] font-semibold text-slate-700">
                  Hỗ trợ / Zalo: <strong className="text-slate-900">{appConfig.supportPhone}</strong>
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <button
                type="button"
                onClick={onOpenWeeklyLibrary}
                className="min-h-[30px] px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
              >
                <FolderArchive className="w-3.5 h-3.5" />
                <span>Thư viện ({savedWeeksCount})</span>
              </button>
              <button
                type="button"
                onClick={() => onSelectTab('tab-about')}
                className="min-h-[30px] px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
              >
                <Info className="w-3.5 h-3.5" />
                <span>Giới thiệu</span>
              </button>
              <button
                type="button"
                onClick={() => onSelectTab('tab-feedback')}
                className="min-h-[30px] px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
              >
                <MessageSquareHeart className="w-3.5 h-3.5" />
                <span>Góp ý</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
});
AppFooterBanner.displayName = 'AppFooterBanner';
