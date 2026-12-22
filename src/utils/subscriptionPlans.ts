export type SubscriptionPlanId = 'week_1' | 'month_1' | 'semester_1' | 'year_1';

export type PlanTier = 'admin_lifetime' | 'trial' | 'paid' | 'expired';

export interface SubscriptionPlanOption {
  id: SubscriptionPlanId;
  codePrefix: 'W1' | 'M1' | 'S1' | 'Y1';
  name: string;
  shortLabel: string;
  durationDays: number;
  priceVnd: number;
  priceText: string;
  perMonthText: string;
  tagline: string;
  popular?: boolean;
  bestValue?: boolean;
}

export const TRIAL_DURATION_DAYS = 120;
export const SEMESTER_DURATION_WEEKS = 18;
export const EXPIRY_WARNING_DAYS = 7;
export const DAY_MS = 24 * 60 * 60 * 1000;
export const ADMIN_OWNER_EMAIL = 'lehung840110@gmail.com';

export const DOWNLOAD_PRICING = {
  weekVnd: 20000,
  semesterVnd: 360000,
  fullYearVnd: 700000,
} as const;

export function formatVnd(amount: number): string {
  return `${Math.round(amount).toLocaleString('vi-VN')} đ`;
}

export const SUBSCRIPTION_PLANS: SubscriptionPlanOption[] = [
  {
    id: 'week_1',
    codePrefix: 'W1',
    name: 'Gói Tải Lẻ 1 Tuần (7 ngày)',
    shortLabel: '1 Tuần · 20k',
    durationDays: 7,
    priceVnd: 20000,
    priceText: '20.000 đ',
    perMonthText: '20.000 đ / tuần',
    tagline: 'Mở khóa tải giáo án 1 tuần & gia hạn phần mềm sau dùng thử 120 ngày'
  },
  {
    id: 'month_1',
    codePrefix: 'M1',
    name: 'Gói 1 Tháng (30 ngày)',
    shortLabel: '1 Tháng · 80k',
    durationDays: 30,
    priceVnd: 80000,
    priceText: '80.000 đ',
    perMonthText: '80.000 đ / tháng',
    tagline: 'Mở khóa toàn bộ tính năng nâng cao trong 30 ngày'
  },
  {
    id: 'semester_1',
    codePrefix: 'S1',
    name: 'Gói Toàn Bộ 1 Học Kỳ (HK I / HK II)',
    shortLabel: '1 Học kỳ · 360k',
    durationDays: 135,
    priceVnd: 360000,
    priceText: '360.000 đ',
    perMonthText: 'Trọn bộ 1 Học kỳ',
    tagline: 'Mở khóa tải toàn bộ giáo án 1 học kỳ & đăng ký sử dụng sau 120 ngày dùng thử',
    popular: true
  },
  {
    id: 'year_1',
    codePrefix: 'Y1',
    name: 'Gói Cả Năm Học (35 Tuần Tích Hợp)',
    shortLabel: 'Cả năm · 700k',
    durationDays: 365,
    priceVnd: 700000,
    priceText: '700.000 đ',
    perMonthText: 'Tiết kiệm 20.000 đ',
    tagline: 'Mở khóa tải trọn bộ giáo án cả năm học & sử dụng phần mềm trọn 1 năm',
    bestValue: true
  }
];

export const GROUP_DISCOUNT_LABEL = 'Liên hệ đội ngũ phát triển @HL PE SM2.0 (quantri@smartplan.pro.vn) để đăng ký sử dụng phần mềm sau gói dùng thử 120 ngày';

