import {
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc
} from 'firebase/firestore';
import {
  auth,
  db,
  isFirebaseAdminUser,
  isFirestoreQuotaExceededError,
  isFirestoreWriteQuotaExhausted,
  markFirestoreWriteQuotaExhausted,
  signInFirebaseAdminPopup
} from '../firebase';

import type { AppFeatureKey } from '../utils/featureAccess';
import { sanitizeFeatureKeyList } from '../utils/featureAccess';

export type AnnouncementTone = 'info' | 'success' | 'warning' | 'holiday';

export interface LiveAppConfig {
  // Feature Flags & Free Experience Unlocks
  allowFreeLibraryDownload: boolean;
  allowFreeCurrentWeekDownload: boolean;
  allowFreeConsecutiveWeeksDownload: boolean;
  freeConsecutiveWeeksCount: number;
  allowFreeAllWeeksDownload: boolean;
  allowGuestPreviewWithoutLogin: boolean;
  // App Module Feature Unlocks (Admin Live Toggle for Trial/Free Accounts)
  allowFreeImageScan: boolean;
  allowFreeAiHdCreate: boolean;
  allowFreeHdImageDownload: boolean;
  allowFreeHocLieuGdtc: boolean;
  allowFreeVirtualTeacher: boolean;
  allowFreeTemplateLab: boolean;
  // Global Admin Switches for AI Image & Video Generation Modes (Free 0đ vs Paid Pro)
  enableFreeAiMediaMode: boolean;
  enablePaidAiMediaMode: boolean;
  // Branding & Global Announcement CMS
  appName: string;
  appVersionBadge: string;
  appSubtitle: string;
  footerDescription: string;
  authorName: string;
  authorOrg: string;
  supportEmail: string;
  supportPhone: string;
  fanpageName: string;
  fanpageUrl: string;
  facebookGroupUrl: string;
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
  // LOCKED by default: Free accounts cannot download directly from Library until Admin opens it
  allowFreeLibraryDownload: false,
  allowFreeCurrentWeekDownload: true,
  allowFreeConsecutiveWeeksDownload: true,
  freeConsecutiveWeeksCount: 4,
  allowFreeAllWeeksDownload: false,
  allowGuestPreviewWithoutLogin: true,
  allowFreeImageScan: true,
  allowFreeAiHdCreate: true,
  allowFreeHdImageDownload: false,
  allowFreeHocLieuGdtc: true,
  allowFreeVirtualTeacher: true,
  allowFreeTemplateLab: true,
  enableFreeAiMediaMode: true,
  enablePaidAiMediaMode: true,
  appName: 'PE SmartPlan',
  appVersionBadge: '2.0',
  appSubtitle: 'Giáo án GDTC Tiểu học · GDPT 2018',
  footerDescription:
    'Hỗ trợ giáo viên Giáo dục Thể chất tiểu học soạn Kế hoạch bài dạy 4 cột, quản lý kho ảnh SGK, sơ đồ trò chơi và xuất Word A4 nhanh gọn trên cả máy tính và điện thoại.',
  authorName: 'Lê Quốc Hưng',
  authorOrg: 'Trường TH&THCS Nghĩa Hiệp',
  supportEmail: 'quantri@smartplan.pro.vn',
  supportPhone: '0915900112',
  fanpageName: 'PE SmartPlan 2.0 — Giáo Án GDTC 2018',
  fanpageUrl: 'https://www.facebook.com/PESMARTPLAN20',
  facebookGroupUrl: 'https://www.facebook.com/groups/1439037848220116',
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

export const APP_CONFIG_STORAGE_KEY = 'gdtc_live_app_config_v2';
export const APP_CONFIG_UPDATED_EVENT = 'gdtc_live_app_config_updated';

const FIRESTORE_SETTINGS_COLLECTION = 'app_settings';
const FIRESTORE_SETTINGS_DOC_ID = 'live_config';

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
    allowFreeLibraryDownload:
      typeof raw.allowFreeLibraryDownload === 'boolean'
        ? raw.allowFreeLibraryDownload
        : d.allowFreeLibraryDownload,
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
    allowFreeImageScan:
      typeof raw.allowFreeImageScan === 'boolean'
        ? raw.allowFreeImageScan
        : d.allowFreeImageScan,
    allowFreeAiHdCreate:
      typeof raw.allowFreeAiHdCreate === 'boolean'
        ? raw.allowFreeAiHdCreate
        : d.allowFreeAiHdCreate,
    allowFreeHdImageDownload:
      typeof raw.allowFreeHdImageDownload === 'boolean'
        ? raw.allowFreeHdImageDownload
        : d.allowFreeHdImageDownload,
    allowFreeHocLieuGdtc:
      typeof raw.allowFreeHocLieuGdtc === 'boolean'
        ? raw.allowFreeHocLieuGdtc
        : d.allowFreeHocLieuGdtc,
    allowFreeVirtualTeacher:
      typeof raw.allowFreeVirtualTeacher === 'boolean'
        ? raw.allowFreeVirtualTeacher
        : d.allowFreeVirtualTeacher,
    allowFreeTemplateLab:
      typeof raw.allowFreeTemplateLab === 'boolean'
        ? raw.allowFreeTemplateLab
        : d.allowFreeTemplateLab,
    enableFreeAiMediaMode:
      typeof raw.enableFreeAiMediaMode === 'boolean'
        ? raw.enableFreeAiMediaMode
        : d.enableFreeAiMediaMode,
    enablePaidAiMediaMode:
      typeof raw.enablePaidAiMediaMode === 'boolean'
        ? raw.enablePaidAiMediaMode
        : d.enablePaidAiMediaMode,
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
        ? raw.supportEmail.trim().toLowerCase() === 'lehung840110@gmail.com'
          ? d.supportEmail
          : raw.supportEmail.trim().slice(0, 100)
        : d.supportEmail,
    supportPhone: typeof raw.supportPhone === 'string' ? raw.supportPhone.trim().slice(0, 40) : d.supportPhone,
    fanpageName:
      typeof raw.fanpageName === 'string' && raw.fanpageName.trim()
        ? raw.fanpageName.trim().slice(0, 100)
        : d.fanpageName,
    fanpageUrl:
      typeof raw.fanpageUrl === 'string' && /^https?:\/\//i.test(raw.fanpageUrl.trim())
        ? raw.fanpageUrl.trim().slice(0, 260)
        : d.fanpageUrl,
    facebookGroupUrl:
      typeof raw.facebookGroupUrl === 'string' && /^https?:\/\//i.test(raw.facebookGroupUrl.trim())
        ? raw.facebookGroupUrl.trim().slice(0, 260)
        : d.facebookGroupUrl,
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
    updatedAt: Number.isFinite(Number(raw.updatedAt))
      ? Number(raw.updatedAt)
      : Number.isFinite(Number((raw as any).updatedAtMs))
      ? Number((raw as any).updatedAtMs)
      : 0
  };
}

