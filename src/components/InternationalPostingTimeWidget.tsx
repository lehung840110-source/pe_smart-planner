import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Clock,
  Globe,
  Moon,
  Sun,
} from 'lucide-react';
import {
  INTERNATIONAL_REGION_PROFILES,
  InternationalTargetRegionId,
  VIETNAM_TIME_ZONE,
  evaluatePoliteWindow,
  getInternationalRegionById,
  getLocalClockParts,
  getResolvedInternationalGoldenSlots,
} from '../data/internationalPostingTimes';

interface InternationalPostingTimeWidgetProps {
  selectedRegion: InternationalTargetRegionId;
  onChangeRegion: (region: InternationalTargetRegionId) => void;
  /** Optional current datetime-local value in Composer to live-check politeness */
  scheduledDatetimeLocal?: string;
  /** Callback when user clicks a 1-click polite international golden slot */
  onPickScheduleTimestamp?: (timestampMs: number, summaryLabel: string) => void;
  /** Compact layout for Group Engagement panel */
  compact?: boolean;
}

export const InternationalPostingTimeWidget: React.FC<InternationalPostingTimeWidgetProps> = ({
  selectedRegion,
  onChangeRegion,
  scheduledDatetimeLocal,
  onPickScheduleTimestamp,
  compact = false,
}) => {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const region = useMemo(() => getInternationalRegionById(selectedRegion), [selectedRegion]);
  const vnClock = useMemo(() => getLocalClockParts(now, VIETNAM_TIME_ZONE), [now]);
  const liveEval = useMemo(() => evaluatePoliteWindow(now, selectedRegion), [now, selectedRegion]);
  const goldenSlots = useMemo(
    () => getResolvedInternationalGoldenSlots(selectedRegion, now),
    [selectedRegion, now]
  );

  const scheduledEval = useMemo(() => {
    if (!scheduledDatetimeLocal) return null;
    const parsed = new Date(scheduledDatetimeLocal);
    if (!Number.isFinite(parsed.getTime())) return null;
    return evaluatePoliteWindow(parsed, selectedRegion);
  }, [scheduledDatetimeLocal, selectedRegion]);

  const statusStyles = {
    ideal: {
      container: 'bg-emerald-50 border-emerald-200 text-emerald-900',
      badge: 'bg-emerald-600 text-white',
      icon: <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />,
    },
    class_busy: {
      container: 'bg-amber-50 border-amber-200 text-amber-950',
      badge: 'bg-amber-500 text-white',
      icon: <Sun className="w-3.5 h-3.5 text-amber-600 shrink-0" />,
    },
    quiet_night: {
      container: 'bg-rose-50 border-rose-200 text-rose-950',
      badge: 'bg-rose-600 text-white',
      icon: <Moon className="w-3.5 h-3.5 text-rose-600 shrink-0" />,
    },
  };

  const liveStyle = statusStyles[liveEval.level];
  const scheduledStyle = scheduledEval ? statusStyles[scheduledEval.level] : null;

  return (
    <div className="rounded-xl border border-teal-200 bg-gradient-to-br from-teal-50/80 via-white to-sky-50/70 p-3 space-y-2.5">
      {/* Header Row: Title + Current Vietnam Clock */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Globe className="w-4 h-4 text-teal-700 shrink-0" />
          <span className="text-xs font-extrabold text-teal-950">
            Giờ đăng lịch sự cho Giáo viên Quốc tế (quy đổi từ Giờ Việt Nam)
          </span>
        </div>
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-teal-200 text-[11px] font-extrabold text-slate-800">
          <Clock className="w-3.5 h-3.5 text-teal-600" />
          <span>
            Giờ VN hiện tại: {vnClock.formattedTime} ({vnClock.weekdayVi})
          </span>
        </div>
      </div>

      {/* Target Region Selector Pills */}
      <div className="flex flex-wrap items-center gap-1.5">
        {INTERNATIONAL_REGION_PROFILES.map((item) => {
          const active = item.id === selectedRegion;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChangeRegion(item.id)}
              className={`min-h-[28px] px-2.5 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                active
                  ? 'bg-teal-700 text-white border-teal-700 shadow-2xs'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-teal-50 hover:border-teal-300'
              }`}
              title={item.countries}
            >
              {item.flag} {item.shortLabel}
            </button>
          );
        })}
      </div>

      {/* Live Local Time & Politeness Status */}
      <div className={`rounded-xl border px-3 py-2 space-y-1 ${liveStyle.container}`}>
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <div className="flex items-center gap-1.5 text-xs font-extrabold">
            {liveStyle.icon}
            <span>
              {region.flag} {region.label}: hiện là {liveEval.targetLocalTime} ({liveEval.targetWeekdayVi})
            </span>
            <span className="text-[10.5px] font-semibold opacity-80">
              · {liveEval.offsetLabel}
            </span>
          </div>
          <span className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold ${liveStyle.badge}`}>
            {liveEval.badgeText}
          </span>
        </div>
        <p className="text-[11px] leading-relaxed opacity-90">{liveEval.explanation}</p>
        {!compact && (
          <p className="text-[10.5px] font-semibold opacity-80">
            ⚠️ Lưu ý tránh làm phiền: {region.avoidNoticeVi}
          </p>
        )}
      </div>

      {/* 1-Click Polite Golden Slots (Vietnam Time -> Foreign Local Time) */}
      <div className="space-y-1.5">
        <div className="text-[11px] font-extrabold text-teal-900 flex items-center gap-1.5">
          <CalendarClock className="w-3.5 h-3.5 text-teal-700" />
          <span>
            {onPickScheduleTimestamp
              ? 'Bấm 1 chạm để đặt lịch hẹn giờ đăng vào khung vàng lịch sự (theo giờ VN):'
              : 'Khung giờ vàng lịch sự để đăng bài / bình luận (quy đổi sang giờ VN):'}
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {goldenSlots.map((slot) => {
            const summaryLabel = `${slot.vnTimeLabel} giờ VN (${slot.vnDateLabel}) = ${slot.targetTimeLabel} ${region.label}`;
            return (
              <button
                key={slot.id}
                type="button"
                disabled={!onPickScheduleTimestamp}
                onClick={() => onPickScheduleTimestamp?.(slot.timestampMs, summaryLabel)}
                className={`text-left rounded-xl border p-2 transition ${
                  onPickScheduleTimestamp
                    ? 'bg-white hover:bg-teal-50 border-teal-200 hover:border-teal-400 cursor-pointer shadow-2xs'
                    : 'bg-white/90 border-teal-100 cursor-default'
                }`}
                title={slot.purpose}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[11px] font-extrabold text-teal-900">{slot.label}</span>
                  <span className="text-[10px] font-bold text-slate-500">{slot.vnDateLabel}</span>
                </div>
                <div className="mt-0.5 text-xs font-black text-indigo-700">
                  {slot.vnTimeLabel} giờ VN → {slot.targetTimeLabel} ({slot.targetDayLabel})
                </div>
                <div className="mt-0.5 text-[10.5px] text-slate-600 line-clamp-2 leading-snug">
                  {slot.purpose}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Live Check of Currently Selected Schedule Datetime */}
      {scheduledEval && scheduledStyle && (
        <div
          className={`rounded-lg border px-2.5 py-1.5 text-[11px] flex flex-wrap items-center justify-between gap-1.5 ${scheduledStyle.container}`}
        >
          <div className="flex items-center gap-1.5 font-bold">
            {scheduledEval.level === 'quiet_night' ? (
              <AlertTriangle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
            ) : (
              scheduledStyle.icon
            )}
            <span>
              Giờ đang hẹn ({scheduledEval.vnTime} giờ VN) → bên {region.label} là{' '}
              <strong>
                {scheduledEval.targetLocalTime} ({scheduledEval.targetWeekdayVi})
              </strong>
            </span>
          </div>
          <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${scheduledStyle.badge}`}>
            {scheduledEval.level === 'ideal'
              ? '✓ Lịch sự, đúng giờ đẹp'
              : scheduledEval.level === 'class_busy'
                ? 'Đang giờ dạy'
                : '⚠️ Giờ đêm, dễ làm phiền!'}
          </span>
        </div>
      )}
    </div>
  );
};