export const DONATION_BANK_INFO = {
  bankCode: 'VCB',
  bankName: 'Vietcombank',
  bankFullName: 'Ngân hàng TMCP Ngoại thương Việt Nam (Vietcombank)',
  accountNumber: '0271000960686',
  accountHolder: 'Lê Quốc Hưng',
  accountHolderAscii: 'LE QUOC HUNG',
  defaultTransferNote: 'Ung ho PE SmartPlan - [Tên / Trường]',
  qrFallbackTransferNote: 'Ung ho PE SmartPlan',
  title: 'Chung tay duy trì hệ thống & tiếp sức cho học sinh',
  purpose:
    'PE SmartPlan được chia sẻ miễn phí cho cộng đồng giáo viên Giáo dục Thể chất. Nếu thầy cô thấy công cụ hữu ích và muốn ủng hộ tùy tâm, kinh phí đóng góp sẽ được ưu tiên cho duy trì vận hành hệ thống/AI và mua sắm dụng cụ tập luyện, phần quà khích lệ, hỗ trợ học sinh có hoàn cảnh khó khăn.'
} as const;

export function buildDonationVietQrUrl(amountVnd?: number, transferNote?: string): string {
  const params = new URLSearchParams();
  if (amountVnd && amountVnd > 0) {
    params.set('amount', String(Math.round(amountVnd)));
  }
  const rawNote = transferNote || DONATION_BANK_INFO.defaultTransferNote;
  const qrSafeNote = rawNote.includes('[')
    ? DONATION_BANK_INFO.qrFallbackTransferNote
    : rawNote;
  params.set('addInfo', qrSafeNote);
  params.set('accountName', DONATION_BANK_INFO.accountHolderAscii);
  return `https://img.vietqr.io/image/${DONATION_BANK_INFO.bankCode}-${DONATION_BANK_INFO.accountNumber}-compact2.png?${params.toString()}`;
}

export function getSubscriptionPlanById(id: string): SubscriptionPlanOption {
  return SUBSCRIPTION_PLANS.find((p) => p.id === id) || SUBSCRIPTION_PLANS[0];
}

export function getSubscriptionPlanByPrefix(prefix: string): SubscriptionPlanOption | null {
  const upper = String(prefix || '').trim().toUpperCase();
  return SUBSCRIPTION_PLANS.find((p) => p.codePrefix === upper) || null;
}

const KEY_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const KEY_SIGNATURE_PEPPER = 'SMARTPLAN_GDTC_PRO_LQH_2026_V1';

export function computeLicenseChecksum(prefix: string, tokenPart: string): string {
  const input = `${prefix.toUpperCase()}-${tokenPart.toUpperCase()}-${KEY_SIGNATURE_PEPPER}`;
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b1;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 0x01000193);
    h2 = Math.imul(h2 ^ (ch + i * 17), 0x85ebca6b);
  }
  const combined = ((h1 >>> 0) ^ (h2 >>> 0)) >>> 0;
  let out = '';
  let val = combined;
  for (let i = 0; i < 4; i++) {
    out += KEY_ALPHABET[val % KEY_ALPHABET.length];
    val = Math.floor(val / KEY_ALPHABET.length) + ((h1 >>> (i * 5)) & 31);
  }
  return out;
}

export function generateSignedLicenseCode(planId: SubscriptionPlanId): string {
  const plan = getSubscriptionPlanById(planId);
  let randPart = '';
  for (let i = 0; i < 4; i++) {
    const idx =
      typeof crypto !== 'undefined' && crypto.getRandomValues
        ? crypto.getRandomValues(new Uint32Array(1))[0] % KEY_ALPHABET.length
        : Math.floor(Math.random() * KEY_ALPHABET.length);
    randPart += KEY_ALPHABET[idx];
  }
  const chk = computeLicenseChecksum(plan.codePrefix, randPart);
  return `GDTC-${plan.codePrefix}-${randPart}-${chk}`;
}

