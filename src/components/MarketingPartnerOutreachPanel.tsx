import React, { useEffect, useMemo, useState } from 'react';
import {
  Handshake,
  Users,
  Globe,
  CheckCircle2,
  Circle,
  Copy,
  Check,
  Mail,
  Plus,
  Trash2,
  Send,
  Calculator,
  Settings2,
  ChevronDown,
  ChevronUp,
  ListChecks,
  MessageSquareText,
  Sparkles,
  RotateCcw,
  CalendarClock,
  Bell,
  BellOff,
  Clock,
  ExternalLink,
  RefreshCw,
  ArrowRight,
  CalendarDays,
} from 'lucide-react';
import {
  DEFAULT_OUTREACH_CHECKLIST,
  OUTREACH_SCRIPT_TEMPLATES,
  PARTNER_STAGE_META,
  PARTNER_SUBTYPE_META,
  REMINDER_KIND_LABELS,
  type OutreachProfileSettings,
  type PartnerGroupType,
  type PartnerOutreachState,
  type PartnerReminderKind,
  type PartnerStage,
  type PartnerSubType,
  type PartnerTargetItem,
  buildAutoScheduleForPartners,
  formatDateKeyVi,
  formatVnd,
  getDuePartnerReminders,
  getVnDateKey,
  loadPartnerOutreachState,
  renderOutreachScript,
  savePartnerOutreachState,
} from '../utils/partnerOutreachPlan';

interface MarketingPartnerOutreachPanelProps {
  defaultAppUrl?: string;
  onNotify: (type: 'success' | 'error' | 'info', text: string) => void;
}

type SubViewId = 'schedule' | 'targets' | 'scripts' | 'roadmap';

