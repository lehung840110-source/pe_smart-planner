export type AnnouncementTone = 'info' | 'success' | 'warning' | 'holiday';

export interface LiveAppConfig {
  // Feature Flags & Free Experience Unlocks
  allowFreeCurrentWeekDownload: boolean;
  allowFreeConsecutiveWeeksDownload: boolean;
  freeConsecutiveWeeksCount: number;
  allowFreeAllWeeksDownload: boolean;
  allowGuestPreviewWithoutLogin: boolean;
  // Branding & Global Announcement CMS
  appName: string;
  appVersionBadge: string;
  appSubtitle: string;
  footerDescription: string;
  authorName: string;
  authorOrg: string;
  supportEmail: string;
  supportPhone: string;
  announcementEnabled: boolean;
  announcementText: string;
  announcementTone: AnnouncementTone;
  // Pricing, Trial & VietQR Bank Info
  trialDurationDays: number;
  priceWeekVnd: number;
  priceMonthVnd: number;
  priceSemesterVnd: number;
  priceFullYearVnd: number;
  bankCode: string;
  bankName: string;
  bankAccountNumber: string;
  bankAccountHolder: string;
  bankAccountHolderAscii: string;
  // Maintenance Mode
  maintenanceMode: boolean;
  maintenanceMessage: string;
  updatedAt: number;
}

export const DEFAULT_APP_CONFIG: LiveAppConfig = {
  allowFreeCurrentWeekDownload: true,
  allowFreeConsecutiveWeeksDownload: true,
  freeConsecutiveWeeksCount: 4,
  allowFreeAllWeeksDownload: false,
  allowGuestPreviewWithoutLogin: true,
  appName: 'PE SmartPlan',
  appVersionBadge: '2.0',
  appSubtitle: 'Giáo án GDTC Tiểu học · GDPT 2018',
  footerDescription:
    'Hỗ trợ giáo viên Giáo dục Thể chất tiểu học soạn Kế hoạch bài dạy 4 cột, quản lý kho ảnh SGK, sơ đồ trò chơi và xuất Word A4 nhanh gọn trên cả máy tính và điện thoại.',
  authorName: 'Lê Quốc Hưng',
  authorOrg: 'Trường TH&THCS Nghĩa Hiệp',
  supportEmail: 'lehung840110@gmail.com',
  supportPhone: '',
  announcementEnabled: false,
  announcementText: '',
  announcementTone: 'info',
  trialDurationDays: 120,
  priceWeekVnd: 20000,
  priceMonthVnd: 80000,
  priceSemesterVnd: 360000,
  priceFullYearVnd: 700000,
  bankCode: 'VCB',
  bankName: 'Vietcombank',
  bankAccountNumber: '0271000960686',
  bankAccountHolder: 'Lê Quốc Hưng',
  bankAccountHolderAscii: 'LE QUOC HUNG',
  maintenanceMode: false,
  maintenanceMessage:
    'Hệ thống đang được quản trị viên cập nhật dữ liệu giáo án. Vui lòng quay lại sau ít phút!',
  updatedAt: 0
};

export const APP_CONFIG_STORAGE_KEY = 'gdtc_live_app_config_v1';
export const APP_CONFIG_UPDATED_EVENT = 'gdtc_live_app_config_updated';

function clampInt(val: unknown, fallback: number, min: number, max: number): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
}