function buildFirestoreSettingsPayload(cfg: LiveAppConfig, uid: string) {
  return {
    allowFreeLibraryDownload: Boolean(cfg.allowFreeLibraryDownload),
    allowFreeCurrentWeekDownload: Boolean(cfg.allowFreeCurrentWeekDownload),
    allowFreeConsecutiveWeeksDownload: Boolean(cfg.allowFreeConsecutiveWeeksDownload),
    freeConsecutiveWeeksCount: clampInt(cfg.freeConsecutiveWeeksCount, 4, 1, 10),
    allowFreeAllWeeksDownload: Boolean(cfg.allowFreeAllWeeksDownload),
    allowGuestPreviewWithoutLogin: Boolean(cfg.allowGuestPreviewWithoutLogin),
    allowFreeImageScan: Boolean(cfg.allowFreeImageScan),
    allowFreeAiHdCreate: Boolean(cfg.allowFreeAiHdCreate),
    allowFreeHdImageDownload: Boolean(cfg.allowFreeHdImageDownload),
    allowFreeHocLieuGdtc: Boolean(cfg.allowFreeHocLieuGdtc),
    allowFreeVirtualTeacher: Boolean(cfg.allowFreeVirtualTeacher),
    allowFreeTemplateLab: Boolean(cfg.allowFreeTemplateLab),
    enableFreeAiMediaMode: Boolean(cfg.enableFreeAiMediaMode),
    enablePaidAiMediaMode: Boolean(cfg.enablePaidAiMediaMode),
    appName: (cfg.appName || DEFAULT_APP_CONFIG.appName).slice(0, 60),
    appVersionBadge: (cfg.appVersionBadge || '').slice(0, 20),
    appSubtitle: (cfg.appSubtitle || DEFAULT_APP_CONFIG.appSubtitle).slice(0, 120),
    footerDescription: (cfg.footerDescription || '').slice(0, 320),
    authorName: (cfg.authorName || DEFAULT_APP_CONFIG.authorName).slice(0, 80),
    authorOrg: (cfg.authorOrg || '').slice(0, 120),
    announcementEnabled: Boolean(cfg.announcementEnabled),
    announcementText: (cfg.announcementText || '').slice(0, 260),
    announcementTone: cfg.announcementTone,
    trialDurationDays: clampInt(cfg.trialDurationDays, 120, 1, 3650),
    priceWeekVnd: clampInt(cfg.priceWeekVnd, 20000, 0, 10_000_000),
    priceMonthVnd: clampInt(cfg.priceMonthVnd, 80000, 0, 20_000_000),
    priceSemesterVnd: clampInt(cfg.priceSemesterVnd, 360000, 0, 30_000_000),
    priceFullYearVnd: clampInt(cfg.priceFullYearVnd, 700000, 0, 50_000_000),
    bankCode: (cfg.bankCode || 'VCB').slice(0, 16),
    bankName: (cfg.bankName || 'Vietcombank').slice(0, 60),
    bankAccountNumber: (cfg.bankAccountNumber || '0271000960686').slice(0, 32),
    bankAccountHolder: (cfg.bankAccountHolder || 'Lê Quốc Hưng').slice(0, 80),
    bankAccountHolderAscii: (cfg.bankAccountHolderAscii || 'LE QUOC HUNG').slice(0, 60),
    maintenanceMode: Boolean(cfg.maintenanceMode),
    maintenanceMessage: (cfg.maintenanceMessage || DEFAULT_APP_CONFIG.maintenanceMessage).slice(0, 280),
    updatedAtMs: Math.max(0, Math.round(cfg.updatedAt || Date.now())),
    updatedByUid: uid.slice(0, 128)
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

export async function fetchFirestoreAppConfig(): Promise<LiveAppConfig | null> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return null;
  try {
    const ref = doc(db, FIRESTORE_SETTINGS_COLLECTION, FIRESTORE_SETTINGS_DOC_ID);
    const snap = await getDoc(ref);
    if (!snap.exists()) return null;
    const data = snap.data();
    return normalizeAppConfig({
      ...(data as Partial<LiveAppConfig>),
      updatedAt: Number(data.updatedAtMs) || 0
    });
  } catch {
    return null;
  }
}

export function subscribeFirestoreAppConfig(
  onUpdate: (config: LiveAppConfig) => void
): () => void {
  try {
    const ref = doc(db, FIRESTORE_SETTINGS_COLLECTION, FIRESTORE_SETTINGS_DOC_ID);
    return onSnapshot(
      ref,
      (snap) => {
        if (!snap.exists()) return;
        const data = snap.data();
        const normalized = normalizeAppConfig({
          ...(data as Partial<LiveAppConfig>),
          updatedAt: Number(data.updatedAtMs) || 0
        });
        saveCachedAppConfig(normalized);
        onUpdate(normalized);
      },
      () => {
        // Ignore offline/network snapshot errors cleanly; cached & HTTP config remain active
      }
    );
  } catch {
    return () => {};
  }
}

async function saveFirestoreAppConfig(
  config: LiveAppConfig,
  allowInteractiveAdminLogin = false
): Promise<{ synced: boolean; error?: string }> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return { synced: false };
  }
  if (isFirestoreWriteQuotaExhausted()) {
    return { synced: false };
  }
  try {
    let fbUser = auth.currentUser;
    if (!isFirebaseAdminUser(fbUser) && allowInteractiveAdminLogin) {
      try {
        fbUser = await signInFirebaseAdminPopup();
      } catch {
        return { synced: false };
      }
    }
    if (!fbUser || !isFirebaseAdminUser(fbUser)) {
      return { synced: false };
    }

    const ref = doc(db, FIRESTORE_SETTINGS_COLLECTION, FIRESTORE_SETTINGS_DOC_ID);
    const payload = buildFirestoreSettingsPayload(config, fbUser.uid);
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, {
        ...payload,
        updatedAt: serverTimestamp()
      });
    } else {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    }
    return { synced: true };
  } catch (err) {
    if (isFirestoreQuotaExceededError(err)) {
      markFirestoreWriteQuotaExhausted();
    }
    return {
      synced: false,
      error: err instanceof Error ? err.message : String(err)
    };
  }
}

