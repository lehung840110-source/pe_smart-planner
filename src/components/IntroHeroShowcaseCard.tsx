import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Award,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Film,
  Flag,
  Layers,
  Loader2,
  Mail,
  Pause,
  Phone,
  Play,
  School,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
  X
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { auth } from '../firebase';
import { ADMIN_OWNER_EMAIL } from '../utils/subscriptionPlans';

export type HeroDecorBlendMode = 'normal' | 'lighten' | 'screen' | 'soft-light';

export interface HeroDecorVideoItem {
  id: string;
  title: string;
  badge: string;
  subtitle: string;
  videoUrl: string;
  durationSec: number;
  hasAudio: boolean;
  isCustom?: boolean;
  baseBackdropClass: string;
}

interface HeroDecorConfigResponse {
  showAuthorCardOnIntro: boolean;
  activeVideoId: string;
  blendMode: HeroDecorBlendMode;
  videoOpacity: number;
  customVideos: Array<{
    id: string;
    title: string;
    badge: string;
    subtitle: string;
    videoUrl: string;
    durationSec: number;
    hasAudio: boolean;
    createdAt: number;
  }>;
  updatedAt: number;
}

const LOCAL_CACHE_KEY = 'pe_hero_decor_config_v2';

export const PRESET_HERO_DECOR_VIDEOS: HeroDecorVideoItem[] = [
  {
    id: 'vietnam_flag',
    title: 'Lá Cờ Tổ Quốc Tung Bay',
    badge: 'Tự hào Việt Nam',
    subtitle: 'Khơi dậy niềm tự hào dân tộc, tinh thần rèn luyện thân thể theo gương Bác Hồ vĩ đại.',
    videoUrl: '/assets/hero-decor/vietnam_flag_10s.mp4',
    durationSec: 10,
    hasAudio: true,
    baseBackdropClass: 'from-slate-950 via-rose-950/90 to-slate-950'
  },
  {
    id: 'pe_school_energy',
    title: 'Sân Trường GDTC Năng Động',
    badge: 'GDTC Hiện Đại',
    subtitle: 'Không gian dạy học Giáo dục Thể chất hiện đại, sinh động và giàu cảm hứng mỗi ngày.',
    videoUrl: '/assets/hero-decor/pe_school_energy_10s.mp4',
    durationSec: 10,
    hasAudio: false,
    baseBackdropClass: 'from-slate-950 via-blue-950 to-indigo-950'
  },
  {
    id: 'spring_tet_decor',
    title: 'Xuân Khởi Sắc · Mùa Lễ Hội',
    badge: 'Xuân · Khai Xuân',
    subtitle: 'Chủ đề trang trí định kỳ dịp đầu năm mới, lễ hội mùa xuân và phong trào thể thao học đường.',
    videoUrl: '/assets/hero-decor/spring_tet_decor_10s.mp4',
    durationSec: 10,
    hasAudio: false,
    baseBackdropClass: 'from-slate-950 via-amber-950/90 to-rose-950'
  },
  {
    id: 'summer_sports',
    title: 'Hạ Bứt Phá · Hội Khỏe Phù Đổng',
    badge: 'Thể Thao Học Đường',
    subtitle: 'Điểm nhấn sôi động cho mùa thi đấu Hội khỏe Phù Đổng, tổng kết năm học và trại hè.',
    videoUrl: '/assets/hero-decor/summer_sports_10s.mp4',
    durationSec: 10,
    hasAudio: false,
    baseBackdropClass: 'from-slate-950 via-emerald-950/90 to-blue-950'
  },
  {
    id: 'winter_academic',
    title: 'Tri Ân 20/11 & Chuyên Đề Năm Học',
    badge: 'Tri Ân · Chuyên Đề',
    subtitle: 'Tông màu trang trọng dành cho dịp 20/11, hội giảng giáo viên giỏi và sinh hoạt chuyên môn.',
    videoUrl: '/assets/hero-decor/winter_academic_10s.mp4',
    durationSec: 10,
    hasAudio: false,
    baseBackdropClass: 'from-slate-950 via-indigo-950 to-slate-900'
  }
];

const BLEND_MODE_OPTIONS: Array<{
  id: HeroDecorBlendMode;
  label: string;
  desc: string;
  twClass: string;
}> = [
  {
    id: 'lighten',
    label: 'Hòa trộn Rực rỡ',
    desc: 'Lá cờ đỏ sao vàng nổi bật sống động trên nền tối (Khuyên dùng)',
    twClass: 'mix-blend-lighten'
  },
  {
    id: 'screen',
    label: 'Hòa trộn Ánh sáng',
    desc: 'Hiệu ứng sáng thoáng, lan tỏa ánh sáng hiện đại toàn banner',
    twClass: 'mix-blend-screen'
  },
  {
    id: 'soft-light',
    label: 'Hòa trộn Dịu mắt',
    desc: 'Hòa quyện sâu vào nền xanh navy, ưu tiên tối đa độ êm dịu chữ',
    twClass: 'mix-blend-soft-light'
  },
  {
    id: 'normal',
    label: 'Sắc nét toàn khung',
    desc: 'Giữ nguyên màu sắc gốc của video kèm lớp phủ tương phản chữ',
    twClass: 'mix-blend-normal'
  }
];

