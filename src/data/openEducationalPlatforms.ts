export type PlatformRegion = 'vn' | 'global';
export type PlatformAccessType = 'free_login' | 'edu_account' | 'open_cc';

export interface EducationalUploadPlatform {
  id: string;
  name: string;
  domain: string;
  region: PlatformRegion;
  accessType: PlatformAccessType;
  accessLabel: string;
  freeToUpload: boolean;
  loginRequired: boolean;
  supportsWordDocx: boolean;
  acceptedFormats: string[];
  homeUrl: string;
  uploadUrl: string;
  description: string;
  uploadSteps: string[];
  tags: string[];
  isCustom?: boolean;
}

export const CUSTOM_OER_PORTALS_STORAGE_KEY = 'gdtc_custom_oer_upload_portals_v1';

export function sanitizeSafeHttpUrl(raw: string): string | null {
  const trimmed = (raw || '').trim();
  if (!trimmed) return null;
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export const VERIFIED_UPLOAD_PLATFORMS: EducationalUploadPlatform[] = [
  {
    id: 'violet_vn',
    name: 'Thư viện Trực tuyến ViOLET',
    domain: 'violet.vn',
    region: 'vn',
    accessType: 'free_login',
    accessLabel: 'Miễn phí · Chỉ cần ĐK tài khoản thành viên',
    freeToUpload: true,
    loginRequired: true,
    supportsWordDocx: true,
    acceptedFormats: ['.docx', '.doc', '.pdf', '.pptx', 'E-learning'],
    homeUrl: 'https://violet.vn/',
    uploadUrl: 'https://baigiang.violet.vn/',
    description:
      'Kho học liệu giáo án và bài giảng điện tử lớn nhất của cộng đồng giáo viên Việt Nam; cho phép đăng ký miễn phí để tải lên giáo án Word, PowerPoint, đề kiểm tra theo cấp Tiểu học & môn GDTC.',
    uploadSteps: [
      'Truy cập violet.vn và bấm Đăng ký thành viên miễn phí (hoặc Đăng nhập tài khoản đã có).',
      'Vào mục Thư viện Giáo án điện tử / Bài giảng → chọn Gửi tài liệu mới.',
      'Chọn môn Giáo dục thể chất, khối lớp 1–5, đính kèm file .DOCX đã xuất từ PE SmartPlan và lưu.'
    ],
    tags: ['Việt Nam', 'Giáo án Word', 'GDTC Tiểu học', 'Đăng ký miễn phí']
  },
  {
    id: 'igiaoduc_vn',
    name: 'Kho Học Liệu Số Bộ GD&ĐT (iGiaoDuc)',
    domain: 'igiaoduc.vn',
    region: 'vn',
    accessType: 'edu_account',
    accessLabel: 'Miễn phí · Tài khoản giáo viên / ngành GD',
    freeToUpload: true,
    loginRequired: true,
    supportsWordDocx: true,
    acceptedFormats: ['.docx', '.pdf', 'E-learning', 'Video'],
    homeUrl: 'https://igiaoduc.vn/',
    uploadUrl: 'https://igiaoduc.vn/',
    description:
      'Nền tảng Kho học liệu số thuộc Đề án Hệ tri thức Việt số hóa phối hợp cùng Bộ GD&ĐT; hỗ trợ giáo viên đóng góp giáo án, bài giảng số chuẩn Chương trình GDPT 2018.',
    uploadSteps: [
      'Đăng nhập bằng tài khoản giáo viên / tài khoản ngành Giáo dục trên igiaoduc.vn.',
      'Chọn phân mục Quản lý học liệu / Đóng góp học liệu số.',
      'Chọn cấp Tiểu học, môn Giáo dục thể chất, tải tệp giáo án lên và gửi duyệt lên kho chung.'
    ],
    tags: ['Bộ GD&ĐT', 'GDPT 2018', 'Kho học liệu số', 'Tài khoản ngành']
  },
  {
    id: 'k12online_vn',
    name: 'Trường Học Số K12Online',
    domain: 'k12online.vn',
    region: 'vn',
    accessType: 'edu_account',
    accessLabel: 'Miễn phí theo trường · Tài khoản GV',
    freeToUpload: true,
    loginRequired: true,
    supportsWordDocx: true,
    acceptedFormats: ['.docx', '.pdf', '.pptx', 'SCORM'],
    homeUrl: 'https://k12online.vn/',
    uploadUrl: 'https://k12online.vn/',
    description:
      'Hệ thống quản lý học tập & kho học liệu số của nhà trường; giáo viên đăng nhập tài khoản trường cấp để đưa giáo án Word/PDF và bài giảng lên kho dùng chung của tổ chuyên môn.',
    uploadSteps: [
      'Đăng nhập tài khoản giáo viên trên k12online.vn.',
      'Mở mục Học tập → Kho học liệu / Quản lý nội dung → chọn Thêm mới.',
      'Nhập tên bài học, chọn khối lớp, tải tệp .DOCX/.PDF lên và bấm Xuất bản.'
    ],
    tags: ['Trường học số', 'Kho học liệu trường', 'Tổ chuyên môn', 'Word/PDF']
  },
  {
    id: 'olm_vn',
    name: 'Nền Tảng Dạy & Học OLM',
    domain: 'olm.vn',
    region: 'vn',
    accessType: 'free_login',
    accessLabel: 'Miễn phí · Tài khoản giáo viên',
    freeToUpload: true,
    loginRequired: true,
    supportsWordDocx: true,
    acceptedFormats: ['.docx', '.pdf', 'Học liệu số'],
    homeUrl: 'https://olm.vn/',
    uploadUrl: 'https://olm.vn/',
    description:
      'Cho phép giáo viên đăng nhập tài khoản miễn phí để tự tạo khóa học, tải lên tài liệu Word/PDF và chia sẻ học liệu cho học sinh hoặc đồng nghiệp trong nhóm lớp.',
    uploadSteps: [
      'Đăng nhập hoặc tạo tài khoản giáo viên miễn phí trên olm.vn.',
      'Chọn mục Học liệu của tôi → Tạo mới học liệu / Tải tài liệu từ file Word, PDF.',
      'Lưu và chia sẻ đường dẫn học liệu cho tổ chuyên môn hoặc lớp học.'
    ],
    tags: ['Miễn phí', 'Tự tạo học liệu', 'Word/PDF', 'Tiểu học']
  },
  {
    id: 'vnteach_com',
    name: 'Cộng Đồng Giáo Viên VnTeach',
    domain: 'vnteach.com',
    region: 'vn',
    accessType: 'free_login',
    accessLabel: 'Miễn phí · Chỉ cần đăng nhập',
    freeToUpload: true,
    loginRequired: true,
    supportsWordDocx: true,
    acceptedFormats: ['.docx', '.doc', '.pptx', '.pdf'],
    homeUrl: 'https://vnteach.com/',
    uploadUrl: 'https://vnteach.com/',
    description:
      'Cổng chia sẻ giáo án, kế hoạch bài dạy Công văn 2345/5512 và tài liệu chuyên môn của giáo viên Việt Nam; hỗ trợ đăng nhập tài khoản thành viên để đăng tải và chia sẻ giáo án miễn phí.',
    uploadSteps: [
      'Truy cập vnteach.com và đăng nhập tài khoản thành viên miễn phí.',
      'Chọn chức năng Đăng tải / Chia sẻ tài liệu giáo án.',
      'Điền thông tin bộ sách Kết nối tri thức, khối 1–5 và đính kèm file .DOCX.'
    ],
    tags: ['Việt Nam', 'Kế hoạch bài dạy', 'Công văn 2345', 'Miễn phí']
  },
  {
    id: 'hoclieu_vn',
    name: 'Học Liệu Số (NXBGDVN)',
    domain: 'hoclieu.vn',
    region: 'vn',
    accessType: 'free_login',
    accessLabel: 'Miễn phí · Tài khoản giáo viên',
    freeToUpload: true,
    loginRequired: true,
    supportsWordDocx: false,
    acceptedFormats: ['Học liệu tương tác', 'Link/Tài liệu lớp học'],
    homeUrl: 'https://hoclieu.vn/',
    uploadUrl: 'https://hoclieu.vn/',
    description:
      'Hệ sinh thái học liệu số gắn với bộ sách Kết nối tri thức của NXBGDVN; giáo viên đăng nhập tài khoản miễn phí để tổ chức lớp học, tạo và quản lý tài liệu dạy học theo từng tuần.',
    uploadSteps: [
      'Đăng nhập bằng tài khoản giáo viên miễn phí tại hoclieu.vn.',
      'Vào phân hệ Lớp học / Học liệu cá nhân để thêm nội dung bài dạy theo tuần.',
      'Gắn tài liệu hướng dẫn và chia sẻ cho học sinh hoặc đồng nghiệp.'
    ],
    tags: ['Kết nối tri thức', 'NXBGDVN', 'Miễn phí', 'GDPT 2018']
  },
  {
    id: 'oer_commons',
    name: 'OER Commons (Open Educational Resources)',
    domain: 'oercommons.org',
    region: 'global',
    accessType: 'open_cc',
    accessLabel: 'Miễn phí · ĐK tài khoản · Giấy phép mở CC',
    freeToUpload: true,
    loginRequired: true,
    supportsWordDocx: true,
    acceptedFormats: ['.docx', '.pdf', 'Open Author', 'Web Link'],
    homeUrl: 'https://www.oercommons.org/',
    uploadUrl: 'https://www.oercommons.org/contribute',
    description:
      'Thư viện học liệu mở (OER) chuẩn quốc tế phi lợi nhuận; hỗ trợ tải file giáo án tới 500MB qua Open Author hoặc gắn liên kết Submit from Web dưới giấy phép Creative Commons miễn phí.',
    uploadSteps: [
      'Đăng ký tài khoản miễn phí tại oercommons.org (nút Sign In / Register).',
      'Bấm nút Create trên thanh đầu trang → chọn Open Author để soạn và đính kèm file .DOCX/.PDF.',
      'Chọn môn Physical Education, bậc Primary/Elementary và giấy phép CC rồi bấm Publish.'
    ],
    tags: ['OER Quốc tế', 'Creative Commons', 'Physical Education', '500MB/tài liệu']
  },
  {
    id: 'share_my_lesson',
    name: 'Share My Lesson',
    domain: 'sharemylesson.com',
    region: 'global',
    accessType: 'free_login',
    accessLabel: 'Miễn phí · Chỉ cần ĐK tài khoản giáo viên',
    freeToUpload: true,
    loginRequired: true,
    supportsWordDocx: true,
    acceptedFormats: ['.docx', '.pdf', '.pptx'],
    homeUrl: 'https://sharemylesson.com/',
    uploadUrl: 'https://sharemylesson.com/',
    description:
      'Cộng đồng chia sẻ giáo án miễn phí cho giáo viên toàn cầu với chuyên mục Health & Physical Education; cho phép tải lên trực tiếp file giáo án Word/PDF sau khi đăng nhập tài khoản miễn phí.',
    uploadSteps: [
      'Tạo tài khoản miễn phí tại sharemylesson.com.',
      'Bấm vào ảnh đại diện ở góc phải trên cùng → chọn UPLOAD A LESSON.',
      'Nhập tiêu đề, mô tả bài dạy, chọn Grade K–5 & Physical Education, tải file .DOCX/.PDF lên và xuất bản.'
    ],
    tags: ['Quốc tế', 'Physical Education', 'Tải lên .DOCX', 'Miễn phí']
  },
  {
    id: 'curriki_org',
    name: 'Curriki (OER K-12 Library)',
    domain: 'curriki.org',
    region: 'global',
    accessType: 'open_cc',
    accessLabel: 'Miễn phí · Tài khoản OER K-12',
    freeToUpload: true,
    loginRequired: true,
    supportsWordDocx: true,
    acceptedFormats: ['.docx', '.pdf', 'Interactive Lesson'],
    homeUrl: 'https://www.curriki.org/',
    uploadUrl: 'https://www.curriki.org/',
    description:
      'Kho học liệu mở phi lợi nhuận dành riêng cho giáo dục phổ thông K-12; hoàn toàn miễn phí để giáo viên tạo, lưu trữ và chia sẻ giáo án với cộng đồng.',
    uploadSteps: [
      'Đăng ký tài khoản giáo viên miễn phí trên curriki.org.',
      'Tạo mục học liệu mới theo khối lớp tiểu học và đính kèm giáo án.',
      'Chọn chia sẻ công khai để đồng nghiệp truy cập miễn phí.'
    ],
    tags: ['OER K-12', 'Phi lợi nhuận', 'Miễn phí', 'Chia sẻ cộng đồng']
  },
  {
    id: 'internet_archive',
    name: 'Internet Archive (Kho Lưu Trữ Giáo Dục Mở)',
    domain: 'archive.org',
    region: 'global',
    accessType: 'open_cc',
    accessLabel: 'Miễn phí · Tài khoản đăng nhập · Lưu vĩnh viễn',
    freeToUpload: true,
    loginRequired: true,
    supportsWordDocx: true,
    acceptedFormats: ['.docx', '.pdf', '.json', '.zip'],
    homeUrl: 'https://archive.org/',
    uploadUrl: 'https://archive.org/upload/',
    description:
      'Thư viện số phi lợi nhuận cho phép mọi tài khoản miễn phí tải lên trọn bộ giáo án 35 tuần (.DOCX, .PDF, .JSON) không giới hạn phí lưu trữ và cấp liên kết chia sẻ vĩnh viễn.',
    uploadSteps: [
      'Đăng ký tài khoản miễn phí tại archive.org.',
      'Mở trực tiếp archive.org/upload/ và kéo thả file giáo án Tuần hoặc Cả học kỳ (.DOCX/.JSON).',
      'Điền tiêu đề, thẻ môn Giáo dục Thể chất, chọn giấy phép mở và bấm Upload.'
    ],
    tags: ['Lưu trữ vĩnh viễn', 'Không phí lưu trữ', 'Gói 35 tuần', 'Word & JSON']
  },
  {
    id: 'wikieducator',
    name: 'WikiEducator (OER Foundation)',
    domain: 'wikieducator.org',
    region: 'global',
    accessType: 'open_cc',
    accessLabel: 'Miễn phí · Tài khoản cộng đồng OER',
    freeToUpload: true,
    loginRequired: true,
    supportsWordDocx: false,
    acceptedFormats: ['Wiki Page', '.pdf', 'Hình ảnh'],
    homeUrl: 'https://wikieducator.org/',
    uploadUrl: 'https://wikieducator.org/',
    description:
      'Dự án wiki mở thuộc OER Foundation giúp giáo viên biên tập, xuất bản giáo án và học liệu mở miễn phí theo giấy phép Creative Commons.',
    uploadSteps: [
      'Đăng ký tài khoản miễn phí trên wikieducator.org.',
      'Tạo trang bài dạy mới và dán nội dung giáo án hoặc tải tệp PDF minh họa.',
      'Lưu trang để xuất bản công khai cho cộng đồng giáo dục.'
    ],
    tags: ['OER Foundation', 'Creative Commons', 'Wiki mở', 'Miễn phí']
  },
  {
    id: 'padlet_com',
    name: 'Padlet (Bảng Học Liệu Trực Quan)',
    domain: 'padlet.com',
    region: 'global',
    accessType: 'free_login',
    accessLabel: 'Miễn phí gói cơ bản · Chỉ cần đăng nhập',
    freeToUpload: true,
    loginRequired: true,
    supportsWordDocx: true,
    acceptedFormats: ['.docx', '.pdf', 'Ảnh sơ đồ', 'Video'],
    homeUrl: 'https://padlet.com/',
    uploadUrl: 'https://padlet.com/',
    description:
      'Bảng chia sẻ học liệu trực quan rất dễ dùng: giáo viên đăng nhập bằng Google/Email là có thể kéo thả giáo án Word, PDF, sơ đồ đội hình vào 1 bảng tuần để chia sẻ qua 1 đường link.',
    uploadSteps: [
      'Đăng nhập bằng tài khoản Google hoặc Email miễn phí trên padlet.com.',
      'Bấm Make a Padlet → chọn bố cục Shelf (theo từng tuần 1–35 hoặc Khối 1–5).',
      'Tải lên file .DOCX, .PDF và sơ đồ đội hình để chia sẻ link cho tổ chuyên môn.'
    ],
    tags: ['Dễ dùng nhất', 'Đăng nhập Google', 'Kéo thả .DOCX', 'Chia sẻ qua link']
  }
];

export function loadCustomOerPortals(): EducationalUploadPlatform[] {
  try {
    const raw = localStorage.getItem(CUSTOM_OER_PORTALS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (p) =>
        p &&
        typeof p.id === 'string' &&
        typeof p.name === 'string' &&
        typeof p.uploadUrl === 'string' &&
        sanitizeSafeHttpUrl(p.uploadUrl) !== null
    );
  } catch {
    return [];
  }
}

export function saveCustomOerPortals(portals: EducationalUploadPlatform[]): void {
  try {
    localStorage.setItem(CUSTOM_OER_PORTALS_STORAGE_KEY, JSON.stringify(portals));
  } catch {
    // ignore storage quota errors
  }
}