export async function fetchServerAppConfig(): Promise<LiveAppConfig | null> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return null;

  const [cloudCfg, apiCfg] = await Promise.all([
    fetchFirestoreAppConfig(),
    (async () => {
      try {
        const res = await fetch('/api/app-config', { method: 'GET' });
        if (!res.ok) return null;
        const data = await res.json();
        if (data?.success && data?.config) {
          return normalizeAppConfig(data.config);
        }
        return null;
      } catch {
        return null;
      }
    })()
  ]);

  let winner: LiveAppConfig | null = null;
  if (cloudCfg && apiCfg) {
    winner = cloudCfg.updatedAt >= apiCfg.updatedAt ? cloudCfg : apiCfg;
  } else {
    winner = cloudCfg || apiCfg;
  }

  if (winner) {
    saveCachedAppConfig(winner);
  }
  return winner;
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

  let serverSaved: LiveAppConfig | null = null;
  let apiAuthError: string | undefined;

  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;

    const res = await fetch('/api/admin/app-config', {
      method: 'PUT',
      headers,
      body: JSON.stringify({ config: optimistic })
    });
    const data = await res.json().catch(() => null);
    if (res.ok && data?.success && data?.config) {
      serverSaved = normalizeAppConfig(data.config);
    } else if (res.status === 401 || res.status === 403) {
      apiAuthError = data?.error || 'Chỉ quản trị viên mới có quyền cập nhật cấu hình ứng dụng.';
    }
  } catch {
    // Express API unavailable (e.g. Vercel static deployment) -> rely on Firestore sync below
  }

  if (apiAuthError && !isFirebaseAdminUser(auth.currentUser)) {
    return {
      success: false,
      config: loadCachedAppConfig(),
      syncedToServer: false,
      error: apiAuthError
    };
  }

  const finalConfig = serverSaved || optimistic;
  // Sync to Firestore so Vercel & all client devices receive the live Admin flag immediately
  const cloudRes = await saveFirestoreAppConfig(finalConfig, !serverSaved);

  saveCachedAppConfig(finalConfig);
  return {
    success: true,
    config: finalConfig,
    syncedToServer: Boolean(serverSaved || cloudRes.synced)
  };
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

