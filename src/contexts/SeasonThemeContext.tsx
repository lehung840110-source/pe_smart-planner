import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import { ambientSoundEngine, SoundTrackId } from '../utils/ambientSoundEngine';
import enBannerMainImg from '../assets/images/en_pe_banner_main_1797120286998.jpg';
import enBannerSpringImg from '../assets/images/en_pe_banner_spring_1797120288886.jpg';
import enBannerSummerImg from '../assets/images/en_pe_banner_summer_1797120288964.jpg';
import enBannerWinterImg from '../assets/images/en_pe_banner_winter_1797120289743.jpg';
export const BANNER_PE_SMART_PLAN_MAIN = '/assets/aistudio/Banner_PE_SMART_PLAN_401986ac.webp';
export const BANNER_PE_SMART_PLAN_XUAN = '/assets/aistudio/T_t_Spring_PE_Smart_Plan_Banner_bd00a662.webp?v=2';
export const BANNER_PE_SMART_PLAN_HA = '/assets/aistudio/PE_Smart_Plan_2.0_Summer_Sports_Poster_312d40a5.webp?v=2';
export const BANNER_PE_SMART_PLAN_DONG = '/assets/aistudio/Winter_PE_Smart_Plan_2.0_Poster_25ddf01f.webp?v=2';

export type SeasonThemeId = 'xuan' | 'ha' | 'thu' | 'dong';
export type UiScaleMode = 'normal' | 'large' | 'xlarge';

export const UI_SCALE_META: Record<
  UiScaleMode,
  { shortBadge: string; labelVi: string; labelEn: string; percent: string }
> = {
  normal: { shortBadge: 'A', labelVi: 'Cỡ chuẩn', labelEn: 'Normal', percent: '100%' },
  large: { shortBadge: 'A+', labelVi: 'Chữ lớn', labelEn: 'Large', percent: '115%' },
  xlarge: { shortBadge: 'A++', labelVi: 'Rất lớn', labelEn: 'XL', percent: '130%' },
};

export interface SeasonThemeMeta {
  id: SeasonThemeId;
  shortLabel: string;
  name: string;
  tagline: string;
  heroTitle: string;
  heroDescription: string;
  quote: string;
  bannerImage: string;
  recommendedTrack: SoundTrackId;
  swatchPrimary: string;
  swatchSecondary: string;
  swatchAccent: string;
  swatchSurface: string;
  metaThemeColor: string;
}

export interface HeroBannerSlide {
  id: string;
  kind: 'brand' | 'season' | 'sport';
  seasonId: SeasonThemeId;
  shortLabel: string;
  alt: string;
  bannerImage: string;
  objectPosition: string;
  preserveFullGraphic?: boolean;
  recommendedTrack: SoundTrackId;
  swatchPrimary: string;
  swatchSecondary: string;
}

