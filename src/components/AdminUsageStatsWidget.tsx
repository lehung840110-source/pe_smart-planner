import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  Activity,
  Users,
  Eye,
  CalendarDays,
  UserCheck,
  RefreshCw,
  Smartphone,
  Monitor,
  ChevronRight,
  X,
  WifiOff,
  ShieldCheck,
  Clock,
  Search
} from 'lucide-react';
import type { AuthUser } from '../contexts/AuthContext';
import {
  AdminUsageStats,
  UsageAccountSnapshot,
  TAB_DISPLAY_LABELS,
  fetchAdminUsageStats,
  formatRelativeTimeVi,
  formatLoginDateTimeVi,
  getVietnamDayKey,
  isAdminUser
} from '../services/usageStatsService';

interface AdminUsageStatsWidgetProps {
  authUser: AuthUser | null;
  authToken?: string | null;
  activeTab: string;
}

export const AdminUsageStatsWidget: React.FC<AdminUsageStatsWidgetProps> = ({
  authUser,
  authToken,
  activeTab
}) => {
  const isAdmin = isAdminUser(authUser);
  const [stats, setStats] = useState<AdminUsageStats | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [modalFilter, setModalFilter] = useState<'all' | 'online' | 'today'>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const loadStats = useCallback(async () => {
    if (!isAdmin) return;
    setIsLoading(true);
    try {
      const result = await fetchAdminUsageStats({
        token: authToken,
        authUser,
        activeTab
      });
      if (result) {
        setStats(result);
      }
    } finally {
      setIsLoading(false);
    }
  }, [isAdmin, authToken, authUser, activeTab]);

  useEffect(() => {
    if (!isAdmin) {
      setStats(null);
      return;
    }
    loadStats();

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible' && navigator.onLine !== false) {
        loadStats();
      }
    }, 45_000);

    const handleOnline = () => {
      loadStats();
    };
    window.addEventListener('online', handleOnline);
    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('online', handleOnline);
    };
  }, [isAdmin, loadStats]);

  useEffect(() => {
    if (!isModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsModalOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isModalOpen]);

  const modalAccounts = useMemo<UsageAccountSnapshot[]>(() => {
    if (!stats) return [];
    const todayKey = getVietnamDayKey(stats.serverTime);
    let base: UsageAccountSnapshot[];
    if (modalFilter === 'online') {
      base = stats.activeAccounts;
    } else if (modalFilter === 'today') {
      base = stats.recentAccounts.filter(
        (a) => a.isOnline || (a.lastSeenAt > 0 && getVietnamDayKey(a.lastSeenAt) === todayKey)
      );
    } else {
      base = stats.recentAccounts;
    }
    const q = searchQuery.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (a) =>
        a.fullName.toLowerCase().includes(q) ||
        a.email.toLowerCase().includes(q) ||
        (a.schoolName || '').toLowerCase().includes(q)
    );
  }, [stats, modalFilter, searchQuery]);

  if (!isAdmin) return null;

  // Show all logged-in accounts (online first, followed by recently logged-in)
  const previewAccounts: UsageAccountSnapshot[] = stats ? stats.recentAccounts.slice(0, 4) : [];
  const isOfflineOrLocal = stats?.source === 'offline-cache' || stats?.source === 'local';
  const series7 = stats?.last7DaysSeries || [];
  const maxDayVisits = Math.max(1, ...series7.map((d) => d.visits));

  return (
    <>
      <div className="mt-2 rounded-xl border border-indigo-200/90 bg-gradient-to-b from-indigo-50/80 to-white p-2.5 space-y-2 shadow-2xs">
        {/* Card Header */}
        <div className="flex items-center justify-between gap-1.5">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="w-5 h-5 rounded-md bg-indigo-600 text-white flex items-center justify-center shrink-0">
              <Activity className="w-3 h-3" />
            </span>
            <span className="text-[11px] font-extrabold text-indigo-950 truncate">
              Thống kê truy cập
            </span>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {isOfflineOrLocal && (
              <span
                title={
                  stats?.source === 'offline-cache'
                    ? 'Đang xem dữ liệu lưu tạm khi ngoại tuyến'
                    : 'Đang đếm trên thiết bị này'
                }
                className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[9.5px] font-bold"
              >
                <WifiOff className="w-2.5 h-2.5" />
                <span>Offline</span>
              </span>
            )}
            <button
              type="button"
              onClick={loadStats}
              disabled={isLoading}
              title="Làm mới thống kê truy cập"
              aria-label="Làm mới thống kê truy cập"
              className="w-6 h-6 rounded-lg border border-indigo-200 bg-white hover:bg-indigo-50 text-indigo-700 flex items-center justify-center transition cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3 h-3 ${isLoading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* 2x2 Compact Metrics Grid: Trong ngày · 7 ngày · TK đã đăng nhập · Đang dùng */}
        <div className="grid grid-cols-2 gap-1.5">
          <div className="rounded-lg bg-white border border-slate-200/80 px-2 py-1.5">
            <div className="flex items-center gap-1 text-[9.5px] font-bold text-slate-500">
              <Eye className="w-3 h-3 text-blue-600 shrink-0" />
              <span className="truncate">Trong ngày</span>
            </div>
            <p className="text-sm font-extrabold text-blue-700 tabular-nums leading-tight mt-0.5">
              {stats ? stats.todayVisits.toLocaleString('vi-VN') : '—'}
            </p>
            <p className="text-[9px] font-semibold text-slate-500 tabular-nums truncate">
              Tổng: {stats ? stats.totalVisits.toLocaleString('vi-VN') : 0}
            </p>
          </div>

          <div className="rounded-lg bg-white border border-slate-200/80 px-2 py-1.5">
            <div className="flex items-center gap-1 text-[9.5px] font-bold text-slate-500">
              <CalendarDays className="w-3 h-3 text-indigo-600 shrink-0" />
              <span className="truncate">7 ngày qua</span>
            </div>
            <p className="text-sm font-extrabold text-indigo-700 tabular-nums leading-tight mt-0.5">
              {stats ? stats.last7DaysVisits.toLocaleString('vi-VN') : '—'}
            </p>
            <p className="text-[9px] font-semibold text-slate-500 tabular-nums truncate">
              {stats ? stats.uniqueDevices : 0} thiết bị
            </p>
          </div>

          <div className="rounded-lg bg-white border border-slate-200/80 px-2 py-1.5">
            <div className="flex items-center gap-1 text-[9.5px] font-bold text-slate-500">
              <UserCheck className="w-3 h-3 text-violet-600 shrink-0" />
              <span className="truncate">Đã đăng nhập</span>
            </div>
            <p className="text-sm font-extrabold text-slate-900 tabular-nums leading-tight mt-0.5">
              {stats ? stats.totalLoggedInAccounts.toLocaleString('vi-VN') : '—'}
            </p>
            <p className="text-[9px] font-semibold text-violet-700 tabular-nums truncate">
              7 ngày: {stats ? stats.loggedIn7DaysCount : 0} TK
            </p>
          </div>

          <div className="rounded-lg bg-white border border-slate-200/80 px-2 py-1.5">
            <div className="flex items-center gap-1 text-[9.5px] font-bold text-slate-500">
              <Users className="w-3 h-3 text-emerald-600 shrink-0" />
              <span className="truncate">Đang dùng</span>
            </div>
            <div className="flex items-center gap-1 mt-0.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
              <p className="text-sm font-extrabold text-emerald-700 tabular-nums leading-tight">
                {stats ? stats.onlineAccountsCount : '—'}
              </p>
              {stats && stats.onlineGuestsCount > 0 && (
                <span className="text-[9px] font-bold text-slate-500 tabular-nums truncate">
                  +{stats.onlineGuestsCount} khách
                </span>
              )}
            </div>
            <p className="text-[9px] font-semibold text-emerald-700 tabular-nums truncate">
              Hôm nay: {stats ? stats.loggedInTodayCount : 0} TK
            </p>
          </div>
        </div>

        {/* Mini 7-day spark bar strip */}
        {series7.length === 7 && (
          <div className="rounded-lg bg-white border border-slate-200/75 px-2 py-1.5">
            <div className="flex items-center justify-between text-[9.5px] font-bold text-slate-500 mb-1">
              <span>Lượt truy cập 7 ngày gần nhất</span>
              <span className="text-indigo-700 tabular-nums">{stats?.last7DaysVisits || 0} lượt</span>
            </div>
            <div className="grid grid-cols-7 gap-1 items-end h-8">
              {series7.map((pt, idx) => {
                const isToday = idx === series7.length - 1;
                const heightPct = pt.visits > 0 ? Math.max(20, Math.round((pt.visits / maxDayVisits) * 100)) : 8;
                return (
                  <div
                    key={pt.dateKey}
                    title={`${pt.label}: ${pt.visits} lượt truy cập`}
                    className="flex flex-col items-center justify-end h-full gap-0.5"
                  >
                    <div className="w-full flex-1 flex items-end">
                      <div
                        className={`w-full rounded-t-xs ${
                          isToday
                            ? 'bg-blue-600'
                            : pt.visits > 0
                            ? 'bg-indigo-300'
                            : 'bg-slate-100'
                        }`}
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                    <span
                      className={`text-[8px] leading-none tabular-nums ${
                        isToday ? 'font-extrabold text-blue-700' : 'text-slate-400'
                      }`}
                    >
                      {pt.label.split('/')[0]}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Compact list of logged-in accounts (online first, then recent logins) */}
        <div className="space-y-1">
          <p className="text-[10px] font-bold text-slate-500 flex items-center justify-between">
            <span>Tài khoản đã đăng nhập</span>
            <span className="text-[9.5px] text-indigo-700 font-bold tabular-nums">
              {stats ? `${stats.totalLoggedInAccounts} TK` : ''}
            </span>
          </p>

          {previewAccounts.length > 0 ? (
            <div className="space-y-1">
              {previewAccounts.map((acc) => (
                <div
                  key={acc.email}
                  className="flex items-center justify-between gap-1.5 px-2 py-1 rounded-lg bg-white border border-slate-100"
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                        acc.isOnline ? 'bg-emerald-500' : 'bg-slate-300'
                      }`}
                    />
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold text-slate-800 truncate leading-tight">
                        {acc.fullName}
                      </p>
                      <p className="text-[9.5px] text-slate-500 truncate leading-tight">
                        {acc.email}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`text-[9.5px] font-semibold shrink-0 tabular-nums ${
                      acc.isOnline ? 'text-emerald-700' : 'text-slate-500'
                    }`}
                  >
                    {acc.isOnline ? 'Online' : formatRelativeTimeVi(acc.lastSeenAt, stats?.serverTime)}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-[10.5px] text-slate-500 italic px-1 py-0.5">
              {isLoading ? 'Đang tải danh sách...' : 'Chưa có tài khoản nào đăng nhập.'}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            setModalFilter('all');
            setSearchQuery('');
            setIsModalOpen(true);
            loadStats();
          }}
          className="w-full min-h-[32px] px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold flex items-center justify-between gap-1 transition cursor-pointer"
        >
          <span className="truncate">
            Xem tất cả ({stats?.totalLoggedInAccounts || 0} tài khoản)
          </span>
          <ChevronRight className="w-3.5 h-3.5 shrink-0" />
        </button>
      </div>

      {/* Full Detail Modal (rendered via Portal to avoid sidebar clipping) */}
      {isModalOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[70] bg-slate-900/55 flex items-center justify-center p-3 sm:p-4 no-print"
            onClick={() => setIsModalOpen(false)}
          >
            <div
              className="w-full max-w-2xl max-h-[88vh] bg-white rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className="px-4 py-3.5 border-b border-slate-200 bg-gradient-to-r from-indigo-600 to-blue-600 text-white flex items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-5 h-5 text-white" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm sm:text-base font-extrabold truncate">
                      Thống Kê Truy Cập &amp; Tài Khoản Đã Đăng Nhập
                    </h3>
                    <p className="text-[11px] text-indigo-100 truncate">
                      Tổng cộng {stats ? stats.totalVisits.toLocaleString('vi-VN') : 0} lượt ·{' '}
                      {stats ? stats.uniqueDevices : 0} thiết bị · Quản trị ({authUser?.email})
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={loadStats}
                    disabled={isLoading}
                    className="min-h-[34px] px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-bold flex items-center gap-1 transition cursor-pointer disabled:opacity-60"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
                    <span className="hidden sm:inline">Cập nhật</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    aria-label="Đóng"
                    className="w-8 h-8 rounded-lg bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Offline notice if applicable */}
              {isOfflineOrLocal && (
                <div className="px-4 py-2 bg-amber-50 border-b border-amber-200 text-amber-900 text-xs font-medium flex items-center gap-2 shrink-0">
                  <WifiOff className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>
                    {stats?.source === 'offline-cache'
                      ? 'Đang ở chế độ ngoại tuyến — hiển thị số liệu gần nhất đã lưu. Khi có mạng trở lại dữ liệu sẽ tự đồng bộ.'
                      : 'Ứng dụng đang chạy ngoại tuyến trên thiết bị này — hiển thị thống kê cục bộ.'}
                  </span>
                </div>
              )}

              {/* KPI Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-3.5 bg-slate-50 border-b border-slate-200 shrink-0">
                <div className="rounded-xl bg-white border border-slate-200 p-2.5">
                  <p className="text-[11px] font-bold text-slate-500">Trong ngày hôm nay</p>
                  <p className="text-lg font-extrabold text-blue-700 tabular-nums mt-0.5">
                    {stats ? stats.todayVisits.toLocaleString('vi-VN') : 0}
                  </p>
                  <p className="text-[10px] text-slate-500 tabular-nums">
                    Tổng tích lũy: {stats ? stats.totalVisits.toLocaleString('vi-VN') : 0}
                  </p>
                </div>
                <div className="rounded-xl bg-white border border-slate-200 p-2.5">
                  <p className="text-[11px] font-bold text-slate-500">7 ngày gần nhất</p>
                  <p className="text-lg font-extrabold text-indigo-700 tabular-nums mt-0.5">
                    {stats ? stats.last7DaysVisits.toLocaleString('vi-VN') : 0}
                  </p>
                  <p className="text-[10px] text-slate-500 tabular-nums">
                    {stats ? stats.loggedIn7DaysCount : 0} TK hoạt động
                  </p>
                </div>
                <div className="rounded-xl bg-white border border-slate-200 p-2.5">
                  <p className="text-[11px] font-bold text-slate-500">TK đã đăng nhập</p>
                  <p className="text-lg font-extrabold text-violet-700 tabular-nums mt-0.5">
                    {stats ? stats.totalLoggedInAccounts.toLocaleString('vi-VN') : 0}
                  </p>
                  <p className="text-[10px] text-slate-500 tabular-nums">
                    Hôm nay: {stats ? stats.loggedInTodayCount : 0} TK
                  </p>
                </div>
                <div className="rounded-xl bg-white border border-slate-200 p-2.5">
                  <p className="text-[11px] font-bold text-slate-500">Đang trực tuyến</p>
                  <p className="text-lg font-extrabold text-emerald-600 tabular-nums mt-0.5">
                    {stats ? stats.onlineAccountsCount : 0}
                    {stats && stats.onlineGuestsCount > 0 && (
                      <span className="text-xs font-bold text-slate-500 ml-1">
                        (+{stats.onlineGuestsCount} khách)
                      </span>
                    )}
                  </p>
                  <p className="text-[10px] text-emerald-700 font-semibold">Trong 5 phút qua</p>
                </div>
              </div>

              {/* 7-Day Daily Visits Bar Chart */}
              {series7.length === 7 && (
                <div className="px-4 py-3 bg-white border-b border-slate-200 shrink-0">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
                      <CalendarDays className="w-3.5 h-3.5 text-indigo-600" />
                      <span>Chi tiết lượt truy cập 7 ngày gần nhất</span>
                    </span>
                    <span className="text-[11px] font-bold text-indigo-700 tabular-nums">
                      Tổng 7 ngày: {stats?.last7DaysVisits.toLocaleString('vi-VN') || 0} lượt
                    </span>
                  </div>
                  <div className="grid grid-cols-7 gap-2 items-end h-20 pt-3">
                    {series7.map((pt, idx) => {
                      const isToday = idx === series7.length - 1;
                      const heightPct =
                        pt.visits > 0 ? Math.max(16, Math.round((pt.visits / maxDayVisits) * 100)) : 6;
                      return (
                        <div key={pt.dateKey} className="flex flex-col items-center justify-end h-full gap-1">
                          <span
                            className={`text-[10px] tabular-nums leading-none ${
                              isToday ? 'font-extrabold text-blue-700' : 'font-semibold text-slate-600'
                            }`}
                          >
                            {pt.visits}
                          </span>
                          <div className="w-full max-w-[36px] flex-1 flex items-end">
                            <div
                              className={`w-full rounded-t-md transition-all ${
                                isToday
                                  ? 'bg-blue-600'
                                  : pt.visits > 0
                                  ? 'bg-indigo-300'
                                  : 'bg-slate-100'
                              }`}
                              style={{ height: `${heightPct}%` }}
                            />
                          </div>
                          <span
                            className={`text-[10px] tabular-nums leading-none ${
                              isToday ? 'font-extrabold text-blue-700' : 'text-slate-500'
                            }`}
                          >
                            {isToday ? 'Hôm nay' : pt.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Filter Tabs + Search */}
              <div className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 shrink-0 bg-slate-50/50">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setModalFilter('all')}
                    className={`min-h-[32px] px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                      modalFilter === 'all'
                        ? 'bg-indigo-600 text-white'
                        : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    Đã đăng nhập ({stats?.totalLoggedInAccounts || 0})
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalFilter('online')}
                    className={`min-h-[32px] px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                      modalFilter === 'online'
                        ? 'bg-emerald-600 text-white'
                        : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    Đang dùng ({stats?.onlineAccountsCount || 0})
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalFilter('today')}
                    className={`min-h-[32px] px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                      modalFilter === 'today'
                        ? 'bg-blue-600 text-white'
                        : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    Hôm nay ({stats?.loggedInTodayCount || 0})
                  </button>
                </div>

                {(stats?.totalLoggedInAccounts || 0) > 4 && (
                  <div className="relative flex-1 min-w-[160px] max-w-[230px]">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Tìm tên, email, trường..."
                      className="w-full h-8 pl-8 pr-2.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-800 focus:outline-none focus:border-indigo-400"
                    />
                  </div>
                )}
              </div>

              {/* Accounts List */}
              <div className="flex-1 overflow-y-auto p-3.5 space-y-2">
                {modalAccounts.length === 0 ? (
                  <div className="py-10 text-center text-slate-500 text-sm">
                    {searchQuery.trim()
                      ? 'Không tìm thấy tài khoản nào khớp từ khóa.'
                      : modalFilter === 'online'
                      ? 'Hiện chưa có tài khoản nào đang mở ứng dụng trong 5 phút gần đây.'
                      : modalFilter === 'today'
                      ? 'Chưa có tài khoản nào đăng nhập trong ngày hôm nay.'
                      : 'Chưa ghi nhận tài khoản nào đăng nhập.'}
                  </div>
                ) : (
                  modalAccounts.map((acc) => {
                    const tabLabel = TAB_DISPLAY_LABELS[acc.activeTab] || '';
                    return (
                      <div
                        key={acc.email}
                        className="rounded-xl border border-slate-200 bg-white p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span
                              className={`w-2 h-2 rounded-full shrink-0 ${
                                acc.isOnline ? 'bg-emerald-500' : 'bg-slate-300'
                              }`}
                            />
                            <span className="text-sm font-extrabold text-slate-900 truncate">
                              {acc.fullName}
                            </span>
                            {acc.role === 'admin' && (
                              <span className="px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-800 text-[10px] font-bold">
                                Quản trị
                              </span>
                            )}
                            {acc.isOnline && (
                              <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                                Đang trực tuyến
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-600 truncate">{acc.email}</p>
                          {acc.schoolName && (
                            <p className="text-[11px] text-slate-500 truncate">{acc.schoolName}</p>
                          )}
                        </div>

                        <div className="flex sm:flex-col items-center sm:items-end justify-between gap-1 text-[11px] text-slate-600 shrink-0 pt-1 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                          <div className="flex items-center gap-1.5">
                            {acc.deviceType === 'mobile' ? (
                              <Smartphone className="w-3.5 h-3.5 text-blue-600" />
                            ) : (
                              <Monitor className="w-3.5 h-3.5 text-slate-500" />
                            )}
                            <span className="font-semibold">
                              {acc.deviceType === 'mobile' ? 'Điện thoại' : 'Máy tính'}
                            </span>
                            {tabLabel && (
                              <span className="text-slate-400">· {tabLabel}</span>
                            )}
                          </div>
                          <div className="flex items-center gap-1 text-[10.5px] text-slate-500 tabular-nums">
                            <Clock className="w-3 h-3" />
                            <span>
                              {acc.isOnline
                                ? 'Đang hoạt động'
                                : `${formatLoginDateTimeVi(acc.lastSeenAt, stats?.serverTime)} (${formatRelativeTimeVi(
                                    acc.lastSeenAt,
                                    stats?.serverTime
                                  )})`}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};