// ============================================================
// PER-ACCOUNT FEATURE UNLOCK & FREE-QUOTA REOPEN GRANTS
// (Zero-PII Firestore + Express Server + LocalStorage)
// ============================================================
const FIRESTORE_FEATURE_GRANTS_COLLECTION = 'user_feature_grants';
const LOCAL_FEATURE_GRANTS_CACHE_KEY = 'gdtc_user_feature_grants_cache_v2';
const LEGACY_FEATURE_GRANTS_CACHE_KEY = 'gdtc_user_feature_grants_cache_v1';
export const USER_FEATURE_GRANTS_UPDATED_EVENT = 'gdtc_user_feature_grants_updated';

export const DEFAULT_FREE_QUOTA_REOPEN_MESSAGE =
  'Kính thưa Quý thầy cô, tài khoản miễn phí của thầy cô được quản trị viên cấp quyền sử dụng lượt tạo tiếp theo. Cảm ơn Quý thầy cô! Gửi đánh giá góp ý và chia sẻ ứng dụng cho Quý thầy cô khác để được thêm lượt tạo mới.';

export interface UserAccountGrantRecord {
  features: AppFeatureKey[];
  extraFreeWeeks: number;
  reopenGrantCount: number;
  reopenNoticeAtMs: number;
  reopenNoticeText: string;
  updatedAtMs: number;
}

export const EMPTY_USER_ACCOUNT_GRANT: UserAccountGrantRecord = {
  features: [],
  extraFreeWeeks: 0,
  reopenGrantCount: 0,
  reopenNoticeAtMs: 0,
  reopenNoticeText: '',
  updatedAtMs: 0
};