export const SEASON_THEMES: SeasonThemeMeta[] = [
  {
    id: 'xuan',
    shortLabel: 'Xuân',
    name: 'Xuân Khởi Sắc',
    tagline: 'Xanh ngọc sức sống · Sáng rõ, tươi mới, giàu năng lượng',
    heroTitle: 'Xuân Khởi Sắc · Khơi Nguồn Năng Lực Vận Động',
    heroDescription:
      'Sân trường xanh mát cùng giáo án GDTC chuẩn GDPT 2018 tự động phân tích động tác, phẩm chất và phân hóa 3 mức độ cho từng học sinh.',
    quote: 'Một tiết thể dục vui khỏe gieo mầm tự tin và sức bền cho cả tuần học tập.',
    bannerImage: BANNER_PE_SMART_PLAN_XUAN,
    recommendedTrack: 'xuan_flute',
    swatchPrimary: '#047857',
    swatchSecondary: '#0F766E',
    swatchAccent: '#E11D48',
    swatchSurface: '#ECFDF5',
    metaThemeColor: '#047857',
  },
  {
    id: 'ha',
    shortLabel: 'Hạ',
    name: 'Hạ Năng Động',
    tagline: 'Xanh biển thể thao · Sắc nét, khỏe khoắn chuẩn sân trường',
    heroTitle: 'Hạ Năng Động · Bứt Phá Trò Chơi & Thể Lực',
    heroDescription:
      'Kết hợp sinh động kho 308+ hình ảnh SGK, sơ đồ đội hình chuẩn 5 khối và chuỗi trò chơi vận động gắn liền giao tiếp – hợp tác.',
    quote: 'Mỗi động tác đúng kỹ thuật là một bước trưởng thành trong ý thức rèn luyện của trẻ.',
    bannerImage: BANNER_PE_SMART_PLAN_HA,
    recommendedTrack: 'ha_waves',
    swatchPrimary: '#0369A1',
    swatchSecondary: '#1D4ED8',
    swatchAccent: '#D97706',
    swatchSurface: '#EFF6FF',
    metaThemeColor: '#0369A1',
  },
  {
    id: 'thu',
    shortLabel: 'Thu',
    name: 'Thu Khai Trường',
    tagline: 'Hổ phách ấm áp · Dịu mắt, trang trọng khi soạn bài buổi tối',
    heroTitle: 'Thu Khai Trường · Chuẩn Mực & Tận Tâm Từng Tiết Dạy',
    heroDescription:
      'Tông màu ấm áp dịu mắt giúp thầy cô thoải mái rà soát PPCT 35 tuần, tùy chỉnh giáo án thông minh và xuất Word in A4 chỉ với một chạm.',
    quote: 'Người thầy tận tâm không chỉ dạy động tác đẹp, mà giúp học sinh yêu việc rèn luyện mỗi ngày.',
    bannerImage: BANNER_PE_SMART_PLAN_MAIN,
    recommendedTrack: 'thu_rain',
    swatchPrimary: '#C2410C',
    swatchSecondary: '#9F1239',
    swatchAccent: '#B45309',
    swatchSurface: '#FFF7ED',
    metaThemeColor: '#C2410C',
  },
  {
    id: 'dong',
    shortLabel: 'Đông',
    name: 'Đông Tinh Khiết',
    tagline: 'Chàm Bắc Âu · Tương phản sâu, chuẩn trình chiếu & dự giờ',
    heroTitle: 'Đông Tinh Khiết · Sắc Sảo, Hiện Đại & Chuyên Nghiệp',
    heroDescription:
      'Không gian học thuật tinh gọn với độ tương phản sâu, tối ưu khi trình chiếu chuyên đề, dự giờ thao giảng và quản lý kho học liệu số.',
    quote: 'Kỷ luật nhẹ nhàng, động viên kịp thời — chìa khóa mở ra niềm vui vận động của học sinh.',
    bannerImage: BANNER_PE_SMART_PLAN_DONG,
    recommendedTrack: 'dong_piano',
    swatchPrimary: '#3730A3',
    swatchSecondary: '#1E293B',
    swatchAccent: '#0284C7',
    swatchSurface: '#EEF2FF',
    metaThemeColor: '#3730A3',
  },
];

export const HERO_BANNER_SLIDES: HeroBannerSlide[] = [
  {
    id: 'pe_smart_plan',
    kind: 'brand',
    seasonId: 'thu',
    shortLabel: 'PE Smart Plan 2.0',
    alt: 'PE SMART PLAN 2.0 — Soạn giáo án Giáo dục thể chất nhẹ nhàng hơn',
    bannerImage: BANNER_PE_SMART_PLAN_MAIN,
    objectPosition: 'object-center',
    recommendedTrack: 'thu_rain',
    swatchPrimary: '#047857',
    swatchSecondary: '#0369A1',
  },
  {
    id: 'xuan',
    kind: 'season',
    seasonId: 'xuan',
    shortLabel: 'Xuân · Tết',
    alt: 'PE SMART PLAN 2.0 — Chủ đề Xuân Tết rực rỡ',
    bannerImage: BANNER_PE_SMART_PLAN_XUAN,
    objectPosition: 'object-center',
    recommendedTrack: 'xuan_flute',
    swatchPrimary: '#047857',
    swatchSecondary: '#0F766E',
  },
  {
    id: 'ha',
    kind: 'season',
    seasonId: 'ha',
    shortLabel: 'Hạ',
    alt: 'PE SMART PLAN 2.0 — Chủ đề Mùa Hạ năng động',
    bannerImage: BANNER_PE_SMART_PLAN_HA,
    objectPosition: 'object-center',
    recommendedTrack: 'ha_waves',
    swatchPrimary: '#0369A1',
    swatchSecondary: '#1D4ED8',
  },
  {
    id: 'dong',
    kind: 'season',
    seasonId: 'dong',
    shortLabel: 'Đông',
    alt: 'PE SMART PLAN 2.0 — Chủ đề Mùa Đông tinh khiết',
    bannerImage: BANNER_PE_SMART_PLAN_DONG,
    objectPosition: 'object-center',
    recommendedTrack: 'dong_piano',
    swatchPrimary: '#3730A3',
    swatchSecondary: '#1E293B',
  },
];

