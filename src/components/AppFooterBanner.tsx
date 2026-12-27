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
  Images,
  Globe,
  Users,
  ExternalLink
} from 'lucide-react';
import {
  ENGLISH_HERO_BANNER_SLIDES,
  HERO_BANNER_SLIDES,
  useSeasonTheme
} from '../contexts/SeasonThemeContext';
import { useAppConfig } from '../contexts/AppConfigContext';
import { useLanguage } from '../contexts/LanguageContext';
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
  fullWidthBanner?: boolean;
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
  onSelectTab,
  fullWidthBanner = false
}) => {
  const { seasonMeta } = useSeasonTheme();
  const { appConfig } = useAppConfig();
  const { isEn, bi } = useLanguage();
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
    if (isEn) {
      return ENGLISH_HERO_BANNER_SLIDES.map((s) => ({
        id: s.id,
        label: s.headline,
        imageUrl: s.bannerImage,
        mediaType: 'image'
      }));
    }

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
  }, [bannerConfig, isEn]);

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
    if ((!isEn && !bannerConfig.showInFooter) || slides.length <= 1 || !isFooterVisible) return;
    const timer = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
      setSlideIdx((prev) => (prev + 1) % slides.length);
    }, 8000);
    return () => window.clearInterval(timer);
  }, [isEn, bannerConfig.showInFooter, slides.length, isFooterVisible]);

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
      className={`${fullWidthBanner ? 'mt-4 pt-3' : 'mt-8 pt-4'} border-t border-[var(--season-border)] space-y-4 no-print cv-auto`}
    >
      {/* Footer Visual Banner (100% English editorial slides in EN mode; Full 3-column width on Tab 1) */}
      {(isEn || bannerConfig.showInFooter) && activeSlide && (
        <div
          style={{
            width: isEn || fullWidthBanner ? '100%' : `${bannerConfig.widthPercent}%`,
            maxWidth: isEn || fullWidthBanner ? '100%' : bannerConfig.objectFit === 'auto' ? '920px' : '100%'
          }}
          className="mx-auto relative rounded-2xl overflow-hidden border border-[var(--season-border-strong)] shadow-sm bg-slate-900 group"
        >
          <div
            style={isEn || (!fullWidthBanner && bannerConfig.objectFit === 'auto') ? undefined : footerBannerStyle}
            className={`relative w-full overflow-hidden ${
              isEn
                ? 'h-[155px] sm:h-[190px]'
                : !fullWidthBanner && bannerConfig.objectFit === 'auto'
                ? 'aspect-video'
                : 'h-[var(--footer-banner-h-mobile)] sm:h-[var(--footer-banner-h-desktop)]'
            }`}
          >
            {!isEn && activeSlide.mediaType === 'video' ? (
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
            ) : !isEn && (activeSlide.preserveFullGraphic || bannerConfig.objectFit === 'contain') ? (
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
                style={isEn ? undefined : activeSlideMediaStyle}
                className="w-full h-full object-cover object-center"
              />
            )}

            {/* Pure English Footer Banner Scrim & Caption */}
            {isEn && (
              <div className="absolute inset-0 bg-gradient-to-r from-slate-950/82 via-slate-950/48 to-slate-950/15 flex items-end sm:items-center p-4 sm:p-6">
                <div className="max-w-xl space-y-1 text-white">
                  <p className="text-[11px] font-semibold tracking-wide text-sky-200">
                    PE SmartPlan 2.0 · International PE Studio
                  </p>
                  <p className="text-sm sm:text-lg font-extrabold leading-snug text-white">
                    {activeSlide.label}
                  </p>
                  <p className="text-[11.5px] sm:text-xs text-slate-200/90 hidden sm:block">
                    {
                      ENGLISH_HERO_BANNER_SLIDES[slideIdx % ENGLISH_HERO_BANNER_SLIDES.length]
                        ?.subtitle
                    }
                  </p>
                </div>
              </div>
            )}

            {/* Optional Holiday / Greeting Caption Ribbon (VI mode only) */}
            {!isEn && bannerConfig.footerCaption && (
              <div className="absolute inset-x-0 bottom-0 px-3.5 py-2 bg-gradient-to-t from-slate-950/80 via-slate-950/45 to-transparent">
                <p className="text-xs sm:text-sm font-extrabold text-white drop-shadow-xs truncate">
                  {bannerConfig.footerCaption}
                </p>
              </div>
            )}

            {/* Admin-only quick customize button (VI mode only) */}
            {!isEn && isAdmin && (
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
                  aria-label={bi('Banner footer trước', 'Previous footer banner')}
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-slate-950/45 hover:bg-slate-950/75 text-white border border-white/25 flex items-center justify-center opacity-70 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setSlideIdx((prev) => (prev + 1) % slides.length)}
                  aria-label={bi('Banner footer tiếp theo', 'Next footer banner')}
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
      <div className="rounded-2xl bg-white/95 border border-slate-200/90 p-4 sm:p-5 shadow-2xs space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          {/* Col 1: App Identity & Curriculum Standard */}
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl overflow-hidden bg-white shadow-2xs ring-1 ring-slate-200 flex items-center justify-center shrink-0">
                <img
                  src="/icon.svg"
                  alt="PE SmartPlan 2.0"
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-extrabold text-slate-900 truncate">
                  {appConfig.appName} {appConfig.appVersionBadge}
                </p>
                <p className="text-[11px] font-semibold text-slate-500">
                  {bi(appConfig.appSubtitle, 'Physical Education Lesson Planning & Media Studio')}
                </p>
              </div>
            </div>
            <p className="text-[11.5px] text-slate-600 leading-relaxed">
              {bi(
                appConfig.footerDescription,
                'A comprehensive digital studio built by a PE teacher for PE educators worldwide — structured lesson plans, tactical formation diagrams, visual movement libraries, and interactive rainy-day classroom slides.'
              )}
            </p>
          </div>

          {/* Col 2: Active School / Teacher Info & Offline Readiness */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
                <School className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                <span>{bi('Thông tin đơn vị đang soạn', 'Active Workspace Profile')}</span>
              </p>
              <button
                type="button"
                onClick={onOpenSettings}
                className="text-[11px] font-bold text-blue-700 hover:underline flex items-center gap-1 cursor-pointer"
              >
                <Settings className="w-3 h-3" />
                <span>{bi('Cài đặt', 'Settings')}</span>
              </button>
            </div>
            <div className="space-y-1 text-[11.5px] text-slate-600">
              <p className="truncate">
                <strong className="text-slate-800">{bi('Trường:', 'School:')}</strong>{' '}
                {isEn
                  ? schoolSettings.schoolName || 'International Elementary & Secondary School'
                  : schoolSettings.schoolName || 'Chưa thiết lập'}
              </p>
              <p className="truncate">
                <strong className="text-slate-800">{bi('Giáo viên:', 'Educator:')}</strong>{' '}
                {isEn
                  ? schoolSettings.teacherName || 'PE Educator'
                  : schoolSettings.teacherName || authUser?.fullName || 'Giáo viên GDTC'}{' '}
                ·{' '}
                <span className="tabular-nums">
                  {bi(`Tuần ${currentWeek}`, `Week ${currentWeek}`)}
                </span>
              </p>
              <p className="truncate">
                <strong className="text-slate-800">{bi('Năm học:', 'Academic Year:')}</strong>{' '}
                {schoolSettings.schoolYear || '2026 - 2027'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] font-semibold text-slate-600">
              <span className="inline-flex items-center gap-1 text-emerald-700">
                {isOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5 text-amber-600" />}
                <span>
                  {isOnline
                    ? bi('Trực tuyến · Hỗ trợ Offline', 'Online · Offline Ready')
                    : bi('Đang dùng chế độ Offline', 'Offline Mode Active')}
                </span>
              </span>
              <span className="text-slate-300">|</span>
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Images className="w-3.5 h-3.5 text-blue-600" />
                <span>{bi(`${imageCount} ảnh SGK`, `${imageCount} PE Visuals`)}</span>
              </span>
            </div>
          </div>

          {/* Col 3: Author & Support (VI) or Clean Workspace & Resources (EN) */}
          <div className="space-y-2">
            {isEn ? (
              <>
                <p className="text-xs font-extrabold text-slate-900">
                  Official Links &amp; Community
                </p>
                <div className="space-y-1 text-[11.5px] text-slate-600 leading-relaxed">
                  <p>
                    <strong className="text-slate-800">PE SmartPlan 2.0 International</strong> —
                    Ready-to-teach K–12 lesson plans, court diagrams, and AI PE media tools.
                  </p>
                </div>
              </>
            ) : (
              <>
                <p className="text-xs font-extrabold text-slate-900">
                  Tác giả, Kênh chính thức &amp; Hỗ trợ
                </p>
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
                      Hỗ trợ / Zalo:{' '}
                      <a
                        href={`https://zalo.me/${appConfig.supportPhone.replace(/\D/g, '')}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-extrabold text-blue-700 hover:underline tabular-nums"
                      >
                        {appConfig.supportPhone}
                      </a>
                    </p>
                  )}
                </div>
              </>
            )}

            <div className="flex flex-wrap items-center gap-1.5 pt-0.5 text-[11px] font-bold">
              <a
                href={isEn ? 'https://pe-smart-planner.vercel.app/' : 'https://giaoan2018.vercel.app/'}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[28px] px-2 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 inline-flex items-center gap-1 transition-colors"
              >
                <Globe className="w-3 h-3 shrink-0" />
                <span>{isEn ? 'pe-smart-planner.vercel.app' : 'giaoan2018.vercel.app'}</span>
              </a>
              {(appConfig.fanpageUrl || 'https://www.facebook.com/PESMARTPLAN20') && (
                <a
                  href={appConfig.fanpageUrl || 'https://www.facebook.com/PESMARTPLAN20'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[28px] px-2 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 inline-flex items-center gap-1 transition-colors"
                >
                  <ExternalLink className="w-3 h-3 shrink-0" />
                  <span>{appConfig.fanpageName || bi('Fanpage Facebook', 'Facebook Page')}</span>
                </a>
              )}
              {(appConfig.facebookGroupUrl || 'https://www.facebook.com/groups/1439037848220116') && (
                <a
                  href={appConfig.facebookGroupUrl || 'https://www.facebook.com/groups/1439037848220116'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[28px] px-2 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 inline-flex items-center gap-1 transition-colors"
                >
                  <Users className="w-3 h-3 shrink-0" />
                  <span>{bi('Nhóm Facebook GV GDTC', 'Facebook PE Community')}</span>
                </a>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <button
                type="button"
                onClick={onOpenWeeklyLibrary}
                className="min-h-[30px] px-2.5 py-1 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-800 border border-slate-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
              >
                <FolderArchive className="w-3.5 h-3.5 text-emerald-600" />
                <span>{bi(`Thư viện (${savedWeeksCount})`, `Library (${savedWeeksCount})`)}</span>
              </button>
              <button
                type="button"
                onClick={() => onSelectTab('tab-intro')}
                className="min-h-[30px] px-2.5 py-1 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
              >
                <Info className="w-3.5 h-3.5 text-blue-600" />
                <span>{bi('Giới thiệu', 'Overview')}</span>
              </button>
              <button
                type="button"
                onClick={() => onSelectTab('tab-feedback')}
                className="min-h-[30px] px-2.5 py-1 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
              >
                <MessageSquareHeart className="w-3.5 h-3.5 text-rose-500" />
                <span>{bi('Góp ý', 'Feedback')}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
});
AppFooterBanner.displayName = 'AppFooterBanner';