function normalizeUserAccountGrant(raw: unknown): UserAccountGrantRecord {
  if (!raw || typeof raw !== 'object') return { ...EMPTY_USER_ACCOUNT_GRANT };
  const r = raw as Record<string, unknown>;
  const extraRaw = Number(r.extraFreeWeeks);
  const countRaw = Number(r.reopenGrantCount);
  const noticeAtRaw = Number(r.reopenNoticeAtMs);
  const updatedAtRaw = Number(r.updatedAtMs);
  return {
    features: sanitizeFeatureKeyList(r.features),
    extraFreeWeeks: Number.isFinite(extraRaw) ? Math.max(0, Math.min(100, Math.round(extraRaw))) : 0,
    reopenGrantCount: Number.isFinite(countRaw) ? Math.max(0, Math.min(50, Math.round(countRaw))) : 0,
    reopenNoticeAtMs: Number.isFinite(noticeAtRaw) ? Math.max(0, Math.round(noticeAtRaw)) : 0,
    reopenNoticeText:
      typeof r.reopenNoticeText === 'string' ? r.reopenNoticeText.trim().slice(0, 360) : '',
    updatedAtMs: Number.isFinite(updatedAtRaw) ? Math.max(0, Math.round(updatedAtRaw)) : 0
  };
}

function normalizeEmailForGrant(email: string): string {
  return String(email || '')
    .replace(/[\s\u200B-\u200D\uFEFF]+/g, '')
    .trim()
    .toLowerCase();
}

function fallbackDeterministicHash(input: string): string {
  let h1 = 0xdeadbeef ^ input.length;
  let h2 = 0x41c6ce57 ^ input.length;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return `${(h2 >>> 0).toString(16).padStart(8, '0')}${(h1 >>> 0).toString(16).padStart(8, '0')}`;
}

/**
 * Computes a deterministic, non-reversible, non-PII Firestore document ID from a normalized email.
 * Matches Firestore isValidId regex: ^[a-zA-Z0-9_\-]+$
 */
export async function computeFeatureGrantDocId(email: string): Promise<string | null> {
  const clean = normalizeEmailForGrant(email);
  if (!clean || !clean.includes('@')) return null;
  try {
    if (typeof crypto !== 'undefined' && crypto.subtle && typeof TextEncoder !== 'undefined') {
      const data = new TextEncoder().encode(`pe_smartplan_grant_v1:${clean}`);
      const digest = await crypto.subtle.digest('SHA-256', data);
      const hex = Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('')
        .slice(0, 40);
      return `grant_${hex}`;
    }
  } catch {
    // fallback below
  }
  return `grant_${fallbackDeterministicHash(`pe_smartplan_grant_v1:${clean}`)}`;
}

function readLocalAccountGrantsMap(): Record<string, UserAccountGrantRecord> {
  const out: Record<string, UserAccountGrantRecord> = {};
  try {
    const legacyRaw = localStorage.getItem(LEGACY_FEATURE_GRANTS_CACHE_KEY);
    if (legacyRaw) {
      const parsed = JSON.parse(legacyRaw);
      if (parsed && typeof parsed === 'object') {
        for (const [k, v] of Object.entries(parsed)) {
          if (Array.isArray(v)) {
            out[k] = { ...EMPTY_USER_ACCOUNT_GRANT, features: sanitizeFeatureKeyList(v) };
          }
        }
      }
    }
  } catch {
    // ignore
  }
  try {
    const raw = localStorage.getItem(LOCAL_FEATURE_GRANTS_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        for (const [k, v] of Object.entries(parsed)) {
          out[k] = normalizeUserAccountGrant(v);
        }
      }
    }
  } catch {
    // ignore
  }
  return out;
}

function writeLocalAccountGrant(email: string, grant: UserAccountGrantRecord): void {
  const clean = normalizeEmailForGrant(email);
  if (!clean) return;
  const normalized = normalizeUserAccountGrant(grant);
  try {
    const map = readLocalAccountGrantsMap();
    map[clean] = normalized;
    localStorage.setItem(LOCAL_FEATURE_GRANTS_CACHE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage quota
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent(USER_FEATURE_GRANTS_UPDATED_EVENT, {
        detail: { email: clean, features: normalized.features, grant: normalized }
      })
    );
  }
}

export function getCachedUserAccountGrant(email: string): UserAccountGrantRecord {
  const clean = normalizeEmailForGrant(email);
  if (!clean) return { ...EMPTY_USER_ACCOUNT_GRANT };
  const map = readLocalAccountGrantsMap();
  return map[clean] ? normalizeUserAccountGrant(map[clean]) : { ...EMPTY_USER_ACCOUNT_GRANT };
}

export function getCachedUserFeatureGrant(email: string): AppFeatureKey[] {
  return getCachedUserAccountGrant(email).features;
}

