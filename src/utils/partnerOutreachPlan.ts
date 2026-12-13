/**
 * Partner Outreach Planner (Group 1: PE Communities & Key Teachers, Group 2: Lesson-Plan Websites & EdTech Channels)
 * Includes 17 curated quality Vietnamese partners, daily auto-scheduler (2-3/day), +3-day follow-up automation,
 * and daily in-app reminders. 100% client-side localStorage (zero Firestore quota, zero Gemini API cost).
 */

export type PartnerGroupType = 'group1' | 'group2';

export type PartnerSubType =
  | 'fb_zalo_admin'
  | 'key_teacher'
  | 'tiktok_youtube'
  | 'lesson_website'
  | 'lesson_shop';

export type PartnerStage =
  | 'not_contacted'
  | 'sent_first'
  | 'discussing'
  | 'trialing'
  | 'partnered'
  | 'paused';

export type PartnerReminderKind = 'first_send' | 'follow_up' | 'check_in';

export interface OutreachProfileSettings {
  senderName: string;
  senderRole: string;
  appUrl: string;
  zaloPhone: string;
  email: string;
  group1CommissionPct: number;
  group2CommissionPct: number;
  refPriceVnd: number;
  remindersEnabled: boolean;
  dailyBatchSize: number;
}

export interface PartnerTargetItem {
  id: string;
  name: string;
  channelName: string;
  groupType: PartnerGroupType;
  subType: PartnerSubType;
  contactMethod: 'Facebook' | 'Zalo' | 'Email' | 'TikTok/YouTube';
  contactInfo: string;
  websiteUrl?: string;
  commissionPct: number;
  stage: PartnerStage;
  note: string;
  /** YYYY-MM-DD in Asia/Ho_Chi_Minh timezone */
  scheduledDate?: string;
  /** HH:mm (e.g. '20:00' for Group 1 evening, '09:00' for Group 2 office hours) */
  scheduledTime?: string;
  reminderKind?: PartnerReminderKind;
  lastContactedAt?: string;
  createdAt: number;
}

export interface OutreachChecklistItem {
  id: string;
  week: 1 | 2 | 3 | 4;
  title: string;
  detail: string;
  groupFocus: 'group1' | 'group2' | 'both';
  done: boolean;
}

export interface OutreachScriptTemplate {
  id: string;
  title: string;
  groupType: PartnerGroupType | 'both';
  subTypeHint?: PartnerSubType;
  channelLabel: string;
  subjectTemplate?: string;
  bodyTemplate: string;
  tip: string;
}

export interface PartnerOutreachState {
  profile: OutreachProfileSettings;
  partners: PartnerTargetItem[];
  checklist: OutreachChecklistItem[];
  dismissedPresetIds?: string[];
  lastDailyNotifiedDate?: string;
  updatedAt: number;
}

const STORAGE_KEY = 'gdtc_partner_outreach_plan_v1';
export const PARTNER_OUTREACH_UPDATED_EVENT = 'gdtc:partner-outreach-updated';

export const PARTNER_SUBTYPE_META: Record<
  PartnerSubType,
  { label: string; groupType: PartnerGroupType; badgeClass: string }
