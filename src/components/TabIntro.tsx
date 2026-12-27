import React, { lazy, Suspense, useRef, useState } from 'react';
import {
  Activity,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Clock,
  FileSpreadsheet,
  FileText,
  FileUp,
  Film,
  History,
  Images,
  Layers,
  Palette,
  PlayCircle,
  Printer,
  ScanLine,
  School,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Users,
  Wand2,
  Lock,
  LogIn,
  Presentation,
  UserPlus,
  Mail,
  Cloud,
  CloudRain,
  Shapes,
  MessageSquareHeart,
  Download,
  Share2,
  Copy,
  Check,
  Globe,
  FolderArchive,
  Compass,
  Wrench,
  Settings,
  FlaskConical,
  Phone,
  ExternalLink,
  Headphones
} from 'lucide-react';
import { IntroSlideDeck, IntroSlideLiveStats } from './IntroSlideDeck';
import { DonationSupportCard } from './DonationSupportCard';
import { Vnies6CHandbookPanel } from './Vnies6CHandbookPanel';
import { DetailedUserGuideSection, USER_GUIDE_PDF_URL } from './DetailedUserGuideSection';
import { IntroAudioGuidePlayer, IntroAudioGuidePlayerHandle } from './IntroAudioGuidePlayer';
import { RelaxMusicInlineBar } from './RelaxMusicInlineBar';
import { IntroHeroBanner } from './IntroHeroShowcaseCard';
import { AuthorOpenLetterCard } from './AuthorOpenLetterCard';
import { GradeLevel } from '../types/gdtc';
import { SemesterExportScope } from './SemesterBundleExportModal';
import { FloatingToolsDrawer, useFloatingToolsOpenState } from './FloatingToolsDrawer';
import { useLanguage } from '../contexts/LanguageContext';
import { SeaCurriculumHubPanel } from './CountryOnboardingModal';
import { CountryCurriculumUnit, SeaCountryCurriculum } from '../data/seaPeCurricula';
import { EnglishPeLevel } from '../data/englishPeCurriculum';

const RealTeacherRainyDemoModal = lazy(() =>
  import('./RealTeacherRainyDemoModal').then((m) => ({ default: m.RealTeacherRainyDemoModal }))
);

interface TabIntroProps {
  onNavigateTab: (tabId: string) => void;
  onOpenImport?: () => void;
  onOpenAuth?: () => void;
  onOpenAuthMode?: (mode: 'login' | 'register') => void;
  isGuest?: boolean;
  onOpenFormationStudio?: () => void;
  onOpenFormationLibrary?: () => void;
  onOpenHocLieuGdtc?: () => void;
  onOpenGoogleDrive?: () => void;
  onOpenBackupRestore?: () => void;
  onOpenRelaxLounge?: (tab?: 'audio' | 'video' | 'break') => void;
  onOpenPpctManager?: () => void;
  onOpenSettings?: () => void;
  onOpenSemesterBundle?: (grade: GradeLevel, scope: SemesterExportScope) => void;
  onOpenGradeTextbook?: (grade: GradeLevel) => void;
  onOpenWeeklyLibrary?: () => void;
  onOpenOerPlatformSearch?: () => void;
  savedWeeksCount?: number;
  showToast?: (msg: string) => void;
  liveStats?: IntroSlideLiveStats;
  activeSeaCountry?: SeaCountryCurriculum;
  onOpenCountrySelector?: () => void;
  onLoadCountryUnit?: (unit: CountryCurriculumUnit, level: EnglishPeLevel) => void;
}

