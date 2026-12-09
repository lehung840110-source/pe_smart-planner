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
  Megaphone
} from 'lucide-react';
import { SchoolSettings } from '../types/gdtc';
import type { AuthUser } from '../contexts/AuthContext';
import { getShortPaidPlanBadge } from '../utils/subscriptionPlans';
import { PWAInstallButton } from './PWAInstallButton';
import { SEASON_THEMES, SeasonThemeId, useSeasonTheme } from '../contexts/SeasonThemeContext';
import { useAppConfig } from '../contexts/AppConfigContext';
import { getWorkspaceNavTabs } from '../data/navTabs';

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
}

const SEASON_ICON_MAP: Record<SeasonThemeId, React.ComponentType<{ className?: string }>> = {
  xuan: Flower2,
  ha: Sun,
  thu: Leaf,
  dong: Snowflake,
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
  activeLayoutBlueprintName = null,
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
}) => {
  const { season, seasonMeta, setSeason, uiScale, toggleUiScale, activeSoundTrack } =
    useSeasonTheme();
  const { appConfig } = useAppConfig();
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

  const navTabs = useMemo(() => getWorkspaceNavTabs(imageCount), [imageCount]);

  const mobileBottomTabs = [
    { id: 'tab-generator', label: 'Sinh GA', icon: Wand2 },
    { id: 'tab-export', label: 'Xem & In', icon: Printer },
    { id: 'tab-template-lab', label: 'Thử mẫu', icon: FlaskConical },
    { id: 'tab-img-library', label: 'Ảnh SGK', icon: Images },
  ];

  const handleSelectSeason = (next: SeasonThemeId) => {
    setSeason(next);
    const meta = SEASON_THEMES.find((t) => t.id === next);
    if (meta && showToast) {
      showToast(`Đã chuyển giao diện sang chủ đề ${meta.name} (${meta.shortLabel})!`);
    }
  };

  const handleToggleScale = () => {
    const next = toggleUiScale();
    if (showToast) {
      showToast(next === 'large' ? 'Đã bật chế độ Cỡ chữ To rõ trên toàn bộ giao diện.' : 'Đã chuyển về Cỡ chữ Chuẩn.');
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
    if (u.hasFullAccess === false) return 'Gia hạn';
    if (u.planTier === 'paid') return `${getShortPaidPlanBadge(u.paidPlanId)} · ${u.daysRemaining ?? 7}n`;
    if ((u.weekDownloadQuota || 0) > 0) return `${u.weekDownloadQuota} tuần`;
    return `Miễn phí · ${u.daysRemaining ?? 120}n`;
  };

  const ActiveSeasonIcon = SEASON_ICON_MAP[season];

  const isAdminAccount = authUser?.planTier === 'admin_lifetime' || authUser?.role === 'admin';

  const utilityTools = [
    isAdminAccount && onOpenAdminMarketing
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
          badge: pendingMarketingApprovalCount > 0 ? `${pendingMarketingApprovalCount} chờ duyệt` : undefined,
        }
      : null,
    onOpenPerformanceBooster
      ? {
          id: 'performance-booster',
          label: isTurboMode ? 'Dọn Dẹp & Tăng Tốc (Siêu mượt)' : 'Dọn Dẹp & Tăng Tốc',
          desc: 'Giải phóng RAM, dọn bộ nhớ tạm & bật Siêu mượt cho PC/điện thoại',
          icon: Zap,
          onClick: onOpenPerformanceBooster,
          locked: false,
        }
      : null,
    onOpenHocLieuGdtc
      ? {
          id: 'hoc-lieu-gdtc',
          label: 'Học Liệu GDTC',
          desc: 'Bóc tách tranh động tác, tách nền & chuẩn in 300 DPI',
          icon: BookOpen,
          onClick: onOpenHocLieuGdtc,
          locked: false,
        }
      : null,
    onOpenRainyTeacherDemo
      ? {
          id: 'rainy-teacher-demo',
          label: 'GV Ảo 5 Khối (Lớp 1–5)',
          desc: 'Video GV ảo bài thể dục 5 khối lớp & thị phạm Vươn thở chiếu TV lớp',
          icon: CloudRain,
          onClick: onOpenRainyTeacherDemo,
          locked: false,
        }
      : null,
    onOpenWeeklyLibrary
      ? {
          id: 'weekly-library',
          label: `Thư Viện Giáo Án (${savedWeeksCount} tuần)`,
          desc: 'Quản lý, mở lại & tải trực tiếp không cần tạo lại',
          icon: FolderArchive,
          onClick: onOpenWeeklyLibrary,
          locked: false,
        }
      : null,
    onOpenOerPlatformSearch
      ? {
          id: 'oer-platform-search',
          label: 'Tìm Nơi Up Giáo Án Mở',
          desc: 'Tìm hệ thống học liệu miễn phí / chỉ cần đăng nhập',
          icon: Compass,
          onClick: onOpenOerPlatformSearch,
          locked: false,
        }
      : null,
    onOpenPpctManager
      ? {
          id: 'ppct',
          label: 'PPCT 5 Khối (1–5)',
          desc: 'Tra cứu & rà soát tiến độ 35 tuần',
          icon: BookOpen,
          onClick: onOpenPpctManager,
          locked: false,
        }
      : null,
    onOpenFormationLibrary
      ? {
          id: 'formation-lib',
          label: 'Kho Sơ Đồ Đội Hình',
          desc: '32+ sơ đồ thể dục chuẩn tiểu học',
          icon: Users,
          onClick: onOpenFormationLibrary,
          locked: isGuest,
        }
      : null,
    onOpenFormationStudio
      ? {
          id: 'formation-studio',
          label: 'Studio Vẽ Sơ Đồ Pro',
          desc: 'Tự thiết kế đội hình tập luyện',
          icon: Palette,
          onClick: onOpenFormationStudio,
          locked: isGuest,
        }
      : null,
    onOpenImport
      ? {
          id: 'import-file',
          label: 'Nạp File Giáo Án',
          desc: 'Đọc file Word (.docx), PDF, HTML',
          icon: FileUp,
          onClick: onOpenImport,
          locked: isGuest,
        }
      : null,
    onOpenGoogleDrive
      ? {
          id: 'google-drive',
          label: 'Google Docs / Drive',
          desc: 'Lưu trữ & mở giáo án trên đám mây',
          icon: HardDrive,
          onClick: onOpenGoogleDrive,
          locked: isGuest,
        }
      : null,
    onOpenBackupRestore
      ? {
          id: 'backup-restore',
          label: 'Sao Lưu & Khôi Phục',
          desc: 'Chuyển dữ liệu an toàn giữa các máy',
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

  return (
    <>
      <header className="season-header-glass border-b sticky top-0 z-30 shadow-xs no-print">
        <div className="max-w-[1440px] mx-auto px-2.5 sm:px-4 lg:px-6">
          {/* Mobile Top Bar (< md): Clean, 0-overflow layout even on 320px–360px phones */}
          <div className="flex md:hidden justify-between items-center h-[56px] gap-1.5 min-w-0">
            <div className="flex items-center gap-1.5 min-w-0 flex-1">
              {onOpenMobileSidebar && (
                <button
                  type="button"
                  onClick={onOpenMobileSidebar}
                  className="min-h-[40px] min-w-[40px] rounded-xl border border-[var(--season-border)] bg-white active:bg-blue-50 text-blue-700 flex items-center justify-center shrink-0"
                  title="Mở menu danh mục phân hệ (9 tab)"
                  aria-label="Mở menu danh mục phân hệ"
                >
                  <Menu className="w-5 h-5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setActiveTab('tab-generator')}
                className="flex items-center gap-2 min-w-0 flex-1 text-left"
              >
                <div className="w-9 h-9 rounded-xl overflow-hidden bg-white shadow-2xs ring-1 ring-blue-200/80 flex items-center justify-center shrink-0">
                  <img
                    src="/icon.svg"
                    alt="Logo PE SmartPlan 2.0"
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <h1 className="font-extrabold text-[14px] text-slate-900 tracking-tight leading-tight whitespace-nowrap truncate">
                    PE SmartPlan 2.0
                  </h1>
                  <p className="text-[11px] text-slate-600 font-medium whitespace-nowrap truncate">
                    {educationLevel === 'thpt'
                      ? 'THPT · CV 5512'
                      : educationLevel === 'thcs'
                        ? 'THCS · CV 5512'
                        : `GDPT 2018 · Tuần ${currentWeek}`}
                  </p>
                </div>
              </button>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {onSelectCurrentWeek && (
                <button
                  type="button"
                  onClick={onSelectCurrentWeek}
                  className="min-h-[40px] px-2.5 py-1.5 rounded-xl bg-blue-600 active:bg-blue-700 text-white font-bold text-xs flex items-center gap-1 whitespace-nowrap shrink-0 shadow-xs"
                  title={`Xem Kế hoạch bài dạy Tuần ${currentWeek}`}
                >
                  <Calendar className="w-3.5 h-3.5 shrink-0" />
                  <span className="tabular-nums">T.{currentWeek}</span>
                </button>
              )}

              {onOpenPerformanceBooster && (
                <button
                  type="button"
                  onClick={onOpenPerformanceBooster}
                  className={`min-h-[40px] min-w-[40px] rounded-xl border font-extrabold text-xs flex items-center justify-center shrink-0 active:scale-95 ${
                    isTurboMode
                      ? 'bg-emerald-600 border-emerald-600 text-white shadow-xs'
                      : 'bg-amber-50 border-amber-300 text-amber-800 active:bg-amber-100'
                  }`}
                  title={
                    isTurboMode
                      ? 'Đang bật Chế độ Siêu mượt — Bấm để dọn dẹp bộ nhớ & tăng tốc'
                      : 'Dọn dẹp bộ nhớ tạm & Tăng tốc ứng dụng trên điện thoại'
                  }
                  aria-label="Dọn dẹp và tăng tốc ứng dụng"
                >
                  <Zap className="w-4 h-4 shrink-0" />
                </button>
              )}

              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(true)}
                className="min-h-[40px] min-w-[40px] rounded-xl border border-[var(--season-border)] bg-white active:bg-slate-100 text-slate-800 flex items-center justify-center shrink-0"
                aria-label="Mở menu công cụ, giao diện và tài khoản"
                title="Mở tất cả công cụ, giao diện 4 mùa & tài khoản"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Desktop & Tablet Top Bar (>= md): Balanced 3-zone bar guaranteed to fit 768px–1440px+ without clipping */}
          <div className="hidden md:flex justify-between h-[64px] items-center gap-2 lg:gap-3 min-w-0">
            {/* Zone 1: Left Sidebar Toggle + Crisp Brand Wordmark */}
            <div className="flex items-center gap-2 min-w-0 shrink">
              {onToggleLeftSidebar && (
                <button
                  type="button"
                  onClick={onToggleLeftSidebar}
                  title={isLeftSidebarOpen ? 'Ẩn menu dọc bên trái' : 'Hiện menu dọc bên trái (9 phân hệ)'}
                  aria-label={isLeftSidebarOpen ? 'Ẩn menu dọc bên trái' : 'Hiện menu dọc bên trái'}
                  aria-expanded={isLeftSidebarOpen}
                  className={`min-h-[38px] px-2.5 rounded-xl border flex items-center gap-1 text-xs font-bold transition cursor-pointer shrink-0 ${
                    isLeftSidebarOpen
                      ? 'bg-[var(--season-surface-soft)] border-[var(--season-border-strong)] text-blue-800 hover:bg-blue-100/70'
                      : 'bg-blue-600 border-blue-600 text-white hover:bg-blue-700 shadow-xs'
                  }`}
                >
                  <Menu className="w-4 h-4 shrink-0" />
                  {isLeftSidebarOpen ? (
                    <ChevronLeft className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={() => setActiveTab('tab-generator')}
                className="flex items-center gap-2.5 min-w-0 text-left group cursor-pointer"
              >
                <div className="w-10 h-10 rounded-xl overflow-hidden bg-white shadow-2xs ring-1 ring-blue-200/80 flex items-center justify-center shrink-0 group-hover:scale-[1.04] transition-transform">
                  <img
                    src="/icon.svg"
                    alt="Logo PE SmartPlan 2.0"
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="min-w-0">
                  <h1 className="font-extrabold text-[15px] lg:text-base text-slate-900 tracking-tight leading-none whitespace-nowrap truncate">
                    {appConfig.appName}{' '}
                    {appConfig.appVersionBadge && (
                      <span className="text-blue-600">{appConfig.appVersionBadge}</span>
                    )}
                  </h1>
                  <p className="hidden 2xl:block text-[11px] text-slate-600 font-medium mt-1 whitespace-nowrap truncate max-w-[210px]">
                    {educationLevel === 'thpt'
                      ? 'THPT (10–12) · Chuẩn CV 5512'
                      : educationLevel === 'thcs'
                        ? 'THCS (6–9) · Chuẩn CV 5512'
                        : appConfig.appSubtitle}
                  </p>
                </div>
              </button>
            </div>

            {/* Zone 2 & 3: Compact Appearance Popover + Key Actions + Tools + Account + Settings */}
            <div className="flex items-center gap-1.5 shrink-0">
              {/* Compact 4-Season Theme, Font Size & Relax Lounge Popover (never expands horizontally into neighbors) */}
              <div className="relative" ref={appearanceMenuRef}>
                <button
                  type="button"
                  onClick={() => {
                    setIsToolsMenuOpen(false);
                    setIsAppearanceMenuOpen((v) => !v);
                  }}
                  aria-expanded={isAppearanceMenuOpen}
                  title={`Giao diện ${seasonMeta.name}, Cỡ chữ & Thư giãn`}
                  className="min-h-[38px] px-2.5 py-1.5 rounded-xl border border-[var(--season-border)] bg-[var(--season-surface-soft)] hover:bg-white text-slate-800 font-bold text-xs flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span
                    className="w-5 h-5 rounded-lg flex items-center justify-center shrink-0 text-white"
                    style={{ backgroundColor: seasonMeta.swatchPrimary }}
                  >
                    <ActiveSeasonIcon className="w-3.5 h-3.5" />
                  </span>
                  <span className="hidden lg:inline">{seasonMeta.shortLabel}</span>
                  {activeSoundTrack && (
                    <Music2 className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                  )}
                  <ChevronDown
                    className={`w-3.5 h-3.5 text-slate-500 shrink-0 transition-transform ${
                      isAppearanceMenuOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {isAppearanceMenuOpen && (
                  <div className="absolute right-0 mt-2 w-[min(320px,calc(100vw-24px))] max-h-[calc(100dvh-84px)] overflow-y-auto overscroll-contain bg-white rounded-2xl border border-[var(--season-border-strong)] shadow-xl p-3.5 z-50 space-y-3">
                    <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--season-border)]">
                      <span className="text-xs font-extrabold text-slate-900">
                        Chủ Đề 4 Mùa &amp; Trải Nghiệm
                      </span>
                      <button
                        type="button"
                        onClick={() => setIsAppearanceMenuOpen(false)}
                        className="p-1 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                        aria-label="Đóng menu giao diện"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div
                      role="group"
                      aria-label="Chọn giao diện 4 mùa Xuân Hạ Thu Đông"
                      className="grid grid-cols-2 gap-2"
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
                            className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-2 whitespace-nowrap cursor-pointer border ${
                              isActive
                                ? 'border-transparent shadow-sm'
                                : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-white hover:text-slate-950'
                            }`}
                          >
                            <SeasonIcon
                              className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : ''}`}
                            />
                            <span className="truncate">{item.shortLabel}</span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex items-center gap-2 pt-2 border-t border-[var(--season-border)]">
                      <button
                        type="button"
                        onClick={handleToggleScale}
                        aria-pressed={uiScale === 'large'}
                        className={`flex-1 min-h-[38px] px-2.5 py-1.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
                          uiScale === 'large'
                            ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                            : 'bg-white text-slate-700 border-[var(--season-border)] hover:bg-[var(--season-surface-soft)]'
                        }`}
                      >
                        <Type className="w-3.5 h-3.5 shrink-0" />
                        <span>{uiScale === 'large' ? 'Đang bật Chữ To' : 'Cỡ chữ Chuẩn'}</span>
                      </button>

                      {onOpenRelaxLounge && (
                        <button
                          type="button"
                          onClick={() => runToolAndClose(() => onOpenRelaxLounge('audio'))}
                          className={`flex-1 min-h-[38px] px-2.5 py-1.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
                            activeSoundTrack
                              ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                              : 'bg-white text-slate-800 border-[var(--season-border)] hover:bg-[var(--season-surface-soft)] hover:text-blue-800'
                          }`}
                        >
                          <Music2 className="w-3.5 h-3.5 shrink-0" />
                          <span>Thư giãn</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {onOpenHocLieuGdtc && (
                <button
                  type="button"
                  onClick={onOpenHocLieuGdtc}
                  className="hidden xl:inline-flex min-h-[38px] px-2.5 py-1.5 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-900 font-bold text-xs items-center gap-1.5 whitespace-nowrap shrink-0 shadow-2xs cursor-pointer"
                  title="Mở Học Liệu GDTC: bóc tách tranh động tác, tách nền trong suốt & chuẩn in 300 DPI"
                >
                  <BookOpen className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                  <span className="hidden 2xl:inline">Học liệu GDTC</span>
                  <span className="2xl:hidden">Học liệu</span>
                </button>
              )}

              {onOpenRainyTeacherDemo && (
                <button
                  type="button"
                  onClick={onOpenRainyTeacherDemo}
                  className="hidden xl:inline-flex min-h-[38px] px-2.5 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs items-center gap-1.5 whitespace-nowrap shrink-0 shadow-2xs cursor-pointer"
                  title="Mở GV Ảo 5 Khối (Video bài thể dục Lớp 1–5 chiếu TV lớp học)"
                >
                  <CloudRain className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden 2xl:inline">GV Ảo 5 Khối</span>
                  <span className="2xl:hidden">GV Ảo</span>
                </button>
              )}

              {onOpenWeeklyLibrary && (
                <button
                  type="button"
                  onClick={onOpenWeeklyLibrary}
                  className="min-h-[38px] px-2.5 py-1.5 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 font-bold text-xs flex items-center gap-1.5 whitespace-nowrap shrink-0 tabular-nums cursor-pointer"
                  title="Mở Thư viện Giáo án Tuần: xem lại, quản lý và tải trực tiếp"
                >
                  <FolderArchive className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span className="hidden 2xl:inline">Thư viện GA</span>
                  <span className="hidden lg:inline 2xl:hidden">Thư viện</span>
                  {savedWeeksCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded-md bg-emerald-600 text-white text-[10.5px] font-extrabold leading-none">
                      {savedWeeksCount}
                    </span>
                  )}
                </button>
              )}

              {onSelectCurrentWeek && (
                <button
                  type="button"
                  onClick={onSelectCurrentWeek}
                  className="min-h-[38px] px-2.5 lg:px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-2xs flex items-center gap-1.5 whitespace-nowrap shrink-0 tabular-nums cursor-pointer"
                  title={`Nhấn để mở Kế hoạch bài dạy Tuần ${currentWeek} hiện hành`}
                >
                  <Calendar className="w-3.5 h-3.5 shrink-0" />
                  <span className="lg:hidden">T.{currentWeek}</span>
                  <span className="hidden lg:inline">Tuần {currentWeek}</span>
                </button>
              )}

              {onOpenPerformanceBooster && (
                <button
                  type="button"
                  onClick={onOpenPerformanceBooster}
                  className={`min-h-[38px] px-2.5 py-1.5 rounded-xl border font-extrabold text-xs flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${
                    isTurboMode
                      ? 'bg-emerald-600 border-emerald-600 hover:bg-emerald-700 text-white shadow-2xs'
                      : 'bg-amber-50 border-amber-300 hover:bg-amber-100 text-amber-900 shadow-2xs'
                  }`}
                  title={
                    isTurboMode
                      ? 'Đang bật Siêu mượt (Turbo) — Bấm để dọn bộ nhớ tạm & tối ưu tốc độ'
                      : 'Dọn dẹp bộ nhớ tạm, giải phóng RAM & Tăng tốc ứng dụng (PC & Điện thoại)'
                  }
                  aria-label="Dọn dẹp và tăng tốc ứng dụng"
                >
                  <Zap className={`w-3.5 h-3.5 shrink-0 ${isTurboMode ? 'text-amber-200' : 'text-amber-600'}`} />
                  <span className="hidden 2xl:inline">{isTurboMode ? 'Siêu mượt' : 'Tăng tốc'}</span>
                </button>
              )}

              {/* Unified Teaching Tools Popover */}
              <div className="relative" ref={toolsMenuRef}>
                <button
                  type="button"
                  onClick={() => {
                    setIsAppearanceMenuOpen(false);
                    setIsToolsMenuOpen((v) => !v);
                  }}
                  aria-expanded={isToolsMenuOpen}
                  className={`min-h-[38px] px-2.5 py-1.5 rounded-xl border font-bold text-xs flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                    isToolsMenuOpen
                      ? 'bg-blue-50 text-blue-800 border-blue-300 shadow-2xs'
                      : 'bg-white text-slate-800 border-[var(--season-border)] hover:bg-[var(--season-surface-soft)]'
                  }`}
                  title="Mở nhanh Học liệu, GV Ảo, PPCT 5 Khối, Kho Sơ Đồ, Studio, Nạp File, Google Drive & Sao Lưu"
                >
                  <Wrench className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                  <span className="hidden lg:inline">Công cụ</span>
                  {isAdminAccount && pendingMarketingApprovalCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-amber-400 text-amber-950 text-[10px] font-extrabold leading-none">
                      {pendingMarketingApprovalCount}
                    </span>
                  )}
                  <ChevronDown
                    className={`w-3.5 h-3.5 text-slate-500 transition-transform ${
                      isToolsMenuOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {isToolsMenuOpen && (
                  <div className="absolute right-0 mt-2 w-[min(540px,calc(100vw-24px))] max-h-[calc(100dvh-84px)] overflow-y-auto overscroll-contain bg-white rounded-2xl border border-[var(--season-border-strong)] shadow-xl p-4 z-50">
                    <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-[var(--season-border)]">
                      <div>
                        <p className="text-sm font-extrabold text-slate-900">
                          Bộ Công Cụ Giảng Dạy &amp; Dữ Liệu
                        </p>
                        <p className="text-xs text-slate-600">
                          Truy cập nhanh toàn bộ tiện ích soạn giảng đồng bộ cho cả 5 khối
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setIsToolsMenuOpen(false)}
                        className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                        aria-label="Đóng bảng công cụ"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {utilityTools.map((tool) => {
                        const ToolIcon = tool.icon;
                        return (
                          <button
                            key={tool.id}
                            type="button"
                            onClick={() => runToolAndClose(tool.onClick)}
                            className="p-2.5 rounded-xl border border-[var(--season-border)] bg-white hover:bg-[var(--season-surface-soft)] hover:border-[var(--season-border-strong)] text-left flex items-start gap-2.5 cursor-pointer"
                          >
                            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-700 border border-blue-200 flex items-center justify-center shrink-0">
                              <ToolIcon className="w-4 h-4" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5">
                                <span className="text-xs font-bold text-slate-900 leading-snug truncate">
                                  {tool.label}
                                </span>
                                {tool.badge && (
                                  <span className="px-1.5 py-0.5 rounded bg-amber-200 text-amber-950 text-[10px] font-extrabold shrink-0">
                                    {tool.badge}
                                  </span>
                                )}
                                {tool.locked && (
                                  <Lock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                                )}
                              </div>
                              <p className="text-[11px] text-slate-600 leading-snug mt-0.5 line-clamp-1">
                                {tool.desc}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    <div className="mt-3.5 pt-3 border-t border-[var(--season-border)] flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => runToolAndClose(onOpenSettings)}
                          className="min-h-[38px] px-3 py-1.5 rounded-xl border border-[var(--season-border)] bg-slate-50 hover:bg-blue-50 text-slate-800 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                        >
                          <School className="w-4 h-4 text-blue-600 shrink-0" />
                          <span>Cài đặt Trường &amp; GV</span>
                        </button>
                        <PWAInstallButton variant="desktop" showToast={showToast} />
                      </div>
                      <button
                        type="button"
                        onClick={() => runToolAndClose(onResetData)}
                        className="min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold text-red-700 hover:bg-red-50 flex items-center gap-1.5 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                        <span>Khôi phục mặc định</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {onOpenAuth && (
                <button
                  type="button"
                  onClick={onOpenAuth}
                  className={`min-h-[38px] px-2.5 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                    authUser
                      ? authUser.hasFullAccess === false
                        ? 'bg-amber-50 text-amber-900 border border-amber-300 hover:bg-amber-100'
                        : 'bg-[var(--season-surface-soft)] text-slate-900 border border-[var(--season-border-strong)] hover:bg-blue-100/70'
                      : 'bg-white hover:bg-blue-50 text-slate-900 border-2 border-blue-600'
                  }`}
                  title={
                    authUser
                      ? authUser.planTier === 'admin_lifetime'
                        ? `Quản trị viên: ${authUser.email}`
                        : `${authUser.fullName} · ${schoolSettings.schoolName}`
                      : 'Đăng nhập bằng tài khoản Google (1 chạm · Không mật khẩu)'
                  }
                >
                  {authUser ? (
                    <>
                      <UserCheck
                        className={`w-3.5 h-3.5 shrink-0 ${
                          authUser.hasFullAccess === false ? 'text-amber-600' : 'text-blue-600'
                        }`}
                      />
                      <span className="max-w-[84px] truncate hidden 2xl:inline">{authUser.fullName}</span>
                      <span className="text-[11px] font-extrabold text-blue-700 tabular-nums">
                        {getCompactAccountBadge(authUser)}
                      </span>
                    </>
                  ) : (
                    <>
                      <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                        <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47a5.54 5.54 0 0 1-2.4 3.63v3h3.88c2.27-2.09 3.54-5.17 3.54-8.87z" />
                        <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.09A12 12 0 0 0 12 24z" />
                        <path fill="#FBBC05" d="M5.28 14.29a7.2 7.2 0 0 1 0-4.58V6.62H1.29a12 12 0 0 0 0 10.76l3.99-3.09z" />
                        <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.62l3.99 3.09c.95-2.85 3.6-4.96 6.72-4.96z" />
                      </svg>
                      <span>Đăng nhập</span>
                    </>
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={onOpenSettings}
                className="min-h-[38px] min-w-[38px] p-2 rounded-xl border border-[var(--season-border)] bg-white hover:bg-[var(--season-surface-soft)] text-slate-700 hover:text-blue-700 flex items-center justify-center shrink-0 cursor-pointer"
                title={`Cài đặt Trường & Giáo viên: ${schoolSettings.teacherName} · ${schoolSettings.schoolName}`}
                aria-label="Cài đặt Trường và Giáo viên"
              >
                <Settings className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Fixed Bottom Navigation Bar (< md) */}
      <nav
        aria-label="Điều hướng chính trên điện thoại"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 season-header-glass border-t shadow-[0_-4px_20px_rgba(15,23,42,0.08)] pb-safe no-print"
      >
        <div className="grid grid-cols-5 items-center h-[60px] px-1">
          {mobileBottomTabs.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleMobileSelectTab(item.id)}
                className={`relative min-h-[52px] flex flex-col items-center justify-center gap-1 rounded-xl ${
                  isActive ? 'text-blue-700 font-extrabold bg-blue-50/80' : 'text-slate-600 font-semibold'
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
            className={`relative min-h-[52px] flex flex-col items-center justify-center gap-1 rounded-xl ${
              isMobileMenuOpen || isDrawerTabActive
                ? 'text-blue-700 font-extrabold bg-blue-50/80'
                : 'text-slate-600 font-semibold'
            }`}
          >
            <LayoutGrid
              className={`w-5 h-5 ${
                isMobileMenuOpen || isDrawerTabActive ? 'text-blue-600 stroke-[2.5]' : 'text-slate-500'
              }`}
            />
            <span className="text-[11px] leading-none whitespace-nowrap">Tất cả</span>
          </button>
        </div>
      </nav>

      {/* Mobile Bottom Sheet Drawer: 4-Season Theme Picker + All 9 Tabs + All Quick Tools */}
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

            <div className="px-4 py-3 border-b border-[var(--season-border)] flex items-center justify-between shrink-0">
              <div className="min-w-0">
                <h2 className="text-base font-extrabold text-slate-900">Giao Diện &amp; Danh Mục</h2>
                <p className="text-xs text-slate-600 truncate">
                  {authUser ? `${authUser.fullName} · ${schoolSettings.schoolName}` : schoolSettings.schoolName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(false)}
                className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl bg-slate-100 text-slate-700 active:bg-slate-200"
                aria-label="Đóng menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto overscroll-contain px-4 py-4 space-y-5">
              {/* Education Level Switcher (Tiểu học 1–5 · THCS 6–9 · THPT 10–12) */}
              {onChangeEducationLevel && (
                <div>
                  <p className="text-xs font-extrabold text-slate-700 mb-2">
                    Cấp học soạn giáo án GDTC
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onChangeEducationLevel('primary');
                        setIsMobileMenuOpen(false);
                      }}
                      className={`min-h-[52px] px-2.5 py-2 rounded-xl border text-left font-extrabold text-xs flex flex-col justify-center ${
                        educationLevel === 'primary'
                          ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                          : 'bg-slate-50 text-slate-800 border-slate-200'
                      }`}
                    >
                      <span>Tiểu học</span>
                      <span className={`text-[10px] font-medium ${educationLevel === 'primary' ? 'text-blue-100' : 'text-slate-500'}`}>
                        1–5 · CV 2345
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onChangeEducationLevel('thcs');
                        setIsMobileMenuOpen(false);
                      }}
                      className={`min-h-[52px] px-2.5 py-2 rounded-xl border text-left font-extrabold text-xs flex flex-col justify-center ${
                        educationLevel === 'thcs'
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                          : 'bg-indigo-50/70 text-indigo-900 border-indigo-200'
                      }`}
                    >
                      <span className="flex items-center gap-1">
                        <GraduationCap className="w-3.5 h-3.5 shrink-0" />
                        THCS
                      </span>
                      <span className={`text-[10px] font-medium ${educationLevel === 'thcs' ? 'text-indigo-100' : 'text-indigo-700'}`}>
                        6–9 · CV 5512
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onChangeEducationLevel('thpt');
                        setIsMobileMenuOpen(false);
                      }}
                      className={`min-h-[52px] px-2.5 py-2 rounded-xl border text-left font-extrabold text-xs flex flex-col justify-center ${
                        educationLevel === 'thpt'
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                          : 'bg-emerald-50/70 text-emerald-900 border-emerald-200'
                      }`}
                    >
                      <span className="flex items-center gap-1">
                        <Award className="w-3.5 h-3.5 shrink-0" />
                        THPT
                      </span>
                      <span className={`text-[10px] font-medium ${educationLevel === 'thpt' ? 'text-emerald-100' : 'text-emerald-700'}`}>
                        10–12 · CV 5512
                      </span>
                    </button>
                  </div>
                </div>
              )}

              {/* 4-Season Theme Picker Grid + Text Size Toggle */}
              <div>
                <div className="flex items-center justify-between mb-2.5">
                  <p className="text-xs font-extrabold text-slate-700">Chủ đề 4 mùa (Xuân · Hạ · Thu · Đông)</p>
                  <button
                    type="button"
                    onClick={handleToggleScale}
                    className={`min-h-[34px] px-3 rounded-lg text-xs font-bold flex items-center gap-1.5 border ${
                      uiScale === 'large'
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-slate-50 text-slate-700 border-slate-200'
                    }`}
                  >
                    <Type className="w-3.5 h-3.5" />
                    <span>{uiScale === 'large' ? 'Đang bật Chữ To' : 'Cỡ chữ Chuẩn'}</span>
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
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
                        className="min-h-[60px] p-3 rounded-2xl border text-left flex items-center gap-2.5 shadow-2xs"
                      >
                        <div
                          className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                          style={{
                            backgroundColor: isActive ? 'rgba(255,255,255,0.2)' : item.swatchPrimary,
                            color: '#ffffff',
                          }}
                        >
                          <SeasonIcon className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <div className={`text-sm font-extrabold leading-tight ${isActive ? 'text-white' : 'text-slate-900'}`}>
                            {item.shortLabel}
                          </div>
                          <div className={`text-[11px] leading-tight mt-0.5 truncate ${isActive ? 'text-white/90' : 'text-slate-600'}`}>
                            {item.name}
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
                  Các phân hệ chính ({navTabs.length} tab)
                </p>
                <div className="divide-y divide-slate-100 border border-[var(--season-border)] rounded-2xl overflow-hidden bg-white">
                  {navTabs.map((tab) => {
                    const Icon = tab.icon;
                    const isActive = activeTab === tab.id;
                    const showLock = isGuest && tab.memberOnly;
                    return (
                      <React.Fragment key={tab.id}>
                        <button
                          type="button"
                          onClick={() => handleMobileSelectTab(tab.id)}
                          className={`w-full min-h-[52px] px-3.5 py-2.5 flex items-center justify-between gap-3 text-left ${
                            isActive ? 'bg-blue-50 text-blue-800 font-extrabold' : 'bg-white text-slate-800 font-semibold'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div
                              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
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
                            className="w-full min-h-[52px] px-3.5 py-2.5 flex items-center justify-between gap-3 text-left bg-indigo-50/70 text-indigo-950 font-extrabold"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-9 h-9 rounded-xl bg-indigo-600 text-amber-300 flex items-center justify-center shrink-0">
                                <Sparkles className="w-4 h-4" />
                              </div>
                              <span className="text-sm truncate">Học Liệu GDTC · Sinh Ảnh HD &amp; Video AI</span>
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
                <p className="text-xs font-extrabold text-slate-700 mb-2">Công cụ giảng dạy &amp; Thư giãn</p>
                <div className="grid grid-cols-2 gap-2.5">
                  {onOpenPerformanceBooster && (
                    <button
                      type="button"
                      onClick={() => runToolAndClose(onOpenPerformanceBooster)}
                      className={`col-span-2 min-h-[52px] px-3.5 py-2.5 rounded-xl font-extrabold text-sm flex items-center justify-between gap-2 text-left shadow-xs ${
                        isTurboMode
                          ? 'bg-emerald-600 text-white'
                          : 'bg-amber-500 text-slate-950'
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <Zap className="w-5 h-5 shrink-0" />
                        <span>
                          {isTurboMode
                            ? 'Dọn Dẹp & Tăng Tốc · Đang bật Siêu mượt'
                            : 'Dọn Dẹp Bộ Nhớ & Tăng Tốc Ứng Dụng'}
                        </span>
                      </span>
                      <ChevronRight className="w-4 h-4 shrink-0" />
                    </button>
                  )}
                  {onOpenRelaxLounge && (
                    <button
                      type="button"
                      onClick={() => runToolAndClose(() => onOpenRelaxLounge('audio'))}
                      className="col-span-2 min-h-[52px] px-3.5 py-2.5 rounded-xl bg-blue-600 text-white font-extrabold text-sm flex items-center justify-between gap-2 text-left shadow-xs"
                    >
                      <span className="flex items-center gap-2.5">
                        <Music2 className="w-5 h-5 shrink-0" />
                        <span>Góc Thư Giãn · Nhạc, Video &amp; Giãn Cơ 60s</span>
                      </span>
                      <ChevronRight className="w-4 h-4 shrink-0" />
                    </button>
                  )}
                  {utilityTools
                    .filter((tool) => tool.id !== 'performance-booster')
                    .map((tool) => {
                    const ToolIcon = tool.icon;
                    return (
                      <button
                        key={tool.id}
                        type="button"
                        onClick={() => runToolAndClose(tool.onClick)}
                        className="min-h-[52px] px-3 py-2.5 rounded-xl bg-[var(--season-surface-soft)] border border-[var(--season-border)] text-slate-900 font-bold text-xs flex items-center gap-2 text-left"
                      >
                        <ToolIcon className="w-4 h-4 text-blue-600 shrink-0" />
                        <span className="leading-tight flex-1">{tool.label}</span>
                        {tool.badge && (
                          <span className="px-1.5 py-0.5 rounded bg-amber-300 text-amber-950 text-[10px] font-extrabold shrink-0">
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
                    className="min-h-[52px] px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 font-bold text-xs flex items-center gap-2 text-left"
                  >
                    <Settings className="w-4 h-4 text-slate-700 shrink-0" />
                    <span className="leading-tight flex-1">Cài đặt Trường &amp; GV</span>
                  </button>

                  {onOpenAuth && (
                    <button
                      type="button"
                      onClick={() => runToolAndClose(onOpenAuth)}
                      className="min-h-[52px] px-3 py-2.5 rounded-xl bg-blue-600 text-white font-bold text-xs flex items-center gap-2 text-left"
                    >
                      {authUser ? (
                        <UserCheck className="w-4 h-4 text-white shrink-0" />
                      ) : (
                        <LogIn className="w-4 h-4 text-white shrink-0" />
                      )}
                      <span className="leading-tight truncate">
                        {authUser ? authUser.fullName : 'Đăng nhập Google'}
                      </span>
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => runToolAndClose(onResetData)}
                  className="mt-3 w-full min-h-[46px] px-3 py-2 rounded-xl border border-red-200 bg-red-50 text-red-700 font-bold text-sm flex items-center justify-center gap-2"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Khôi phục dữ liệu ban đầu</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
});
