import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  initializeAuth,
  indexedDBLocalPersistence,
  browserLocalPersistence,
  browserSessionPersistence,
  GoogleAuthProvider,
  signInWithPopup,
  browserPopupRedirectResolver,
  Auth,
  User
} from 'firebase/auth';
import {
  getFirestore,
  initializeFirestore,
  memoryLocalCache,
  doc,
  getDocFromServer,
  Firestore,
  FirestoreSettings
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

function createFirestoreDb(): Firestore {
  const settings: FirestoreSettings & { useFetchStreams?: boolean } = {
    localCache: memoryLocalCache(),
    experimentalForceLongPolling: true,
    useFetchStreams: false,
    experimentalLongPollingOptions: {
      timeoutSeconds: 15,
    },
  };
  try {
    return initializeFirestore(app, settings, firebaseConfig.firestoreDatabaseId);
  } catch {
    return getFirestore(app, firebaseConfig.firestoreDatabaseId);
  }
}

function createFirebaseAuth(): Auth {
  try {
    // Initialize without eager popupRedirectResolver so Firebase Auth does NOT
    // proactively inject a hidden cross-origin firebaseapp.com iframe on app boot
    // (which times out with auth/network-request-failed on slow networks / sandboxed previews).
    // All interactive signInWithPopup() calls pass browserPopupRedirectResolver explicitly.
    return initializeAuth(app, {
      persistence: [
        indexedDBLocalPersistence,
        browserLocalPersistence,
        browserSessionPersistence,
      ],
    });
  } catch {
    return getAuth(app);
  }
}

export const db = createFirestoreDb();
export const auth = createFirebaseAuth();

export const ADMIN_CLOUD_EMAIL = 'lehung840110@gmail.com';
export const FIREBASE_AUTHORIZED_DOMAINS_URL = `https://console.firebase.google.com/project/${firebaseConfig.projectId}/authentication/settings`;

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

let connectionTested = false;

export async function testFirestoreConnection(): Promise<void> {
  if (connectionTested) return;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
  connectionTested = true;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

export function isFirebaseAdminUser(user: User | null | undefined): boolean {
  return Boolean(
    user &&
      user.emailVerified &&
      user.email?.toLowerCase() === ADMIN_CLOUD_EMAIL.toLowerCase()
  );
}

export const FIRESTORE_QUOTA_UPGRADE_URL = `https://console.firebase.google.com/project/${firebaseConfig.projectId}/firestore/databases/${firebaseConfig.firestoreDatabaseId}/data?openUpgradeDialog=true`;

const WRITE_QUOTA_COOLDOWN_KEY = 'gdtc_firestore_write_quota_cooldown_v1';
const WRITE_QUOTA_COOLDOWN_MS = 30 * 60 * 1000; // 30 minutes silent pause after quota exhaustion

export function isFirestoreQuotaExceededError(error: unknown): boolean {
  if (!error) return false;
  const code = typeof (error as any)?.code === 'string' ? (error as any).code.toLowerCase() : '';
  const msg = (error instanceof Error ? error.message : String(error)).toLowerCase();
  return (
    code === 'resource-exhausted' ||
    msg.includes('resource-exhausted') ||
    msg.includes('quota limit exceeded') ||
    msg.includes('quota exceeded')
  );
}

export function isFirestoreWriteQuotaExhausted(): boolean {
  try {
    const raw = localStorage.getItem(WRITE_QUOTA_COOLDOWN_KEY);
    if (!raw) return false;
    const until = Number(raw);
    if (!Number.isFinite(until) || Date.now() >= until) {
      localStorage.removeItem(WRITE_QUOTA_COOLDOWN_KEY);
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function markFirestoreWriteQuotaExhausted(): void {
  try {
    localStorage.setItem(WRITE_QUOTA_COOLDOWN_KEY, String(Date.now() + WRITE_QUOTA_COOLDOWN_MS));
  } catch {}
}

export function clearFirestoreWriteQuotaCooldown(): void {
  try {
    localStorage.removeItem(WRITE_QUOTA_COOLDOWN_KEY);
  } catch {}
}

/**
 * 1-click Google popup authentication specifically for Firestore Admin sync.
 * Uses only basic profile/email scopes (no Drive scopes) and browserPopupRedirectResolver
 * so it works smoothly on both desktop browsers and mobile Chrome/Safari.
 */
export async function signInFirebaseAdminPopup(): Promise<User> {
  if (typeof navigator !== 'undefined') {
    if (navigator.onLine === false) {
      throw new Error('Thiết bị đang ngoại tuyến. Vui lòng kiểm tra kết nối Internet rồi bấm kết nối lại.');
    }
    const ua = navigator.userAgent || '';
    if (/Zalo|FBAN|FBAV|FB_IAB|Messenger|Instagram|Line\/|TikTok/i.test(ua)) {
      throw new Error(
        'Trình duyệt bên trong Zalo/Facebook chặn đăng nhập Google. Vui lòng bấm dấu ba chấm (⋯) → "Mở bằng trình duyệt" (Chrome hoặc Safari) rồi kết nối lại!'
      );
    }
  }
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({
    login_hint: ADMIN_CLOUD_EMAIL,
    prompt: 'select_account',
  });
  try {
    const result = await signInWithPopup(auth, provider, browserPopupRedirectResolver);
    return result.user;
  } catch (error: any) {
    const code = String(error?.code || '');
    const msg = String(error?.message || '').toLowerCase();
    if (code === 'auth/network-request-failed' || msg.includes('network-request-failed')) {
      throw new Error(
        'Kết nối tới máy chủ đăng nhập Google (Firebase Auth) bị gián đoạn hoặc bị chặn bởi tiện ích chặn quảng cáo/mạng yếu. Vui lòng kiểm tra mạng hoặc tắt chặn cửa sổ/quảng cáo rồi bấm thử lại.'
      );
    }
    if (code === 'auth/popup-blocked' || msg.includes('popup-blocked')) {
      throw new Error(
        'Trình duyệt đang chặn cửa sổ đăng nhập Google (popup). Vui lòng cho phép popup cho trang này rồi bấm thử lại.'
      );
    }
    throw error;
  }
}
