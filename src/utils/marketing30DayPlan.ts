import {
  DEFAULT_MARKETING_LINKS,
  MARKETING_LIBRARY_CATEGORIES,
  MARKETING_POST_LIBRARY,
  MarketingLibraryCategoryId,
  MarketingLibraryPost,
  formatLibraryPostForCopy,
  getDisplayLibraryTitle,
} from '../data/marketingPostLibrary';

export type DailyShiftId = 'morning' | 'noon' | 'evening';

export type PlanSlotStatus = 'pending_review' | 'approved_scheduled' | 'published' | 'skipped';

export interface DailyShiftConfig {
  id: DailyShiftId;
  label: string;
  shortLabel: string;
  timeHHmm: string; // Vietnam time (UTC+7), e.g. '06:45', '11:50', '20:00'
  themeLabel: string;
  preferredCategories: Array<Exclude<MarketingLibraryCategoryId, 'all'>>;
  badgeClass: string;
}

export interface Marketing30DaySlot {
  slotId: string; // e.g. "day_01_morning"
  dayIndex: number; // 1..30
  dateStr: string; // YYYY-MM-DD in VN timezone
  weekdayLabel: string; // "Thứ 2", ..., "Chủ nhật"
  shiftId: DailyShiftId;
  shiftLabel: string;
  scheduledAtMs: number;
  reviewNotifyAtMs: number;
  postId: string;
  category: Exclude<MarketingLibraryCategoryId, 'all'>;
  round: 1 | 2;
  status: PlanSlotStatus;
  linkedMarketingPostId?: string;
  fbPostId?: string;
  notifiedAtMs?: number;
  approvedAtMs?: number;
  publishedAtMs?: number;
}

export interface Marketing30DayPlanState {
  version: 1;
  createdAtMs: number;
  updatedAtMs: number;
  startDateStr: string; // YYYY-MM-DD in VN timezone
  ctaLink: string;
  notifyLeadMinutes: number; // Default 30 minutes before scheduled post
  notificationsEnabled: boolean;
  shifts: Record<DailyShiftId, { timeHHmm: string }>;
  slots: Marketing30DaySlot[];
}

export const MARKETING_30DAY_STORAGE_KEY = 'pe_smartplan_marketing_30day_plan_v1';
export const MARKETING_30DAY_UPDATED_EVENT = 'pe_marketing_30day_plan_updated';

const VN_OFFSET_MS = 7 * 60 * 60 * 1000;

export const DEFAULT_DAILY_SHIFTS: DailyShiftConfig[] = [
  {
    id: 'morning',
    label: 'Ca Sáng · Năng lượng & Giá trị',
    shortLabel: 'Ca Sáng',
    timeHHmm: '06:45',
    themeLabel: 'Chuyện đời · Tâm huyết · Cảm hứng · Cộng đồng',
    preferredCategories: ['teacher_life_business', 'founder_story_value', 'intro', 'highlights', 'community_project'],
    badgeClass: 'bg-amber-50 text-amber-900 border-amber-300',
  },
  {
    id: 'noon',
    label: 'Ca Trưa · Tính năng & Giải pháp',
    shortLabel: 'Ca Trưa',
    timeHHmm: '11:50',
    themeLabel: 'Tính năng · Chi phí · 120 ngày · Cộng tác',
    preferredCategories: ['basic_features', 'advanced_features', 'cost_and_comparison', 'trial_and_collab'],
    badgeClass: 'bg-sky-50 text-sky-900 border-sky-300',
  },
  {
    id: 'evening',
    label: 'Ca Tối · Chuyện nghề · AI & Thảo luận',
    shortLabel: 'Ca Tối',
    timeHHmm: '20:00',
    themeLabel: 'Chuyện đời & Kinh tế GV · Phân tích AI · Gợi mở',
    preferredCategories: ['teacher_life_business', 'ai_digital_analysis', 'digital_era', 'teacher_pain_points', 'discussion_questions'],
    badgeClass: 'bg-violet-50 text-violet-900 border-violet-300',
  },
];

const SUNDAY_MORNING_PRIORITY_IDS = [
  'life_01_passion_needs_stable_income',
  'life_03_authentic_group_welcome',
  'story_02_sunday_coffee_recharge',
  'story_03_family_time_restored',
  'comm_01_equipment_donation',
  'comm_02_inspire_photo_video',
  'intro_01_sunday_free',
];