export function normalizeAppConfig(raw: Partial<LiveAppConfig> | null | undefined): LiveAppConfig {
  const d = DEFAULT_APP_CONFIG;
  if (!raw || typeof raw !== 'object') return { ...d };
  const toneRaw = raw.announcementTone;
  const announcementTone: AnnouncementTone =
    toneRaw === 'success' || toneRaw === 'warning' || toneRaw === 'holiday' ? toneRaw : 'info';

  return {
    allowFreeCurrentWeekDownload:
      typeof raw.allowFreeCurrentWeekDownload === 'boolean'
        ? raw.allowFreeCurrentWeekDownload
        : d.allowFreeCurrentWeekDownload,
    allowFreeConsecutiveWeeksDownload:
      typeof raw.allowFreeConsecutiveWeeksDownload === 'boolean'
        ? raw.allowFreeConsecutiveWeeksDownload
        : d.allowFreeConsecutiveWeeksDownload,
    freeConsecutiveWeeksCount: clampInt(raw.freeConsecutiveWeeksCount, d.freeConsecutiveWeeksCount, 1, 10),
    allowFreeAllWeeksDownload:
      typeof raw.allowFreeAllWeeksDownload === 'boolean'
        ? raw.allowFreeAllWeeksDownload
        : d.allowFreeAllWeeksDownload,
    allowGuestPreviewWithoutLogin:
      typeof raw.allowGuestPreviewWithoutLogin === 'boolean'
        ? raw.allowGuestPreviewWithoutLogin
        : d.allowGuestPreviewWithoutLogin,
    appName: typeof raw.appName === 'string' && raw.appName.trim() ? raw.appName.trim().slice(0, 60) : d.appName,
    appVersionBadge:
      typeof raw.appVersionBadge === 'string' ? raw.appVersionBadge.trim().slice(0, 20) : d.appVersionBadge,
    appSubtitle:
      typeof raw.appSubtitle === 'string' && raw.appSubtitle.trim()
        ? raw.appSubtitle.trim().slice(0, 120)
        : d.appSubtitle,
    footerDescription:
      typeof raw.footerDescription === 'string'
        ? raw.footerDescription.trim().slice(0, 320)
        : d.footerDescription,
    authorName:
      typeof raw.authorName === 'string' && raw.authorName.trim()
        ? raw.authorName.trim().slice(0, 80)
        : d.authorName,
    authorOrg: typeof raw.authorOrg === 'string' ? raw.authorOrg.trim().slice(0, 120) : d.authorOrg,
    supportEmail:
      typeof raw.supportEmail === 'string' && raw.supportEmail.trim()
        ? raw.supportEmail.trim().slice(0, 100)
        : d.supportEmail,
    supportPhone: typeof raw.supportPhone === 'string' ? raw.supportPhone.trim().slice(0, 40) : d.supportPhone,
    announcementEnabled:
      typeof raw.announcementEnabled === 'boolean' ? raw.announcementEnabled : d.announcementEnabled,
    announcementText:
      typeof raw.announcementText === 'string' ? raw.announcementText.trim().slice(0, 260) : d.announcementText,
    announcementTone,
    trialDurationDays: clampInt(raw.trialDurationDays, d.trialDurationDays, 1, 3650),
    priceWeekVnd: clampInt(raw.priceWeekVnd, d.priceWeekVnd, 0, 10_000_000),
    priceMonthVnd: clampInt(raw.priceMonthVnd, d.priceMonthVnd, 0, 20_000_000),
    priceSemesterVnd: clampInt(raw.priceSemesterVnd, d.priceSemesterVnd, 0, 30_000_000),
    priceFullYearVnd: clampInt(raw.priceFullYearVnd, d.priceFullYearVnd, 0, 50_000_000),
    bankCode:
      typeof raw.bankCode === 'string' && raw.bankCode.trim()
        ? raw.bankCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 16) || d.bankCode
        : d.bankCode,
    bankName:
      typeof raw.bankName === 'string' && raw.bankName.trim() ? raw.bankName.trim().slice(0, 60) : d.bankName,
    bankAccountNumber:
      typeof raw.bankAccountNumber === 'string' && raw.bankAccountNumber.trim()
        ? raw.bankAccountNumber.trim().replace(/[^0-9A-Za-z]/g, '').slice(0, 32) || d.bankAccountNumber
        : d.bankAccountNumber,
    bankAccountHolder:
      typeof raw.bankAccountHolder === 'string' && raw.bankAccountHolder.trim()
        ? raw.bankAccountHolder.trim().slice(0, 80)
        : d.bankAccountHolder,
    bankAccountHolderAscii:
      typeof raw.bankAccountHolderAscii === 'string' && raw.bankAccountHolderAscii.trim()
        ? raw.bankAccountHolderAscii.trim().toUpperCase().replace(/[^A-Z0-9 ]/g, '').slice(0, 60) ||
          d.bankAccountHolderAscii
        : d.bankAccountHolderAscii,
    maintenanceMode: typeof raw.maintenanceMode === 'boolean' ? raw.maintenanceMode : d.maintenanceMode,
    maintenanceMessage:
      typeof raw.maintenanceMessage === 'string' && raw.maintenanceMessage.trim()
        ? raw.maintenanceMessage.trim().slice(0, 280)
        : d.maintenanceMessage,
    updatedAt: Number.isFinite(Number(raw.updatedAt)) ? Number(raw.updatedAt) : 0
  };
}

