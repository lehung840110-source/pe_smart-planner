import type { LiveAppConfig } from '../services/appConfigService';
import type { PlanTier } from './subscriptionPlans';

export type AppFeatureKey =
  | 'image_scan'
  | 'ai_hd_create'
  | 'hd_image_download'
  | 'hoc_lieu_gdtc'
  | 'virtual_teacher'
  | 'template_lab';

export const ALL_APP_FEATURE_KEYS: AppFeatureKey[] = [
  'image_scan',
  'ai_hd_create',
  'hd_image_download',
  'hoc_lieu_gdtc',
  'virtual_teacher',
  'template_lab',
];

export interface AppFeatureDefinition {
  key: AppFeatureKey;
  configFlag:
    | 'allowFreeImageScan'
    | 'allowFreeAiHdCreate'
    | 'allowFreeHdImageDownload'
    | 'allowFreeHocLieuGdtc'
    | 'allowFreeVirtualTeacher'
    | 'allowFreeTemplateLab';
  shortLabel: string;
  title: string;
  description: string;
  lockedTitle: string;
  lockedMessage: string;
  highlights: string[];
}

export const APP_FEATURE_DEFINITIONS: AppFeatureDefinition[] = [
  {
    key: 'image_scan',
    configFlag: 'allowFreeImageScan',
    shortLabel: 'Quét hình ảnh',
    title: 'Quét hình ảnh & Bóc tách SGK',
    description:
      'Quét & cắt vùng ảnh chuẩn nét từ SGK điện tử (Tab 1), Làm sạch nền AI (Smart Clean), Phân tích Vision AI và trích xuất ảnh SGK nhúng.',
    lockedTitle: 'Tính năng Quét & Bóc Tách Hình Ảnh đang tạm khóa',
    lockedMessage:
      'Quý thầy/cô đang sử dụng tài khoản trải nghiệm, tính năng Quét hình ảnh & Bóc tách SGK hiện tạm khóa. Vui lòng liên hệ quản trị viên để mở khóa tính năng này. Trân trọng cảm ơn Quý thầy cô!',
    highlights: [
      'Cắt vùng ảnh chuẩn nét cao từ từng trang SGK Khối 1–5',
      'Tự động phân tích tên động tác, nhịp đếm bằng Gemini Vision AI',
      'Làm sạch nền & khử nhiễu ảnh scan trước khi chèn vào giáo án',
      'Lưu trực tiếp vào Thư viện ảnh & gắn tự động vào đúng tiết học',
    ],
  },
  {
    key: 'ai_hd_create',
    configFlag: 'allowFreeAiHdCreate',
    shortLabel: 'Tạo ảnh HD AI',
    title: 'Tạo ảnh chất lượng cao AI & Video thị phạm',
    description:
      'Tái tạo tranh động tác GDTC độ phân giải 1K/2K/4K, phân tích tư thế giải phẫu AI và dựng Video thị phạm trong Xưởng Học liệu.',
    lockedTitle: 'Tính năng Tạo Ảnh Chất Lượng Cao AI đang tạm khóa',
    lockedMessage:
      'Quý thầy/cô đang sử dụng tài khoản trải nghiệm, tính năng Tạo ảnh chất lượng cao AI & Video thị phạm hiện tạm khóa. Vui lòng liên hệ quản trị viên để mở khóa tính năng tạo học liệu chất lượng cao. Trân trọng cảm ơn Quý thầy cô!',
    highlights: [
      'Tái tạo tranh minh họa động tác GDTC sắc nét 2K/4K chuẩn SGK',
      'AI tự phân tích tư thế, biên độ khớp và điểm trọng tâm sư phạm',
      'Dựng Video thị phạm động tác trực tiếp từ ảnh tham chiếu',
      'Tự động lưu vào Kho Học Liệu để chèn vào giáo án bất cứ lúc nào',
    ],
  },
  {
    key: 'hd_image_download',
    configFlag: 'allowFreeHdImageDownload',
    shortLabel: 'Tải ảnh HD',
    title: 'Tải ảnh chất lượng cao (2K/4K bản gốc)',
    description:
      'Mặc định KHÓA với tài khoản trải nghiệm. Khi bật mở, thầy/cô tải trực tiếp bản ảnh gốc chất lượng cao (khi khóa vẫn tải được ảnh thường để chèn giáo án).',
    lockedTitle: 'Tính năng Tải Ảnh Chất Lượng Cao đang tạm khóa',
    lockedMessage:
      'Quý thầy đang sử dụng tài khoản trải nghiệm tính năng này hiện tạm khóa. Vui lòng liên hệ quản trị viên để mở khóa tính năng tạo học liệu chất lượng cao. Trân trọng cảm ơn Quý thầy cô!',
    highlights: [
      'Tải ảnh PNG/JPG bản gốc độ phân giải cao 2K/4K sắc nét chuẩn in 300 DPI',
      'Phù hợp làm tranh treo tường, trình chiếu TV lớn hoặc in giáo cụ trực quan',
      'Phiên bản ảnh thường vẫn luôn miễn phí để chèn trực tiếp vào giáo án Word',
    ],
  },
  {
    key: 'hoc_lieu_gdtc',
    configFlag: 'allowFreeHocLieuGdtc',
    shortLabel: 'Học liệu GDTC',
    title: 'Xưởng Học Liệu Giáo Dục Thể Chất',
    description:
      'Truy cập Xưởng Học Liệu GDTC trên menu chính gồm Kho tạo học liệu số AI, lịch sử học liệu và công cụ trích xuất ảnh SGK.',
    lockedTitle: 'Tính năng Học Liệu GDTC đang tạm khóa',
    lockedMessage:
      'Quý thầy/cô đang sử dụng tài khoản trải nghiệm, tính năng Xưởng Học Liệu Giáo Dục Thể Chất hiện tạm khóa. Vui lòng liên hệ quản trị viên để mở khóa toàn bộ kho học liệu số. Trân trọng cảm ơn Quý thầy cô!',
    highlights: [
      'Truy cập trọn bộ Xưởng Học Liệu GDTC trực tiếp từ menu chính',
      'Tạo, lưu trữ và tái sử dụng học liệu minh họa cho Tiểu học, THCS & THPT',
      'Chèn trực tiếp hình ảnh học liệu vào đúng tiết học chỉ với 1 chạm',
    ],
  },
  {
    key: 'virtual_teacher',
    configFlag: 'allowFreeVirtualTeacher',
    shortLabel: 'GV Ảo 5 Khối',
    title: 'GV Ảo 5 Khối (Video thị phạm Lớp 1–5)',
    description:
      'Phòng học ngày mưa với Video Giáo viên ảo thị phạm & hô nhịp bài thể dục 5 khối lớp (Lớp 1 đến Lớp 5) chuẩn chiếu Tivi lớp học.',
    lockedTitle: 'Tính năng GV Ảo 5 Khối đang tạm khóa',
    lockedMessage:
      'Quý thầy/cô đang sử dụng tài khoản trải nghiệm, tính năng GV Ảo 5 Khối (Video thị phạm chiếu Tivi lớp) hiện tạm khóa. Vui lòng liên hệ quản trị viên để mở khóa tính năng này. Trân trọng cảm ơn Quý thầy cô!',
    highlights: [
      'Trọn bộ Video GV ảo thị phạm & hô nhịp chuẩn SGK cho cả 5 khối Lớp 1–5',
      'Chọn nhanh từng động tác (Vươn thở, Tay, Chân, Lườn, Bụng, Phối hợp, Nhảy, Điều hòa)',
      'Chế độ trình chiếu toàn màn hình sắc nét dành cho ngày mưa học trong lớp',
    ],
  },
  {
    key: 'template_lab',
    configFlag: 'allowFreeTemplateLab',
    shortLabel: 'Thử mẫu GA',
    title: 'Phòng Thử Mẫu & Bóc Tách Mẫu Giáo Án Riêng',
    description:
      'Tải lên mẫu giáo án Word (.docx) riêng của trường/tổ chuyên môn để AI phân tích khung cột và áp dụng cho toàn bộ 35 tuần.',
    lockedTitle: 'Tính năng Phòng Thử Mẫu Giáo Án đang tạm khóa',
    lockedMessage:
      'Quý thầy/cô đang sử dụng tài khoản trải nghiệm, tính năng Phòng Thử Mẫu & Bóc Tách Mẫu Giáo Án Riêng hiện tạm khóa. Vui lòng liên hệ quản trị viên để mở khóa tính năng này. Trân trọng cảm ơn Quý thầy cô!',
    highlights: [
      'Tải lên file Word mẫu của nhà trường để giữ nguyên phông chữ, bảng biểu & tiêu ngữ',
      'Áp dụng bố cục mẫu riêng đồng loạt cho cả 5 khối lớp và 35 tuần',
      'Lưu nhiều mẫu giáo án khác nhau và chuyển đổi linh hoạt',
    ],
  },
];

