import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp
} from 'firebase/firestore';
import {
  auth,
  db,
  handleFirestoreError,
  isFirebaseAdminUser,
  isFirestoreQuotaExceededError,
  isFirestoreWriteQuotaExhausted,
  markFirestoreWriteQuotaExhausted,
  OperationType
} from '../firebase';
import { ClientDeviceType, detectClientDeviceInfo } from '../utils/deviceInfo';

export type SurveyEducationLevel = 'tieu_hoc' | 'thcs' | 'thpt' | 'lien_cap';
export type SurveyQ1Satisfied = 'rat_hai_long' | 'hai_long' | 'binh_thuong' | 'chua_hai_long';
export type SurveyQ2ImproveUi =
  | 'rat_tot'
  | 'can_don_gian_hon'
  | 'can_bo_cuc_ro_hon'
  | 'can_toi_uu_dien_thoai';
export type SurveyQ3Curriculum =
  | 'chuan_xac'
  | 'can_bo_sung_chi_tiet'
  | 'can_dieu_chinh_thuc_te'
  | 'can_them_so_do';
export type SurveyQ4Difficulty =
  | 'khong_kho_khan'
  | 'hoi_roi_thao_tac'
  | 'loi_xuat_word_in'
  | 'chua_quen_chinh_sua'
  | 'khac';
export type SurveyQ5UsefulReturn =
  | 'rat_huu_ich_se_quay_lai'
  | 'huu_ich_se_dung_tiep'
  | 'can_cai_thien_them'
  | 'chua_phu_hop';

export interface TeacherWelcomeSurveyInput {
  email: string;
  teacherName?: string;
  schoolName?: string;
  educationLevel: SurveyEducationLevel;
  teachingGrades: string;
  weekViewed: number;
  q1Satisfied: SurveyQ1Satisfied;
  q2ImproveUi: SurveyQ2ImproveUi;
  q3CurriculumPedagogy: SurveyQ3Curriculum;
  q4DifficultyLevel: SurveyQ4Difficulty;
  q4DifficultyDetail?: string;
  q5UsefulAndReturn: SurveyQ5UsefulReturn;
  unreasonableSuggestion?: string;
}

export interface TeacherWelcomeSurveyRecord extends TeacherWelcomeSurveyInput {
  id: string;
  teacherName: string;
  schoolName: string;
  q4DifficultyDetail: string;
  unreasonableSuggestion: string;
  deviceType: ClientDeviceType;
  host: string;
  createdAt: number;
}

export const EDUCATION_LEVEL_LABELS: Record<SurveyEducationLevel, string> = {
  tieu_hoc: 'Tiểu học (Lớp 1–5)',
  thcs: 'THCS (Lớp 6–9)',
  thpt: 'THPT (Lớp 10–12)',
  lien_cap: 'Liên cấp'
};

export const Q1_LABELS: Record<SurveyQ1Satisfied, string> = {
  rat_hai_long: 'Hoàn toàn hài lòng',
  hai_long: 'Hài lòng',
  binh_thuong: 'Bình thường',
  chua_hai_long: 'Chưa hài lòng'
};

export const Q2_LABELS: Record<SurveyQ2ImproveUi, string> = {
  rat_tot: 'Giao diện đã rõ ràng, dễ nhìn',
  can_don_gian_hon: 'Cần đơn giản, tinh gọn hơn',
  can_bo_cuc_ro_hon: 'Cần bố cục & nút bấm rõ hơn',
  can_toi_uu_dien_thoai: 'Cần tối ưu thêm trên điện thoại'
};

export const Q3_LABELS: Record<SurveyQ3Curriculum, string> = {
  chuan_xac: 'Đảm bảo đúng CT & quy tắc sư phạm',
  can_bo_sung_chi_tiet: 'Cần bổ sung chi tiết động tác/kỹ thuật',
  can_dieu_chinh_thuc_te: 'Cần điều chỉnh sát thực tế sân bãi',
  can_them_so_do: 'Cần thêm sơ đồ đội hình & tranh minh họa'
};

export const Q4_LABELS: Record<SurveyQ4Difficulty, string> = {
  khong_kho_khan: 'Không gặp khó khăn gì',
  hoi_roi_thao_tac: 'Hơi rối thao tác khi mới dùng',
  loi_xuat_word_in: 'Gặp khó khi xuất Word / in A4',
  chua_quen_chinh_sua: 'Chưa quen cách chỉnh sửa trực tiếp',
  khac: 'Gặp khó khăn khác'
};