const OPACITY_PRESETS: Array<{ value: number; label: string; twClass: string }> = [
  { value: 45, label: '45% Dịu nhẹ', twClass: 'opacity-45' },
  { value: 60, label: '60% Cân bằng', twClass: 'opacity-60' },
  { value: 78, label: '78% Tự hào', twClass: 'opacity-80' },
  { value: 90, label: '90% Rực rỡ', twClass: 'opacity-90' }
];

function resolveBlendClass(mode: HeroDecorBlendMode): string {
  return BLEND_MODE_OPTIONS.find((m) => m.id === mode)?.twClass || 'mix-blend-lighten';
}

function resolveOpacityClass(val: number): string {
  if (val <= 50) return 'opacity-45';
  if (val <= 68) return 'opacity-60';
  if (val <= 84) return 'opacity-80';
  return 'opacity-90';
}

function readCachedHeroDecor(): HeroDecorConfigResponse {
  try {
    const raw = localStorage.getItem(LOCAL_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        showAuthorCardOnIntro: Boolean(parsed?.showAuthorCardOnIntro),
        activeVideoId:
          typeof parsed?.activeVideoId === 'string' && parsed.activeVideoId
            ? parsed.activeVideoId
            : 'vietnam_flag',
        blendMode:
          parsed?.blendMode === 'normal' ||
          parsed?.blendMode === 'lighten' ||
          parsed?.blendMode === 'screen' ||
          parsed?.blendMode === 'soft-light'
            ? parsed.blendMode
            : 'lighten',
        videoOpacity: Number.isFinite(Number(parsed?.videoOpacity))
          ? Number(parsed.videoOpacity)
          : 78,
        customVideos: Array.isArray(parsed?.customVideos) ? parsed.customVideos : [],
        updatedAt: Number(parsed?.updatedAt || 0)
      };
    }
  } catch {
    // ignore cache error
  }
  return {
    showAuthorCardOnIntro: false,
    activeVideoId: 'vietnam_flag',
    blendMode: 'lighten',
    videoOpacity: 78,
    customVideos: [],
    updatedAt: 0
  };
}

function writeCachedHeroDecor(cfg: HeroDecorConfigResponse) {
  try {
    localStorage.setItem(LOCAL_CACHE_KEY, JSON.stringify(cfg));
  } catch {
    // ignore storage quota errors
  }
}

interface IntroHeroBannerProps {
  children: React.ReactNode;
  showToast?: (msg: string) => void;
}