> = {
  fb_zalo_admin: {
    label: 'Admin Hội nhóm FB / Zalo GDTC',
    groupType: 'group1',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
  },
  key_teacher: {
    label: 'GV cốt cán / Tổ trưởng / ĐH TDTT',
    groupType: 'group1',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  tiktok_youtube: {
    label: 'Kênh TikTok / YouTube GV GDTC',
    groupType: 'group1',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
  },
  lesson_website: {
    label: 'Website học liệu & giáo án lớn',
    groupType: 'group2',
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  },
  lesson_shop: {
    label: 'Fanpage / Kênh bán giáo án Tiểu học',
    groupType: 'group2',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
  },
};

export const PARTNER_STAGE_META: Record<
  PartnerStage,
  { label: string; badgeClass: string; order: number }
> = {
  not_contacted: {
    label: 'Chưa liên hệ',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-300',
    order: 0,
  },
  sent_first: {
    label: 'Đã gửi lời mời',
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
    order: 1,
  },
  discussing: {
    label: 'Đang trao đổi',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    order: 2,
  },
  trialing: {
    label: 'Đang dùng thử App',
    badgeClass: 'bg-purple-50 text-purple-700 border-purple-200',
    order: 3,
  },
  partnered: {
    label: 'Đã hợp tác',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    order: 4,
  },
  paused: {
    label: 'Tạm hoãn',
    badgeClass: 'bg-slate-50 text-slate-400 border-slate-200',
    order: 5,
  },
};

export const REMINDER_KIND_LABELS: Record<PartnerReminderKind, string> = {
  first_send: 'Gửi lời mời lần đầu',
  follow_up: 'Nhắc nhẹ sau 3 ngày',
  check_in: 'Chăm sóc & chốt hợp tác',
};

export const DEFAULT_OUTREACH_PROFILE: OutreachProfileSettings = {
  senderName: 'Lê Quốc Hưng',
  senderRole: 'Giáo viên GDTC Tiểu học · Tác giả PE SmartPlan 2.0',
  appUrl: 'https://pe-smart-planner.vercel.app/',
  zaloPhone: '',
  email: 'lehung840110@gmail.com',
  group1CommissionPct: 35,
  group2CommissionPct: 35,
  refPriceVnd: 490000,
  remindersEnabled: true,
  dailyBatchSize: 2,
};

/** Returns YYYY-MM-DD in Asia/Ho_Chi_Minh timezone */
export function getVnDateKey(offsetDays = 0, baseMs = Date.now()): string {
  const target = new Date(baseMs + offsetDays * 86_400_000);
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Ho_Chi_Minh',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(target);
    const y = parts.find((p) => p.type === 'year')?.value || String(target.getFullYear());
    const m = parts.find((p) => p.type === 'month')?.value || String(target.getMonth() + 1).padStart(2, '0');
    const d = parts.find((p) => p.type === 'day')?.value || String(target.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  } catch {
    return target.toISOString().slice(0, 10);
  }
}

export function formatDateKeyVi(dateKey?: string): string {
  if (!dateKey) return 'Chưa xếp lịch';
  const [y, m, d] = dateKey.split('-');
  if (!y || !m || !d) return dateKey;
  const today = getVnDateKey(0);
  const tomorrow = getVnDateKey(1);
  if (dateKey === today) return `Hôm nay (${d}/${m})`;
  if (dateKey === tomorrow) return `Ngày mai (${d}/${m})`;
  return `${d}/${m}/${y}`;
}

export const DEFAULT_PARTNER_TARGETS: PartnerTargetItem[] = [
  // ===================== NHÓM 1: CỘNG ĐỒNG & ĐẦU MỐI GDTC CHẤT LƯỢNG =====================
  {
    id: 'p_n1_fb_gdtc_th',
    name: 'Admin Nhóm Giáo viên GDTC Tiểu học (FB)',
    channelName: 'Cộng đồng Giáo viên GDTC Tiểu học Kết nối tri thức',
    groupType: 'group1',
    subType: 'fb_zalo_admin',
    contactMethod: 'Facebook',
    contactInfo: 'Tìm 3–5 nhóm GDTC Tiểu học trên 5.000 thành viên, nhắn trực tiếp Admin',
    commissionPct: 35,
    stage: 'not_contacted',
    note: 'Tặng Admin tài khoản Full miễn phí trước, nhờ trải nghiệm 5 phút rồi mới đề xuất chia sẻ + hoa hồng 35%.',
    createdAt: 1,
  },
  {
    id: 'p_n1_zalo_cum',
    name: 'Tổ trưởng CM / GV cốt cán cụm trường',
    channelName: 'Nhóm Zalo chuyên môn GDTC cấp Huyện / Tỉnh',
    groupType: 'group1',
    subType: 'key_teacher',
    contactMethod: 'Zalo',
    contactInfo: 'Liên hệ đồng nghiệp cốt cán quen biết hoặc trong nhóm tập huấn GDPT 2018',
    commissionPct: 35,
    stage: 'not_contacted',
    note: 'Hỏi xin góp ý chuyên môn rất tự nhiên — tặng bản Full dùng khi đi báo cáo chuyên đề cụm.',
    createdAt: 2,
  },
  {
    id: 'p_n1_tiktok_pe',
    name: 'Thầy / Cô làm kênh TikTok & YouTube GDTC',
    channelName: 'Kênh chia sẻ trò chơi vận động & tiết dạy GDTC',
    groupType: 'group1',
    subType: 'tiktok_youtube',
    contactMethod: 'TikTok/YouTube',
    contactInfo: 'Chọn kênh có 3.000 – 50.000 follow (tỷ lệ trả lời cao, dễ hợp tác hơn kênh quá lớn)',
    commissionPct: 35,
    stage: 'not_contacted',
    note: 'Đề xuất quay 1 clip 60 giây giới thiệu cách xuất giáo án GDTC kèm sơ đồ đội hình + gắn link CTV.',
    createdAt: 3,
  },
  {
    id: 'p_n1_fb_gdtc_thcs',
    name: 'Admin Nhóm Giáo viên Thể dục – GDTC Toàn quốc',
    channelName: 'Hội Giáo viên GDTC Tiểu học & THCS',
    groupType: 'group1',
    subType: 'fb_zalo_admin',
    contactMethod: 'Facebook',
    contactInfo: 'Nhắn Messenger cho quản trị viên chính của nhóm',
    commissionPct: 35,
    stage: 'not_contacted',
    note: 'Đề xuất ghim 1 bài chia sẻ hữu ích kèm tặng miễn phí giáo án tuần hiện tại cho thành viên nhóm.',
    createdAt: 4,
  },
  // --- 4 Đối tác Nhóm 1 chất lượng mới bổ sung ---
  {
    id: 'p_n1_gv_tieu_hoc_vn',
    name: 'Admin Cộng đồng Giáo viên Tiểu học Việt Nam',
    channelName: 'Nhóm FB Giáo viên Tiểu học toàn quốc (nhiều GV kiêm dạy GDTC)',
    groupType: 'group1',
    subType: 'fb_zalo_admin',
    contactMethod: 'Facebook',
    contactInfo: 'Nhóm quy mô lớn trên Facebook — rất nhiều trường thiếu GV chuyên trách, GV chủ nhiệm phải dạy GDTC',
    commissionPct: 35,
    stage: 'not_contacted',
    note: 'Nhấn mạnh app có sẵn hình động tác & sơ đồ đội hình giúp GV không chuyên dạy GDTC vẫn rất tự tin.',
    createdAt: 8,
  },
  {
    id: 'p_n1_sv_sptdtt',
    name: 'CLB Sinh viên & Giảng viên ĐH Sư phạm TDTT (HN & TP.HCM)',
    channelName: 'Cộng đồng Sinh viên thực tập & GV GDTC trẻ mới ra trường',
    groupType: 'group1',
    subType: 'key_teacher',
    contactMethod: 'Facebook',
    contactInfo: 'Fanpage / Đoàn Hội ĐH Sư phạm TDTT Hà Nội & ĐH Sư phạm TDTT TP.HCM',
    commissionPct: 35,
    stage: 'not_contacted',
    note: 'Sinh viên đi thực tập sư phạm rất cần giáo án chuẩn GDPT 2018 & cực kỳ nhanh nhạy lan tỏa tới trường thực tập.',
    createdAt: 9,
  },
  {
    id: 'p_n1_chuyen_de_tphcm_hn',
    name: 'Nhóm Tổ trưởng Chuyên môn GDTC Quận / Huyện lớn',
    channelName: 'Mạng lưới chuyên đề GDTC Tiểu học (Hà Nội · TP.HCM · Đà Nẵng · Cần Thơ)',
    groupType: 'group1',
    subType: 'key_teacher',
    contactMethod: 'Zalo',
    contactInfo: 'Kết nối qua thầy cô cốt cán tham gia hội thi GVDG & tập huấn sách mới',
    commissionPct: 35,
    stage: 'not_contacted',
    note: 'Tặng bản Full dùng trình diễn ở các buổi sinh hoạt chuyên đề chuyển đổi số GDTC cấp cụm/quận.',
    createdAt: 10,
  },
  {
    id: 'p_n1_youtube_tro_choi_vd',
    name: 'Kênh YouTube "Trò chơi vận động & Bài thể dục Tiểu học"',
    channelName: 'Các kênh YouTube chia sẻ tiết dạy mẫu GDTC KNTT 1–5',
    groupType: 'group1',
    subType: 'tiktok_youtube',
    contactMethod: 'TikTok/YouTube',
    contactInfo: 'Tìm YouTube "giáo án GDTC lớp 1 2 3 4 5 kết nối tri thức" → lấy Email/Zalo trong phần Giới thiệu kênh',
    commissionPct: 35,
    stage: 'not_contacted',
    note: 'Đề xuất gắn link PE SmartPlan dưới phần mô tả các video có nhiều lượt xem từ giáo viên GDTC.',
    createdAt: 11,
  },

  // ===================== NHÓM 2: WEBSITE HỌC LIỆU & KÊNH GIÁO ÁN CHẤT LƯỢNG TẠI VN =====================
  {
    id: 'p_n2_vndoc',
    name: 'Bộ phận Hợp tác Nội dung — VnDoc',
    channelName: 'VnDoc.com (Mục Giáo án GDTC Tiểu học CV 2345)',
    groupType: 'group2',
    subType: 'lesson_website',
    contactMethod: 'Email',
    contactInfo: 'Liên hệ qua mục Liên hệ / Quảng cáo & Hợp tác trên vndoc.com',
    websiteUrl: 'https://vndoc.com',
    commissionPct: 35,
    stage: 'not_contacted',
    note: 'Đề xuất đặt liên kết công cụ soạn giáo án GDTC tương tác kèm chia doanh thu cho mỗi lượt nâng cấp.',
    createdAt: 5,
  },
  {
    id: 'p_n2_tailieugiaovien',
    name: 'Quản trị hệ thống Tailieugiaovien / VietJack',
    channelName: 'Nền tảng giáo án Tiểu học Kết nối tri thức',
    groupType: 'group2',
    subType: 'lesson_website',
    contactMethod: 'Email',
    contactInfo: 'Gửi Email đề xuất hợp tác phân phối gói phần mềm GDTC qua trang liên hệ',
    websiteUrl: 'https://vietjack.com',
    commissionPct: 35,
    stage: 'not_contacted',
    note: 'Nhấn mạnh họ đang bán file Word tĩnh, bổ sung PE SmartPlan giúp tăng giá trị gói bán mà không tốn công làm app.',
    createdAt: 6,
  },
  {
    id: 'p_n2_shop_giaoan',
    name: 'Chủ Fanpage / Shop bán giáo án Tiểu học trên FB',
    channelName: 'Các trang chuyên cung cấp giáo án KNTT lớp 1–5',
    groupType: 'group2',
    subType: 'lesson_shop',
    contactMethod: 'Facebook',
    contactInfo: 'Tìm các trang đang chạy bài bán giáo án KNTT và nhắn trực tiếp cho chủ shop',
    commissionPct: 40,
    stage: 'not_contacted',
    note: 'Rất nhạy kinh doanh, chốt nhanh nhất trong Nhóm 2 — gửi link demo 2 phút + chính sách chiết khấu 35–40%.',
    createdAt: 7,
  },
  // --- 6 Đối tác Nhóm 2 chất lượng mới bổ sung tại Việt Nam ---
  {
    id: 'p_n2_violet',
    name: 'Thư viện Bài giảng Điện tử Violet',
    channelName: 'Violet.vn — Cộng đồng bài giảng & giáo án lâu đời nhất VN',
    groupType: 'group2',
    subType: 'lesson_website',
    contactMethod: 'Email',
    contactInfo: 'Liên hệ Ban Quản trị Violet.vn (Công ty Bạch Kim) qua mục Liên hệ trên violet.vn',
    websiteUrl: 'https://violet.vn',
    commissionPct: 35,
    stage: 'not_contacted',
    note: 'Tệp giáo viên Tiểu học cực lớn & trung thành; đề xuất hợp tác chuyên mục công cụ soạn GDTC số hóa.',
    createdAt: 12,
  },
  {
    id: 'p_n2_kenhgiaovien',
    name: 'Hệ thống Kênh Giáo Viên (Kenhgiaovien.com)',
    channelName: 'Kenhgiaovien.com — Chuyên giáo án Word & PowerPoint KNTT',
    groupType: 'group2',
    subType: 'lesson_website',
    contactMethod: 'Email',
    contactInfo: 'Tìm Hotline / Zalo / Email hợp tác ngay chân trang kenhgiaovien.com',
    websiteUrl: 'https://kenhgiaovien.com',
    commissionPct: 35,
    stage: 'not_contacted',
    note: 'Họ đang bán trực tiếp giáo án GDTC KNTT cho giáo viên — hợp tác bán kèm phần mềm PE SmartPlan rất khớp tệp!',
    createdAt: 13,
  },
  {
    id: 'p_n2_thuvienhoclieu',
    name: 'Thư Viện Học Liệu (Thuvienhoclieu.com)',
    channelName: 'Thuvienhoclieu.com — Kho giáo án Tiểu học & THCS hàng đầu',
    groupType: 'group2',
    subType: 'lesson_website',
    contactMethod: 'Email',
    contactInfo: 'Liên hệ Admin qua Email / Fanpage của Thuvienhoclieu.com',
    websiteUrl: 'https://thuvienhoclieu.com',
    commissionPct: 35,
    stage: 'not_contacted',
    note: 'Lưu lượng Google tìm "giáo án GDTC Tiểu học" đổ về trang này rất cao — đặt link cộng tác viên cực hiệu quả.',
    createdAt: 14,
  },
  {
    id: 'p_n2_giaoanviet',
    name: 'Hệ thống Giáo Án Việt (Giaoanviet.vn)',
    channelName: 'Giaoanviet.vn — Kho kế hoạch bài dạy CV 2345 & CV 5512',
    groupType: 'group2',
    subType: 'lesson_website',
    contactMethod: 'Email',
    contactInfo: 'Liên hệ bộ phận kinh doanh / Zalo hỗ trợ trên giaoanviet.vn',
    websiteUrl: 'https://giaoanviet.vn',
    commissionPct: 40,
    stage: 'not_contacted',
    note: 'Chuyên phân phối tài liệu giảng dạy trực tiếp cho thầy cô; dễ trao đổi mô hình đại lý chiết khấu 35–40%.',
    createdAt: 15,
  },
  {
    id: 'p_n2_tech12h',
    name: 'Nền tảng Học liệu Tech12h (Tech12h.com)',
    channelName: 'Tech12h.com — Giáo án & học liệu 3 cấp học Tiểu học – THPT',
    groupType: 'group2',
    subType: 'lesson_website',
    contactMethod: 'Email',
    contactInfo: 'Gửi Email hợp tác nội dung & công cụ giáo viên qua mục Liên hệ trên tech12h.com',
    websiteUrl: 'https://tech12h.com',
    commissionPct: 35,
    stage: 'not_contacted',
    note: 'Phủ rộng cả 3 cấp học khớp hoàn toàn với Tiểu học + THCS + THPT của PE SmartPlan 2.0.',
    createdAt: 16,
  },
  {
    id: 'p_n2_loigiaihay',
    name: 'Hệ thống Lời Giải Hay — Mục Tài liệu Giáo viên',
    channelName: 'Loigiaihay.com — Lưu lượng giáo dục tốp đầu Việt Nam',
    groupType: 'group2',
    subType: 'lesson_website',
    contactMethod: 'Email',
    contactInfo: 'Gửi đề xuất hợp tác chuyên mục giáo viên / quảng bá công cụ qua trang Liên hệ loigiaihay.com',
    websiteUrl: 'https://loigiaihay.com',
    commissionPct: 30,
    stage: 'not_contacted',
    note: 'Đơn vị quy mô lớn — nên gửi ở Tuần 3–4 sau khi đã có sẵn phản hồi tốt từ các đối tác Nhóm 1.',
    createdAt: 17,
  },
];

export const DEFAULT_OUTREACH_CHECKLIST: OutreachChecklistItem[] = [
  {
    id: 'w1_1',
    week: 1,
    title: 'Hoàn thiện Hồ sơ & bấm "Tự động xếp lịch gửi (2–3 đối tác/ngày)"',
    detail: 'Điền SĐT Zalo của bạn để mọi mẫu tin nhắn tự gắn sẵn thông tin liên hệ và ứng dụng nhắc gửi đúng ngày.',
    groupFocus: 'both',
    done: false,
  },
  {
    id: 'w1_2',
    week: 1,
    title: 'Gửi đợt 1 cho Nhóm 1 (Admin FB/Zalo GDTC & GV cốt cán)',
    detail: 'Mỗi ngày chỉ cần gửi 2 người theo lịch nhắc (tuyệt đối không spam hàng loạt).',
    groupFocus: 'group1',
    done: false,
  },
  {
    id: 'w1_3',
    week: 1,
    title: 'Tặng tài khoản Full miễn phí cho 2–3 Admin/GV cốt cán phản hồi sớm',
    detail: 'Khi họ tự bấm xuất được 1 file Word A4 đẹp, tỷ lệ đồng ý chia sẻ tăng gấp 5 lần.',
    groupFocus: 'group1',
    done: false,
  },
  {
    id: 'w2_1',
    week: 2,
    title: 'Gửi tin Nhắc nhẹ (Follow-up) cho đối tác đến hạn +3 ngày',
    detail: 'Dùng Kịch bản Nhắc nhẹ — ứng dụng sẽ tự nhắc trên đầu trang khi đến ngày hẹn.',
    groupFocus: 'group1',
    done: false,
  },
  {
    id: 'w2_2',
    week: 2,
    title: 'Chốt 2–3 Cộng tác viên Nhóm 1 đầu tiên & gửi sẵn 1 bài mẫu để họ đăng',
    detail: 'Lấy sẵn 1 bài hay trong tab "Thư viện Bài Mẫu" gửi kèm mã giới thiệu để họ đăng ngay trong 1 phút.',
    groupFocus: 'group1',
    done: false,
  },
  {
    id: 'w3_1',
    week: 3,
    title: 'Gửi Email đề xuất tới 6 Website giáo án chất lượng (Violet, VnDoc, Kenhgiaovien, Thuvienhoclieu...)',
    detail: 'Dùng Kịch bản Email Nhóm 2 đã soạn sẵn, gửi vào buổi sáng thứ 2–thứ 6 (09:00) theo lịch nhắc.',
    groupFocus: 'group2',
    done: false,
  },
  {
    id: 'w3_2',
    week: 3,
    title: 'Nhắn trực tiếp 3–5 Shop / Fanpage bán giáo án KNTT trên Facebook',
    detail: 'Chính sách chiết khấu 35–40%, không cần nhập hàng, bạn lo toàn bộ kỹ thuật.',
    groupFocus: 'group2',
    done: false,
  },
  {
    id: 'w4_1',
    week: 4,
    title: 'Tổng kết tháng 1 & đối soát hoa hồng minh bạch cho đối tác',
    detail: 'Chuyển khoản hoa hồng đúng hẹn dù đơn đầu chỉ 1–2 lượt — uy tín sẽ giúp đối tác tự giới thiệu lâu dài.',
    groupFocus: 'both',
    done: false,
  },
];

export const OUTREACH_SCRIPT_TEMPLATES: OutreachScriptTemplate[] = [
  {
    id: 'script_n1_fb_admin',
    title: 'Nhóm 1 · Nhắn Admin Hội nhóm FB / Zalo GDTC',
    groupType: 'group1',
    subTypeHint: 'fb_zalo_admin',
    channelLabel: 'Messenger / Zalo',
    bodyTemplate: `Chào thầy/cô {partner_name} ạ,
Em là {sender_name}, cũng là giáo viên GDTC Tiểu học đang sinh hoạt trong nhóm {channel_name}.

Thấy thầy/cô tâm huyết xây dựng cộng đồng cho anh em GDTC, em xin phép gửi tặng thầy/cô dùng thử miễn phí một công cụ nhỏ em tự làm cho môn mình: **PE SmartPlan 2.0** ({app_url}).
App hỗ trợ soạn giáo án GDTC Tiểu học KNTT đủ 35 tuần, gắn sẵn ảnh động tác + vẽ sơ đồ đội hình sân tập và xuất thẳng file Word A4 chỉnh sửa được.

Nếu thầy/cô dùng thử thấy hữu ích thật sự cho anh chị em trong nhóm, em rất mong được hợp tác:
• Thành viên nhóm được dùng thử miễn phí ngay trên điện thoại/máy tính.
• Với mỗi thầy cô nâng cấp gói năm qua giới thiệu của nhóm, em xin gửi lại quỹ nhóm / thầy cô **{commission}%** doanh thu (đối soát minh bạch cuối tháng).
• Em lo toàn bộ phần hỗ trợ kỹ thuật cho giáo viên, thầy/cô không cần tốn thời gian chăm sóc ạ.

Thầy/cô xem qua link giúp em lúc rảnh nhé: {app_url}
Zalo trao đổi trực tiếp của em: {zalo_phone}. Cảm ơn thầy/cô rất nhiều ạ!`,
    tip: 'Mẹo: Gửi vào buổi tối (20h–21h30) hoặc cuối tuần. Giọng đồng nghiệp chân thành có tỷ lệ trả lời cao nhất.',
  },
  {
    id: 'script_n1_key_teacher',
    title: 'Nhóm 1 · Nhắn Giáo viên cốt cán / Tổ trưởng / ĐH TDTT',
    groupType: 'group1',
    subTypeHint: 'key_teacher',
    channelLabel: 'Zalo / Messenger',
    bodyTemplate: `Em chào thầy/cô {partner_name} ạ,
Em là {sender_name} ({sender_role}). Biết thầy/cô rất vững chuyên môn GDTC và hay hỗ trợ anh chị em trong cụm, em mạo muội gửi thầy/cô xem góp ý giúp em phần mềm soạn giáo án GDTC em xây dựng: {app_url}

Phần mềm đã tích hợp sẵn phân phối 35 tuần lớp 1–5 (KNTT), địa chỉ tích hợp năm học, kho hình động tác và studio vẽ sơ đồ đội hình gắn thẳng vào file Word A4.

Em xin gửi tặng thầy/cô tài khoản Full miễn phí cả năm để dùng thực tế và nếu có dịp sinh hoạt chuyên môn cụm, thầy/cô thấy hay thì giới thiệu giúp đồng nghiệp nhé.
Ngoài ra, nếu thầy/cô muốn làm cộng tác viên chia sẻ cho anh chị em các trường bạn, em luôn gửi mức hoa hồng tri ân **{commission}%** rõ ràng từng tài khoản ạ.

Rất mong nhận được vài lời góp ý chuyên môn từ thầy/cô! Zalo của em: {zalo_phone}.`,
    tip: 'Mẹo: Bắt đầu bằng việc "nhờ góp ý chuyên môn" + "tặng miễn phí" giúp đồng nghiệp rất quý và dễ mở lòng.',
  },
  {
    id: 'script_n1_creator',
    title: 'Nhóm 1 · Nhắn Kênh TikTok / YouTube giáo viên GDTC',
    groupType: 'group1',
    subTypeHint: 'tiktok_youtube',
    channelLabel: 'TikTok / Email / Zalo',
    bodyTemplate: `Chào thầy/cô {partner_name},
Mình rất thích các video chia sẻ về GDTC trên kênh {channel_name} — rất gần gũi và thiết thực cho giáo viên!

Mình là {sender_name}, tác giả ứng dụng **PE SmartPlan 2.0** ({app_url}) chuyên giúp giáo viên GDTC soạn giáo án, vẽ sơ đồ đội hình và xuất file Word chuẩn A4 trong vài phút.

Mình muốn đề xuất một hình thức hợp tác nhẹ nhàng, đôi bên cùng có lợi:
1. Mình tặng thầy/cô tài khoản Full vĩnh viễn để trải nghiệm trước.
2. Nếu thấy hay, thầy/cô làm giúp 1 clip ngắn 45–60 giây chia sẻ mẹo soạn giáo án GDTC nhanh trên kênh và gắn link/mã giới thiệu của riêng thầy/cô.
3. Mỗi lượt giáo viên đăng ký gói qua kênh {channel_name}, mình chia sẻ **{commission}%** doanh thu (ước tính 100 lượt/năm khoảng {est_income_100} đ), không cần nhập hàng hay hỗ trợ kỹ thuật.

Thầy/cô xem thử app tại {app_url} rồi nhắn mình qua Zalo {zalo_phone} nếu thấy phù hợp nhé!`,
    tip: 'Mẹo: Ưu tiên các kênh 3.000 – 30.000 người theo dõi của chính thầy cô đang đi dạy — họ rất dễ đồng ý làm clip chia sẻ thật.',
  },
  {
    id: 'script_n2_website_email',
    title: 'Nhóm 2 · Email Đề xuất hợp tác Website / Nền tảng giáo án',
    groupType: 'group2',
    subTypeHint: 'lesson_website',
    channelLabel: 'Email / Zalo B2B',
    subjectTemplate:
      '[Đề xuất hợp tác phân phối] Công cụ soạn giáo án GDTC PE SmartPlan 2.0 (Chia sẻ doanh thu {commission}%)',
    bodyTemplate: `Kính gửi Bộ phận Hợp tác Nội dung / Ban Quản trị {channel_name},

Tôi là {sender_name} — {sender_role}.
Hiện tại tôi đã phát triển hoàn thiện ứng dụng web/PWA **PE SmartPlan 2.0** ({app_url}) dành riêng cho giáo viên Giáo dục Thể chất tại Việt Nam (đủ 35 tuần lớp 1–5 bộ Kết nối tri thức, tích hợp THCS/THPT, studio vẽ sơ đồ đội hình sân tập, kho ảnh động tác và xuất thẳng file Word A4 chỉnh sửa được, hỗ trợ chạy Offline).

Nhận thấy {channel_name} đang có lượng giáo viên Tiểu học truy cập tìm giáo án rất lớn nhưng chủ yếu là tài liệu tĩnh, tôi xin đề xuất hợp tác phân phối theo mô hình chia sẻ doanh thu (Affiliate / Đại lý):
• **Không tốn chi phí đầu tư sản phẩm:** {channel_name} chỉ cần đặt bài giới thiệu / banner hoặc bổ sung gói PE SmartPlan vào danh mục giáo án GDTC.
• **Tỷ lệ chia sẻ hấp dẫn:** {commission}% trên mỗi gói tài khoản giáo viên đăng ký qua kênh của {channel_name} (giá tham khảo {ref_price} đ/năm).
• **Hỗ trợ kỹ thuật trọn gói:** Đội ngũ PE SmartPlan trực tiếp hướng dẫn sử dụng, cập nhật chương trình 35 tuần và bảo hành tài khoản cho người dùng.

Rất mong quý đơn vị trải nghiệm trực tiếp tại: {app_url}
Nếu phù hợp, xin vui lòng phản hồi qua Email ({sender_email}) hoặc Zalo ({zalo_phone}) để tôi gửi tài khoản demo đầy đủ tính năng và trao đổi cụ thể hơn.

Trân trọng cảm ơn!
{sender_name}`,
    tip: 'Mẹo: Gửi Email buổi sáng 08:30–10:00 (Thứ 2 đến Thứ 6). Đi thẳng vào 3 ý: Không tốn chi phí · Chiết khấu 35–40% · Mình lo toàn bộ kỹ thuật.',
  },
  {
    id: 'script_followup',
    title: 'Tin nhắn Nhắc nhẹ sau 3–5 ngày (Không làm phiền)',
    groupType: 'both',
    channelLabel: 'Zalo / Messenger / Email',
    subjectTemplate: 'Re: Gửi lại link trải nghiệm PE SmartPlan 2.0 cho {channel_name}',
    bodyTemplate: `Chào thầy/cô {partner_name} ạ,
Chắc mấy hôm nay thầy/cô bận lịch dạy trên trường nên chưa kịp xem tin nhắn trước. Em xin phép gửi lại link PE SmartPlan 2.0 ({app_url}) để thầy/cô tiện mở thử khi nào rảnh ạ.

Nếu thầy/cô muốn em gửi nhanh 1 file Word giáo án mẫu xuất từ app (có sẵn sơ đồ đội hình + tích hợp năm học) để xem chất lượng trong 30 giây thì nhắn em một tiếng nhé. Chúc thầy/cô một tuần giảng dạy nhiều sức khỏe ạ!`,
    tip: 'Mẹo: Rất nhiều đối tác bận nên đọc rồi quên trả lời — 1 tin nhắn nhắc nhẹ nhàng sau 3 ngày giúp tăng tỷ lệ phản hồi lên gấp đôi.',
  },
  {
    id: 'script_close_deal',
    title: 'Tin nhắn Chốt thỏa thuận CTV 4 dòng rõ ràng',
    groupType: 'both',
    channelLabel: 'Zalo / Messenger',
    bodyTemplate: `Cảm ơn thầy/cô {partner_name} đã đồng ý đồng hành cùng PE SmartPlan 2.0 ạ! Em xin tóm gọn 4 điểm để đôi bên thật rõ ràng và yên tâm:
1. Quyền lợi: Tài khoản Full miễn phí cho thầy/cô + hoa hồng **{commission}%** cho mỗi giáo viên đăng ký qua kênh {channel_name}.
2. Cách ghi nhận: Giáo viên chỉ cần nhắn mã giới thiệu của thầy/cô hoặc đăng ký qua link riêng là em ghi nhận ngay và báo lại qua Zalo.
3. Đối soát & thanh toán: Chốt vào ngày 28–30 hằng tháng (hoặc chuyển ngay sau mỗi 5 lượt đăng ký theo ý thầy/cô).
4. Hỗ trợ: Em đã chuẩn bị sẵn 2 bài viết mẫu + ảnh minh họa; mọi thắc mắc kỹ thuật của thầy cô cứ chuyển thẳng qua Zalo em ({zalo_phone}) xử lý hết ạ!`,
    tip: 'Mẹo: Gửi tin nhắn tóm gọn 4 điểm ngay khi đối tác gật đầu giúp tạo sự chuyên nghiệp và tin tưởng tuyệt đối.',
  },
];

export function formatVnd(amount: number): string {
  return Math.round(amount).toLocaleString('vi-VN');
}

export function renderOutreachScript(
  templateText: string,
  profile: OutreachProfileSettings,
  partner?: PartnerTargetItem | null
): string {
  const partnerName = partner?.name?.trim() || 'Quý đối tác / Thầy cô';
  const channelName = partner?.channelName?.trim() || 'nhóm / kênh của thầy cô';
  const commission =
    partner?.commissionPct ??
    (partner?.groupType === 'group2' ? profile.group2CommissionPct : profile.group1CommissionPct);
  const estIncome100 = formatVnd(100 * profile.refPriceVnd * (commission / 100));

  return templateText
    .replace(/\{partner_name\}/g, partnerName)
    .replace(/\{channel_name\}/g, channelName)
    .replace(/\{sender_name\}/g, profile.senderName.trim() || 'Lê Quốc Hưng')
    .replace(/\{sender_role\}/g, profile.senderRole.trim() || 'Tác giả PE SmartPlan 2.0')
    .replace(/\{app_url\}/g, profile.appUrl.trim() || 'https://pe-smart-planner.vercel.app/')
    .replace(/\{zalo_phone\}/g, profile.zaloPhone.trim() || '[Điền số Zalo của bạn]')
    .replace(/\{sender_email\}/g, profile.email.trim() || 'lehung840110@gmail.com')
    .replace(/\{commission\}/g, String(commission))
    .replace(/\{ref_price\}/g, formatVnd(profile.refPriceVnd))
    .replace(/\{est_income_100\}/g, estIncome100);
}

/**
 * Automatically schedules unscheduled (or all not_contacted) partners across consecutive days
 * starting from today (default 2 partners/day — Group 1 first at 20:00, then Group 2 at 09:00).
 */
export function buildAutoScheduleForPartners(
  partners: PartnerTargetItem[],
  perDay = 2,
  onlyUnscheduled = true
): PartnerTargetItem[] {
  const safePerDay = Math.max(1, Math.min(5, Math.round(perDay)));
  const targetsToSchedule = partners
    .filter((p) => {
      if (p.stage === 'partnered' || p.stage === 'paused') return false;
      if (onlyUnscheduled && p.scheduledDate) return false;
      return p.stage === 'not_contacted' || !p.scheduledDate;
    })
    .sort((a, b) => {
      // Group 1 first (fastest conversion), then Group 2
      if (a.groupType !== b.groupType) return a.groupType === 'group1' ? -1 : 1;
      return a.createdAt - b.createdAt;
    });

  if (targetsToSchedule.length === 0) return partners;

  // Count already scheduled items per date if onlyUnscheduled
  const dateCounts = new Map<string, number>();
  if (onlyUnscheduled) {
    for (const p of partners) {
      if (p.scheduledDate && p.stage !== 'partnered' && p.stage !== 'paused') {
        dateCounts.set(p.scheduledDate, (dateCounts.get(p.scheduledDate) || 0) + 1);
      }
    }
  }

  const assignedMap = new Map<
    string,
    { date: string; time: string; kind: PartnerReminderKind }
  >();
  let dayOffset = 0;

  for (const item of targetsToSchedule) {
    let chosenDate = getVnDateKey(dayOffset);
    while ((dateCounts.get(chosenDate) || 0) >= safePerDay) {
      dayOffset += 1;
      chosenDate = getVnDateKey(dayOffset);
    }
    dateCounts.set(chosenDate, (dateCounts.get(chosenDate) || 0) + 1);
    assignedMap.set(item.id, {
      date: chosenDate,
      time: item.groupType === 'group1' ? '20:00' : '09:00',
      kind: item.stage === 'not_contacted' ? 'first_send' : 'follow_up',
    });
  }

  return partners.map((p) => {
    const assigned = assignedMap.get(p.id);
    if (!assigned) return p;
    return {
      ...p,
      scheduledDate: assigned.date,
      scheduledTime: assigned.time,
      reminderKind: assigned.kind,
    };
  });
}

export interface DuePartnerRemindersSummary {
  todayKey: string;
  dueTodayOrOverdue: PartnerTargetItem[];
  upcoming: PartnerTargetItem[];
  unscheduledCount: number;
}

export function getDuePartnerReminders(state: PartnerOutreachState): DuePartnerRemindersSummary {
  const todayKey = getVnDateKey(0);
  const dueTodayOrOverdue: PartnerTargetItem[] = [];
  const upcoming: PartnerTargetItem[] = [];
  let unscheduledCount = 0;

  for (const p of state.partners) {
    if (p.stage === 'partnered' || p.stage === 'paused') continue;
    if (!p.scheduledDate) {
      unscheduledCount += 1;
      continue;
    }
    if (p.scheduledDate <= todayKey) {
      dueTodayOrOverdue.push(p);
    } else {
      upcoming.push(p);
    }
  }

  const sortBySchedule = (a: PartnerTargetItem, b: PartnerTargetItem) => {
    const da = `${a.scheduledDate || '9999-99-99'} ${a.scheduledTime || '20:00'}`;
    const db = `${b.scheduledDate || '9999-99-99'} ${b.scheduledTime || '20:00'}`;
    return da.localeCompare(db);
  };

  dueTodayOrOverdue.sort(sortBySchedule);
  upcoming.sort(sortBySchedule);

  return {
    todayKey,
    dueTodayOrOverdue,
    upcoming,
    unscheduledCount,
  };
}

export function loadPartnerOutreachState(): PartnerOutreachState {
  const buildFreshDefault = (): PartnerOutreachState => {
    const scheduled = buildAutoScheduleForPartners(
      DEFAULT_PARTNER_TARGETS,
      DEFAULT_OUTREACH_PROFILE.dailyBatchSize,
      false
    );
    return {
      profile: { ...DEFAULT_OUTREACH_PROFILE },
      partners: scheduled,
      checklist: DEFAULT_OUTREACH_CHECKLIST.map((c) => ({ ...c })),
      dismissedPresetIds: [],
      updatedAt: Date.now(),
    };
  };

  if (typeof window === 'undefined') {
    return buildFreshDefault();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const fresh = buildFreshDefault();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
      return fresh;
    }
    const parsed = JSON.parse(raw);
    const profile: OutreachProfileSettings = {
      ...DEFAULT_OUTREACH_PROFILE,
      ...(parsed?.profile || {}),
    };
    const dismissed = new Set<string>(
      Array.isArray(parsed?.dismissedPresetIds) ? parsed.dismissedPresetIds : []
    );
    const savedPartners: PartnerTargetItem[] = Array.isArray(parsed?.partners)
      ? parsed.partners
      : [];

    // Automatically merge any newly added curated VN quality partners without overwriting user edits
    const existingIds = new Set(savedPartners.map((p) => p.id));
    const newlyAddedPresets = DEFAULT_PARTNER_TARGETS.filter(
      (preset) => !existingIds.has(preset.id) && !dismissed.has(preset.id)
    );

    let mergedPartners = [...savedPartners, ...newlyAddedPresets];
    // Auto-schedule newly merged or unscheduled not_contacted partners if none are scheduled yet or new presets arrived
    const hasAnyScheduled = mergedPartners.some((p) => Boolean(p.scheduledDate));
    if (!hasAnyScheduled || newlyAddedPresets.length > 0) {
      mergedPartners = buildAutoScheduleForPartners(
        mergedPartners,
        profile.dailyBatchSize || 2,
        true
      );
    }

    const nextState: PartnerOutreachState = {
      profile,
      partners: mergedPartners,
      checklist:
        Array.isArray(parsed?.checklist) && parsed.checklist.length > 0
          ? parsed.checklist
          : DEFAULT_OUTREACH_CHECKLIST.map((c) => ({ ...c })),
      dismissedPresetIds: Array.from(dismissed),
      lastDailyNotifiedDate: parsed?.lastDailyNotifiedDate,
      updatedAt: Number(parsed?.updatedAt || Date.now()),
    };

    if (newlyAddedPresets.length > 0 || !hasAnyScheduled) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
    }

    return nextState;
  } catch {
    return buildFreshDefault();
  }
}

export function savePartnerOutreachState(state: PartnerOutreachState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ ...state, updatedAt: Date.now() })
    );
    window.dispatchEvent(new CustomEvent(PARTNER_OUTREACH_UPDATED_EVENT));
  } catch {
    // ignore storage errors
  }
}

export function markPartnerRemindersNotifiedToday(): void {
  const st = loadPartnerOutreachState();
  const today = getVnDateKey(0);
  if (st.lastDailyNotifiedDate === today) return;
  savePartnerOutreachState({ ...st, lastDailyNotifiedDate: today });
}
