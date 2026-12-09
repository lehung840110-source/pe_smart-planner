import React, { useEffect, useState, useMemo, lazy, Suspense } from 'react';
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

const AdminUsageStatsWidget = lazy(() =>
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
  onOpenMobile,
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
  const navTabs = useMemo(() => getWorkspaceNavTabs(imageCount), [imageCount]);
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
    <nav aria-label="Điều hướng các phân hệ chức năng" className="flex-1 overflow-y-auto overscroll-contain px-2.5 py-3 space-y-1">
      {onChangeEducationLevel && (
        <div className="pb-2.5 mb-2 border-b border-slate-200/80 space-y-1">
          <p className="px-2 pb-0.5 text-[11px] font-bold text-slate-500">
            Truy cập nhanh 3 cấp học
          </p>
          <button
            type="button"
            onClick={() => {
              onChangeEducationLevel('primary');
              if (isMobile) onCloseMobile();
            }}
            className={`w-full min-h-[38px] px-3 py-1.5 rounded-xl text-left text-xs font-extrabold flex items-center gap-2 transition cursor-pointer ${
              educationLevel === 'primary'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-slate-50 hover:bg-blue-50 text-slate-800 border border-slate-200'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Tiểu học (Lớp 1–5 · CV 2345)</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onChangeEducationLevel('thcs');
              if (isMobile) onCloseMobile();
              else if (!isDesktopPinned && isDesktopOpen) onToggleDesktop();
            }}
            className={`w-full min-h-[38px] px-3 py-1.5 rounded-xl text-left text-xs font-extrabold flex items-center gap-2 transition cursor-pointer ${
              educationLevel === 'thcs'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-indigo-50/80 hover:bg-indigo-100 text-indigo-900 border border-indigo-200'
            }`}
          >
            <GraduationCap className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">THCS (Lớp 6–9 · CV 5512)</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onChangeEducationLevel('thpt');
              if (isMobile) onCloseMobile();
              else if (!isDesktopPinned && isDesktopOpen) onToggleDesktop();
            }}
            className={`w-full min-h-[38px] px-3 py-1.5 rounded-xl text-left text-xs font-extrabold flex items-center gap-2 transition cursor-pointer ${
              educationLevel === 'thpt'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-emerald-50/80 hover:bg-emerald-100 text-emerald-900 border border-emerald-200'
            }`}
          >
            <Award className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">THPT (Lớp 10–12 · CV 5512)</span>
          </button>
        </div>
      )}

      {navTabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = activeTab === tab.id;
        const showLock = isGuest && tab.memberOnly;
        const hasStepNumber = Boolean(tab.step && tab.step.trim());
        return (
          <React.Fragment key={tab.id}>
            <button
              type="button"
              onClick={() => (isMobile ? handleMobileTabClick(tab.id) : handleDesktopTabClick(tab.id))}
              title={tab.fullTitle}
              className={`w-full min-h-[42px] px-3 py-2 rounded-xl text-left text-[13px] font-bold flex items-center gap-2.5 transition-colors cursor-pointer ${
                isActive
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-700 hover:text-blue-800 hover:bg-[var(--season-surface-soft)]'
              }`}
            >
              {hasStepNumber ? (
                <>
                  <span
                    className={`inline-flex items-center justify-center w-5 h-5 rounded-md text-[11px] font-extrabold tabular-nums shrink-0 ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-slate-100 text-blue-700'
                    }`}
                  >
                    {tab.step}
                  </span>
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-blue-600/85'}`} />
                </>
              ) : (
                <span
                  className={`inline-flex items-center justify-center w-6 h-6 rounded-lg shrink-0 ${
                    isActive
                      ? 'bg-white/20 text-white'
                      : 'bg-blue-50 text-blue-700 border border-blue-200/70'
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
                    title="Học Liệu GDTC · Sinh Ảnh HD, Video Thị Phạm AI & Lịch Sử Học Liệu Số"
                    className={`w-full min-h-[42px] px-3 py-2 rounded-xl text-left text-[13px] font-bold flex items-center gap-2.5 transition-colors cursor-pointer ${
                      isHocLieuGdtcOpen
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'bg-indigo-50/70 text-indigo-950 hover:bg-indigo-100/90 border border-indigo-200/80'
                    }`}
                  >
                    <span
                      className={`inline-flex items-center justify-center w-6 h-6 rounded-lg shrink-0 ${
                        isHocLieuGdtcOpen
                          ? 'bg-white/20 text-amber-300'
                          : 'bg-indigo-600 text-amber-300 shadow-2xs'
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                    </span>
                    <span className="truncate flex-1">Học Liệu GDTC</span>
                    <span
                      className={`px-1.5 py-0.5 rounded-md text-[10px] font-extrabold shrink-0 ${
                        isHocLieuGdtcOpen
                          ? 'bg-white/20 text-white'
                          : 'bg-white text-indigo-700 border border-indigo-200'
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

      {/* Auth Actions right below 8. Góp Ý */}
      {(onOpenAuth || onOpenAuthMode) && (
        <div className="pt-2.5 mt-2 border-t border-slate-200/80 space-y-1.5">
          {authUser ? (
            <button
              type="button"
              onClick={() => {
                if (isMobile) onCloseMobile();
                onOpenAuth?.();
              }}
              className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-blue-200 bg-blue-50/80 hover:bg-blue-100/80 text-blue-950 text-xs font-bold flex items-center justify-between gap-2 transition cursor-pointer"
              title={`Tài khoản: ${authUser.fullName}`}
            >
              <span className="flex items-center gap-2 min-w-0">
                <UserCheck className="w-4 h-4 text-blue-600 shrink-0" />
                <span className="truncate">{authUser.fullName}</span>
              </span>
              <span className="text-[10.5px] font-bold px-1.5 py-0.5 rounded bg-white text-blue-700 border border-blue-200 shrink-0">
                Tài khoản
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
                className="min-h-[40px] px-2.5 py-2 rounded-xl border-2 border-blue-600 bg-white hover:bg-blue-50 text-blue-700 text-xs font-bold flex items-center justify-center gap-1.5 transition whitespace-nowrap cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5 shrink-0" />
                <span>Đăng nhập</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (isMobile) onCloseMobile();
                  if (onOpenAuthMode) onOpenAuthMode('register');
                  else onOpenAuth?.();
                }}
                className="min-h-[40px] px-2.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs transition whitespace-nowrap cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5 shrink-0" />
                <span>Đăng ký</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Quick Footer Actions (Thư viện Giáo án & Tìm nơi up giáo án mở) */}
      {(onOpenWeeklyLibrary || onOpenOerPlatformSearch) && (
        <div className="pt-2.5 mt-2 border-t border-slate-200/80 space-y-1.5">
          {onOpenWeeklyLibrary && (
            <button
              type="button"
              onClick={() => {
                if (isMobile) onCloseMobile();
                onOpenWeeklyLibrary();
              }}
              className="w-full min-h-[38px] px-3 py-1.5 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 text-xs font-bold flex items-center justify-between gap-2 transition cursor-pointer"
            >
              <span className="flex items-center gap-2 min-w-0">
                <FolderArchive className="w-4 h-4 text-emerald-600 shrink-0" />
                <span className="truncate">Thư viện Giáo án</span>
              </span>
              {savedWeeksCount > 0 && (
                <span className="px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-extrabold tabular-nums shrink-0">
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
              className="w-full min-h-[38px] px-3 py-1.5 rounded-xl border border-blue-200 bg-white hover:bg-blue-50 text-blue-900 text-xs font-bold flex items-center gap-2 transition cursor-pointer"
            >
              <Compass className="w-4 h-4 text-blue-600 shrink-0" />
              <span className="truncate">Tìm nơi up giáo án mở</span>
            </button>
          )}
        </div>
      )}

      {/* Admin-only Facebook Marketing Hub Trigger */}
      {isAdminAccount && onOpenAdminMarketing && (
        <div className="pt-2.5 mt-2 border-t border-slate-200/80">
          <button
            type="button"
            onClick={() => {
              if (isMobile) onCloseMobile();
              onOpenAdminMarketing();
            }}
            className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-extrabold flex items-center justify-between gap-2 shadow-xs transition cursor-pointer"
          >
            <span className="flex items-center gap-2 min-w-0">
              <Megaphone className="w-4 h-4 text-amber-300 shrink-0" />
              <span className="truncate">Truyền thông FB</span>
            </span>
            {pendingMarketingApprovalCount > 0 ? (
              <span className="px-1.5 py-0.5 rounded bg-amber-300 text-amber-950 text-[10px] font-extrabold shrink-0">
                {pendingMarketingApprovalCount} chờ duyệt
              </span>
            ) : (
              <span className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 text-[9.5px] font-extrabold uppercase shrink-0">
                Admin
              </span>
            )}
          </button>
        </div>
      )}

      {/* Admin-only Usage Stats & Active Accounts (lazy-loaded only when Admin opens drawer) */}
      {isAdminAccount && (isMobile ? isMobileOpen : isDesktopOpen) && (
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
      {/* Desktop Left Vertical Sidebar (Auto-hidden by default; slide-over overlay unless explicitly pinned) */}
      {isDesktopOpen ? (
        <>
          {!isDesktopPinned && (
            <div
              className="hidden md:block fixed inset-0 top-[64px] z-30 bg-slate-900/15 backdrop-blur-[1px] no-print"
              onClick={onToggleDesktop}
              aria-hidden="true"
            />
          )}
          <aside
            aria-label="Menu dọc bên trái"
            className={
              isDesktopPinned
                ? 'hidden md:flex flex-col w-[248px] shrink-0 sticky top-[64px] h-[calc(100dvh-64px)] bg-white/95 backdrop-blur-sm border-r border-[var(--season-border)] z-20 no-print'
                : 'hidden md:flex flex-col fixed left-0 top-[64px] bottom-0 w-[260px] bg-white/98 backdrop-blur-md border-r border-[var(--season-border-strong)] shadow-2xl z-40 no-print'
            }
          >
            <div className="px-3 py-3 border-b border-[var(--season-border)] flex items-center justify-between gap-1.5 shrink-0">
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-slate-900 truncate">Danh Mục Phân Hệ</p>
                <p className="text-[11px] text-slate-500 truncate tabular-nums">
                  {activeMeta.step ? `Bước ${activeMeta.step} · ${activeMeta.shortLabel}` : activeMeta.shortLabel}
                </p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsDesktopPinned((prev) => !prev)}
                  title={isDesktopPinned ? 'Bỏ ghim để menu tự ẩn khi bấm ra ngoài' : 'Ghim cố định menu bên trái'}
                  aria-label={isDesktopPinned ? 'Bỏ ghim menu trái' : 'Ghim menu trái'}
                  aria-pressed={isDesktopPinned}
                  className={`w-7 h-7 rounded-lg border flex items-center justify-center transition cursor-pointer ${
                    isDesktopPinned
                      ? 'bg-blue-600 border-blue-600 text-white'
                      : 'bg-white border-[var(--season-border)] text-slate-500 hover:bg-blue-50 hover:text-blue-700'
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
                  title="Thu gọn menu vào sát cạnh trái"
                  aria-label="Ẩn menu bên trái"
                  className="w-7 h-7 rounded-lg border border-[var(--season-border)] bg-white hover:bg-blue-50 text-slate-700 hover:text-blue-700 flex items-center justify-center transition cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
              </div>
            </div>

            {renderNavList(false)}
          </aside>
        </>
      ) : (
        /* Fully Visible Left-Edge Tab (never sliced or clipped off-screen) */
        <button
          type="button"
          onClick={onToggleDesktop}
          title={
            activeMeta.step
              ? `Mở menu dọc bên trái (đang ở Bước ${activeMeta.step}: ${activeMeta.shortLabel})`
              : `Mở menu dọc bên trái (đang ở ${activeMeta.shortLabel})`
          }
          aria-label="Mở menu dọc bên trái"
          className="hidden md:flex fixed left-0 top-1/2 -translate-y-1/2 z-30 no-print bg-white/95 hover:bg-blue-600 text-slate-700 hover:text-white border border-l-0 border-[var(--season-border-strong)] rounded-r-xl shadow-md px-2 py-2.5 flex-col items-center gap-1 opacity-95 hover:opacity-100 transition-colors duration-200 cursor-pointer group"
        >
          <ChevronRight className="w-3.5 h-3.5 text-blue-600 group-hover:text-white shrink-0" />
          <span className="text-[10.5px] font-extrabold tabular-nums leading-none">
            {activeMeta.step ? `${activeMeta.step}/8` : 'HD'}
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
            aria-label="Menu dọc trên điện thoại"
            className="w-[280px] max-w-[85vw] h-full bg-white shadow-2xl flex flex-col overflow-hidden pb-safe"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3.5 border-b border-[var(--season-border)] flex items-center justify-between gap-2 shrink-0">
              <div className="min-w-0">
                <p className="text-sm font-extrabold text-slate-900 truncate">Menu Chức Năng</p>
                <p className="text-[11px] text-slate-500 truncate">Giới thiệu &amp; 8 phân hệ soạn giảng GDTC</p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={onCloseMobile}
                  aria-label="Đóng menu dọc"
                  className="w-9 h-9 rounded-xl border border-slate-200 bg-slate-50 active:bg-slate-200 text-slate-700 flex items-center justify-center"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onCloseMobile}
                  aria-label="Đóng"
                  className="w-9 h-9 rounded-xl bg-slate-100 active:bg-slate-200 text-slate-700 flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {renderNavList(true)}
          </aside>
        </div>
      )}
    </>
  );
});
LeftSidebarNav.displayName = 'LeftSidebarNav';
