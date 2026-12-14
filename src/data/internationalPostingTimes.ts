export type InternationalTargetRegionId =
  | 'sea_plus8'
  | 'sea_plus7'
  | 'au_nz'
  | 'jp_kr'
  | 'uk_eu'
  | 'us_ca';

export type PoliteStatusLevel = 'ideal' | 'class_busy' | 'quiet_night';

export interface InternationalGoldenSlotTemplate {
  id: string;
  label: string;
  targetHour: number;
  targetMinute: number;
  purpose: string;
}

export interface InternationalRegionProfile {
  id: InternationalTargetRegionId;
  shortLabel: string;
  label: string;
  flag: string;
  countries: string;
  timeZone: string;
  avoidNoticeVi: string;
  goldenSlots: InternationalGoldenSlotTemplate[];
}

export const VIETNAM_TIME_ZONE = 'Asia/Ho_Chi_Minh';

export const INTERNATIONAL_REGION_PROFILES: InternationalRegionProfile[] = [
  {
    id: 'sea_plus8',
    shortLabel: 'SG · MY · PH (+1g)',
    label: 'Đông Nam Á (UTC+8)',
    flag: '🇸🇬',
    countries: 'Singapore, Malaysia, Philippines, Brunei',
    timeZone: 'Asia/Singapore',
    avoidNoticeVi: 'Tránh đăng hoặc nhắn sau 20:30 giờ VN (bên đó đã 21:30–đêm khuya).',
    goldenSlots: [
      {
        id: 'after_school',
        label: 'Tan trường',
        targetHour: 17,
        targetMinute: 30,
        purpose: 'GV vừa kết thúc tiết cuối, lướt điện thoại nhẹ nhàng',
      },
      {
        id: 'evening_prep',
        label: 'Tối soạn bài',
        targetHour: 20,
        targetMinute: 0,
        purpose: 'Sau bữa tối, GV hay tìm tài liệu & giáo án cho hôm sau',
      },
      {
        id: 'morning_before_class',
        label: 'Trước giờ dạy',
        targetHour: 7,
        targetMinute: 30,
        purpose: 'Đầu ngày tỉnh táo trước khi ra sân tập',
      },
    ],
  },
  {
    id: 'sea_plus7',
    shortLabel: 'Thái · Indo · VN (0g)',
    label: 'Đông Nam Á (UTC+7)',
    flag: '🇹🇭',
    countries: 'Thái Lan, Indonesia (WIB), Việt Nam, Campuchia, Lào',
    timeZone: 'Asia/Bangkok',
    avoidNoticeVi: 'Cùng múi giờ VN — tránh đăng sau 21:30 và trong giờ đứng sân 08:30–11:30, 13:30–16:00.',
    goldenSlots: [
      {
        id: 'lunch_break',
        label: 'Nghỉ trưa',
        targetHour: 12,
        targetMinute: 15,
        purpose: 'Giờ nghỉ trưa nhẹ nhàng tại phòng bộ môn',
      },
      {
        id: 'after_school',
        label: 'Tan trường',
        targetHour: 17,
        targetMinute: 30,
        purpose: 'Vừa hết ca dạy chiều, dễ tương tác nhất',
      },
      {
        id: 'evening_prep',
        label: 'Tối thư giãn',
        targetHour: 20,
        targetMinute: 0,
        purpose: 'Khung giờ vàng giáo viên tìm ý tưởng bài dạy',
      },
    ],
  },
  {
    id: 'au_nz',
    shortLabel: 'Úc · NZ (+3~4g)',
    label: 'Úc & New Zealand',
    flag: '🇦🇺',
    countries: 'Úc (Sydney/Melbourne), New Zealand',
    timeZone: 'Australia/Sydney',
    avoidNoticeVi: 'Úc đi trước VN 3–4 tiếng — tránh đăng tối VN sau 18:00 vì bên Úc đã 21:00–22:00 đêm!',
    goldenSlots: [
      {
        id: 'after_school',
        label: 'Tan trường (Úc)',
        targetHour: 17,
        targetMinute: 0,
        purpose: 'Khoảng 13:00–14:00 giờ VN — đúng giờ tan trường bên Úc',
      },
      {
        id: 'evening_prep',
        label: 'Tối sớm (Úc)',
        targetHour: 19,
        targetMinute: 30,
        purpose: 'Khoảng 15:30–16:30 giờ VN — giờ nghỉ tối rất lịch sự',
      },
      {
        id: 'morning_before_class',
        label: 'Sáng sớm (Úc)',
        targetHour: 7,
        targetMinute: 30,
        purpose: 'Nên hẹn giờ tự động (rạng sáng giờ VN)',
      },
    ],
  },
  {
    id: 'jp_kr',
    shortLabel: 'Nhật · Hàn (+2g)',
    label: 'Nhật Bản & Hàn Quốc',
    flag: '🇯🇵',
    countries: 'Nhật Bản, Hàn Quốc',
    timeZone: 'Asia/Tokyo',
    avoidNoticeVi: 'Đi trước VN 2 tiếng — tránh đăng sau 19:30 giờ VN vì bên Nhật/Hàn đã 21:30 đêm.',
    goldenSlots: [
      {
        id: 'after_school',
        label: 'Sau giờ trường',
        targetHour: 18,
        targetMinute: 0,
        purpose: '16:00 giờ VN — đúng lúc GV hết tiết & CLB chiều',
      },
      {
        id: 'evening_prep',
        label: 'Tối soạn bài',
        targetHour: 20,
        targetMinute: 0,
        purpose: '18:00 giờ VN — giờ nghỉ tối lịch sự tại Nhật/Hàn',
      },
      {
        id: 'lunch_break',
        label: 'Nghỉ trưa',
        targetHour: 12,
        targetMinute: 30,
        purpose: '10:30 sáng giờ VN — giờ nghỉ trưa bên Nhật/Hàn',
      },
    ],
  },
  {
    id: 'uk_eu',
    shortLabel: 'Anh · Âu (-6~7g)',
    label: 'Anh & Châu Âu',
    flag: '🇬🇧',
    countries: 'Anh (London), Pháp, Đức, Hà Lan, Tây Ban Nha',
    timeZone: 'Europe/London',
    avoidNoticeVi: 'Chậm hơn VN 6–7 tiếng — tránh đăng sáng sớm VN (06:00–12:30 VN) vì bên Âu đang nửa đêm!',
    goldenSlots: [
      {
        id: 'morning_before_class',
        label: 'Trước giờ dạy (Âu)',
        targetHour: 7,
        targetMinute: 45,
        purpose: 'Khoảng 13:45–14:45 chiều giờ VN — sáng sớm bên Anh/Âu',
      },
      {
        id: 'after_school',
        label: 'Tan trường (Âu)',
        targetHour: 16,
        targetMinute: 30,
        purpose: 'Khoảng 22:30–23:30 tối giờ VN — vừa tan trường bên Anh/Âu',
      },
      {
        id: 'evening_prep',
        label: 'Tối thư giãn (Âu)',
        targetHour: 19,
        targetMinute: 30,
        purpose: 'Dùng Hẹn giờ tự động Facebook (01:30–02:30 sáng giờ VN)',
      },
    ],
  },
  {
    id: 'us_ca',
    shortLabel: 'Mỹ · Canada (-11~12g)',
    label: 'Mỹ & Canada (Bờ Đông)',
    flag: '🇺🇸',
    countries: 'Mỹ (EST/EDT), Canada (Toronto/Ottawa)',
    timeZone: 'America/New_York',
    avoidNoticeVi: 'Chênh gần nửa ngày — tránh đăng trưa & đầu chiều VN (10:30–18:30 VN) vì bên Mỹ đang ngủ đêm!',
    goldenSlots: [
      {
        id: 'evening_prep',
        label: 'Tối thư giãn (Mỹ)',
        targetHour: 19,
        targetMinute: 30,
        purpose: '06:30–07:30 sáng giờ VN — giờ vàng tối bên Mỹ, cực tiện đăng!',
      },
      {
        id: 'morning_before_class',
        label: 'Trước giờ dạy (Mỹ)',
        targetHour: 7,
        targetMinute: 30,
        purpose: '18:30–19:30 tối giờ VN — đầu ngày làm việc bên Mỹ',
      },
      {
        id: 'after_school',
        label: 'Tan trường (Mỹ)',
        targetHour: 16,
        targetMinute: 30,
        purpose: 'Dùng Hẹn giờ tự động Facebook (03:30–04:30 sáng giờ VN)',
      },
    ],
  },
];