export const TabIntro: React.FC<TabIntroProps> = ({
  onNavigateTab,
  onOpenImport,
  onOpenAuth,
  onOpenAuthMode,
  isGuest = false,
  onOpenFormationStudio,
  onOpenFormationLibrary,
  onOpenHocLieuGdtc,
  onOpenGoogleDrive,
  onOpenBackupRestore,
  onOpenRelaxLounge,
  onOpenPpctManager,
  onOpenSettings,
  onOpenSemesterBundle,
  onOpenGradeTextbook,
  onOpenWeeklyLibrary,
  onOpenOerPlatformSearch,
  savedWeeksCount = 0,
  showToast,
  liveStats,
  activeSeaCountry,
  onOpenCountrySelector,
  onLoadCountryUnit
}) => {
  const imageCountLabel =
    liveStats?.imageCount && liveStats.imageCount > 0 ? `${liveStats.imageCount}+` : '309+';
  const [copiedShareBlock, setCopiedShareBlock] = useState(false);
  const [activeGuideStep, setActiveGuideStep] = useState<number>(0);
  const [showFeaturePlans, setShowFeaturePlans] = useState<boolean>(false);
  const [isRainyDemoOpen, setIsRainyDemoOpen] = useState<boolean>(false);
  const [isIntroDrawerOpen, setIsIntroDrawerOpen, toggleIntroDrawer] = useFloatingToolsOpenState(
    'gdtc_tab_intro_tools_open',
    false
  );
  const { isEn, bi } = useLanguage();
  const audioGuideRef = useRef<IntroAudioGuidePlayerHandle | null>(null);
  const introVideoRef = useRef<HTMLVideoElement | null>(null);
  const [activeIntroVideo, setActiveIntroVideo] = useState<'overview' | 'paid_pro'>('overview');

  const handleJumpAndPlayAudioGuide = () => {
    document.getElementById('intro-ai-audio-guide')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    audioGuideRef.current?.playCurrentTrack();
  };

  const handleJumpAndPlayIntroVideo = () => {
    document.getElementById('intro-video-showcase')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(() => {
      introVideoRef.current?.play().catch(() => {});
    }, 350);
  };

  const scrollToIntroSection = (sectionId: string) => {
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const solvedProblems = [
    {
      icon: Clock,
      color: 'text-blue-600 bg-blue-50 border-blue-200',
      title: 'Giảm 80% thời gian soạn giáo án đa khối mỗi tuần',
      problem: 'Giáo viên GDTC tiểu học thường dạy đồng thời nhiều khối từ Khối 1 đến Khối 5 (lên tới 10 tiết chuẩn/tuần + bảng kế hoạch dạy học chung 7 cột), cắt dán thủ công rất mất công.',
      solution: 'Hệ thống tự động đồng bộ Phân phối chương trình (PPCT) cả 5 khối theo từng tuần, sinh đồng loạt giáo án chuẩn Công văn 5512 chỉ với một thao tác.'
    },
    {
      icon: Images,
      color: 'text-emerald-600 bg-emerald-50 border-emerald-200',
      title: 'Khắc phục tình trạng thiếu tranh động tác & nhầm sơ đồ',
      problem: 'Tìm tranh sách giáo khoa đúng từng động tác, tách bạch khởi động chung với trò chơi và vẽ sơ đồ đội hình dễ nhìn tốn rất nhiều thời gian.',
      solution: 'Tích hợp trình quét cắt trực tiếp từ SGK điện tử theo 6 thư mục phân loại nghiêm ngặt cùng Studio tự vẽ và kho sơ đồ phân biệt riêng cho cả 5 khối (Khối 1, 2, 3, 4, 5).'
    },
    {
      icon: ShieldCheck,
      color: 'text-indigo-600 bg-indigo-50 border-indigo-200',
      title: 'Tạm biệt giáo án “tuần nào cũng lặp lại một mẫu” — Đúng tinh thần GDPT 2018',
      problem: 'Nhiều mẫu giáo án sẵn có chỉ thay tên bài trong khi cột Giáo viên – Học sinh tuần nào cũng na ná nhau, nặng câu chữ mà chưa làm rõ học sinh học được gì, rèn kỹ năng – phẩm chất gì và phân hóa ra sao.',
      solution: 'Tự động phân tích chuyên sâu theo từng động tác, trò chơi và bài tập thể lực (đồng bộ cả 5 khối K1–K5): nêu rõ năng lực vận động, tự sửa lỗi – tìm hỗ trợ, phân hóa CHT/HT/HTT, giảm tải HS khuyết tật và chỉ chèn tích hợp ở tiết thực sự có địa chỉ.'
    },
    {
      icon: History,
      color: 'text-amber-600 bg-amber-50 border-amber-200',
      title: 'Toàn quyền tùy chỉnh, chống mất bản sửa cuối & kế thừa mẫu riêng của trường',
      problem: 'Sửa nhiều lần dễ thất lạc phiên bản ưng ý nhất, hoặc giáo viên muốn tự bổ sung ý sư phạm riêng, nạp mẫu giáo án Word/PDF của nhà trường để tái sử dụng nhanh.',
      solution: 'Giáo viên chỉnh sửa trực tiếp mọi ô bất cứ lúc nào, lưu nháp tự động + lịch sử phiên bản; phân tích đa nhiệm tệp tải lên thành "Mẫu mới từ người dùng" và đồng bộ an toàn qua tài khoản.'
    }
  ];

  const coreFeatures = [
    {
      badge: 'Tab 1',
      memberOnly: true,
      title: 'Quét & Bóc Tách SGK Điện Tử (K1–K5)',
      desc: 'Nhảy nhanh đến đúng trang SGK Khối 1–5; kéo chuột khoanh vùng cắt ảnh sắc nét và phân loại vào đúng 6 thư mục (Khởi động, Trò chơi KĐ, Động tác mới, Luyện tập, Trò chơi VĐ, Vận dụng).',
      icon: ScanLine,
      actionLabel: 'Mở Tab 1',
      onClick: () => onNavigateTab('tab-scan')
    },
    {
      badge: 'Tab 2',
      title: `Thư Viện ${imageCountLabel} Ảnh SGK & Xử Lý Hàng Loạt`,
      desc: `Kho ${imageCountLabel} ảnh chuẩn SGK theo Cây thư mục K1–K5; tích hợp AI Đọc động tác, Tái tạo ảnh AI, Tạo sơ đồ trò chơi và xử lý hàng loạt (Cắt căn lề, Tách nền, Tăng nét, Xuất/Nhập ZIP & JSON).`,
      icon: Images,
      actionLabel: 'Mở Tab 2',
      onClick: () => onNavigateTab('tab-img-library')
    },
    {
      badge: 'Tab 3',
      memberOnly: true,
      title: 'Giáo Án Mẫu & Nạp Phân Tích Mẫu Riêng',
      desc: 'Chỉnh sửa trực tiếp giáo án mẫu 4 cột, thêm dòng linh hoạt, nạp file Word (.docx/.doc), PDF, HTML để phân tích phần I–IV và sinh tuần tiếp theo kế thừa nguyên bố cục.',
      icon: FileSpreadsheet,
      actionLabel: 'Mở Tab 3',
      onClick: () => onNavigateTab('tab-extract')
    },
    {
      badge: 'Tab 4',
      title: 'Thư Viện Kịch Bản & 85 Bài SGV (Lớp 1–5)',
      desc: 'Tra cứu toàn văn 85 bài Sách Giáo Viên Lớp 1–5 cùng kho kịch bản khẩu lệnh hô – ứng, kỹ thuật động tác, trò chơi vận động để chèn 1 chạm vào giáo án.',
      icon: BookOpen,
      actionLabel: 'Mở Tab 4',
      onClick: () => onNavigateTab('tab-library')
    },
    {
      badge: 'Tab 5',
      title: 'Sinh Giáo Án GDPT 2018 & Kéo Viền 4 Cột',
      desc: 'Tự động chia tiết SGV/PPCT 5 khối, phân tích phẩm chất – năng lực, phân hóa CHT/HT/HTT; hỗ trợ nhảy nhanh hoạt động, xem nguồn SGK và kéo viền chỉnh độ rộng 4 cột (34%–8%–28%–30%).',
      icon: Wand2,
      actionLabel: 'Mở Tab 5',
      onClick: () => onNavigateTab('tab-generator')
    },
    {
      badge: 'Tab 6',
      title: 'Xem Trước A4, Rà Soát SGK/SGV & Xuất Word/PDF',
      desc: 'Đối chiếu chuẩn SGK/SGV đồng bộ 100% 5 khối, tách 3.1/3.2/3.3, nạp PPCT 5 khối từ Word/Excel, sửa trực tiếp cỡ chữ/cỡ ảnh, lưu lịch sử phiên bản và xuất .DOCX / In A4 / Bộ Học kỳ & Cả năm.',
      icon: Printer,
      actionLabel: 'Mở Tab 6',
      onClick: () => onNavigateTab('tab-export')
    },
    {
      badge: 'Tab 7',
      title: 'Thử Mẫu Riêng (Tiểu Học · THCS · THPT)',
      desc: 'Tải lên mẫu Kế hoạch bài dạy riêng của trường hoặc cấp THCS/THPT (.docx, .pdf, .html) để hệ thống tự học cấu trúc bảng và sinh giáo án theo đúng biểu mẫu đơn vị.',
      icon: FlaskConical,
      actionLabel: 'Mở Tab 7',
      onClick: () => onNavigateTab('tab-template-lab')
    },
    {
      badge: 'Tab 8',
      title: 'Đánh Giá & Góp Ý Trực Tiếp Tới Tác Giả',
      desc: 'Gửi đánh giá, báo lỗi chính tả hoặc đề xuất bổ sung bài dạy, hình ảnh SGK và mẫu giáo án trực tiếp cho tác giả để cập nhật liên tục.',
      icon: MessageSquareHeart,
      actionLabel: 'Mở Tab 8',
      onClick: () => onNavigateTab('tab-feedback')
    },
    {
      badge: 'Thư viện',
      title: `Thư Viện & Quản Lý Giáo Án 35 Tuần${savedWeeksCount > 0 ? ` (${savedWeeksCount} tuần)` : ''}`,
      desc: 'Tự động lưu 35 tuần × 5 khối, ghim tuần quan trọng, thêm ghi chú quản lý, xóa/khôi phục từng khối, sao lưu .JSON và tải nhanh theo chính sách tài khoản.',
      icon: FolderArchive,
      actionLabel: 'Mở Thư Viện 35 Tuần',
      onClick: () => (onOpenWeeklyLibrary ? onOpenWeeklyLibrary() : onNavigateTab('tab-export'))
    },
    {
      badge: 'Studio',
      memberOnly: true,
      title: 'Studio Vẽ Sơ Đồ Đội Hình Pro & 77+ Sơ Đồ Mẫu',
      desc: 'Lưới ô vuông (3×3, 1×5...), đường song song, xếp hình tròn/tam giác/chữ U, nối mũi tên nét liền/đứt, xoay góc tùy ý, lật gương Mirror & canh thẳng hàng tự động.',
      icon: Palette,
      actionLabel: 'Mở Studio Đội Hình',
      onClick: () => (onOpenFormationStudio ? onOpenFormationStudio() : onNavigateTab('tab-export'))
    },
    {
      badge: 'Học liệu số AI',
      title: 'Học Liệu Số GDTC (Tái Tạo Ảnh HD & Video AI Tại Ứng Dụng)',
      desc: 'Lấy trực tiếp ảnh từ Thư viện SGK hoặc ảnh chụp để tái tạo hình ảnh chuẩn GDTC (2K/4K), dựng video thị phạm HD và lưu thẳng vào Học liệu số & giáo án.',
      icon: Sparkles,
      actionLabel: 'Mở Học Liệu GDTC',
      onClick: () => (onOpenHocLieuGdtc ? onOpenHocLieuGdtc() : onNavigateTab('tab-img-library'))
    },
    {
      badge: 'Hệ sinh thái',
      title: 'Học Liệu Mở OER · 4 Mùa · Thư Giãn · Drive & Offline',
      desc: 'Tìm hệ thống up giáo án miễn phí, đổi giao diện 4 mùa & ẩn/hiện banner 1 chạm, Góc Thư Giãn, kết nối Google Docs/Drive, cài PWA Offline & sao lưu .JSON.',
      icon: Compass,
      actionLabel: 'Tìm Nơi Up Giáo Án Mở',
      onClick: () => (onOpenOerPlatformSearch ? onOpenOerPlatformSearch() : onOpenBackupRestore?.())
    }
  ];

  const guideSteps = [
    {
      step: 1,
      title: 'Cập nhật thông tin Nhà trường, Giáo viên & Đăng nhập đồng bộ',
      summary: 'Thiết lập tên trường, tổ chuyên môn, BGH ký duyệt và tài khoản cá nhân chỉ trong 30 giây.',
      details: [
        'Bấm vào ô tên giáo viên / tên trường ở góc trên bên phải thanh công cụ để điền thông tin Trường, Tổ chuyên môn, Hiệu trưởng duyệt, Tổ trưởng và Giáo viên soạn bài.',
        'Bấm nút "Đăng nhập / ĐK" để tạo tài khoản bằng Email cá nhân. Khi đã đăng nhập, mọi chỉnh sửa, phiên bản giáo án và mẫu mới tải lên sẽ tự động đồng bộ an toàn.'
      ],
      ctaLabel: 'Mở Cài đặt Trường & GV',
      onCta: () => onOpenSettings?.()
    },
    {
      step: 2,
      title: 'Quét ảnh SGK & phân loại đúng thư mục (nếu cần bổ sung hình)',
      summary: 'Ảnh phân loại chính xác giúp máy tự động gắn đúng tranh động tác vào Cột 1 và sơ đồ vào Cột 4.',
      details: [
        'Chuyển sang Tab 1 (Quét & Bóc Tách SGK), chọn Khối lớp và số trang SGK tương ứng với bài sắp dạy.',
        'Kéo chuột khoanh vùng từng hình ảnh động tác hoặc trò chơi, đặt tên ngắn gọn theo tên động tác và chọn đúng trong 6 thư mục (ví dụ: Khởi động chung → khoiDong; Trò chơi khởi động → troChoiKhoiDong; Động tác mới → dongTac...).'
      ],
      ctaLabel: 'Đi tới Tab 1 · Quét SGK',
      onCta: () => onNavigateTab('tab-scan')
    },
    {
      step: 3,
      title: 'Sinh giáo án mới từ PPCT chuẩn hoặc Nạp mẫu riêng của Thầy/Cô',
      summary: 'Hỗ trợ cả 2 luồng: soạn tự động theo khung Nghĩa Hiệp hoặc nạp tệp Word/PDF riêng.',
      details: [
        'Luồng 1 (Soạn theo chương trình): Vào Tab 5 (Sinh Giáo Án Tuần Mới), chọn Tuần – Khối – Tiết PPCT → bấm "Sinh Giáo Án Chuẩn" hoặc chọn gợi ý nhanh bài học.',
        'Luồng 2 (Nạp mẫu riêng): Bấm nút "Nạp File Giáo Án" trên thanh công cụ, tải lên 1 hoặc nhiều tệp (.docx, .pdf, .html, .txt) hoặc dán nội dung → bấm "Lưu Thành Mẫu Mới & Hiển Thị Ngay" để xem và dùng ở Tab 3, Tab 5 và Tab 6.'
      ],
      ctaLabel: 'Nạp File Giáo Án Ngay',
      onCta: () => (onOpenImport ? onOpenImport() : onNavigateTab('tab-extract'))
    },
    {
      step: 4,
      title: 'Chỉnh sửa trực tiếp, đổi sơ đồ theo khối & chốt Lưu phiên bản cuối',
      summary: 'Mọi chỉnh sửa đều được lưu nháp tự động và có thể chốt phiên bản hoàn hảo nhất.',
      details: [
        'Tại Tab 5 hoặc Tab 6 (bật "Chỉnh Sửa Giáo Án"), gõ sửa trực tiếp nội dung 4 cột, thêm/xóa dòng hoặc bấm chèn ảnh/sơ đồ đội hình.',
        'Muốn thay đổi phong cách đội hình riêng cho từng khối (1–5), vào Tab 6 bấm "Đổi Kiểu Đội Hình K1–K5".',
        'Sau khi ưng ý, bấm "Lưu phiên bản" (từng tiết) hoặc "Lưu Bộ 5 Khối" (cả tuần) để chốt bản chính thức mới nhất.'
      ],
      ctaLabel: 'Đi tới Tab 5 · Soạn & Sửa',
      onCta: () => onNavigateTab('tab-generator')
    },
    {
      step: 5,
      title: 'Xem trước trang in A4, Xuất file Word (.DOC/.DOCX) hoặc Lưu PDF',
      summary: 'Đảm bảo hình ảnh nhúng 100%, không lỗi font và sẵn sàng nộp ký duyệt hoặc in dạy.',
      details: [
        'Vào Tab 6 (Xem Trước & In), chọn chế độ xem mong muốn: Gộp cả 5 khối (kèm bảng lịch tuần), từng Khối 1–5, Tiết lẻ, hoặc Mẫu mới từ người dùng.',
        'Điều chỉnh phông chữ (Times New Roman 12pt/13pt) và cỡ ảnh chuẩn (95px) để bố cục cân đối trên khổ giấy A4.',
        'Bấm "Tải Word (.DOCX)" / "Tải Word (.DOC)" để chỉnh thêm trong Microsoft Word hoặc bấm "Lưu PDF / In A4" để xuất bản PDF.'
      ],
      ctaLabel: 'Đi tới Tab 6 · Xem Trước & In',
      onCta: () => onNavigateTab('tab-export')
    }
  ];

  return (
    <div className="space-y-6 pb-8">
      {/* Collapsible Floating Navigation & Tools Drawer (Vietnamese mode only) */}
      {!isEn && (
      <FloatingToolsDrawer
        isOpen={isIntroDrawerOpen}
        onToggleOpen={toggleIntroDrawer}
        onClose={() => setIsIntroDrawerOpen(false)}
        storageKeyPrefix="gdtc_tab_intro_tools"
        title="Truy cập nhanh & Công cụ"
        subtitle="Đi tới công cụ hoặc mục giới thiệu"
        badgeText="Nhanh"
        edgeLabel="Truy cập"
        icon={Compass}
      >
        {({ closeOnMobile }) => (
          <>
            <div className="space-y-1.5">
              <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider px-1">
                Chức năng chính
              </p>
              <button
                type="button"
                onClick={() => {
                  onNavigateTab('tab-generator');
                  closeOnMobile();
                }}
                className="w-full py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center gap-2 shadow-2xs transition whitespace-nowrap"
              >
                <Wand2 className="w-4 h-4 shrink-0" />
                <span>Bắt Đầu Soạn Giáo Án (Tab 5)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onNavigateTab('tab-export');
                  closeOnMobile();
                }}
                className="w-full py-2 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold flex items-center gap-2 shadow-2xs transition whitespace-nowrap"
              >
                <Printer className="w-4 h-4 shrink-0" />
                <span>Xem Trước &amp; Xuất Word (Tab 6)</span>
              </button>
              {onOpenWeeklyLibrary && (
                <button
                  type="button"
                  onClick={() => {
                    onOpenWeeklyLibrary();
                    closeOnMobile();
                  }}
                  className="w-full py-2 px-3 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 font-bold flex items-center gap-2 transition"
                >
                  <FolderArchive className="w-4 h-4 shrink-0" />
                  <span className="truncate">
                    Thư Viện Giáo Án {savedWeeksCount > 0 ? `(${savedWeeksCount} tuần)` : ''}
                  </span>
                </button>
              )}
              {onOpenImport && (
                <button
                  type="button"
                  onClick={() => {
                    onOpenImport();
                    closeOnMobile();
                  }}
                  className="w-full py-2 px-3 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 font-bold flex items-center gap-2 transition"
                >
                  <FileUp className="w-4 h-4 shrink-0" />
                  <span>Nạp Mẫu Giáo Án Riêng</span>
                </button>
              )}
              {onOpenFormationStudio && (
                <button
                  type="button"
                  onClick={() => {
                    onOpenFormationStudio();
                    closeOnMobile();
                  }}
                  className="w-full py-2 px-3 rounded-xl bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 font-semibold flex items-center gap-2 transition"
                >
                  <Palette className="w-4 h-4 text-purple-600 shrink-0" />
                  <span>Studio Sơ Đồ Đội Hình</span>
                </button>
              )}
              {onOpenOerPlatformSearch && (
                <button
                  type="button"
                  onClick={() => {
                    onOpenOerPlatformSearch();
                    closeOnMobile();
                  }}
                  className="w-full py-2 px-3 rounded-xl bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 font-semibold flex items-center gap-2 transition"
                >
                  <Compass className="w-4 h-4 text-sky-600 shrink-0" />
                  <span>Tìm Hệ Thống Up Giáo Án</span>
                </button>
              )}
              {onOpenSettings && (
                <button
                  type="button"
                  onClick={() => {
                    onOpenSettings();
                    closeOnMobile();
                  }}
                  className="w-full py-2 px-3 rounded-xl bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 font-semibold flex items-center gap-2 transition"
                >
                  <Settings className="w-4 h-4 text-slate-600 shrink-0" />
                  <span>Cài đặt Trường &amp; Giáo viên</span>
                </button>
              )}
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-2.5 space-y-1.5">
              <p className="text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                Cuộn nhanh trên trang
              </p>
              <button
                type="button"
                onClick={() => {
                  handleJumpAndPlayAudioGuide();
                  closeOnMobile();
                }}
                className="w-full text-left px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-200 font-bold flex items-center gap-2 transition"
              >
                <Headphones className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>Nghe AI Đọc Giới Thiệu (Nam/Nữ)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsRainyDemoOpen(true);
                  closeOnMobile();
                }}
                className="w-full text-left px-2.5 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-900 border border-sky-200 font-bold flex items-center gap-2 transition"
              >
                <CloudRain className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                <span>Thử Giáo Viên Người Thật (Trời Mưa)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  scrollToIntroSection('intro-detailed-handbook');
                  closeOnMobile();
                }}
                className="w-full text-left px-2.5 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-900 border border-blue-200 font-bold flex items-center gap-2 transition"
              >
                <BookOpen className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                <span>Cẩm Nang HDSD Chi Tiết (PDF)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  handleJumpAndPlayIntroVideo();
                  closeOnMobile();
                }}
                className="w-full text-left px-2.5 py-1.5 rounded-lg bg-white hover:bg-sky-50 text-slate-800 border border-slate-200 font-semibold flex items-center gap-2 transition"
              >
                <PlayCircle className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                <span>Xem Video Giới Thiệu</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  scrollToIntroSection('intro-slide-deck');
                  closeOnMobile();
                }}
                className="w-full text-left px-2.5 py-1.5 rounded-lg bg-white hover:bg-emerald-50 text-slate-800 border border-slate-200 font-semibold flex items-center gap-2 transition"
              >
                <Presentation className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>Slide Trình Chiếu (10 Trang)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  scrollToIntroSection('intro-guide-steps');
                  closeOnMobile();
                }}
                className="w-full text-left px-2.5 py-1.5 rounded-lg bg-white hover:bg-blue-50 text-slate-800 border border-slate-200 font-semibold flex items-center gap-2 transition"
              >
                <FileText className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                <span>Hướng Dẫn 5 Bước Chuẩn</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  scrollToIntroSection('intro-curriculum-hub');
                  closeOnMobile();
                }}
                className="w-full text-left px-2.5 py-1.5 rounded-lg bg-white hover:bg-indigo-50 text-slate-800 border border-slate-200 font-semibold flex items-center gap-2 transition"
              >
                <Globe className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                <span>Kho Học Liệu K1–K5</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onNavigateTab('tab-feedback');
                  closeOnMobile();
                }}
                className="w-full text-left px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 font-bold flex items-center gap-2 transition"
              >
                <MessageSquareHeart className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                <span>Đánh Giá &amp; Góp Ý (Tab 8)</span>
              </button>
            </div>
          </>
        )}
      </FloatingToolsDrawer>
      )}

      {/* 1. Full-Banner Blended Video Hero & Toggleable Author Spotlight */}
      <IntroHeroBanner showToast={showToast}>
        <div className="space-y-4 max-w-3xl">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-amber-200/95 tracking-wide">
            <Activity className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>
              {bi(
                'Chuẩn tinh thần GDPT 2018 · Chiến lược 6C · Lấy học sinh làm trung tâm',
                'Student-Centered Physical Education · Competency-Based K–12 Planning · Global Edition'
              )}
            </span>
          </div>

          <h2 className="text-xl sm:text-2xl lg:text-[28px] font-extrabold tracking-tight text-white leading-[1.2] drop-shadow-sm text-balance">
            {bi(
              'PE SmartPlan 2.0 — Trợ Lý Phân Tích & Thiết Kế Giáo Án GDTC Phát Triển Phẩm Chất, Năng Lực',
              'PE SmartPlan 2.0 — Smart Lesson Planning & Visual Teaching Studio for PE Educators'
            )}
          </h2>

          <p className="text-xs sm:text-sm text-slate-100/95 leading-relaxed drop-shadow-xs">
            {isEn ? (
              <>
                Built by a Physical Education teacher for PE teachers everywhere: <strong>PE SmartPlan 2.0 analyzes every exercise, movement cue, game, and fitness drill</strong> to produce structured, differentiated lesson plans across Primary, Middle, and High School. Explore <strong>{imageCountLabel} movement visuals</strong>, an interactive <strong>Tactical Formation Studio</strong>, a <strong>35-Week Library</strong>, indoor rainy-day slides, and instant Word/PDF A4 export.
              </>
            ) : (
              <>
                Không chỉ là công cụ điền sẵn theo một khuôn mẫu lặp lại: <strong>PE SmartPlan 2.0 tự động phân tích từng bài học, từng động tác, trò chơi và bài tập thể lực</strong> theo đúng tinh thần <strong>Chương trình GDPT 2018</strong> cho môn Giáo dục Thể chất (Tiểu học Kết nối tri thức và mở rộng THCS/THPT qua Tab 7). Mỗi tiết dạy làm rõ <em>học sinh học được gì qua động tác</em>, rèn <em>kỹ năng – phẩm chất cụ thể gì</em> và <strong>phân hóa rõ 3 mức độ (CHT – HT – HTT)</strong> — đồng bộ PPCT cả 5 khối cùng <strong>{imageCountLabel} ảnh SGK</strong>, <strong>Studio sơ đồ đội hình</strong>, <strong>Thư viện 35 tuần</strong> và xuất Word/PDF A4 gọn đẹp.
              </>
            )}
          </p>

          {/* Key Value Stats Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
            <div className="bg-slate-950/55 backdrop-blur-md border border-white/20 rounded-xl px-3.5 py-2.5">
              <div className="text-sm sm:text-base font-extrabold text-emerald-300">
                {bi('Phân Tích Năng Lực', 'Differentiated Pedagogy')}
              </div>
              <div className="text-[11px] text-slate-100/90 mt-0.5">
                {bi(
                  'Không lặp mẫu mặc định · Phân hóa CHT / HT / HTT',
                  '3-tier skill rubric · Adaptive & inclusive PE cues'
                )}
              </div>
            </div>
            <div className="bg-slate-950/55 backdrop-blur-md border border-white/20 rounded-xl px-3.5 py-2.5">
              <div className="text-sm sm:text-base font-extrabold text-sky-300 tabular-nums">
                {bi(`Đồng Bộ 5 Khối · ${imageCountLabel} Ảnh`, `K–12 Sync · ${imageCountLabel} Visuals`)}
              </div>
              <div className="text-[11px] text-slate-100/90 mt-0.5">
                {bi(
                  '85 bài SGV · Studio Sơ đồ & Ảnh AI · Thư viện 35 tuần',
                  'Formation Studio · AI Visuals · 35-Week Curriculum'
                )}
              </div>
            </div>
            <div className="bg-slate-950/55 backdrop-blur-md border border-white/20 rounded-xl px-3.5 py-2.5">
              <div className="text-sm sm:text-base font-extrabold text-amber-300">
                {bi('Chuẩn CV 5512 & Offline', 'Print-Ready & Offline')}
              </div>
              <div className="text-[11px] text-slate-100/90 mt-0.5">
                {bi(
                  'Chiến lược 6C · Tích hợp đúng địa chỉ · Xuất A4',
                  '1-click DOCX / PDF A4 · Rainy-Day TV Slides'
                )}
              </div>
            </div>
          </div>

          {/* Harmonized CTA Hierarchy: Equal-Width Flush Grid */}
          <div className={`grid grid-cols-1 sm:grid-cols-2 ${isEn ? 'lg:grid-cols-3' : 'lg:grid-cols-3'} gap-2 pt-2`}>
            <button
              type="button"
              onClick={() => onNavigateTab('tab-generator')}
              className="w-full min-h-[42px] bg-emerald-500 hover:bg-emerald-400 text-slate-950 px-3.5 py-2.5 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-md transition whitespace-nowrap cursor-pointer"
            >
              <Wand2 className="w-4 h-4 shrink-0" />
              <span className="truncate">{bi('Bắt Đầu Soạn Giáo Án (Tab 5)', 'Start Lesson Planner (Tab 5)')}</span>
            </button>
            {isEn ? (
              <>
                <button
                  type="button"
                  onClick={handleJumpAndPlayAudioGuide}
                  className="w-full min-h-[42px] bg-white/15 hover:bg-white/25 text-white border border-white/25 backdrop-blur-md px-3.5 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition whitespace-nowrap cursor-pointer"
                  title="Listen to the English AI Audio Tour & Quick Start Guide"
                >
                  <Headphones className="w-4 h-4 text-amber-300 shrink-0" />
                  <span className="truncate">Listen AI Audio Guide</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateTab('tab-export')}
                  className="w-full min-h-[42px] bg-white/10 hover:bg-white/20 text-white border border-white/20 backdrop-blur-md px-3.5 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition whitespace-nowrap cursor-pointer"
                >
                  <Printer className="w-4 h-4 text-sky-300 shrink-0" />
                  <span className="truncate">Preview &amp; Print A4 Plan</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateTab('tab-img-library')}
                  className="w-full min-h-[42px] bg-white/10 hover:bg-white/20 text-white border border-white/20 backdrop-blur-md px-3.5 py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition whitespace-nowrap cursor-pointer"
                >
                  <Images className="w-4 h-4 text-emerald-300 shrink-0" />
                  <span className="truncate">Movement Visuals ({imageCountLabel})</span>
                </button>
                <button
                  type="button"
                  onClick={() => scrollToIntroSection('intl-pe-modules')}
                  className="w-full min-h-[42px] bg-white/10 hover:bg-white/20 text-white border border-white/20 backdrop-blur-md px-3.5 py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition whitespace-nowrap cursor-pointer"
                >
                  <BookOpen className="w-4 h-4 text-amber-300 shrink-0" />
                  <span className="truncate">Explore All 8 Modules</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateTab('tab-feedback')}
                  className="w-full min-h-[42px] bg-white/10 hover:bg-white/20 text-white border border-white/20 backdrop-blur-md px-3.5 py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition whitespace-nowrap cursor-pointer"
                >
                  <MessageSquareHeart className="w-4 h-4 text-rose-300 shrink-0" />
                  <span className="truncate">Educator Feedback</span>
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setIsRainyDemoOpen(true)}
                  className="w-full min-h-[42px] bg-white/15 hover:bg-white/25 text-white border border-white/25 backdrop-blur-md px-3.5 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition whitespace-nowrap cursor-pointer"
                  title="Thử nghiệm mẫu giáo viên GDTC hình người thật dạy động tác Vươn thở trên màn hình TV lớp học khi trời mưa"
                >
                  <CloudRain className="w-4 h-4 text-sky-300 shrink-0" />
                  <span className="truncate">Thử Giáo Viên Trời Mưa</span>
                </button>
                <button
                  type="button"
                  onClick={handleJumpAndPlayAudioGuide}
                  className="w-full min-h-[42px] bg-white/10 hover:bg-white/20 text-white border border-white/20 backdrop-blur-md px-3.5 py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition whitespace-nowrap cursor-pointer"
                  title="Nghe trợ lý AI đọc trang giới thiệu và hướng dẫn nhanh bằng giọng Nam/Nữ tiếng Việt"
                >
                  <Headphones className="w-4 h-4 text-amber-300 shrink-0" />
                  <span className="truncate">Nghe AI Giới Thiệu</span>
                </button>
                <button
                  type="button"
                  onClick={() => scrollToIntroSection('intro-detailed-handbook')}
                  className="w-full min-h-[42px] bg-white/10 hover:bg-white/20 text-white border border-white/20 backdrop-blur-md px-3.5 py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition whitespace-nowrap cursor-pointer"
                >
                  <BookOpen className="w-4 h-4 text-blue-200 shrink-0" />
                  <span className="truncate">Hướng Dẫn Chi Tiết</span>
                </button>
                <a
                  href={USER_GUIDE_PDF_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full min-h-[42px] bg-white/10 hover:bg-white/20 text-white border border-white/20 backdrop-blur-md px-3.5 py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition whitespace-nowrap"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  <span className="truncate">Cẩm Nang PDF</span>
                </a>
                <button
                  type="button"
                  onClick={toggleIntroDrawer}
                  className={`w-full min-h-[42px] px-3.5 py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 border backdrop-blur-md transition whitespace-nowrap cursor-pointer ${
                    isIntroDrawerOpen
                      ? 'bg-white text-slate-900 border-white shadow-sm'
                      : 'bg-white/10 hover:bg-white/20 text-white border-white/20'
                  }`}
                >
                  <Wrench className="w-4 h-4 shrink-0" />
                  <span className="truncate">{isIntroDrawerOpen ? 'Ẩn Menu Công Cụ' : 'Menu Công Cụ'}</span>
                </button>
              </>
            )}
          </div>
        </div>
      </IntroHeroBanner>

      {/* 1R. Relaxation & Entertainment Music Bar (Official Theme Song SmartPlan Oi + Ambient Lounge) */}
      <RelaxMusicInlineBar
        variant="intro"
        contextLabel={bi(
          'Nghe ca khúc chủ đề SmartPlan Ơi hoặc nhạc nền thư giãn xuyên suốt khi khám phá và soạn bài ở Tab 5 & Tab 6.',
          'Listen to the SmartPlan Oi theme song or focus background music while planning lessons across Tab 5 & Tab 6.'
        )}
        onOpenRelaxLounge={onOpenRelaxLounge}
      />

      {/* 1A. Bilingual AI Audio Guide Player (Vietnamese & English — Female / Male / Dual-Host Podcast) */}
      <IntroAudioGuidePlayer
        ref={audioGuideRef}
        showToast={showToast}
      />

      {/* 1-INTL. National PE Curriculum Hub + International Workflow Showcase (Shown in English Mode) */}
      {isEn && (
        <>
        {/* 1L-INTL. International English Airmail Gratitude Postcard */}
        <AuthorOpenLetterCard
          variant="intro"
          lang="en"
          onOpenFeedback={() => onNavigateTab('tab-feedback')}
        />

        {activeSeaCountry && onOpenCountrySelector && onLoadCountryUnit && (
          <SeaCurriculumHubPanel
            country={activeSeaCountry}
            activeLevel="primary"
            onChangeCountryClick={onOpenCountrySelector}
            onLoadUnitIntoPlanner={onLoadCountryUnit}
            onOpenUploadLibrary={() => onNavigateTab('tab-img-library')}
          />
        )}

        <section
          id="intl-pe-overview"
          className="rounded-2xl bg-white border border-slate-200 shadow-xs overflow-hidden"
        >
          <div className="px-5 sm:px-6 py-4 bg-slate-50/80 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-xs shrink-0">
                <Globe className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-slate-900 tracking-tight">
                  Welcome, International Physical Education Colleagues
                </h3>
                <p className="text-xs text-slate-600">
                  Built to provide practical, ready-to-teach lesson planning, tactical diagrams, and AI media tools for PE educators worldwide.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onNavigateTab('tab-generator')}
                className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap"
              >
                <Wand2 className="w-3.5 h-3.5" />
                <span>Try Lesson Generator</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab('tab-export')}
                className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap"
              >
                <Printer className="w-3.5 h-3.5 text-emerald-600" />
                <span>Preview A4 Plan</span>
              </button>
            </div>
          </div>

          <div className="p-5 sm:p-6 space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5">
              <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-700 border border-blue-200 flex items-center justify-center">
                    <Wand2 className="w-4 h-4" />
                  </div>
                  <h4 className="text-sm font-bold text-slate-900">1. Structured PE Planning</h4>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Generate complete 4-phase lessons (Warm-up, Skill Exploration, Practice &amp; Games, Cool-down) with 3-tier differentiation and inclusive PE adaptations.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigateTab('tab-generator')}
                  className="text-xs font-bold text-blue-700 hover:text-blue-800 inline-flex items-center gap-1 cursor-pointer"
                >
                  <span>Open Lesson Generator</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200 flex items-center justify-center">
                    <Shapes className="w-4 h-4" />
                  </div>
                  <h4 className="text-sm font-bold text-slate-900">2. Tactical Formation Studio</h4>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Drag-and-drop students, teachers, cones, and movement arrows to design clear outdoor field &amp; gym formations and insert them directly into lessons.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onOpenFormationStudio}
                  className="text-xs font-bold text-indigo-700 hover:text-indigo-800 inline-flex items-center gap-1 cursor-pointer"
                >
                  <span>Launch Formation Studio</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="w-8 h-8 rounded-lg bg-sky-50 text-sky-700 border border-sky-200 flex items-center justify-center">
                    <Presentation className="w-4 h-4" />
                  </div>
                  <h4 className="text-sm font-bold text-slate-900">3. Rainy-Day Slides &amp; Media</h4>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Turn any PE lesson into a classroom TV slideshow with visual posture guides, movement animations, and an interactive indoor Virtual PE Coach.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsRainyDemoOpen(true)}
                  className="text-xs font-bold text-sky-700 hover:text-sky-800 inline-flex items-center gap-1 cursor-pointer"
                >
                  <span>Preview Rainy-Day Coach</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center">
                    <FileText className="w-4 h-4" />
                  </div>
                  <h4 className="text-sm font-bold text-slate-900">4. One-Click Word / PDF</h4>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Edit any cell live on the A4 sheet, then export clean formatted Microsoft Word (.docx), print-ready PDF, or sync straight to Google Docs.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onOpenHocLieuGdtc}
                  className="text-xs font-bold text-emerald-700 hover:text-emerald-800 inline-flex items-center gap-1 cursor-pointer"
                >
                  <span>Browse PE Media Hub</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="rounded-xl bg-emerald-50/80 border border-emerald-200/80 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-700">
              <p className="leading-relaxed">
                <strong className="text-emerald-900">100% Pure English Mode Active:</strong> Every tab, K–12 curriculum unit, lesson plan table, field formation diagram, scenario drill, and Word/PDF A4 export is synchronized completely in English — with zero mixed-language clutter.
              </p>
              <button
                type="button"
                onClick={() => onNavigateTab('tab-template-lab')}
                className="px-3 py-1.5 rounded-lg bg-white hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-bold text-xs shrink-0 cursor-pointer whitespace-nowrap"
              >
                Open Template Lab
              </button>
            </div>
          </div>
        </section>

        {/* 2-INTL. 4 Core PE Teaching Challenges Solved */}
        <section className="rounded-2xl bg-white border border-slate-200 shadow-xs p-5 sm:p-6 space-y-4">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-blue-700">
              Designed From Real Schoolyard Experience
            </span>
            <h3 className="text-lg font-extrabold text-slate-900 mt-0.5">
              4 Everyday Challenges Solved for Physical Education Teachers
            </h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {[
              {
                icon: Clock,
                color: 'text-blue-700 bg-blue-50 border-blue-200',
                title: 'Save 80% of Weekly Multi-Grade Planning Time',
                desc: 'PE teachers often instruct 5+ grade levels every week. Instantly build cohesive 35-week lesson progressions across Primary (1–5), Middle (6–9), and High School (10–12).'
              },
              {
                icon: Images,
                color: 'text-emerald-700 bg-emerald-50 border-emerald-200',
                title: 'Clear Movement Visuals & Field Formations',
                desc: 'Replace handwritten sketches with 300+ crisp exercise illustrations and clean vector tactical field formations (4-Row, Circle, Semi-Circle, Partner Lines, Relay Lanes).'
              },
              {
                icon: ShieldCheck,
                color: 'text-indigo-700 bg-indigo-50 border-indigo-200',
                title: 'Built-In 3-Tier Differentiation & Inclusive PE',
                desc: 'Every generated lesson includes Emerging, Proficient, and Advanced skill cues alongside low-impact inclusive adaptations so every student thrives safely.'
              },
              {
                icon: FileText,
                color: 'text-amber-700 bg-amber-50 border-amber-200',
                title: 'Live Inline Editing & Print-Ready A4 Exports',
                desc: 'Customize any cell directly on the A4 sheet—school name, teacher signature, drill reps, or safety reminders—and export clean Microsoft Word (.doc) or PDF in one click.'
              }
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-xl border border-slate-200/90 bg-slate-50/50 p-4 flex items-start gap-3.5"
                >
                  <div className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${item.color}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="space-y-1 min-w-0">
                    <h4 className="text-sm font-bold text-slate-900">{item.title}</h4>
                    <p className="text-xs text-slate-600 leading-relaxed">{item.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* 3-INTL. Complete 8-Module Interactive Tour */}
        <section
          id="intl-pe-modules"
          className="rounded-2xl bg-white border border-slate-200 shadow-xs p-5 sm:p-6 space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-700">
                Complete Workspace Architecture
              </span>
              <h3 className="text-lg font-extrabold text-slate-900 mt-0.5">
                Explore All 8 Interactive Physical Education Modules
              </h3>
            </div>
            <span className="text-xs text-slate-500">Click any module to open immediately</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              {
                tab: 'tab-scan',
                badge: 'Tab 1',
                title: 'Visual & Textbook Scanner',
                desc: 'Crop clean movement cards from PDFs or photos and organize them into your lesson visual bank.'
              },
              {
                tab: 'tab-img-library',
                badge: 'Tab 2',
                title: 'Movement Visuals Bank',
                desc: `Browse ${imageCountLabel} categorized exercise illustrations across warm-ups, skills, and active games.`
              },
              {
                tab: 'tab-extract',
                badge: 'Tab 3',
                title: 'Master Sample Templates',
                desc: 'Inspect and customize the 4-column PE lesson blueprint used to auto-generate weekly plans.'
              },
              {
                tab: 'tab-library',
                badge: 'Tab 4',
                title: 'Drills & Games Scenarios',
                desc: 'Ready-to-use warm-ups, skill progressions, relay games, and breathing cool-downs.'
              },
              {
                tab: 'tab-generator',
                badge: 'Tab 5',
                title: 'AI Lesson Planner',
                desc: 'Select Grade 1–5 & Week 1–35 to generate and edit complete 4-phase PE lessons live.'
              },
              {
                tab: 'tab-export',
                badge: 'Tab 6',
                title: 'A4 Preview, Word & PDF',
                desc: 'Review the print-ready A4 sheet, edit inline, print to PDF, or export Microsoft Word.'
              },
              {
                tab: 'tab-template-lab',
                badge: 'Tab 7',
                title: 'Custom Template Lab',
                desc: 'Configure custom column structures, institutional headers, and grading rubrics.'
              },
              {
                tab: 'tab-feedback',
                badge: 'Tab 8',
                title: 'Global PE Community Feedback',
                desc: 'Share suggestions, request sports units, or connect directly with the creator.'
              }
            ].map((mod) => (
              <button
                key={mod.tab}
                type="button"
                onClick={() => onNavigateTab(mod.tab)}
                className="text-left rounded-xl border border-slate-200 bg-slate-50/60 hover:bg-blue-50/60 hover:border-blue-300 p-4 flex flex-col justify-between gap-2.5 transition cursor-pointer group"
              >
                <div className="space-y-1.5">
                  <span className="inline-block text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-600 group-hover:text-blue-700 group-hover:border-blue-200">
                    {mod.badge}
                  </span>
                  <h4 className="text-sm font-bold text-slate-900 group-hover:text-blue-800">
                    {mod.title}
                  </h4>
                  <p className="text-xs text-slate-600 leading-relaxed">{mod.desc}</p>
                </div>
                <span className="text-xs font-bold text-blue-700 inline-flex items-center gap-1">
                  Open Module <ChevronRight className="w-3.5 h-3.5" />
                </span>
              </button>
            ))}
          </div>
        </section>

        {/* 4-INTL. Clean International Studio Footer */}
        <footer className="bg-slate-100 border border-slate-200 rounded-2xl px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-600">
          <div className="flex items-center gap-2">
            <School className="w-4 h-4 text-blue-600 shrink-0" />
            <span>
              <strong className="text-slate-900">PE SmartPlan 2.0 International</strong> — Digital Physical Education Lesson Planning, Tactical Diagrams &amp; AI Media Studio
            </span>
          </div>
          <span className="text-[11px] text-slate-500 sm:text-right whitespace-nowrap">
            Grades 1–12 · Offline &amp; Word Ready
          </span>
        </footer>
        </>
      )}

      {!isEn && (
      <>
      {/* 1L. Heartfelt Open Letter from Author (@HL PE SmartPlan 2.0) */}
      <AuthorOpenLetterCard
        variant="intro"
        onOpenFeedback={() => onNavigateTab('tab-feedback')}
      />

      {/* 1U. Integrated Detailed User Guide (9-page PDF + Updated 2.0 Features) */}
      <DetailedUserGuideSection
        imageCountLabel={imageCountLabel}
        onNavigateTab={onNavigateTab}
        onOpenAuth={onOpenAuth}
        onOpenSettings={onOpenSettings}
        onOpenImport={onOpenImport}
        onOpenWeeklyLibrary={onOpenWeeklyLibrary}
        onOpenOerPlatformSearch={onOpenOerPlatformSearch}
        onOpenFormationStudio={onOpenFormationStudio}
        onOpenFormationLibrary={onOpenFormationLibrary}
        onOpenHocLieuGdtc={onOpenHocLieuGdtc}
        onOpenGoogleDrive={onOpenGoogleDrive}
        onOpenBackupRestore={onOpenBackupRestore}
        onOpenRelaxLounge={onOpenRelaxLounge}
        onOpenPpctManager={onOpenPpctManager}
      />

      {/* 1V. Official Introduction & Paid Pro Feature Video Showcase */}
      <section
        id="intro-video-showcase"
        className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden"
      >
        <div className="px-5 py-4 bg-gradient-to-r from-slate-900 via-blue-950 to-indigo-950 text-white space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${
                  activeIntroVideo === 'paid_pro'
                    ? 'bg-amber-500/20 border-amber-400/40 text-amber-300'
                    : 'bg-sky-500/20 border-sky-400/30 text-sky-300'
                }`}
              >
                {activeIntroVideo === 'paid_pro' ? (
                  <Sparkles className="w-5 h-5" />
                ) : (
                  <Film className="w-5 h-5" />
                )}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm sm:text-base font-extrabold text-white leading-snug">
                    {activeIntroVideo === 'paid_pro'
                      ? 'Tính Năng Phiên Bản Trả Phí (Pro): Tạo Ảnh Học Liệu GDTC Chất Lượng Cao (1K/2K) & Kịch Bản Video AI'
                      : 'Video Giới Thiệu Ứng Dụng PE SmartPlan 2.0'}
                  </h3>
                  {activeIntroVideo === 'paid_pro' && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-400 text-slate-950 text-[10px] font-black uppercase tracking-wider">
                      Phiên bản Trả phí · Pro
                    </span>
                  )}
                </div>
                <p className="text-[11.5px] text-blue-200/90 mt-0.5">
                  {activeIntroVideo === 'paid_pro'
                    ? 'Video thực tế tính năng Pro: AI phân tích ảnh SGK sang sơ đồ chuẩn GDTC, tái tạo ảnh sân tập sắc nét 1K/2K, sinh kịch bản video thị phạm và chèn thẳng vào giáo án.'
                    : `Xem tổng quan trực quan quy trình soạn giáo án GDTC chuẩn GDPT 2018, kho ${imageCountLabel} hình ảnh SGK & Studio sơ đồ đội hình`}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                const video = introVideoRef.current;
                if (!video) return;
                if (video.paused) {
                  video.play().catch(() => {});
                } else {
                  video.pause();
                }
              }}
              className="px-3.5 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/20 text-xs font-bold flex items-center gap-1.5 transition shrink-0 cursor-pointer"
            >
              <PlayCircle className="w-4 h-4 text-emerald-300" />
              <span>Phát / Tạm dừng</span>
            </button>
          </div>

          {/* 2-Video Selector Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={() => setActiveIntroVideo('overview')}
              className={`text-left px-3.5 py-2.5 rounded-xl border transition flex items-center gap-2.5 cursor-pointer ${
                activeIntroVideo === 'overview'
                  ? 'bg-white/15 border-sky-300/70 text-white shadow-sm'
                  : 'bg-white/5 border-white/10 text-blue-100/80 hover:bg-white/10'
              }`}
            >
              <Film className="w-4 h-4 text-sky-300 shrink-0" />
              <div className="min-w-0">
                <div className="text-xs font-extrabold truncate">
                  1. Giới Thiệu Tổng Quan PE SmartPlan 2.0
                </div>
                <div className="text-[10.5px] text-blue-200/80 truncate">
                  Quy trình soạn giáo án đa khối, kho ảnh SGK &amp; xuất Word
                </div>
              </div>
            </button>
            <button
              type="button"
              onClick={() => setActiveIntroVideo('paid_pro')}
              className={`text-left px-3.5 py-2.5 rounded-xl border transition flex items-center gap-2.5 cursor-pointer ${
                activeIntroVideo === 'paid_pro'
                  ? 'bg-amber-400/20 border-amber-300 text-white shadow-sm'
                  : 'bg-amber-500/10 border-amber-400/30 text-amber-100 hover:bg-amber-500/20'
              }`}
            >
              <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-xs font-extrabold truncate">
                    2. Tạo Ảnh Học Liệu Chất Lượng Cao (1K/2K)
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 text-[9.5px] font-black uppercase">
                    Bản Trả Phí
                  </span>
                </div>
                <div className="text-[10.5px] text-amber-100/85 truncate">
                  Ảnh minh họa sân tập thực tế HD, kịch bản video &amp; chèn thẳng giáo án
                </div>
              </div>
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-6 bg-slate-950/95 flex flex-col items-center gap-3.5">
          <div className="w-full max-w-4xl rounded-xl overflow-hidden shadow-2xl border border-slate-700/80 bg-black">
            <video
              key={activeIntroVideo}
              ref={introVideoRef}
              src={
                activeIntroVideo === 'paid_pro'
                  ? '/assets/aistudio/TAO_ANH_CLC_2b3acd23.mp4'
                  : '/assets/aistudio/smartplan_gdtc_pro_gioi_thieu_15413708.mp4'
              }
              controls
              controlsList="nodownload noremoteplayback"
              disablePictureInPicture
              draggable={false}
              onContextMenu={(e) => e.preventDefault()}
              playsInline
              preload="metadata"
              className="w-full aspect-video object-contain bg-black block select-none"
            >
              Trình duyệt của thầy cô chưa hỗ trợ phát trực tiếp video MP4.
            </video>
          </div>

          {activeIntroVideo === 'paid_pro' && (
            <div className="w-full max-w-4xl rounded-xl bg-amber-500/10 border border-amber-400/35 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-amber-50">
              <div className="space-y-0.5 min-w-0 flex-1">
                <div className="text-xs font-extrabold text-amber-300 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>Đây là một tính năng của Phiên bản Trả phí (Pro) trên PE SmartPlan 2.0</span>
                </div>
                <p className="text-[11.5px] text-slate-200 leading-relaxed">
                  Tái tạo ảnh sân tập GDTC sắc nét bản gốc 1K/2K chuẩn từng vạch kẻ (CB, XP, Đích), tự sinh kịch bản video thị phạm chi tiết, tải ảnh gốc không mờ và chèn trực tiếp vào giáo án Word.
                </p>
              </div>
              {onOpenHocLieuGdtc && (
                <button
                  type="button"
                  onClick={onOpenHocLieuGdtc}
                  className="px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 shadow-sm transition shrink-0 cursor-pointer"
                >
                  <Wand2 className="w-3.5 h-3.5" />
                  <span>Mở Học Liệu GDTC Pro</span>
                </button>
              )}
            </div>
          )}
        </div>
      </section>

      {/* 1A. Core GDPT 2018 Pedagogical Value & Differentiators */}
      <section className="bg-gradient-to-br from-emerald-50/80 via-white to-sky-50/80 rounded-2xl border border-emerald-200/80 p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1 max-w-3xl">
            <span className="inline-flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-100/90 px-2.5 py-0.5 rounded-md">
              <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
              Giá Trị Cốt Lõi Theo Tinh Thần GDPT 2018 · Dạy Học GDTC Phát Triển Năng Lực
            </span>
            <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
              Vì Sao Giáo Án Của PE SmartPlan Có Giá Trị Sử Dụng Thực Sự Thay Vì Lặp Lại Một Mẫu Mặc Định?
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Trong GDPT 2018, học động tác mới hay ôn động tác cũ không phải mục đích cuối cùng mà là <strong>phương tiện</strong> để học sinh tự trải nghiệm, nhận biết cơ thể, hình thành kỹ năng vận động và bộc lộ phẩm chất. PE SmartPlan tự động phân tích điều đó vào thẳng từng tiết dạy, đồng thời để giáo viên toàn quyền điều chỉnh khi cần bổ sung.
            </p>
          </div>
          {isGuest && (
            <button
              type="button"
              onClick={() => (onOpenAuthMode ? onOpenAuthMode('register') : onOpenAuth?.())}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition shrink-0"
            >
              <UserPlus className="w-4 h-4" />
              <span>Dùng Miễn Phí Trọn 1 Học Kỳ (Không Mật Khẩu)</span>
            </button>
          )}
        </div>

        {/* Contrast Strip: Generic Template vs GDPT 2018 Competency-Driven PE SmartPlan */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <div className="rounded-xl bg-rose-50/60 border border-rose-200/80 p-3.5 space-y-1.5">
            <div className="font-extrabold text-rose-800 text-[11.5px] uppercase tracking-wide">
              Giáo án lặp mẫu thông thường
            </div>
            <ul className="space-y-1 text-slate-700 text-[11.5px] leading-relaxed">
              <li>• Tuần nào cũng lặp lại một khung chữ chung, chỉ thay tên bài học.</li>
              <li>• Dồn hết cả bài nhiều tiết vào một tiết; cột Giáo viên dài dòng chi tiết máy móc, chồng chéo với cột Học sinh.</li>
              <li>• Chưa chỉ rõ học sinh học được năng lực gì từ động tác đó và chưa phân hóa theo từng đối tượng học sinh.</li>
            </ul>
          </div>
          <div className="rounded-xl bg-emerald-50/80 border border-emerald-300/80 p-3.5 space-y-1.5">
            <div className="font-extrabold text-emerald-900 text-[11.5px] uppercase tracking-wide">
              PE SmartPlan · Tự động phân tích theo tinh thần GDPT 2018
            </div>
            <ul className="space-y-1 text-slate-800 text-[11.5px] leading-relaxed">
              <li>• <strong>Tự phân tích từng động tác, trò chơi &amp; bài tập thể lực:</strong> làm rõ học sinh biết tự điều chỉnh tư thế ra sao, rèn kỹ năng – phẩm chất gì.</li>
              <li>• <strong>Thấm nhuần trọn vẹn Chiến lược 6C trong GDTC tiểu học:</strong> Tự tin (Confidence) · Đóng góp (Contribution) · Khen ngợi/Công nhận (Celebration) · Lựa chọn (Choice) · Rõ ràng/Súc tích (Clear/Concise) · Gắn kết (Connection).</li>
              <li>• <strong>Phân hóa rõ 3 mức độ (CHT – HT – HTT)</strong> &amp; chia tiết học mới – ôn tập – củng cố tiến triển đồng bộ cả 5 khối, chỉ chèn tích hợp ở tiết thực sự có địa chỉ.</li>
            </ul>
          </div>
        </div>

        {/* Dedicated 6C Strategy in Primary PE Matrix */}
        <div className="bg-white rounded-2xl border border-blue-200/80 p-4 sm:p-5 space-y-3 shadow-2xs">
          <div className="space-y-1">
            <h4 className="text-sm sm:text-base font-extrabold text-slate-900">
              Chiến Lược 6C Trong Giáo Dục Thể Chất Tiểu Học (GDPT 2018) Được Lồng Ghép Vào Từng Tiết Dạy
            </h4>
            <p className="text-xs text-slate-600 leading-relaxed">
              Nhóm kỹ thuật dạy học tích cực lấy học sinh làm trung tâm giúp tăng cường sự hứng thú, tính chủ động và tối đa hóa thời lượng vận động của học sinh tiểu học:
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
            {[
              {
                c: '1. Confidence · Tự tin',
                desc: 'Chuyển tâm thế "em không thể" thành "em có thể"; hỏi "Em đã làm bằng cách nào?", khuyến khích thử sức không sợ sai và mạnh dạn điều hành trò chơi.'
              },
              {
                c: '2. Contribution · Đóng góp',
                desc: 'Không để bất kì học sinh nào ở ngoài cuộc: xếp xen kẽ hỗ trợ nhau, giao việc chung (tổ trưởng, xếp dụng cụ, trọng tài, quản trò) và đóng góp ý kiến.'
              },
              {
                c: '3. Celebration · Khen ngợi / Công nhận',
                desc: 'Khen ngợi có chủ đích (đập tay "Tốt lắm", "Rất giỏi") từng tiến bộ so với chính mình; phân tích vì sao đội thắng và động viên đội chưa thắng.'
              },
              {
                c: '4. Choice · Lựa chọn',
                desc: 'Trao quyền chọn mức thử thách (CHT – HT – HTT), cách vượt chướng ngại vật, chiến thuật đội và tự chọn thời gian – địa điểm tập ngoài giờ.'
              },
              {
                c: '5. Clear / Concise · Rõ ràng / Súc tích',
                desc: 'Nguyên tắc vàng <20% GV hướng dẫn / >80% HS vận động: để HS tự quan sát tranh thử làm trước rồi khái quát ngắn gọn, giải thích luật gắn với chơi thử.'
              },
              {
                c: '6. Connection · Gắn kết',
                desc: 'Khẩu lệnh "hô – ứng" đầu tiết, hỏi thăm sức khỏe gần gũi, GV cùng tham gia chơi/cổ vũ theo nhịp và gắn vận động với đời sống hằng ngày.'
              }
            ].map((item) => (
              <div
                key={item.c}
                className="rounded-xl bg-blue-50/60 border border-blue-200/70 p-3 space-y-1"
              >
                <div className="font-extrabold text-blue-900 text-xs">{item.c}</div>
                <p className="text-slate-700 leading-relaxed text-[11.5px]">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Official VNIES - Nike 6C Handbook & 40-Game Library */}
        <Vnies6CHandbookPanel />

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5 text-xs">
          <div className="bg-white rounded-xl border border-emerald-200/80 p-4 space-y-2 shadow-2xs">
            <div className="w-9 h-9 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <Sparkles className="w-5 h-5" />
            </div>
            <h4 className="font-extrabold text-slate-900 leading-snug">
              Tự động phân tích năng lực &amp; phẩm chất riêng từng động tác
            </h4>
            <p className="text-slate-600 leading-relaxed text-[11.5px]">
              Nhận diện chuyên sâu <strong>16 nhóm động tác, 6 nhóm trò chơi, 4 nhóm thể lực</strong> và 3 bậc lứa tuổi (Lớp 1 / 2–3 / 4–5): chỉ rõ trọng tâm điều chỉnh cơ thể, lỗi sai đặc trưng, kỹ năng – phẩm chất và cách vận dụng vào thực tế.
            </p>
          </div>

          <div className="bg-white rounded-xl border border-blue-200/80 p-4 space-y-2 shadow-2xs">
            <div className="w-9 h-9 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
            <h4 className="font-extrabold text-slate-900 leading-snug">
              Tách bạch 3 cột chuẩn CV 5512 &amp; Phân hóa rõ CHT – HT – HTT
            </h4>
            <p className="text-slate-600 leading-relaxed text-[11.5px]">
              Cột Nội dung cô đọng; cột Giáo viên chỉ nêu kỹ thuật hướng dẫn ngắn gọn (Clear/Concise), trao quyền lựa chọn (Choice) và cổ vũ tiến bộ (Celebration); cột Học sinh thể hiện rõ trải nghiệm tự tin, đóng góp và <strong>phân hóa 3 mức độ theo TT27</strong>.
            </p>
          </div>

          <div className="bg-white rounded-xl border border-indigo-200/80 p-4 space-y-2 shadow-2xs">
            <div className="w-9 h-9 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center">
              <Layers className="w-5 h-5" />
            </div>
            <h4 className="font-extrabold text-slate-900 leading-snug">
              Chia tiết SGV/PPCT đồng bộ cả 5 khối &amp; Tích hợp trung thực
            </h4>
            <p className="text-slate-600 leading-relaxed text-[11.5px]">
              Chia bài nhiều tiết chuẩn xác (1–2 động tác mới + ôn tập mỗi tiết), bổ sung phát triển thể lực theo tuần, tiến triển 3 mức cho tiết ôn củng cố; <strong>chỉ chèn tích hợp (KNS, NLS, BVMT, QPAN, ATGT...) khi tiết học thực sự có địa chỉ</strong>.
            </p>
          </div>

          <div className="bg-white rounded-xl border border-amber-200/80 p-4 space-y-2 shadow-2xs">
            <div className="w-9 h-9 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center">
              <Shapes className="w-5 h-5" />
            </div>
            <h4 className="font-extrabold text-slate-900 leading-snug">
              Hệ sinh thái trực quan {imageCountLabel} ảnh SGK, Studio sơ đồ &amp; Tùy chỉnh tự do
            </h4>
            <p className="text-slate-600 leading-relaxed text-[11.5px]">
              Sẵn kho <strong>{imageCountLabel} hình ảnh SGK (Khối 1–5)</strong>, <strong>Studio vẽ sơ đồ đội hình Pro</strong> (nối nét liền/đứt, xoay góc, Mirror, lưới ô), <strong>Studio Ảnh AI</strong>, kết nối Google Docs/Drive và cho phép giáo viên chỉnh sửa bổ sung mọi ô theo thực tế lớp học.
            </p>
          </div>
        </div>
      </section>

      {/* 1B. Interactive 10-Slide Storytelling Deck */}
      <IntroSlideDeck onNavigateTab={onNavigateTab} onOpenAuth={onOpenAuth} liveStats={liveStats} />

      {/* 2. Problems Solved Section */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-blue-600" />
              <span>1. Ứng Dụng Giải Quyết Những Vấn Đề Gì Của Giáo Viên?</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Bốn nút thắt lớn nhất trong công tác soạn Kế hoạch bài dạy GDTC hàng tuần được xử lý tự động ngay trên một màn hình
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {solvedProblems.map((item, idx) => {
            const Icon = item.icon;
            return (
              <div
                key={idx}
                className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-2xs space-y-2.5 hover:border-blue-300 transition"
              >
                <div className="flex items-start gap-3">
                  <div className={`p-2.5 rounded-xl border shrink-0 ${item.color}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-xs sm:text-sm font-bold text-slate-900 leading-snug">
                      {item.title}
                    </h4>
                  </div>
                </div>
                <div className="space-y-1.5 text-xs leading-relaxed pl-1">
                  <p className="text-slate-600">
                    <strong className="text-rose-700">Thực trạng:</strong> {item.problem}
                  </p>
                  <p className="text-slate-800">
                    <strong className="text-emerald-700">Giải pháp:</strong> {item.solution}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 2B. 2-Stage Community Roadmap: Full Free 1 Semester + Voluntary Support */}
      <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
              <h3 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-emerald-600" />
                <span>Chính Sách Trải Nghiệm Miễn Phí (120 Ngày Trực Tuyến · Không Cần Mật Khẩu) &amp; Bản Quyền</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Trải nghiệm soạn trực tuyến 120 ngày; khi Quản trị viên mở trải nghiệm miễn phí được tạo &amp; tải tối đa 4 tuần (tải trực tiếp trong Thư viện 35 tuần tuân theo cấu hình mở của Quản trị viên) · Bảo toàn 100% dữ liệu giáo án đã soạn.
              </p>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => setShowFeaturePlans((v) => !v)}
                className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-blue-50 text-slate-800 hover:text-blue-800 border border-slate-200 hover:border-blue-300 text-xs font-bold flex items-center gap-1.5 transition"
              >
                <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                <span>{showFeaturePlans ? 'Ẩn đối chiếu quyền lợi' : 'Xem đối chiếu quyền lợi'}</span>
                {showFeaturePlans ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </button>
              <button
                type="button"
                onClick={() => (onOpenAuthMode ? onOpenAuthMode('register') : onOpenAuth?.())}
                className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-2xs transition"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>{isGuest ? 'Vào Dùng Miễn Phí 1 Học Kỳ' : 'Tài Khoản & Kích Hoạt'}</span>
              </button>
              {isGuest && (
                <button
                  type="button"
                  onClick={() => (onOpenAuthMode ? onOpenAuthMode('login') : onOpenAuth?.())}
                  className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-2xs transition"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Đăng nhập 1 chạm</span>
                </button>
              )}
            </div>
          </div>

          {showFeaturePlans && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs pt-1">
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2">
                <div className="font-bold text-slate-800 flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-slate-200 text-slate-700 text-[10.5px] uppercase">Miễn phí</span>
                  <span>Tài khoản trải nghiệm miễn phí</span>
                </div>
                <ul className="space-y-1.5 text-slate-600">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-slate-500 shrink-0 mt-0.5" />
                    <span>Soạn, chỉnh sửa trực tuyến 120 ngày; duyệt Thư viện {imageCountLabel} ảnh SGK (Tab 2) &amp; 85 bài SGV (Tab 4).</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-slate-500 shrink-0 mt-0.5" />
                    <span>Khi Quản trị viên bật chế độ trải nghiệm miễn phí: được tạo và tải về tối đa <strong>4 tuần</strong> (tự động đếm số tuần còn lại).</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-slate-500 shrink-0 mt-0.5" />
                    <span>Tải Word trực tiếp trong <strong>Thư Viện 35 Tuần</strong> mặc định khóa cho tới khi Quản trị viên cho phép mở và tuân thủ hạn mức miễn phí.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-slate-500 shrink-0 mt-0.5" />
                    <span>Luôn bảo toàn 100% giáo án cũ đã tạo &amp; cho phép sao lưu cục bộ ra file .JSON bất cứ lúc nào.</span>
                  </li>
                </ul>
              </div>

              <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 p-4 space-y-2">
                <div className="font-bold text-emerald-950 flex items-center gap-2 flex-wrap">
                  <span className="px-2 py-0.5 rounded bg-emerald-600 text-white text-[10.5px] uppercase">Bản quyền</span>
                  <span>Tài khoản đã kích hoạt trọn bộ</span>
                </div>
                <ul className="space-y-1.5 text-emerald-900">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                    <span><strong>Không giới hạn lượt tạo &amp; tải</strong> Word (.DOCX/.DOC), In PDF A4, Bộ Học kỳ I/II &amp; Cả năm, tải nhanh trong Thư viện 35 tuần.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                    <span><strong>Thư viện {imageCountLabel} ảnh SGK (Khối 1–5)</strong>, quét bóc tách SGK (Tab 1), xử lý ảnh hàng loạt &amp; <strong>Studio Sơ Đồ Pro</strong>.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                    <span>Chỉnh sửa mẫu 4 cột (Tab 3), <strong>Thử Mẫu Riêng THCS/THPT (Tab 7)</strong>, chốt lịch sử &amp; <strong>kết nối Google Docs / Drive</strong>.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                    <span>Liên hệ kích hoạt: <strong>quantri@smartplan.pro.vn</strong> · SĐT/Zalo <strong>0915900112</strong>.</span>
                  </li>
                </ul>
              </div>
            </div>
          )}
        </section>

      {/* 3. Core Features Grid */}
      <section className="space-y-3">
        <div>
          <h3 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
            <Users className="w-4 h-4 text-indigo-600" />
            <span>2. Hệ Thống Các Tính Năng Chính</span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Nhấn vào nút mở nhanh trên từng thẻ để chuyển trực tiếp đến tính năng tương ứng
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {coreFeatures.map((feat, idx) => {
            const Icon = feat.icon;
            return (
              <div
                key={idx}
                className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs flex flex-col justify-between gap-3 hover:border-indigo-300 hover:shadow-xs transition"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10.5px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200 inline-flex items-center gap-1">
                      <span>{feat.badge}</span>
                      {isGuest && (feat as any).memberOnly && (
                        <Lock className="w-3 h-3 text-amber-600" />
                      )}
                    </span>
                    <Icon className="w-4 h-4 text-blue-600" />
                  </div>
                  <h4 className="text-xs font-bold text-slate-900 leading-snug">
                    {feat.title}
                  </h4>
                  <p className="text-[11.5px] text-slate-600 leading-relaxed">
                    {feat.desc}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={feat.onClick}
                  className="w-full py-1.5 px-3 rounded-xl bg-slate-50 hover:bg-blue-50 text-blue-700 border border-slate-200 hover:border-blue-300 text-[11.5px] font-semibold flex items-center justify-between transition"
                >
                  <span>{feat.actionLabel}</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. Step-by-Step User Guide */}
      <section id="intro-guide-steps" className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 sm:p-5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
              <FileText className="w-4 h-4 text-emerald-600" />
              <span>3. Hướng Dẫn Sử Dụng Nhanh Theo 5 Bước Chuẩn</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Chọn từng bước bên trái để xem chi tiết thao tác và chuyển ngay tới màn hình thực hiện
            </p>
          </div>
          <span className="text-[11px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 px-2.5 py-1 rounded-lg">
            Quy trình khép kín · Sẵn sàng in A4
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* Left Step Selector */}
          <div className="lg:col-span-5 border-b lg:border-b-0 lg:border-r border-slate-200 divide-y divide-slate-100">
            {guideSteps.map((g, idx) => {
              const isSelected = activeGuideStep === idx;
              return (
                <button
                  key={g.step}
                  type="button"
                  onClick={() => setActiveGuideStep(idx)}
                  className={`w-full text-left p-4 transition flex items-start gap-3 ${
                    isSelected ? 'bg-blue-50/80' : 'bg-white hover:bg-slate-50'
                  }`}
                >
                  <span
                    className={`w-7 h-7 rounded-lg text-xs font-extrabold flex items-center justify-center shrink-0 tabular-nums ${
                      isSelected
                        ? 'bg-blue-600 text-white shadow-2xs'
                        : 'bg-slate-100 text-slate-700 border border-slate-200'
                    }`}
                  >
                    {g.step}
                  </span>
                  <div className="min-w-0">
                    <div className={`text-xs font-bold leading-snug ${isSelected ? 'text-blue-900' : 'text-slate-900'}`}>
                      {g.title}
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">
                      {g.summary}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right Step Details */}
          <div className="lg:col-span-7 p-5 sm:p-6 flex flex-col justify-between gap-5 bg-white">
            {(() => {
              const current = guideSteps[activeGuideStep] || guideSteps[0];
              return (
                <>
                  <div className="space-y-4">
                    <div className="flex items-center gap-2">
                      <span className="bg-blue-600 text-white text-[11px] font-bold px-2.5 py-0.5 rounded-md tabular-nums">
                        Bước {current.step} / {guideSteps.length}
                      </span>
                      <span className="text-xs font-semibold text-slate-500">
                        {current.summary}
                      </span>
                    </div>

                    <h4 className="text-base font-extrabold text-slate-900">
                      {current.title}
                    </h4>

                    <ul className="space-y-2.5">
                      {current.details.map((line, i) => (
                        <li
                          key={i}
                          className="flex items-start gap-2.5 text-xs sm:text-[13px] text-slate-700 leading-relaxed bg-slate-50/80 border border-slate-200/80 rounded-xl p-3"
                        >
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                          <span>{line}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={activeGuideStep === 0}
                        onClick={() => setActiveGuideStep((s) => Math.max(0, s - 1))}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-40 transition"
                      >
                        Bước trước
                      </button>
                      <button
                        type="button"
                        disabled={activeGuideStep === guideSteps.length - 1}
                        onClick={() => setActiveGuideStep((s) => Math.min(guideSteps.length - 1, s + 1))}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40 transition"
                      >
                        Bước tiếp theo
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={current.onCta}
                      className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-2xs transition"
                    >
                      <span>{current.ctaLabel}</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      </section>

      {/* 4A. Curriculum Hub & Direct Semester / Integrated Yearly Lesson Plan Download (SEO & School Portal Discovery) */}
      <section
        id="intro-curriculum-hub"
        aria-label="Danh mục giáo án GDTC Tiểu học Kết nối tri thức lớp 1 đến lớp 5"
        className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 sm:p-6 space-y-5"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-blue-700 bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-full">
              <Globe className="w-3.5 h-3.5" />
              Kho Học Liệu &amp; Giáo Án GDTC Tiểu Học (Kết Nối Tri Thức Với Cuộc Sống)
            </span>
            <h3 className="text-base sm:text-lg font-extrabold text-slate-900">
              Tải Trọn Bộ Giáo Án Từng Khối Theo Học Kỳ &amp; Giáo Án Tích Hợp Năm Học
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed max-w-3xl">
              Đầy đủ Kế hoạch dạy học 35 tuần (70 tiết/khối), Sách giáo khoa GDTC Tiểu học, hình ảnh động tác bài thể dục lớp 1–5 và tích hợp KNS, BVMT, QCN, ATGT, Năng lực số chuẩn GDPT 2018.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              const origin = typeof window !== 'undefined' ? window.location.origin : '';
              const shareText = [
                'PE SmartPlan 2.0 – Giải Pháp Thiết Kế Giáo Án GDTC Tiểu Học Lớp 1–5 Chuẩn Tinh Thần GDPT 2018 (KNTT)',
                '• Tự động phân tích phẩm chất – năng lực cụ thể theo từng động tác, trò chơi & bài tập thể lực (không lặp lại một mẫu mặc định)',
                '• Lấy học sinh làm trung tâm (6C), phân hóa rõ 3 mức độ (CHT – HT – HTT), chia tiết PPCT/SGV cả 5 khối & tích hợp đúng địa chỉ',
                `• Kho ${imageCountLabel} hình ảnh SGK GDTC, Studio vẽ sơ đồ đội hình, Thư viện 35 tuần & tải trọn bộ giáo án HK I, HK II, Cả năm (.DOCX / .ZIP)`,
                `• Truy cập miễn phí & hỗ trợ chạy Offline: ${origin}/?tab=intro`
              ].join('\n');
              navigator.clipboard?.writeText(shareText).then(() => {
                setCopiedShareBlock(true);
                showToast?.('Đã sao chép nội dung giới thiệu & đường dẫn chuẩn để đăng lên Cổng thông tin trường / nhóm giáo viên!');
                setTimeout(() => setCopiedShareBlock(false), 3000);
              });
            }}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-black text-white text-xs font-bold shadow-2xs transition shrink-0"
          >
            {copiedShareBlock ? (
              <>
                <Check className="w-4 h-4 text-emerald-400" />
                <span>Đã chép bài giới thiệu</span>
              </>
            ) : (
              <>
                <Share2 className="w-4 h-4 text-sky-300" />
                <span>Chép Link Chia Sẻ Lên Cổng Trường / Nhóm GV</span>
              </>
            )}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3">
          {([
            {
              grade: 1 as GradeLevel,
              topics: 'Đội hình đội ngũ · Bài thể dục lớp 1 · Tư thế & KNVĐ cơ bản · Thể thao tự chọn (Bóng rổ / Aerobic)'
            },
            {
              grade: 2 as GradeLevel,
              topics: 'Đội hình đội ngũ · Bài thể dục lớp 2 · Tư thế & KNVĐ cơ bản · Trò chơi vận động & Thể thao tự chọn'
            },
            {
              grade: 3 as GradeLevel,
              topics: 'Đội hình đội ngũ · Bài thể dục với hoa/vòng lớp 3 · Tư thế & KNVĐ · Thể thao tự chọn'
            },
            {
              grade: 4 as GradeLevel,
              topics: 'Đội hình đội ngũ · Bài thể dục phát triển chung lớp 4 · Tư thế & KNVĐ · Bóng rổ / Đá cầu'
            },
            {
              grade: 5 as GradeLevel,
              topics: 'Đội hình đội ngũ · Bài thể dục lớp 5 · Tư thế & KNVĐ cơ bản · Thể thao tự chọn & Đánh giá RLTT'
            }
          ]).map((item) => (
            <article
              key={item.grade}
              className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 flex flex-col justify-between gap-3 hover:border-blue-300 hover:bg-blue-50/30 transition"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-extrabold text-sm text-slate-900">
                    Giáo án GDTC Lớp {item.grade}
                  </h4>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-blue-100 text-blue-800">
                    70 tiết
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  {item.topics}
                </p>
              </div>

              <div className="space-y-1.5 pt-2 border-t border-slate-200/80">
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => onOpenSemesterBundle?.(item.grade, 'hk1')}
                    className="px-2 py-1.5 rounded-lg bg-white hover:bg-blue-600 hover:text-white border border-slate-200 text-[11px] font-bold text-slate-800 flex items-center justify-center gap-1 transition"
                    title={`Tải trọn bộ giáo án GDTC Lớp ${item.grade} Học kỳ I (Tuần 1–18)`}
                  >
                    <Download className="w-3 h-3" />
                    <span>HK I</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenSemesterBundle?.(item.grade, 'hk2')}
                    className="px-2 py-1.5 rounded-lg bg-white hover:bg-blue-600 hover:text-white border border-slate-200 text-[11px] font-bold text-slate-800 flex items-center justify-center gap-1 transition"
                    title={`Tải trọn bộ giáo án GDTC Lớp ${item.grade} Học kỳ II (Tuần 19–35)`}
                  >
                    <Download className="w-3 h-3" />
                    <span>HK II</span>
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenSemesterBundle?.(item.grade, 'full_year')}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold flex items-center justify-center gap-1.5 transition"
                >
                  <FolderArchive className="w-3.5 h-3.5 text-amber-200" />
                  <span>Tích hợp Cả Năm Học</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenGradeTextbook?.(item.grade)}
                  className="w-full px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10.5px] font-semibold flex items-center justify-center gap-1 transition"
                >
                  <BookOpen className="w-3 h-3 text-blue-600" />
                  <span>SGK &amp; Ảnh động tác Lớp {item.grade}</span>
                </button>
              </div>
            </article>
          ))}
        </div>

        {/* SEO Sitemap & Portal Index strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 text-[11px] text-slate-500">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="font-semibold text-slate-700">Từ khóa học liệu chuẩn:</span>
            <span>Giáo án GDTC Lớp 1–5 Kết nối tri thức</span>
            <span>·</span>
            <span>Kế hoạch dạy học tuần 1–35</span>
            <span>·</span>
            <span>Hình ảnh động tác bài thể dục SGK</span>
            <span>·</span>
            <span>Giáo án tích hợp năm học</span>
          </div>
          <a
            href="/sitemap.xml"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-blue-700 hover:underline font-semibold"
          >
            <Copy className="w-3 h-3" />
            <span>Sitemap XML (Google / Cốc Cốc / Bing)</span>
          </a>
        </div>
      </section>

      {/* 4B. Voluntary Community Support & Charitable Student Fund Card */}
      <DonationSupportCard />

      {/* 5. Footer Author Attribution & Feedback Mailbox */}
      <footer className="bg-slate-100 border border-slate-200 rounded-2xl px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-600">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <School className="w-4 h-4 text-blue-600 shrink-0" />
            <span>
              <strong className="text-slate-900">Bản quyền phát triển:</strong> © 2026 @HL PE SM2.0
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-slate-700">
            <span className="inline-flex items-center gap-1.5">
              <Mail className="w-4 h-4 text-rose-600 shrink-0" />
              <span>
                Hộp thư đóng góp:{' '}
                <a
                  href="mailto:quantri@smartplan.pro.vn"
                  className="font-bold text-blue-700 hover:underline"
                >
                  quantri@smartplan.pro.vn
                </a>
              </span>
            </span>
            <span className="text-slate-300">·</span>
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <Phone className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                Điện thoại / Zalo:{' '}
                <a href="https://zalo.me/0915900112" target="_blank" rel="noopener noreferrer" className="font-bold text-blue-700 hover:underline">
                  0915900112
                </a>
              </span>
            </span>
            <span className="text-slate-300">·</span>
            <span>
              Fanpage:{' '}
              <a
                href="https://www.facebook.com/PESMARTPLAN20"
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold text-blue-700 hover:underline"
              >
                facebook.com/PESMARTPLAN20
              </a>
            </span>
            <span className="text-slate-300">·</span>
            <span>
              Nhóm GV:{' '}
              <a
                href="https://www.facebook.com/groups/1439037848220116"
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold text-indigo-700 hover:underline"
              >
                GV GDTC chuyện đời - chuyện nghề
              </a>
            </span>
          </div>
        </div>
        <span className="text-[11px] text-slate-500 sm:text-right">
          PE SmartPlan 2.0 · Giải pháp tạo Kế hoạch bài dạy thông minh môn Giáo dục Thể chất
        </span>
      </footer>
      </>
      )}

      {isRainyDemoOpen && (
        <Suspense fallback={null}>
          <RealTeacherRainyDemoModal
            isOpen={isRainyDemoOpen}
            onClose={() => setIsRainyDemoOpen(false)}
            showToast={showToast}
          />
        </Suspense>
      )}
    </div>
  );
};
