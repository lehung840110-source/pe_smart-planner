import React, { useEffect, useState, useMemo, Suspense } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Lock,
  Check,
  FolderArchive,
  Compass,
  LogIn,
  Pin,
  UserPlus,
  UserCheck,
  X,
  GraduationCap,
  Award,
  BookOpen,
  Sparkles,
  Megaphone
} from 'lucide-react';
import { getWorkspaceNavTabs } from '../data/navTabs';
import type { AuthUser } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';

import { lazyWithRetry } from '../utils/lazyWithRetry';

const AdminUsageStatsWidget = lazyWithRetry(() =>
  import('./AdminUsageStatsWidget').then((m) => ({ default: m.AdminUsageStatsWidget }))
);

interface LeftSidebarNavProps {
  activeTab: string;
  onSelectTab: (tabId: string) => void;
  isDesktopOpen: boolean;
  onToggleDesktop: () => void;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
  onOpenMobile: () => void;
  imageCount: number;
  isGuest?: boolean;
  authUser?: AuthUser | null;
  authToken?: string | null;
  onOpenAuth?: () => void;
  onOpenAuthMode?: (mode: 'login' | 'register') => void;
  activeLayoutBlueprintName?: string | null;
  onOpenWeeklyLibrary?: () => void;
  onOpenOerPlatformSearch?: () => void;
  onOpenHocLieuGdtc?: () => void;
  onOpenAdminMarketing?: () => void;
  pendingMarketingApprovalCount?: number;
  isHocLieuGdtcOpen?: boolean;
  savedWeeksCount?: number;
  educationLevel?: 'primary' | 'thcs' | 'thpt';
  onChangeEducationLevel?: (level: 'primary' | 'thcs' | 'thpt') => void;
}