export interface EnglishHeroBannerSlide {
  id: string;
  seasonId: SeasonThemeId;
  kicker: string;
  headline: string;
  subtitle: string;
  shortLabel: string;
  alt: string;
  bannerImage: string;
  recommendedTrack: SoundTrackId;
  swatchPrimary: string;
  swatchSecondary: string;
}

export const ENGLISH_HERO_BANNER_SLIDES: EnglishHeroBannerSlide[] = [
  {
    id: 'en_brand',
    seasonId: 'thu',
    kicker: 'PE SmartPlan 2.0 · Grades 1–12',
    headline: 'Physical Education Lesson Planning, Made Effortless',
    subtitle:
      'Build differentiated 4-phase lessons with tactical court formations, movement visuals, and one-click A4 Word & PDF exports.',
    shortLabel: 'PE SmartPlan 2.0',
    alt: 'PE teacher leading students through outdoor track warm-up stretching with a tablet',
    bannerImage: enBannerMainImg,
    recommendedTrack: 'thu_rain',
    swatchPrimary: '#0F172A',
    swatchSecondary: '#1E3A8A',
  },
  {
    id: 'en_spring',
    seasonId: 'xuan',
    kicker: 'Spring Active · Primary PE (Grades 1–5)',
    headline: 'Energetic Warm-Ups, Agility & Fundamental Movement',
    subtitle:
      'Structured 35-week curriculum featuring obstacle relays, balance games, and inclusive stations for every young learner.',
    shortLabel: 'Spring Active',
    alt: 'Elementary students running through colorful spring agility cones and hurdles on a green field',
    bannerImage: enBannerSpringImg,
    recommendedTrack: 'xuan_flute',
    swatchPrimary: '#065F46',
    swatchSecondary: '#0F766E',
  },
  {
    id: 'en_summer',
    seasonId: 'ha',
    kicker: 'Summer Athletics · Middle & High School (Grades 6–12)',
    headline: 'Multi-Sport Tactics, Team Relays & Court Drills',
    subtitle:
      'Ready-to-teach units for Track & Field, Basketball, Soccer, Volleyball, and Badminton with built-in tactical diagrams.',
    shortLabel: 'Summer Athletics',
    alt: 'Students practicing basketball passing and sprint relays on a sunlit outdoor multi-sport court',
    bannerImage: enBannerSummerImg,
    recommendedTrack: 'ha_waves',
    swatchPrimary: '#0369A1',
    swatchSecondary: '#1D4ED8',
  },
  {
    id: 'en_winter',
    seasonId: 'dong',
    kicker: 'Indoor Gym Studio · All-Weather PE Readiness',
    headline: 'Gymnastics, Mobility & Calm Focus Workspace',
    subtitle:
      'Polished indoor routines, flexibility progressions, and ambient focus audio designed for effortless weekly prep.',
    shortLabel: 'Indoor Gym',
    alt: 'Students practicing gymnastics balance and guided stretching inside a bright wooden school gymnasium',
    bannerImage: enBannerWinterImg,
    recommendedTrack: 'dong_piano',
    swatchPrimary: '#312E81',
    swatchSecondary: '#1E293B',
  },
];