export function getInternationalRegionById(
  id: InternationalTargetRegionId
): InternationalRegionProfile {
  return (
    INTERNATIONAL_REGION_PROFILES.find((r) => r.id === id) ||
    INTERNATIONAL_REGION_PROFILES[0]
  );
}

interface LocalClockParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  weekdayIndex: number; // 0 = Sun, 6 = Sat
  weekdayVi: string;
  formattedTime: string;
}

const WEEKDAY_MAP: Record<string, { idx: number; vi: string }> = {
  Sun: { idx: 0, vi: 'CN' },
  Mon: { idx: 1, vi: 'T2' },
  Tue: { idx: 2, vi: 'T3' },
  Wed: { idx: 3, vi: 'T4' },
  Thu: { idx: 4, vi: 'T5' },
  Fri: { idx: 5, vi: 'T6' },
  Sat: { idx: 6, vi: 'T7' },
};

export function getLocalClockParts(date: Date, timeZone: string): LocalClockParts {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    weekday: 'short',
    hour12: false,
  });
  const parts = formatter.formatToParts(date);
  const pick = (type: string) => parts.find((p) => p.type === type)?.value || '0';
  let hour = Number(pick('hour'));
  if (hour === 24) hour = 0;
  const minute = Number(pick('minute'));
  const weekdayRaw = pick('weekday');
  const wk = WEEKDAY_MAP[weekdayRaw] || { idx: 1, vi: 'T2' };
  const hh = String(hour).padStart(2, '0');
  const mm = String(minute).padStart(2, '0');
  return {
    year: Number(pick('year')),
    month: Number(pick('month')),
    day: Number(pick('day')),
    hour,
    minute,
    weekdayIndex: wk.idx,
    weekdayVi: wk.vi,
    formattedTime: `${hh}:${mm}`,
  };
}