export const LeftSidebarNav: React.FC<LeftSidebarNavProps> = React.memo(({
  activeTab,
  onSelectTab,
  isDesktopOpen,
  onToggleDesktop,
  isMobileOpen,
  onCloseMobile,
  imageCount,
  isGuest = false,
  authUser = null,
  authToken = null,
  onOpenAuth,
  onOpenAuthMode,
  activeLayoutBlueprintName = null,
  onOpenWeeklyLibrary,
  onOpenOerPlatformSearch,
  onOpenHocLieuGdtc,
  onOpenAdminMarketing,
  pendingMarketingApprovalCount = 0,
  isHocLieuGdtcOpen = false,
  savedWeeksCount = 0,
  educationLevel = 'primary',
  onChangeEducationLevel
}) => {
  const { lang, bi } = useLanguage();
  const navTabs = useMemo(() => getWorkspaceNavTabs(imageCount, lang), [imageCount, lang]);
  const activeMeta =
    navTabs.find((t) => t.id === activeTab) ||
    navTabs.find((t) => t.id === 'tab-generator') ||
    navTabs[0];
  const [isDesktopPinned, setIsDesktopPinned] = useState<boolean>(false);
  const isAdminAccount = authUser?.planTier === 'admin_lifetime';

  useEffect(() => {
    if (!isMobileOpen && !isDesktopOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isMobileOpen) onCloseMobile();
        else if (isDesktopOpen && !isDesktopPinned) onToggleDesktop();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isMobileOpen, isDesktopOpen, isDesktopPinned, onCloseMobile, onToggleDesktop]);

  const handleMobileTabClick = (tabId: string) => {
    onSelectTab(tabId);
    onCloseMobile();
  };

  const handleDesktopTabClick = (tabId: string) => {
    onSelectTab(tabId);
    if (!isDesktopPinned && isDesktopOpen) {
      onToggleDesktop();
    }
  };

  const renderNavList = (isMobile: boolean) => (
    <nav
      aria-label={bi('Điều hướng các phân hệ chức năng', 'Workspace modules navigation')}
      className="flex-1 overflow-y-auto overscroll-contain px-2.5 py-3 space-y-1"
    >
      {onChangeEducationLevel && (
        <div className="pb-2.5 mb-2 border-b border-slate-200/80 space-y-1">
          <p className="px-2 pb-1 text-[11px] font-bold text-slate-500">
            {bi('Cấp học GDTC', 'PE School Levels')}
          </p>
          <button
            type="button"
            onClick={() => {
              onChangeEducationLevel('primary');
              if (isMobile) onCloseMobile();
            }}
            className={`w-full min-h-[36px] px-2.5 py-1.5 rounded-lg text-left text-xs font-bold flex items-center gap-2 transition cursor-pointer ${
              educationLevel === 'primary'
                ? 'bg-blue-600 text-white shadow-2xs'
                : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200/80'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{bi('Tiểu học (Lớp 1–5 · CV 2345)', 'Primary PE (Grades 1–5)')}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onChangeEducationLevel('thcs');
              if (isMobile) onCloseMobile();
              else if (!isDesktopPinned && isDesktopOpen) onToggleDesktop();
            }}
            className={`w-full min-h-[36px] px-2.5 py-1.5 rounded-lg text-left text-xs font-bold flex items-center gap-2 transition cursor-pointer ${
              educationLevel === 'thcs'
                ? 'bg-indigo-600 text-white shadow-2xs'
                : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200/80'
            }`}
          >
            <GraduationCap className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{bi('THCS (Lớp 6–9 · CV 5512)', 'Middle School PE (Grades 6–9)')}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onChangeEducationLevel('thpt');
              if (isMobile) onCloseMobile();
              else if (!isDesktopPinned && isDesktopOpen) onToggleDesktop();
            }}
            className={`w-full min-h-[36px] px-2.5 py-1.5 rounded-lg text-left text-xs font-bold flex items-center gap-2 transition cursor-pointer ${
              educationLevel === 'thpt'
                ? 'bg-emerald-600 text-white shadow-2xs'
                : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200/80'
            }`}
          >
            <Award className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{bi('THPT (Lớp 10–12 · CV 5512)', 'High School PE (Grades 10–12)')}</span>
          </button>
        </div>
      )}

      <p className="px-2 pt-0.5 pb-1 text-[11px] font-bold text-slate-500">
        {bi('Không gian soạn giảng', 'Lesson Workspace')}
      </p>

      {navTabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = activeTab === tab.id;
        const showLock = lang !== 'en' && isGuest && tab.memberOnly;
        const hasStepNumber = Boolean(tab.step && tab.step.trim());
        return (
          <React.Fragment key={tab.id}>
            <button
              type="button"
              onClick={() => (isMobile ? handleMobileTabClick(tab.id) : handleDesktopTabClick(tab.id))}
              title={tab.fullTitle}
              className={`w-full min-h-[40px] px-2.5 py-2 rounded-lg text-left text-[13px] font-semibold flex items-center gap-2.5 transition-colors cursor-pointer ${
                isActive
                  ? 'bg-blue-600 text-white font-bold shadow-2xs'
                  : 'text-slate-700 hover:text-slate-950 hover:bg-slate-100'
              }`}
            >
              {hasStepNumber ? (
                <>
                  <span
                    className={`inline-flex items-center justify-center w-5 h-5 rounded text-[11px] font-extrabold tabular-nums shrink-0 ${
                      isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {tab.step}
                  </span>
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-slate-500'}`} />
                </>
              ) : (
                <span
                  className={`inline-flex items-center justify-center w-6 h-6 rounded-md shrink-0 ${
                    isActive
                      ? 'bg-white/20 text-white'
                      : 'bg-slate-100 text-blue-700'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                </span>
              )}
              <span className="truncate flex-1">{tab.label}</span>
              {tab.id === 'tab-template-lab' && activeLayoutBlueprintName && (
                <Check className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-white' : 'text-emerald-600'}`} />
              )}
              {showLock && (
                <Lock className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-amber-200' : 'text-amber-600'}`} />
              )}
            </button>
            {tab.id === 'tab-intro' && (
              <>
                {onOpenHocLieuGdtc && (
                  <button
                    type="button"
                    onClick={() => {
                      if (isMobile) onCloseMobile();
                      else if (!isDesktopPinned && isDesktopOpen) onToggleDesktop();
                      onOpenHocLieuGdtc();
                    }}
                    title={bi(
                      'Học Liệu GDTC · Sinh Ảnh HD, Video Thị Phạm AI & Lịch Sử Học Liệu Số',
                      'PE Media Studio · HD Illustrations, AI Coach Videos & Digital Archive'
                    )}
                    className={`w-full min-h-[40px] px-2.5 py-2 rounded-lg text-left text-[13px] font-bold flex items-center gap-2.5 transition-colors cursor-pointer ${
                      isHocLieuGdtcOpen
                        ? 'bg-indigo-600 text-white shadow-2xs'
                        : 'bg-slate-50 text-slate-900 hover:bg-indigo-50 border border-slate-200/90'
                    }`}
                  >
                    <span
                      className={`inline-flex items-center justify-center w-6 h-6 rounded-md shrink-0 ${
                        isHocLieuGdtcOpen
                          ? 'bg-white/20 text-amber-300'
                          : 'bg-indigo-600 text-amber-300'
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                    </span>
                    <span className="truncate flex-1">{bi('Học Liệu GDTC', 'PE Media Studio')}</span>
                    <span
                      className={`text-[10px] font-extrabold shrink-0 ${
                        isHocLieuGdtcOpen ? 'text-white/90' : 'text-indigo-600'
                      }`}
                    >
                      AI
                    </span>
                  </button>
                )}
                <div className="my-1.5 border-t border-slate-200/80" aria-hidden="true" />
              </>
            )}
          </React.Fragment>
        );
      })}

      {/* Auth Actions */}
      {(onOpenAuth || onOpenAuthMode) && (
        <div className="pt-2.5 mt-2 border-t border-slate-200/80 space-y-1.5">
          {authUser ? (
            <button
              type="button"
              onClick={() => {
                if (isMobile) onCloseMobile();
                onOpenAuth?.();
              }}
              className="w-full min-h-[40px] px-2.5 py-2 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-900 text-xs font-bold flex items-center justify-between gap-2 transition cursor-pointer"
              title={`${bi('Tài khoản', 'Account')}: ${lang === 'en' ? 'PE Educator' : authUser.fullName}`}
            >
              <span className="flex items-center gap-2 min-w-0">
                <UserCheck className="w-4 h-4 text-blue-600 shrink-0" />
                <span className="truncate">{lang === 'en' ? 'PE Educator' : authUser.fullName}</span>
              </span>
              <span className="text-[11px] font-bold text-blue-700 shrink-0">
                {bi('Tài khoản', 'Account')}
              </span>
            </button>
          ) : (
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => {
                  if (isMobile) onCloseMobile();
                  if (onOpenAuthMode) onOpenAuthMode('login');
                  else onOpenAuth?.();
                }}
                className="min-h-[38px] px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold flex items-center justify-center gap-1.5 transition whitespace-nowrap cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5 shrink-0" />
                <span>{bi('Đăng nhập', 'Sign In')}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (isMobile) onCloseMobile();
                  if (onOpenAuthMode) onOpenAuthMode('register');
                  else onOpenAuth?.();
                }}
                className="min-h-[38px] px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-2xs transition whitespace-nowrap cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5 shrink-0" />
                <span>{bi('Đăng ký', 'Sign Up')}</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Quick Footer Actions */}
      {(onOpenWeeklyLibrary || onOpenOerPlatformSearch) && (
        <div className="pt-2.5 mt-2 border-t border-slate-200/80 space-y-1.5">
          {onOpenWeeklyLibrary && (
            <button
              type="button"
              onClick={() => {
                if (isMobile) onCloseMobile();
                onOpenWeeklyLibrary();
              }}
              className="w-full min-h-[36px] px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold flex items-center justify-between gap-2 transition cursor-pointer"
            >
              <span className="flex items-center gap-2 min-w-0">
                <FolderArchive className="w-4 h-4 text-emerald-600 shrink-0" />
                <span className="truncate">{bi('Thư viện Giáo án', 'Saved Lesson Library')}</span>
              </span>
              {savedWeeksCount > 0 && (
                <span className="text-[11px] font-extrabold text-emerald-700 tabular-nums shrink-0">
                  {savedWeeksCount}
                </span>
              )}
            </button>
          )}

          {onOpenOerPlatformSearch && (
            <button
              type="button"
              onClick={() => {
                if (isMobile) onCloseMobile();
                onOpenOerPlatformSearch();
              }}
              className="w-full min-h-[36px] px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center gap-2 transition cursor-pointer"
            >
              <Compass className="w-4 h-4 text-blue-600 shrink-0" />
              <span className="truncate">{bi('Tìm nơi up giáo án mở', 'Open PE Repositories')}</span>
            </button>
          )}
        </div>
      )}

      {/* Admin-only Facebook Marketing Hub Trigger (VI mode only) */}
      {lang !== 'en' && isAdminAccount && onOpenAdminMarketing && (
        <div className="pt-2.5 mt-2 border-t border-slate-200/80">
          <button
            type="button"
            onClick={() => {
              if (isMobile) onCloseMobile();
              onOpenAdminMarketing();
            }}
            className="w-full min-h-[38px] px-2.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold flex items-center justify-between gap-2 shadow-2xs transition cursor-pointer"
          >
            <span className="flex items-center gap-2 min-w-0">
              <Megaphone className="w-4 h-4 text-amber-300 shrink-0" />
              <span className="truncate">Truyền thông FB</span>
            </span>
            {pendingMarketingApprovalCount > 0 ? (
              <span className="px-1.5 py-0.5 rounded bg-amber-300 text-amber-950 text-[10px] font-extrabold shrink-0">
                {pendingMarketingApprovalCount}
              </span>
            ) : (
              <span className="text-[10px] font-bold text-amber-300 shrink-0">Admin</span>
            )}
          </button>
        </div>
      )}

      {/* Admin-only Usage Stats (VI mode only) */}
      {lang !== 'en' && isAdminAccount && (isMobile ? isMobileOpen : isDesktopOpen) && (
        <Suspense fallback={null}>
          <AdminUsageStatsWidget
            authUser={authUser}
            authToken={authToken}
            activeTab={activeTab}
          />
        </Suspense>
      )}
    </nav>
  );

  return (
    <>
      {isDesktopOpen ? (
        <>
          {!isDesktopPinned && (
            <div
              className="hidden md:block fixed inset-0 top-[60px] z-30 bg-slate-900/15 backdrop-blur-[1px] no-print"
              onClick={onToggleDesktop}
              aria-hidden="true"
            />
          )}
          <aside
            aria-label={bi('Menu dọc bên trái', 'Left navigation sidebar')}
            className={
              isDesktopPinned
                ? 'hidden md:flex flex-col w-[248px] shrink-0 sticky top-[60px] h-[calc(100dvh-60px)] bg-white/95 backdrop-blur-sm border-r border-slate-200 z-20 no-print'
                : 'hidden md:flex flex-col fixed left-0 top-[60px] bottom-0 w-[260px] bg-white/98 backdrop-blur-md border-r border-slate-200 shadow-2xl z-40 no-print'
            }
          >
            <div className="px-3 py-3 border-b border-slate-200/80 flex items-center justify-between gap-1.5 shrink-0">
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-slate-900 truncate">
                  {bi('Danh Mục Phân Hệ', 'Workspace Modules')}
                </p>
                <p className="text-[11px] text-slate-500 truncate tabular-nums">
                  {activeMeta.step
                    ? `${bi('Bước', 'Step')} ${activeMeta.step} · ${activeMeta.shortLabel}`
                    : activeMeta.shortLabel}
                </p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsDesktopPinned((prev) => !prev)}
                  title={
                    isDesktopPinned
                      ? bi('Bỏ ghim để menu tự ẩn khi bấm ra ngoài', 'Unpin sidebar')
                      : bi('Ghim cố định menu bên trái', 'Pin sidebar open')
                  }
                  aria-label={isDesktopPinned ? bi('Bỏ ghim menu trái', 'Unpin sidebar') : bi('Ghim menu trái', 'Pin sidebar')}
                  aria-pressed={isDesktopPinned}
                  className={`w-7 h-7 rounded-lg border flex items-center justify-center transition cursor-pointer ${
                    isDesktopPinned
                      ? 'bg-blue-600 border-blue-600 text-white'
                      : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Pin className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsDesktopPinned(false);
                    onToggleDesktop();
                  }}
                  title={bi('Thu gọn menu vào sát cạnh trái', 'Collapse sidebar')}
                  aria-label={bi('Ẩn menu bên trái', 'Hide sidebar')}
                  className="w-7 h-7 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 hover:text-slate-900 flex items-center justify-center transition cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
              </div>
            </div>

            {renderNavList(false)}
          </aside>
        </>
      ) : (
        <button
          type="button"
          onClick={onToggleDesktop}
          title={
            activeMeta.step
              ? bi(
                  `Mở menu dọc bên trái (đang ở Bước ${activeMeta.step}: ${activeMeta.shortLabel})`,
                  `Open sidebar (Step ${activeMeta.step}: ${activeMeta.shortLabel})`
                )
              : bi(`Mở menu dọc bên trái (đang ở ${activeMeta.shortLabel})`, `Open sidebar (${activeMeta.shortLabel})`)
          }
          aria-label={bi('Mở menu dọc bên trái', 'Open sidebar')}
          className="hidden md:flex fixed left-0 top-1/2 -translate-y-1/2 z-30 no-print bg-white/95 hover:bg-blue-600 text-slate-700 hover:text-white border border-l-0 border-slate-200 rounded-r-xl shadow-md px-2 py-2.5 flex-col items-center gap-1 opacity-95 hover:opacity-100 transition-colors duration-200 cursor-pointer group"
        >
          <ChevronRight className="w-3.5 h-3.5 text-blue-600 group-hover:text-white shrink-0" />
          <span className="text-[10.5px] font-extrabold tabular-nums leading-none">
            {activeMeta.step ? `${activeMeta.step}/8` : bi('HD', 'INFO')}
          </span>
        </button>
      )}

      {/* Mobile Slide-In Left Vertical Drawer */}
      {isMobileOpen && (
        <div
          className="md:hidden fixed inset-0 z-50 bg-slate-900/50 flex no-print"
          onClick={onCloseMobile}
        >
          <aside
            aria-label={bi('Menu dọc trên điện thoại', 'Mobile navigation sidebar')}
            className="w-[280px] max-w-[85vw] h-full bg-white shadow-2xl flex flex-col overflow-hidden pb-safe"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3.5 border-b border-slate-200 flex items-center justify-between gap-2 shrink-0">
              <div className="min-w-0">
                <p className="text-sm font-extrabold text-slate-900 truncate">
                  {bi('Menu Chức Năng', 'Workspace Menu')}
                </p>
                <p className="text-[11px] text-slate-500 truncate">
                  {bi('Giới thiệu & 8 phân hệ soạn giảng GDTC', 'Overview & 8 PE Lesson Planning Modules')}
                </p>
              </div>
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label={bi('Đóng', 'Close')}
                className="w-9 h-9 rounded-lg bg-slate-100 active:bg-slate-200 text-slate-700 flex items-center justify-center shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {renderNavList(true)}
          </aside>
        </div>
      )}
    </>
  );
});
LeftSidebarNav.displayName = 'LeftSidebarNav';