export const Q5_LABELS: Record<SurveyQ5UsefulReturn, string> = {
  rat_huu_ich_se_quay_lai: 'Rất hữu ích, chắc chắn quay lại',
  huu_ich_se_dung_tiep: 'Hữu ích, sẽ tiếp tục sử dụng',
  can_cai_thien_them: 'Cần cải thiện thêm để dùng lâu dài',
  chua_phu_hop: 'Chưa thật sự phù hợp'
};

const COLLECTION_NAME = 'teacher_welcome_surveys';
const TAB6_WELCOME_STATE_KEY = 'pesmartplan_tab6_welcome_survey_v1';
const LOCAL_SURVEY_BACKUP_KEY = 'pesmartplan_tab6_surveys_local_v1';

const VALID_EDU_LEVELS = new Set<SurveyEducationLevel>(['tieu_hoc', 'thcs', 'thpt', 'lien_cap']);
const VALID_Q1 = new Set<SurveyQ1Satisfied>(['rat_hai_long', 'hai_long', 'binh_thuong', 'chua_hai_long']);
const VALID_Q2 = new Set<SurveyQ2ImproveUi>([
  'rat_tot',
  'can_don_gian_hon',
  'can_bo_cuc_ro_hon',
  'can_toi_uu_dien_thoai'
]);
const VALID_Q3 = new Set<SurveyQ3Curriculum>([
  'chuan_xac',
  'can_bo_sung_chi_tiet',
  'can_dieu_chinh_thuc_te',
  'can_them_so_do'
]);
const VALID_Q4 = new Set<SurveyQ4Difficulty>([
  'khong_kho_khan',
  'hoi_roi_thao_tac',
  'loi_xuat_word_in',
  'chua_quen_chinh_sua',
  'khac'
]);
const VALID_Q5 = new Set<SurveyQ5UsefulReturn>([
  'rat_huu_ich_se_quay_lai',
  'huu_ich_se_dung_tiep',
  'can_cai_thien_them',
  'chua_phu_hop'
]);

function makeSurveyId(): string {
  const rand = Math.random().toString(36).replace(/[^a-z0-9]/g, '').slice(0, 8) || 'srv';
  return `srv_${Date.now()}_${rand}`;
}

function timestampToMs(val: unknown): number {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (val instanceof Timestamp) return val.toMillis();
  if (val && typeof (val as { toMillis?: () => number }).toMillis === 'function') {
    try {
      return (val as { toMillis: () => number }).toMillis();
    } catch {
      return Date.now();
    }
  }
  return Date.now();
}

function normalizeEmailKey(email?: string | null): string {
  const clean = String(email || '').trim().toLowerCase();
  return clean.length >= 3 ? clean : 'guest_tab6';
}

export function shouldAutoShowTab6WelcomeSurvey(email?: string | null): boolean {
  try {
    const key = normalizeEmailKey(email);
    const raw = localStorage.getItem(TAB6_WELCOME_STATE_KEY);
    if (!raw) return true;
    const parsed = JSON.parse(raw) as Record<string, { status: 'submitted' | 'dismissed'; at: number }>;
    const entry = parsed?.[key];
    if (!entry) return true;
    if (entry.status === 'submitted') return false;
    // If dismissed ("Để sau"), do not bother again for 7 days
    const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
    return Date.now() - Number(entry.at || 0) > sevenDaysMs;
  } catch {
    return true;
  }
}

export function markTab6WelcomeSurveyHandled(
  email: string | null | undefined,
  status: 'submitted' | 'dismissed'
): void {
  try {
    const key = normalizeEmailKey(email);
    const raw = localStorage.getItem(TAB6_WELCOME_STATE_KEY);
    const parsed = raw
      ? (JSON.parse(raw) as Record<string, { status: 'submitted' | 'dismissed'; at: number }>)
      : {};
    parsed[key] = { status, at: Date.now() };
    localStorage.setItem(TAB6_WELCOME_STATE_KEY, JSON.stringify(parsed));
  } catch {
    // Ignore storage errors
  }
}