export const MarketingPartnerOutreachPanel: React.FC<MarketingPartnerOutreachPanelProps> = ({
  defaultAppUrl,
  onNotify,
}) => {
  const [state, setState] = useState<PartnerOutreachState>(() => {
    const loaded = loadPartnerOutreachState();
    if (defaultAppUrl && !loaded.profile.appUrl) {
      loaded.profile.appUrl = defaultAppUrl;
    }
    return loaded;
  });

  const [subView, setSubView] = useState<SubViewId>('schedule');
  const [groupFilter, setGroupFilter] = useState<'all' | PartnerGroupType>('all');
  const [showProfileEditor, setShowProfileEditor] = useState<boolean>(false);
  const [showAddForm, setShowAddForm] = useState<boolean>(false);
  const [browserNotifPermission, setBrowserNotifPermission] = useState<string>(() => {
    if (typeof Notification === 'undefined') return 'unsupported';
    return Notification.permission;
  });

  // Add new partner form
  const [newName, setNewName] = useState('');
  const [newChannel, setNewChannel] = useState('');
  const [newSubType, setNewSubType] = useState<PartnerSubType>('fb_zalo_admin');
  const [newContactMethod, setNewContactMethod] =
    useState<PartnerTargetItem['contactMethod']>('Facebook');
  const [newContactInfo, setNewContactInfo] = useState('');
  const [newWebsiteUrl, setNewWebsiteUrl] = useState('');
  const [newCommission, setNewCommission] = useState<number>(35);
  const [newNote, setNewNote] = useState('');

  // Script workspace state
  const [selectedPartnerId, setSelectedPartnerId] = useState<string>(
    () => state.partners[0]?.id || ''
  );
  const [selectedScriptId, setSelectedScriptId] = useState<string>(
    OUTREACH_SCRIPT_TEMPLATES[0].id
  );
  const [customSubject, setCustomSubject] = useState<string>('');
  const [customBody, setCustomBody] = useState<string>('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Commission calculator state
  const [calcUsersCount, setCalcUsersCount] = useState<number>(30);
  const [calcCommissionPct, setCalcCommissionPct] = useState<number>(35);
  const [calcPriceVnd, setCalcPriceVnd] = useState<number>(state.profile.refPriceVnd || 490000);

  // Persist to localStorage whenever state updates
  useEffect(() => {
    savePartnerOutreachState(state);
  }, [state]);

  const scheduleSummary = useMemo(() => getDuePartnerReminders(state), [state]);

  const upcomingGroupedByDate = useMemo(() => {
    const map = new Map<string, PartnerTargetItem[]>();
    for (const p of scheduleSummary.upcoming) {
      const key = p.scheduledDate || 'unscheduled';
      const list = map.get(key) || [];
      list.push(p);
      map.set(key, list);
    }
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [scheduleSummary.upcoming]);

  const selectedPartner = useMemo(
    () => state.partners.find((p) => p.id === selectedPartnerId) || null,
    [state.partners, selectedPartnerId]
  );

  const selectedScript = useMemo(
    () =>
      OUTREACH_SCRIPT_TEMPLATES.find((s) => s.id === selectedScriptId) ||
      OUTREACH_SCRIPT_TEMPLATES[0],
    [selectedScriptId]
  );

  // Regenerate live preview when partner, script, or sender profile changes
  useEffect(() => {
    const subj = selectedScript.subjectTemplate
      ? renderOutreachScript(selectedScript.subjectTemplate, state.profile, selectedPartner)
      : '';
    const body = renderOutreachScript(selectedScript.bodyTemplate, state.profile, selectedPartner);
    setCustomSubject(subj);
    setCustomBody(body);
  }, [selectedScript, selectedPartner, state.profile]);

  const stats = useMemo(() => {
    const total = state.partners.length;
    const g1 = state.partners.filter((p) => p.groupType === 'group1').length;
    const g2 = state.partners.filter((p) => p.groupType === 'group2').length;
    const contacted = state.partners.filter(
      (p) => p.stage !== 'not_contacted' && p.stage !== 'paused'
    ).length;
    const activeTalks = state.partners.filter(
      (p) => p.stage === 'discussing' || p.stage === 'trialing'
    ).length;
    const partnered = state.partners.filter((p) => p.stage === 'partnered').length;
    const doneTasks = state.checklist.filter((c) => c.done).length;
    return {
      total,
      g1,
      g2,
      contacted,
      activeTalks,
      partnered,
      doneTasks,
      totalTasks: state.checklist.length,
    };
  }, [state.partners, state.checklist]);

  const filteredPartners = useMemo(() => {
    if (groupFilter === 'all') return state.partners;
    return state.partners.filter((p) => p.groupType === groupFilter);
  }, [state.partners, groupFilter]);

  const updateProfile = (patch: Partial<OutreachProfileSettings>) => {
    setState((prev) => ({
      ...prev,
      profile: { ...prev.profile, ...patch },
    }));
  };

  const handleRequestBrowserNotifications = async () => {
    if (typeof Notification === 'undefined') {
      onNotify('info', 'Trình duyệt hiện tại không hỗ trợ thông báo nổi — thanh nhắc ngay trên ứng dụng vẫn hoạt động bình thường.');
      return;
    }
    try {
      const perm = await Notification.requestPermission();
      setBrowserNotifPermission(perm);
      if (perm === 'granted') {
        onNotify('success', 'Đã bật thông báo trình duyệt cho lịch gửi đối tác hằng ngày!');
      } else {
        onNotify('info', 'Bạn có thể xem nhắc gửi trực tiếp trên thanh thông báo đầu ứng dụng mỗi ngày.');
      }
    } catch {
      onNotify('info', 'Thanh nhắc gửi hằng ngày trên đầu ứng dụng đã sẵn sàng hoạt động.');
    }
  };

  const handleAutoRescheduleAll = (perDayInput?: number) => {
    const perDay = perDayInput ?? state.profile.dailyBatchSize ?? 2;
    setState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        dailyBatchSize: perDay,
      },
      partners: buildAutoScheduleForPartners(prev.partners, perDay, false),
    }));
    onNotify(
      'success',
      `Đã tự động xếp lịch gửi ${perDay} đối tác/ngày bắt đầu từ hôm nay (Nhóm 1 ưu tiên 20:00 · Nhóm 2 giờ hành chính 09:00).`
    );
  };

  const handleUpdatePartnerSchedule = (
    partnerId: string,
    patch: { scheduledDate?: string; scheduledTime?: string; reminderKind?: PartnerReminderKind }
  ) => {
    setState((prev) => ({
      ...prev,
      partners: prev.partners.map((p) => (p.id === partnerId ? { ...p, ...patch } : p)),
    }));
  };

  const handleMarkSentAndScheduleFollowUp = (partner: PartnerTargetItem) => {
    const todayStr = new Date().toLocaleDateString('vi-VN');
    const isFirstTime = partner.stage === 'not_contacted';
    const nextOffsetDays = isFirstTime ? 3 : 4;
    const nextDateKey = getVnDateKey(nextOffsetDays);
    const nextKind: PartnerReminderKind = isFirstTime ? 'follow_up' : 'check_in';
    const nextStage: PartnerStage = isFirstTime ? 'sent_first' : partner.stage;

    setState((prev) => ({
      ...prev,
      partners: prev.partners.map((p) =>
        p.id === partner.id
          ? {
              ...p,
              stage: nextStage,
              lastContactedAt: todayStr,
              scheduledDate: nextDateKey,
              scheduledTime: p.scheduledTime || (p.groupType === 'group1' ? '20:00' : '09:00'),
              reminderKind: nextKind,
            }
          : p
      ),
    }));

    onNotify(
      'success',
      `Đã ghi nhận gửi "${partner.name}"! Ứng dụng sẽ tự nhắc bạn ${
        isFirstTime ? 'nhắn nhẹ lại sau 3 ngày' : 'chăm sóc lại sau 4 ngày'
      } (${formatDateKeyVi(nextDateKey)}).`
    );
  };

  const handlePostponeToTomorrow = (partner: PartnerTargetItem) => {
    const tomorrowKey = getVnDateKey(1);
    handleUpdatePartnerSchedule(partner.id, { scheduledDate: tomorrowKey });
    onNotify('info', `Đã dời lịch gửi "${partner.name}" sang ngày mai (${formatDateKeyVi(tomorrowKey)}).`);
  };

  const handleAddPartner = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) {
      onNotify('error', 'Vui lòng nhập tên đối tác hoặc tên Admin/Kênh.');
      return;
    }
    const meta = PARTNER_SUBTYPE_META[newSubType];
    const cleanUrl = newWebsiteUrl.trim();
    const item: PartnerTargetItem = {
      id: `partner_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: newName.trim(),
      channelName: newChannel.trim() || newName.trim(),
      groupType: meta.groupType,
      subType: newSubType,
      contactMethod: newContactMethod,
      contactInfo: newContactInfo.trim() || 'Chưa ghi chú thông tin liên hệ',
      websiteUrl: cleanUrl
        ? /^https?:\/\//i.test(cleanUrl)
          ? cleanUrl
          : `https://${cleanUrl}`
        : undefined,
      commissionPct: Math.max(5, Math.min(70, Number(newCommission) || 35)),
      stage: 'not_contacted',
      note: newNote.trim(),
      createdAt: Date.now(),
    };
    setState((prev) => {
      const withNew = buildAutoScheduleForPartners(
        [item, ...prev.partners],
        prev.profile.dailyBatchSize || 2,
        true
      );
      return {
        ...prev,
        partners: withNew,
      };
    });
    setSelectedPartnerId(item.id);
    setNewName('');
    setNewChannel('');
    setNewContactInfo('');
    setNewWebsiteUrl('');
    setNewNote('');
    setShowAddForm(false);
    onNotify('success', `Đã thêm "${item.name}" và tự động xếp vào lịch gửi hằng ngày.`);
  };

  const handleStageChange = (partnerId: string, stage: PartnerStage) => {
    const todayStr = new Date().toLocaleDateString('vi-VN');
    setState((prev) => ({
      ...prev,
      partners: prev.partners.map((p) => {
        if (p.id !== partnerId) return p;
        const next: PartnerTargetItem = {
          ...p,
          stage,
          lastContactedAt: stage !== 'not_contacted' ? todayStr : p.lastContactedAt,
        };
        if (stage === 'sent_first' && p.stage === 'not_contacted') {
          next.scheduledDate = getVnDateKey(3);
          next.reminderKind = 'follow_up';
        }
        return next;
      }),
    }));
  };

  const handleDeletePartner = (partnerId: string) => {
    setState((prev) => {
      const dismissed = new Set(prev.dismissedPresetIds || []);
      dismissed.add(partnerId);
      return {
        ...prev,
        partners: prev.partners.filter((p) => p.id !== partnerId),
        dismissedPresetIds: Array.from(dismissed),
      };
    });
    if (selectedPartnerId === partnerId) {
      setSelectedPartnerId('');
    }
    onNotify('info', 'Đã xóa đối tác khỏi danh sách.');
  };

  const handleOpenScriptForPartner = (partner: PartnerTargetItem) => {
    setSelectedPartnerId(partner.id);
    // Automatically open Follow-up script when it's a follow-up reminder, otherwise match best intro script
    if (partner.reminderKind === 'follow_up' || partner.stage === 'sent_first') {
      setSelectedScriptId('script_followup');
    } else if (partner.stage === 'discussing' || partner.stage === 'trialing') {
      setSelectedScriptId('script_close_deal');
    } else {
      const matched =
        OUTREACH_SCRIPT_TEMPLATES.find((s) => s.subTypeHint === partner.subType) ||
        OUTREACH_SCRIPT_TEMPLATES.find((s) => s.groupType === partner.groupType) ||
        OUTREACH_SCRIPT_TEMPLATES[0];
      setSelectedScriptId(matched.id);
    }
    setSubView('scripts');
  };

  const handleCopyText = async (key: string, text: string, successMsg: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1800);
      onNotify('success', successMsg);
    } catch {
      onNotify('error', 'Trình duyệt chặn tự sao chép — bạn hãy bôi đen và nhấn Ctrl+C nhé.');
    }
  };

  const handleToggleChecklist = (id: string) => {
    setState((prev) => ({
      ...prev,
      checklist: prev.checklist.map((item) =>
        item.id === id ? { ...item, done: !item.done } : item
      ),
    }));
  };

  const handleResetChecklist = () => {
    setState((prev) => ({
      ...prev,
      checklist: DEFAULT_OUTREACH_CHECKLIST.map((item) => ({ ...item, done: false })),
    }));
    onNotify('info', 'Đã đặt lại tiến độ lộ trình 4 tuần.');
  };

  const grossRevenue = calcUsersCount * calcPriceVnd;
  const partnerShare = Math.round(grossRevenue * (calcCommissionPct / 100));
  const founderNet = grossRevenue - partnerShare;

  return (
    <div className="space-y-4">
      {/* Hero Banner & Quick Stats */}
      <div className="rounded-2xl border border-emerald-200 bg-gradient-to-r from-emerald-50 via-teal-50/70 to-sky-50/60 p-4 space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="space-y-1">
            <h3 className="text-sm sm:text-base font-extrabold text-emerald-950 flex items-center gap-2">
              <Handshake className="w-5 h-5 text-emerald-600 shrink-0" />
              <span>
                Kế Hoạch &amp; Lịch Gửi Đối Tác Việt Nam (Nhóm 1 &amp; Nhóm 2 · {stats.total} đối tác chất lượng)
              </span>
            </h3>
            <p className="text-xs text-emerald-900/80 leading-relaxed">
              Ứng dụng tự chia lịch gửi đều 2–3 đối tác/ngày, nhắc ngay trên đầu trang mỗi ngày và tự hẹn nhắc nhẹ lại sau 3 ngày khi bạn bấm đã gửi (100% miễn phí 0đ, lưu ngay trên máy).
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => updateProfile({ remindersEnabled: !state.profile.remindersEnabled })}
              className={`px-3 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition border ${
                state.profile.remindersEnabled
                  ? 'bg-emerald-600 text-white border-emerald-600 hover:bg-emerald-700'
                  : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
              }`}
              title="Bật hoặc tắt thanh nhắc gửi đối tác hằng ngày trên ứng dụng"
            >
              {state.profile.remindersEnabled ? (
                <Bell className="w-3.5 h-3.5" />
              ) : (
                <BellOff className="w-3.5 h-3.5" />
              )}
              <span>{state.profile.remindersEnabled ? 'Đang bật nhắc hằng ngày' : 'Đã tắt nhắc'}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowProfileEditor((v) => !v)}
              className="px-3 py-2 rounded-xl bg-white hover:bg-emerald-50 text-emerald-800 border border-emerald-300 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition"
            >
              <Settings2 className="w-3.5 h-3.5" />
              <span>Hồ sơ &amp; Zalo gửi đi</span>
              {showProfileEditor ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        </div>

        {/* KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <button
            type="button"
            onClick={() => setSubView('schedule')}
            className="text-left rounded-xl bg-white/95 border border-amber-300 px-3 py-2 hover:bg-amber-50/70 transition cursor-pointer"
          >
            <div className="text-[11px] font-bold text-amber-800 flex items-center gap-1">
              <Bell className="w-3 h-3" />
              <span>Cần gửi hôm nay</span>
            </div>
            <div className="text-base font-black text-amber-700">
              {scheduleSummary.dueTodayOrOverdue.length}{' '}
              <span className="text-[11px] font-semibold text-slate-500">
                · Sắp tới: {scheduleSummary.upcoming.length}
              </span>
            </div>
          </button>
          <div className="rounded-xl bg-white/90 border border-emerald-200/70 px-3 py-2">
            <div className="text-[11px] font-bold text-slate-500">Đối tác chất lượng VN</div>
            <div className="text-base font-black text-slate-900">
              {stats.total}{' '}
              <span className="text-[11px] font-semibold text-slate-500">
                (N1: {stats.g1} · N2: {stats.g2})
              </span>
            </div>
          </div>
          <div className="rounded-xl bg-white/90 border border-sky-200/70 px-3 py-2">
            <div className="text-[11px] font-bold text-slate-500">Đã gửi / Đang trao đổi</div>
            <div className="text-base font-black text-sky-700">
              {stats.contacted}{' '}
              <span className="text-[11px] font-semibold text-slate-500">
                · Trao đổi: {stats.activeTalks}
              </span>
            </div>
          </div>
          <div className="rounded-xl bg-white/90 border border-emerald-200/70 px-3 py-2">
            <div className="text-[11px] font-bold text-slate-500">Đã chốt hợp tác</div>
            <div className="text-base font-black text-emerald-700">
              {stats.partnered}{' '}
              <span className="text-[11px] font-semibold text-slate-500">
                · Việc: {stats.doneTasks}/{stats.totalTasks}
              </span>
            </div>
          </div>
        </div>

        {/* Collapsible Sender Profile Editor */}
        {showProfileEditor && (
          <div className="rounded-xl bg-white border border-emerald-200 p-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <label className="space-y-1">
              <span className="text-[11px] font-bold text-slate-700">Tên của bạn</span>
              <input
                type="text"
                value={state.profile.senderName}
                onChange={(e) => updateProfile({ senderName: e.target.value })}
                className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs font-medium text-slate-900 focus:outline-none focus:border-emerald-500"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-bold text-slate-700">Số Zalo / Điện thoại liên hệ</span>
              <input
                type="text"
                value={state.profile.zaloPhone}
                onChange={(e) => updateProfile({ zaloPhone: e.target.value })}
                placeholder="VD: 09xx.xxx.xxx"
                className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs font-medium text-slate-900 focus:outline-none focus:border-emerald-500"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-bold text-slate-700">Email nhận phản hồi</span>
              <input
                type="email"
                value={state.profile.email}
                onChange={(e) => updateProfile({ email: e.target.value })}
                className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs font-medium text-slate-900 focus:outline-none focus:border-emerald-500"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-bold text-slate-700">Link ứng dụng gửi đối tác</span>
              <input
                type="text"
                value={state.profile.appUrl}
                onChange={(e) => updateProfile({ appUrl: e.target.value })}
                className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs font-medium text-slate-900 focus:outline-none focus:border-emerald-500"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-bold text-slate-700">Hoa hồng mặc định N1 / N2 (%)</span>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={10}
                  max={60}
                  value={state.profile.group1CommissionPct}
                  onChange={(e) =>
                    updateProfile({ group1CommissionPct: Number(e.target.value) || 35 })
                  }
                  className="w-1/2 h-9 px-3 rounded-lg border border-slate-300 text-xs font-bold text-slate-900"
                  title="Hoa hồng Nhóm 1 (%)"
                />
                <input
                  type="number"
                  min={10}
                  max={60}
                  value={state.profile.group2CommissionPct}
                  onChange={(e) =>
                    updateProfile({ group2CommissionPct: Number(e.target.value) || 35 })
                  }
                  className="w-1/2 h-9 px-3 rounded-lg border border-slate-300 text-xs font-bold text-slate-900"
                  title="Hoa hồng Nhóm 2 (%)"
                />
              </div>
            </label>
            <label className="space-y-1">
              <span className="text-[11px] font-bold text-slate-700">Giá gói năm tham khảo (đ)</span>
              <input
                type="number"
                step={10000}
                value={state.profile.refPriceVnd}
                onChange={(e) => {
                  const v = Number(e.target.value) || 490000;
                  updateProfile({ refPriceVnd: v });
                  setCalcPriceVnd(v);
                }}
                className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs font-bold text-slate-900"
              />
            </label>
          </div>
        )}
      </div>

      {/* Sub-navigation Switcher */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          {
            id: 'schedule' as const,
            label: '1. Lịch Gửi & Nhắc Hẹn',
            icon: CalendarClock,
            badge: scheduleSummary.dueTodayOrOverdue.length,
          },
          {
            id: 'targets' as const,
            label: `2. Danh sách Đối tác (${stats.total})`,
            icon: Users,
            badge: 0,
          },
          {
            id: 'scripts' as const,
            label: '3. Mẫu Tin nhắn & Email',
            icon: MessageSquareText,
            badge: 0,
          },
          {
            id: 'roadmap' as const,
            label: `4. Lộ trình 4 Tuần (${stats.doneTasks}/${stats.totalTasks}) & Tính Hoa hồng`,
            icon: ListChecks,
            badge: 0,
          },
        ].map((item) => {
          const Icon = item.icon;
          const active = subView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSubView(item.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition ${
                active
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'bg-white text-slate-700 border border-slate-300 hover:bg-emerald-50 hover:text-emerald-800'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
              {item.badge > 0 && (
                <span
                  className={`px-1.5 py-0.5 rounded-md text-[10px] font-black ${
                    active ? 'bg-amber-300 text-slate-950' : 'bg-amber-400 text-slate-950'
                  }`}
                >
                  {item.badge} hôm nay
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ================= SUB-VIEW 1: DAILY SCHEDULE & REMINDERS ================= */}
      {subView === 'schedule' && (
        <div className="space-y-4">
          {/* Scheduler Toolbar */}
          <div className="rounded-2xl border border-slate-200 bg-white p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-800">
                <CalendarDays className="w-4 h-4 text-emerald-600" />
                <span>Nhịp gửi mỗi ngày:</span>
              </div>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => handleAutoRescheduleAll(n)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-extrabold cursor-pointer transition ${
                      (state.profile.dailyBatchSize || 2) === n
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                    }`}
                  >
                    {n} đối tác/ngày
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {browserNotifPermission !== 'granted' && browserNotifPermission !== 'unsupported' && (
                <button
                  type="button"
                  onClick={handleRequestBrowserNotifications}
                  className="px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition"
                >
                  <Bell className="w-3.5 h-3.5" />
                  <span>Bật thông báo trình duyệt</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => handleAutoRescheduleAll(state.profile.dailyBatchSize || 2)}
                className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Xếp lại lịch từ hôm nay</span>
              </button>
            </div>
          </div>

          {/* DUE TODAY & OVERDUE SECTION */}
          <div className="rounded-2xl border-2 border-amber-300 bg-amber-50/40 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-sm font-black text-amber-950 flex items-center gap-2">
                  <Bell className="w-4 h-4 text-amber-600" />
                  <span>
                    Việc cần gửi HÔM NAY ({formatDateKeyVi(scheduleSummary.todayKey)}) —{' '}
                    {scheduleSummary.dueTodayOrOverdue.length} đối tác
                  </span>
                </h4>
                <p className="text-xs text-amber-900/80 mt-0.5">
                  Chỉ cần bấm <strong>Mở tin nhắn gửi ngay</strong> → Sao chép &amp; gửi → rồi bấm{' '}
                  <strong>Đã gửi xong</strong> để ứng dụng tự đặt lịch nhắc nhẹ sau 3 ngày.
                </p>
              </div>
            </div>

            {scheduleSummary.dueTodayOrOverdue.length === 0 ? (
              <div className="rounded-xl bg-white border border-emerald-200 p-4 text-center space-y-1.5">
                <CheckCircle2 className="w-7 h-7 text-emerald-600 mx-auto" />
                <div className="text-sm font-extrabold text-emerald-900">
                  Tuyệt vời! Bạn đã hoàn thành hết lịch gửi đối tác của hôm nay.
                </div>
                <p className="text-xs text-slate-600">
                  Các đối tác tiếp theo đã được xếp sẵn bên dưới — ngày mai mở ứng dụng sẽ tự động nhắc bạn.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                {scheduleSummary.dueTodayOrOverdue.map((partner) => {
                  const isOverdue =
                    Boolean(partner.scheduledDate) &&
                    partner.scheduledDate! < scheduleSummary.todayKey;
                  const kind = partner.reminderKind || 'first_send';
                  const subMeta = PARTNER_SUBTYPE_META[partner.subType];
                  return (
                    <div
                      key={partner.id}
                      className="rounded-2xl border border-amber-200 bg-white p-3.5 space-y-2.5 shadow-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`px-2 py-0.5 rounded-md text-[10px] font-black border ${
                                isOverdue
                                  ? 'bg-rose-100 text-rose-800 border-rose-300'
                                  : 'bg-amber-100 text-amber-900 border-amber-300'
                              }`}
                            >
                              {isOverdue
                                ? `Quá hạn (${formatDateKeyVi(partner.scheduledDate)})`
                                : `Hôm nay · ${partner.scheduledTime || '20:00'}`}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold border ${
                                kind === 'follow_up'
                                  ? 'bg-purple-50 text-purple-800 border-purple-200'
                                  : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              }`}
                            >
                              {REMINDER_KIND_LABELS[kind]}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold border ${
                                partner.groupType === 'group1'
                                  ? 'bg-teal-50 text-teal-800 border-teal-200'
                                  : 'bg-indigo-50 text-indigo-800 border-indigo-200'
                              }`}
                            >
                              {partner.groupType === 'group1' ? 'Nhóm 1' : 'Nhóm 2'} · Chia{' '}
                              {partner.commissionPct}%
                            </span>
                          </div>
                          <h5 className="text-sm font-extrabold text-slate-900 leading-snug">
                            {partner.name}
                          </h5>
                          <div className="text-xs font-semibold text-slate-600">
                            {partner.channelName}{' '}
                            <span className="text-slate-400">({subMeta.label})</span>
                          </div>
                        </div>
                      </div>

                      <div className="text-[11.5px] text-slate-600 space-y-1">
                        <div>
                          <strong className="text-slate-700">{partner.contactMethod}:</strong>{' '}
                          {partner.contactInfo}
                        </div>
                        {partner.websiteUrl && (
                          <div>
                            <a
                              href={partner.websiteUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-blue-600 hover:text-blue-800 font-bold underline"
                            >
                              <ExternalLink className="w-3 h-3" />
                              <span>Mở trang {partner.websiteUrl.replace(/^https?:\/\//, '')}</span>
                            </a>
                          </div>
                        )}
                      </div>

                      {/* Quick Reschedule Inline */}
                      <div className="flex flex-wrap items-center gap-2 pt-1.5 border-t border-slate-100">
                        <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600">
                          <Clock className="w-3.5 h-3.5 text-slate-400" />
                          <input
                            type="date"
                            value={partner.scheduledDate || scheduleSummary.todayKey}
                            onChange={(e) =>
                              handleUpdatePartnerSchedule(partner.id, {
                                scheduledDate: e.target.value,
                              })
                            }
                            aria-label="Đổi ngày gửi"
                            className="h-7 px-2 rounded-lg border border-slate-200 bg-slate-50 text-[11px] font-bold text-slate-800"
                          />
                          <input
                            type="time"
                            value={partner.scheduledTime || '20:00'}
                            onChange={(e) =>
                              handleUpdatePartnerSchedule(partner.id, {
                                scheduledTime: e.target.value,
                              })
                            }
                            aria-label="Đổi giờ gửi"
                            className="h-7 px-2 rounded-lg border border-slate-200 bg-slate-50 text-[11px] font-bold text-slate-800"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => handlePostponeToTomorrow(partner)}
                          className="ml-auto text-[11px] font-bold text-slate-500 hover:text-slate-800 underline cursor-pointer"
                        >
                          Dời sang mai
                        </button>
                      </div>

                      {/* Primary Action Buttons */}
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => handleOpenScriptForPartner(partner)}
                          className="flex-1 min-w-[160px] h-9 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer transition"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>Mở tin nhắn gửi ngay</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMarkSentAndScheduleFollowUp(partner)}
                          className="flex-1 min-w-[165px] h-9 px-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer transition"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Đã gửi → Hẹn nhắc +3 ngày</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* UPCOMING SCHEDULE BY DAY */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h4 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                  <CalendarClock className="w-4 h-4 text-indigo-600" />
                  <span>
                    Lịch gửi tự động các ngày sắp tới ({scheduleSummary.upcoming.length} đối tác)
                  </span>
                </h4>
                <p className="text-xs text-slate-500">
                  Mỗi ngày ứng dụng chỉ xếp {state.profile.dailyBatchSize || 2} đối tác để bạn gửi thật thảnh thơi, không bị ngộp và không lo bị khóa tài khoản.
                </p>
              </div>
            </div>

            {upcomingGroupedByDate.length === 0 ? (
              <div className="text-xs text-slate-500 py-4 text-center">
                Chưa có lịch gửi cho các ngày tới. Bấm <strong>Xếp lại lịch từ hôm nay</strong> để tạo lịch mới.
              </div>
            ) : (
              <div className="space-y-2.5">
                {upcomingGroupedByDate.map(([dateKey, items]) => (
                  <div
                    key={dateKey}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-black text-indigo-900">
                        {formatDateKeyVi(dateKey)}
                      </span>
                      <span className="text-[11px] font-bold text-slate-500">
                        {items.length} đối tác dự kiến
                      </span>
                    </div>
                    <div className="space-y-1.5">
                      {items.map((partner) => {
                        const kind = partner.reminderKind || 'first_send';
                        return (
                          <div
                            key={partner.id}
                            className="rounded-xl bg-white border border-slate-200 px-3 py-2 flex flex-wrap items-center justify-between gap-2"
                          >
                            <div className="min-w-0 flex-1 space-y-0.5">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="text-[10.5px] font-black text-slate-600">
                                  {partner.scheduledTime || '20:00'}
                                </span>
                                <span
                                  className={`px-1.5 py-0.5 rounded text-[10px] font-extrabold ${
                                    partner.groupType === 'group1'
                                      ? 'bg-emerald-50 text-emerald-800'
                                      : 'bg-indigo-50 text-indigo-800'
                                  }`}
                                >
                                  {partner.groupType === 'group1' ? 'Nhóm 1' : 'Nhóm 2'}
                                </span>
                                <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-600">
                                  {REMINDER_KIND_LABELS[kind]}
                                </span>
                                <span className="text-xs font-extrabold text-slate-900 truncate">
                                  {partner.name}
                                </span>
                              </div>
                              <div className="text-[11px] text-slate-500 flex flex-wrap items-center gap-2">
                                <span>{partner.channelName}</span>
                                {partner.websiteUrl && (
                                  <a
                                    href={partner.websiteUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-blue-600 hover:underline inline-flex items-center gap-0.5 font-semibold"
                                  >
                                    <ExternalLink className="w-3 h-3" />
                                    <span>{partner.websiteUrl.replace(/^https?:\/\//, '')}</span>
                                  </a>
                                )}
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <input
                                type="date"
                                value={partner.scheduledDate || ''}
                                onChange={(e) =>
                                  handleUpdatePartnerSchedule(partner.id, {
                                    scheduledDate: e.target.value,
                                  })
                                }
                                aria-label="Đổi ngày gửi"
                                className="h-7 px-2 rounded-lg border border-slate-200 bg-slate-50 text-[11px] font-bold text-slate-700"
                              />
                              <button
                                type="button"
                                onClick={() => handleOpenScriptForPartner(partner)}
                                className="h-7 px-2.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer transition"
                              >
                                <span>Gửi trước</span>
                                <ArrowRight className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================= SUB-VIEW 2: PARTNER CRM LIST ================= */}
      {subView === 'targets' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: 'all' as const, label: `Tất cả (${stats.total})` },
                { id: 'group1' as const, label: `Nhóm 1 · Cộng đồng & GV cốt cán (${stats.g1})` },
                { id: 'group2' as const, label: `Nhóm 2 · Web & Kênh giáo án VN (${stats.g2})` },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setGroupFilter(f.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition ${
                    groupFilter === f.id
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setShowAddForm((v) => !v)}
              className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition"
            >
              <Plus className="w-4 h-4" />
              <span>Thêm đối tác mới</span>
            </button>
          </div>

          {showAddForm && (
            <form
              onSubmit={handleAddPartner}
              className="rounded-2xl border border-blue-200 bg-blue-50/60 p-4 space-y-3"
            >
              <div className="text-xs font-extrabold text-blue-950">
                Thêm đối tác Nhóm 1 hoặc Nhóm 2 (sẽ tự động xếp vào lịch gửi hằng ngày)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Tên đối tác / Admin (VD: Thầy Nam — Admin nhóm GDTC)"
                  className="h-9 px-3 rounded-lg bg-white border border-slate-300 text-xs font-medium text-slate-900"
                />
                <input
                  type="text"
                  value={newChannel}
                  onChange={(e) => setNewChannel(e.target.value)}
                  placeholder="Tên Nhóm FB / Kênh / Website"
                  className="h-9 px-3 rounded-lg bg-white border border-slate-300 text-xs font-medium text-slate-900"
                />
                <select
                  value={newSubType}
                  onChange={(e) => {
                    const next = e.target.value as PartnerSubType;
                    setNewSubType(next);
                    const g = PARTNER_SUBTYPE_META[next].groupType;
                    setNewCommission(
                      g === 'group2'
                        ? state.profile.group2CommissionPct
                        : state.profile.group1CommissionPct
                    );
                  }}
                  className="h-9 px-3 rounded-lg bg-white border border-slate-300 text-xs font-bold text-slate-900"
                >
                  {(Object.keys(PARTNER_SUBTYPE_META) as PartnerSubType[]).map((k) => (
                    <option key={k} value={k}>
                      {PARTNER_SUBTYPE_META[k].groupType === 'group1' ? '[Nhóm 1] ' : '[Nhóm 2] '}
                      {PARTNER_SUBTYPE_META[k].label}
                    </option>
                  ))}
                </select>
                <select
                  value={newContactMethod}
                  onChange={(e) =>
                    setNewContactMethod(e.target.value as PartnerTargetItem['contactMethod'])
                  }
                  className="h-9 px-3 rounded-lg bg-white border border-slate-300 text-xs font-bold text-slate-900"
                >
                  <option value="Facebook">Liên hệ qua Facebook / Messenger</option>
                  <option value="Zalo">Liên hệ qua Zalo</option>
                  <option value="Email">Liên hệ qua Email</option>
                  <option value="TikTok/YouTube">Liên hệ qua TikTok / YouTube</option>
                </select>
                <input
                  type="text"
                  value={newContactInfo}
                  onChange={(e) => setNewContactInfo(e.target.value)}
                  placeholder="Link Facebook / SĐT Zalo / Email đối tác"
                  className="h-9 px-3 rounded-lg bg-white border border-slate-300 text-xs font-medium text-slate-900"
                />
                <input
                  type="text"
                  value={newWebsiteUrl}
                  onChange={(e) => setNewWebsiteUrl(e.target.value)}
                  placeholder="Link Website / Fanpage (không bắt buộc)"
                  className="h-9 px-3 rounded-lg bg-white border border-slate-300 text-xs font-medium text-slate-900"
                />
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-bold text-slate-700 shrink-0">Hoa hồng:</span>
                  <input
                    type="number"
                    min={10}
                    max={60}
                    value={newCommission}
                    onChange={(e) => setNewCommission(Number(e.target.value) || 35)}
                    className="w-20 h-9 px-2.5 rounded-lg bg-white border border-slate-300 text-xs font-bold text-slate-900"
                  />
                  <span className="text-xs font-bold text-slate-700">%</span>
                </div>
                <input
                  type="text"
                  value={newNote}
                  onChange={(e) => setNewNote(e.target.value)}
                  placeholder="Ghi chú ngắn (VD: Đã quen qua nhóm chuyên môn / nhóm có 12.000 thành viên...)"
                  className="flex-1 min-w-[220px] h-9 px-3 rounded-lg bg-white border border-slate-300 text-xs font-medium text-slate-900"
                />
              </div>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-700 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold cursor-pointer"
                >
                  Lưu &amp; Xếp lịch
                </button>
              </div>
            </form>
          )}

          {/* Partner Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {filteredPartners.map((partner) => {
              const subMeta = PARTNER_SUBTYPE_META[partner.subType];
              const stageMeta = PARTNER_STAGE_META[partner.stage];
              return (
                <div
                  key={partner.id}
                  className="rounded-2xl border border-slate-200 bg-white p-3.5 space-y-2.5 hover:border-emerald-300 transition shadow-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold border ${
                            partner.groupType === 'group1'
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : 'bg-indigo-50 text-indigo-800 border-indigo-200'
                          }`}
                        >
                          {partner.groupType === 'group1' ? 'Nhóm 1' : 'Nhóm 2'}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${subMeta.badgeClass}`}
                        >
                          {subMeta.label}
                        </span>
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-amber-50 text-amber-800 border border-amber-200">
                          Chia {partner.commissionPct}%
                        </span>
                        {partner.scheduledDate &&
                          partner.stage !== 'partnered' &&
                          partner.stage !== 'paused' && (
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-sky-50 text-sky-800 border border-sky-200 inline-flex items-center gap-1">
                              <CalendarClock className="w-3 h-3" />
                              <span>
                                {formatDateKeyVi(partner.scheduledDate)}{' '}
                                {partner.scheduledTime ? `· ${partner.scheduledTime}` : ''}
                              </span>
                            </span>
                          )}
                      </div>
                      <h4 className="text-sm font-extrabold text-slate-900 leading-snug">
                        {partner.name}
                      </h4>
                      <div className="text-xs font-semibold text-slate-600">
                        {partner.channelName}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeletePartner(partner.id)}
                      title="Xóa đối tác này"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="text-[11.5px] text-slate-600 space-y-1">
                    <div>
                      <strong className="text-slate-700">{partner.contactMethod}:</strong>{' '}
                      {partner.contactInfo}
                    </div>
                    {partner.websiteUrl && (
                      <div>
                        <a
                          href={partner.websiteUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-blue-600 hover:text-blue-800 font-bold underline"
                        >
                          <ExternalLink className="w-3 h-3" />
                          <span>Truy cập {partner.websiteUrl.replace(/^https?:\/\//, '')}</span>
                        </a>
                      </div>
                    )}
                    {partner.note && (
                      <div className="text-slate-500 leading-relaxed">{partner.note}</div>
                    )}
                    {partner.lastContactedAt && (
                      <div className="text-[10.5px] text-emerald-700 font-semibold">
                        Cập nhật liên hệ gần nhất: {partner.lastContactedAt}
                      </div>
                    )}
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <select
                        value={partner.stage}
                        onChange={(e) =>
                          handleStageChange(partner.id, e.target.value as PartnerStage)
                        }
                        aria-label="Trạng thái tiếp cận"
                        className={`h-8 px-2.5 rounded-lg border text-[11px] font-extrabold cursor-pointer ${stageMeta.badgeClass}`}
                      >
                        {(Object.keys(PARTNER_STAGE_META) as PartnerStage[]).map((st) => (
                          <option key={st} value={st} className="bg-white text-slate-900">
                            {PARTNER_STAGE_META[st].label}
                          </option>
                        ))}
                      </select>

                      <input
                        type="date"
                        value={partner.scheduledDate || ''}
                        onChange={(e) =>
                          handleUpdatePartnerSchedule(partner.id, {
                            scheduledDate: e.target.value,
                          })
                        }
                        title="Chọn ngày hẹn gửi"
                        className="h-8 px-2 rounded-lg border border-slate-200 bg-slate-50 text-[11px] font-bold text-slate-700"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => handleOpenScriptForPartner(partner)}
                      className="h-8 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition"
                    >
                      <Send className="w-3 h-3" />
                      <span>Tạo tin nhắn gửi ngay</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ================= SUB-VIEW 3: PERSONALIZED SCRIPTS ================= */}
      {subView === 'scripts' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left selector */}
          <div className="lg:col-span-5 space-y-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-3.5 space-y-2">
              <label className="block text-xs font-extrabold text-slate-800">
                Bước 1: Chọn đối tác muốn gửi tin
              </label>
              <select
                value={selectedPartnerId}
                onChange={(e) => setSelectedPartnerId(e.target.value)}
                className="w-full h-9 px-3 rounded-xl border border-slate-300 bg-slate-50 text-xs font-bold text-slate-900"
              >
                <option value="">-- Mẫu chung (chưa gắn đối tác cụ thể) --</option>
                {state.partners.map((p) => (
                  <option key={p.id} value={p.id}>
                    [{p.groupType === 'group1' ? 'Nhóm 1' : 'Nhóm 2'}] {p.name} (Chia{' '}
                    {p.commissionPct}%)
                  </option>
                ))}
              </select>

              {selectedPartner && (
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-2.5 text-[11px] text-slate-700 space-y-1">
                  <div>
                    <strong>Kênh liên hệ ({selectedPartner.contactMethod}):</strong>{' '}
                    {selectedPartner.contactInfo}
                  </div>
                  {selectedPartner.websiteUrl && (
                    <a
                      href={selectedPartner.websiteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-blue-600 hover:underline font-bold"
                    >
                      <ExternalLink className="w-3 h-3" />
                      <span>Mở nhanh {selectedPartner.websiteUrl.replace(/^https?:\/\//, '')}</span>
                    </a>
                  )}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-3.5 space-y-2">
              <div className="text-xs font-extrabold text-slate-800">
                Bước 2: Chọn tình huống / kịch bản mẫu (6 mẫu chuẩn)
              </div>
              <div className="space-y-1.5">
                {OUTREACH_SCRIPT_TEMPLATES.map((tpl) => {
                  const active = tpl.id === selectedScriptId;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => setSelectedScriptId(tpl.id)}
                      className={`w-full text-left p-2.5 rounded-xl border transition cursor-pointer ${
                        active
                          ? 'bg-emerald-50 border-emerald-400 text-emerald-950 shadow-xs'
                          : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-800'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold leading-snug">{tpl.title}</span>
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-600 shrink-0">
                          {tpl.channelLabel}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right live editable preview & 1-click actions */}
          <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-4 space-y-3 flex flex-col">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-emerald-600" />
                  <span>{selectedScript.title}</span>
                </h4>
                <p className="text-[11px] text-amber-800 font-semibold mt-0.5">
                  {selectedScript.tip}
                </p>
              </div>
            </div>

            {selectedScript.subjectTemplate && (
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-slate-600">Tiêu đề Email:</span>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopyText('subject', customSubject, 'Đã sao chép tiêu đề Email!')
                    }
                    className="text-[11px] font-bold text-blue-600 hover:text-blue-800 inline-flex items-center gap-1 cursor-pointer"
                  >
                    {copiedKey === 'subject' ? (
                      <Check className="w-3 h-3" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                    <span>{copiedKey === 'subject' ? 'Đã chép' : 'Chép tiêu đề'}</span>
                  </button>
                </div>
                <input
                  type="text"
                  value={customSubject}
                  onChange={(e) => setCustomSubject(e.target.value)}
                  className="w-full h-9 px-3 rounded-xl border border-slate-300 bg-slate-50 text-xs font-bold text-slate-900"
                />
              </div>
            )}

            <div className="space-y-1 flex-1 flex flex-col">
              <span className="text-[11px] font-bold text-slate-600">
                Nội dung đã điền sẵn tên đối tác &amp; hoa hồng (bạn có thể sửa thêm trước khi gửi):
              </span>
              <textarea
                rows={13}
                value={customBody}
                onChange={(e) => setCustomBody(e.target.value)}
                className="w-full flex-1 p-3 rounded-xl border border-slate-300 bg-slate-50/70 text-xs text-slate-900 leading-relaxed focus:outline-none focus:border-emerald-500 font-sans"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    handleCopyText(
                      'body',
                      customSubject ? `Tiêu đề: ${customSubject}\n\n${customBody}` : customBody,
                      'Đã sao chép toàn bộ nội dung! Bạn chỉ cần dán vào Zalo / Messenger / Email.'
                    )
                  }
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition"
                >
                  {copiedKey === 'body' ? (
                    <Check className="w-4 h-4" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                  <span>{copiedKey === 'body' ? 'Đã sao chép!' : 'Sao chép tin nhắn ngay'}</span>
                </button>

                {selectedScript.subjectTemplate && (
                  <a
                    href={`mailto:?subject=${encodeURIComponent(customSubject)}&body=${encodeURIComponent(customBody)}`}
                    className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 transition"
                  >
                    <Mail className="w-4 h-4" />
                    <span>Mở trình gửi Email</span>
                  </a>
                )}
              </div>

              {selectedPartner &&
                selectedPartner.stage !== 'partnered' &&
                selectedPartner.stage !== 'paused' && (
                  <button
                    type="button"
                    onClick={() => handleMarkSentAndScheduleFollowUp(selectedPartner)}
                    className="px-3 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-900 border border-sky-300 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-sky-600" />
                    <span>Đã gửi xong → Tự hẹn nhắc +3 ngày</span>
                  </button>
                )}
            </div>
          </div>
        </div>
      )}

      {/* ================= SUB-VIEW 4: 4-WEEK ROADMAP & COMMISSION CALCULATOR ================= */}
      {subView === 'roadmap' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* 4-week checklist */}
          <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h4 className="text-sm font-extrabold text-slate-900">
                  Lộ trình 4 Tuần Nhẹ Nhàng (Mỗi ngày chỉ cần 15 phút)
                </h4>
                <p className="text-xs text-slate-500">
                  Bấm tích vào từng việc khi hoàn thành — làm đều mỗi ngày 2–3 đối tác sẽ ra kết quả rất bền.
                </p>
              </div>
              <button
                type="button"
                onClick={handleResetChecklist}
                title="Đặt lại checklist"
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-[11px] font-bold text-slate-600 inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Làm lại</span>
              </button>
            </div>

            {([1, 2, 3, 4] as const).map((weekNum) => {
              const items = state.checklist.filter((c) => c.week === weekNum);
              const weekTitles: Record<number, string> = {
                1: 'Tuần 1 · Khởi động Nhóm 1 (Hội nhóm FB/Zalo & GV cốt cán)',
                2: 'Tuần 2 · Nhắc nhẹ +3 ngày & Kích hoạt 2–3 Cộng tác viên đầu tiên',
                3: 'Tuần 3 · Mở rộng sang Nhóm 2 (Website & Shop giáo án chất lượng VN)',
                4: 'Tuần 4 · Chăm sóc & Đối soát hoa hồng minh bạch',
              };
              return (
                <div
                  key={weekNum}
                  className="rounded-xl border border-slate-200 bg-slate-50/60 p-3 space-y-2"
                >
                  <div className="text-xs font-extrabold text-slate-800">{weekTitles[weekNum]}</div>
                  <div className="space-y-1.5">
                    {items.map((task) => (
                      <button
                        key={task.id}
                        type="button"
                        onClick={() => handleToggleChecklist(task.id)}
                        className={`w-full text-left p-2.5 rounded-xl border flex items-start gap-2.5 transition cursor-pointer ${
                          task.done
                            ? 'bg-emerald-50/80 border-emerald-200 text-emerald-900'
                            : 'bg-white border-slate-200 hover:border-emerald-300 text-slate-800'
                        }`}
                      >
                        {task.done ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        ) : (
                          <Circle className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                        )}
                        <div className="min-w-0 space-y-0.5">
                          <div
                            className={`text-xs font-bold leading-snug ${
                              task.done ? 'line-through text-emerald-800/80' : ''
                            }`}
                          >
                            {task.title}
                          </div>
                          <div className="text-[11px] text-slate-500 leading-relaxed">
                            {task.detail}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Transparent Commission Calculator */}
          <div className="lg:col-span-5 space-y-3">
            <div className="rounded-2xl border border-indigo-200 bg-indigo-50/50 p-4 space-y-3">
              <div className="flex items-center gap-2">
                <Calculator className="w-5 h-5 text-indigo-600" />
                <h4 className="text-sm font-extrabold text-indigo-950">
                  Bảng Tính Nhanh Chia Sẻ Doanh Thu (Đôi bên cùng có lợi)
                </h4>
              </div>
              <p className="text-xs text-indigo-900/80 leading-relaxed">
                Dùng bảng này để tự tin thương lượng mức chiết khấu với đối tác Nhóm 1 &amp; Nhóm 2 mà không sợ lỗ hay tính nhầm.
              </p>

              <div className="space-y-3 bg-white rounded-xl border border-indigo-200/80 p-3.5">
                <div className="space-y-1">
                  <div className="flex justify-between text-xs font-bold text-slate-700">
                    <span>Số giáo viên đối tác giới thiệu được</span>
                    <span className="text-indigo-700 font-black">{calcUsersCount} giáo viên</span>
                  </div>
                  <input
                    type="range"
                    min={5}
                    max={300}
                    step={5}
                    value={calcUsersCount}
                    onChange={(e) => setCalcUsersCount(Number(e.target.value))}
                    className="w-full accent-indigo-600 cursor-pointer"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-xs font-bold text-slate-700">
                    <span>Tỷ lệ hoa hồng chia cho đối tác</span>
                    <span className="text-amber-700 font-black">{calcCommissionPct}%</span>
                  </div>
                  <input
                    type="range"
                    min={20}
                    max={50}
                    step={5}
                    value={calcCommissionPct}
                    onChange={(e) => setCalcCommissionPct(Number(e.target.value))}
                    className="w-full accent-amber-500 cursor-pointer"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">
                    Giá gói năm áp dụng (VNĐ):
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {[390000, 490000, 590000, 700000].map((price) => (
                      <button
                        key={price}
                        type="button"
                        onClick={() => setCalcPriceVnd(price)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold cursor-pointer transition ${
                          calcPriceVnd === price
                            ? 'bg-indigo-600 text-white'
                            : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                        }`}
                      >
                        {formatVnd(price)}đ
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-600 font-semibold">Tổng doanh thu tạo ra:</span>
                    <span className="font-extrabold text-slate-900">
                      {formatVnd(grossRevenue)} đ
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-amber-800 font-bold">
                      Đối tác nhận ({calcCommissionPct}%):
                    </span>
                    <span className="font-black text-amber-700">
                      {formatVnd(partnerShare)} đ
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-sm pt-1.5 border-t border-dashed border-slate-200">
                    <span className="text-emerald-900 font-extrabold">
                      Bạn thực nhận ({100 - calcCommissionPct}%):
                    </span>
                    <span className="font-black text-emerald-700">
                      {formatVnd(founderNet)} đ
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2">
              <div className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
                <Globe className="w-4 h-4 text-blue-600" />
                <span>3 Nguyên tắc vàng cho người không chuyên kinh doanh</span>
              </div>
              <ul className="text-xs text-slate-600 space-y-1.5 leading-relaxed list-disc pl-4">
                <li>
                  <strong>Tặng dùng thử trước, nói chuyện hợp tác sau:</strong> Khi đối tác tự bấm xuất được 1 file Word đẹp, bạn không cần thuyết phục thêm lời nào.
                </li>
                <li>
                  <strong>Không áp lực doanh số:</strong> Nói rõ với đối tác rằng họ chỉ cần chia sẻ tự nhiên, có lượt đăng ký là nhận hoa hồng minh bạch ngay.
                </li>
                <li>
                  <strong>Gửi đều theo lịch nhắc hằng ngày:</strong> Chỉ cần gửi 2–3 đối tác/ngày, sau 1 tháng bạn đã tiếp cận trọn bộ các đầu mối GDTC &amp; học liệu chất lượng nhất Việt Nam.
                </li>
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