export async function fetchUserAccountGrant(email: string): Promise<UserAccountGrantRecord> {
  const clean = normalizeEmailForGrant(email);
  if (!clean) return { ...EMPTY_USER_ACCOUNT_GRANT };
  const cached = getCachedUserAccountGrant(clean);
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return cached;

  const grantId = await computeFeatureGrantDocId(clean);
  if (!grantId) return cached;

  try {
    const ref = doc(db, FIRESTORE_FEATURE_GRANTS_COLLECTION, grantId);
    const snap = await getDoc(ref);
    if (!snap.exists()) return cached;
    const normalized = normalizeUserAccountGrant(snap.data());
    writeLocalAccountGrant(clean, normalized);
    return normalized;
  } catch {
    return cached;
  }
}

export async function fetchUserFeatureGrant(email: string): Promise<AppFeatureKey[]> {
  const rec = await fetchUserAccountGrant(email);
  return rec.features;
}

export function subscribeUserAccountGrant(
  email: string,
  onUpdate: (grant: UserAccountGrantRecord) => void
): () => void {
  const clean = normalizeEmailForGrant(email);
  if (!clean) return () => {};
  let active = true;
  let unsubFirestore: (() => void) | null = null;

  const handleLocalEvt = (ev: Event) => {
    const detail = (
      ev as CustomEvent<{
        email?: string;
        features?: AppFeatureKey[];
        grant?: UserAccountGrantRecord;
      }>
    ).detail;
    if (detail?.email === clean && active) {
      if (detail.grant) {
        onUpdate(normalizeUserAccountGrant(detail.grant));
      } else if (Array.isArray(detail.features)) {
        const prev = getCachedUserAccountGrant(clean);
        onUpdate({ ...prev, features: sanitizeFeatureKeyList(detail.features) });
      }
    }
  };
  if (typeof window !== 'undefined') {
    window.addEventListener(USER_FEATURE_GRANTS_UPDATED_EVENT, handleLocalEvt);
  }

  computeFeatureGrantDocId(clean).then((grantId) => {
    if (!active || !grantId) return;
    try {
      const ref = doc(db, FIRESTORE_FEATURE_GRANTS_COLLECTION, grantId);
      unsubFirestore = onSnapshot(
        ref,
        (snap) => {
          if (!active) return;
          if (!snap.exists()) {
            onUpdate({ ...EMPTY_USER_ACCOUNT_GRANT });
            return;
          }
          const normalized = normalizeUserAccountGrant(snap.data());
          writeLocalAccountGrant(clean, normalized);
          onUpdate(normalized);
        },
        () => {
          // Ignore network/offline errors cleanly
        }
      );
    } catch {
      // Ignore snapshot setup error
    }
  });

  return () => {
    active = false;
    unsubFirestore?.();
    if (typeof window !== 'undefined') {
      window.removeEventListener(USER_FEATURE_GRANTS_UPDATED_EVENT, handleLocalEvt);
    }
  };
}

export function subscribeUserFeatureGrant(
  email: string,
  onUpdate: (features: AppFeatureKey[]) => void
): () => void {
  return subscribeUserAccountGrant(email, (grant) => onUpdate(grant.features));
}

async function writeUserAccountGrantToFirestore(
  cleanEmail: string,
  grant: UserAccountGrantRecord,
  allowInteractiveAdminLogin: boolean
): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;
  if (isFirestoreWriteQuotaExhausted()) return false;
  try {
    let fbUser = auth.currentUser;
    if (!isFirebaseAdminUser(fbUser) && allowInteractiveAdminLogin) {
      try {
        fbUser = await signInFirebaseAdminPopup();
      } catch {
        fbUser = null;
      }
    }
    const grantId = await computeFeatureGrantDocId(cleanEmail);
    if (!fbUser || !isFirebaseAdminUser(fbUser) || !grantId) return false;

    const ref = doc(db, FIRESTORE_FEATURE_GRANTS_COLLECTION, grantId);
    const clean = normalizeUserAccountGrant(grant);
    const payload = {
      features: clean.features,
      extraFreeWeeks: clean.extraFreeWeeks,
      reopenGrantCount: clean.reopenGrantCount,
      reopenNoticeAtMs: clean.reopenNoticeAtMs,
      reopenNoticeText: clean.reopenNoticeText.slice(0, 360),
      updatedAtMs: Math.max(0, Math.round(clean.updatedAtMs || Date.now())),
      updatedByUid: fbUser.uid.slice(0, 128)
    };
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, {
        ...payload,
        updatedAt: serverTimestamp()
      });
    } else {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    }
    return true;
  } catch (err) {
    if (isFirestoreQuotaExceededError(err)) {
      markFirestoreWriteQuotaExhausted();
    }
    return false;
  }
}