function getTzOffsetMinutes(date: Date, timeZone: string): number {
  const p = getLocalClockParts(date, timeZone);
  const asUtcMs = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, 0);
  // Round to nearest minute to avoid second drift
  const utcMinuteMs = Math.floor(date.getTime() / 60000) * 60000;
  return Math.round((asUtcMs - utcMinuteMs) / 60000);
}

export function getHourDiffLabelVsVietnam(date: Date, targetTimeZone: string): string {
  const vnOffset = getTzOffsetMinutes(date, VIETNAM_TIME_ZONE);
  const targetOffset = getTzOffsetMinutes(date, targetTimeZone);
  const diffHours = (targetOffset - vnOffset) / 60;
  if (Math.abs(diffHours) < 0.01) return 'Cùng giờ Việt Nam';
  const sign = diffHours > 0 ? '+' : '';
  const rounded = Number.isInteger(diffHours) ? String(diffHours) : diffHours.toFixed(1);
  return `${sign}${rounded} tiếng so với giờ VN`;
}

export interface PoliteWindowEvaluation {
  level: PoliteStatusLevel;
  badgeText: string;
  explanation: string;
  targetLocalTime: string;
  targetWeekdayVi: string;
  vnTime: string;
  vnWeekdayVi: string;
  offsetLabel: string;
}