export function loadCachedAppConfig(): LiveAppConfig {
  try {
    const raw = localStorage.getItem(APP_CONFIG_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_APP_CONFIG };
    return normalizeAppConfig(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_APP_CONFIG };
  }
}

export function saveCachedAppConfig(config: LiveAppConfig): void {
  try {
    localStorage.setItem(APP_CONFIG_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // ignore storage quota errors
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent<LiveAppConfig>(APP_CONFIG_UPDATED_EVENT, { detail: config }));
  }
}

export async function fetchServerAppConfig(): Promise<LiveAppConfig | null> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return null;
  try {
    const res = await fetch('/api/app-config', { method: 'GET' });
    if (!res.ok) return null;
    const data = await res.json();
    if (data?.success && data?.config) {
      const normalized = normalizeAppConfig(data.config);
      saveCachedAppConfig(normalized);
      return normalized;
    }
    return null;
  } catch {
    return null;
  }
}

export async function saveServerAppConfig(
  config: Partial<LiveAppConfig>,
  token: string | null | undefined
): Promise<{ success: boolean; config: LiveAppConfig; syncedToServer: boolean; error?: string }> {
  const optimistic = normalizeAppConfig({
    ...loadCachedAppConfig(),
    ...config,
    updatedAt: Date.now()
  });

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    saveCachedAppConfig(optimistic);
    return { success: true, config: optimistic, syncedToServer: false };
  }

  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;

    const res = await fetch('/api/admin/app-config', {
      method: 'PUT',
      headers,
      body: JSON.stringify({ config: optimistic })
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.success) {
      return {
        success: false,
        config: loadCachedAppConfig(),
        syncedToServer: false,
        error: data?.error || 'Không thể lưu cấu hình lên máy chủ.'
      };
    }

    const saved = normalizeAppConfig(data.config);
    saveCachedAppConfig(saved);
    return { success: true, config: saved, syncedToServer: true };
  } catch {
    saveCachedAppConfig(optimistic);
    return { success: true, config: optimistic, syncedToServer: false };
  }
}

export async function adminManageUserAccount(
  email: string,
  action: 'reset_free' | 'grant_year' | 'delete',
  token: string | null | undefined
): Promise<{ success: boolean; error?: string }> {
  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch('/api/admin/manage-user', {
      method: 'POST',
      headers,
      body: JSON.stringify({ email, action })
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.success) {
      return { success: false, error: data?.error || 'Không thể thực hiện thao tác quản trị tài khoản.' };
    }
    return { success: true };
  } catch {
    return { success: false, error: 'Không kết nối được máy chủ lúc này.' };
  }
}

export function buildLiveVietQrUrl(
  config: LiveAppConfig,
  amountVnd?: number,
  transferNote?: string
): string {
  const params = new URLSearchParams();
  if (amountVnd && amountVnd > 0) {
    params.set('amount', String(Math.round(amountVnd)));
  }
  const safeNote = transferNote && !transferNote.includes('[') ? transferNote : 'Ung ho PE SmartPlan';
  params.set('addInfo', safeNote);
  params.set('accountName', config.bankAccountHolderAscii || 'LE QUOC HUNG');
  const code = config.bankCode || 'VCB';
  const acc = config.bankAccountNumber || '0271000960686';
  return `https://img.vietqr.io/image/${code}-${acc}-compact2.png?${params.toString()}`;
}
