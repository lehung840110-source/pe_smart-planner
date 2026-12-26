import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  Images,
  BookOpen,
  Wand2,
  Printer,
  RotateCcw,
  Settings,
  School,
  FileUp,
  Palette,
  Users,
  Calendar,
  HardDrive,
  Database,
  LogIn,
  UserCheck,
  Lock,
  Menu,
  X,
  LayoutGrid,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  FlaskConical,
  Sparkles,
  Flower2,
  Sun,
  Leaf,
  Snowflake,
  Wrench,
  Type,
  Music2,
  FolderArchive,
  Compass,
  CloudRain,
  GraduationCap,
  Award,
  Zap,
  Megaphone,
  Globe,
  Home,
  LayoutDashboard
} from 'lucide-react';
import { SchoolSettings } from '../types/gdtc';
import type { AuthUser } from '../contexts/AuthContext';
import { getShortPaidPlanBadge } from '../utils/subscriptionPlans';
import { PWAInstallButton } from './PWAInstallButton';
import { SEASON_THEMES, SeasonThemeId, UI_SCALE_META, useSeasonTheme } from '../contexts/SeasonThemeContext';
import { useAppConfig } from '../contexts/AppConfigContext';
import { useLanguage } from '../contexts/LanguageContext';
import { getWorkspaceNavTabs } from '../data/navTabs';
import { SeaCountryCurriculum } from '../data/seaPeCurricula';

interface HeaderProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  imageCount: number;
  schoolSettings: SchoolSettings;
  onOpenSettings: () => void;
  onResetData: () => void;
  onOpenImport?: () => void;
  onOpenGoogleDrive?: () => void;
  onOpenFormationStudio?: () => void;
  onOpenHocLieuGdtc?: () => void;
  onOpenFormationLibrary?: () => void;
  onOpenPpctManager?: () => void;
  currentWeek?: number;
  onSelectCurrentWeek?: () => void;
  onOpenBackupRestore?: () => void;
  authUser?: AuthUser | null;
  isGuest?: boolean;
  onOpenAuth?: () => void;
  activeLayoutBlueprintName?: string | null;
  onOpenRelaxLounge?: (initialTab?: 'audio' | 'video' | 'break') => void;
  onOpenWeeklyLibrary?: () => void;
  onOpenOerPlatformSearch?: () => void;
  onOpenRainyTeacherDemo?: () => void;
  savedWeeksCount?: number;
  isLeftSidebarOpen?: boolean;
  onToggleLeftSidebar?: () => void;
  onOpenMobileSidebar?: () => void;
  educationLevel?: 'primary' | 'thcs' | 'thpt';
  onChangeEducationLevel?: (level: 'primary' | 'thcs' | 'thpt') => void;
  onOpenPerformanceBooster?: () => void;
  onOpenAdminMarketing?: () => void;
  pendingMarketingApprovalCount?: number;
  isTurboMode?: boolean;
  showToast?: (msg: string) => void;
  activeSeaCountry?: SeaCountryCurriculum | null;
  onOpenCountrySelector?: () => void;
  isLandingView?: boolean;
  onToggleLandingView?: () => void;
}

const SEASON_ICON_MAP: Record<SeasonThemeId, React.ComponentType<{ className?: string }>> = {
  xuan: Flower2,
  ha: Sun,
  thu: Leaf,
  dong: Snowflake,
};

const SEASON_EN_LABELS: Record<SeasonThemeId, { short: string; full: string }> = {
  xuan: { short: 'Spring', full: 'Botanical Emerald' },
  ha: { short: 'Summer', full: 'Athletic Cobalt' },
  thu: { short: 'Autumn', full: 'Warm Maple' },
  dong: { short: 'Winter', full: 'Nordic Indigo' },
};