const SEASON_STORAGE_KEY = 'pe_smartplan_season_theme';
const UI_SCALE_STORAGE_KEY = 'pe_smartplan_ui_scale';
const EFFECTS_STORAGE_KEY = 'pe_smartplan_season_effects';
const BANNER_COLLAPSED_KEY = 'pe_smartplan_hero_banner_collapsed';

interface SeasonThemeContextValue {
  season: SeasonThemeId;
  seasonMeta: SeasonThemeMeta;
  setSeason: (next: SeasonThemeId) => void;
  cycleSeason: () => SeasonThemeMeta;
  uiScale: UiScaleMode;
  setUiScale: (next: UiScaleMode) => void;
  toggleUiScale: () => UiScaleMode;
  effectsEnabled: boolean;
  setEffectsEnabled: (next: boolean) => void;
  toggleEffects: () => boolean;
  bannerCollapsed: boolean;
  setBannerCollapsed: (next: boolean) => void;
  toggleBannerCollapsed: () => boolean;
  activeSoundTrack: SoundTrackId | null;
  customTrackTitle: string | null;
  soundVolume: number;
  playSoundTrack: (track: SoundTrackId) => void;
  playCustomSoundFile: (file: File) => void;
  stopSoundTrack: () => void;
  setSoundVolume: (vol: number) => void;
}

const SeasonThemeContext = createContext<SeasonThemeContextValue | null>(null);

function readInitialSeason(): SeasonThemeId {
  if (typeof window === 'undefined') return 'xuan';
  try {
    const saved = window.localStorage.getItem(SEASON_STORAGE_KEY);
    if (saved === 'xuan' || saved === 'ha' || saved === 'thu' || saved === 'dong') {
      return saved;
    }
    const attr = document.documentElement.dataset.season;
    if (attr === 'xuan' || attr === 'ha' || attr === 'thu' || attr === 'dong') {
      return attr;
    }
  } catch {
    // Ignore storage access restrictions
  }
  return 'xuan';
}

function readInitialUiScale(): UiScaleMode {
  if (typeof window === 'undefined') return 'large';
  try {
    const saved = window.localStorage.getItem(UI_SCALE_STORAGE_KEY);
    if (saved === 'normal' || saved === 'large' || saved === 'xlarge') return saved;
  } catch {
    // Ignore
  }
  return 'large';
}

function readInitialBool(key: string, fallback: boolean): boolean {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === 'true') return true;
    if (raw === 'false') return false;
  } catch {
    // Ignore
  }
  return fallback;
}

