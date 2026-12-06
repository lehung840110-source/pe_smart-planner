import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Cloud,
  Compass,
  Database,
  Download,
  ExternalLink,
  EyeOff,
  FileSpreadsheet,
  FileText,
  FlaskConical,
  FolderArchive,
  HardDrive,
  Images,
  KeyRound,
  LayoutPanelLeft,
  Lock,
  Mail,
  MessageSquareHeart,
  Music2,
  Palette,
  Phone,
  Printer,
  ScanLine,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Wand2,
  X
} from 'lucide-react';

export const USER_GUIDE_PDF_URL =
  '/assets/aistudio/H__ng_D_n_S__D_ng_Chi_Ti_t__ng_D_ng_PE_SmartPlan_2.0_7a0c0a6f.pdf';

interface DetailedUserGuideSectionProps {
  imageCountLabel: string;
  onNavigateTab: (tabId: string) => void;
  onOpenAuth?: () => void;
  onOpenSettings?: () => void;
  onOpenImport?: () => void;
  onOpenWeeklyLibrary?: () => void;
  onOpenOerPlatformSearch?: () => void;
  onOpenFormationStudio?: () => void;
  onOpenFormationLibrary?: () => void;
  onOpenHocLieuGdtc?: () => void;
  onOpenGoogleDrive?: () => void;
  onOpenBackupRestore?: () => void;
  onOpenRelaxLounge?: (tab?: 'audio' | 'video' | 'break') => void;
  onOpenPpctManager?: () => void;
}

type ChapterId = 'overview' | 'account' | 'modules-1-4' | 'modules-5-8' | 'tools-offline';

interface GuideItemCard {
  id: string;
  tag: string;
  title: string;
  summary: string;
  bullets: string[];
  tip?: string;
  icon: React.ComponentType<{ className?: string }>;
  actionLabel?: string;
  onAction?: () => void;
  isNewSupplement?: boolean;
}