export const Header: React.FC<HeaderProps> = React.memo(({
  activeTab,
  setActiveTab,
  imageCount,
  schoolSettings,
  onOpenSettings,
  onResetData,
  onOpenImport,
  onOpenGoogleDrive,
  onOpenFormationStudio,
  onOpenHocLieuGdtc,
  onOpenFormationLibrary,
  onOpenPpctManager,
  currentWeek = 9,
  onSelectCurrentWeek,
  onOpenBackupRestore,
  authUser,
  isGuest = false,
  onOpenAuth,
  onOpenRelaxLounge,
  onOpenWeeklyLibrary,
  onOpenOerPlatformSearch,
  onOpenRainyTeacherDemo,
  savedWeeksCount = 0,
  isLeftSidebarOpen = false,
  onToggleLeftSidebar,
  onOpenMobileSidebar,
  educationLevel = 'primary',
  onChangeEducationLevel,
  onOpenPerformanceBooster,
  onOpenAdminMarketing,
  pendingMarketingApprovalCount = 0,
  isTurboMode = false,
  showToast,
  activeSeaCountry = null,
  onOpenCountrySelector,
  isLandingView = false,
  onToggleLandingView,
}) => {
  const { season, seasonMeta, setSeason, uiScale, setUiScale, toggleUiScale, activeSoundTrack } =
    useSeasonTheme();
  const activeScaleMeta = UI_SCALE_META[uiScale] || UI_SCALE_META.large;
  const { appConfig } = useAppConfig();
  const { lang, isEn, setLang, bi } = useLanguage();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isToolsMenuOpen, setIsToolsMenuOpen] = useState(false);
  const [isAppearanceMenuOpen, setIsAppearanceMenuOpen] = useState(false);
  const toolsMenuRef = useRef<HTMLDivElement | null>(null);
  const appearanceMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isToolsMenuOpen && !isAppearanceMenuOpen) return;
    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (isToolsMenuOpen && toolsMenuRef.current && !toolsMenuRef.current.contains(target)) {
        setIsToolsMenuOpen(false);
      }
      if (
        isAppearanceMenuOpen &&
        appearanceMenuRef.current &&
        !appearanceMenuRef.current.contains(target)
      ) {
        setIsAppearanceMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsToolsMenuOpen(false);
        setIsAppearanceMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isToolsMenuOpen, isAppearanceMenuOpen]);

  const navTabs = useMemo(() => getWorkspaceNavTabs(imageCount, lang), [imageCount, lang]);

  const mobileBottomTabs = useMemo(
    () => [
      { id: 'tab-generator', label: bi('Sinh GA', 'Generate'), icon: Wand2 },
      { id: 'tab-export', label: bi('Xem & In', 'Export'), icon: Printer },
      { id: 'tab-template-lab', label: bi('Thử mẫu', 'Layouts'), icon: FlaskConical },
      { id: 'tab-img-library', label: bi('Ảnh SGK', 'Visuals'), icon: Images },
    ],
    [bi]
  );

  const handleSelectLanguage = (nextLang: 'vi' | 'en') => {
    if (nextLang === lang) return;
    setLang(nextLang);
    showToast?.(
      nextLang === 'en'
        ? 'Switched interface to English for international PE educators!'
        : 'Đã chuyển giao diện sang Tiếng Việt!'
    );
  };

  const handleSelectSeason = (next: SeasonThemeId) => {
    setSeason(next);
    const meta = SEASON_THEMES.find((t) => t.id === next);
    if (meta && showToast) {
      showToast(
        isEn
          ? `Theme switched to ${SEASON_EN_LABELS[next].short} (${SEASON_EN_LABELS[next].full}).`
          : `Đã chuyển giao diện sang chủ đề ${meta.name} (${meta.shortLabel})!`
      );
    }
  };

  const handleToggleScale = () => {
    const next = toggleUiScale();
    const meta = UI_SCALE_META[next];
    if (showToast) {
      showToast(
        isEn
          ? `Display text size: ${meta.labelEn} (${meta.percent}) across the entire app.`
          : `Cỡ chữ toàn ứng dụng: ${meta.labelVi} (${meta.percent}). Bấm tiếp để chuyển mức khác.`
      );
    }
  };

  const handleMobileSelectTab = (tabId: string) => {
    setActiveTab(tabId);
    setIsMobileMenuOpen(false);
  };

  const runToolAndClose = (fn?: () => void) => {
    setIsMobileMenuOpen(false);
    setIsToolsMenuOpen(false);
    setIsAppearanceMenuOpen(false);
    if (fn) fn();
  };

  const isDrawerTabActive =
    activeTab === 'tab-scan' ||
    activeTab === 'tab-extract' ||
    activeTab === 'tab-library' ||
    activeTab === 'tab-intro' ||
    activeTab === 'tab-feedback';

  const getCompactAccountBadge = (u: AuthUser): string => {
    if (u.planTier === 'admin_lifetime') return 'Admin';
    if (u.hasFullAccess === false) return bi('Gia hạn', 'Renew');
    if (u.planTier === 'paid') return `${getShortPaidPlanBadge(u.paidPlanId)} · ${u.daysRemaining ?? 7}${bi('n', 'd')}`;
    if ((u.weekDownloadQuota || 0) > 0) return `${u.weekDownloadQuota} ${bi('tuần', 'wks')}`;
    return `${bi('Miễn phí', 'Free')} · ${u.daysRemaining ?? 120}${bi('n', 'd')}`;
  };

  const ActiveSeasonIcon = SEASON_ICON_MAP[season];
  const isAdminAccount = authUser?.planTier === 'admin_lifetime' || authUser?.role === 'admin';

  const utilityTools = [
    !isEn && isAdminAccount && onOpenAdminMarketing
      ? {
          id: 'admin-marketing-hub',
          label: 'Truyền thông Facebook (Admin)',
          desc:
            pendingMarketingApprovalCount > 0
              ? `Có ${pendingMarketingApprovalCount} bài đang chờ Admin duyệt & hẹn giờ tự động`
              : 'Tạo từ khóa AI, kể chuyện nghề, hẹn giờ tự động & đăng Hội nhóm GV',
          icon: Megaphone,
          onClick: onOpenAdminMarketing,
          locked: false,
          badge:
            pendingMarketingApprovalCount > 0
              ? `${pendingMarketingApprovalCount} chờ duyệt`
              : undefined,
        }
      : null,
    onOpenHocLieuGdtc
      ? {
          id: 'hoc-lieu-gdtc',
          label: bi('Học Liệu GDTC & Video AI', 'PE Media & AI Studio'),
          desc: bi(
            'Bóc tách tranh động tác, video thị phạm Thầy/Cô/Cả lớp & chuẩn in 300 DPI',
            'Movement posters, AI demo videos (Teacher/Class) & 300 DPI print assets'
          ),
          icon: BookOpen,
          onClick: onOpenHocLieuGdtc,
          locked: false,
        }
      : null,
    onOpenRainyTeacherDemo
      ? {
          id: 'rainy-teacher-demo',
          label: bi('GV Ảo 5 Khối (Lớp 1–5)', 'Virtual PE Coach (Grades 1–5)'),
          desc: bi(
            'Video GV ảo bài thể dục 5 khối lớp & thị phạm chiếu TV lớp học ngày mưa',
            'Classroom TV exercise videos & indoor rainy-day PE demonstrations'
          ),
          icon: CloudRain,
          onClick: onOpenRainyTeacherDemo,
          locked: false,
        }
      : null,
    onOpenWeeklyLibrary
      ? {
          id: 'weekly-library',
          label: bi(`Thư Viện Giáo Án (${savedWeeksCount} tuần)`, `Lesson Library (${savedWeeksCount} wks)`),
          desc: bi(
            'Quản lý, mở lại & tải trực tiếp không cần tạo lại',
            'Manage, reopen & export saved weekly lesson plans instantly'
          ),
          icon: FolderArchive,
          onClick: onOpenWeeklyLibrary,
          locked: false,
        }
      : null,
    onOpenFormationLibrary
      ? {
          id: 'formation-lib',
          label: bi('Kho Sơ Đồ Đội Hình', 'Formation Diagram Library'),
          desc: bi(
            '32+ sơ đồ thể dục chuẩn tiểu học',
            'Ready-to-use PE drill & class formation diagrams'
          ),
          icon: Users,
          onClick: onOpenFormationLibrary,
          locked: !isEn && isGuest,
        }
      : null,
    onOpenFormationStudio
      ? {
          id: 'formation-studio',
          label: bi('Studio Vẽ Sơ Đồ Pro', 'Tactical Formation Studio'),
          desc: bi(
            'Tự thiết kế đội hình tập luyện & sơ đồ trò chơi',
            'Design custom PE drills, court layouts & movement arrows'
          ),
          icon: Palette,
          onClick: onOpenFormationStudio,
          locked: !isEn && isGuest,
        }
      : null,
    onOpenPpctManager
      ? {
          id: 'ppct',
          label: bi('PPCT 5 Khối (1–5)', '35-Week Curriculum Map'),
          desc: bi(
            'Tra cứu & rà soát tiến độ 35 tuần',
            'Browse & track all 35 weeks across Grades 1–5'
          ),
          icon: BookOpen,
          onClick: onOpenPpctManager,
          locked: false,
        }
      : null,
    onOpenImport
      ? {
          id: 'import-file',
          label: bi('Nạp File Giáo Án', 'Import Lesson File'),
          desc: bi(
            'Đọc file Word (.docx), PDF, HTML',
            'Import existing Word (.docx), TXT or JSON lesson plans'
          ),
          icon: FileUp,
          onClick: onOpenImport,
          locked: !isEn && isGuest,
        }
      : null,
    !isEn && onOpenGoogleDrive
      ? {
          id: 'google-drive',
          label: 'Google Docs / Drive',
          desc: 'Lưu trữ & mở giáo án trên đám mây',
          icon: HardDrive,
          onClick: onOpenGoogleDrive,
          locked: isGuest,
        }
      : null,
    onOpenOerPlatformSearch
      ? {
          id: 'oer-platform-search',
          label: bi('Tìm Nơi Up Giáo Án Mở', 'Open PE Resource Finder'),
          desc: bi(
            'Tìm hệ thống học liệu miễn phí / chỉ cần đăng nhập',
            'Discover open educational repositories for sharing PE plans'
          ),
          icon: Compass,
          onClick: onOpenOerPlatformSearch,
          locked: false,
        }
      : null,
    onOpenPerformanceBooster
      ? {
          id: 'performance-booster',
          label: isTurboMode
            ? bi('Dọn Dẹp & Tăng Tốc (Siêu mượt)', 'Performance Booster (Turbo On)')
            : bi('Dọn Dẹp & Tăng Tốc', 'Performance Booster'),
          desc: bi(
            'Giải phóng RAM, dọn bộ nhớ tạm & bật Siêu mượt cho PC/điện thoại',
            'Clear local cache & enable smooth Turbo mode on any device'
          ),
          icon: Zap,
          onClick: onOpenPerformanceBooster,
          locked: false,
        }
      : null,
    onOpenBackupRestore
      ? {
          id: 'backup-restore',
          label: bi('Sao Lưu & Khôi Phục', 'Backup & Restore'),
          desc: bi(
            'Chuyển dữ liệu an toàn giữa các máy',
            'Export & transfer your full workspace safely between devices'
          ),
          icon: Database,
          onClick: onOpenBackupRestore,
          locked: false,
        }
      : null,
  ].filter(Boolean) as Array<{
    id: string;
    label: string;
    desc: string;
    icon: React.ComponentType<{ className?: string }>;
    onClick: () => void;
    locked: boolean;
    badge?: string;
  }>;

  const activeSeasonLabel = isEn ? SEASON_EN_LABELS[season].short : seasonMeta.shortLabel;

  return (
    <>
      <header className="season-header-glass border-b border-slate-200/85 sticky top-0 z-30 shadow-[0_1px_2px_rgba(15,23,42,0.04)] no-print">
        <div className="max-w-[1440px] mx-auto px-3 sm:px-5 lg:px-6">
          {/* Mobile Top Bar (< md): Clean, spacious, zero-overflow with instant VI/EN switch */}
          <div className="flex md:hidden justify-between items-center h-[56px] gap-1.5 min-w-0">
            <div className="flex items-center gap-1.5 min-w-0 flex-1">
              {onOpenMobileSidebar && (
                <button
                  type="button"
                  onClick={onOpenMobileSidebar}
                  className="min-h-[38px] min-w-[38px] rounded-lg border border-slate-200 bg-white active:bg-slate-50 text-slate-700 flex items-center justify-center shrink-0"
                  title={bi('Mở menu danh mục phân hệ', 'Open navigation menu')}
                  aria-label={bi('Mở menu danh mục phân hệ', 'Open navigation menu')}
                >
                  <Menu className="w-5 h-5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setActiveTab('tab-generator')}
                className="flex items-center gap-2 min-w-0 flex-1 text-left"
              >
                <div className="w-8 h-8 rounded-lg overflow-hidden bg-white ring-1 ring-slate-200 flex items-center justify-center shrink-0">
                  <img
                    src="/icon.svg"
                    alt="PE SmartPlan 2.0"
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <h1 className="font-extrabold text-[14px] text-slate-900 tracking-tight leading-tight whitespace-nowrap truncate">
                    PE SmartPlan <span className="text-blue-600">2.0</span>
                  </h1>
                  <p className="text-[10.5px] text-slate-500 font-medium whitespace-nowrap truncate">
                    {educationLevel === 'thpt'
                      ? bi('THPT · CV 5512', 'High School · Gr 10–12')
                      : educationLevel === 'thcs'
                        ? bi('THCS · CV 5512', 'Middle School · Gr 6–9')
                        : bi(`GDPT 2018 · Tuần ${currentWeek}`, `Primary PE · Week ${currentWeek}`)}
                  </p>
                </div>
              </button>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {/* 1-Click Global Font Size Toggle (Mobile) */}
              <button
                type="button"
                onClick={handleToggleScale}
                className={`min-h-[36px] px-2 rounded-lg border font-extrabold text-xs flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${
                  uiScale !== 'normal'
                    ? 'bg-blue-600 text-white border-blue-600 shadow-2xs'
                    : 'bg-slate-50 text-slate-800 border-slate-200'
                }`}
                title={bi('Bấm để tăng/đổi cỡ chữ toàn ứng dụng (100% / 115% / 130%)', 'Cycle global text size (100% / 115% / 130%)')}
                aria-label={bi('Đổi cỡ chữ toàn ứng dụng', 'Cycle text size')}
              >
                <Type className="w-3.5 h-3.5 shrink-0" />
                <span className="tabular-nums">{activeScaleMeta.shortBadge}</span>
              </button>

              {/* 2-Way Landing Page <-> App Toggle (Mobile) */}
              {onToggleLandingView && (
                <button
                  type="button"
                  onClick={onToggleLandingView}
                  className={`min-h-[36px] px-2.5 rounded-lg font-bold text-xs flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer border ${
                    isLandingView
                      ? 'bg-blue-600 text-white border-blue-600 shadow-2xs'
                      : 'bg-white text-slate-700 border-slate-200'
                  }`}
                  title={isLandingView ? bi('Vào không gian soạn giáo án', 'Enter workspace') : bi('Xem Trang giới thiệu (Landing Page)', 'View Landing Page')}
                >
                  {isLandingView ? <LayoutDashboard className="w-3.5 h-3.5 shrink-0" /> : <Home className="w-3.5 h-3.5 shrink-0" />}
                  <span>{isLandingView ? bi('Vào App', 'App') : bi('Giới thiệu', 'Intro')}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(true)}
                className="min-h-[36px] min-w-[36px] rounded-lg border border-slate-200 bg-white active:bg-slate-100 text-slate-700 flex items-center justify-center shrink-0"
                aria-label={bi('Mở menu công cụ, giao diện và tài khoản', 'Open tools, appearance and account')}
                title={bi('Mở tất cả công cụ, giao diện & tài khoản', 'Open tools, themes & account')}
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Desktop & Tablet Top Bar (>= md): Clean Grouped Uniform-Height SaaS Bar */}
          <div className="hidden md:flex justify-between h-[60px] items-center gap-3 min-w-0">
            {/* Zone 1: Clean Sidebar Toggle + Crisp Brand Lockup */}
            <div className="flex items-center gap-2.5 min-w-0 shrink">
              {onToggleLeftSidebar && !isLandingView && (
                <button
                  type="button"
                  onClick={onToggleLeftSidebar}
                  title={
                    isLeftSidebarOpen
                      ? bi('Ẩn menu dọc bên trái', 'Hide sidebar navigation')
                      : bi('Hiện menu dọc bên trái (9 phân hệ)', 'Open sidebar navigation (9 workspaces)')
                  }
                  aria-label={
                    isLeftSidebarOpen
                      ? bi('Ẩn menu dọc bên trái', 'Hide sidebar')
                      : bi('Hiện menu dọc bên trái', 'Open sidebar')
                  }
                  aria-expanded={isLeftSidebarOpen}
                  className={`h-9 px-2.5 rounded-lg border flex items-center gap-1 text-xs font-bold transition cursor-pointer shrink-0 ${
                    isLeftSidebarOpen
                      ? 'bg-slate-100 border-slate-300 text-slate-900'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300'
                  }`}
                >
                  <Menu className="w-4 h-4 shrink-0" />
                  {isLeftSidebarOpen ? (
                    <ChevronLeft className="w-3.5 h-3.5 shrink-0 text-slate-500" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5 shrink-0 text-slate-500" />
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={() => setActiveTab('tab-generator')}
                className="flex items-center gap-2.5 min-w-0 text-left group cursor-pointer"
              >
                <div className="w-9 h-9 rounded-lg overflow-hidden bg-white shadow-2xs ring-1 ring-slate-200/90 flex items-center justify-center shrink-0 group-hover:ring-blue-400 transition">
                  <img
                    src="/icon.svg"
                    alt="PE SmartPlan 2.0"
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="min-w-0">
                  <h1 className="font-extrabold text-[15px] text-slate-900 tracking-tight leading-none whitespace-nowrap truncate">
                    {appConfig.appName}{' '}
                    {appConfig.appVersionBadge && (
                      <span className="text-blue-600">{appConfig.appVersionBadge}</span>
                    )}
                  </h1>
                  <p className="hidden xl:block text-[11px] text-slate-500 font-medium mt-1 whitespace-nowrap truncate max-w-[230px]">
                    {educationLevel === 'thpt'
                      ? bi('THPT (10–12) · Chuẩn CV 5512', 'High School PE (Gr 10–12)')
                      : educationLevel === 'thcs'
                        ? bi('THCS (6–9) · Chuẩn CV 5512', 'Middle School PE (Gr 6–9)')
                        : bi(appConfig.appSubtitle, 'Physical Education Lesson Studio')}
                  </p>
                </div>
              </button>
            </div>

            {/* Zone 2 & 3: Consolidated Equal-Height Action Groups */}
            <div className="flex items-center gap-2 shrink-0">
              {/* Group A: 2-Way Landing Page <-> Workspace App Switch + 1-Click Global Font Size */}
              <div className="inline-flex items-center gap-1.5 shrink-0">
                {onToggleLandingView && (
                  <button
                    type="button"
                    onClick={onToggleLandingView}
                    aria-pressed={isLandingView}
                    className={`h-9 px-3 rounded-lg font-bold text-xs inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer border transition ${
                      isLandingView
                        ? 'bg-blue-600 hover:bg-blue-700 text-white border-blue-600 shadow-2xs'
                        : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200/90'
                    }`}
                    title={
                      isLandingView
                        ? bi('Chuyển sang Không gian Soạn giáo án', 'Enter Workspace App')
                        : bi('Chuyển sang Trang giới thiệu (Landing Page)', 'Switch to Landing Page')
                    }
                  >
                    {isLandingView ? (
                      <>
                        <LayoutDashboard className="w-3.5 h-3.5 shrink-0" />
                        <span>{bi('Vào Ứng Dụng', 'Open Workspace')}</span>
                      </>
                    ) : (
                      <>
                        <Home className="w-3.5 h-3.5 shrink-0 text-blue-600" />
                        <span>{bi('Trang Giới Thiệu', 'Landing Page')}</span>
                      </>
                    )}
                  </button>
                )}

                {/* Prominent 1-Click Global Font Size Button */}
                <button
                  type="button"
                  onClick={handleToggleScale}
                  aria-label={bi('Tăng cỡ chữ toàn ứng dụng', 'Increase global text size')}
                  className={`h-9 px-3 rounded-lg font-bold text-xs inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer border transition tabular-nums ${
                    uiScale === 'xlarge'
                      ? 'bg-indigo-600 hover:bg-indigo-700 text-white border-indigo-600 shadow-2xs'
                      : uiScale === 'large'
                        ? 'bg-blue-50 hover:bg-blue-100 text-blue-800 border-blue-300'
                        : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200/90'
                  }`}
                  title={bi(
                    'Bấm 1 chạm để đổi cỡ chữ toàn ứng dụng: Chuẩn (100%) → Lớn (115%) → Rất lớn (130%)',
                    '1-click global font scale: Normal (100%) → Large (115%) → XL (130%)'
                  )}
                >
                  <Type className="w-3.5 h-3.5 shrink-0" />
                  <span>{activeScaleMeta.shortBadge}</span>
                  <span className="hidden lg:inline">{activeScaleMeta.percent}</span>
                </button>
              </div>

              {/* Compact Country Curriculum Switcher (English Mode Only) */}
              {isEn && activeSeaCountry && onOpenCountrySelector && (
                <button
                  type="button"
                  onClick={onOpenCountrySelector}
                  title={`Active National Curriculum: ${activeSeaCountry.curriculumName} — Click to switch country`}
                  className="h-9 px-2.5 rounded-lg border border-blue-200 bg-blue-50/70 hover:bg-blue-100/80 text-blue-900 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition"
                >
                  <span className="text-sm leading-none" aria-hidden="true">
                    {activeSeaCountry.flag}
                  </span>
                  <span className="max-w-[92px] truncate hidden sm:inline">
                    {activeSeaCountry.shortName}
                  </span>
                  <ChevronDown className="w-3 h-3 text-blue-600 shrink-0" />
                </button>
              )}

              {/* Group B: Appearance, Language (VI/EN), Explicit Font Scale & Audio Popover */}
              <div className="relative" ref={appearanceMenuRef}>
                <button
                  type="button"
                  onClick={() => {
                    setIsToolsMenuOpen(false);
                    setIsAppearanceMenuOpen((v) => !v);
                  }}
                  aria-expanded={isAppearanceMenuOpen}
                  title={bi(`Giao diện ${seasonMeta.name}, Ngôn ngữ VI/EN & Cỡ chữ`, `Theme (${activeSeasonLabel}), Language & Display`)}
                  className="h-9 px-3 rounded-lg border border-slate-200/90 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span
                    className="w-4 h-4 rounded flex items-center justify-center shrink-0 text-white"
                    style={{ backgroundColor: seasonMeta.swatchPrimary }}
                  >
                    <ActiveSeasonIcon className="w-3 h-3" />
                  </span>
                  <span className="hidden xl:inline">{activeSeasonLabel}</span>
                  <span className="text-[11px] font-extrabold text-slate-500 uppercase">{isEn ? 'EN' : 'VI'}</span>
                  {activeSoundTrack && (
                    <Music2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  )}
                  <ChevronDown
                    className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform ${
                      isAppearanceMenuOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {isAppearanceMenuOpen && (
                  <div className="absolute right-0 mt-2 w-[min(340px,calc(100vw-24px))] max-h-[calc(100dvh-84px)] overflow-y-auto overscroll-contain bg-white rounded-xl border border-slate-200 shadow-xl p-3.5 z-50 space-y-3">
                    <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
                      <span className="text-xs font-extrabold text-slate-900">
                        {bi('Giao Diện, Ngôn Ngữ & Cỡ Chữ', 'Theme, Language & Text Scale')}
                      </span>
                      <button
                        type="button"
                        onClick={() => setIsAppearanceMenuOpen(false)}
                        className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-800 cursor-pointer"
                        aria-label={bi('Đóng menu giao diện', 'Close theme menu')}
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Explicit 3-Level Equal-Width Font Size Picker */}
                    <div className="space-y-1.5">
                      <p className="text-[11px] font-bold text-slate-500">
                        {bi('Cỡ chữ toàn ứng dụng (giữ nguyên khổ in A4)', 'Global display text size (A4 print stays exact)')}
                      </p>
                      <div className="grid grid-cols-3 gap-1.5">
                        {(['normal', 'large', 'xlarge'] as const).map((mode) => {
                          const m = UI_SCALE_META[mode];
                          const active = uiScale === mode;
                          return (
                            <button
                              key={mode}
                              type="button"
                              onClick={() => {
                                setUiScale(mode);
                                showToast?.(
                                  isEn
                                    ? `Text size set to ${m.labelEn} (${m.percent}).`
                                    : `Đã đặt cỡ chữ: ${m.labelVi} (${m.percent}).`
                                );
                              }}
                              aria-pressed={active}
                              className={`min-h-[38px] px-2 py-1.5 rounded-lg border text-xs font-bold flex items-center justify-center gap-1 whitespace-nowrap cursor-pointer transition ${
                                active
                                  ? 'bg-blue-600 text-white border-blue-600 shadow-2xs'
                                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-white'
                              }`}
                            >
                              <span>{m.shortBadge}</span>
                              <span className="tabular-nums">{m.percent}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Bilingual VI / EN Equal-Width Switch */}
                    <div className="grid grid-cols-2 gap-1.5 pt-2 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => handleSelectLanguage('vi')}
                        aria-pressed={!isEn}
                        className={`min-h-[36px] px-2.5 py-1.5 rounded-lg border text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition ${
                          !isEn
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-white'
                        }`}
                      >
                        <span>Tiếng Việt</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSelectLanguage('en')}
                        aria-pressed={isEn}
                        className={`min-h-[36px] px-2.5 py-1.5 rounded-lg border text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition ${
                          isEn
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-white'
                        }`}
                      >
                        <Globe className="w-3.5 h-3.5 shrink-0" />
                        <span>English</span>
                      </button>
                    </div>

                    {/* 4-Season Theme Equal-Width 2x2 Grid */}
                    <div
                      role="group"
                      aria-label={bi('Chọn giao diện 4 mùa', 'Select seasonal palette')}
                      className="grid grid-cols-2 gap-1.5 pt-2 border-t border-slate-100"
                    >
                      {SEASON_THEMES.map((item) => {
                        const SeasonIcon = SEASON_ICON_MAP[item.id];
                        const isActive = season === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => handleSelectSeason(item.id)}
                            aria-pressed={isActive}
                            style={
                              isActive
                                ? { backgroundColor: item.swatchPrimary, color: '#ffffff' }
                                : undefined
                            }
                            className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-2 whitespace-nowrap cursor-pointer border ${
                              isActive
                                ? 'border-transparent shadow-xs'
                                : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-white hover:text-slate-950'
                            }`}
                          >
                            <SeasonIcon
                              className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : ''}`}
                            />
                            <span className="truncate">
                              {isEn ? SEASON_EN_LABELS[item.id].short : item.shortLabel}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {onOpenRelaxLounge && (
                      <div className="pt-2 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={() => runToolAndClose(() => onOpenRelaxLounge('audio'))}
                          className={`w-full min-h-[38px] px-3 py-1.5 rounded-lg border text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
                            activeSoundTrack
                              ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          <Music2 className="w-3.5 h-3.5 shrink-0" />
                          <span>{bi('Mở Góc Thư Giãn & Nhạc Nền', 'Open Focus Audio Lounge')}</span>
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Clean Neutral Weekly Library Button */}
              {onOpenWeeklyLibrary && !isLandingView && (
                <button
                  type="button"
                  onClick={onOpenWeeklyLibrary}
                  className="hidden xl:inline-flex h-9 px-3 rounded-lg border border-slate-200/90 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs items-center gap-1.5 whitespace-nowrap shrink-0 tabular-nums cursor-pointer"
                  title={bi('Mở Thư viện Giáo án Tuần: xem lại, quản lý và tải trực tiếp', 'Open Saved Lesson Plans Library')}
                >
                  <FolderArchive className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  <span>{bi('Thư viện', 'Library')}</span>
                  {savedWeeksCount > 0 && (
                    <span className="text-[11px] font-bold text-slate-500 tabular-nums">
                      ({savedWeeksCount})
                    </span>
                  )}
                </button>
              )}

              {/* Unified Executive Tools Popover */}
              <div className="relative" ref={toolsMenuRef}>
                <button
                  type="button"
                  onClick={() => {
                    setIsAppearanceMenuOpen(false);
                    setIsToolsMenuOpen((v) => !v);
                  }}
                  aria-expanded={isToolsMenuOpen}
                  className={`h-9 px-2.5 rounded-lg border font-semibold text-xs flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                    isToolsMenuOpen
                      ? 'bg-slate-100 text-slate-900 border-slate-300'
                      : 'bg-white text-slate-700 border-slate-200/90 hover:bg-slate-50'
                  }`}
                  title={bi(
                    'Mở nhanh Học liệu AI, GV Ảo, PPCT 5 Khối, Kho Sơ Đồ, Studio, Nạp File, Google Drive & Tăng tốc',
                    'Open PE Studio Tools: AI Media, Virtual Coach, Formations, Curriculum, Drive & Booster'
                  )}
                >
                  <Wrench className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  <span>{bi('Công cụ', 'Studio Tools')}</span>
                  {isAdminAccount && pendingMarketingApprovalCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded bg-amber-400 text-amber-950 text-[10px] font-extrabold leading-none tabular-nums">
                      {pendingMarketingApprovalCount}
                    </span>
                  )}
                  <ChevronDown
                    className={`w-3.5 h-3.5 text-slate-400 transition-transform ${
                      isToolsMenuOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {isToolsMenuOpen && (
                  <div className="absolute right-0 mt-2 w-[min(560px,calc(100vw-24px))] max-h-[calc(100dvh-84px)] overflow-y-auto overscroll-contain bg-white rounded-xl border border-slate-200 shadow-xl p-4 z-50">
                    <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-slate-100">
                      <div>
                        <p className="text-sm font-extrabold text-slate-900">
                          {bi('Bộ Công Cụ Giảng Dạy & Dữ Liệu', 'PE Teaching Suite & Workspace Tools')}
                        </p>
                        <p className="text-xs text-slate-500">
                          {bi(
                            'Truy cập nhanh toàn bộ tiện ích soạn giảng đồng bộ cho cả 5 khối',
                            'Quick access to AI media, formations, virtual PE coach & cloud sync'
                          )}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setIsToolsMenuOpen(false)}
                        className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                        aria-label={bi('Đóng bảng công cụ', 'Close tools menu')}
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {utilityTools.map((tool) => {
                        const ToolIcon = tool.icon;
                        return (
                          <button
                            key={tool.id}
                            type="button"
                            onClick={() => runToolAndClose(tool.onClick)}
                            className="p-2.5 rounded-lg border border-slate-200/80 bg-white hover:bg-slate-50 hover:border-slate-300 text-left flex items-start gap-2.5 transition cursor-pointer"
                          >
                            <div className="w-8 h-8 rounded-lg bg-slate-100 text-blue-700 flex items-center justify-center shrink-0">
                              <ToolIcon className="w-4 h-4" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5">
                                <span className="text-xs font-bold text-slate-900 leading-snug truncate">
                                  {tool.label}
                                </span>
                                {tool.badge && (
                                  <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 text-[10px] font-bold shrink-0">
                                    {tool.badge}
                                  </span>
                                )}
                                {tool.locked && (
                                  <Lock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                                )}
                              </div>
                              <p className="text-[11px] text-slate-500 leading-snug mt-0.5 line-clamp-1">
                                {tool.desc}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    <div className="mt-3.5 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => runToolAndClose(onOpenSettings)}
                          className="h-9 px-3 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                        >
                          <School className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                          <span>{bi('Cài đặt Trường & GV', 'School & Teacher Info')}</span>
                        </button>
                        <PWAInstallButton variant="desktop" showToast={showToast} />
                      </div>
                      <button
                        type="button"
                        onClick={() => runToolAndClose(onResetData)}
                        className="h-9 px-3 rounded-lg text-xs font-bold text-red-700 hover:bg-red-50 flex items-center gap-1.5 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                        <span>{bi('Khôi phục mặc định', 'Reset Defaults')}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Single Dominant Primary CTA: Active Week Lesson Plan */}
              {onSelectCurrentWeek && (
                <button
                  type="button"
                  onClick={onSelectCurrentWeek}
                  className="h-9 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-2xs flex items-center gap-1.5 whitespace-nowrap shrink-0 tabular-nums cursor-pointer"
                  title={bi(
                    `Nhấn để mở Kế hoạch bài dạy Tuần ${currentWeek} hiện hành`,
                    `Open current Week ${currentWeek} Lesson Plan`
                  )}
                >
                  <Calendar className="w-3.5 h-3.5 shrink-0" />
                  <span>{isEn ? `Week ${currentWeek}` : `Tuần ${currentWeek}`}</span>
                </button>
              )}

              <div className="h-5 w-px bg-slate-200 mx-0.5 hidden xl:block" aria-hidden="true" />

              {/* Clean Account Button */}
              {onOpenAuth && (
                <button
                  type="button"
                  onClick={onOpenAuth}
                  className={`h-9 px-2.5 rounded-lg font-semibold text-xs flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer border ${
                    isEn
                      ? 'bg-white text-slate-800 border-slate-200/90 hover:bg-slate-50'
                      : authUser
                        ? authUser.hasFullAccess === false
                          ? 'bg-amber-50 text-amber-900 border-amber-200 hover:bg-amber-100'
                          : 'bg-white text-slate-800 border-slate-200/90 hover:bg-slate-50'
                        : 'bg-slate-900 hover:bg-slate-800 text-white border-slate-900'
                  }`}
                  title={
                    isEn
                      ? `${schoolSettings.teacherName || 'PE Educator'} · ${schoolSettings.schoolName || 'PE SmartPlan 2.0'}`
                      : authUser
                        ? authUser.planTier === 'admin_lifetime'
                          ? `Quản trị viên: ${authUser.email}`
                          : `${authUser.fullName} · ${schoolSettings.schoolName}`
                        : 'Đăng nhập bằng tài khoản Google (1 chạm · Không mật khẩu)'
                  }
                >
                  {isEn ? (
                    <>
                      <UserCheck className="w-3.5 h-3.5 shrink-0 text-blue-600" />
                      <span className="max-w-[100px] truncate hidden 2xl:inline">
                        {schoolSettings.teacherName || 'PE Educator'}
                      </span>
                      <span className="text-[11px] font-bold text-blue-700">Studio</span>
                    </>
                  ) : authUser ? (
                    <>
                      <UserCheck
                        className={`w-3.5 h-3.5 shrink-0 ${
                          authUser.hasFullAccess === false ? 'text-amber-600' : 'text-blue-600'
                        }`}
                      />
                      <span className="max-w-[92px] truncate hidden 2xl:inline">{authUser.fullName}</span>
                      <span className="text-[11px] font-bold text-blue-700 tabular-nums">
                        {getCompactAccountBadge(authUser)}
                      </span>
                    </>
                  ) : (
                    <>
                      <LogIn className="w-3.5 h-3.5 shrink-0" />
                      <span>Đăng nhập</span>
                    </>
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={onOpenSettings}
                className="h-9 w-9 rounded-lg border border-slate-200/90 bg-white hover:bg-slate-50 text-slate-600 hover:text-slate-900 flex items-center justify-center shrink-0 cursor-pointer"
                title={bi(
                  `Cài đặt Trường & Giáo viên: ${schoolSettings.teacherName} · ${schoolSettings.schoolName}`,
                  `School & Teacher Settings: ${schoolSettings.teacherName}`
                )}
                aria-label={bi('Cài đặt Trường và Giáo viên', 'School & Teacher Settings')}
              >
                <Settings className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Fixed Bottom Navigation Bar (< md) */}
      <nav
        aria-label={bi('Điều hướng chính trên điện thoại', 'Mobile primary navigation')}
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 season-header-glass border-t border-slate-200 shadow-[0_-4px_20px_rgba(15,23,42,0.06)] pb-safe no-print"
      >
        <div className="grid grid-cols-5 items-center h-[58px] px-1">
          {mobileBottomTabs.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleMobileSelectTab(item.id)}
                className={`relative min-h-[50px] flex flex-col items-center justify-center gap-1 rounded-lg ${
                  isActive ? 'text-blue-700 font-extrabold bg-blue-50/70' : 'text-slate-600 font-semibold'
                }`}
              >
                <Icon className={`w-5 h-5 ${isActive ? 'text-blue-600 stroke-[2.5]' : 'text-slate-500'}`} />
                <span className="text-[11px] leading-none whitespace-nowrap">{item.label}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen(true)}
            className={`relative min-h-[50px] flex flex-col items-center justify-center gap-1 rounded-lg ${
              isMobileMenuOpen || isDrawerTabActive
                ? 'text-blue-700 font-extrabold bg-blue-50/70'
                : 'text-slate-600 font-semibold'
            }`}
          >
            <LayoutGrid
              className={`w-5 h-5 ${
                isMobileMenuOpen || isDrawerTabActive ? 'text-blue-600 stroke-[2.5]' : 'text-slate-500'
              }`}
            />
            <span className="text-[11px] leading-none whitespace-nowrap">{bi('Tất cả', 'More')}</span>
          </button>
        </div>
      </nav>

      {/* Mobile Bottom Sheet Drawer: Language + 4-Season Theme Picker + All 9 Tabs + All Quick Tools */}
      {isMobileMenuOpen && (
        <div
          className="md:hidden fixed inset-0 z-50 bg-slate-900/50 flex items-end no-print"
          onClick={() => setIsMobileMenuOpen(false)}
        >
          <div
            className="w-full max-h-[88vh] bg-white rounded-t-3xl shadow-2xl flex flex-col overflow-hidden pb-safe"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="pt-3 pb-1 flex justify-center shrink-0">
              <div className="w-12 h-1.5 rounded-full bg-slate-300" />
            </div>

            <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between shrink-0">
              <div className="min-w-0">
                <h2 className="text-base font-extrabold text-slate-900">
                  {bi('Giao Diện & Danh Mục', 'Workspace & Preferences')}
                </h2>
                <p className="text-xs text-slate-500 truncate">
                  {isEn
                    ? `${schoolSettings.teacherName || 'PE Educator'} · PE SmartPlan 2.0`
                    : authUser
                      ? `${authUser.fullName} · ${schoolSettings.schoolName}`
                      : schoolSettings.schoolName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(false)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-slate-100 text-slate-700 active:bg-slate-200"
                aria-label={bi('Đóng menu', 'Close menu')}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto overscroll-contain px-4 py-4 space-y-5">
              {/* Language Switcher inside Mobile Sheet */}
              <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="flex items-center gap-2 min-w-0">
                  <Globe className="w-4 h-4 text-blue-600 shrink-0" />
                  <span className="text-xs font-extrabold text-slate-800">
                    {bi('Ngôn ngữ hiển thị', 'Interface Language')}
                  </span>
                </div>
                <div className="inline-flex p-0.5 rounded-lg bg-white border border-slate-200 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleSelectLanguage('vi')}
                    className={`px-3 py-1 rounded-md text-xs font-extrabold ${
                      !isEn ? 'bg-blue-600 text-white' : 'text-slate-600'
                    }`}
                  >
                    Tiếng Việt
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectLanguage('en')}
                    className={`px-3 py-1 rounded-md text-xs font-extrabold ${
                      isEn ? 'bg-blue-600 text-white' : 'text-slate-600'
                    }`}
                  >
                    English
                  </button>
                </div>
              </div>

              {/* Education Level Switcher */}
              {onChangeEducationLevel && (
                <div>
                  <p className="text-xs font-extrabold text-slate-700 mb-2">
                    {bi('Cấp học soạn giáo án GDTC', 'Physical Education School Level')}
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onChangeEducationLevel('primary');
                        setIsMobileMenuOpen(false);
                      }}
                      className={`min-h-[50px] px-2.5 py-2 rounded-xl border text-left font-extrabold text-xs flex flex-col justify-center ${
                        educationLevel === 'primary'
                          ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                          : 'bg-slate-50 text-slate-800 border-slate-200'
                      }`}
                    >
                      <span>{bi('Tiểu học', 'Primary')}</span>
                      <span className={`text-[10px] font-medium ${educationLevel === 'primary' ? 'text-blue-100' : 'text-slate-500'}`}>
                        {bi('1–5 · CV 2345', 'Grades 1–5')}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onChangeEducationLevel('thcs');
                        setIsMobileMenuOpen(false);
                      }}
                      className={`min-h-[50px] px-2.5 py-2 rounded-xl border text-left font-extrabold text-xs flex flex-col justify-center ${
                        educationLevel === 'thcs'
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                          : 'bg-slate-50 text-slate-800 border-slate-200'
                      }`}
                    >
                      <span className="flex items-center gap-1">
                        <GraduationCap className="w-3.5 h-3.5 shrink-0" />
                        {bi('THCS', 'Middle')}
                      </span>
                      <span className={`text-[10px] font-medium ${educationLevel === 'thcs' ? 'text-indigo-100' : 'text-slate-500'}`}>
                        {bi('6–9 · CV 5512', 'Grades 6–9')}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onChangeEducationLevel('thpt');
                        setIsMobileMenuOpen(false);
                      }}
                      className={`min-h-[50px] px-2.5 py-2 rounded-xl border text-left font-extrabold text-xs flex flex-col justify-center ${
                        educationLevel === 'thpt'
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                          : 'bg-slate-50 text-slate-800 border-slate-200'
                      }`}
                    >
                      <span className="flex items-center gap-1">
                        <Award className="w-3.5 h-3.5 shrink-0" />
                        {bi('THPT', 'High')}
                      </span>
                      <span className={`text-[10px] font-medium ${educationLevel === 'thpt' ? 'text-emerald-100' : 'text-slate-500'}`}>
                        {bi('10–12 · CV 5512', 'Grades 10–12')}
                      </span>
                    </button>
                  </div>
                </div>
              )}

              {/* 4-Season Theme Picker Grid + Text Size Toggle */}
              <div>
                <div className="flex items-center justify-between mb-2.5">
                  <p className="text-xs font-extrabold text-slate-700">
                    {bi('Chủ đề 4 mùa', 'Seasonal Themes')}
                  </p>
                  <button
                    type="button"
                    onClick={handleToggleScale}
                    className={`min-h-[34px] px-3 rounded-lg text-xs font-bold flex items-center gap-1.5 border ${
                      uiScale !== 'normal'
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-slate-50 text-slate-700 border-slate-200'
                    }`}
                  >
                    <Type className="w-3.5 h-3.5" />
                    <span>
                      {isEn
                        ? `${activeScaleMeta.labelEn} (${activeScaleMeta.percent})`
                        : `${activeScaleMeta.labelVi} (${activeScaleMeta.percent})`}
                    </span>
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {SEASON_THEMES.map((item) => {
                    const SeasonIcon = SEASON_ICON_MAP[item.id];
                    const isActive = season === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSelectSeason(item.id)}
                        style={
                          isActive
                            ? {
                                backgroundColor: item.swatchPrimary,
                                borderColor: item.swatchPrimary,
                                color: '#ffffff',
                              }
                            : {
                                backgroundColor: item.swatchSurface,
                                borderColor: '#e2e8f0',
                              }
                        }
                        className="min-h-[54px] p-2.5 rounded-xl border text-left flex items-center gap-2.5"
                      >
                        <div
                          className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                          style={{
                            backgroundColor: isActive ? 'rgba(255,255,255,0.2)' : item.swatchPrimary,
                            color: '#ffffff',
                          }}
                        >
                          <SeasonIcon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className={`text-xs font-extrabold leading-tight ${isActive ? 'text-white' : 'text-slate-900'}`}>
                            {isEn ? SEASON_EN_LABELS[item.id].short : item.shortLabel}
                          </div>
                          <div className={`text-[10.5px] leading-tight mt-0.5 truncate ${isActive ? 'text-white/90' : 'text-slate-600'}`}>
                            {isEn ? SEASON_EN_LABELS[item.id].full : item.name}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* All 9 Tabs */}
              <div>
                <p className="text-xs font-extrabold text-slate-700 mb-2">
                  {bi(`Các phân hệ chính (${navTabs.length} tab)`, `Core Workspaces (${navTabs.length} modules)`)}
                </p>
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden bg-white">
                  {navTabs.map((tab) => {
                    const Icon = tab.icon;
                    const isActive = activeTab === tab.id;
                    const showLock = isGuest && tab.memberOnly;
                    return (
                      <React.Fragment key={tab.id}>
                        <button
                          type="button"
                          onClick={() => handleMobileSelectTab(tab.id)}
                          className={`w-full min-h-[48px] px-3.5 py-2 flex items-center justify-between gap-3 text-left ${
                            isActive ? 'bg-blue-50 text-blue-800 font-extrabold' : 'bg-white text-slate-800 font-semibold'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div
                              className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                                isActive ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              <Icon className="w-4 h-4" />
                            </div>
                            <span className="text-sm truncate">{tab.fullTitle}</span>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {showLock && <Lock className="w-4 h-4 text-amber-500" />}
                            <ChevronRight className={`w-4 h-4 ${isActive ? 'text-blue-600' : 'text-slate-400'}`} />
                          </div>
                        </button>
                        {tab.id === 'tab-intro' && onOpenHocLieuGdtc && (
                          <button
                            type="button"
                            onClick={() => runToolAndClose(onOpenHocLieuGdtc)}
                            className="w-full min-h-[48px] px-3.5 py-2 flex items-center justify-between gap-3 text-left bg-indigo-50/70 text-indigo-950 font-extrabold"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-8 h-8 rounded-lg bg-indigo-600 text-amber-300 flex items-center justify-center shrink-0">
                                <Sparkles className="w-4 h-4" />
                              </div>
                              <span className="text-sm truncate">
                                {bi('Học Liệu GDTC · Sinh Ảnh HD & Video AI', 'PE Media Studio · HD Visuals & AI Videos')}
                              </span>
                            </div>
                            <ChevronRight className="w-4 h-4 text-indigo-600 shrink-0" />
                          </button>
                        )}
                      </React.Fragment>
                    );
                  })}
                </div>
              </div>

              {/* Quick Tools Grid */}
              <div>
                <p className="text-xs font-extrabold text-slate-700 mb-2">
                  {bi('Công cụ giảng dạy & Thư giãn', 'Teaching Tools & Focus Lounge')}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {onOpenRelaxLounge && (
                    <button
                      type="button"
                      onClick={() => runToolAndClose(() => onOpenRelaxLounge('audio'))}
                      className="col-span-2 min-h-[48px] px-3.5 py-2 rounded-xl bg-blue-600 text-white font-extrabold text-xs flex items-center justify-between gap-2 text-left shadow-xs"
                    >
                      <span className="flex items-center gap-2.5">
                        <Music2 className="w-4 h-4 shrink-0" />
                        <span>
                          {bi('Góc Thư Giãn · Nhạc, Video & Giãn Cơ 60s', 'Focus Lounge · Relaxing Music & 60s Stretch')}
                        </span>
                      </span>
                      <ChevronRight className="w-4 h-4 shrink-0" />
                    </button>
                  )}
                  {utilityTools.map((tool) => {
                    const ToolIcon = tool.icon;
                    return (
                      <button
                        key={tool.id}
                        type="button"
                        onClick={() => runToolAndClose(tool.onClick)}
                        className="min-h-[48px] px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 font-bold text-xs flex items-center gap-2 text-left"
                      >
                        <ToolIcon className="w-4 h-4 text-blue-600 shrink-0" />
                        <span className="leading-tight flex-1">{tool.label}</span>
                        {tool.badge && (
                          <span className="px-1.5 py-0.5 rounded bg-amber-200 text-amber-950 text-[10px] font-extrabold shrink-0">
                            {tool.badge}
                          </span>
                        )}
                        {tool.locked && <Lock className="w-3.5 h-3.5 text-amber-600 shrink-0" />}
                      </button>
                    );
                  })}

                  <PWAInstallButton variant="mobile" showToast={showToast} />

                  <button
                    type="button"
                    onClick={() => runToolAndClose(onOpenSettings)}
                    className="min-h-[48px] px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 font-bold text-xs flex items-center gap-2 text-left"
                  >
                    <Settings className="w-4 h-4 text-slate-700 shrink-0" />
                    <span className="leading-tight flex-1">{bi('Cài đặt Trường & GV', 'School Settings')}</span>
                  </button>

                  {onOpenAuth && (
                    <button
                      type="button"
                      onClick={() => runToolAndClose(onOpenAuth)}
                      className="min-h-[48px] px-3 py-2 rounded-xl bg-slate-900 text-white font-bold text-xs flex items-center gap-2 text-left"
                    >
                      {isEn ? (
                        <UserCheck className="w-4 h-4 text-white shrink-0" />
                      ) : authUser ? (
                        <UserCheck className="w-4 h-4 text-white shrink-0" />
                      ) : (
                        <LogIn className="w-4 h-4 text-white shrink-0" />
                      )}
                      <span className="leading-tight truncate">
                        {isEn
                          ? schoolSettings.teacherName || 'PE Educator'
                          : authUser
                            ? authUser.fullName
                            : 'Đăng nhập Google'}
                      </span>
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => runToolAndClose(onResetData)}
                  className="mt-3 w-full min-h-[44px] px-3 py-2 rounded-xl border border-red-200 bg-red-50 text-red-700 font-bold text-xs flex items-center justify-center gap-2"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>{bi('Khôi phục dữ liệu ban đầu', 'Reset Workspace to Defaults')}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
});