export async function adminSetUserFeatureGrants(
  email: string,
  features: AppFeatureKey[],
  token: string | null | undefined
): Promise<{ success: boolean; features: AppFeatureKey[]; syncedToCloud: boolean; error?: string }> {
  const cleanEmail = normalizeEmailForGrant(email);
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return {
      success: false,
      features: [],
      syncedToCloud: false,
      error: 'Email tài khoản giáo viên không hợp lệ.'
    };
  }

  const cleanFeatures = sanitizeFeatureKeyList(features);
  const existingGrant = await fetchUserAccountGrant(cleanEmail);
  let serverSynced = false;
  let serverAuthError: string | undefined;

  // 1. Update Express backend (if running)
  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch('/api/admin/user-features', {
      method: 'POST',
      headers,
      body: JSON.stringify({ email: cleanEmail, features: cleanFeatures })
    });
    const data = await res.json().catch(() => null);
    if (res.ok && data?.success) {
      serverSynced = true;
    } else if (res.status === 401 || res.status === 403) {
      serverAuthError = data?.error || 'Chỉ quản trị viên mới có quyền mở khóa tính năng tài khoản.';
    }
  } catch {
    // Express API unavailable (e.g., Vercel static deployment) -> rely on Firestore sync below
  }

  if (serverAuthError && !isFirebaseAdminUser(auth.currentUser)) {
    return {
      success: false,
      features: existingGrant.features,
      syncedToCloud: false,
      error: serverAuthError
    };
  }

  const nextGrant: UserAccountGrantRecord = {
    ...existingGrant,
    features: cleanFeatures,
    updatedAtMs: Date.now()
  };

  // 2. Sync to Firestore (zero-PII hash doc ID so Vercel & all devices update live!)
  const firestoreSynced = await writeUserAccountGrantToFirestore(
    cleanEmail,
    nextGrant,
    !serverSynced
  );

  writeLocalAccountGrant(cleanEmail, nextGrant);
  return {
    success: true,
    features: cleanFeatures,
    syncedToCloud: Boolean(serverSynced || firestoreSynced)
  };
}

export async function adminReopenTeacherFreeQuota(params: {
  email: string;
  addWeeks?: number;
  currentUsedWeeks?: number;
  baseFreeLimit?: number;
  customMessage?: string;
  token: string | null | undefined;
}): Promise<{
  success: boolean;
  grant: UserAccountGrantRecord;
  syncedToCloud: boolean;
  error?: string;
}> {
  const cleanEmail = normalizeEmailForGrant(params.email);
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return {
      success: false,
      grant: { ...EMPTY_USER_ACCOUNT_GRANT },
      syncedToCloud: false,
      error: 'Email tài khoản giáo viên không hợp lệ.'
    };
  }

  const addWeeks = Math.max(1, Math.min(20, Math.round(Number(params.addWeeks) || 4)));
  const baseLimit = Math.max(1, Math.round(Number(params.baseFreeLimit) || 4));
  const usedWeeks = Math.max(0, Math.round(Number(params.currentUsedWeeks) || 0));
  const noticeText = (params.customMessage || DEFAULT_FREE_QUOTA_REOPEN_MESSAGE)
    .trim()
    .slice(0, 360);

  const existingGrant = await fetchUserAccountGrant(cleanEmail);
  const currentTotalLimit = baseLimit + existingGrant.extraFreeWeeks;
  const deficit = Math.max(0, usedWeeks - currentTotalLimit);
  const nextExtraFreeWeeks = Math.min(100, existingGrant.extraFreeWeeks + deficit + addWeeks);
  const nowMs = Date.now();

  const nextGrant: UserAccountGrantRecord = {
    features: existingGrant.features,
    extraFreeWeeks: nextExtraFreeWeeks,
    reopenGrantCount: Math.min(50, existingGrant.reopenGrantCount + 1),
    reopenNoticeAtMs: nowMs,
    reopenNoticeText: noticeText || DEFAULT_FREE_QUOTA_REOPEN_MESSAGE,
    updatedAtMs: nowMs
  };

  let serverSynced = false;
  let serverAuthError: string | undefined;

  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (params.token) headers.Authorization = `Bearer ${params.token}`;
    const res = await fetch('/api/admin/reopen-free-quota', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        email: cleanEmail,
        addWeeks,
        extraFreeWeeks: nextGrant.extraFreeWeeks,
        reopenGrantCount: nextGrant.reopenGrantCount,
        reopenNoticeAtMs: nextGrant.reopenNoticeAtMs,
        reopenNoticeText: nextGrant.reopenNoticeText
      })
    });
    const data = await res.json().catch(() => null);
    if (res.ok && data?.success) {
      serverSynced = true;
    } else if (res.status === 401 || res.status === 403) {
      serverAuthError = data?.error || 'Chỉ quản trị viên mới có quyền mở lại lượt tải cho tài khoản.';
    }
  } catch {
    // Express API unavailable (e.g. Vercel) -> rely on Firestore sync below
  }

  if (serverAuthError && !isFirebaseAdminUser(auth.currentUser)) {
    return {
      success: false,
      grant: existingGrant,
      syncedToCloud: false,
      error: serverAuthError
    };
  }

  const firestoreSynced = await writeUserAccountGrantToFirestore(
    cleanEmail,
    nextGrant,
    !serverSynced
  );

  writeLocalAccountGrant(cleanEmail, nextGrant);
  return {
    success: true,
    grant: nextGrant,
    syncedToCloud: Boolean(serverSynced || firestoreSynced)
  };
}