export function getAppFeatureDefinition(key: AppFeatureKey): AppFeatureDefinition {
  return (
    APP_FEATURE_DEFINITIONS.find((f) => f.key === key) || APP_FEATURE_DEFINITIONS[0]
  );
}

export function sanitizeFeatureKeyList(raw: unknown): AppFeatureKey[] {
  if (!Array.isArray(raw)) return [];
  const validSet = new Set<string>(ALL_APP_FEATURE_KEYS);
  const out: AppFeatureKey[] = [];
  for (const item of raw) {
    if (typeof item === 'string' && validSet.has(item) && !out.includes(item as AppFeatureKey)) {
      out.push(item as AppFeatureKey);
    }
  }
  return out;
}

export function canUseAppFeature(
  feature: AppFeatureKey,
  user: {
    planTier?: PlanTier;
    hasFullAccess?: boolean;
    unlockedFeatures?: AppFeatureKey[];
  } | null | undefined,
  appConfig: LiveAppConfig,
  cloudGrantedFeatures?: AppFeatureKey[]
): boolean {
  // Admin and active paid accounts always have full access to all app features
  if (user?.planTier === 'admin_lifetime') return true;
  if (user?.planTier === 'paid' && user.hasFullAccess !== false) return true;

  // Per-account feature unlocks granted specifically by Admin (via Firestore or Express server)
  if (Array.isArray(cloudGrantedFeatures) && cloudGrantedFeatures.includes(feature)) {
    return true;
  }
  if (Array.isArray(user?.unlockedFeatures) && user.unlockedFeatures.includes(feature)) {
    return true;
  }

  // Global Admin live feature flag (applies to free/trial/guest users)
  const def = getAppFeatureDefinition(feature);
  return Boolean(appConfig[def.configFlag]);
}
