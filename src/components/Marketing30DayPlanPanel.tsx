import React, { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  BellRing,
  Calendar,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Edit3,
  Image as ImageIcon,
  Loader2,
  RefreshCw,
  Send,
  Sparkles,
  Sunrise,
  Sun,
  Moon,
  Shuffle,
} from 'lucide-react';
import {
  DEFAULT_MARKETING_LINKS,
  MARKETING_POST_LIBRARY,
  MarketingLibraryPost,
  formatLibraryPostForCopy,
  getDisplayLibraryTitle,
} from '../data/marketingPostLibrary';
import {
  DEFAULT_DAILY_SHIFTS,
  DailyShiftId,
  Marketing30DayPlanState,
  Marketing30DaySlot,
  PlanSlotStatus,
  build30DayPlanIcsContent,
  ensure30DayMarketingPlan,
  formatVnDateShort,
  formatVnTimeHHmm,
  generate30DayMarketingPlan,
  getCategoryMetaById,
  getDueReviewSlots,
  getLibraryPostById,
  getNextUpcomingReviewSlot,
  recalculate30DayPlanTimestamps,
  save30DayMarketingPlan,
} from '../utils/marketing30DayPlan';

interface Marketing30DayPlanPanelProps {
  browserNotifyGranted: boolean;
  hasAnyFbCredsReady: boolean;
  onRequestBrowserNotify: () => Promise<void>;
  onLoadIntoComposer: (post: MarketingLibraryPost, ctaLink: string, scheduledAtMs?: number) => void;
  onPushSlotsToApprovalQueue: (
    slots: Marketing30DaySlot[],
    ctaLink: string
  ) => Promise<Record<string, string>>;
  onApproveAndAutoScheduleSlot: (
    slot: Marketing30DaySlot,
    ctaLink: string
  ) => Promise<{ ok: boolean; linkedPostId?: string; fbPostId?: string; scheduledAtMs?: number }>;
  onNotify?: (type: 'success' | 'error' | 'info', msg: string) => void;
}

type WeekTabId = 'week1' | 'week2' | 'week3' | 'week4' | 'tail' | 'all';

const WEEK_TABS: Array<{ id: WeekTabId; label: string; minDay: number; maxDay: number }> = [
  { id: 'week1', label: 'Tuần 1 (N1–7)', minDay: 1, maxDay: 7 },
  { id: 'week2', label: 'Tuần 2 (N8–14)', minDay: 8, maxDay: 14 },
  { id: 'week3', label: 'Tuần 3 (N15–21)', minDay: 15, maxDay: 21 },
  { id: 'week4', label: 'Tuần 4 (N22–28)', minDay: 22, maxDay: 28 },
  { id: 'tail', label: 'Ngày 29–30', minDay: 29, maxDay: 30 },
  { id: 'all', label: 'Cả 30 ngày', minDay: 1, maxDay: 30 },
];

function getShiftIcon(shiftId: DailyShiftId) {
  if (shiftId === 'morning') return Sunrise;
  if (shiftId === 'noon') return Sun;
  return Moon;
}