/**
 * Allows Admin to reduce, set to an exact number, or reset (0) a teacher's extra granted free weeks
 * without re-triggering a new congratulatory reopen popup.
 */
export async function adminSetTeacherExtraFreeWeeks(params: {
  email: string;
  extraFreeWeeks: number;
  token: string | null | undefined;
}): Promise<{
  success: boolean;
  grant: UserAccountGrantRecord;
  syncedToCloud: boolean;
  error?: string;
}> {
  const cleanEmail = normalizeEmailForGrant(params.email);
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return {
      success: false,
      grant: { ...EMPTY_USER_ACCOUNT_GRANT },
      syncedToCloud: false,
      error: 'Email tài khoản giáo viên không hợp lệ.'
    };
  }

  const targetExtra = Math.max(0, Math.min(100, Math.round(Number(params.extraFreeWeeks) || 0)));
  const existingGrant = await fetchUserAccountGrant(cleanEmail);
  const nowMs = Date.now();

  const nextGrant: UserAccountGrantRecord = {
    features: existingGrant.features,
    extraFreeWeeks: targetExtra,
    reopenGrantCount: targetExtra === 0 ? 0 : existingGrant.reopenGrantCount,
    reopenNoticeAtMs: targetExtra === 0 ? 0 : existingGrant.reopenNoticeAtMs,
    reopenNoticeText: targetExtra === 0 ? '' : existingGrant.reopenNoticeText,
    updatedAtMs: nowMs
  };

  let serverSynced = false;
  let serverAuthError: string | undefined;

  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (params.token) headers.Authorization = `Bearer ${params.token}`;
    const res = await fetch('/api/admin/reopen-free-quota', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        email: cleanEmail,
        mode: 'set',
        extraFreeWeeks: nextGrant.extraFreeWeeks,
        reopenGrantCount: nextGrant.reopenGrantCount,
        reopenNoticeAtMs: nextGrant.reopenNoticeAtMs,
        reopenNoticeText: nextGrant.reopenNoticeText
      })
    });
    const data = await res.json().catch(() => null);
    if (res.ok && data?.success) {
      serverSynced = true;
    } else if (res.status === 401 || res.status === 403) {
      serverAuthError = data?.error || 'Chỉ quản trị viên mới có quyền điều chỉnh lượt miễn phí.';
    }
  } catch {
    // Express API unavailable (e.g., Vercel static deployment) -> rely on Firestore sync below
  }

  if (serverAuthError && !isFirebaseAdminUser(auth.currentUser)) {
    return {
      success: false,
      grant: existingGrant,
      syncedToCloud: false,
      error: serverAuthError
    };
  }

  const firestoreSynced = await writeUserAccountGrantToFirestore(
    cleanEmail,
    nextGrant,
    !serverSynced
  );

  writeLocalAccountGrant(cleanEmail, nextGrant);
  return {
    success: true,
    grant: nextGrant,
    syncedToCloud: Boolean(serverSynced || firestoreSynced)
  };
}