function saveLocalSurveyBackup(record: TeacherWelcomeSurveyRecord): void {
  try {
    const raw = localStorage.getItem(LOCAL_SURVEY_BACKUP_KEY);
    const list: TeacherWelcomeSurveyRecord[] = raw ? JSON.parse(raw) : [];
    const next = [record, ...(Array.isArray(list) ? list : [])].slice(0, 50);
    localStorage.setItem(LOCAL_SURVEY_BACKUP_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
}

export function getLocalSurveyBackups(): TeacherWelcomeSurveyRecord[] {
  try {
    const raw = localStorage.getItem(LOCAL_SURVEY_BACKUP_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function submitTeacherWelcomeSurvey(
  input: TeacherWelcomeSurveyInput
): Promise<{ savedToCloud: boolean; record: TeacherWelcomeSurveyRecord }> {
  const device = detectClientDeviceInfo();
  const surveyId = makeSurveyId();

  // Strictly enforce blueprint volumetric & enum constraints
  const cleanEmail = String(input.email || '').trim().toLowerCase().slice(0, 160);
  const safeEmail = cleanEmail.length >= 3 ? cleanEmail : 'guest@pesmartplan.local';
  const safeTeacherName = String(input.teacherName || '').trim().slice(0, 120);
  const safeSchoolName = String(input.schoolName || '').trim().slice(0, 180);
  const safeEducationLevel: SurveyEducationLevel = VALID_EDU_LEVELS.has(input.educationLevel)
    ? input.educationLevel
    : 'tieu_hoc';
  const rawGrades = String(input.teachingGrades || '').trim().slice(0, 120);
  const safeTeachingGrades = rawGrades.length >= 1 ? rawGrades : 'Khối 1';
  const safeWeekViewed = Math.max(0, Math.min(35, Math.round(Number(input.weekViewed) || 0)));
  const safeQ1: SurveyQ1Satisfied = VALID_Q1.has(input.q1Satisfied) ? input.q1Satisfied : 'hai_long';
  const safeQ2: SurveyQ2ImproveUi = VALID_Q2.has(input.q2ImproveUi) ? input.q2ImproveUi : 'rat_tot';
  const safeQ3: SurveyQ3Curriculum = VALID_Q3.has(input.q3CurriculumPedagogy)
    ? input.q3CurriculumPedagogy
    : 'chuan_xac';
  const safeQ4: SurveyQ4Difficulty = VALID_Q4.has(input.q4DifficultyLevel)
    ? input.q4DifficultyLevel
    : 'khong_kho_khan';
  const safeQ4Detail = String(input.q4DifficultyDetail || '').trim().slice(0, 800);
  const safeQ5: SurveyQ5UsefulReturn = VALID_Q5.has(input.q5UsefulAndReturn)
    ? input.q5UsefulAndReturn
    : 'rat_huu_ich_se_quay_lai';
  const safeSuggestion = String(input.unreasonableSuggestion || '').trim().slice(0, 1200);
  const safeHost = String(device.host || 'app').trim().slice(0, 120) || 'app';

  const record: TeacherWelcomeSurveyRecord = {
    id: surveyId,
    email: safeEmail,
    teacherName: safeTeacherName,
    schoolName: safeSchoolName,
    educationLevel: safeEducationLevel,
    teachingGrades: safeTeachingGrades,
    weekViewed: safeWeekViewed,
    q1Satisfied: safeQ1,
    q2ImproveUi: safeQ2,
    q3CurriculumPedagogy: safeQ3,
    q4DifficultyLevel: safeQ4,
    q4DifficultyDetail: safeQ4Detail,
    q5UsefulAndReturn: safeQ5,
    unreasonableSuggestion: safeSuggestion,
    deviceType: device.deviceType,
    host: safeHost,
    createdAt: Date.now()
  };

  saveLocalSurveyBackup(record);
  markTab6WelcomeSurveyHandled(safeEmail, 'submitted');

  if (
    (typeof navigator !== 'undefined' && navigator.onLine === false) ||
    isFirestoreWriteQuotaExhausted()
  ) {
    return { savedToCloud: false, record };
  }

  const docPath = `${COLLECTION_NAME}/${surveyId}`;
  try {
    await setDoc(doc(db, COLLECTION_NAME, surveyId), {
      email: record.email,
      teacherName: record.teacherName,
      schoolName: record.schoolName,
      educationLevel: record.educationLevel,
      teachingGrades: record.teachingGrades,
      weekViewed: record.weekViewed,
      q1Satisfied: record.q1Satisfied,
      q2ImproveUi: record.q2ImproveUi,
      q3CurriculumPedagogy: record.q3CurriculumPedagogy,
      q4DifficultyLevel: record.q4DifficultyLevel,
      q4DifficultyDetail: record.q4DifficultyDetail,
      q5UsefulAndReturn: record.q5UsefulAndReturn,
      unreasonableSuggestion: record.unreasonableSuggestion,
      deviceType: record.deviceType,
      host: record.host,
      createdAt: serverTimestamp()
    });
    return { savedToCloud: true, record };
  } catch (err) {
    if (isFirestoreQuotaExceededError(err)) {
      markFirestoreWriteQuotaExhausted();
      return { savedToCloud: false, record };
    }
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('Missing or insufficient permissions') || msg.includes('permission-denied')) {
      try {
        handleFirestoreError(err, OperationType.CREATE, docPath);
      } catch {
        // Logged structured FirestoreErrorInfo; keep UX smooth with local backup saved
      }
    }
    return { savedToCloud: false, record };
  }
}

export async function fetchAdminTeacherSurveys(maxItems = 100): Promise<{
  needsAdminAuth: boolean;
  items: TeacherWelcomeSurveyRecord[];
  error?: string;
}> {
  try {
    if (typeof (auth as { authStateReady?: () => Promise<void> }).authStateReady === 'function') {
      await (auth as { authStateReady: () => Promise<void> }).authStateReady();
    }
  } catch {
    // Ignore
  }

  if (!isFirebaseAdminUser(auth.currentUser)) {
    return { needsAdminAuth: true, items: getLocalSurveyBackups() };
  }

  try {
    const boundedLimit = Math.min(200, Math.max(10, maxItems));
    const q = query(
      collection(db, COLLECTION_NAME),
      orderBy('createdAt', 'desc'),
      limit(boundedLimit)
    );
    const snap = await getDocs(q);
    const items: TeacherWelcomeSurveyRecord[] = [];
    snap.forEach((docSnap) => {
      const d = docSnap.data() as Record<string, unknown>;
      if (!d || typeof d.email !== 'string') return;
      items.push({
        id: docSnap.id,
        email: String(d.email),
        teacherName: String(d.teacherName || ''),
        schoolName: String(d.schoolName || ''),
        educationLevel: VALID_EDU_LEVELS.has(d.educationLevel as SurveyEducationLevel)
          ? (d.educationLevel as SurveyEducationLevel)
          : 'tieu_hoc',
        teachingGrades: String(d.teachingGrades || ''),
        weekViewed: Number(d.weekViewed) || 0,
        q1Satisfied: VALID_Q1.has(d.q1Satisfied as SurveyQ1Satisfied)
          ? (d.q1Satisfied as SurveyQ1Satisfied)
          : 'hai_long',
        q2ImproveUi: VALID_Q2.has(d.q2ImproveUi as SurveyQ2ImproveUi)
          ? (d.q2ImproveUi as SurveyQ2ImproveUi)
          : 'rat_tot',
        q3CurriculumPedagogy: VALID_Q3.has(d.q3CurriculumPedagogy as SurveyQ3Curriculum)
          ? (d.q3CurriculumPedagogy as SurveyQ3Curriculum)
          : 'chuan_xac',
        q4DifficultyLevel: VALID_Q4.has(d.q4DifficultyLevel as SurveyQ4Difficulty)
          ? (d.q4DifficultyLevel as SurveyQ4Difficulty)
          : 'khong_kho_khan',
        q4DifficultyDetail: String(d.q4DifficultyDetail || ''),
        q5UsefulAndReturn: VALID_Q5.has(d.q5UsefulAndReturn as SurveyQ5UsefulReturn)
          ? (d.q5UsefulAndReturn as SurveyQ5UsefulReturn)
          : 'rat_huu_ich_se_quay_lai',
        unreasonableSuggestion: String(d.unreasonableSuggestion || ''),
        deviceType:
          d.deviceType === 'mobile' || d.deviceType === 'tablet' ? d.deviceType : 'desktop',
        host: String(d.host || ''),
        createdAt: timestampToMs(d.createdAt)
      });
    });
    return { needsAdminAuth: false, items };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('Missing or insufficient permissions') || msg.includes('permission-denied')) {
      handleFirestoreError(err, OperationType.LIST, COLLECTION_NAME);
    }
    return { needsAdminAuth: false, items: getLocalSurveyBackups(), error: msg };
  }
}

export async function deleteAdminTeacherSurvey(surveyId: string): Promise<boolean> {
  if (!isFirebaseAdminUser(auth.currentUser)) return false;
  const docPath = `${COLLECTION_NAME}/${surveyId}`;
  try {
    await deleteDoc(doc(db, COLLECTION_NAME, surveyId));
    return true;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('Missing or insufficient permissions') || msg.includes('permission-denied')) {
      handleFirestoreError(err, OperationType.DELETE, docPath);
    }
    return false;
  }
}