export function verifySignedLicenseCode(rawCode: string): {
  valid: boolean;
  normalizedCode: string;
  plan?: SubscriptionPlanOption;
} {
  const normalized = String(rawCode || '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '');
  const match = /^GDTC-(W1|M1|S1|Y1)-([A-Z0-9]{4})-([A-Z0-9]{4})$/.exec(normalized);
  if (!match) {
    return { valid: false, normalizedCode: normalized };
  }
  const [, prefix, randPart, chk] = match;
  const expected = computeLicenseChecksum(prefix, randPart);
  if (chk !== expected) {
    return { valid: false, normalizedCode: normalized };
  }
  const plan = getSubscriptionPlanByPrefix(prefix);
  if (!plan) {
    return { valid: false, normalizedCode: normalized };
  }
  return { valid: true, normalizedCode: normalized, plan };
}

export interface ComputedSubscriptionState {
  trialStartedAt: number;
  trialEndsAt: number;
  paidUntil?: number;
  paidPlanId?: SubscriptionPlanId;
  paidPlanLabel?: string;
  weekDownloadQuota?: number;
  unlockedWeeks?: number[];
  planTier: PlanTier;
  activeUntil: number | null;
  daysRemaining: number;
  hasFullAccess: boolean;
}

export const PLAN_TIER_RANK: Record<SubscriptionPlanId, number> = {
  week_1: 1,
  month_1: 2,
  semester_1: 3,
  year_1: 4
};

export function inferPlanIdFromDays(days: number): SubscriptionPlanId {
  if (days >= 300) return 'year_1';
  if (days >= 100) return 'semester_1';
  if (days >= 25) return 'month_1';
  return 'week_1';
}

export function getShortPaidPlanBadge(planId?: SubscriptionPlanId): string {
  switch (planId) {
    case 'year_1':
      return 'Cả Năm';
    case 'semester_1':
      return 'Học Kỳ';
    case 'month_1':
      return '1 Tháng';
    case 'week_1':
    default:
      return '1 Tuần';
  }
}

export interface WeekQuotaStatus {
  isLimitedToSingleWeek: boolean;
  quotaTotal: number;
  unlockedWeeks: number[];
  remainingSlots: number;
  isWeekAllowed: boolean;
  lockedReason?: string;
}

export function getWeekQuotaStatus(
  user:
    | {
        planTier?: PlanTier;
        hasFullAccess?: boolean;
        paidPlanId?: SubscriptionPlanId;
        weekDownloadQuota?: number;
        unlockedWeeks?: number[];
      }
    | null
    | undefined,
  week?: number
): WeekQuotaStatus {
  if (!user || user.planTier === 'admin_lifetime') {
    return {
      isLimitedToSingleWeek: false,
      quotaTotal: Infinity,
      unlockedWeeks: [],
      remainingSlots: Infinity,
      isWeekAllowed: Boolean(user && user.planTier === 'admin_lifetime')
    };
  }
  if (user.planTier !== 'paid' || user.hasFullAccess === false) {
    return {
      isLimitedToSingleWeek: false,
      quotaTotal: 0,
      unlockedWeeks: [],
      remainingSlots: 0,
      isWeekAllowed: false,
      lockedReason: 'Tài khoản miễn phí chưa được mở khóa tải về.'
    };
  }
  if ((user.paidPlanId || 'week_1') !== 'week_1') {
    return {
      isLimitedToSingleWeek: false,
      quotaTotal: Infinity,
      unlockedWeeks: [],
      remainingSlots: Infinity,
      isWeekAllowed: true
    };
  }

  const quotaTotal = Math.max(1, Number(user.weekDownloadQuota) || 1);
  const unlockedWeeks = Array.isArray(user.unlockedWeeks)
    ? Array.from(new Set(user.unlockedWeeks.filter((w) => Number.isInteger(w) && w >= 1 && w <= 35))).sort(
        (a, b) => a - b
      )
    : [];
  const remainingSlots = Math.max(0, quotaTotal - unlockedWeeks.length);
  const isWeekAllowed =
    typeof week === 'number'
      ? unlockedWeeks.includes(week) || remainingSlots > 0
      : remainingSlots > 0 || unlockedWeeks.length > 0;
  const usedLabel = unlockedWeeks.map((w) => `Tuần ${w}`).join(', ');
  const lockedReason =
    !isWeekAllowed && typeof week === 'number'
      ? `Gói 1 Tuần (20k) chỉ cho phép tải duy nhất ${quotaTotal} tuần (đã dùng cho ${usedLabel}). Các tuần khác đã khóa — mua thêm gói Tuần hoặc nâng cấp Học Kỳ / Cả Năm để tải Tuần ${week}.`
      : undefined;

  return {
    isLimitedToSingleWeek: true,
    quotaTotal,
    unlockedWeeks,
    remainingSlots,
    isWeekAllowed,
    lockedReason
  };
}

export interface FreeExperienceUnlockFlags {
  allowFreeLibraryDownload?: boolean;
  allowFreeCurrentWeekDownload?: boolean;
  allowFreeConsecutiveWeeksDownload?: boolean;
  freeConsecutiveWeeksCount?: number;
  allowFreeAllWeeksDownload?: boolean;
}

export interface FreeLibraryPolicyStatus {
  isLibraryFreeUnlocked: boolean;
  isUnlimitedEvent: boolean;
  freeWeeksLimit: number;
  usedFreeWeeks: number[];
  remainingFreeWeeks: number;
}

export function getFreeLibraryPolicyStatus(
  user:
    | {
        createdWeeks?: number[];
        downloadedWeeks?: number[];
        extraFreeWeeks?: number;
      }
    | null
    | undefined,
  freeFlags?: FreeExperienceUnlockFlags,
  extraUsedWeeks?: number[]
): FreeLibraryPolicyStatus {
  const extraGrantedWeeks = Math.max(0, Math.round(Number(user?.extraFreeWeeks) || 0));
  const isLibraryFreeUnlocked = Boolean(freeFlags?.allowFreeLibraryDownload || extraGrantedWeeks > 0);
  const isUnlimitedEvent = Boolean(
    freeFlags?.allowFreeLibraryDownload && freeFlags?.allowFreeAllWeeksDownload
  );
  const baseFreeWeeksLimit = freeFlags?.allowFreeConsecutiveWeeksDownload
    ? Math.max(1, Number(freeFlags.freeConsecutiveWeeksCount) || 4)
    : freeFlags?.allowFreeCurrentWeekDownload
    ? 1
    : Math.max(1, Number(freeFlags?.freeConsecutiveWeeksCount) || 4);
  const freeWeeksLimit = baseFreeWeeksLimit + extraGrantedWeeks;

  const usedFreeWeeks = Array.from(
    new Set(
      [
        ...(Array.isArray(user?.createdWeeks) ? user!.createdWeeks : []),
        ...(Array.isArray(user?.downloadedWeeks) ? user!.downloadedWeeks : []),
        ...(Array.isArray(extraUsedWeeks) ? extraUsedWeeks : [])
      ].filter((w) => Number.isInteger(w) && w >= 1 && w <= 35)
    )
  ).sort((a, b) => a - b);

  const remainingFreeWeeks = isUnlimitedEvent
    ? 35
    : Math.max(0, freeWeeksLimit - usedFreeWeeks.length);

  return {
    isLibraryFreeUnlocked,
    isUnlimitedEvent,
    freeWeeksLimit,
    usedFreeWeeks,
    remainingFreeWeeks
  };
}

export function canDownloadWeeklyPlan(
  user:
    | {
        planTier?: PlanTier;
        hasFullAccess?: boolean;
        paidPlanId?: SubscriptionPlanId;
        weekDownloadQuota?: number;
        unlockedWeeks?: number[];
      }
    | null
    | undefined,
  week?: number,
  freeFlags?: FreeExperienceUnlockFlags
): boolean {
  if (
    freeFlags?.allowFreeAllWeeksDownload ||
    freeFlags?.allowFreeCurrentWeekDownload ||
    freeFlags?.allowFreeConsecutiveWeeksDownload
  ) {
    return true;
  }
  if (!user) return false;
  if (user.planTier === 'admin_lifetime') return true;
  if (user.planTier !== 'paid' || user.hasFullAccess === false) return false;
  if ((user.paidPlanId || 'week_1') === 'week_1' && typeof week === 'number') {
    return getWeekQuotaStatus(user, week).isWeekAllowed;
  }
  return true;
}

export function canDownloadScopeByPlan(
  user:
    | {
        planTier?: PlanTier;
        hasFullAccess?: boolean;
        paidPlanId?: SubscriptionPlanId;
        weekDownloadQuota?: number;
        unlockedWeeks?: number[];
      }
    | null
    | undefined,
  scope: 'week_1' | 'weeks_4' | 'hk1' | 'hk2' | 'full_year',
  week?: number,
  freeFlags?: FreeExperienceUnlockFlags
): boolean {
  if (freeFlags?.allowFreeAllWeeksDownload) return true;
  if (
    scope === 'week_1' &&
    (freeFlags?.allowFreeCurrentWeekDownload || freeFlags?.allowFreeConsecutiveWeeksDownload)
  ) {
    return true;
  }
  if (scope === 'weeks_4' && freeFlags?.allowFreeConsecutiveWeeksDownload) return true;
  if (!user) return false;
  if (user.planTier === 'admin_lifetime') return true;
  if (user.planTier !== 'paid' || user.hasFullAccess === false) return false;
  const activeRank = PLAN_TIER_RANK[user.paidPlanId || 'week_1'] || 1;
  if (scope === 'week_1') {
    if ((user.paidPlanId || 'week_1') === 'week_1' && typeof week === 'number') {
      return getWeekQuotaStatus(user, week).isWeekAllowed;
    }
    return activeRank >= 1;
  }
  if (scope === 'weeks_4') return activeRank >= 2; // month_1, semester_1, or year_1
  if (scope === 'hk1' || scope === 'hk2') return activeRank >= 3; // semester_1 or year_1
  if (scope === 'full_year') return activeRank >= 4; // year_1
  return false;
}

export type WeeklyDownloadAccessMode =
  | 'admin'
  | 'plan_unlimited'
  | 'free_experience'
  | 'free_quota_exhausted'
  | 'paid_credit'
  | 'free_created_bonus'
  | 'needs_create_week'
  | 'needs_relogin'
  | 'locked';

export function hasActiveFullPlan(
  user:
    | {
        planTier?: PlanTier;
        hasFullAccess?: boolean;
        paidPlanId?: SubscriptionPlanId;
      }
    | null
    | undefined
): boolean {
  if (!user) return false;
  if (user.planTier === 'admin_lifetime') return true;
  if (user.planTier !== 'paid' || user.hasFullAccess === false) return false;
  const planId = user.paidPlanId || 'week_1';
  return planId === 'month_1' || planId === 'semester_1' || planId === 'year_1';
}

export function getWeeklyDownloadAccess(
  user:
    | {
        planTier?: PlanTier;
        hasFullAccess?: boolean;
        paidPlanId?: SubscriptionPlanId;
        weekDownloadQuota?: number;
        unlockedWeeks?: number[];
        weeklyPaidCredits?: number;
        freeCreatedWeekCredits?: number;
        pendingBonusAfterRelogin?: number;
        createdWeeks?: number[];
        downloadedWeeks?: number[];
        extraFreeWeeks?: number;
      }
    | null
    | undefined,
  week: number,
  freeFlags?: FreeExperienceUnlockFlags,
  extraUsedWeeks?: number[]
): WeeklyDownloadAccessMode {
  if (!user) return 'locked';
  if (user.planTier === 'admin_lifetime') return 'admin';
  if (hasActiveFullPlan(user)) return 'plan_unlimited';

  if ((user.weeklyPaidCredits || 0) > 0) {
    return 'paid_credit';
  }
  if (user.planTier === 'paid' && user.hasFullAccess !== false && (user.paidPlanId || 'week_1') === 'week_1') {
    if (getWeekQuotaStatus(user, week).isWeekAllowed) {
      return 'paid_credit';
    }
  }

  // Library free downloads are LOCKED by default until Admin explicitly turns on allowFreeLibraryDownload
  // OR explicitly reopens extraFreeWeeks for this specific teacher account.
  const extraGrantedWeeks = Math.max(0, Math.round(Number(user.extraFreeWeeks) || 0));
  if (freeFlags?.allowFreeLibraryDownload || extraGrantedWeeks > 0) {
    const policy = getFreeLibraryPolicyStatus(user, freeFlags, extraUsedWeeks);
    if (
      policy.isUnlimitedEvent ||
      policy.usedFreeWeeks.includes(week) ||
      policy.usedFreeWeeks.length < policy.freeWeeksLimit
    ) {
      return 'free_experience';
    }
    return 'free_quota_exhausted';
  }

  if ((user.freeCreatedWeekCredits || 0) > 0) {
    const createdList = Array.isArray(user.createdWeeks) ? user.createdWeeks : [];
    return createdList.includes(week) ? 'free_created_bonus' : 'needs_create_week';
  }

  if ((user.pendingBonusAfterRelogin || 0) > 0) {
    return 'needs_relogin';
  }

  return 'locked';
}

export function computeSubscriptionState(input: {
  email: string;
  createdAt: number;
  trialStartedAt?: number;
  trialEndsAt?: number;
  paidUntil?: number;
  paidPlanId?: SubscriptionPlanId;
  paidPlanLabel?: string;
  weekDownloadQuota?: number;
  unlockedWeeks?: number[];
}): ComputedSubscriptionState {
  const now = Date.now();
  const created = Number(input.createdAt) || now;
  const trialStartedAt = Number(input.trialStartedAt) || created;
  const trialEndsAt = Number(input.trialEndsAt) || trialStartedAt + TRIAL_DURATION_DAYS * DAY_MS;
  const paidUntil = input.paidUntil ? Number(input.paidUntil) : undefined;

  const cleanOwnerEmail = String(input.email || '').trim().toLowerCase();
  if (cleanOwnerEmail === ADMIN_OWNER_EMAIL || cleanOwnerEmail === 'quantri@smartplan.pro.vn') {
    return {
      trialStartedAt,
      trialEndsAt,
      paidUntil,
      paidPlanId: 'year_1',
      paidPlanLabel: 'Quản trị viên · Toàn quyền',
      planTier: 'admin_lifetime',
      activeUntil: null,
      daysRemaining: 9999,
      hasFullAccess: true
    };
  }

  if (paidUntil && paidUntil > now) {
    const remainingDays = Math.max(1, Math.ceil((paidUntil - now) / DAY_MS));
    const resolvedPlanId = input.paidPlanId || inferPlanIdFromDays(remainingDays);
    const resolvedPlanLabel = input.paidPlanLabel || getSubscriptionPlanById(resolvedPlanId).name;
    const isSingleWeek = resolvedPlanId === 'week_1';
    const unlockedWeeks = Array.isArray(input.unlockedWeeks)
      ? Array.from(new Set(input.unlockedWeeks.filter((w) => Number.isInteger(w) && w >= 1 && w <= 35))).sort(
          (a, b) => a - b
        )
      : [];
    return {
      trialStartedAt,
      trialEndsAt,
      paidUntil,
      paidPlanId: resolvedPlanId,
      paidPlanLabel: resolvedPlanLabel,
      weekDownloadQuota: isSingleWeek ? Math.max(1, Number(input.weekDownloadQuota) || 1) : undefined,
      unlockedWeeks: isSingleWeek ? unlockedWeeks : undefined,
      planTier: 'paid',
      activeUntil: paidUntil,
      daysRemaining: remainingDays,
      hasFullAccess: true
    };
  }

  if (trialEndsAt > now) {
    return {
      trialStartedAt,
      trialEndsAt,
      paidUntil,
      planTier: 'trial',
      activeUntil: trialEndsAt,
      daysRemaining: Math.max(1, Math.ceil((trialEndsAt - now) / DAY_MS)),
      hasFullAccess: true
    };
  }

  return {
    trialStartedAt,
    trialEndsAt,
    paidUntil,
    planTier: 'expired',
    activeUntil: paidUntil && paidUntil > trialEndsAt ? paidUntil : trialEndsAt,
    daysRemaining: 0,
    hasFullAccess: false
  };
}

export function formatVnDate(ts?: number | null): string {
  if (!ts) return '—';
  try {
    return new Date(ts).toLocaleDateString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  } catch {
    return '—';
  }
}