export function evaluatePoliteWindow(
  date: Date,
  regionId: InternationalTargetRegionId
): PoliteWindowEvaluation {
  const region = getInternationalRegionById(regionId);
  const target = getLocalClockParts(date, region.timeZone);
  const vn = getLocalClockParts(date, VIETNAM_TIME_ZONE);
  const offsetLabel = getHourDiffLabelVsVietnam(date, region.timeZone);
  const mins = target.hour * 60 + target.minute;
  const isWeekend = target.weekdayIndex === 0 || target.weekdayIndex === 6;

  // Quiet night hours: 21:30 -> 06:59 local time
  if (mins >= 21 * 60 + 30 || mins < 7 * 60) {
    return {
      level: 'quiet_night',
      badgeText: 'Giờ nghỉ đêm — Tránh làm phiền',
      explanation: `Bên ${region.label} đang là ${target.formattedTime} (${target.weekdayVi}) — giờ ngủ/nghỉ ngơi. Nên dùng nút Hẹn giờ sang khung vàng bên dưới thay vì đăng hay nhắn trực tiếp.`,
      targetLocalTime: target.formattedTime,
      targetWeekdayVi: target.weekdayVi,
      vnTime: vn.formattedTime,
      vnWeekdayVi: vn.weekdayVi,
      offsetLabel,
    };
  }

  // Weekend daytime: 08:30 -> 20:59 is ideal; 07:00-08:29 or 21:00-21:29 is gentle/borderline
  if (isWeekend) {
    if (mins >= 8 * 60 + 30 && mins < 21 * 60) {
      return {
        level: 'ideal',
        badgeText: 'Giờ đẹp cuối tuần — Rất lịch sự',
        explanation: `Bên ${region.label} đang là ${target.formattedTime} (${target.weekdayVi}) — giáo viên cuối tuần thư thái, rất thích hợp để đăng bài chia sẻ hoặc hỏi thăm nhẹ nhàng.`,
        targetLocalTime: target.formattedTime,
        targetWeekdayVi: target.weekdayVi,
        vnTime: vn.formattedTime,
        vnWeekdayVi: vn.weekdayVi,
        offsetLabel,
      };
    }
    return {
      level: 'class_busy',
      badgeText: 'Sớm/Muộn cuối tuần — Nên hẹn giờ đẹp hơn',
      explanation: `Bên ${region.label} đang là ${target.formattedTime} (${target.weekdayVi}) — hơi sớm hoặc sát giờ nghỉ cuối tuần.`,
      targetLocalTime: target.formattedTime,
      targetWeekdayVi: target.weekdayVi,
      vnTime: vn.formattedTime,
      vnWeekdayVi: vn.weekdayVi,
      offsetLabel,
    };
  }

  // Weekday ideal slots:
  // 07:00 - 08:29 (before school), 12:00 - 13:14 (lunch break), 16:30 - 21:29 (after school & evening)
  const isBeforeSchool = mins >= 7 * 60 && mins < 8 * 60 + 30;
  const isLunchBreak = mins >= 12 * 60 && mins < 13 * 60 + 15;
  const isAfterSchoolEvening = mins >= 16 * 60 + 30 && mins < 21 * 60 + 30;

  if (isBeforeSchool || isLunchBreak || isAfterSchoolEvening) {
    const windowReason = isBeforeSchool
      ? 'trước giờ lên lớp'
      : isLunchBreak
        ? 'giờ nghỉ trưa'
        : 'sau giờ tan trường / buổi tối thư giãn';
    return {
      level: 'ideal',
      badgeText: 'Giờ đẹp — Rất lịch sự để đăng',
      explanation: `Bên ${region.label} đang là ${target.formattedTime} (${target.weekdayVi}, ${windowReason}) — phù hợp đăng bài & tương tác mà không làm phiền.`,
      targetLocalTime: target.formattedTime,
      targetWeekdayVi: target.weekdayVi,
      vnTime: vn.formattedTime,
      vnWeekdayVi: vn.weekdayVi,
      offsetLabel,
    };
  }

  return {
    level: 'class_busy',
    badgeText: 'Đang giờ đứng lớp — Nên hẹn giờ',
    explanation: `Bên ${region.label} đang là ${target.formattedTime} (${target.weekdayVi}) — giáo viên thường đang dạy trên sân, dễ bỏ lỡ bài. Khuyên hẹn giờ sang khung tan trường hoặc tối.`,
    targetLocalTime: target.formattedTime,
    targetWeekdayVi: target.weekdayVi,
    vnTime: vn.formattedTime,
    vnWeekdayVi: vn.weekdayVi,
    offsetLabel,
  };
}