export const IntroHeroBanner: React.FC<IntroHeroBannerProps> = ({ children, showToast }) => {
  const { user, token } = useAuth();
  const { isEn, bi } = useLanguage();
  const isAdmin = Boolean(
    user &&
      (user.role === 'admin' ||
        String(user.email || '').trim().toLowerCase() === ADMIN_OWNER_EMAIL.toLowerCase())
  );

  const [serverConfig, setServerConfig] = useState<HeroDecorConfigResponse>(() =>
    readCachedHeroDecor()
  );
  const [showAuthorView, setShowAuthorView] = useState<boolean>(() =>
    readCachedHeroDecor().showAuthorCardOnIntro
  );
  const [previewVideoId, setPreviewVideoId] = useState<string>(() =>
    readCachedHeroDecor().activeVideoId
  );
  const [isMuted, setIsMuted] = useState<boolean>(true);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [isManagerOpen, setIsManagerOpen] = useState<boolean>(false);
  const [isSavingConfig, setIsSavingConfig] = useState<boolean>(false);

  // Admin upload form states
  const [uploadTitle, setUploadTitle] = useState<string>('');
  const [uploadBadge, setUploadBadge] = useState<string>('Điểm nhấn định kỳ');
  const [uploadSubtitle, setUploadSubtitle] = useState<string>('');
  const [uploadDurationSec, setUploadDurationSec] = useState<number>(10);
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const hasUserToggledAuthorRef = useRef<boolean>(false);

  const allVideos = useMemo<HeroDecorVideoItem[]>(() => {
    const customItems: HeroDecorVideoItem[] = (serverConfig.customVideos || []).map((v) => ({
      id: v.id,
      title: v.title,
      badge: v.badge || (isEn ? 'Featured' : 'Định kỳ'),
      subtitle:
        v.subtitle ||
        (isEn
          ? 'Custom blended full-banner backdrop video.'
          : 'Video trang trí định kỳ hòa trộn toàn banner trang giới thiệu.'),
      videoUrl: v.videoUrl,
      durationSec: v.durationSec || 10,
      hasAudio: Boolean(v.hasAudio),
      isCustom: true,
      baseBackdropClass: 'from-slate-950 via-blue-950 to-slate-950'
    }));
    const localizedPresets: HeroDecorVideoItem[] = isEn
      ? PRESET_HERO_DECOR_VIDEOS.map((p) => {
          if (p.id === 'vietnam_flag') {
            return {
              ...p,
              title: 'Vietnam National Flag',
              badge: 'Pride of Vietnam',
              subtitle:
                'Celebrating national pride, healthy schools, and active physical education.'
            };
          }
          if (p.id === 'pe_school_energy') {
            return {
              ...p,
              title: 'Active PE Schoolyard',
              badge: 'Modern PE',
              subtitle:
                'Vibrant, student-centered Physical Education environment built for daily movement.'
            };
          }
          if (p.id === 'spring_tet_decor') {
            return {
              ...p,
              title: 'Spring Festival & New Term',
              badge: 'Spring Edition',
              subtitle:
                'Seasonal backdrop for spring school sports festivals and community wellness.'
            };
          }
          if (p.id === 'summer_sports') {
            return {
              ...p,
              title: 'Summer School Sports Games',
              badge: 'Athletics Day',
              subtitle:
                'Energetic highlight for school track & field meets and summer athletics.'
            };
          }
          if (p.id === 'winter_academic') {
            return {
              ...p,
              title: "Teachers' Day & Workshops",
              badge: 'Educator Tribute',
              subtitle:
                'Refined theme for educator appreciation, demo lessons, and PE conferences.'
            };
          }
          return p;
        })
      : PRESET_HERO_DECOR_VIDEOS;
    return [...customItems, ...localizedPresets];
  }, [serverConfig.customVideos, isEn]);

  const activeVideo = useMemo<HeroDecorVideoItem>(() => {
    return (
      allVideos.find((v) => v.id === previewVideoId) ||
      allVideos.find((v) => v.id === serverConfig.activeVideoId) ||
      PRESET_HERO_DECOR_VIDEOS[0]
    );
  }, [allVideos, previewVideoId, serverConfig.activeVideoId]);

  const activeIndex = useMemo(() => {
    const idx = allVideos.findIndex((v) => v.id === activeVideo.id);
    return idx >= 0 ? idx : 0;
  }, [allVideos, activeVideo.id]);

  // Fetch global hero decorative config on mount
  useEffect(() => {
    let cancelled = false;
    fetch('/api/hero-decor')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data?.success || !data?.config) return;
        const cfg: HeroDecorConfigResponse = {
          showAuthorCardOnIntro: Boolean(data.config.showAuthorCardOnIntro),
          activeVideoId: String(data.config.activeVideoId || 'vietnam_flag'),
          blendMode:
            data.config.blendMode === 'normal' ||
            data.config.blendMode === 'lighten' ||
            data.config.blendMode === 'screen' ||
            data.config.blendMode === 'soft-light'
              ? data.config.blendMode
              : 'lighten',
          videoOpacity: Number.isFinite(Number(data.config.videoOpacity))
            ? Number(data.config.videoOpacity)
            : 78,
          customVideos: Array.isArray(data.config.customVideos) ? data.config.customVideos : [],
          updatedAt: Number(data.config.updatedAt || Date.now())
        };
        setServerConfig(cfg);
        writeCachedHeroDecor(cfg);
        setPreviewVideoId(cfg.activeVideoId);
        if (!hasUserToggledAuthorRef.current) {
          setShowAuthorView(cfg.showAuthorCardOnIntro);
        }
      })
      .catch(() => {
        // fallback silently to cached/default config
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Keep full-banner background video playing smoothly
  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    el.muted = isMuted;
    setIsPaused(false);
    const playPromise = el.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        el.muted = true;
        setIsMuted(true);
        el.play().catch(() => {});
      });
    }
  }, [activeVideo.videoUrl, isMuted]);

  const handleTogglePlayPause = useCallback(() => {
    const el = videoRef.current;
    if (!el) return;
    if (el.paused) {
      el.play().catch(() => {});
      setIsPaused(false);
    } else {
      el.pause();
      setIsPaused(true);
    }
  }, []);

  const handleToggleMute = useCallback(() => {
    const el = videoRef.current;
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    if (el) {
      el.muted = nextMuted;
      if (!nextMuted && el.paused) {
        el.play().catch(() => {});
        setIsPaused(false);
      }
    }
  }, [isMuted]);

  const handleStepVideo = useCallback(
    (delta: number) => {
      if (allVideos.length <= 1) return;
      const nextIdx = (activeIndex + delta + allVideos.length) % allVideos.length;
      setPreviewVideoId(allVideos[nextIdx].id);
    },
    [allVideos, activeIndex]
  );

  const handleLocalToggleAuthor = useCallback(() => {
    hasUserToggledAuthorRef.current = true;
    setShowAuthorView((prev) => !prev);
  }, []);

  const buildAdminHeaders = useCallback(
    async (baseHeaders: Record<string, string>): Promise<Record<string, string>> => {
      const headers: Record<string, string> = { ...baseHeaders };
      if (token && !token.startsWith('local_')) {
        headers.Authorization = `Bearer ${token}`;
      }
      try {
        const fbUser = auth.currentUser;
        if (fbUser) {
          const idToken = await fbUser.getIdToken();
          if (idToken) {
            headers['X-Firebase-Id-Token'] = idToken;
          }
        }
      } catch {
        // ignore firebase token error
      }
      return headers;
    },
    [token]
  );

  const saveAdminHeroConfig = useCallback(
    async (
      patch: {
        showAuthorCardOnIntro?: boolean;
        activeVideoId?: string;
        blendMode?: HeroDecorBlendMode;
        videoOpacity?: number;
        deleteCustomVideoId?: string;
      },
      successMsg: string
    ) => {
      if (!isAdmin) return;
      setIsSavingConfig(true);
      try {
        const headers = await buildAdminHeaders({
          'Content-Type': 'application/json'
        });

        const res = await fetch('/api/admin/hero-decor', {
          method: 'PUT',
          headers,
          credentials: 'include',
          body: JSON.stringify(patch)
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data?.success || !data?.config) {
          throw new Error(data?.error || 'Không thể lưu cấu hình banner trang giới thiệu.');
        }

        const cfg: HeroDecorConfigResponse = data.config;
        setServerConfig(cfg);
        writeCachedHeroDecor(cfg);
        if (typeof patch.activeVideoId === 'string' || patch.deleteCustomVideoId) {
          setPreviewVideoId(cfg.activeVideoId);
        }
        if (typeof patch.showAuthorCardOnIntro === 'boolean') {
          hasUserToggledAuthorRef.current = true;
          setShowAuthorView(cfg.showAuthorCardOnIntro);
        }
        showToast?.(successMsg);
      } catch (err: any) {
        showToast?.(err?.message || 'Lỗi khi lưu cấu hình video nền banner.');
      } finally {
        setIsSavingConfig(false);
      }
    },
    [isAdmin, buildAdminHeaders, showToast]
  );

  const handleUploadCustomVideo = useCallback(
    async (file: File) => {
      if (!isAdmin) return;
      setUploadError(null);

      const allowedTypes = ['video/mp4', 'video/webm', 'video/quicktime', 'video/x-matroska'];
      const extOk = /\.(mp4|webm|mov|m4v|mkv)$/i.test(file.name);
      if (!allowedTypes.includes(file.type) && !extOk) {
        setUploadError('Vui lòng chọn tệp video định dạng MP4, WebM hoặc MOV.');
        return;
      }
      if (file.size > 44 * 1024 * 1024) {
        setUploadError('Dung lượng video tối đa 44 MB. Hãy chọn video ngắn hơn để tối ưu tải nhanh.');
        return;
      }

      setIsUploading(true);
      try {
        const cleanTitle =
          uploadTitle.trim() || file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
        const cleanBadge = uploadBadge.trim() || 'Điểm nhấn định kỳ';
        const cleanSubtitle =
          uploadSubtitle.trim() ||
          `Video trang trí ${uploadDurationSec} giây hòa trộn toàn banner trang giới thiệu PE SmartPlan.`;

        const headers = await buildAdminHeaders({
          'Content-Type': 'application/octet-stream',
          'x-file-name': encodeURIComponent(file.name),
          'x-title': encodeURIComponent(cleanTitle),
          'x-badge': encodeURIComponent(cleanBadge),
          'x-subtitle': encodeURIComponent(cleanSubtitle),
          'x-duration-sec': String(uploadDurationSec)
        });

        const arrayBuf = await file.arrayBuffer();
        const res = await fetch('/api/admin/hero-decor/upload', {
          method: 'POST',
          headers,
          credentials: 'include',
          body: arrayBuf
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data?.success || !data?.config) {
          throw new Error(data?.error || 'Không thể xử lý và tải video trang trí lên máy chủ.');
        }

        const cfg: HeroDecorConfigResponse = data.config;
        setServerConfig(cfg);
        writeCachedHeroDecor(cfg);
        setPreviewVideoId(cfg.activeVideoId);
        setUploadTitle('');
        setUploadSubtitle('');
        if (fileInputRef.current) fileInputRef.current.value = '';
        showToast?.(
          `Đã tối ưu ${uploadDurationSec}s và phủ nền toàn banner với video "${cleanTitle}"!`
        );
      } catch (err: any) {
        setUploadError(err?.message || 'Lỗi khi tải video trang trí lên máy chủ.');
      } finally {
        setIsUploading(false);
      }
    },
    [isAdmin, buildAdminHeaders, uploadTitle, uploadBadge, uploadSubtitle, uploadDurationSec, showToast]
  );

  const blendTwClass = resolveBlendClass(serverConfig.blendMode);
  const opacityTwClass = resolveOpacityClass(serverConfig.videoOpacity);

  return (
    <>
      <section
        className={`relative overflow-hidden bg-gradient-to-br ${activeVideo.baseBackdropClass} text-white rounded-2xl p-5 sm:p-8 shadow-xl border border-white/15`}
      >
        {/* FULL-BANNER BLENDED BACKGROUND VIDEO LAYER */}
        <video
          ref={videoRef}
          key={activeVideo.videoUrl}
          src={activeVideo.videoUrl}
          autoPlay
          loop
          muted={isMuted}
          playsInline
          preload="metadata"
          aria-hidden="true"
          className={`absolute inset-0 w-full h-full object-cover object-center pointer-events-none select-none transition-opacity duration-500 ${blendTwClass} ${opacityTwClass}`}
        />

        {/* MEASURED DIRECTIONAL CONTRAST SCRIM (KEEPS LEFT TEXT SHARP & RIGHT VIDEO VIBRANT) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/62 to-slate-950/15"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-slate-950/35"
        />

        {/* FOREGROUND HERO CONTENT */}
        <div className="relative z-10 flex flex-col gap-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            {/* Main Left Hero Narrative & CTA Controls */}
            <div className="flex-1 min-w-0">{children}</div>

            {/* Optional Right Author Card (Hidden in English mode & hidden by default in VI) */}
            {!isEn && showAuthorView && (
              <div className="bg-white/95 backdrop-blur-md text-slate-900 rounded-2xl p-5 shadow-2xl border border-white/60 lg:w-80 shrink-0 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white flex items-center justify-center font-extrabold text-sm shadow-xs shrink-0">
                      @HL
                    </div>
                    <div className="min-w-0">
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-blue-700">
                        <Award className="w-3 h-3" /> {bi('Đơn Vị Phát Triển', 'Developed By')}
                      </span>
                      <h3 className="text-base font-extrabold text-slate-900 mt-0.5 truncate">
                        @HL PE SM2.0
                      </h3>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleLocalToggleAuthor}
                    title={bi(
                      'Ẩn thông tin tác giả để ngắm trọn vẹn nền video',
                      'Hide creator card to view the full video backdrop'
                    )}
                    className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center gap-1 shrink-0 transition cursor-pointer whitespace-nowrap"
                  >
                    <EyeOff className="w-3.5 h-3.5 text-slate-600" />
                    <span>{bi('Ẩn', 'Hide')}</span>
                  </button>
                </div>

                <div className="border-t border-slate-200/80 pt-3 space-y-2 text-xs text-slate-700">
                  <div className="flex items-start gap-2">
                    <School className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                    <span>
                      <strong>{bi('Chức danh & Đơn vị:', 'Role & School:')}</strong>{' '}
                      {bi(
                        'Giáo viên Trường TH&THCS Nghĩa Hiệp',
                        'PE Teacher, Nghia Hiep Primary & Secondary School (Vietnam)'
                      )}
                    </span>
                  </div>
                  <div className="flex items-start gap-2">
                    <Layers className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>
                      <strong>{bi('Chuyên môn:', 'Specialty:')}</strong>{' '}
                      {bi(
                        'Bộ môn Giáo dục Thể chất (Khối 1–5 & mở rộng THCS/THPT)',
                        'Physical Education & Sports Pedagogy (K–12)'
                      )}
                    </span>
                  </div>
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                    <span>
                      <strong>{bi('Sứ mệnh:', 'Mission:')}</strong>{' '}
                      {bi(
                        'Tiết kiệm tối đa thời gian soạn giảng, nâng cao chất lượng dạy học động tác GDTC.',
                        'Save PE teachers hours of prep work and elevate visual movement instruction.'
                      )}
                    </span>
                  </div>
                  <div className="flex items-start gap-2 pt-1.5 border-t border-slate-200/80">
                    <Mail className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <span className="break-all">
                      <strong>Email:</strong>{' '}
                      <a
                        href="mailto:quantri@smartplan.pro.vn"
                        className="text-blue-700 hover:underline font-semibold"
                      >
                        quantri@smartplan.pro.vn
                      </a>
                    </span>
                  </div>
                  <div className="flex items-start gap-2">
                    <Phone className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span className="tabular-nums">
                      <strong>{bi('Điện thoại / Zalo:', 'Phone / Zalo:')}</strong>{' '}
                      <a
                        href="tel:0915900112"
                        className="text-blue-700 hover:underline font-semibold"
                      >
                        0915900112
                      </a>
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* SLEEK BOTTOM BANNER BAR: ACTIVE VIDEO THEME, AUDIO/PLAYBACK, AUTHOR TOGGLE & ADMIN BLEND/SWAP */}
          <div className="pt-3 border-t border-white/15 flex flex-wrap items-center justify-between gap-3">
            {/* Active Background Theme Metadata & Quick Prev/Next */}
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex items-center gap-1.5 text-xs text-white/95 font-semibold min-w-0">
                {activeVideo.id === 'vietnam_flag' ? (
                  <Flag className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                )}
                <span className="truncate max-w-[200px] sm:max-w-[280px]">{activeVideo.title}</span>
                <span aria-hidden="true" className="text-white/40">·</span>
                <span className="text-amber-200/90 text-[11px] whitespace-nowrap">
                  {activeVideo.badge}
                </span>
                <span aria-hidden="true" className="text-white/40 hidden sm:inline">·</span>
                <span className="text-white/70 text-[11px] tabular-nums hidden sm:inline whitespace-nowrap">
                  {activeVideo.durationSec}s ({activeIndex + 1}/{allVideos.length})
                </span>
              </div>

              {allVideos.length > 1 && (
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleStepVideo(-1)}
                    title={bi('Chuyển video nền trước', 'Previous backdrop video')}
                    className="w-7 h-7 rounded-lg bg-slate-950/55 hover:bg-slate-900/85 text-white border border-white/15 backdrop-blur-sm flex items-center justify-center transition cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStepVideo(1)}
                    title={bi('Chuyển video nền tiếp theo', 'Next backdrop video')}
                    className="w-7 h-7 rounded-lg bg-slate-950/55 hover:bg-slate-900/85 text-white border border-white/15 backdrop-blur-sm flex items-center justify-center transition cursor-pointer"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            {/* Right Controls: Sound, Play/Pause, Toggle Author Card, Admin Blend & Periodic Swap */}
            <div className="flex flex-wrap items-center gap-1.5">
              {activeVideo.hasAudio && (
                <button
                  type="button"
                  onClick={handleToggleMute}
                  title={
                    isMuted
                      ? bi('Bật âm thanh nền hào hùng', 'Turn on backdrop audio')
                      : bi('Tắt âm thanh nền', 'Mute backdrop audio')
                  }
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1.5 border backdrop-blur-sm transition cursor-pointer whitespace-nowrap ${
                    !isMuted
                      ? 'bg-amber-400 text-slate-950 border-amber-200 shadow-sm'
                      : 'bg-slate-950/55 hover:bg-slate-900/85 text-white border-white/20'
                  }`}
                >
                  {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                  <span>
                    {isMuted
                      ? bi('Bật tiếng cờ', 'Audio On')
                      : bi('Đang phát tiếng', 'Playing Audio')}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={handleTogglePlayPause}
                title={
                  isPaused
                    ? bi('Tiếp tục chuyển động nền', 'Resume backdrop motion')
                    : bi('Tạm dừng chuyển động nền', 'Pause backdrop motion')
                }
                className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-slate-950/55 hover:bg-slate-900/85 text-white border border-white/20 backdrop-blur-sm flex items-center gap-1 transition cursor-pointer whitespace-nowrap"
              >
                {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                <span className="hidden sm:inline">
                  {isPaused ? bi('Phát nền', 'Play') : bi('Dừng nền', 'Pause')}
                </span>
              </button>

              {!isEn && (
                <button
                  type="button"
                  onClick={handleLocalToggleAuthor}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border backdrop-blur-sm flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap ${
                    showAuthorView
                      ? 'bg-white text-slate-900 border-white shadow-sm'
                      : 'bg-slate-950/55 hover:bg-slate-900/85 text-white border-white/20'
                  }`}
                >
                  {showAuthorView ? (
                    <>
                      <EyeOff className="w-3.5 h-3.5 text-slate-700" />
                      <span>Ẩn tác giả</span>
                    </>
                  ) : (
                    <>
                      <Eye className="w-3.5 h-3.5 text-sky-300" />
                      <span>Thông tin tác giả</span>
                    </>
                  )}
                </button>
              )}

              {!isEn && isAdmin && (
                <button
                  type="button"
                  onClick={() => setIsManagerOpen(true)}
                  className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-amber-400 hover:bg-amber-300 text-slate-950 flex items-center gap-1.5 transition shadow-sm cursor-pointer whitespace-nowrap"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>Hòa trộn &amp; Đổi video</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ADMIN FULL-BANNER VIDEO BLEND, PERIODIC UPLOAD & AUTHOR VISIBILITY MODAL */}
      {isManagerOpen &&
        isAdmin &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="fixed inset-0 z-[9999] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white text-slate-900 rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl max-h-[88vh] flex flex-col overflow-hidden">
            {/* Header */}
            <div className="px-5 py-4 bg-gradient-to-r from-slate-900 via-blue-950 to-indigo-950 text-white flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-amber-400/20 border border-amber-300/40 text-amber-300 flex items-center justify-center shrink-0">
                  <Film className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-extrabold truncate">
                    Video Nền Hòa Trộn Toàn Banner &amp; Hiển Thị Tác Giả
                  </h3>
                  <p className="text-xs text-blue-200 truncate">
                    Tùy chỉnh kiểu hòa trộn, độ nổi bật video nền (~10s) và thay đổi theo định kỳ
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsManagerOpen(false)}
                className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="p-5 overflow-y-auto space-y-5">
              {/* 1. Blend Mode & Opacity Controls */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3.5">
                <div>
                  <h4 className="text-sm font-extrabold text-slate-900">
                    Chế độ hòa trộn Video nền Banner
                  </h4>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Video phủ tràn 100% khung banner và hòa trộn cùng nền tối giúp lá cờ rực rỡ mà chữ vẫn sắc nét.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {BLEND_MODE_OPTIONS.map((opt) => {
                    const active = serverConfig.blendMode === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={isSavingConfig}
                        onClick={() =>
                          saveAdminHeroConfig(
                            { blendMode: opt.id },
                            `Đã chuyển chế độ nền sang "${opt.label}".`
                          )
                        }
                        className={`text-left px-3 py-2.5 rounded-xl border transition cursor-pointer ${
                          active
                            ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                            : 'bg-white hover:bg-slate-100 text-slate-800 border-slate-200'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-extrabold">{opt.label}</span>
                          {active && <Check className="w-3.5 h-3.5 shrink-0" />}
                        </div>
                        <p
                          className={`text-[11px] mt-0.5 ${
                            active ? 'text-blue-100' : 'text-slate-500'
                          }`}
                        >
                          {opt.desc}
                        </p>
                      </button>
                    );
                  })}
                </div>

                <div className="pt-1">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-bold text-slate-700">Độ nổi bật của video nền</span>
                    <span className="text-xs font-extrabold text-blue-700 tabular-nums">
                      {serverConfig.videoOpacity}%
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                    {OPACITY_PRESETS.map((preset) => {
                      const active =
                        resolveOpacityClass(serverConfig.videoOpacity) === preset.twClass;
                      return (
                        <button
                          key={preset.value}
                          type="button"
                          disabled={isSavingConfig}
                          onClick={() =>
                            saveAdminHeroConfig(
                              { videoOpacity: preset.value },
                              `Đã chỉnh độ nổi bật video nền lên ${preset.value}%.`
                            )
                          }
                          className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer whitespace-nowrap ${
                            active
                              ? 'bg-slate-900 text-white border-slate-900'
                              : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-200'
                          }`}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* 2. Global Author Card Visibility Default */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h4 className="text-sm font-extrabold text-slate-900">
                    Hiển thị thẻ Thông Tin Tác Giả mặc định
                  </h4>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {serverConfig.showAuthorCardOnIntro
                      ? 'Đang mặc định HIỆN thẻ Tác giả bên phải banner.'
                      : 'Đang mặc định ẨN thẻ Tác giả để ngắm trọn vẹn video nền toàn banner.'}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={isSavingConfig}
                  onClick={() =>
                    saveAdminHeroConfig(
                      { showAuthorCardOnIntro: !serverConfig.showAuthorCardOnIntro },
                      !serverConfig.showAuthorCardOnIntro
                        ? 'Đã đặt mặc định HIỆN thẻ Thông tin tác giả.'
                        : 'Đã đặt mặc định ẨN thẻ Tác giả để mở trọn không gian banner!'
                    )
                  }
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shrink-0 transition cursor-pointer whitespace-nowrap ${
                    serverConfig.showAuthorCardOnIntro
                      ? 'bg-slate-800 hover:bg-slate-900 text-white'
                      : 'bg-blue-600 hover:bg-blue-700 text-white'
                  }`}
                >
                  {serverConfig.showAuthorCardOnIntro ? (
                    <>
                      <EyeOff className="w-4 h-4" />
                      <span>Ẩn mặc định (Trọn nền Video)</span>
                    </>
                  ) : (
                    <>
                      <Eye className="w-4 h-4" />
                      <span>Hiện thẻ Tác giả mặc định</span>
                    </>
                  )}
                </button>
              </div>

              {/* 3. Choose Active Periodic Video */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-extrabold text-slate-900">
                    Kho Video Nền Định Kỳ ({allVideos.length} chủ đề · ~10 giây)
                  </h4>
                  <span className="text-[11px] text-slate-500">
                    Bấm chọn để áp dụng toàn hệ thống
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {allVideos.map((vid) => {
                    const isGlobalActive = serverConfig.activeVideoId === vid.id;
                    return (
                      <div
                        key={vid.id}
                        className={`rounded-xl border p-2.5 transition flex flex-col gap-2 ${
                          isGlobalActive
                            ? 'border-blue-500 bg-blue-50/70 ring-2 ring-blue-500/20'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <div className="relative aspect-video rounded-lg overflow-hidden bg-slate-950">
                          <video
                            src={vid.videoUrl}
                            muted
                            loop
                            playsInline
                            preload="metadata"
                            onMouseEnter={(e) => e.currentTarget.play().catch(() => {})}
                            onMouseLeave={(e) => e.currentTarget.pause()}
                            className="w-full h-full object-cover"
                          />
                          <span className="absolute top-1.5 left-1.5 text-[10px] font-bold px-2 py-0.5 rounded bg-slate-950/75 text-white">
                            {vid.badge} · {vid.durationSec}s
                          </span>
                          {isGlobalActive && (
                            <span className="absolute top-1.5 right-1.5 text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500 text-white flex items-center gap-1">
                              <Check className="w-3 h-3" /> Đang dùng
                            </span>
                          )}
                        </div>

                        <div className="min-w-0">
                          <p className="text-xs font-extrabold text-slate-900 truncate">
                            {vid.title}
                          </p>
                          <p className="text-[11px] text-slate-500 line-clamp-1">{vid.subtitle}</p>
                        </div>

                        <div className="flex items-center justify-between gap-1.5 pt-1">
                          <button
                            type="button"
                            disabled={isSavingConfig || isGlobalActive}
                            onClick={() =>
                              saveAdminHeroConfig(
                                { activeVideoId: vid.id },
                                `Đã đặt video "${vid.title}" làm nền hòa trộn toàn banner!`
                              )
                            }
                            className={`flex-1 py-1.5 px-2.5 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                              isGlobalActive
                                ? 'bg-emerald-100 text-emerald-800 cursor-default'
                                : 'bg-blue-600 hover:bg-blue-700 text-white'
                            }`}
                          >
                            {isGlobalActive ? 'Đang làm nền Banner' : 'Đặt làm nền Banner'}
                          </button>

                          {vid.isCustom && (
                            <button
                              type="button"
                              disabled={isSavingConfig}
                              onClick={() =>
                                saveAdminHeroConfig(
                                  { deleteCustomVideoId: vid.id },
                                  `Đã xóa video tự tải "${vid.title}".`
                                )
                              }
                              title="Xóa video tự tải này"
                              className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 transition cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 4. Upload New Periodic Video from PC */}
              <div className="rounded-xl border-2 border-dashed border-indigo-200 bg-indigo-50/40 p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <Upload className="w-4 h-4 text-indigo-600" />
                  <h4 className="text-sm font-extrabold text-indigo-950">
                    Tải Video Nền Định Kỳ Mới Từ Máy Tính (Tự cắt tối ưu ~10 giây)
                  </h4>
                </div>
                <p className="text-xs text-slate-600">
                  Dùng cho các dịp lễ lớn (30/4, 2/9, 20/11, Khai giảng, Tết, Hội khỏe Phù Đổng…). Video tải lên tự động cắt gọn và nén nhẹ chuẩn MP4 để chạy mượt toàn banner.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <input
                    type="text"
                    value={uploadTitle}
                    onChange={(e) => setUploadTitle(e.target.value)}
                    placeholder="Tiêu đề (VD: Chào mừng 2/9)"
                    className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  <input
                    type="text"
                    value={uploadBadge}
                    onChange={(e) => setUploadBadge(e.target.value)}
                    placeholder="Nhãn ngắn (VD: Tự hào dân tộc)"
                    className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  <select
                    value={uploadDurationSec}
                    onChange={(e) => setUploadDurationSec(Number(e.target.value))}
                    className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value={8}>Độ dài: 8 giây (Siêu gọn)</option>
                    <option value={10}>Độ dài: 10 giây (Khuyên dùng)</option>
                    <option value={12}>Độ dài: 12 giây</option>
                    <option value={15}>Độ dài: 15 giây</option>
                  </select>
                </div>

                <input
                  type="text"
                  value={uploadSubtitle}
                  onChange={(e) => setUploadSubtitle(e.target.value)}
                  placeholder="Mô tả ngắn (không bắt buộc)..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />

                {uploadError && (
                  <p className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                    {uploadError}
                  </p>
                )}

                <div className="flex items-center justify-between gap-3">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleUploadCustomVideo(f);
                    }}
                  />
                  <button
                    type="button"
                    disabled={isUploading}
                    onClick={() => fileInputRef.current?.click()}
                    className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white flex items-center gap-2 transition shadow-sm cursor-pointer"
                  >
                    {isUploading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Đang cắt tối ưu {uploadDurationSec}s &amp; tải lên...</span>
                      </>
                    ) : (
                      <>
                        <Upload className="w-4 h-4" />
                        <span>Chọn Video MP4 / WebM Từ Máy Tính</span>
                      </>
                    )}
                  </button>
                  <span className="text-[11px] text-slate-500">Tối đa 44 MB · Tự giữ âm thanh</span>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-end">
              <button
                type="button"
                onClick={() => setIsManagerOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-900 hover:bg-slate-800 text-white transition cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>,
          document.body
        )}
    </>
  );
};