export const DetailedUserGuideSection: React.FC<DetailedUserGuideSectionProps> = ({
  imageCountLabel,
  onNavigateTab,
  onOpenAuth,
  onOpenSettings,
  onOpenImport,
  onOpenWeeklyLibrary,
  onOpenOerPlatformSearch,
  onOpenFormationStudio,
  onOpenFormationLibrary,
  onOpenHocLieuGdtc,
  onOpenGoogleDrive,
  onOpenBackupRestore,
  onOpenRelaxLounge,
  onOpenPpctManager
}) => {
  const [activeChapter, setActiveChapter] = useState<ChapterId>('overview');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const chapters: Array<{ id: ChapterId; short: string; title: string; subtitle: string }> = [
    {
      id: 'overview',
      short: '1. Tổng quan & Giao diện',
      title: 'Tổng Quan & Làm Quen Giao Diện PE SmartPlan 2.0',
      subtitle: '6 giá trị cốt lõi, bố cục màn hình gọn thoáng, ẩn/hiện banner & giao diện 4 mùa'
    },
    {
      id: 'account',
      short: '2. Tài khoản & Chính sách',
      title: 'Đăng Nhập 1 Chạm, Chính Sách Miễn Phí & Bản Quyền',
      subtitle: 'Quyền lợi từng nhóm tài khoản, quy định khóa/mở tải Thư viện & liên hệ tác giả'
    },
    {
      id: 'modules-1-4',
      short: '3. Phân hệ 1 – 4',
      title: 'Hướng Dẫn Chi Tiết Phân Hệ 1 → 4 (Ảnh SGK, Mẫu & Kịch Bản)',
      subtitle: 'Quét SGK, xử lý 309+ ảnh hàng loạt, sửa Giáo án mẫu & tra cứu 85 bài SGV'
    },
    {
      id: 'modules-5-8',
      short: '4. Phân hệ 5 – 8',
      title: 'Hướng Dẫn Chi Tiết Phân Hệ 5 → 8 (Soạn, Xuất Word A4 & Mẫu Riêng)',
      subtitle: 'Sinh giáo án 4 cột kéo viền, rà soát SGK/SGV, PPCT 5 khối, mẫu THCS/THPT & Góp ý'
    },
    {
      id: 'tools-offline',
      short: '5. Thư viện, Studio & Offline',
      title: 'Thư Viện 35 Tuần, Studio Sơ Đồ, Studio Ảnh AI, OER & Chạy Offline',
      subtitle: 'Quản lý trọn năm học, vẽ đội hình Pro, dán ảnh AI Ctrl+V, Google Drive & sao lưu JSON'
    }
  ];

  const itemsByChapter: Record<ChapterId, GuideItemCard[]> = useMemo(
    () => ({
      overview: [
        {
          id: 'core-values',
          tag: 'Giá trị cốt lõi',
          title: '6 Giá Trị Nổi Bật Của PE SmartPlan 2.0',
          summary:
            'Thiết kế chuyên biệt cho Giáo viên GDTC Tiểu học (Kết nối tri thức) và mở rộng linh hoạt sang THCS, THPT.',
          bullets: [
            '15 phút soạn xong Kế hoạch bài dạy cả tuần chuẩn Công văn 5512 & 2345 — tự đồng bộ PPCT cả 5 khối.',
            `Kho ${imageCountLabel} hình ảnh SGK GDTC (Lớp 1–5) đã phân loại sẵn theo 6 thư mục, chèn tự động đúng động tác & trò chơi.`,
            'Chuẩn tinh thần GDPT 2018 & Chiến lược 6C (VNIES – Nike): tích hợp QTE, KNS, BVMT, ATGT, Năng lực số đúng địa chỉ; phân hóa CHT/HT/HTT (TT27) & giảm tải HS khuyết tật.',
            'Chạy Offline 100% nhờ lưu trữ IndexedDB ngay trên máy tính và điện thoại — không lo mất mạng ngoài sân tập.',
            'Tự động điền tên Trường, Tổ chuyên môn, BGH ký duyệt và Họ tên Giáo viên vào toàn bộ file Word (.DOCX) & PDF A4.',
            'Mở rộng cho giáo viên THCS, THPT hoặc mẫu đặc thù của địa phương thông qua Phân hệ 7 (Thử Mẫu Riêng).'
          ],
          icon: Sparkles,
          actionLabel: 'Bắt đầu soạn ở Tab 5',
          onAction: () => onNavigateTab('tab-generator')
        },
        {
          id: 'workspace-layout',
          tag: 'Thao tác giao diện',
          title: 'Thu Gọn Menu Trái & Bảng Công Cụ Phải Để Mở Rộng Màn Hình',
          summary:
            'Toàn bộ thanh điều hướng được thiết kế thu gọn thông minh để thầy cô có không gian soạn thảo rộng nhất.',
          bullets: [
            'Menu dọc bên trái: Mở bằng nút 3 gạch trên thanh tiêu đề hoặc rê vào tai mở sát mép trái; bấm nút Ghim để giữ cố định, bấm mũi tên (<) để thu gọn sát cạnh.',
            'Bảng Công Cụ nổi bên phải: Mỗi phân hệ đều có ngăn công cụ riêng; bấm "Ẩn >" khi cần tập trung soạn thảo và bấm "Hiện thanh công cụ" khi cần dùng.',
            'Trên điện thoại: Dùng thanh điều hướng nhanh phía dưới (Sinh GA, Xem & In, Thử mẫu, Ảnh SGK, Tất cả) hoặc mở ngăn kéo bên trái.'
          ],
          icon: LayoutPanelLeft,
          actionLabel: 'Mở Cài đặt Trường & GV',
          onAction: onOpenSettings
        },
        {
          id: 'banner-seasons-relax',
          tag: 'Cập nhật mới',
          isNewSupplement: true,
          title: 'Banner 4 Mùa, Nút Ẩn/Hiện Banner 1 Chạm, Cỡ Chữ & Góc Thư Giãn',
          summary:
            'Cá nhân hóa không gian làm việc theo 4 mùa (Xuân · Hạ · Thu · Đông) và tối ưu diện tích thao tác chỉ bằng 1 chạm.',
          bullets: [
            'Nút Ẩn / Hiện Banner: Mặc định banner hiển thị đầy đủ sắc nét; khi cần thao tác nhanh, bấm nút "Ẩn banner" ở góc trên bên phải banner để giải phóng màn hình (bấm "Hiện banner" bất cứ lúc nào để mở lại).',
            'Giao diện 4 mùa & Cỡ chữ To: Bấm nút chủ đề mùa trên thanh Header để chuyển nhanh Xuân · Hạ · Thu · Đông và bật chế độ "Chữ To" dễ đọc trên màn hình nhỏ.',
            'Góc Thư Giãn Giáo Viên: Nghe âm thanh thiên nhiên 4 mùa, xem video giới thiệu hoặc nghỉ giãn cơ 60 giây giữa các tiết dạy.'
          ],
          icon: EyeOff,
          actionLabel: 'Mở Góc Thư Giãn',
          onAction: () => onOpenRelaxLounge?.('audio')
        }
      ],
      account: [
        {
          id: 'one-tap-login',
          tag: 'Đăng nhập 1 chạm',
          title: 'Đăng Nhập Không Cần Mật Khẩu & Tự Điền Thông Tin Giáo Án',
          summary: 'Chỉ mất 10 giây bằng tài khoản Google hoặc Email cá nhân, không lo quên mật khẩu.',
          bullets: [
            'Chọn "Đăng nhập bằng Google" (1 chạm) hoặc nhập Email + Họ tên giáo viên + Tên trường để vào sử dụng ngay.',
            'Hệ thống tự động đồng bộ Họ tên Giáo viên và Tên Trường vào khung đầu trang & phần ký duyệt của giáo án.',
            'Tài khoản mới được mở trải nghiệm trực tuyến 120 ngày (trọn 1 học kỳ) và lưu trữ an toàn lịch sử làm việc.'
          ],
          icon: UserCheck,
          actionLabel: 'Mở Tài Khoản / Đăng Nhập',
          onAction: onOpenAuth
        },
        {
          id: 'free-policy-library-lock',
          tag: 'Chính sách mới nhất',
          isNewSupplement: true,
          title: 'Chính Sách Tài Khoản Miễn Phí & Quy Định Tải Trong Thư Viện',
          summary:
            'Minh bạch quyền lợi giữa tài khoản Khách, Miễn phí trải nghiệm và Bản quyền chính thức.',
          bullets: [
            'Tài khoản Khách (chưa đăng nhập): Xem Giới thiệu & HDSD, duyệt Thư viện Ảnh SGK (Tab 2), Kịch bản (Tab 4), Xem trước mẫu A4 (Tab 6).',
            'Tài khoản Miễn phí (đã đăng nhập): Được soạn thảo, chỉnh sửa trực tuyến 120 ngày. Khi Quản trị viên mở chính sách trải nghiệm miễn phí, tài khoản được tạo và tải miễn phí tối đa 4 tuần (hệ thống tự đếm số tuần đã dùng / còn lại và tự khóa khi hết lượt).',
            'Khóa tải trực tiếp trong Thư Viện Giáo Án 35 Tuần: Mặc định tính năng tải Word trực tiếp tại Thư Viện bị khóa với tài khoản miễn phí cho đến khi Quản trị viên cho phép mở; khi được mở sẽ áp dụng đúng hạn mức tuần của chính sách miễn phí.',
            'Tài khoản Bản quyền / Đã kích hoạt: Mở khóa trọn bộ không giới hạn lượt tải Word (.DOCX/.DOC), In PDF A4, xuất Bộ Học kỳ / Cả năm, tải nhanh trong Thư Viện 35 Tuần và đầy đủ Studio Pro.'
          ],
          icon: Lock,
          tip: 'Dữ liệu giáo án thầy cô đã soạn luôn được bảo toàn cục bộ và có thể sao lưu ra file .JSON bất cứ lúc nào.',
          actionLabel: 'Xem trạng thái tài khoản',
          onAction: onOpenAuth
        },
        {
          id: 'license-contact',
          tag: 'Kích hoạt & Hỗ trợ',
          title: 'Hướng Dẫn Nhận Mã Kích Hoạt & Liên Hệ Tác Giả',
          summary:
            'Quy trình mở khóa bản quyền hoặc ủng hộ duy trì máy chủ nhanh gọn, minh bạch trực tiếp với tác giả.',
          bullets: [
            'Mở cửa sổ Tài khoản → chọn mục Thanh toán / Nhập Mã Kích Hoạt để xem hướng dẫn chuyển khoản hoặc ủng hộ tùy tâm.',
            'Gửi ảnh chụp chuyển khoản thành công tới Email tác giả để nhận Mã Kích Hoạt mở khóa ngay trên tài khoản.',
            'Tác giả: Thầy Lê Quốc Hưng — Trường TH&THCS Nghĩa Hiệp · Email: lehung840110@gmail.com · Điện thoại / Zalo: 0915900112.'
          ],
          icon: KeyRound,
          actionLabel: 'Mở mục Kích hoạt bản quyền',
          onAction: onOpenAuth
        }
      ],
      'modules-1-4': [
        {
          id: 'tab-1-scan',
          tag: 'Phân hệ 1',
          title: 'Quét & Bóc Tách Ảnh Trực Tiếp Từ SGK Điện Tử (Khối 1 – 5)',
          summary: 'Cắt nhanh tranh động tác và trò chơi sắc nét từ trang sách giáo khoa, tự động xếp đúng thư mục.',
          bullets: [
            'Bước 1: Chọn Khối lớp (K1 – K5), nhập số trang hoặc gõ tên bài học để mở đúng trang SGK.',
            'Bước 2: Chọn 1 trong 6 thư mục phân loại chuẩn: Khởi động · Trò chơi khởi động · Động tác mới · Luyện tập · Trò chơi vận động · Vận dụng.',
            'Bước 3: Kéo chuột khoanh vùng trực tiếp trên trang sách, đặt tên ngắn gọn theo tên động tác rồi lưu tức thì vào Thư viện ảnh.'
          ],
          icon: ScanLine,
          actionLabel: 'Mở Tab 1 · Quét SGK',
          onAction: () => onNavigateTab('tab-scan')
        },
        {
          id: 'tab-2-images',
          tag: 'Phân hệ 2',
          title: `Thư Viện ${imageCountLabel} Ảnh SGK & Xử Lý Ảnh Hàng Loạt`,
          summary: 'Quản lý khoa học theo Cây thư mục SGK, hỗ trợ AI đọc tên động tác, tách nền, cắt căn lề và tăng nét.',
          bullets: [
            'Bộ lọc nhanh theo Khối 1–5, 6 thư mục nội dung và Cây thư mục từng bài học SGK.',
            '6 nút tác vụ trên từng ảnh: Sửa thông tin · Tái tạo ảnh AI · Cắt xử lý · AI Đọc nhận diện động tác · Tạo Sơ Đồ Trò Chơi · Gắn trực tiếp vào Giáo Án.',
            'Xử lý hàng loạt siêu nhanh: Cắt căn lề tự động · Tách nền trắng sạch · Tăng độ sắc nét cho tranh in đen trắng/màu.',
            'Bảng Công Cụ nâng cao: Nạp ZIP / nhiều ảnh cùng lúc · Khớp Ảnh & Sơ Đồ tự động · Dọn trùng lặp · Phân loại thông minh · Xuất/Nhập JSON · Tải trọn bộ ZIP.'
          ],
          icon: Images,
          actionLabel: 'Mở Tab 2 · Thư Viện Ảnh',
          onAction: () => onNavigateTab('tab-img-library')
        },
        {
          id: 'tab-3-template',
          tag: 'Phân hệ 3',
          title: 'Giáo Án Mẫu 4 Cột & Nạp Phân Tích Mẫu Riêng',
          summary: 'Chỉnh sửa trực tiếp giáo án mẫu làm chuẩn hoặc tải lên file Word/PDF của trường để tái sử dụng.',
          bullets: [
            'Nhấp trực tiếp vào từng ô trong 4 cột để sửa câu chữ, bấm "+ Thêm dòng" khi cần bổ sung hoạt động riêng.',
            'Dùng nút "Nạp & Phân tích mẫu mới" để tải tệp .DOCX, .PDF hoặc .HTML — ứng dụng tự bóc tách phần I–IV và hiển thị ngay thành mẫu riêng.',
            'Bấm "Sinh tuần tiếp" để kế thừa bố cục mẫu hiện tại cho tuần kế tiếp mà không phải định dạng lại từ đầu.'
          ],
          icon: FileSpreadsheet,
          actionLabel: 'Mở Tab 3 · Giáo Án Mẫu',
          onAction: () => onNavigateTab('tab-extract')
        },
        {
          id: 'tab-4-scenarios',
          tag: 'Phân hệ 4',
          title: 'Thư Viện Kịch Bản & Tra Cứu Toàn Văn 85 Bài SGV (Lớp 1 – 5)',
          summary: 'Kho kịch bản sư phạm cô đọng kèm nội dung chuẩn Sách Giáo Viên để chèn 1 chạm vào tiết dạy.',
          bullets: [
            'Tra cứu nhanh toàn bộ 85 bài Sách Giáo Viên GDTC từ Lớp 1 đến Lớp 5 theo chủ đề và tên bài.',
            'Chèn nguyên văn khẩu lệnh hô – ứng, phân tích kỹ thuật động tác, luật chơi trò chơi vận động vào đúng mục trong giáo án chỉ với 1 chạm.',
            'Cho phép giáo viên tự thêm, sửa và lưu lại các kịch bản tâm đắc riêng của bản thân.'
          ],
          icon: BookOpen,
          actionLabel: 'Mở Tab 4 · Kịch Bản',
          onAction: () => onNavigateTab('tab-library')
        }
      ],
      'modules-5-8': [
        {
          id: 'tab-5-generator',
          tag: 'Phân hệ 5',
          title: 'Sinh Giáo Án Tuần Mới — Quy Trình 4 Bước & Kéo Viền 4 Cột',
          summary: 'Trái tim soạn giảng của PE SmartPlan 2.0: tự động phân tích phẩm chất – năng lực, phân hóa CHT/HT/HTT và chèn ảnh/sơ đồ.',
          bullets: [
            'Bước 1: Chọn Tuần (1–35), Khối lớp (1–5) và Tiết PPCT → bấm "Sinh Giáo Án Chuẩn".',
            'Bước 2: Dùng thanh nhảy nhanh Hoạt động (Mở đầu · Kiến thức mới · Luyện tập · Vận dụng) để tới thẳng phần cần sửa mà không phải cuộn dài.',
            'Bước 3: Rê chuột xem trích xuất nguồn SGK & cảnh báo thiếu ảnh; kéo trực tiếp đường viền cột để tinh chỉnh độ rộng 4 cột (mặc định 34% – 8% – 28% – 30%); bấm chèn ảnh hoặc sơ đồ ngay trong ô.',
            'Bước 4: Bấm "Lưu phiên bản" và "Lưu & Đồng bộ Tab 6" để chuyển sang kiểm tra trang in A4.'
          ],
          icon: Wand2,
          actionLabel: 'Mở Tab 5 · Sinh Giáo Án',
          onAction: () => onNavigateTab('tab-generator')
        },
        {
          id: 'tab-6-export',
          tag: 'Phân hệ 6',
          title: 'Xem Trước A4, Đối Chiếu SGK/SGV, Nạp PPCT 5 Khối & Xuất Word/PDF',
          summary: 'Hoàn thiện hồ sơ giáo án sạch đẹp, đúng khổ A4, nhúng 100% ảnh gốc và sẵn sàng nộp ký duyệt.',
          bullets: [
            'Rà soát chuẩn xác: Bấm "Đối chiếu chuẩn SGK" + "Đồng bộ 100% cả 5 khối", mở "Ngăn Sách Giáo Viên" và "Đồng bộ SGV" để kiểm tra chéo không bỏ sót động tác.',
            'Chuẩn hóa trình bày: Dùng "Tách 3.1/3.2/3.3 & Cân bằng", "Đổi đội hình K1–K5" và "Header & BGH" để đồng nhất phong cách cả 5 khối.',
            'Chế độ Sửa Giáo Án trực tiếp trên trang A4: Đổi/Xóa ảnh, chọn Phông chữ (Times New Roman 12pt/13pt), cỡ ảnh (px) và mở Lịch sử phiên bản để khôi phục bản cũ bất cứ lúc nào.',
            'Nạp PPCT 5 Khối từ Word/Excel (35 tuần) để cập nhật tiến độ thực tế của trường; xuất file Word (.DOCX / .DOC), In PDF A4 hoặc tải trọn Bộ Học kỳ I, Học kỳ II & Cả năm.'
          ],
          icon: Printer,
          actionLabel: 'Mở Tab 6 · Xem & In Word',
          onAction: () => onNavigateTab('tab-export')
        },
        {
          id: 'tab-7-template-lab',
          tag: 'Phân hệ 7',
          isNewSupplement: true,
          title: 'Thử Mẫu Riêng — Mở Rộng Cho Tiểu Học, THCS & THPT',
          summary: 'Giải pháp riêng khi Phòng/Sở Giáo dục hoặc trường có biểu mẫu Kế hoạch bài dạy khác khung chuẩn.',
          bullets: [
            'Tải lên file mẫu giáo án (.DOCX, .PDF hoặc .HTML) của nhà trường hoặc cấp THCS, THPT.',
            'Hệ thống tự phân tích cấu trúc tiêu đề, số cột, mục I–IV thành Bản thiết kế mẫu (Blueprint) và áp dụng trực tiếp khi sinh giáo án.',
            'Dễ dàng bật/tắt mẫu riêng để chuyển đổi linh hoạt giữa khung Nghĩa Hiệp chuẩn và mẫu riêng của đơn vị.'
          ],
          icon: FlaskConical,
          actionLabel: 'Mở Tab 7 · Thử Mẫu Riêng',
          onAction: () => onNavigateTab('tab-template-lab')
        },
        {
          id: 'tab-8-feedback',
          tag: 'Phân hệ 8',
          title: 'Đánh Giá & Góp Ý Trực Tiếp Cho Tác Giả',
          summary: 'Kênh tiếp nhận góp ý chuyên môn, báo lỗi chính tả hoặc đề xuất tính năng mới ngay trong ứng dụng.',
          bullets: [
            'Chấm điểm mức độ hữu ích và gửi nhận xét thực tế sau quá trình sử dụng trên sân tập.',
            'Mọi đề xuất nâng cấp PPCT, hình ảnh SGK hoặc mẫu xuất Word đều được tác giả tiếp nhận và cập nhật liên tục.'
          ],
          icon: MessageSquareHeart,
          actionLabel: 'Mở Tab 8 · Góp Ý',
          onAction: () => onNavigateTab('tab-feedback')
        }
      ],
      'tools-offline': [
        {
          id: 'weekly-library',
          tag: 'Quản lý 35 tuần',
          isNewSupplement: true,
          title: 'Thư Viện & Quản Lý Giáo Án 35 Tuần (5 Khối)',
          summary: 'Lưu trữ tập trung toàn bộ giáo án đã tạo theo từng tuần, dễ tìm lại, ghim tuần quan trọng và quản lý ghi chú.',
          bullets: [
            'Tự động lưu cục bộ đầy đủ 35 tuần × 5 khối ngay sau khi sinh hoặc chỉnh sửa giáo án.',
            'Ghim các tuần thao giảng / kiểm tra lên đầu danh sách, viết ghi chú quản lý riêng cho từng tuần, xóa hoặc khôi phục từng khối.',
            'Hỗ trợ Nhập / Xuất sao lưu Thư viện ra file .JSON và tải nhanh file Word 1 khối / gộp 5 khối (áp dụng theo quyền tài khoản & chính sách mở tải của Quản trị viên).'
          ],
          icon: FolderArchive,
          actionLabel: 'Mở Thư Viện Giáo Án',
          onAction: onOpenWeeklyLibrary
        },
        {
          id: 'formation-studio',
          tag: 'Studio Sơ Đồ Pro',
          title: 'Studio Vẽ Sơ Đồ Đội Hình Pro & Kho 77+ Sơ Đồ Mẫu',
          summary: 'Thiết kế sơ đồ sân tập chuẩn sư phạm trong vài giây, thay thế hoàn toàn việc vẽ tay bằng Shapes trong Word.',
          bullets: [
            'Dùng sẵn Kho sơ đồ mẫu (hàng ngang, hàng dọc, vòng tròn, chữ U, đội hình trò chơi, tiếp sức...) hoặc tự dựng mới trên canvas.',
            'Hỗ trợ lưới ô vuông (3×3, 1×5...), đường song song, nhóm đối tượng, nối mũi tên nét liền / nét đứt, xoay góc tùy ý (45°...), lật gương Mirror và căn thẳng hàng tự động.',
            'Lưu trực tiếp thành ảnh sắc nét gắn ngay vào Cột 4 của giáo án.'
          ],
          icon: Palette,
          actionLabel: 'Mở Studio Sơ Đồ Pro',
          onAction: onOpenFormationStudio || onOpenFormationLibrary
        },
        {
          id: 'ai-image-studio',
          tag: 'Học liệu số AI',
          isNewSupplement: true,
          title: 'Học Liệu Số GDTC (Trình Tạo Ảnh HD & Video AI Tích Hợp)',
          summary: 'Tái tạo tranh minh họa động tác thể dục 2K/4K và video thị phạm HD ngay trong ứng dụng từ Thư viện ảnh SGK.',
          bullets: [
            'Chọn trực tiếp ảnh từ Thư viện ảnh SGK (hoặc bấm "Tái Tạo Học Liệu AI" trên từng ảnh) để AI tự phân tích động tác và sinh lại hình ảnh sắc nét.',
            'Hỗ trợ lưu thành học liệu số mới, cập nhật thay thế ảnh gốc trong thư viện hoặc chèn thẳng vào tiết dạy.'
          ],
          icon: Sparkles,
          actionLabel: 'Mở Học Liệu GDTC',
          onAction: onOpenHocLieuGdtc
        },
        {
          id: 'oer-search',
          tag: 'Học liệu mở OER',
          isNewSupplement: true,
          title: 'Tìm Hệ Thống Up Giáo Án Miễn Phí & Chia Sẻ Cộng Đồng',
          summary: 'Tra cứu nhanh các cổng học liệu mở uy tín để đăng tải, lưu trữ hoặc chia sẻ giáo án GDTC.',
          bullets: [
            'Tổng hợp các nền tảng học liệu mở phổ biến (Violet, OLM, Hoc10, Hành trang số...) kèm phân loại miễn phí / chỉ cần đăng nhập.',
            'Hỗ trợ lọc nhanh theo mục đích chia sẻ giáo án Word, bài giảng trình chiếu hoặc kho tài liệu tổ chuyên môn.'
          ],
          icon: Compass,
          actionLabel: 'Mở Tìm Nơi Up Giáo Án',
          onAction: onOpenOerPlatformSearch
        },
        {
          id: 'cloud-offline-backup',
          tag: 'Cloud & Offline PWA',
          title: 'Google Docs / Drive, Cài Ứng Dụng Offline (PWA) & Sao Lưu .JSON',
          summary: 'Chuyển đổi linh hoạt giữa máy tính ở nhà, máy trường và điện thoại mà không bao giờ mất dữ liệu.',
          bullets: [
            'Google Docs / Google Drive: Xuất và mở giáo án trực tiếp lên kho lưu trữ đám mây cá nhân.',
            'Cài đặt ứng dụng Offline (PWA): Bấm nút "Cài ứng dụng" trong mục Công cụ để ghim biểu tượng PE SmartPlan ra màn hình chính máy tính/điện thoại và soạn giảng không cần Internet.',
            'Sao lưu & Khôi phục toàn hệ thống (.JSON): Xuất 1 file duy nhất chứa toàn bộ kho ảnh, giáo án 35 tuần & cài đặt trường để chép sang máy khác.',
            'Đồng bộ Quản trị đám mây: Hệ thống hỗ trợ Quản trị viên đồng bộ kho ảnh SGK lên Cloud Firestore, điều phối banner 4 mùa và chính sách trải nghiệm miễn phí tức thì.'
          ],
          icon: HardDrive,
          actionLabel: 'Mở Sao Lưu & Khôi Phục',
          onAction: onOpenBackupRestore || onOpenGoogleDrive
        }
      ]
    }),
    [
      imageCountLabel,
      onNavigateTab,
      onOpenAuth,
      onOpenBackupRestore,
      onOpenFormationLibrary,
      onOpenFormationStudio,
      onOpenGoogleDrive,
      onOpenHocLieuGdtc,
      onOpenOerPlatformSearch,
      onOpenRelaxLounge,
      onOpenSettings,
      onOpenWeeklyLibrary
    ]
  );

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const displayedItems = useMemo(() => {
    if (!normalizedQuery) {
      return itemsByChapter[activeChapter];
    }
    const allItems = Object.values(itemsByChapter).flat();
    return allItems.filter((item) => {
      const haystack = [item.tag, item.title, item.summary, item.tip || '', ...item.bullets]
        .join(' ')
        .toLowerCase();
      return haystack.includes(normalizedQuery);
    });
  }, [activeChapter, itemsByChapter, normalizedQuery]);

  const activeChapterMeta = chapters.find((c) => c.id === activeChapter) || chapters[0];

  return (
    <section
      id="intro-detailed-handbook"
      aria-label="Cẩm nang hướng dẫn sử dụng chi tiết PE SmartPlan 2.0"
      className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden"
    >
      {/* Top Header Strip */}
      <div className="p-5 sm:p-6 bg-slate-50 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5 max-w-3xl">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-bold text-blue-700 uppercase tracking-wider">
            <BookOpen className="w-3.5 h-3.5 shrink-0" />
            <span>Cẩm Nang Hướng Dẫn Sử Dụng Chi Tiết</span>
            <span className="text-slate-300">·</span>
            <span className="text-slate-600 normal-case font-semibold">
              Tích hợp trọn bộ tài liệu PDF 9 trang &amp; cập nhật tính năng mới nhất 2.0
            </span>
          </div>
          <h3 className="text-base sm:text-lg font-extrabold text-slate-900 leading-snug">
            Hướng Dẫn Sử Dụng Toàn Tập Ứng Dụng PE SmartPlan 2.0
          </h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            Tra cứu nhanh từng thao tác từ làm quen giao diện, chính sách tài khoản miễn phí/bản quyền, chi tiết Phân hệ 1 đến 8 cho tới Thư viện 35 tuần, Studio Sơ đồ, Studio Ảnh AI và chạy Offline.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <a
            href={USER_GUIDE_PDF_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[38px] px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-2xs transition"
          >
            <ExternalLink className="w-3.5 h-3.5 shrink-0" />
            <span>Đọc bản PDF (9 trang)</span>
          </a>
          <a
            href={USER_GUIDE_PDF_URL}
            download="Huong_Dan_Su_Dung_Chi_Tiet_PE_SmartPlan_2.0.pdf"
            className="min-h-[38px] px-3.5 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 text-xs font-bold inline-flex items-center gap-1.5 transition"
          >
            <Download className="w-3.5 h-3.5 text-blue-600 shrink-0" />
            <span>Tải PDF về máy</span>
          </a>
        </div>
      </div>

      {/* Chapter Switcher + Quick Search */}
      <div className="px-5 py-3.5 bg-white border-b border-slate-200 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Các chương hướng dẫn sử dụng"
          className="flex flex-wrap items-center gap-1.5"
        >
          {chapters.map((chapter) => {
            const isSelected = !normalizedQuery && activeChapter === chapter.id;
            return (
              <button
                key={chapter.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => {
                  setSearchQuery('');
                  setActiveChapter(chapter.id);
                }}
                className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  isSelected
                    ? 'bg-blue-600 text-white shadow-2xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-blue-50 hover:text-blue-800'
                }`}
              >
                {chapter.short}
              </button>
            );
          })}
        </div>

        <div className="relative w-full xl:w-72 shrink-0">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm hướng dẫn: PPCT, tách nền, 4 tuần..."
            aria-label="Tìm kiếm trong hướng dẫn sử dụng"
            className="w-full min-h-[38px] pl-9 pr-8 py-1.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-blue-400 focus:outline-none text-xs text-slate-800 placeholder:text-slate-400 transition"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Xóa từ khóa tìm kiếm"
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-200/70"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Chapter Banner Line */}
      <div className="px-5 pt-4 pb-1 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-sm sm:text-base font-extrabold text-slate-900">
            {normalizedQuery
              ? `Kết quả tìm kiếm cho "${searchQuery.trim()}" (${displayedItems.length} mục)`
              : activeChapterMeta.title}
          </h4>
          <p className="text-xs text-slate-500 mt-0.5">
            {normalizedQuery
              ? 'Hiển thị các hướng dẫn khớp từ khóa trên toàn bộ 5 chương cẩm nang'
              : activeChapterMeta.subtitle}
          </p>
        </div>

        {!normalizedQuery && (
          <div className="flex items-center gap-1.5 text-xs">
            <button
              type="button"
              disabled={activeChapter === chapters[0].id}
              onClick={() => {
                const idx = chapters.findIndex((c) => c.id === activeChapter);
                if (idx > 0) setActiveChapter(chapters[idx - 1].id);
              }}
              className="px-2.5 py-1 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-40 font-semibold transition cursor-pointer"
            >
              Chương trước
            </button>
            <button
              type="button"
              disabled={activeChapter === chapters[chapters.length - 1].id}
              onClick={() => {
                const idx = chapters.findIndex((c) => c.id === activeChapter);
                if (idx >= 0 && idx < chapters.length - 1) setActiveChapter(chapters[idx + 1].id);
              }}
              className="px-2.5 py-1 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 disabled:opacity-40 font-semibold transition cursor-pointer"
            >
              Chương tiếp
            </button>
          </div>
        )}
      </div>

      {/* Chapter Cards */}
      <div className="p-5 pt-3">
        {displayedItems.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 text-center space-y-2">
            <p className="text-sm font-bold text-slate-800">
              Không tìm thấy mục hướng dẫn khớp với "{searchQuery.trim()}"
            </p>
            <p className="text-xs text-slate-500">
              Thầy cô thử từ khóa ngắn hơn như: ảnh SGK, 4 cột, PPCT, Thư viện, sơ đồ, Offline hoặc 4 tuần.
            </p>
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition cursor-pointer"
            >
              Xem toàn bộ cẩm nang
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {displayedItems.map((item) => {
              const Icon = item.icon;
              return (
                <article
                  key={item.id}
                  className="rounded-2xl border border-slate-200 bg-slate-50/50 hover:bg-white hover:border-blue-300 p-4 sm:p-5 flex flex-col justify-between gap-3.5 transition"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-200/80 text-blue-700 flex items-center justify-center shrink-0 mt-0.5">
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-bold">
                            <span className="text-blue-700 uppercase tracking-wide">{item.tag}</span>
                            {item.isNewSupplement && (
                              <>
                                <span className="text-slate-300">·</span>
                                <span className="text-emerald-700">Bổ sung mới 2.0</span>
                              </>
                            )}
                          </div>
                          <h5 className="text-sm font-extrabold text-slate-900 leading-snug mt-0.5">
                            {item.title}
                          </h5>
                        </div>
                      </div>
                    </div>

                    <p className="text-xs text-slate-600 leading-relaxed">{item.summary}</p>

                    <ul className="space-y-2 text-xs text-slate-700 leading-relaxed">
                      {item.bullets.map((line, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                          <span>{line}</span>
                        </li>
                      ))}
                    </ul>

                    {item.tip && (
                      <div className="rounded-xl bg-blue-50/80 border border-blue-200/70 px-3 py-2 text-[11.5px] text-blue-900 leading-relaxed">
                        <strong>Mẹo hay:</strong> {item.tip}
                      </div>
                    )}
                  </div>

                  {item.actionLabel && item.onAction && (
                    <div className="pt-2 border-t border-slate-200/70 flex justify-end">
                      <button
                        type="button"
                        onClick={item.onAction}
                        className="px-3.5 py-1.5 rounded-xl bg-white hover:bg-blue-600 text-blue-700 hover:text-white border border-blue-200 hover:border-blue-600 text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer"
                      >
                        <span>{item.actionLabel}</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}

        {/* Quick Utility Strip inside Handbook */}
        <div className="mt-4 pt-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-slate-600">
            <span className="font-bold text-slate-800 inline-flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              Hỗ trợ kỹ thuật trực tiếp:
            </span>
            <a
              href="mailto:lehung840110@gmail.com"
              className="inline-flex items-center gap-1 text-blue-700 hover:underline font-semibold"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>lehung840110@gmail.com</span>
            </a>
            <span className="text-slate-300">·</span>
            <a
              href="tel:0915900112"
              className="inline-flex items-center gap-1 text-blue-700 hover:underline font-semibold tabular-nums"
            >
              <Phone className="w-3.5 h-3.5" />
              <span>0915900112</span>
            </a>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onOpenPpctManager && (
              <button
                type="button"
                onClick={onOpenPpctManager}
                className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-800 font-bold inline-flex items-center gap-1.5 transition cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5 text-blue-600" />
                <span>Rà soát PPCT 5 Khối</span>
              </button>
            )}
            {onOpenGoogleDrive && (
              <button
                type="button"
                onClick={onOpenGoogleDrive}
                className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-800 font-bold inline-flex items-center gap-1.5 transition cursor-pointer"
              >
                <Cloud className="w-3.5 h-3.5 text-sky-600" />
                <span>Google Docs / Drive</span>
              </button>
            )}
            {onOpenBackupRestore && (
              <button
                type="button"
                onClick={onOpenBackupRestore}
                className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-800 font-bold inline-flex items-center gap-1.5 transition cursor-pointer"
              >
                <Database className="w-3.5 h-3.5 text-indigo-600" />
                <span>Sao lưu .JSON</span>
              </button>
            )}
            {onOpenImport && (
              <button
                type="button"
                onClick={onOpenImport}
                className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-800 font-bold inline-flex items-center gap-1.5 transition cursor-pointer"
              >
                <Settings className="w-3.5 h-3.5 text-amber-600" />
                <span>Nạp File Mẫu</span>
              </button>
            )}
            {onOpenRelaxLounge && (
              <button
                type="button"
                onClick={() => onOpenRelaxLounge('video')}
                className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-800 font-bold inline-flex items-center gap-1.5 transition cursor-pointer"
              >
                <Music2 className="w-3.5 h-3.5 text-rose-600" />
                <span>Thư giãn 4 mùa</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