export function getTodayVnDateStr(nowMs = Date.now()): string {
  const vn = new Date(nowMs + VN_OFFSET_MS);
  const y = vn.getUTCFullYear();
  const m = String(vn.getUTCMonth() + 1).padStart(2, '0');
  const d = String(vn.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseHHmm(hhmm: string, fallbackH: number, fallbackM: number): { hour: number; minute: number } {
  const match = String(hhmm || '').trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return { hour: fallbackH, minute: fallbackM };
  const hour = Math.max(0, Math.min(23, Number(match[1])));
  const minute = Math.max(0, Math.min(59, Number(match[2])));
  return { hour, minute };
}

export function buildVnTimestampMs(dateStr: string, timeHHmm: string): number {
  const parts = String(dateStr || '').split('-').map(Number);
  const y = parts[0] || new Date().getUTCFullYear();
  const m = (parts[1] || 1) - 1;
  const d = parts[2] || 1;
  const { hour, minute } = parseHHmm(timeHHmm, 8, 0);
  return Date.UTC(y, m, d, hour, minute, 0, 0) - VN_OFFSET_MS;
}

export function addDaysVnDateStr(baseDateStr: string, offsetDays: number): {
  dateStr: string;
  weekdayLabel: string;
  dayOfWeek: number; // 0 = Sun ... 6 = Sat
} {
  const parts = String(baseDateStr || '').split('-').map(Number);
  const y = parts[0] || new Date().getUTCFullYear();
  const m = (parts[1] || 1) - 1;
  const d = parts[2] || 1;
  const utc = new Date(Date.UTC(y, m, d + offsetDays, 12, 0, 0));
  const outY = utc.getUTCFullYear();
  const outM = String(utc.getUTCMonth() + 1).padStart(2, '0');
  const outD = String(utc.getUTCDate()).padStart(2, '0');
  const dow = utc.getUTCDay();
  const names = ['Chủ nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
  return {
    dateStr: `${outY}-${outM}-${outD}`,
    weekdayLabel: names[dow] || 'Thứ 2',
    dayOfWeek: dow,
  };
}

export function formatVnTimeHHmm(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) return '--:--';
  const vn = new Date(ms + VN_OFFSET_MS);
  const h = String(vn.getUTCHours()).padStart(2, '0');
  const m = String(vn.getUTCMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

export function formatVnDateShort(dateStr: string): string {
  const parts = String(dateStr || '').split('-');
  if (parts.length !== 3) return dateStr;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function getLibraryPostById(postId: string): MarketingLibraryPost | undefined {
  return MARKETING_POST_LIBRARY.find((p) => p.id === postId);
}

export function getCategoryMetaById(catId: MarketingLibraryCategoryId) {
  return (
    MARKETING_LIBRARY_CATEGORIES.find((c) => c.id === catId) || MARKETING_LIBRARY_CATEGORIES[0]
  );
}

/**
 * Generates a balanced 30-day marketing calendar (90 posts: 3/day) directly from
 * MARKETING_POST_LIBRARY with strict guarantees:
 * 1) Every single day has 3 DIFFERENT topic categories across Morning / Noon / Evening.
 * 2) Covers all 51 library posts cleanly before repeating in Round 2 (with fresh angle cues).
 * 3) Spreads illustrated articles evenly across the 30 days & prioritizes warm Sunday posts on Sundays.
 */
export function generate30DayMarketingPlan(options?: {
  startDateStr?: string;
  ctaLink?: string;
  notifyLeadMinutes?: number;
  shifts?: Partial<Record<DailyShiftId, { timeHHmm: string }>>;
  notificationsEnabled?: boolean;
}): Marketing30DayPlanState {
  const now = Date.now();
  const startDateStr = options?.startDateStr || getTodayVnDateStr(now);
  const ctaLink = (options?.ctaLink || DEFAULT_MARKETING_LINKS[0]).trim();
  const notifyLeadMinutes = Math.max(5, Math.min(180, Number(options?.notifyLeadMinutes) || 30));
  const shifts: Record<DailyShiftId, { timeHHmm: string }> = {
    morning: { timeHHmm: options?.shifts?.morning?.timeHHmm || DEFAULT_DAILY_SHIFTS[0].timeHHmm },
    noon: { timeHHmm: options?.shifts?.noon?.timeHHmm || DEFAULT_DAILY_SHIFTS[1].timeHHmm },
    evening: { timeHHmm: options?.shifts?.evening?.timeHHmm || DEFAULT_DAILY_SHIFTS[2].timeHHmm },
  };

  // Track usage count & last used day index for every post so posts spread maximally across 30 days
  const usageCount = new Map<string, number>();
  const lastUsedDay = new Map<string, number>();
  const categoryLastShiftDay = new Map<string, number>();

  for (const p of MARKETING_POST_LIBRARY) {
    usageCount.set(p.id, 0);
    lastUsedDay.set(p.id, -999);
  }

  const pickPostForShift = (
    shift: DailyShiftConfig,
    dayIdx: number,
    isSunday: boolean,
    usedCategoriesToday: Set<string>,
    usedPostIdsToday: Set<string>
  ): { post: MarketingLibraryPost; round: 1 | 2 } => {
    const preferredSet = new Set(shift.preferredCategories);

    // Filter out posts already used today or sharing a category with another shift today
    const eligible = MARKETING_POST_LIBRARY.filter(
      (p) => !usedPostIdsToday.has(p.id) && !usedCategoriesToday.has(p.category)
    );
    const pool = eligible.length > 0 ? eligible : MARKETING_POST_LIBRARY;

    let bestPost = pool[0];
    let bestScore = -Infinity;

    for (let i = 0; i < pool.length; i++) {
      const p = pool[i];
      const used = usageCount.get(p.id) || 0;
      const daysSincePost = dayIdx - (lastUsedDay.get(p.id) ?? -999);
      const daysSinceCatInShift =
        dayIdx - (categoryLastShiftDay.get(`${shift.id}:${p.category}`) ?? -999);

      let score = 0;
      // 1) Strongly prioritize unused posts (Round 1 covers all 51 posts cleanly)
      score += used === 0 ? 1000 : used === 1 ? 350 : 0;
      // 2) Strongly prefer categories assigned to this shift's theme
      if (preferredSet.has(p.category)) {
        score += 240;
      }
      // 3) Avoid repeating the same category in the same shift on consecutive days
      score += Math.min(daysSinceCatInShift, 6) * 28;
      // 4) Maximize gap since this specific post was last scheduled
      score += Math.min(daysSincePost, 25) * 14;
      // 5) Spread illustrated posts gently (highlight on odd/even cadence without clustering all in Day 1-4)
      if (p.illustrationUrl) {
        score += dayIdx % 2 === 1 ? 18 : 6;
      }
      // 6) Warm Sunday boost for Morning shift
      if (isSunday && shift.id === 'morning' && SUNDAY_MORNING_PRIORITY_IDS.includes(p.id)) {
        score += used === 0 ? 180 : 60;
      }
      // Deterministic tiny tiebreaker so schedule feels curated & stable
      score += ((i * 7 + dayIdx * 13) % 11) * 0.1;

      if (score > bestScore) {
        bestScore = score;
        bestPost = p;
      }
    }

    const prevUsage = usageCount.get(bestPost.id) || 0;
    usageCount.set(bestPost.id, prevUsage + 1);
    lastUsedDay.set(bestPost.id, dayIdx);
    categoryLastShiftDay.set(`${shift.id}:${bestPost.category}`, dayIdx);

    return {
      post: bestPost,
      round: prevUsage === 0 ? 1 : 2,
    };
  };

  const slots: Marketing30DaySlot[] = [];

  for (let dayIdx = 1; dayIdx <= 30; dayIdx++) {
    const { dateStr, weekdayLabel, dayOfWeek } = addDaysVnDateStr(startDateStr, dayIdx - 1);
    const isSunday = dayOfWeek === 0;
    const usedCategoriesToday = new Set<string>();
    const usedPostIdsToday = new Set<string>();

    for (const shift of DEFAULT_DAILY_SHIFTS) {
      const timeHHmm = shifts[shift.id].timeHHmm;
      const scheduledAtMs = buildVnTimestampMs(dateStr, timeHHmm);
      const reviewNotifyAtMs = scheduledAtMs - notifyLeadMinutes * 60 * 1000;

      const { post, round } = pickPostForShift(
        shift,
        dayIdx,
        isSunday,
        usedCategoriesToday,
        usedPostIdsToday
      );
      usedCategoriesToday.add(post.category);
      usedPostIdsToday.add(post.id);

      slots.push({
        slotId: `day_${String(dayIdx).padStart(2, '0')}_${shift.id}`,
        dayIndex: dayIdx,
        dateStr,
        weekdayLabel,
        shiftId: shift.id,
        shiftLabel: shift.shortLabel,
        scheduledAtMs,
        reviewNotifyAtMs,
        postId: post.id,
        category: post.category,
        round,
        status: 'pending_review',
      });
    }
  }

  return {
    version: 1,
    createdAtMs: now,
    updatedAtMs: now,
    startDateStr,
    ctaLink,
    notifyLeadMinutes,
    notificationsEnabled: options?.notificationsEnabled ?? true,
    shifts,
    slots,
  };
}

export function recalculate30DayPlanTimestamps(plan: Marketing30DayPlanState): Marketing30DayPlanState {
  const leadMs = Math.max(5, Math.min(180, Number(plan.notifyLeadMinutes) || 30)) * 60 * 1000;
  const nextSlots = plan.slots.map((slot) => {
    const { dateStr, weekdayLabel } = addDaysVnDateStr(plan.startDateStr, slot.dayIndex - 1);
    const timeHHmm = plan.shifts[slot.shiftId]?.timeHHmm || '08:00';
    const scheduledAtMs = buildVnTimestampMs(dateStr, timeHHmm);
    return {
      ...slot,
      dateStr,
      weekdayLabel,
      scheduledAtMs,
      reviewNotifyAtMs: scheduledAtMs - leadMs,
    };
  });
  return {
    ...plan,
    updatedAtMs: Date.now(),
    slots: nextSlots,
  };
}

export function load30DayMarketingPlan(): Marketing30DayPlanState | null {
  try {
    const raw = localStorage.getItem(MARKETING_30DAY_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Marketing30DayPlanState;
    if (!parsed || !Array.isArray(parsed.slots) || parsed.slots.length === 0) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function save30DayMarketingPlan(plan: Marketing30DayPlanState): void {
  try {
    localStorage.setItem(MARKETING_30DAY_STORAGE_KEY, JSON.stringify(plan));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(MARKETING_30DAY_UPDATED_EVENT));
    }
  } catch {}
}

export function ensure30DayMarketingPlan(): Marketing30DayPlanState {
  const existing = load30DayMarketingPlan();
  if (existing) return existing;
  const fresh = generate30DayMarketingPlan();
  save30DayMarketingPlan(fresh);
  return fresh;
}

/**
 * Returns slots that are currently due for Admin review notification:
 * status === 'pending_review' AND nowMs >= reviewNotifyAtMs AND nowMs <= scheduledAtMs + 4h
 */
export function getDueReviewSlots(
  plan: Marketing30DayPlanState | null,
  nowMs = Date.now()
): Marketing30DaySlot[] {
  if (!plan || !Array.isArray(plan.slots)) return [];
  const graceAfterPostMs = 4 * 60 * 60 * 1000;
  return plan.slots
    .filter(
      (s) =>
        s.status === 'pending_review' &&
        nowMs >= s.reviewNotifyAtMs &&
        nowMs <= s.scheduledAtMs + graceAfterPostMs
    )
    .sort((a, b) => a.scheduledAtMs - b.scheduledAtMs);
}

/**
 * Returns the next upcoming pending_review slot in the future (after nowMs).
 */
export function getNextUpcomingReviewSlot(
  plan: Marketing30DayPlanState | null,
  nowMs = Date.now()
): Marketing30DaySlot | null {
  if (!plan || !Array.isArray(plan.slots)) return null;
  const upcoming = plan.slots
    .filter((s) => s.status === 'pending_review' && s.scheduledAtMs >= nowMs)
    .sort((a, b) => a.scheduledAtMs - b.scheduledAtMs);
  return upcoming[0] || null;
}

export function mark30DaySlotsNotified(slotIds: string[]): void {
  const plan = load30DayMarketingPlan();
  if (!plan || slotIds.length === 0) return;
  const set = new Set(slotIds);
  const now = Date.now();
  const next: Marketing30DayPlanState = {
    ...plan,
    updatedAtMs: now,
    slots: plan.slots.map((s) => (set.has(s.slotId) ? { ...s, notifiedAtMs: now } : s)),
  };
  save30DayMarketingPlan(next);
}

function escapeIcsText(raw: string): string {
  return String(raw || '')
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

function formatIcsUtcTimestamp(ms: number): string {
  const d = new Date(ms);
  const yyyy = d.getUTCFullYear();
  const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(d.getUTCDate()).padStart(2, '0');
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const mi = String(d.getUTCMinutes()).padStart(2, '0');
  const ss = String(d.getUTCSeconds()).padStart(2, '0');
  return `${yyyy}${mm}${dd}T${hh}${mi}${ss}Z`;
}

/**
 * Builds an RFC 5545 .ics calendar file containing all 90 scheduled posts across 30 days
 * with automatic review reminder alarms (VALARM) at -notifyLeadMinutes before each post.
 */
export function build30DayPlanIcsContent(plan: Marketing30DayPlanState): string {
  const lead = Math.max(5, Math.min(180, Number(plan.notifyLeadMinutes) || 30));
  const dtStamp = formatIcsUtcTimestamp(Date.now());
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//PE SmartPlan 2.0//30-Day Marketing Schedule//VI',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:PE SmartPlan - Lịch Truyền Thông 30 Ngày (3 bài/ngày)',
    'X-WR-TIMEZONE:Asia/Ho_Chi_Minh',
  ];

  for (const slot of plan.slots) {
    if (slot.status === 'skipped') continue;
    const post = getLibraryPostById(slot.postId);
    if (!post) continue;
    const catMeta = getCategoryMetaById(slot.category);
    const startUtc = formatIcsUtcTimestamp(slot.scheduledAtMs);
    const endUtc = formatIcsUtcTimestamp(slot.scheduledAtMs + 20 * 60 * 1000);
    const displayTitle = getDisplayLibraryTitle(post, 'bilingual_short');
    const summary = `[Duyệt & Đăng ${slot.shiftLabel}] Ngày ${slot.dayIndex} · ${catMeta.shortLabel}: ${displayTitle}`;
    const fullText = formatLibraryPostForCopy(post, plan.ctaLink, true, true, 'bilingual_short');
    const description = [
      `Lịch truyền thông PE SmartPlan 2.0 - Ngày ${slot.dayIndex}/30 (${slot.weekdayLabel} ${formatVnDateShort(slot.dateStr)})`,
      `Khung giờ: ${slot.shiftLabel} (${formatVnTimeHHmm(slot.scheduledAtMs)}) | Nhắc kiểm duyệt trước ${lead} phút`,
      `Chủ đề: ${catMeta.label}${slot.round === 2 ? ' (Vòng 2 - nên làm mới câu mở đầu)' : ''}`,
      post.illustrationUrl ? 'Gợi ý: Bài này ĐÃ CÓ SẴN ảnh minh họa trong Thư viện Bài Mẫu.' : `Gợi ý ảnh: ${post.suggestedMedia}`,
      '--- NỘI DUNG BÀI ĐĂNG ---',
      fullText,
    ].join('\n');

    lines.push('BEGIN:VEVENT');
    lines.push(`UID:${slot.slotId}_${plan.startDateStr}@pesmartplan.app`);
    lines.push(`DTSTAMP:${dtStamp}`);
    lines.push(`DTSTART:${startUtc}`);
    lines.push(`DTEND:${endUtc}`);
    lines.push(`SUMMARY:${escapeIcsText(summary)}`);
    lines.push(`DESCRIPTION:${escapeIcsText(description)}`);
    lines.push('BEGIN:VALARM');
    lines.push('ACTION:DISPLAY');
    lines.push(`TRIGGER:-PT${lead}M`);
    lines.push(`DESCRIPTION:${escapeIcsText(`Đến giờ kiểm duyệt bài ${slot.shiftLabel}: ${displayTitle}`)}`);
    lines.push('END:VALARM');
    lines.push('END:VEVENT');
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

/**
 * Converts a local bundled illustration asset URL into a base64 data URL so it can be attached
 * directly when auto-scheduling to Facebook Fanpage via Graph API.
 */
export async function illustrationUrlToDataUrl(url: string): Promise<string> {
  const res = await fetch(url);
  if (!res.ok) throw new Error('Không đọc được ảnh minh họa.');
  const blob = await res.blob();
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Không thể mã hóa ảnh minh họa.'));
    reader.readAsDataURL(blob);
  });
}
