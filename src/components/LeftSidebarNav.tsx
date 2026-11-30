import React, { useEffect } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Lock,
  Check,
  FolderArchive,
  Compass,
  LogIn,
  UserPlus,
  UserCheck,
  X
} from 'lucide-react';
import { getWorkspaceNavTabs } from '../data/navTabs';
import type { AuthUser } from '../contexts/AuthContext';
import { AdminUsageStatsWidget } from './AdminUsageStatsWidget';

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
  savedWeeksCount?: number;
}

export const LeftSidebarNav: React.FC<LeftSidebarNavProps> = ({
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
  savedWeeksCount = 0
}) => {
  const navTabs = getWorkspaceNavTabs(imageCount);
  const activeMeta = navTabs.find((t) => t.id === activeTab) || navTabs[4];

  useEffect(() => {
    if (!isMobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseMobile();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isMobileOpen, onCloseMobile]);

  const handleMobileTabClick = (tabId: string) => {
    onSelectTab(tabId);
    onCloseMobile();
  };

  const renderNavList = (isMobile: boolean) => (
    <nav aria-label="Điều hướng 9 phân hệ chức năng" className="flex-1 overflow-y-auto px-2.5 py-3 space-y-1">
      {navTabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = activeTab === tab.id;
        const showLock = isGuest && tab.memberOnly;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => (isMobile ? handleMobileTabClick(tab.id) : onSelectTab(tab.id))}
            title={tab.fullTitle}
            className={`w-full min-h-[42px] px-3 py-2 rounded-xl text-left text-[13px] font-bold flex items-center gap-2.5 transition-colors cursor-pointer ${
              isActive
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-700 hover:text-blue-800 hover:bg-[var(--season-surface-soft)]'
            }`}
          >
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
            <span className="truncate flex-1">{tab.label}</span>
            {tab.id === 'tab-template-lab' && activeLayoutBlueprintName && (
              <Check className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-white' : 'text-emerald-600'}`} />
            )}
            {showLock && (
              <Lock className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-amber-200' : 'text-amber-600'}`} />
            )}
          </button>
        );
      })}

      {/* Auth Actions right below 9. Góp Ý */}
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

      {/* Admin-only Usage Stats & Active Accounts (below Thư viện Giáo án & Đăng nhập) */}
      <AdminUsageStatsWidget
        authUser={authUser}
        authToken={authToken}
        activeTab={activeTab}
      />
    </nav>
  );

  return (
    <>
      {/* Desktop Left Vertical Sidebar (Option 2: completely hidden when closed, leaving only arrow toggle) */}
      {isDesktopOpen ? (
        <aside
          aria-label="Menu dọc bên trái"
          className="hidden md:flex flex-col w-[248px] shrink-0 sticky top-[72px] h-[calc(100dvh-72px)] bg-white/95 backdrop-blur-sm border-r border-[var(--season-border)] z-20 no-print"
        >
          <div className="px-3.5 py-3 border-b border-[var(--season-border)] flex items-center justify-between gap-2 shrink-0">
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-slate-900 truncate">Danh Mục 9 Phân Hệ</p>
              <p className="text-[11px] text-slate-500 truncate tabular-nums">
                Đang chọn: Bước {activeMeta.step} · {activeMeta.shortLabel}
              </p>
            </div>
            <button
              type="button"
              onClick={onToggleDesktop}
              title="Ẩn hoàn toàn menu bên trái để mở rộng trang giáo án"
              aria-label="Ẩn menu bên trái"
              className="w-8 h-8 rounded-lg border border-[var(--season-border)] bg-white hover:bg-blue-50 text-slate-700 hover:text-blue-700 flex items-center justify-center shrink-0 transition cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>

          {renderNavList(false)}
        </aside>
      ) : (
        /* Option 2 Collapsed State: Completely hidden sidebar + sleek edge arrow button to reopen */
        <button
          type="button"
          onClick={onToggleDesktop}
          title={`Mở menu dọc bên trái (đang ở Bước ${activeMeta.step}: ${activeMeta.shortLabel})`}
          aria-label="Mở menu dọc bên trái"
          className="hidden md:flex fixed left-0 top-[104px] z-30 no-print bg-white/95 hover:bg-blue-600 text-slate-700 hover:text-white border border-l-0 border-[var(--season-border-strong)] rounded-r-xl shadow-md px-1.5 py-3 flex-col items-center gap-1 transition-colors cursor-pointer group"
        >
          <ChevronRight className="w-4 h-4 text-blue-600 group-hover:text-white shrink-0" />
          <span className="text-[10px] font-extrabold tabular-nums leading-none">
            {activeMeta.step}/9
          </span>
        </button>
      )}

      {/* Mobile Left Edge Arrow Handle when drawer is closed */}
      {!isMobileOpen && (
        <button
          type="button"
          onClick={onOpenMobile}
          title="Mở menu dọc bên trái (9 phân hệ)"
          aria-label="Mở menu dọc bên trái"
          className="md:hidden fixed left-0 top-[76px] z-30 no-print bg-white/95 active:bg-blue-600 text-slate-800 active:text-white border border-l-0 border-[var(--season-border-strong)] rounded-r-xl shadow-md px-1.5 py-2.5 flex items-center gap-0.5"
        >
          <ChevronRight className="w-4 h-4 text-blue-600 shrink-0" />
          <span className="text-[10px] font-extrabold tabular-nums">{activeMeta.step}</span>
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
                <p className="text-[11px] text-slate-500 truncate">9 bước soạn &amp; xuất giáo án GDTC</p>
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
};