export const Marketing30DayPlanPanel: React.FC<Marketing30DayPlanPanelProps> = ({
  browserNotifyGranted,
  hasAnyFbCredsReady,
  onRequestBrowserNotify,
  onLoadIntoComposer,
  onPushSlotsToApprovalQueue,
  onApproveAndAutoScheduleSlot,
  onNotify,
}) => {
  const [plan, setPlan] = useState<Marketing30DayPlanState>(() => ensure30DayMarketingPlan());
  const [selectedWeek, setSelectedWeek] = useState<WeekTabId>('week1');
  const [statusFilter, setStatusFilter] = useState<'all' | PlanSlotStatus>('all');
  const [copiedSlotId, setCopiedSlotId] = useState<string | null>(null);
  const [busySlotId, setBusySlotId] = useState<string | null>(null);
  const [isBatchPushing, setIsBatchPushing] = useState<boolean>(false);
  const [swapPickerSlotId, setSwapPickerSlotId] = useState<string | null>(null);
  const [nowTick, setNowTick] = useState<number>(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNowTick(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  const updatePlan = (next: Marketing30DayPlanState) => {
    setPlan(next);
    save30DayMarketingPlan(next);
  };

  const stats = useMemo(() => {
    let pending = 0;
    let approved = 0;
    let published = 0;
    let illustrated = 0;
    for (const s of plan.slots) {
      if (s.status === 'pending_review') pending++;
      else if (s.status === 'approved_scheduled') approved++;
      else if (s.status === 'published') published++;
      if (getLibraryPostById(s.postId)?.illustrationUrl) illustrated++;
    }
    return { total: plan.slots.length, pending, approved, published, illustrated };
  }, [plan.slots]);

  const dueReviewSlots = useMemo(() => getDueReviewSlots(plan, nowTick), [plan, nowTick]);
  const nextUpcomingSlot = useMemo(() => getNextUpcomingReviewSlot(plan, nowTick), [plan, nowTick]);

  const activeWeekMeta = useMemo(
    () => WEEK_TABS.find((w) => w.id === selectedWeek) || WEEK_TABS[0],
    [selectedWeek]
  );

  const daysGrouped = useMemo(() => {
    const map = new Map<number, Marketing30DaySlot[]>();
    for (const slot of plan.slots) {
      if (slot.dayIndex < activeWeekMeta.minDay || slot.dayIndex > activeWeekMeta.maxDay) continue;
      if (statusFilter !== 'all' && slot.status !== statusFilter) continue;
      const arr = map.get(slot.dayIndex) || [];
      arr.push(slot);
      map.set(slot.dayIndex, arr);
    }
    return Array.from(map.entries()).sort((a, b) => a[0] - b[0]);
  }, [plan.slots, activeWeekMeta, statusFilter]);

  const handleRegenerate30Day = () => {
    const fresh = generate30DayMarketingPlan({
      startDateStr: plan.startDateStr,
      ctaLink: plan.ctaLink,
      notifyLeadMinutes: plan.notifyLeadMinutes,
      shifts: plan.shifts,
      notificationsEnabled: plan.notificationsEnabled,
    });
    updatePlan(fresh);
    onNotify?.(
      'success',
      `Đã tạo mới kế hoạch truyền thông 30 ngày (90 bài · 3 bài/ngày với 3 chủ đề khác nhau) bắt đầu từ ${formatVnDateShort(fresh.startDateStr)}!`
    );
  };

  const handleChangeStartDate = (nextStart: string) => {
    if (!nextStart) return;
    const next = recalculate30DayPlanTimestamps({ ...plan, startDateStr: nextStart });
    updatePlan(next);
  };

  const handleChangeShiftTime = (shiftId: DailyShiftId, timeHHmm: string) => {
    const next = recalculate30DayPlanTimestamps({
      ...plan,
      shifts: {
        ...plan.shifts,
        [shiftId]: { timeHHmm },
      },
    });
    updatePlan(next);
  };

  const handleChangeLeadMinutes = (minutes: number) => {
    const next = recalculate30DayPlanTimestamps({
      ...plan,
      notifyLeadMinutes: minutes,
    });
    updatePlan(next);
  };

  const handleToggleSlotStatus = (slotId: string, nextStatus: PlanSlotStatus) => {
    const now = Date.now();
    const next: Marketing30DayPlanState = {
      ...plan,
      updatedAtMs: now,
      slots: plan.slots.map((s) =>
        s.slotId === slotId
          ? {
              ...s,
              status: nextStatus,
              publishedAtMs: nextStatus === 'published' ? now : s.publishedAtMs,
              approvedAtMs: nextStatus === 'approved_scheduled' ? now : s.approvedAtMs,
            }
          : s
      ),
    };
    updatePlan(next);
  };

  const handleSwapSlotPost = (slot: Marketing30DaySlot, newPostId: string) => {
    const picked = getLibraryPostById(newPostId);
    if (!picked) return;
    const next: Marketing30DayPlanState = {
      ...plan,
      updatedAtMs: Date.now(),
      slots: plan.slots.map((s) =>
        s.slotId === slot.slotId
          ? { ...s, postId: picked.id, category: picked.category }
          : s
      ),
    };
    updatePlan(next);
    setSwapPickerSlotId(null);
    onNotify?.('info', `Đã đổi bài ${slot.shiftLabel} Ngày ${slot.dayIndex} sang "${getDisplayLibraryTitle(picked, 'bilingual_short')}".`);
  };

  const handleCopySlotPost = async (slot: Marketing30DaySlot) => {
    const post = getLibraryPostById(slot.postId);
    if (!post) return;
    const text = formatLibraryPostForCopy(post, plan.ctaLink, true, true);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedSlotId(slot.slotId);
      setTimeout(() => setCopiedSlotId((prev) => (prev === slot.slotId ? null : prev)), 2000);
      onNotify?.('success', `Đã sao chép bài ${slot.shiftLabel} Ngày ${slot.dayIndex}!`);
    } catch {
      onNotify?.('error', 'Không thể sao chép tự động. Vui lòng thử lại.');
    }
  };

  const handleDownloadIllustration = (post: MarketingLibraryPost) => {
    if (!post.illustrationUrl) return;
    const a = document.createElement('a');
    a.href = post.illustrationUrl;
    a.download = `PE_SmartPlan_${post.id}.jpg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    onNotify?.('success', `Đã tải ảnh minh họa bài "${getDisplayLibraryTitle(post, 'bilingual_short')}"!`);
  };

  const handleDownloadIcsCalendar = () => {
    const ics = build30DayPlanIcsContent(plan);
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `PE_SmartPlan_KeHoach_30Ngay_${plan.startDateStr}.ics`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onNotify?.(
      'success',
      `Đã tải file lịch nhắc 30 ngày (.ics) với 90 lời nhắc kiểm duyệt trước ${plan.notifyLeadMinutes} phút! Bạn có thể nhập thẳng vào Google Calendar hoặc điện thoại.`
    );
  };

  const handleTestReviewNotification = async () => {
    if (!browserNotifyGranted) {
      await onRequestBrowserNotify();
    }
    const sampleSlot = dueReviewSlots[0] || nextUpcomingSlot || plan.slots[0];
    const post = sampleSlot ? getLibraryPostById(sampleSlot.postId) : null;
    const catMeta = sampleSlot ? getCategoryMetaById(sampleSlot.category) : null;
    const title = sampleSlot
      ? `PE SmartPlan · Kiểm duyệt ${sampleSlot.shiftLabel} (${formatVnTimeHHmm(sampleSlot.scheduledAtMs)})`
      : 'PE SmartPlan · Thông báo kiểm duyệt bài truyền thông';
    const body = post
      ? `Ngày ${sampleSlot.dayIndex}/30 · [${catMeta?.shortLabel}] ${getDisplayLibraryTitle(post, 'bilingual_short')}`
      : 'Hệ thống nhắc kiểm duyệt bài đăng 3 khung giờ/ngày đang hoạt động!';

    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      try {
        new Notification(title, { body });
        onNotify?.('success', 'Đã gửi thông báo kiểm duyệt mẫu lên trình duyệt thành công!');
        return;
      } catch {}
    }
    onNotify?.('info', `${title} — ${body}`);
  };

  const handleApproveSingleSlot = async (slot: Marketing30DaySlot) => {
    setBusySlotId(slot.slotId);
    try {
      const res = await onApproveAndAutoScheduleSlot(slot, plan.ctaLink);
      if (res.ok) {
        const now = Date.now();
        const next: Marketing30DayPlanState = {
          ...plan,
          updatedAtMs: now,
          slots: plan.slots.map((s) =>
            s.slotId === slot.slotId
              ? {
                  ...s,
                  status: res.fbPostId ? 'approved_scheduled' : s.status,
                  linkedMarketingPostId: res.linkedPostId || s.linkedMarketingPostId,
                  fbPostId: res.fbPostId || s.fbPostId,
                  scheduledAtMs: res.scheduledAtMs || s.scheduledAtMs,
                  approvedAtMs: res.fbPostId ? now : s.approvedAtMs,
                }
              : s
          ),
        };
        updatePlan(next);
      }
    } finally {
      setBusySlotId(null);
    }
  };

  const handlePushGroupToQueue = async (slotsToPush: Marketing30DaySlot[], label: string) => {
    const pendingOnly = slotsToPush.filter((s) => s.status === 'pending_review');
    if (pendingOnly.length === 0) {
      onNotify?.('info', `Tất cả bài trong ${label} đã được duyệt hoặc đăng rồi.`);
      return;
    }
    setIsBatchPushing(true);
    try {
      const linkedMap = await onPushSlotsToApprovalQueue(pendingOnly, plan.ctaLink);
      const now = Date.now();
      const next: Marketing30DayPlanState = {
        ...plan,
        updatedAtMs: now,
        slots: plan.slots.map((s) =>
          linkedMap[s.slotId] ? { ...s, linkedMarketingPostId: linkedMap[s.slotId] } : s
        ),
      };
      updatePlan(next);
    } finally {
      setIsBatchPushing(false);
    }
  };

  const visibleWeekPendingSlots = useMemo(() => {
    return plan.slots.filter(
      (s) =>
        s.dayIndex >= activeWeekMeta.minDay &&
        s.dayIndex <= activeWeekMeta.maxDay &&
        s.status === 'pending_review'
    );
  }, [plan.slots, activeWeekMeta]);

  return (
    <div className="space-y-4">
      {/* Header & 30-Day Overview */}
      <div className="rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-50/90 via-white to-amber-50/60 p-4 space-y-3.5">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3">
          <div className="space-y-1">
            <h3 className="text-sm sm:text-base font-extrabold text-slate-900 flex flex-wrap items-center gap-2">
              <CalendarClock className="w-4 h-4 text-indigo-600 shrink-0" />
              <span>Kế hoạch Truyền thông 30 Ngày · 3 Bài/Ngày · 3 Chủ Đề Khác Nhau</span>
              <span className="px-2 py-0.5 rounded-md bg-indigo-600 text-white text-[10px] font-black">
                {stats.total} bài / 30 ngày
              </span>
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Tự động phân bổ từ <strong>{MARKETING_POST_LIBRARY.length} bài mẫu thư viện</strong> vào 3 khung giờ vàng giáo viên (<strong>{plan.shifts.morning.timeHHmm} · {plan.shifts.noon.timeHHmm} · {plan.shifts.evening.timeHHmm}</strong>), đảm bảo mỗi ngày luôn có <strong>3 chủ đề khác nhau</strong> và tự động gửi <strong>thông báo kiểm duyệt trước {plan.notifyLeadMinutes} phút</strong>.
            </p>
          </div>

          {/* KPI Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 shrink-0 text-center">
            <div className="px-2.5 py-1.5 rounded-xl bg-amber-50 border border-amber-200">
              <div className="text-sm font-black text-amber-800">{stats.pending}</div>
              <div className="text-[10px] font-bold text-amber-700">Chờ kiểm duyệt</div>
            </div>
            <div className="px-2.5 py-1.5 rounded-xl bg-indigo-50 border border-indigo-200">
              <div className="text-sm font-black text-indigo-800">{stats.approved}</div>
              <div className="text-[10px] font-bold text-indigo-700">Đã hẹn tự động</div>
            </div>
            <div className="px-2.5 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200">
              <div className="text-sm font-black text-emerald-800">{stats.published}</div>
              <div className="text-[10px] font-bold text-emerald-700">Đã đăng</div>
            </div>
            <div className="px-2.5 py-1.5 rounded-xl bg-violet-50 border border-violet-200">
              <div className="text-sm font-black text-violet-800">{stats.illustrated}</div>
              <div className="text-[10px] font-bold text-violet-700">Lượt có ảnh sẵn</div>
            </div>
          </div>
        </div>

        {/* 3 Daily Shift Settings & Notification Lead Time */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 pt-2 border-t border-indigo-100">
          {DEFAULT_DAILY_SHIFTS.map((shift) => {
            const Icon = getShiftIcon(shift.id);
            const currentHHmm = plan.shifts[shift.id]?.timeHHmm || shift.timeHHmm;
            const sampleSlot = plan.slots.find((s) => s.shiftId === shift.id);
            const notifyTimeStr = sampleSlot ? formatVnTimeHHmm(sampleSlot.reviewNotifyAtMs) : '--:--';
            return (
              <div
                key={shift.id}
                className="rounded-xl border border-slate-200 bg-white p-2.5 flex items-start justify-between gap-2"
              >
                <div className="space-y-0.5 min-w-0">
                  <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-900">
                    <Icon className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                    <span className="truncate">{shift.label}</span>
                  </div>
                  <p className="text-[10px] text-slate-500 font-medium leading-snug">{shift.themeLabel}</p>
                  <p className="text-[10px] font-bold text-amber-700">
                    Nhắc kiểm duyệt lúc {notifyTimeStr}
                  </p>
                </div>
                <input
                  type="time"
                  value={currentHHmm}
                  onChange={(e) => handleChangeShiftTime(shift.id, e.target.value)}
                  aria-label={`Giờ đăng ${shift.shortLabel}`}
                  className="px-2 py-1 rounded-lg border border-slate-300 bg-slate-50 text-xs font-extrabold text-slate-900 shrink-0"
                />
              </div>
            );
          })}
        </div>

        {/* Controls Bar: Start Date, Lead Time, Notifications, .ics Export, Regenerate */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-indigo-100">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <label className="inline-flex items-center gap-1.5 font-bold text-slate-700">
              <Calendar className="w-3.5 h-3.5 text-indigo-600" />
              <span>Bắt đầu:</span>
              <input
                type="date"
                value={plan.startDateStr}
                onChange={(e) => handleChangeStartDate(e.target.value)}
                className="px-2 py-1 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-800"
              />
            </label>

            <label className="inline-flex items-center gap-1.5 font-bold text-slate-700">
              <Clock className="w-3.5 h-3.5 text-amber-600" />
              <span>Nhắc duyệt trước:</span>
              <select
                value={plan.notifyLeadMinutes}
                onChange={(e) => handleChangeLeadMinutes(Number(e.target.value) || 30)}
                className="px-2 py-1 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-800"
              >
                <option value={15}>15 phút</option>
                <option value={30}>30 phút (Khuyên dùng)</option>
                <option value={45}>45 phút</option>
                <option value={60}>60 phút</option>
              </select>
            </label>

            <select
              value={plan.ctaLink}
              onChange={(e) => updatePlan({ ...plan, ctaLink: e.target.value, updatedAtMs: Date.now() })}
              aria-label="Link CTA cuối bài"
              className="px-2 py-1 rounded-lg border border-slate-300 bg-white text-xs font-bold text-blue-700"
            >
              {DEFAULT_MARKETING_LINKS.map((link) => (
                <option key={link} value={link}>
                  Link: {link.replace(/^https?:\/\//, '').replace(/\/$/, '')}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={onRequestBrowserNotify}
              className={`min-h-[32px] px-2.5 py-1 rounded-lg border text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer transition ${
                browserNotifyGranted
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                  : 'bg-amber-50 border-amber-300 text-amber-900 hover:bg-amber-100'
              }`}
            >
              <BellRing className="w-3.5 h-3.5" />
              <span>{browserNotifyGranted ? 'Đã bật thông báo duyệt' : 'Bật thông báo duyệt'}</span>
            </button>

            <button
              type="button"
              onClick={handleTestReviewNotification}
              className="min-h-[32px] px-2.5 py-1 rounded-lg bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <Bell className="w-3.5 h-3.5 text-amber-600" />
              <span>Test thông báo</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadIcsCalendar}
              className="min-h-[32px] px-2.5 py-1 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer shadow-2xs"
              title="Tải file .ics nhập vào Google Calendar / Điện thoại để nhận chuông nhắc kiểm duyệt 90 bài ngay cả khi tắt máy"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Tải lịch nhắc (.ics)</span>
            </button>

            <button
              type="button"
              onClick={handleRegenerate30Day}
              className="min-h-[32px] px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Tạo lại 30 ngày</span>
            </button>
          </div>
        </div>

        {/* Next Review Countdown / Live Status */}
        {nextUpcomingSlot && (
          <div className="rounded-xl bg-white/90 border border-indigo-200 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 text-slate-700">
              <Sparkles className="w-4 h-4 text-indigo-600 shrink-0" />
              <span>
                Khung giờ kiểm duyệt tiếp theo:{' '}
                <strong className="text-indigo-900">
                  Ngày {nextUpcomingSlot.dayIndex} ({nextUpcomingSlot.weekdayLabel}{' '}
                  {formatVnDateShort(nextUpcomingSlot.dateStr)}) · {nextUpcomingSlot.shiftLabel}{' '}
                  {formatVnTimeHHmm(nextUpcomingSlot.scheduledAtMs)}
                </strong>{' '}
                (gửi thông báo nhắc lúc{' '}
                <strong className="text-amber-700">
                  {formatVnTimeHHmm(nextUpcomingSlot.reviewNotifyAtMs)}
                </strong>
                )
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Urgent Banner: Slots Currently Due for Admin Review */}
      {dueReviewSlots.length > 0 && (
        <div className="rounded-2xl border-2 border-amber-400 bg-amber-50 p-3.5 space-y-2.5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-extrabold text-amber-950">
              <BellRing className="w-4 h-4 text-amber-600 animate-bounce shrink-0" />
              <span>
                ĐẾN GIỜ KIỂM DUYỆT: Có {dueReviewSlots.length} bài cần Admin duyệt trước giờ đăng!
              </span>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {dueReviewSlots.map((slot) => {
              const post = getLibraryPostById(slot.postId);
              if (!post) return null;
              const catMeta = getCategoryMetaById(slot.category);
              const isBusy = busySlotId === slot.slotId;
              return (
                <div
                  key={slot.slotId}
                  className="rounded-xl bg-white border border-amber-300 p-3 flex flex-col justify-between gap-2"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-extrabold">
                      <span className="px-2 py-0.5 rounded bg-amber-500 text-slate-950">
                        Ngày {slot.dayIndex} · {slot.shiftLabel} {formatVnTimeHHmm(slot.scheduledAtMs)}
                      </span>
                      <span className={`px-2 py-0.5 rounded border ${catMeta.badgeClass}`}>
                        {catMeta.shortLabel}
                      </span>
                    </div>
                    <h4 className="text-xs font-extrabold text-slate-900 line-clamp-2">
                      {getDisplayLibraryTitle(post, 'bilingual_short')}
                    </h4>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleApproveSingleSlot(slot)}
                      className="flex-1 min-h-[32px] px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-60"
                    >
                      {isBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                      <span>{hasAnyFbCredsReady ? 'Duyệt & Hẹn tự động FB' : 'Đưa vào hàng duyệt'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopySlotPost(slot)}
                      className="min-h-[32px] px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Sao chép</span>
                    </button>
                    {post.illustrationUrl && (
                      <button
                        type="button"
                        onClick={() => handleDownloadIllustration(post)}
                        className="min-h-[32px] px-2.5 py-1 rounded-lg bg-violet-100 hover:bg-violet-200 text-violet-900 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Ảnh</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Week Selector + Status Filter + Batch Push Week */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {WEEK_TABS.map((w) => {
            const active = selectedWeek === w.id;
            return (
              <button
                key={w.id}
                type="button"
                onClick={() => setSelectedWeek(w.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-extrabold whitespace-nowrap border cursor-pointer transition ${
                  active
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-indigo-50'
                }`}
              >
                {w.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | PlanSlotStatus)}
            aria-label="Lọc trạng thái kiểm duyệt"
            className="min-h-[34px] px-2.5 py-1 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700"
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="pending_review">Chờ kiểm duyệt</option>
            <option value="approved_scheduled">Đã duyệt & hẹn FB</option>
            <option value="published">Đã đăng xong</option>
            <option value="skipped">Đã bỏ qua</option>
          </select>

          {selectedWeek !== 'all' && visibleWeekPendingSlots.length > 0 && (
            <button
              type="button"
              disabled={isBatchPushing}
              onClick={() => handlePushGroupToQueue(visibleWeekPendingSlots, activeWeekMeta.label)}
              className="min-h-[34px] px-3 py-1 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60 shadow-2xs"
            >
              {isBatchPushing ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <CalendarClock className="w-3.5 h-3.5" />
              )}
              <span>Đẩy {activeWeekMeta.label} ({visibleWeekPendingSlots.length} bài) vào hàng duyệt Cloud</span>
            </button>
          )}
        </div>
      </div>

      {/* 30-Day Schedule Cards (3 Columns per Day: Morning / Noon / Evening) */}
      {daysGrouped.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center text-xs font-bold text-slate-600">
          Không có bài nào khớp bộ lọc trạng thái trong {activeWeekMeta.label}.
        </div>
      ) : (
        <div className="space-y-4">
          {daysGrouped.map(([dayIndex, daySlots]) => {
            const first = daySlots[0];
            const isSunday = first.weekdayLabel === 'Chủ nhật';
            const dayFullSlots = plan.slots.filter((s) => s.dayIndex === dayIndex);
            const dayPendingCount = dayFullSlots.filter((s) => s.status === 'pending_review').length;

            return (
              <div
                key={dayIndex}
                className={`rounded-2xl border overflow-hidden shadow-2xs ${
                  isSunday ? 'border-amber-300 bg-amber-50/30' : 'border-slate-200 bg-white'
                }`}
              >
                {/* Day Header */}
                <div
                  className={`px-4 py-2.5 border-b flex flex-wrap items-center justify-between gap-2 ${
                    isSunday ? 'bg-amber-100/70 border-amber-200' : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-lg bg-slate-900 text-white text-xs font-black">
                      Ngày {dayIndex}/30
                    </span>
                    <span className="text-xs font-extrabold text-slate-900">
                      {first.weekdayLabel}, {formatVnDateShort(first.dateStr)}
                    </span>
                    {isSunday && (
                      <span className="px-2 py-0.5 rounded-md bg-amber-500 text-slate-950 text-[10px] font-black">
                        Chủ nhật cảm xúc
                      </span>
                    )}
                    <div className="hidden sm:flex items-center gap-1 text-[10px] font-bold text-slate-600">
                      <span>· 3 chủ đề khác nhau:</span>
                      {dayFullSlots.map((ds) => (
                        <span
                          key={ds.slotId}
                          className={`px-1.5 py-0.5 rounded border ${getCategoryMetaById(ds.category).badgeClass}`}
                        >
                          {getCategoryMetaById(ds.category).shortLabel}
                        </span>
                      ))}
                    </div>
                  </div>

                  {dayPendingCount > 0 && (
                    <button
                      type="button"
                      disabled={isBatchPushing}
                      onClick={() => handlePushGroupToQueue(dayFullSlots, `Ngày ${dayIndex}`)}
                      className="px-2.5 py-1 rounded-lg bg-white hover:bg-indigo-50 border border-indigo-200 text-indigo-800 text-[11px] font-extrabold cursor-pointer disabled:opacity-60"
                    >
                      + Đẩy Ngày {dayIndex} ({dayPendingCount} bài) sang Chờ duyệt
                    </button>
                  )}
                </div>

                {/* 3 Shifts Grid */}
                <div className="p-3 grid grid-cols-1 lg:grid-cols-3 gap-3">
                  {daySlots.map((slot) => {
                    const post = getLibraryPostById(slot.postId);
                    if (!post) return null;
                    const catMeta = getCategoryMetaById(slot.category);
                    const shiftMeta =
                      DEFAULT_DAILY_SHIFTS.find((sh) => sh.id === slot.shiftId) ||
                      DEFAULT_DAILY_SHIFTS[0];
                    const ShiftIcon = getShiftIcon(slot.shiftId);
                    const isBusy = busySlotId === slot.slotId;
                    const isCopied = copiedSlotId === slot.slotId;
                    const isSwapping = swapPickerSlotId === slot.slotId;

                    // Categories used by the other 2 shifts on the same day (enforce 3 different topics/day)
                    const otherCatsToday = new Set(
                      dayFullSlots
                        .filter((other) => other.slotId !== slot.slotId)
                        .map((other) => other.category)
                    );
                    const swapCandidates = MARKETING_POST_LIBRARY.filter(
                      (p) => p.id !== post.id && !otherCatsToday.has(p.category)
                    );

                    const statusChip =
                      slot.status === 'published'
                        ? { cls: 'bg-emerald-100 text-emerald-800 border-emerald-300', label: 'Đã đăng' }
                        : slot.status === 'approved_scheduled'
                          ? { cls: 'bg-indigo-100 text-indigo-800 border-indigo-300', label: 'Đã hẹn tự động FB' }
                          : slot.status === 'skipped'
                            ? { cls: 'bg-slate-200 text-slate-600 border-slate-300', label: 'Bỏ qua' }
                            : { cls: 'bg-amber-100 text-amber-900 border-amber-300', label: 'Chờ kiểm duyệt' };

                    return (
                      <div
                        key={slot.slotId}
                        className={`rounded-xl border p-3 flex flex-col justify-between gap-2.5 transition ${
                          slot.status === 'published'
                            ? 'border-emerald-200 bg-emerald-50/20'
                            : slot.status === 'approved_scheduled'
                              ? 'border-indigo-200 bg-indigo-50/20'
                              : 'border-slate-200 bg-white hover:border-indigo-300'
                        }`}
                      >
                        <div className="space-y-2">
                          {/* Shift + Time + Status */}
                          <div className="flex items-center justify-between gap-1.5">
                            <span
                              className={`px-2 py-0.5 rounded-md border text-[10px] font-extrabold inline-flex items-center gap-1 ${shiftMeta.badgeClass}`}
                            >
                              <ShiftIcon className="w-3 h-3" />
                              {slot.shiftLabel} · {formatVnTimeHHmm(slot.scheduledAtMs)}
                            </span>
                            <span className={`px-2 py-0.5 rounded-md border text-[10px] font-extrabold ${statusChip.cls}`}>
                              {statusChip.label}
                            </span>
                          </div>

                          {/* Review Reminder Time & Topic */}
                          <div className="flex flex-wrap items-center gap-1 text-[10px]">
                            <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-bold inline-flex items-center gap-1">
                              <Bell className="w-2.5 h-2.5 text-amber-600" />
                              Duyệt {formatVnTimeHHmm(slot.reviewNotifyAtMs)}
                            </span>
                            <span className={`px-1.5 py-0.5 rounded border font-extrabold ${catMeta.badgeClass}`}>
                              {catMeta.shortLabel}
                            </span>
                            {slot.round === 2 && (
                              <span
                                className="px-1.5 py-0.5 rounded bg-cyan-50 border border-cyan-200 text-cyan-800 font-bold"
                                title="Vòng 2 làm mới: nên đổi câu hỏi mở đầu hoặc ảnh kèm bài khi duyệt"
                              >
                                Vòng 2 · Làm mới
                              </span>
                            )}
                          </div>

                          {/* Optional Built-in Illustration Thumbnail */}
                          {post.illustrationUrl && (
                            <div className="relative rounded-lg overflow-hidden border border-slate-200 aspect-[16/9] bg-slate-100">
                              <img
                                src={post.illustrationUrl}
                                alt={post.illustrationCaption || post.title}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                              <button
                                type="button"
                                onClick={() => handleDownloadIllustration(post)}
                                className="absolute right-1.5 bottom-1.5 px-2 py-0.5 rounded-md bg-slate-900/80 hover:bg-slate-900 text-white text-[10px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Download className="w-3 h-3" />
                                Tải ảnh
                              </button>
                            </div>
                          )}

                          {/* Title & Snippet */}
                          <div className="space-y-1">
                            <h5 className="text-xs font-extrabold text-slate-900 leading-snug line-clamp-2">
                              {getDisplayLibraryTitle(post, 'bilingual_short')}
                            </h5>
                            <p className="text-[11px] text-slate-600 line-clamp-4 whitespace-pre-line leading-relaxed">
                              {formatLibraryPostForCopy(post, plan.ctaLink, false, false, 'bilingual_short')}
                            </p>
                          </div>

                          {!post.illustrationUrl && (
                            <div className="text-[10px] text-amber-800 bg-amber-50/70 border border-amber-200/70 rounded-lg px-2 py-1 flex items-start gap-1">
                              <ImageIcon className="w-3 h-3 shrink-0 mt-0.5 text-amber-600" />
                              <span className="line-clamp-2">{post.suggestedMedia}</span>
                            </div>
                          )}

                          {/* Optional Swap Post Picker */}
                          {isSwapping && (
                            <div className="rounded-lg border border-indigo-200 bg-indigo-50/70 p-2 space-y-1.5">
                              <div className="flex items-center justify-between text-[10px] font-extrabold text-indigo-900">
                                <span>Chọn bài thay thế (vẫn giữ 3 chủ đề khác nhau):</span>
                                <button
                                  type="button"
                                  onClick={() => setSwapPickerSlotId(null)}
                                  className="text-slate-500 hover:text-slate-800 cursor-pointer"
                                >
                                  Đóng
                                </button>
                              </div>
                              <select
                                defaultValue=""
                                onChange={(e) => {
                                  if (e.target.value) handleSwapSlotPost(slot, e.target.value);
                                }}
                                className="w-full px-2 py-1.5 rounded-lg border border-indigo-300 bg-white text-[11px] font-semibold text-slate-800"
                              >
                                <option value="">-- Chọn bài viết từ thư viện ({swapCandidates.length}) --</option>
                                {swapCandidates.map((cand) => (
                                  <option key={cand.id} value={cand.id}>
                                    [{getCategoryMetaById(cand.category).shortLabel}] {getDisplayLibraryTitle(cand, 'bilingual_short')}
                                  </option>
                                ))}
                              </select>
                            </div>
                          )}
                        </div>

                        {/* Card Actions */}
                        <div className="pt-2 border-t border-slate-100 space-y-1.5">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleApproveSingleSlot(slot)}
                              className="flex-1 min-h-[30px] px-2 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-60"
                              title={
                                hasAnyFbCredsReady
                                  ? 'Duyệt & Hẹn giờ đăng tự động lên Fanpage Facebook đúng giờ này (tự đính kèm ảnh minh họa)'
                                  : 'Đưa bài vào hàng chờ duyệt để hẹn đăng tự động khi kết nối Fanpage'
                              }
                            >
                              {isBusy ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                              ) : (
                                <Send className="w-3 h-3" />
                              )}
                              <span>
                                {slot.status === 'approved_scheduled'
                                  ? 'Hẹn lại FB'
                                  : hasAnyFbCredsReady
                                    ? 'Duyệt & Hẹn FB'
                                    : 'Gửi duyệt FB'}
                              </span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleCopySlotPost(slot)}
                              className={`min-h-[30px] px-2 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                                isCopied
                                  ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                  : 'bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200'
                              }`}
                            >
                              {isCopied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                              <span>{isCopied ? 'Đã chép' : 'Chép'}</span>
                            </button>
                          </div>

                          <div className="flex items-center justify-between gap-1 text-[10px] font-bold">
                            <button
                              type="button"
                              onClick={() =>
                                onLoadIntoComposer(post, plan.ctaLink, slot.scheduledAtMs)
                              }
                              className="px-2 py-1 rounded-md bg-slate-100 hover:bg-indigo-100 text-slate-700 hover:text-indigo-900 inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Edit3 className="w-3 h-3" />
                              <span>Sửa & Poster</span>
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                setSwapPickerSlotId((prev) =>
                                  prev === slot.slotId ? null : slot.slotId
                                )
                              }
                              className="px-2 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Shuffle className="w-3 h-3" />
                              <span>Đổi bài</span>
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                handleToggleSlotStatus(
                                  slot.slotId,
                                  slot.status === 'published' ? 'pending_review' : 'published'
                                )
                              }
                              className={`px-2 py-1 rounded-md inline-flex items-center gap-1 cursor-pointer ${
                                slot.status === 'published'
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-slate-100 hover:bg-emerald-100 text-slate-700 hover:text-emerald-800'
                              }`}
                            >
                              <CheckCircle2 className="w-3 h-3" />
                              <span>{slot.status === 'published' ? 'Xong' : 'Đã đăng'}</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