export interface ResolvedInternationalGoldenSlot {
  id: string;
  label: string;
  purpose: string;
  timestampMs: number;
  vnTimeLabel: string;
  vnDateLabel: string;
  targetTimeLabel: string;
  targetDayLabel: string;
}

/**
 * Finds the next UTC timestamp at least `minLeadMinutes` from `now`
 * where the local wall-clock in `region.timeZone` matches `targetHour:targetMinute`.
 */
export function computeNextTimestampForTargetLocalClock(
  timeZone: string,
  targetHour: number,
  targetMinute: number,
  now = new Date(),
  minLeadMinutes = 20
): number {
  const minMs = now.getTime() + minLeadMinutes * 60 * 1000;
  const targetNow = getLocalClockParts(new Date(minMs), timeZone);
  const currentMins = targetNow.hour * 60 + targetNow.minute;
  const desiredMins = targetHour * 60 + targetMinute;

  let deltaMins = desiredMins - currentMins;
  if (deltaMins < 0) {
    deltaMins += 24 * 60;
  }

  // Initial estimate
  let candidateMs = Math.floor(minMs / 60000) * 60000 + deltaMins * 60 * 1000;

  // Fine-tune once for DST boundary transitions
  const check = getLocalClockParts(new Date(candidateMs), timeZone);
  let diffMins = desiredMins - (check.hour * 60 + check.minute);
  if (diffMins > 720) diffMins -= 1440;
  if (diffMins < -720) diffMins += 1440;
  candidateMs += diffMins * 60 * 1000;

  if (candidateMs < minMs) {
    candidateMs += 24 * 60 * 60 * 1000;
  }
  return candidateMs;
}

export function getResolvedInternationalGoldenSlots(
  regionId: InternationalTargetRegionId,
  now = new Date()
): ResolvedInternationalGoldenSlot[] {
  const region = getInternationalRegionById(regionId);
  const vnToday = getLocalClockParts(now, VIETNAM_TIME_ZONE);

  return region.goldenSlots.map((slot) => {
    const timestampMs = computeNextTimestampForTargetLocalClock(
      region.timeZone,
      slot.targetHour,
      slot.targetMinute,
      now,
      20
    );
    const d = new Date(timestampMs);
    const vnParts = getLocalClockParts(d, VIETNAM_TIME_ZONE);
    const targetParts = getLocalClockParts(d, region.timeZone);
    const isSameVnDay =
      vnParts.year === vnToday.year &&
      vnParts.month === vnToday.month &&
      vnParts.day === vnToday.day;

    return {
      id: slot.id,
      label: slot.label,
      purpose: slot.purpose,
      timestampMs,
      vnTimeLabel: vnParts.formattedTime,
      vnDateLabel: isSameVnDay
        ? 'Hôm nay'
        : `${vnParts.weekdayVi} ${String(vnParts.day).padStart(2, '0')}/${String(vnParts.month).padStart(2, '0')}`,
      targetTimeLabel: targetParts.formattedTime,
      targetDayLabel: targetParts.weekdayVi,
    };
  });
}

export function formatVietnamDatetimeLocal(timestampMs: number): string {
  const d = new Date(timestampMs);
  const p = getLocalClockParts(d, VIETNAM_TIME_ZONE);
  const yyyy = String(p.year).padStart(4, '0');
  const mm = String(p.month).padStart(2, '0');
  const dd = String(p.day).padStart(2, '0');
  const hh = String(p.hour).padStart(2, '0');
  const mi = String(p.minute).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}T${hh}:${mi}`;
}