export const SeasonThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [season, setSeasonState] = useState<SeasonThemeId>(readInitialSeason);
  const [uiScale, setUiScaleState] = useState<UiScaleMode>(readInitialUiScale);
  const [effectsEnabled, setEffectsEnabledState] = useState<boolean>(() =>
    readInitialBool(EFFECTS_STORAGE_KEY, true)
  );
  const [bannerCollapsed, setBannerCollapsedState] = useState<boolean>(() =>
    readInitialBool(BANNER_COLLAPSED_KEY, false)
  );
  const [activeSoundTrack, setActiveSoundTrack] = useState<SoundTrackId | null>(null);
  const [customTrackTitle, setCustomTrackTitle] = useState<string | null>(null);
  const [soundVolume, setSoundVolumeState] = useState<number>(() => ambientSoundEngine.getVolume());

  const seasonMeta = SEASON_THEMES.find((t) => t.id === season) || SEASON_THEMES[0];

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.dataset.season = season;
    try {
      window.localStorage.setItem(SEASON_STORAGE_KEY, season);
    } catch {
      // Ignore
    }
    const metaTag = document.querySelector('meta[name="theme-color"]');
    if (metaTag) {
      metaTag.setAttribute('content', seasonMeta.metaThemeColor);
    }
  }, [season, seasonMeta.metaThemeColor]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.dataset.uiScale = uiScale;
    try {
      window.localStorage.setItem(UI_SCALE_STORAGE_KEY, uiScale);
    } catch {
      // Ignore
    }
  }, [uiScale]);

  useEffect(() => {
    try {
      window.localStorage.setItem(EFFECTS_STORAGE_KEY, String(effectsEnabled));
    } catch {
      // Ignore
    }
  }, [effectsEnabled]);

  useEffect(() => {
    try {
      window.localStorage.setItem(BANNER_COLLAPSED_KEY, String(bannerCollapsed));
    } catch {
      // Ignore
    }
  }, [bannerCollapsed]);

  const setSeason = useCallback((next: SeasonThemeId) => {
    setSeasonState(next);
  }, []);

  const cycleSeason = useCallback(() => {
    const idx = SEASON_THEMES.findIndex((t) => t.id === season);
    const nextMeta = SEASON_THEMES[(idx + 1) % SEASON_THEMES.length];
    setSeasonState(nextMeta.id);
    return nextMeta;
  }, [season]);

  const setUiScale = useCallback((next: UiScaleMode) => {
    setUiScaleState(next);
  }, []);

  const toggleUiScale = useCallback(() => {
    const next: UiScaleMode =
      uiScale === 'normal' ? 'large' : uiScale === 'large' ? 'xlarge' : 'normal';
    setUiScaleState(next);
    return next;
  }, [uiScale]);

  const setEffectsEnabled = useCallback((next: boolean) => {
    setEffectsEnabledState(next);
  }, []);

  const toggleEffects = useCallback(() => {
    const next = !effectsEnabled;
    setEffectsEnabledState(next);
    return next;
  }, [effectsEnabled]);

  const setBannerCollapsed = useCallback((next: boolean) => {
    setBannerCollapsedState(next);
  }, []);

  const toggleBannerCollapsed = useCallback(() => {
    const next = !bannerCollapsed;
    setBannerCollapsedState(next);
    return next;
  }, [bannerCollapsed]);

  const playSoundTrack = useCallback((track: SoundTrackId) => {
    ambientSoundEngine.play(track);
    setActiveSoundTrack(track);
  }, []);

  const playCustomSoundFile = useCallback((file: File) => {
    ambientSoundEngine.playCustomFile(file);
    setCustomTrackTitle(ambientSoundEngine.getCustomTrackTitle());
    setActiveSoundTrack('custom_file');
  }, []);

  const stopSoundTrack = useCallback(() => {
    ambientSoundEngine.stop();
    setActiveSoundTrack(null);
  }, []);

  const setSoundVolume = useCallback((vol: number) => {
    ambientSoundEngine.setVolume(vol);
    setSoundVolumeState(ambientSoundEngine.getVolume());
  }, []);

  const contextValue = useMemo<SeasonThemeContextValue>(
    () => ({
      season,
      seasonMeta,
      setSeason,
      cycleSeason,
      uiScale,
      setUiScale,
      toggleUiScale,
      effectsEnabled,
      setEffectsEnabled,
      toggleEffects,
      bannerCollapsed,
      setBannerCollapsed,
      toggleBannerCollapsed,
      activeSoundTrack,
      customTrackTitle,
      soundVolume,
      playSoundTrack,
      playCustomSoundFile,
      stopSoundTrack,
      setSoundVolume,
    }),
    [
      season,
      seasonMeta,
      setSeason,
      cycleSeason,
      uiScale,
      setUiScale,
      toggleUiScale,
      effectsEnabled,
      setEffectsEnabled,
      toggleEffects,
      bannerCollapsed,
      setBannerCollapsed,
      toggleBannerCollapsed,
      activeSoundTrack,
      customTrackTitle,
      soundVolume,
      playSoundTrack,
      playCustomSoundFile,
      stopSoundTrack,
      setSoundVolume,
    ]
  );

  return (
    <SeasonThemeContext.Provider value={contextValue}>
      {children}
    </SeasonThemeContext.Provider>
  );
};

export function useSeasonTheme(): SeasonThemeContextValue {
  const ctx = useContext(SeasonThemeContext);
  if (!ctx) {
    throw new Error('useSeasonTheme must be used inside SeasonThemeProvider');
  }
  return ctx;
}
