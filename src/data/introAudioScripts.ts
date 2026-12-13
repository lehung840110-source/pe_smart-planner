export type IntroVoiceMode = 'female' | 'male' | 'dialogue';
export type AudioGuideLang = 'vi' | 'en';

export interface IntroDialogueTurn {
  speaker: 'MinhAnh' | 'QuocBao';
  speakerLabel: string;
  text: string;
}

export type IntroChapterId =
  | 'overview'
  | 'guide_primary'
  | 'guide_thcs'
  | 'guide_thpt'
  | 'quick_guide'
  | 'tips'
  | 'highlights';

export type TabGuideChapterId =
  | 'tab_scan'
  | 'tab_img_library'
  | 'tab_extract'
  | 'tab_library'
  | 'tab_generator'
  | 'tab_export'
  | 'tab_template_lab'
  | 'tab_feedback'
  | 'tab_thcs_studio'
  | 'tab_thpt_studio'
  | 'demo-vuon-tho-teach'
  | 'demo-vuon-tho-teach-qh'
  | 'demo-vuon-tho-teach-qh2'
  | 'demo-vuon-tho-cadence'
  | 'demo-vuon-tho-cadence-qh2';

export type AudioGuideChapterId = IntroChapterId | TabGuideChapterId;

export interface IntroAudioChapter {
  id: IntroChapterId;
  order: number;
  title: string;
  shortTitle: string;
  estimatedDuration: string;
  summary: string;
  monologueText: string;
  dialogueTurns: IntroDialogueTurn[];
}

export interface TabAudioGuideChapter {
  id: TabGuideChapterId;
  tabId: string;
  stepNumber: string;
  title: string;
  shortTitle: string;
  estimatedDuration: string;
  summary: string;
  monologueText: string;
  dialogueTurns: IntroDialogueTurn[];
}

export type AnyAudioGuideChapter = IntroAudioChapter | TabAudioGuideChapter;

export const INTRO_AUDIO_SCRIPT_VERSION = 'v2';

/**
 * Keeps pre-saved v1 static audio clips for Demo lessons intact while
 * serving freshly generated v2 detailed audio scripts for all 3-level guides.
 */
export function getChapterScriptVersion(chapterId: string): string {
  if (chapterId.startsWith('demo-')) {
    return 'v1';
  }
  return INTRO_AUDIO_SCRIPT_VERSION;
}

export const INTRO_VOICE_OPTIONS: Array<{
  id: IntroVoiceMode;
  label: string;
  shortLabel: string;
  persona: string;
  badge: string;
  description: string;
}> = [
  {
    id: 'female',
    label: 'Giọng Nữ (25–30 tuổi)',
    shortLabel: 'Nữ',
    persona: 'Minh Anh',
    badge: 'Trong trẻo · Tự nhiên',
    description: 'Giọng nữ trẻ 26 tuổi, phát âm tiếng Việt rõ ràng, truyền cảm, tốc độ vừa phải dễ nghe.'
  },
  {
    id: 'male',
    label: 'Giọng Nam (25–30 tuổi)',
    shortLabel: 'Nam',
    persona: 'Quốc Bảo',
    badge: 'Trầm ấm · Mạch lạc',
    description: 'Giọng nam trẻ 28 tuổi, trầm ấm, tự tin, nhấn nhá rõ ý theo phong cách hướng dẫn chuyên nghiệp.'
  },
  {
    id: 'dialogue',
    label: 'Đối thoại Nam – Nữ',
    shortLabel: '2 giọng',
    persona: 'Minh Anh & Quốc Bảo',
    badge: 'Podcast 2 giọng',
    description: 'Hai giọng nam và nữ độ tuổi 25–30 trao đổi tự nhiên như chương trình phát thanh hướng dẫn nhanh.'
  }
];

export const INTRO_VOICE_OPTIONS_EN: Array<{
  id: IntroVoiceMode;
  label: string;
  shortLabel: string;
  persona: string;
  badge: string;
  description: string;
}> = [
  {
    id: 'female',
    label: 'Female Voice (Claire)',
    shortLabel: 'Female',
    persona: 'Claire',
    badge: 'Clear · Warm',
    description: 'Warm, articulate female PE educator speaking natural studio English at an easy-to-follow pace.'
  },
  {
    id: 'male',
    label: 'Male Voice (Daniel)',
    shortLabel: 'Male',
    persona: 'Daniel',
    badge: 'Steady · Confident',
    description: 'Confident, calm male PE coach narrating clear step-by-step teaching workflows in English.'
  },
  {
    id: 'dialogue',
    label: 'Dual-Host Podcast',
    shortLabel: '2 Voices',
    persona: 'Claire & Daniel',
    badge: '2-Host Podcast',
    description: 'Two PE educators discuss each feature naturally in an engaging English podcast format.'
  }
];

export function getIntroVoiceOptions(lang: AudioGuideLang = 'vi') {
  return lang === 'en' ? INTRO_VOICE_OPTIONS_EN : INTRO_VOICE_OPTIONS;
}

export const INTRO_AUDIO_CHAPTERS: IntroAudioChapter[] = [
  {
    id: 'overview',
    order: 1,
    title: 'Tổng quan PE SmartPlan 2.0 — Đủ cả 3 cấp Tiểu học · THCS · THPT',
    shortTitle: '1. Tổng quan 3 cấp',
    estimatedDuration: '~75 giây',
    summary: 'Toàn cảnh hệ sinh thái soạn giáo án GDTC 3 cấp học chuẩn GDPT 2018 & CV 5512, cách chuyển phân hệ chỉ với 1 chạm.',
    monologueText:
      'Xin chào quý thầy cô đến với PE SmartPlan hai chấm không, trợ lý thiết kế kế hoạch bài dạy môn Giáo dục Thể chất thông minh do thầy Lê Quốc Hưng, giáo viên Trường Tiểu học và Trung học cơ sở Nghĩa Hiệp xây dựng. Ở phiên bản toàn diện hiện nay, ứng dụng đã hỗ trợ trọn vẹn cả ba cấp học phổ thông theo Chương trình Giáo dục Phổ thông hai nghìn không trăm mười tám: Phân hệ Tiểu học từ lớp một đến lớp năm chuẩn Công văn hai ba bốn lăm, Phân hệ Trung học cơ sở từ lớp sáu đến lớp chín chuẩn Công văn năm năm một hai, và Phân hệ Trung học phổ thông từ lớp mười đến lớp mười hai với năm môn thể thao tự chọn chuyên sâu. Ngay phía trên cùng màn hình và ở đầu thanh menu bên trái luôn có thanh Truy cập nhanh ba cấp học. Thầy cô chỉ cần bấm một chạm để chuyển giữa Tiểu học, Trung học cơ sở hoặc Trung học phổ thông, thậm chí có thể bấm nút Sao chép đường dẫn riêng để gửi trực tiếp phân hệ Trung học cơ sở hoặc Trung học phổ thông cho đồng nghiệp trong tổ chuyên môn. Điểm mạnh nhất của PE SmartPlan là mọi giáo án đều tự động nhảy đúng số tiết phân phối chương trình theo tuần học, đồng bộ ngày tháng thực hiện, cho phép chèn ảnh kỹ thuật, sơ đồ đội hình, sơ đồ sân đấu trực tiếp vào từng hoạt động, xuất tệp Word khổ A bốn sắc nét và tạo bộ Slide bài giảng tương tác trình chiếu trên lớp.',
    dialogueTurns: [
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Minh Anh (Nữ)',
        text: 'Xin chào quý thầy cô và chào Quốc Bảo! Hôm nay tụi mình sẽ hướng dẫn thật chi tiết PE SmartPlan hai chấm không phiên bản đầy đủ cả ba cấp học Tiểu học, Trung học cơ sở và Trung học phổ thông.'
      },
      {
        speaker: 'QuocBao',
        speakerLabel: 'Quốc Bảo (Nam)',
        text: 'Đúng rồi Minh Anh! Rất nhiều thầy cô dạy liên cấp hoặc dạy Trung học cơ sở, Trung học phổ thông trước đây hỏi cách vào nhanh phân hệ của cấp mình. Bây giờ ngay đầu trang và đầu menu bên trái đã có thanh Truy cập nhanh ba cấp học cực kỳ rõ ràng.'
      },
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Minh Anh (Nữ)',
        text: 'Thầy cô dạy Tiểu học chọn nút Tiểu học một đến năm chuẩn Công văn hai ba bốn lăm; dạy cấp hai chọn nút Trung học cơ sở sáu đến chín chuẩn Công văn năm năm một hai; dạy cấp ba chọn nút Trung học phổ thông mười đến mười hai là mở thẳng phòng soạn bài riêng.'
      },
      {
        speaker: 'QuocBao',
        speakerLabel: 'Quốc Bảo (Nam)',
        text: 'Thầy cô còn có thể bấm nút sao chép đường dẫn riêng của phân hệ Trung học cơ sở hay Trung học phổ thông gửi qua Zalo cho tổ chuyên môn, mở lên là vào thẳng đúng cấp học luôn.'
      },
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Minh Anh (Nữ)',
        text: 'Và ở cả ba cấp học đều có đầy đủ tự nhảy tiết phân phối chương trình ba mươi lăm tuần, chèn ảnh minh họa và sơ đồ đội hình, xuất tệp Word chuẩn A bốn và tạo Slide trình chiếu tương tác. Mời thầy cô nghe tiếp từng phân hệ ở các mục bên cạnh nhé!'
      }
    ]
  },
  {
    id: 'guide_primary',
    order: 2,
    title: 'Hướng dẫn chi tiết Phân hệ Tiểu học (Lớp 1–5 · CV 2345)',
    shortTitle: '2. Cấp Tiểu học (1–5)',
    estimatedDuration: '~85 giây',
    summary: 'Quy trình đầy đủ từng bước cho giáo viên Tiểu học: chọn tuần, sinh đồng loạt 3–5 khối, chèn tranh SGK & sơ đồ, xuất Word và Slide.',
    monologueText:
      'Mời quý thầy cô cấp Tiểu học cùng đi qua quy trình soạn giáo án trọn tuần từ lớp một đến lớp năm chỉ trong vài phút. Bước một, thầy cô bấm vào thanh Truy cập nhanh chọn Phân hệ Tiểu học, sau đó nhấn biểu tượng Bánh răng cài đặt ở góc trên cùng để nhập một lần duy nhất tên trường, họ tên giáo viên, tổ chuyên môn, tên hiệu trưởng và tổ trưởng duyệt bài. Thông tin này sẽ tự động điền vào mọi giáo án suốt cả năm học. Bước hai, thầy cô mở Tab năm Sinh Giáo Án Tuần Mới. Tại thanh trên cùng, chọn Tuần học từ tuần một đến tuần ba mươi lăm; ngay lập tức ứng dụng sẽ tự động nhảy chính xác số tiết phân phối chương trình, ngày tháng thực hiện, tên bài sách giáo khoa và địa chỉ tích hợp cho cả năm khối. Thầy cô tick nhanh nhóm ba khối hoặc cả năm khối mình phụ trách rồi bấm nút Sinh đồng loạt. Hệ thống sẽ tạo đủ bảng bốn cột kèm phân hóa ba mức độ đánh giá, giảm tải cho học sinh hòa nhập, tranh kỹ thuật và sơ đồ đội hình chuẩn. Bước ba, nếu muốn cắt thêm ảnh từ sách giáo khoa điện tử, thầy cô mở Tab một Quét sách giáo khoa hoặc Tab hai Thư viện ảnh. Bước bốn, chuyển sang Tab sáu Xem trước và Xuất in: thầy cô có thể bấm thẳng vào từng ô để sửa câu chữ, bấm đổi ảnh kỹ thuật hoặc mở Studio tự vẽ sơ đồ đội hình, kiểm tra bảng Kế hoạch tuần bảy cột, rồi bấm Lưu vào Thư viện ba mươi lăm tuần. Cuối cùng, bấm Xuất tệp Word khổ A bốn nộp ký duyệt, hoặc bấm Tạo Slide tương tác Pê Pê Tê Ích để trình chiếu trực quan bảy mươi lăm phần trăm kênh hình cho học sinh khi dạy trời mưa trong lớp học.',
    dialogueTurns: [
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Minh Anh (Nữ)',
        text: 'Bây giờ tụi mình hướng dẫn chi tiết cho quý thầy cô cấp Tiểu học từ lớp một đến lớp năm nhé Quốc Bảo! Mới vào lần đầu thầy cô nên làm gì trước tiên?'
      },
      {
        speaker: 'QuocBao',
        speakerLabel: 'Quốc Bảo (Nam)',
        text: 'Bước một rất đơn giản: thầy cô bấm nút Cài đặt trường học ở góc trên để điền sẵn tên trường, tên thầy cô và tên người ký duyệt một lần duy nhất. Từ đó về sau không cần gõ lại nữa.'
      },
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Minh Anh (Nữ)',
        text: 'Sang bước hai, thầy cô vào Tab năm Sinh Giáo Án Tuần Mới, chọn Tuần học cần dạy. Ứng dụng tự nhảy đúng tiết phân phối chương trình, ngày tháng thực hiện và tên bài sách giáo khoa cho cả năm khối.'
      },
      {
        speaker: 'QuocBao',
        speakerLabel: 'Quốc Bảo (Nam)',
        text: 'Thầy cô tick nhanh nhóm ba khối hoặc cả năm khối rồi bấm Sinh đồng loạt. Chỉ vài giây là ra trọn bộ giáo án bốn cột kèm tranh kỹ thuật, sơ đồ đội hình và nội dung giảm tải hòa nhập.'
      },
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Minh Anh (Nữ)',
        text: 'Sang bước ba ở Tab sáu Xem và In Word, thầy cô có thể sửa trực tiếp trên bản xem trước, bấm đổi ảnh hay vẽ sơ đồ đội hình mới, kiểm tra bảng kế hoạch tuần bảy cột rồi bấm Lưu tuần và Xuất file Word khổ A bốn.'
      },
      {
        speaker: 'QuocBao',
        speakerLabel: 'Quốc Bảo (Nam)',
        text: 'Đặc biệt nhớ thử nút Tạo Slide tương tác ngay trên Tab sáu nhé thầy cô! Bản Tiểu học ưu tiên bảy mươi lăm phần trăm kênh hình sinh động, cực kỳ tuyệt vời khi dạy trong lớp học những ngày trời mưa.'
      }
    ]
  },
  {
    id: 'guide_thcs',
    order: 3,
    title: 'Hướng dẫn chi tiết Phân hệ THCS (Lớp 6–9 · CV 5512)',
    shortTitle: '3. Cấp THCS (6–9)',
    estimatedDuration: '~85 giây',
    summary: 'Hướng dẫn từng bước cho giáo viên THCS: chọn khối 6–9, môn tự chọn, KHT tuần, chèn ảnh & sơ đồ sân đấu, xuất Word CV 5512 và Slide.',
    monologueText:
      'Xin chào quý thầy cô cấp Trung học cơ sở! Để soạn kế hoạch bài dạy chuẩn Công văn năm năm một hai cho bốn khối lớp sáu, bảy, tám, chín theo bộ sách Kết nối tri thức, thầy cô làm theo năm bước rất rõ ràng sau đây. Bước một, ở thanh Truy cập nhanh phía trên cùng màn hình, thầy cô bấm chọn nút THCS Lớp sáu đến chín. Bước hai, tại thanh điều khiển phía trên, chọn Khối lớp từ lớp sáu đến lớp chín, chọn Tuần học từ tuần một đến tuần ba mươi lăm, chọn Tiết một hoặc Tiết hai trong tuần và chọn Môn thể thao tự chọn học kì hai gồm Cầu lông, Bóng đá, Bóng rổ hoặc Đá cầu. Ngay bên dưới, thầy cô có thể nhập Tên trường Trung học cơ sở và kiểm tra Thời gian thực hiện tự động đồng bộ theo tuần học. Bước ba, nếu muốn rà soát hoặc chỉnh sửa tiến trình dạy học, thầy cô bấm nút Chỉnh sửa giáo án, hoặc ngay trên bản xem trước A bốn cũng có thể bấm nút Chèn Ảnh và Sơ đồ ở bất kỳ hoạt động nào từ Hoạt động một đến Hoạt động bốn. Cửa sổ chọn hình cho phép tải ảnh kỹ thuật từ máy tính, chọn từ kho Sơ đồ đội hình chuẩn giống như Tiểu học, hoặc chọn ngay mười hai Sơ đồ sân đấu và kỹ thuật chuyên dụng như sân Cầu lông, Bóng đá, Bóng rổ, Đá cầu, đường chạy cự li ngắn và hố nhảy xa. Bước bốn, chuyển sang thẻ Kế hoạch Tuần bảy cột để tự động sinh lịch giảng dạy hoặc tải lên tệp kế hoạch tuần sẵn có của thầy cô. Bước năm, chọn bố cục Chuẩn Công văn năm năm một hai hoặc Kẻ bảng hai cột, rồi bấm Tải tệp Word Đốc Ích từng tiết, Tải trọn gói cả tuần nhiều khối hoặc bấm Tạo Slide tương tác Pê Pê Tê Ích trình chiếu ngay trên lớp.',
    dialogueTurns: [
      {
        speaker: 'QuocBao',
        speakerLabel: 'Quốc Bảo (Nam)',
        text: 'Rất nhiều thầy cô cấp Trung học cơ sở đang quan tâm phân hệ lớp sáu đến lớp chín chuẩn Công văn năm năm một hai. Minh Anh hướng dẫn thật rõ từng bước cho thầy cô nhé!'
      },
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Minh Anh (Nữ)',
        text: 'Vâng ạ! Bước một, thầy cô bấm ngay nút THCS Lớp sáu đến chín trên thanh truy cập nhanh màu xanh tím ở đầu trang hoặc đầu menu bên trái.'
      },
      {
        speaker: 'QuocBao',
        speakerLabel: 'Quốc Bảo (Nam)',
        text: 'Vào trong rồi, bước hai thầy cô chọn Khối lớp sáu, bảy, tám hoặc chín, chọn Tuần học từ một đến ba mươi lăm, chọn Tiết một hay Tiết hai và chọn Môn thể thao tự chọn là Cầu lông, Bóng đá, Bóng rổ hoặc Đá cầu.'
      },
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Minh Anh (Nữ)',
        text: 'Bước ba là tính năng mới rất hay mà thầy cô mong đợi: ở cả bốn hoạt động Mở đầu, Hình thành kiến thức, Luyện tập và Vận dụng, thầy cô bấm nút Chèn Ảnh và Sơ đồ để gắn ảnh từ máy tính, sơ đồ đội hình chuẩn giống Tiểu học hoặc sơ đồ sân đấu, đường chạy, hố nhảy xa trực tiếp vào giáo án.'
      },
      {
        speaker: 'QuocBao',
        speakerLabel: 'Quốc Bảo (Nam)',
        text: 'Sang bước bốn, thầy cô mở thẻ Kế hoạch tuần bảy cột để kiểm tra lịch dạy các lớp, đồng bộ ngày tháng và tích chọn các khối muốn gộp thành một bộ hồ sơ tuần.'
      },
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Minh Anh (Nữ)',
        text: 'Cuối cùng là bước năm: chọn bố cục Chuẩn Công văn năm năm một hai hay dạng Bảng hai cột, rồi bấm Tải tệp Word Đốc Ích có nhúng sẵn đầy đủ ảnh và sơ đồ, hoặc bấm Tạo Slide tương tác để giảng dạy trực quan trên máy chiếu!'
      }
    ]
  },
  {
    id: 'guide_thpt',
    order: 4,
    title: 'Hướng dẫn chi tiết Phân hệ THPT (Lớp 10–12 · 5 Môn Tự Chọn)',
    shortTitle: '4. Cấp THPT (10–12)',
    estimatedDuration: '~85 giây',
    summary: 'Hướng dẫn đầy đủ cho giáo viên THPT: chọn 5 môn thể thao tự chọn, khối 10–12, chèn ảnh/sơ đồ chiến thuật, KHT tuần, xuất Word & Slide.',
    monologueText:
      'Chào mừng quý thầy cô cấp Trung học phổ thông đến với Phòng soạn Kế hoạch bài dạy lớp mười, mười một và mười hai chuẩn Công văn năm năm một hai! Thầy cô thao tác theo năm bước mạch lạc sau đây. Bước một, bấm nút THPT Lớp mười đến mười hai trên thanh Truy cập nhanh màu xanh ngọc ở đầu màn hình. Bước hai, chọn một trong năm môn thể thao tự chọn theo bộ sách Kết nối tri thức gồm Bóng chuyền, Cầu lông, Bóng đá, Bóng rổ hoặc Đá cầu. Tiếp đó, chọn Khối lớp mười, mười một hay mười hai, chọn Tuần học từ một đến ba mươi lăm và chọn Tiết một hoặc Tiết hai để hệ thống tự động tải trọn bộ bốn hoạt động Công văn năm năm một hai chi tiết về kỹ thuật, chiến thuật, lượng vận động và sai lầm thường mắc. Bước ba, ngay trong từng hoạt động trên bản xem trước hoặc khi bật Chỉnh sửa, thầy cô bấm nút Chèn Ảnh và Sơ đồ để gắn ảnh chụp động tác từ máy tính, chọn sơ đồ đội hình chuẩn hoặc chèn sơ đồ sân Bóng chuyền, Cầu lông, Bóng đá, Bóng rổ, Đá cầu để học sinh dễ hình dung cự li di chuyển và đội hình chiến thuật. Bước bốn, mở thẻ Kế hoạch tuần bảy cột để sinh lịch dạy theo lớp học, điều chỉnh ngày tháng đồng bộ hoặc tải tệp kế hoạch tuần của trường lên. Bước năm, bấm Tải tệp Word Đốc Ích từng tiết hoặc Tải trọn tuần gộp nhiều khối chuẩn khổ A bốn kèm trọn bộ hình ảnh và sơ đồ nhúng sắc nét, hoặc bấm Tạo Slide tương tác Pê Pê Tê Ích với tỷ lệ bốn mươi phần trăm sơ đồ kỹ thuật và sáu mươi phần trăm phân tích chuyên sâu phù hợp lứa tuổi học sinh Trung học phổ thông.',
    dialogueTurns: [
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Minh Anh (Nữ)',
        text: 'Tiếp theo là hướng dẫn chi tiết dành riêng cho quý thầy cô cấp Trung học phổ thông lớp mười, mười một và mười hai. Quốc Bảo giới thiệu quy trình năm bước thật dễ nhớ nhé!'
      },
      {
        speaker: 'QuocBao',
        speakerLabel: 'Quốc Bảo (Nam)',
        text: 'Rất sẵn sàng! Bước một, thầy cô bấm vào nút THPT Lớp mười đến mười hai màu xanh ngọc ở thanh Truy cập nhanh phía trên cùng hoặc đầu thanh menu bên trái.'
      },
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Minh Anh (Nữ)',
        text: 'Bước hai, thầy cô chọn đúng Môn thể thao tự chọn đang giảng dạy trong năm môn: Bóng chuyền, Cầu lông, Bóng đá, Bóng rổ hoặc Đá cầu; rồi chọn Khối mười, mười một hay mười hai và Tuần học từ một đến ba mươi lăm.'
      },
      {
        speaker: 'QuocBao',
        speakerLabel: 'Quốc Bảo (Nam)',
        text: 'Hệ thống sẽ tự động nạp đầy đủ tiến trình bốn hoạt động Công văn năm năm một hai với phân tích kỹ chiến thuật, định lượng vận động và các lỗi sai thường gặp rất sát thực tế sân tập.'
      },
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Minh Anh (Nữ)',
        text: 'Ở bước ba, thầy cô có thể bấm ngay nút Chèn Ảnh và Sơ đồ trong từng hoạt động để thêm hình ảnh kỹ thuật từ máy tính, sơ đồ đội hình hoặc sơ đồ sân thi đấu chuyên biệt vào thẳng giáo án.'
      },
      {
        speaker: 'QuocBao',
        speakerLabel: 'Quốc Bảo (Nam)',
        text: 'Và bước bốn, bước năm: kiểm tra thẻ Kế hoạch tuần bảy cột, bấm Tải tệp Word Đốc Ích chuẩn A bốn có sẵn ảnh sơ đồ, hoặc mở Studio Tạo Slide tương tác Pê Pê Tê Ích để trình chiếu phân tích chiến thuật ngay tại lớp!'
      }
    ]
  },
  {
    id: 'quick_guide',
    order: 5,
    title: 'Hướng dẫn Chèn Ảnh, Sơ đồ Đội hình & Tạo Slide Tương tác (.PPTX)',
    shortTitle: '5. Ảnh · Sơ đồ · Slide',
    estimatedDuration: '~75 giây',
    summary: 'Cách chèn tranh kỹ thuật, sơ đồ đội hình chuẩn cho cả 3 cấp và xuất bài trình chiếu PowerPoint (.PPTX) chuẩn kênh hình/kênh chữ.',
    monologueText:
      'Điểm nâng cấp đắt giá nhất giúp giáo án và tiết dạy của thầy cô trở nên trực quan, sinh động chính là bộ công cụ Chèn Ảnh, Sơ đồ và Tạo Slide tương tác áp dụng đồng bộ cho cả ba cấp học. Thứ nhất, về chèn hình ảnh và sơ đồ vào giáo án: ở cấp Tiểu học, thầy cô có sẵn hơn ba trăm ảnh kỹ thuật sách giáo khoa, công cụ Quét cắt ảnh ở Tab một và Studio tự vẽ sơ đồ đội hình kéo thả. Ở cấp Trung học cơ sở và Trung học phổ thông, ngay tại mỗi hoạt động từ Hoạt động một đến Hoạt động bốn đều có nút Chèn Ảnh và Sơ đồ: thầy cô bấm vào sẽ có ba kho tài nguyên gồm Tải ảnh từ máy tính, Kho sơ đồ đội hình chuẩn và tự vẽ giống Tiểu học, cùng mười hai Sơ đồ sân đấu, đường chạy, hố nhảy xa, nhảy cao. Mọi hình ảnh và sơ đồ thầy cô chèn vào đều được tự động căn giữa, kèm chú thích và nhúng thẳng vào tệp Word Đốc Ích cũng như bản in Pê Đê Ép. Thứ hai, về Studio Tạo Slide bài giảng tương tác: tại Tab sáu Tiểu học hoặc ngay thanh tiêu đề của Trung học cơ sở và Trung học phổ thông, thầy cô bấm nút Slide Tương Tác. Ứng dụng sẽ tự động thiết kế bộ slide tám đến chín trang có tỷ lệ kênh hình và kênh chữ phù hợp từng cấp học, có sẵn đồng hồ đếm ngược vận động, câu hỏi trắc nghiệm tương tác trên lớp và nút Tải về tệp PowerPoint Pê Pê Tê Ích chuẩn mười sáu chia chín mở mượt trên mọi máy chiếu.',
    dialogueTurns: [
      {
        speaker: 'QuocBao',
        speakerLabel: 'Quốc Bảo (Nam)',
        text: 'Nhiều thầy cô nhắn hỏi: bây giờ cấp Trung học cơ sở và Trung học phổ thông đã chèn được ảnh và sơ đồ đội hình giống Tiểu học chưa Minh Anh?'
      },
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Minh Anh (Nữ)',
        text: 'Đã hỗ trợ đầy đủ rồi Quốc Bảo ơi! Ngay trong từng hoạt động của giáo án cấp hai và cấp ba đều có nút Chèn Ảnh và Sơ đồ chỉ với một chạm.'
      },
      {
        speaker: 'QuocBao',
        speakerLabel: 'Quốc Bảo (Nam)',
        text: 'Khi bấm vào đó thầy cô chọn được cả ba nguồn: tải ảnh động tác trực tiếp từ máy tính, lấy kho Sơ đồ đội hình chuẩn giống Tiểu học, hoặc chọn sơ đồ sân Bóng chuyền, Cầu lông, Bóng đá, Bóng rổ, đường chạy và hố nhảy xa.'
      },
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Minh Anh (Nữ)',
        text: 'Tất cả hình ảnh và sơ đồ thầy cô chèn sẽ hiển thị ngay trên bản xem trước và được nhúng sắc nét vào tệp Word Đốc Ích khi tải về.'
      },
      {
        speaker: 'QuocBao',
        speakerLabel: 'Quốc Bảo (Nam)',
        text: 'Ngoài ra, ở cả ba cấp đều có nút Slide Tương Tác để tạo bài trình chiếu trực quan theo đúng lứa tuổi, có đồng hồ bấm giờ tập luyện, câu hỏi kiểm tra nhanh và tải thẳng tệp PowerPoint Pê Pê Tê Ích về dạy trong lớp!'
      }
    ]
  },
  {
    id: 'tips',
    order: 6,
    title: 'Mẹo đồng bộ ngày tháng, dạy trời mưa & lưu trữ an toàn',
    shortTitle: '6. Mẹo dùng hiệu quả',
    estimatedDuration: '~65 giây',
    summary: 'Tự động lưu nháp, sao lưu JSON giữa máy tính và điện thoại, chế độ dạy trong lớp khi trời mưa và cách chia sẻ link nhanh.',
    monologueText:
      'Để thầy cô sử dụng PE SmartPlan hai chấm không thật nhàn và không bao giờ lo mất dữ liệu, xin gửi tới thầy cô năm mẹo thực chiến sau đây. Mẹo một: mọi chỉnh sửa giáo án, hình ảnh và sơ đồ ở cả Tiểu học, Trung học cơ sở và Trung học phổ thông đều được tự động lưu nháp ngay trên trình duyệt, kèm Lịch sử phiên bản để thầy cô khôi phục bản trước bất cứ lúc nào. Mẹo hai: khi cần chuyển dữ liệu giữa máy tính ở trường và máy tính ở nhà, hãy dùng nút Sao lưu và Khôi phục ở thanh bên trái để tải tệp dự phòng cực nhẹ. Mẹo ba: ngày tháng thực hiện và ngày ký duyệt luôn tự động đồng bộ chính xác theo tuần học từ tuần một đến tuần ba mươi lăm, thầy cô chỉ cần đổi tuần là toàn bộ ngày tháng tự cập nhật, không còn cảnh sửa tay từng trang. Mẹo bốn: gặp ngày trời mưa không thể ra sân tập, thầy cô hãy bật ngay nút Tạo Slide tương tác hoặc xem bài mẫu Dạy trong lớp trời mưa ngay trên trang Giới thiệu để học sinh vẫn nắm chắc kỹ thuật và hào hứng vận động tại chỗ. Mẹo năm: nếu tổ chuyên môn có giáo viên dạy cấp hai hoặc cấp ba, thầy cô bấm nút Sao chép link THCS hoặc link THPT ở thanh đầu trang gửi qua tin nhắn để đồng nghiệp vào thẳng đúng phân hệ. Chúc quý thầy cô một năm học thật nhiều sức khỏe và có những giờ lên lớp đầy năng lượng!',
    dialogueTurns: [
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Minh Anh (Nữ)',
        text: 'Cuối cùng, tụi mình mách thầy cô vài mẹo nhỏ nhưng cực kỳ hữu ích khi dùng PE SmartPlan suốt cả năm học nhé!'
      },
      {
        speaker: 'QuocBao',
        speakerLabel: 'Quốc Bảo (Nam)',
        text: 'Mẹo đầu tiên là về lưu dữ liệu: mọi nội dung và hình ảnh thầy cô chỉnh sửa ở cả ba cấp học đều tự động lưu nháp ngay trên máy. Khi cần đổi máy tính, thầy cô dùng nút Sao lưu và Khôi phục ở menu bên trái là mang đi trọn bộ.'
      },
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Minh Anh (Nữ)',
        text: 'Mẹo thứ hai là đồng bộ ngày tháng: chỉ cần chọn đúng Tuần học từ một đến ba mươi lăm là ngày thực hiện và ngày ký duyệt tự động nhảy khớp hết từ Kế hoạch tuần tới từng giáo án.'
      },
      {
        speaker: 'QuocBao',
        speakerLabel: 'Quốc Bảo (Nam)',
        text: 'Mẹo thứ ba là những hôm trời mưa không ra sân được, thầy cô mở ngay Studio Slide Tương Tác hoặc bấm xem ví dụ bài dạy trời mưa để tổ chức giờ học sinh động ngay trong phòng học.'
      },
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Minh Anh (Nữ)',
        text: 'Chúc quý thầy cô cả ba cấp Tiểu học, Trung học cơ sở và Trung học phổ thông soạn bài thật nhanh, thật chuẩn và luôn có những tiết Giáo dục Thể chất tràn đầy niềm vui!'
      }
    ]
  }
];

export const TAB_AUDIO_GUIDE_CHAPTERS: TabAudioGuideChapter[] = [
  {
    id: 'tab_scan',
    tabId: 'tab-scan',
    stepNumber: '1',
    title: 'Hướng dẫn chi tiết Tab 1: Quét & Bóc Tách Ảnh SGK',
    shortTitle: 'Tab 1 · Quét SGK',
    estimatedDuration: '~70 giây',
    summary: 'Tải file PDF/ảnh sách giáo khoa, khoanh vùng cắt động tác, làm sạch nền và phân đúng 6 nhóm ảnh để tự ghép vào giáo án.',
    monologueText:
      'Chào thầy cô đến với Tab một, Quét và Bóc tách ảnh sách giáo khoa điện tử. Khi thầy cô muốn bổ sung thêm hình ảnh động tác chuẩn từ sách giáo khoa mới hoặc tài liệu riêng của nhà trường, hãy thao tác theo bốn bước chi tiết sau đây. Bước một: Bấm nút Chọn tệp Pê Đê Ép sách giáo khoa hoặc tải trực tiếp trang ảnh chụp từ máy tính, điện thoại lên khung hiển thị; nếu là tệp Pê Đê Ép nhiều trang, thầy cô dùng nút chuyển trang để tới đúng trang chứa động tác cần lấy. Bước hai: Dùng chuột hoặc ngón tay kéo khung chữ nhật khoanh thật gọn đúng hình minh họa động tác, tránh cắt dính chữ thừa xung quanh. Bước ba: Ở khung thông tin bên cạnh, đặt tên động tác rõ ràng, chọn đúng Khối lớp từ lớp một đến lớp năm và chọn chính xác một trong sáu nhóm thư mục gồm Khởi động, Hình thành kiến thức, Luyện tập, Trò chơi vận động, Hồi tĩnh hoặc Sơ đồ. Bước bốn: Nếu ảnh chụp bị hơi tối nền, thầy cô bấm nút Làm sạch nền để ảnh sáng trắng như tranh in, sau đó bấm Lưu vào Thư viện ảnh. Ngay lập tức tranh mới sẽ xuất hiện ở Tab hai và tự động được ưu tiên gợi ý khi thầy cô sinh giáo án ở Tab năm.',
    dialogueTurns: [
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Minh Anh (Nữ)',
        text: 'Chào thầy cô! Ở Tab một Quét sách giáo khoa này, nếu thầy cô muốn tự cắt thêm tranh động tác sắc nét để chèn vào giáo án thì làm từng bước ra sao hả Quốc Bảo?'
      },
      {
        speaker: 'QuocBao',
        speakerLabel: 'Quốc Bảo (Nam)',
        text: 'Rất dễ thao tác luôn Minh Anh! Bước một, thầy cô bấm tải tệp Pê Đê Ép sách giáo khoa điện tử hoặc ảnh chụp trang sách lên, rồi lật tới đúng trang có hình động tác cần cắt.'
      },
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Minh Anh (Nữ)',
        text: 'Bước hai, dùng chuột kéo khung khoanh gọn xung quanh hình động tác. Mẹo nhỏ là thầy cô khoanh sát hình để khi chèn vào bảng giáo án Word hình hiện to và rõ nhất.'
      },
      {
        speaker: 'QuocBao',
        speakerLabel: 'Quốc Bảo (Nam)',
        text: 'Bước ba, đặt tên động tác dễ nhớ, chọn đúng Khối lớp và một trong sáu nhóm hoạt động như Khởi động, Hình thành kiến thức, Luyện tập hay Trò chơi để hệ thống tự nhận diện chuẩn xác.'
      },
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Minh Anh (Nữ)',
        text: 'Cuối cùng ở bước bốn, thầy cô có thể bấm Làm sạch nền cho tranh sáng đẹp rồi bấm Lưu ảnh. Tranh sẽ vào thẳng Tab hai Thư viện ảnh và sẵn sàng gắn vào mọi tiết dạy!'
      }
    ]
  },
  {
    id: 'tab_img_library',
    tabId: 'tab-img-library',
    stepNumber: '2',
    title: 'Hướng dẫn chi tiết Tab 2: Thư Viện Ảnh SGK & Quản Lý Kho Tranh',
    shortTitle: 'Tab 2 · Thư viện Ảnh',
    estimatedDuration: '~70 giây',
    summary: 'Lọc hơn 300 ảnh theo khối lớp và phân mục, tìm kiếm theo từ khóa, tải ảnh mới, sửa thẻ phân loại và đồng bộ sang giáo án.',
    monologueText:
      'Chào thầy cô đến với Tab hai, Thư viện ảnh sách giáo khoa — nơi lưu trữ hơn ba trăm hình ảnh kỹ thuật chuẩn đã được sắp xếp khoa học cho cả năm khối lớp Tiểu học. Để tìm và quản lý ảnh thật nhanh mà không mất công cuộn trang dài, thầy cô sử dụng ba công cụ phía trên cùng. Thứ nhất là bộ lọc Khối lớp từ Khối một đến Khối năm, bấm vào khối nào hệ thống chỉ hiển thị tranh kỹ thuật của khối đó. Thứ hai là bộ lọc Nhóm hoạt động như Khởi động, Kiến thức mới, Luyện tập, Trò chơi và Hồi tĩnh. Thứ ba là ô Tìm kiếm thông minh: chỉ cần gõ vài chữ như vươn thở, bật nhảy, đi đều hay chạy nhanh là hình tương ứng hiện lên ngay lập tức. Nếu muốn bổ sung hình ảnh tự chụp học sinh hoặc tranh sưu tầm riêng, thầy cô bấm nút Tải ảnh lên từ máy tính hay điện thoại, gắn nhãn khối lớp và nhóm hoạt động. Trên mỗi khung ảnh đều có nút sửa tên thẻ phân loại và nút xóa ảnh thừa. Mọi hình ảnh được lưu tại đây đều tự động đồng bộ tức thì sang phần Sinh giáo án ở Tab năm và phần Chèn ảnh trực tiếp trên bản xem trước Tab sáu.',
    dialogueTurns: [
      {
        speaker: 'QuocBao',
        speakerLabel: 'Quốc Bảo (Nam)',
        text: 'Tab hai Thư viện ảnh này có hơn ba trăm hình kỹ thuật chuẩn cho năm khối rồi. Thầy cô tìm đúng bức tranh mình cần trong vài giây bằng cách nào Minh Anh nhỉ?'
      },
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Minh Anh (Nữ)',
        text: 'Thầy cô dùng bộ ba công cụ lọc ngay đầu trang nhé: chọn đúng Khối lớp một đến năm, lọc theo Nhóm hoạt động như Khởi động hay Trò chơi, hoặc gõ nhanh từ khóa tên động tác vào ô tìm kiếm.'
      },
      {
        speaker: 'QuocBao',
        speakerLabel: 'Quốc Bảo (Nam)',
        text: 'Còn nếu thầy cô có sẵn ảnh kỹ thuật trên điện thoại hoặc máy tính muốn thêm vào kho thì thao tác thế nào?'
      },
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Minh Anh (Nữ)',
        text: 'Chỉ cần bấm nút Tải ảnh lên, chọn ảnh từ máy, đặt tên và chọn đúng khối lớp cùng phân mục là ảnh được lưu an toàn ngay.'
      },
      {
        speaker: 'QuocBao',
        speakerLabel: 'Quốc Bảo (Nam)',
        text: 'Trên từng khung ảnh cũng có nút sửa tên phân loại hoặc xóa ảnh trùng lặp. Mọi cập nhật ở đây đều liên thông ngay với Tab năm và Tab sáu để thầy cô gắn vào giáo án cực kỳ tiện lợi!'
      }
    ]
  },
  {
    id: 'tab_extract',
    tabId: 'tab-extract',
    stepNumber: '3',
    title: 'Hướng dẫn chi tiết Tab 3: Giáo Án Mẫu & Tùy Biến Khung Chuẩn',
    shortTitle: 'Tab 3 · Giáo án Mẫu',
    estimatedDuration: '~70 giây',
    summary: 'Mở khung mẫu chuẩn theo khối, nạp tệp giáo án mẫu của trường, sửa lời dẫn trực tiếp và lưu thành mẫu kế thừa cho cả năm.',
    monologueText:
      'Chào thầy cô đến với Tab ba, Giáo án mẫu và Chỉnh sửa trực tiếp. Mỗi nhà trường và tổ chuyên môn thường có những yêu cầu riêng về cách diễn đạt mục tiêu, khẩu lệnh hay phần nhận xét đánh giá. Tab ba giúp thầy cô chuẩn hóa bộ khung mẫu mang đúng phong cách của mình trước khi sinh bài hàng loạt cho ba mươi lăm tuần. Bước một: Chọn Khối lớp cần xem khung mẫu chuẩn, hoặc bấm nút Tải tệp giáo án Word hay Pê Đê Ép sẵn có của nhà trường để hệ thống trích xuất câu chữ làm tài liệu tham khảo. Bước hai: Bấm trực tiếp vào từng ô nội dung trong phần Mở đầu, Kiến thức mới, Luyện tập, Vận dụng và Điều chỉnh sau bài dạy để biên tập lại lời dẫn của giáo viên và hoạt động của học sinh sao cho ngắn gọn, sát thực tế sân tập trường mình. Bước ba: Sau khi tinh chỉnh ưng ý, thầy cô bấm nút Lưu bộ mẫu chuẩn. Kể từ thời điểm đó, mỗi tuần mới khi thầy cô bấm sinh giáo án ở Tab năm, hệ thống sẽ tự động kế thừa cấu trúc trình bày và văn phong chuẩn mực mà thầy cô vừa thiết lập.',
    dialogueTurns: [
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Minh Anh (Nữ)',
        text: 'Nhiều thầy cô muốn giáo án của mình vừa nhanh, vừa mang đúng cách hành văn và yêu cầu riêng của tổ chuyên môn trường mình. Tab ba Giáo án mẫu này sinh ra cho đúng việc đó!'
      },
      {
        speaker: 'QuocBao',
        speakerLabel: 'Quốc Bảo (Nam)',
        text: 'Chính xác Minh Anh! Bước một, thầy cô chọn khối lớp muốn xem mẫu gốc, hoặc nạp thêm file giáo án Word hay Pê Đê Ép của trường để đối chiếu.'
      },
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Minh Anh (Nữ)',
        text: 'Bước hai, thầy cô bấm trực tiếp vào từng ô hoạt động của giáo viên và học sinh để chỉnh sửa câu chữ, khẩu lệnh, lượng vận động hay mục tiêu đánh giá cho vừa ý nhất.'
      },
      {
        speaker: 'QuocBao',
        speakerLabel: 'Quốc Bảo (Nam)',
        text: 'Cuối cùng ở bước ba, nhớ bấm nút Lưu mẫu lại nhé thầy cô! Các tuần tiếp theo khi sinh giáo án ở Tab năm, hệ thống sẽ tự động kế thừa đúng khung chuẩn riêng mà thầy cô đã lưu.'
      }
    ]
  },
  {
    id: 'tab_library',
    tabId: 'tab-library',
    stepNumber: '4',
    title: 'Hướng dẫn chi tiết Tab 4: Thư Viện Kịch Bản Giảng Dạy Dùng Chung',
    shortTitle: 'Tab 4 · Kịch bản',
    estimatedDuration: '~70 giây',
    summary: 'Tra cứu, thêm mới và sửa kịch bản khởi động, trò chơi vận động, thể lực, hồi tĩnh để tái sử dụng nhanh cho mọi khối lớp.',
    monologueText:
      'Chào thầy cô đến với Tab bốn, Thư viện kịch bản giảng dạy dùng chung. Trong bộ môn Giáo dục Thể chất, các bài khởi động chung, bài khởi động chuyên môn, trò chơi vận động bổ trợ và các bài tập thả lỏng hồi tĩnh thường được linh hoạt sử dụng lại cho nhiều khối lớp trong suốt năm học. Thay vì phải gõ đi gõ lại mỗi tuần, thầy cô hãy quản lý toàn bộ kho kịch bản sở trường ngay tại Tab bốn này. Bước một: Dùng thanh bộ lọc theo nhóm hoạt động như Khởi động, Trò chơi, Thể lực, Hồi tĩnh hoặc lọc theo Khối lớp để xem các kịch bản mẫu chuẩn đã được soạn sẵn chi tiết mục đích, đội hình và cách chơi. Bước hai: Bấm nút Thêm kịch bản mới để nhập thêm các trò chơi dân gian, trò chơi tiếp sức hay bài khởi động sáng tạo của riêng thầy cô. Bước ba: Với bất kỳ kịch bản nào có sẵn, thầy cô đều có thể bấm Chỉnh sửa để cập nhật lại thời lượng, luật chơi hoặc ghi chú an toàn sân bãi. Mọi kịch bản lưu tại đây sẽ xuất hiện sẵn trong bảng chọn nhanh ở Tab năm và Tab sáu để thầy cô chèn hàng loạt vào giáo án chỉ bằng một cú bấm chuột.',
    dialogueTurns: [
      {
        speaker: 'QuocBao',
        speakerLabel: 'Quốc Bảo (Nam)',
        text: 'Trong dạy Thể chất có rất nhiều trò chơi vận động và bài khởi động hay mà thầy cô muốn dùng luân phiên cho nhiều khối lớp. Tab bốn Thư viện kịch bản giúp tối ưu khâu này thế nào Minh Anh?'
      },
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Minh Anh (Nữ)',
        text: 'Cực kỳ tiện luôn Quốc Bảo! Thầy cô chỉ cần lọc theo nhóm Khởi động, Trò chơi vận động, Thể lực hay Hồi tĩnh là thấy ngay kho kịch bản chuẩn đã soạn sẵn đầy đủ luật chơi và đội hình.'
      },
      {
        speaker: 'QuocBao',
        speakerLabel: 'Quốc Bảo (Nam)',
        text: 'Nếu thầy cô có những trò chơi dân gian hay bài khởi động sở trường riêng thì cứ bấm Thêm kịch bản mới để lưu một lần dùng trọn cả năm học.'
      },
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Minh Anh (Nữ)',
        text: 'Thầy cô cũng sửa trực tiếp được định lượng thời gian và luật chơi ngay tại đây. Sau đó sang Tab năm hay Tab sáu chỉ việc chọn một chạm là chèn vào giáo án cực nhanh!'
      }
    ]
  },
  {
    id: 'tab_generator',
    tabId: 'tab-generator',
    stepNumber: '5',
    title: 'Hướng dẫn chi tiết Tab 5: Sinh Giáo Án Tuần Mới Đồng Loạt',
    shortTitle: 'Tab 5 · Sinh Giáo án',
    estimatedDuration: '~80 giây',
    summary: 'Chọn tuần học tự nhảy tiết PPCT & ngày tháng, tick đồng loạt 3–5 khối, sinh bài tự động kèm ảnh/sơ đồ và sửa hàng loạt.',
    monologueText:
      'Chào thầy cô đến với Tab năm, trung tâm điều khiển quan trọng nhất của phân hệ Tiểu học — Sinh Giáo Án Tuần Mới. Để soạn xong trọn bộ giáo án cho cả ba khối hoặc cả năm khối chỉ trong hai phút, thầy cô thực hiện lần lượt bốn bước sau. Bước một: Chọn Tuần học từ tuần một đến tuần ba mươi lăm ở thanh trên cùng. Hệ thống sẽ tự động nhảy chính xác số tiết phân phối chương trình, ngày tháng thực hiện trong tuần, tên bài sách giáo khoa và địa chỉ tích hợp cho từng khối mà không bao giờ sợ lệch tiết. Bước hai: Bấm nút chọn nhanh nhóm ba khối hoặc cả năm khối mà thầy cô đang giảng dạy, kiểm tra lại tên lớp dạy nếu cần. Bước ba: Bấm nút Sinh Giáo Án Đồng Loạt. Ứng dụng sẽ tự động kiến tạo toàn bộ các tiết dạy trong tuần theo chuẩn bốn cột Công văn hai ba bốn lăm, tự động gắn ảnh kỹ thuật sách giáo khoa phù hợp từng động tác, tự gắn sơ đồ đội hình chuẩn theo từng khối, kèm đầy đủ phân hóa ba mức độ đánh giá và giảm tải cho học sinh hòa nhập. Bước bốn: Nếu muốn thay đổi chung phần khởi động, chèn thêm trò chơi vận động hoặc tìm và thay thế một cụm từ trên nhiều khối lớp cùng lúc, thầy cô mở khung Chỉnh sửa đồng loạt ngay bên dưới rồi bấm sang Tab sáu để xem trước, xuất Word và tạo Slide.',
    dialogueTurns: [
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Minh Anh (Nữ)',
        text: 'Tab năm Sinh Giáo Án Tuần Mới là nơi thầy cô thao tác thường xuyên nhất mỗi cuối tuần. Quốc Bảo hướng dẫn từng bước để thầy cô soạn xong trọn tuần trong hai phút nhé!'
      },
      {
        speaker: 'QuocBao',
        speakerLabel: 'Quốc Bảo (Nam)',
        text: 'Bước một, thầy cô chọn Tuần học từ một đến ba mươi lăm ở thanh trên cùng. Toàn bộ số tiết phân phối chương trình, ngày tháng thực hiện và tên bài sách giáo khoa của cả năm khối tự động nhảy chuẩn xác.'
      },
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Minh Anh (Nữ)',
        text: 'Bước hai, thầy cô tick chọn các khối mình giảng dạy — có sẵn nút tick nhanh ba khối hoặc cả năm khối cực gọn.'
      },
      {
        speaker: 'QuocBao',
        speakerLabel: 'Quốc Bảo (Nam)',
        text: 'Bước ba, bấm nút Sinh đồng loạt. Hệ thống tự tạo đủ bảng bốn cột, gắn tranh kỹ thuật sách giáo khoa, sơ đồ đội hình chuẩn và nội dung giảm tải hòa nhập cho từng tiết.'
      },
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Minh Anh (Nữ)',
        text: 'Cuối cùng ở bước bốn, nếu cần sửa chung phần khởi động, hồi tĩnh hay thay thế từ ngữ cho nhiều khối một lúc, thầy cô dùng bảng Chỉnh sửa đồng loạt bên dưới rồi chuyển sang Tab sáu xuất bản in nhé!'
      }
    ]
  },
  {
    id: 'tab_export',
    tabId: 'tab-export',
    stepNumber: '6',
    title: 'Hướng dẫn chi tiết Tab 6: Xem Trước A4, Chèn Ảnh/Sơ đồ, Xuất Word & Slide',
    shortTitle: 'Tab 6 · Xem & In Word',
    estimatedDuration: '~80 giây',
    summary: 'Sửa trực tiếp trên bản xem trước A4, đổi ảnh/vẽ sơ đồ đội hình, lưu thư viện 35 tuần, xuất Word/PDF và tạo Slide tương tác.',
    monologueText:
      'Chào thầy cô đến với Tab sáu, Xem trước khổ A bốn, Xuất tệp Word và Tạo Slide trình chiếu. Mọi thứ hiển thị ở đây chính xác như bản in khi thầy cô nộp Ban giám hiệu ký duyệt. Thầy cô hãy khai thác trọn vẹn năm tiện ích chính trên màn hình này. Thứ nhất, kiểm tra Bảng Kế hoạch dạy học tuần bảy cột ở đầu tài liệu: lịch dạy, số tiết, tên lớp và thiết bị đều được tự động tổng hợp, thầy cô có thể bấm sửa trực tiếp nếu có đổi tiết dạy bù. Thứ hai, cuộn xuống từng tiết dạy để bấm trực tiếp vào bất kỳ đoạn chữ nào chỉnh sửa ngay tại chỗ. Thứ ba, tại mỗi hoạt động, thầy cô bấm vào ảnh minh họa hoặc nút Thêm ảnh, Vẽ sơ đồ đội hình để đổi tranh kỹ thuật khác trong thư viện, tải ảnh từ máy tính hoặc mở Studio kéo thả sơ đồ đội hình chuyên nghiệp. Thứ tư, đừng quên bấm nút Lưu vào Thư viện ba mươi lăm tuần để lưu trữ lâu dài và dễ dàng mở lại kiểm tra hồ sơ bất cứ lúc nào. Thứ năm, trên thanh công cụ phía trên có đầy đủ nút Xuất tệp Word Đốc Ích sắc nét chuẩn căn lề A bốn, nút In Pê Đê Ép, và đặc biệt là nút Tạo Slide Tương Tác Pê Pê Tê Ích giúp biến ngay tiết giáo án này thành bài giảng trình chiếu sinh động cho học sinh Tiểu học.',
    dialogueTurns: [
      {
        speaker: 'QuocBao',
        speakerLabel: 'Quốc Bảo (Nam)',
        text: 'Sau khi sinh bài ở Tab năm xong, sang Tab sáu Xem trước và Xuất in này có rất nhiều công cụ giá trị. Minh Anh điểm qua năm thao tác quan trọng nhất cho thầy cô nhé!'
      },
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Minh Anh (Nữ)',
        text: 'Thứ nhất là kiểm tra Bảng kế hoạch dạy học tuần bảy cột ngay đầu bản xem trước, thầy cô có thể gõ sửa trực tiếp lịch dạy hay ghi chú tích hợp.'
      },
      {
        speaker: 'QuocBao',
        speakerLabel: 'Quốc Bảo (Nam)',
        text: 'Thứ hai và thứ ba là trên từng tiết giáo án, thầy cô bấm trực tiếp vào chữ để sửa, hoặc bấm vào khung hình để đổi tranh kỹ thuật, tải ảnh riêng và mở Studio tự vẽ sơ đồ đội hình.'
      },
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Minh Anh (Nữ)',
        text: 'Thứ tư, thầy cô nhớ bấm Lưu vào Thư viện ba mươi lăm tuần để lưu hồ sơ ngăn nắp theo từng tuần.'
      },
      {
        speaker: 'QuocBao',
        speakerLabel: 'Quốc Bảo (Nam)',
        text: 'Và thứ năm là bấm Xuất tệp Word Đốc Ích chuẩn khổ A bốn nộp ký duyệt, hoặc bấm nút Tạo Slide Tương Tác để tải bài trình chiếu PowerPoint dạy trên lớp những hôm trời mưa!'
      }
    ]
  },
  {
    id: 'tab_template_lab',
    tabId: 'tab-template-lab',
    stepNumber: '7',
    title: 'Hướng dẫn chi tiết Tab 7: Thử Nghiệm Mẫu Giáo Án Riêng Của Trường',
    shortTitle: 'Tab 7 · Thử mẫu riêng',
    estimatedDuration: '~65 giây',
    summary: 'Tải giáo án Word/PDF đặc thù của nhà trường để phân tích cấu trúc bảng, xem thử trực tiếp và áp dụng an toàn không mất bản gốc.',
    monologueText:
      'Chào thầy cô đến với Tab bảy, Phòng thử nghiệm mẫu giáo án riêng. Trong thực tế, một số Sở hoặc Phòng Giáo dục có yêu cầu trình bày biểu mẫu kế hoạch bài dạy khác một chút về thứ tự đề mục, tỷ lệ cột bảng hay khung ký duyệt cuối trang. Tab bảy cho phép thầy cô tùy biến giao diện xuất bản sao cho khớp hoàn toàn với biểu mẫu của địa phương mình mà không lo ảnh hưởng dữ liệu gốc. Bước một: Bấm tải lên một tệp giáo án mẫu định dạng Word hoặc Pê Đê Ép đang dùng tại trường của thầy cô. Bước hai: Hệ thống sẽ tự động phân tích cấu trúc quốc hiệu, tiêu ngữ, thông tin đầu trang, số lượng cột trong bảng tiến trình và vị trí khung ký duyệt của tổ trưởng, hiệu trưởng. Bước ba: Xem trước kết quả mô phỏng trực tiếp ngay bên phải màn hình và điều chỉnh lại cỡ chữ, tên cột nếu cần. Bước bốn: Khi thấy hoàn toàn ưng ý, bấm Áp dụng mẫu này cho ứng dụng. Nếu bất cứ lúc nào muốn quay về mẫu chuẩn mặc định, thầy cô chỉ cần bấm Khôi phục mẫu gốc một chạm là xong.',
    dialogueTurns: [
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Minh Anh (Nữ)',
        text: 'Quốc Bảo ơi, nếu nhà trường hoặc tổ chuyên môn yêu cầu khung bảng và tiêu đề giáo án theo biểu mẫu riêng của địa phương thì Tab bảy này xử lý ra sao?'
      },
      {
        speaker: 'QuocBao',
        speakerLabel: 'Quốc Bảo (Nam)',
        text: 'Cực kỳ linh hoạt Minh Anh! Bước một, thầy cô chỉ cần tải một file giáo án mẫu Word hoặc Pê Đê Ép của trường lên Tab bảy này.'
      },
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Minh Anh (Nữ)',
        text: 'Bước hai, hệ thống tự phân tích cấu trúc tiêu đề, tỷ lệ cột và khung ký duyệt rồi dựng bản xem trước ngay trên màn hình để thầy cô kiểm tra.'
      },
      {
        speaker: 'QuocBao',
        speakerLabel: 'Quốc Bảo (Nam)',
        text: 'Thấy chuẩn rồi thầy cô bấm Áp dụng mẫu. Toàn bộ dữ liệu cũ vẫn được bảo toàn nguyên vẹn và thầy cô luôn quay lại mẫu chuẩn mặc định bất cứ lúc nào!'
      }
    ]
  },
  {
    id: 'tab_feedback',
    tabId: 'tab-feedback',
    stepNumber: '8',
    title: 'Hướng dẫn chi tiết Tab 8: Đánh Giá & Góp Ý Tới Tác Giả',
    shortTitle: 'Tab 8 · Góp ý',
    estimatedDuration: '~55 giây',
    summary: 'Gửi đánh giá, báo lỗi nhanh hoặc đề xuất thêm môn học, ảnh kỹ thuật và tính năng mới trực tiếp tới thầy Lê Quốc Hưng.',
    monologueText:
      'Chào thầy cô đến với Tab tám, Đánh giá và Góp ý gửi trực tiếp tới tác giả Lê Quốc Hưng. PE SmartPlan hai chấm không được hoàn thiện từng ngày chính nhờ những phản hồi thực tế quý báu của thầy cô giáo Thể chất trên cả nước — từ tính năng thanh truy cập nhanh ba cấp học, chèn ảnh và sơ đồ cho Trung học cơ sở, Trung học phổ thông cho tới kho âm thanh hướng dẫn chi tiết này. Trong quá trình sử dụng, nếu thầy cô phát hiện bất kỳ lỗi nhỏ nào, thiếu hình ảnh động tác hay cần bổ sung thêm nội dung cho khối lớp mình phụ trách, hãy chọn mức sao đánh giá, nhập vài dòng mô tả cụ thể và để lại tên trường hoặc số điện thoại liên hệ nếu muốn được hỗ trợ trực tiếp, sau đó bấm Gửi phản hồi. Xin trân trọng cảm ơn quý thầy cô đã tin tưởng và đồng hành!',
    dialogueTurns: [
      {
        speaker: 'QuocBao',
        speakerLabel: 'Quốc Bảo (Nam)',
        text: 'Cuối cùng là Tab tám Đánh giá và Góp ý. Rất nhiều tính năng mới như phân hệ cấp hai, cấp ba hay chèn sơ đồ đều ra đời từ góp ý trực tiếp của quý thầy cô đấy!'
      },
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Minh Anh (Nữ)',
        text: 'Đúng rồi! Nếu thầy cô thấy thiếu hình ảnh động tác, muốn bổ sung thêm môn tự chọn hay gặp khó khăn ở thao tác nào, cứ chọn mức sao và viết vài dòng góp ý ngay tại đây.'
      },
      {
        speaker: 'QuocBao',
        speakerLabel: 'Quốc Bảo (Nam)',
        text: 'Bấm Gửi phản hồi là thông tin sẽ chuyển thẳng tới tác giả Lê Quốc Hưng để sớm cập nhật trong các bản nâng cấp tiếp theo. Cảm ơn quý thầy cô rất nhiều!'
      }
    ]
  },
  {
    id: 'tab_thcs_studio',
    tabId: 'tab-thcs-studio',
    stepNumber: 'THCS',
    title: 'Hướng dẫn chi tiết Phân hệ THCS (Lớp 6–9 · Chuẩn CV 5512)',
    shortTitle: 'THCS 6–9 · CV 5512',
    estimatedDuration: '~85 giây',
    summary: 'Chọn khối 6–9, tuần 1–35, 4 môn tự chọn, chèn ảnh & sơ đồ sân đấu vào từng hoạt động, lập KHT tuần và xuất Word/Slide.',
    monologueText:
      'Chào mừng quý thầy cô đến với Phân hệ Trung học cơ sở lớp sáu đến lớp chín chuẩn Công văn năm năm một hai! Để soạn và xuất trọn bộ giáo án tuần thật nhanh, thầy cô thực hiện theo năm bước cụ thể sau đây. Bước một: Ngay ở thanh chọn phía trên, bấm chọn Khối lớp sáu, bảy, tám hoặc chín; chọn Tuần học từ tuần một đến tuần ba mươi lăm; chọn Tiết một hoặc Tiết hai trong tuần; và chọn Môn thể thao tự chọn học kì hai gồm Cầu lông, Bóng đá, Bóng rổ hoặc Đá cầu. Bước hai: Kiểm tra ô Tên trường Trung học cơ sở và ô Thời gian thực hiện ngay bên dưới — ngày tháng và ngày ký duyệt đã được tự động đồng bộ theo tuần học cho cả bốn khối và bảng Kế hoạch tuần. Bước ba: Xem toàn bộ kế hoạch bài dạy chuẩn khổ A bốn bên dưới. Nếu muốn biên tập câu chữ, bấm nút Chỉnh sửa giáo án ở thanh công cụ. Đặc biệt, ở mỗi hoạt động từ Hoạt động một Mở đầu đến Hoạt động bốn Vận dụng, thầy cô có thể bấm ngay nút Chèn Ảnh và Sơ đồ để tải hình ảnh kỹ thuật từ máy tính, chọn từ kho Sơ đồ đội hình chuẩn giống như Tiểu học, hoặc chọn ngay mười hai Sơ đồ sân đấu, đường chạy cự li ngắn, hố nhảy xa và nhảy cao. Mọi hình ảnh chèn vào đều tự lưu nháp và xuất thẳng vào tệp Word. Bước bốn: Chuyển sang thẻ Kế hoạch Tuần bảy cột để xem lịch giảng dạy, tải tệp kế hoạch tuần của trường lên hoặc chọn các khối cần gộp hồ sơ. Bước năm: Chọn bố cục Chuẩn Công văn năm năm một hai hoặc Kẻ bảng hai cột, sau đó bấm Tải tệp Word Đốc Ích từng tiết, bấm Tải Trọn Tuần gộp nhiều khối, hoặc bấm Tạo Slide Tương Tác Pê Pê Tê Ích để trình chiếu trực quan ngay trên lớp!',
    dialogueTurns: [
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Minh Anh (Nữ)',
        text: 'Xin chào quý thầy cô cấp Trung học cơ sở! Để làm chủ ngay phòng soạn bài lớp sáu đến lớp chín chuẩn Công văn năm năm một hai này, tụi mình cùng đi qua năm bước rất gọn nhé Quốc Bảo!'
      },
      {
        speaker: 'QuocBao',
        speakerLabel: 'Quốc Bảo (Nam)',
        text: 'Bước một, ở thanh điều khiển ngay bên dưới, thầy cô chọn Khối sáu, bảy, tám hay chín; chọn Tuần học từ một đến ba mươi lăm; chọn Tiết một hay Tiết hai; và chọn Môn thể thao tự chọn là Cầu lông, Bóng đá, Bóng rổ hoặc Đá cầu.'
      },
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Minh Anh (Nữ)',
        text: 'Bước hai, thầy cô nhập Tên trường Trung học cơ sở một lần và kiểm tra ngày tháng thực hiện. Ngày tháng tự động đồng bộ cho cả bốn khối và bảng Kế hoạch tuần luôn.'
      },
      {
        speaker: 'QuocBao',
        speakerLabel: 'Quốc Bảo (Nam)',
        text: 'Bước ba cực kỳ hữu ích: ngay tại mỗi hoạt động từ Hoạt động một đến Hoạt động bốn, thầy cô bấm nút Chèn Ảnh và Sơ đồ để gắn ảnh từ máy tính, kho Sơ đồ đội hình chuẩn giống Tiểu học hoặc sơ đồ sân đấu, đường chạy, hố nhảy xa trực tiếp vào giáo án.'
      },
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Minh Anh (Nữ)',
        text: 'Bước bốn, mở thẻ Kế hoạch Tuần bảy cột để rà soát lịch dạy các lớp hoặc chọn các khối muốn gộp thành một bộ hồ sơ tuần.'
      },
      {
        speaker: 'QuocBao',
        speakerLabel: 'Quốc Bảo (Nam)',
        text: 'Cuối cùng là bước năm: chọn bố cục Chuẩn Công văn năm năm một hai hay Bảng hai cột, rồi bấm Tải tệp Word Đốc Ích kèm đầy đủ ảnh và sơ đồ, hoặc bấm Tạo Slide Tương Tác Pê Pê Tê Ích trình chiếu trên lớp!'
      }
    ]
  },
  {
    id: 'tab_thpt_studio',
    tabId: 'tab-thpt-studio',
    stepNumber: 'THPT',
    title: 'Hướng dẫn chi tiết Phân hệ THPT (Lớp 10–12 · 5 Môn Tự Chọn)',
    shortTitle: 'THPT 10–12 · CV 5512',
    estimatedDuration: '~85 giây',
    summary: 'Chọn 5 môn tự chọn THPT, khối 10–12, tuần 1–35, chèn ảnh/sơ đồ chiến thuật vào 4 hoạt động CV 5512, KHT tuần và xuất Word/Slide.',
    monologueText:
      'Chào mừng quý thầy cô đến với Phân hệ Trung học phổ thông lớp mười, mười một và mười hai chuẩn Công văn năm năm một hai! Thầy cô thực hiện theo năm bước rõ ràng sau để hoàn thiện hồ sơ bài dạy chuyên sâu chỉ trong vài phút. Bước một: Ở hàng nút trên cùng, chọn Môn thể thao tự chọn theo bộ sách Kết nối tri thức gồm Bóng chuyền, Cầu lông, Bóng đá, Bóng rổ hoặc Đá cầu. Bước hai: Chọn Khối lớp mười, mười một hay mười hai; chọn Tuần học từ tuần một đến tuần ba mươi lăm; chọn Tiết một hoặc Tiết hai trong tuần; và chọn kiểu bố cục Chuẩn Công văn năm năm một hai hoặc Kẻ bảng hai cột. Hệ thống tự động đồng bộ tên trường Trung học phổ thông, ngày tháng thực hiện và ngày ký duyệt theo tuần học. Bước ba: Xem chi tiết giáo án gồm Mục tiêu, Thiết bị, bốn hoạt động tiến trình dạy học và Điều chỉnh sau bài dạy. Khi cần tinh chỉnh nội dung kỹ thuật hay lượng vận động, bấm nút Chỉnh sửa giáo án. Đặc biệt, tại từng hoạt động từ Hoạt động một đến Hoạt động bốn, thầy cô bấm nút Chèn Ảnh và Sơ đồ để tải ảnh kỹ thuật từ máy tính, chọn kho Sơ đồ đội hình chuẩn giống Tiểu học, hoặc chèn sơ đồ sân Bóng chuyền, Cầu lông, Bóng đá, Bóng rổ, Đá cầu minh họa trực quan đội hình tập luyện và chiến thuật thi đấu. Bước bốn: Mở thẻ Kế hoạch Tuần bảy cột để rà soát lịch lên lớp các lớp khối mười, mười một, mười hai hoặc tải lên tệp kế hoạch tuần sẵn có. Bước năm: Bấm Tải tệp Word Đốc Ích từng tiết hoặc Tải Trọn Tuần gộp các khối đã chọn — mọi hình ảnh và sơ đồ đều được nhúng sắc nét chuẩn khổ A bốn — và đừng quên nút Tạo Slide Tương Tác Pê Pê Tê Ích để trình chiếu phân tích kỹ chiến thuật cho học sinh Trung học phổ thông!',
    dialogueTurns: [
      {
        speaker: 'QuocBao',
        speakerLabel: 'Quốc Bảo (Nam)',
        text: 'Xin chào quý thầy cô cấp Trung học phổ thông! Cùng tụi mình xem nhanh năm bước thao tác chuẩn xác trên Phòng soạn giáo án lớp mười, mười một, mười hai này nhé Minh Anh!'
      },
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Minh Anh (Nữ)',
        text: 'Bước một, ngay hàng trên cùng thầy cô bấm chọn đúng Môn thể thao tự chọn mình phụ trách trong năm môn: Bóng chuyền, Cầu lông, Bóng đá, Bóng rổ hoặc Đá cầu.'
      },
      {
        speaker: 'QuocBao',
        speakerLabel: 'Quốc Bảo (Nam)',
        text: 'Bước hai, chọn Khối lớp mười, mười một hay mười hai, chọn Tuần học từ một đến ba mươi lăm và Tiết một hoặc Tiết hai. Hệ thống tự động nạp đủ bốn hoạt động Công văn năm năm một hai và đồng bộ ngày tháng thực hiện.'
      },
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Minh Anh (Nữ)',
        text: 'Bước ba rất nổi bật: ngay trên từng hoạt động, thầy cô bấm nút Chèn Ảnh và Sơ đồ để gắn ảnh kỹ thuật từ máy tính, chọn Sơ đồ đội hình chuẩn giống Tiểu học hoặc chèn sơ đồ sân đấu Bóng chuyền, Cầu lông, Bóng đá, Bóng rổ, Đá cầu.'
      },
      {
        speaker: 'QuocBao',
        speakerLabel: 'Quốc Bảo (Nam)',
        text: 'Bước bốn, kiểm tra thẻ Kế hoạch Tuần bảy cột để đồng bộ danh sách lớp dạy và tick chọn các khối cần gộp vào hồ sơ tuần.'
      },
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Minh Anh (Nữ)',
        text: 'Và bước năm: bấm Tải tệp Word Đốc Ích khổ A bốn có sẵn trọn bộ ảnh sơ đồ, hoặc bấm Tạo Slide Tương Tác Pê Pê Tê Ích với bố cục phân tích kỹ chiến thuật chuyên sâu dành riêng cho học sinh Trung học phổ thông!'
      }
    ]
  }
];

export const DEMO_LESSON_AUDIO_CHAPTERS: TabAudioGuideChapter[] = [
  {
    id: 'demo-vuon-tho-teach-qh2',
    tabId: 'demo-vuon-tho-teach',
    stepNumber: 'Demo',
    title: 'Thầy Quốc Hưng hướng dẫn kỹ thuật Động tác Vươn thở',
    shortTitle: 'Động tác Vươn thở',
    estimatedDuration: '~34 giây',
    summary: 'Phân tích tư thế chuẩn bị, nhịp 1–8 chuẩn SGK (chân, tay, bàn tay úp, nhịp thở).',
    monologueText:
      'Chào các em! Thầy Quốc Hưng đây. Hôm nay trời mưa, thầy trò mình cùng tập ngay trong lớp học nhé. Các em đứng gọn cạnh bàn, giữ khoảng cách an toàn. Chúng ta học Động tác Vươn thở. Tư thế chuẩn bị: đứng nghiêm, mắt nhìn thẳng. Nhịp một: bước chân trái sang ngang rộng bằng vai, đồng thời đưa hai tay lên cao chếch hình chữ Vê, lòng bàn tay hướng vào nhau, ngửa đầu nhẹ và hít sâu bằng mũi. Nhịp hai: giữ nguyên chân đứng rộng bằng vai, hai tay chuyển động vòng sang hai bên xuống bắt chéo phía trước bụng, cúi đầu và thở ra từ từ bằng miệng. Nhịp ba: giữ nguyên chân rộng bằng vai, đưa hai tay dang ngang cao bằng vai, bàn tay úp, mở rộng lồng ngực và hít thật sâu. Nhịp bốn: thu chân trái về tư thế chuẩn bị đứng nghiêm, hạ tay sát đùi, thở ra nhẹ nhàng. Nhịp năm, sáu, bảy, tám làm giống nhịp một, hai, ba, bốn nhưng đổi sang chân phải nhé!',
    dialogueTurns: [
      {
        speaker: 'QuocBao',
        speakerLabel: 'Thầy Quốc Hưng',
        text: 'Chào cả lớp! Thầy Quốc Hưng đây. Hôm nay trời mưa, chúng ta cùng tập Động tác Vươn thở ngay tại chỗ cạnh bàn học nhé. Tư thế chuẩn bị: đứng nghiêm!'
      },
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Cô Minh Anh',
        text: 'Nhịp một, bước chân trái sang ngang rộng bằng vai, đồng thời đưa hai tay lên cao chếch chữ Vê, hít thật sâu bằng mũi.'
      },
      {
        speaker: 'QuocBao',
        speakerLabel: 'Thầy Quốc Hưng',
        text: 'Nhịp hai, giữ nguyên hai chân rộng bằng vai, hai tay vòng sang hai bên xuống bắt chéo trước bụng, cúi đầu và thở ra chậm bằng miệng.'
      },
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Cô Minh Anh',
        text: 'Nhịp ba, hai tay dang ngang bàn tay úp, chân vẫn giữ rộng bằng vai, hít sâu. Nhịp bốn, thu chân trái về tư thế chuẩn bị thở ra. Nhịp năm đến tám đổi sang chân phải nhé!'
      }
    ]
  },
  {
    id: 'demo-vuon-tho-cadence-qh2',
    tabId: 'demo-vuon-tho-cadence',
    stepNumber: 'Demo',
    title: 'Thầy Quốc Hưng hô khẩu lệnh tập Động tác Vươn thở (2 lần 8 nhịp)',
    shortTitle: 'Hô nhịp 2x8',
    estimatedDuration: '~28 giây',
    summary: 'Khẩu lệnh chuẩn GDTC hô 2 lần 8 nhịp đều đặn để cả lớp tập đồng loạt theo màn hình.',
    monologueText:
      'Cả lớp chú ý! Tư thế chuẩn bị... Động tác Vươn thở, bắt đầu! Một... bước chân trái, tay chữ Vê hít sâu... Hai... giữ chân, chéo tay thở ra... Ba... dang ngang bàn tay úp, hít vào... Bốn... về chuẩn bị... Năm... đổi chân phải hít sâu... Sáu... giữ chân, cúi đầu thở ra... Bảy... dang ngang bàn tay úp, hít vào... Tám... thu chân phải về chuẩn bị... Hai... vươn cao... Hai... thở đều... Ba... dang ngang úp tay... Bốn... về nghiêm... Năm... đổi chân phải... Sáu... thở hết... Bảy... dang ngang hít sâu... Tám... Thôi! Cả lớp vỗ tay khen mình nào!',
    dialogueTurns: [
      {
        speaker: 'QuocBao',
        speakerLabel: 'Thầy Quốc Hưng',
        text: 'Cả lớp sẵn sàng! Động tác Vươn thở, hai lần tám nhịp, bắt đầu! Một... chân trái hít sâu... Hai... giữ chân thở ra... Ba... dang ngang bàn tay úp... Bốn... về chuẩn bị!'
      },
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Cô Minh Anh',
        text: 'Năm... đổi chân phải... Sáu... giữ chân thở ra... Bảy... dang ngang bàn tay úp... Tám... về chuẩn bị! Lần hai đều hơn nào: Hai... Hai... Ba... Bốn... Năm... Sáu... Bảy... Tám... Thôi! Tuyệt vời!'
      }
    ]
  }
];

export const INTRO_AUDIO_CHAPTERS_EN: IntroAudioChapter[] = [
  {
    id: 'overview',
    order: 1,
    title: 'PE SmartPlan 2.0 Overview — Complete K–12 Physical Education Studio',
    shortTitle: '1. K–12 Overview',
    estimatedDuration: '~65 sec',
    summary: 'Full tour of the K–12 PE planning ecosystem covering Primary, Middle, and High School workflows in one workspace.',
    monologueText:
      'Welcome to PE SmartPlan two point zero, an intelligent lesson planning and media studio built specifically for Physical Education teachers across Grades one through twelve. Whether you teach Primary PE in Grades one to five, Middle School PE in Grades six to nine, or High School elective sports in Grades ten to twelve, every grade band is available with one tap from the top level switcher and the left navigation rail. Inside PE SmartPlan, weekly schedules automatically track lesson numbers and teaching dates, while built-in four-phase lesson templates organize your Warm-up, Skill Exploration, Practice and Active Games, and Cool-down. You can insert crisp movement illustrations, drag-and-drop field formation diagrams, and safety adaptations directly into each row, then export clean A4 Microsoft Word documents, print-ready PDFs, or interactive rainy-day classroom TV slides in seconds.',
    dialogueTurns: [
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Claire',
        text: 'Welcome to PE SmartPlan two point zero! If you teach multiple grade levels every week, this workspace brings Primary, Middle, and High School PE planning together under one roof.'
      },
      {
        speaker: 'QuocBao',
        speakerLabel: 'Daniel',
        text: 'Exactly. With one click on the top bar, you can switch between Grades one to five, Grades six to nine, or Grades ten to twelve elective sports—and even copy a direct link to share a specific studio with colleagues.'
      },
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Claire',
        text: 'My favorite time-saver is how each plan automatically pairs structured four-phase activities with movement visuals, vector field formations, and differentiated cues.'
      },
      {
        speaker: 'QuocBao',
        speakerLabel: 'Daniel',
        text: 'And once you review your A4 sheet, one click exports a clean Word file, a print-ready PDF, or a classroom slideshow for rainy days.'
      }
    ]
  },
  {
    id: 'guide_primary',
    order: 2,
    title: 'Primary PE Studio (Grades 1–5) — 35-Week Planner & Visuals',
    shortTitle: '2. Primary PE (1–5)',
    estimatedDuration: '~65 sec',
    summary: 'How to pick Grade 1–5 and Week 1–35, attach exercise illustrations, customize drills, and export A4 plans.',
    monologueText:
      'Let us walk through the Primary Physical Education workflow for Grades one through five. Start in Tab five, the AI Lesson Planner. Choose your grade level, select any week from Week one to Week thirty-five, and pick Lesson one or Lesson two. The planner immediately builds a complete four-phase lesson with clear timing, teacher coaching cues, student formations, and inclusive adaptations for Emerging, Proficient, and Advanced learners. Need visual posture cards or a relay game? Click directly on any row to attach images from the Movement Visuals Bank, swap in an age-appropriate warm-up or game from Tab four, or draw a custom court setup in the Tactical Formation Studio. When finished, switch to Tab six to review the exact A4 layout, edit any cell inline, and print or download a clean Microsoft Word document.',
    dialogueTurns: [
      {
        speaker: 'QuocBao',
        speakerLabel: 'Daniel',
        text: 'For Primary PE teachers handling Grades one through five, Tab five is your main command center. Just pick your grade, week, and lesson slot.'
      },
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Claire',
        text: 'The planner fills in Warm-up, Skill Exploration, Practice, Active Games, and Cool-down automatically—complete with three-tier differentiation and inclusive safety notes.'
      },
      {
        speaker: 'QuocBao',
        speakerLabel: 'Daniel',
        text: 'You can also snap movement illustrations and custom field formation diagrams straight into the lesson table without fighting Word formatting.'
      },
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Claire',
        text: 'Then head to Tab six to double-check the A4 preview and export your polished Word or PDF lesson plan.'
      }
    ]
  },
  {
    id: 'guide_thcs',
    order: 3,
    title: 'Middle School PE Studio (Grades 6–9) — Skills, Drills & Formations',
    shortTitle: '3. Middle School (6–9)',
    estimatedDuration: '~60 sec',
    summary: 'Plan 45-minute Middle School units across Athletics, Gymnastics, Fitness, and team sports with tactical diagrams.',
    monologueText:
      'In the Middle School PE Studio for Grades six through nine, lessons are structured for forty-five minute periods with deeper technical progressions and tactical organization. Select your grade and sport unit—such as sprint starts, middle-distance pacing, long jump, gymnastics, volleyball, basketball, or soccer—and the studio generates clear learning objectives, equipment checklists, progressive drills, and formative assessment criteria. Every practice block includes tactical field formations like four-row stagger, partner lanes, station circuits, and relay grids so students transition smoothly outdoors or in the gym. You can customize drill repetitions, insert court diagrams, generate classroom slides, and export your full lesson plan to Word or PDF in one click.',
    dialogueTurns: [
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Claire',
        text: 'Middle School PE shifts from basic movement into real sport technique and fitness conditioning across Grades six to nine.'
      },
      {
        speaker: 'QuocBao',
        speakerLabel: 'Daniel',
        text: 'Inside the Middle School Studio, every forty-five minute plan organizes warm-up loads, technical cues, station drills, and clear safety checkpoints.'
      },
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Claire',
        text: 'Plus, teachers can attach clean tactical court diagrams and assessment rubrics right inside the A4 document.'
      },
      {
        speaker: 'QuocBao',
        speakerLabel: 'Daniel',
        text: 'It cuts weekly multi-grade prep down to just a few minutes while keeping instruction consistent and safe.'
      }
    ]
  },
  {
    id: 'guide_thpt',
    order: 4,
    title: 'High School PE Studio (Grades 10–12) — Elective Sports & Rubrics',
    shortTitle: '4. High School (10–12)',
    estimatedDuration: '~60 sec',
    summary: 'Design elective sport modules for Grades 10–12 including Basketball, Volleyball, Soccer, Badminton, and Athletics.',
    monologueText:
      'The High School PE Studio for Grades ten through twelve is tailored for elective sports pathways including Basketball, Volleyball, Soccer, Badminton, and Track and Field. Choose your grade level, elective sport, and unit focus to build structured sessions covering dynamic sport-specific warm-ups, tactical small-sided games, conditioning loads, and clear performance rubrics. Teachers can annotate court spacing, offensive and defensive rotations, and differentiated coaching feedback directly inside the studio. When you are ready for class or department review, export a print-ready A4 Word document or launch the slideshow view to brief student captains on a classroom screen before stepping onto the court.',
    dialogueTurns: [
      {
        speaker: 'QuocBao',
        speakerLabel: 'Daniel',
        text: 'High School PE centers around elective sports mastery—Basketball, Volleyball, Soccer, Badminton, and Athletics.'
      },
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Claire',
        text: 'In the High School Studio, you pick your sport module and lesson sequence, and get sport-specific warm-ups, small-sided tactical drills, and measurable scoring rubrics.'
      },
      {
        speaker: 'QuocBao',
        speakerLabel: 'Daniel',
        text: 'I love projecting the court formations and tactical arrows on a screen before heading outside—it saves five minutes of explanation on the field.'
      },
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Claire',
        text: 'And every plan exports cleanly to Word and PDF for your department portfolio.'
      }
    ]
  },
  {
    id: 'quick_guide',
    order: 5,
    title: 'Visuals, Tactical Formation Studio & Rainy-Day TV Slides',
    shortTitle: '5. Visuals & Slides',
    estimatedDuration: '~60 sec',
    summary: 'Combine movement illustrations, drag-and-drop field diagrams, and indoor classroom TV presentations.',
    monologueText:
      'Great Physical Education relies on clear visual demonstration. PE SmartPlan includes three integrated visual tools. First, Tab one and Tab two let you crop crisp movement illustrations from PDFs or photos and browse hundreds of categorized exercise visuals. Second, the Tactical Formation Studio lets you drag and drop teachers, student rows, cones, balls, and movement arrows onto clean court or field templates, then insert them directly into any lesson activity. Third, whenever rain keeps your class indoors, open the Slideshow and Rainy-Day Coach view to project step-by-step posture cues, breathing rhythm counts, and active classroom routines on the classroom TV with zero extra preparation.',
    dialogueTurns: [
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Claire',
        text: 'Instead of drawing stick figures by hand, PE SmartPlan gives you a full Movement Visuals Bank and a drag-and-drop Tactical Formation Studio.'
      },
      {
        speaker: 'QuocBao',
        speakerLabel: 'Daniel',
        text: 'You can place cones, student lines, rotation arrows, and teacher viewpoints in seconds—and save your favorite formations to reuse all year.'
      },
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Claire',
        text: 'And when it rains outside, the Rainy-Day TV Slideshow turns your lesson into an interactive indoor session right on the classroom screen.'
      }
    ]
  },
  {
    id: 'tips',
    order: 6,
    title: 'Offline Readiness, Word/PDF Export & Backup Tips',
    shortTitle: '6. Offline & Export',
    estimatedDuration: '~55 sec',
    summary: 'Best practices for inline A4 editing, clean Microsoft Word downloads, offline usage, and cloud backups.',
    monologueText:
      'Here are three practical tips to get the most out of PE SmartPlan every week. First, configure your school header, department name, and teacher signature once in Settings so every A4 lesson plan auto-fills your institutional metadata. Second, use Tab six for quick inline edits directly on the A4 sheet before exporting to Microsoft Word or printing to PDF—your table columns, page breaks, and embedded diagrams stay neatly aligned. Third, all your saved lessons, custom templates, and cropped visuals are stored locally in your browser for reliable offline work, and you can export a single JSON backup file or sync with Google Drive anytime so your full school year archive is always safe.',
    dialogueTurns: [
      {
        speaker: 'QuocBao',
        speakerLabel: 'Daniel',
        text: 'Tip number one: set your school name, department, and teacher name once in Settings—every future lesson plan fills them in automatically.'
      },
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Claire',
        text: 'Tip number two: edit any detail directly on the A4 preview in Tab six before clicking Word or PDF export so your layout stays crisp.'
      },
      {
        speaker: 'QuocBao',
        speakerLabel: 'Daniel',
        text: 'And tip number three: use Backup and Restore or Google Drive sync before switching computers so your entire year of PE lessons travels with you.'
      }
    ]
  }
];

export const TAB_AUDIO_GUIDE_CHAPTERS_EN: TabAudioGuideChapter[] = [
  {
    id: 'tab_scan',
    tabId: 'tab-scan',
    stepNumber: 'Tab 1',
    title: 'Tab 1 Guide — Visual & Textbook Scanner',
    shortTitle: 'Tab 1 · Scanner',
    estimatedDuration: '~45 sec',
    summary: 'Upload PDFs or images, crop clean exercise illustrations, and file them directly into your Movement Visuals Bank.',
    monologueText:
      'Welcome to Tab one, the Visual and Textbook Scanner. Upload any PE handbook page, PDF guide, or movement photo from your device. Draw a clean crop box around each exercise posture or drill diagram, give it a clear title and grade tag, and save it directly into your Movement Visuals Bank in Tab two. Once saved, you can attach those cropped illustrations to any lesson row in Tab five with a single click.',
    dialogueTurns: [
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Claire',
        text: 'Tab one makes digitizing your own PE diagrams effortless—just load a PDF or photo and drag to crop the exact movement.'
      },
      {
        speaker: 'QuocBao',
        speakerLabel: 'Daniel',
        text: 'Tag it by grade and category, click Save, and it is immediately ready to insert into any weekly lesson plan.'
      }
    ]
  },
  {
    id: 'tab_img_library',
    tabId: 'tab-img-library',
    stepNumber: 'Tab 2',
    title: 'Tab 2 Guide — Movement Visuals Bank',
    shortTitle: 'Tab 2 · Visuals Bank',
    estimatedDuration: '~45 sec',
    summary: 'Search, filter, preview, and organize categorized exercise illustrations across warm-ups, skills, and active games.',
    monologueText:
      'Welcome to Tab two, your Movement Visuals Bank. Use the grade filter, category tabs, and instant search box to find clear illustrations for warm-ups, gymnastics postures, athletics drills, and active games. You can preview any card in full detail, upload your own school gym photos, or select visuals to attach straight into your active lesson plan and classroom slides.',
    dialogueTurns: [
      {
        speaker: 'QuocBao',
        speakerLabel: 'Daniel',
        text: 'Tab two keeps all your movement illustrations organized by grade and topic so you never waste time hunting through folders.'
      },
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Claire',
        text: 'Filter by skill or search by keyword, inspect the visual card, and drop it right into your lesson or rainy-day slideshow.'
      }
    ]
  },
  {
    id: 'tab_extract',
    tabId: 'tab-extract',
    stepNumber: 'Tab 3',
    title: 'Tab 3 Guide — Master Sample Templates',
    shortTitle: 'Tab 3 · Templates',
    estimatedDuration: '~45 sec',
    summary: 'Inspect and customize the four-column PE lesson blueprint that powers automated weekly plan generation.',
    monologueText:
      'Welcome to Tab three, Master Sample Templates. Here you can inspect the four-column PE lesson blueprint—Activity Content, Time and Load, Teacher Actions, and Student Formations—that guides every generated lesson. Customize phrasing, warm-up routines, or safety reminders in the master template once, and your preferred teaching style will flow cleanly into new weekly plans.',
    dialogueTurns: [
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Claire',
        text: 'Tab three shows the exact four-column blueprint behind your weekly lessons—Content, Time and Load, Teacher Cues, and Student Formations.'
      },
      {
        speaker: 'QuocBao',
        speakerLabel: 'Daniel',
        text: 'Tweak your favorite warm-up or safety phrasing here once, and every new plan reflects your personal coaching standard.'
      }
    ]
  },
  {
    id: 'tab_library',
    tabId: 'tab-library',
    stepNumber: 'Tab 4',
    title: 'Tab 4 Guide — Drills & Games Scenarios',
    shortTitle: 'Tab 4 · Scenarios',
    estimatedDuration: '~45 sec',
    summary: 'Browse ready-to-teach warm-ups, skill progressions, relay games, and cool-down routines to insert into any lesson.',
    monologueText:
      'Welcome to Tab four, the Drills and Games Scenarios Library. Browse structured, classroom-tested routines grouped into Warm-up games, Skill progressions, Relay challenges, and Breathing cool-downs. Every scenario lists clear objectives, equipment needed, setup formations, rules, and safety tips. Click Insert to drop any drill or active game directly into your current lesson plan in Tab five.',
    dialogueTurns: [
      {
        speaker: 'QuocBao',
        speakerLabel: 'Daniel',
        text: 'Need a fresh relay game or a quick five-minute warm-up? Tab four gives you ready-to-run PE scenarios with rules and safety setups.'
      },
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Claire',
        text: 'Pick a scenario that fits your space and equipment, and insert it straight into your active lesson with one click.'
      }
    ]
  },
  {
    id: 'tab_generator',
    tabId: 'tab-generator',
    stepNumber: 'Tab 5',
    title: 'Tab 5 Guide — AI Lesson Planner (Grades 1–5)',
    shortTitle: 'Tab 5 · Planner',
    estimatedDuration: '~55 sec',
    summary: 'Select Grade 1–5 and Week 1–35, generate structured 4-phase lessons, attach visuals/diagrams, and refine cues live.',
    monologueText:
      'Welcome to Tab five, the AI Lesson Planner—your main workspace for building weekly Primary PE lessons. Start at the top by selecting your Grade from one to five, your Week from one to thirty-five, and Lesson one or two. Click Generate to build a complete four-phase lesson with timing, teacher coaching cues, student formations, and inclusive three-tier differentiation. From here, you can edit any block live, attach movement visuals from Tab two, insert custom court diagrams from the Tactical Formation Studio, or save the lesson to your Weekly Library before exporting in Tab six.',
    dialogueTurns: [
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Claire',
        text: 'Tab five is where your weekly plan comes together. Pick your Grade, Week, and Lesson slot, then generate a full four-phase PE plan in seconds.'
      },
      {
        speaker: 'QuocBao',
        speakerLabel: 'Daniel',
        text: 'Every row can be edited live, enriched with movement cards or tactical field diagrams, and saved directly to your Weekly Library.'
      }
    ]
  },
  {
    id: 'tab_export',
    tabId: 'tab-export',
    stepNumber: 'Tab 6',
    title: 'Tab 6 Guide — A4 Preview, Word & PDF Export',
    shortTitle: 'Tab 6 · A4 & Export',
    estimatedDuration: '~50 sec',
    summary: 'Review the print-ready A4 sheet, edit any cell directly on the page, and export Microsoft Word or PDF cleanly.',
    monologueText:
      'Welcome to Tab six, A4 Preview and Export. What you see on screen is your exact print-ready A4 lesson sheet, complete with institutional headers, four-column activity tables, embedded movement visuals, and tactical formations. Click inside any cell to make quick last-minute wording adjustments right on the page. When everything looks sharp, click Export Word to download a clean editable document, click Print PDF for instant binder-ready copies, or open Presentation mode for classroom TV display.',
    dialogueTurns: [
      {
        speaker: 'QuocBao',
        speakerLabel: 'Daniel',
        text: 'Tab six gives you a live A4 preview of your finished lesson plan—including headers, visuals, and court formations.'
      },
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Claire',
        text: 'Click directly on any text to polish it inline, then export Microsoft Word or print to PDF with one click.'
      }
    ]
  },
  {
    id: 'tab_template_lab',
    tabId: 'tab-template-lab',
    stepNumber: 'Tab 7',
    title: 'Tab 7 Guide — Custom Template Lab',
    shortTitle: 'Tab 7 · Template Lab',
    estimatedDuration: '~45 sec',
    summary: 'Customize column layouts, institutional headers, and grading rubrics to match your school district format.',
    monologueText:
      'Welcome to Tab seven, the Custom Template Lab. Every school and district has its own preferred lesson plan format. Use this lab to customize header fields, toggle extra sections like equipment lists or safety reflections, adjust column widths, and save reusable templates. Once saved, apply your custom template across any grade level so every exported Word and PDF document matches your school standard automatically.',
    dialogueTurns: [
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Claire',
        text: 'Need your lesson plan to match a specific school district or international curriculum format? Tab seven lets you tailor headers, columns, and rubric blocks.'
      },
      {
        speaker: 'QuocBao',
        speakerLabel: 'Daniel',
        text: 'Save your layout once, and every future export follows your school template automatically.'
      }
    ]
  },
  {
    id: 'tab_feedback',
    tabId: 'tab-feedback',
    stepNumber: 'Tab 8',
    title: 'Tab 8 Guide — Global PE Community Feedback',
    shortTitle: 'Tab 8 · Feedback',
    estimatedDuration: '~40 sec',
    summary: 'Share ideas, request new sports units or drills, and connect with the PE SmartPlan development team.',
    monologueText:
      'Welcome to Tab eight, Community Feedback. PE SmartPlan grows directly from real ideas shared by Physical Education teachers. Use this space to request new sport units, suggest custom lesson templates, report any formatting issue, or share tips that worked well with your students. Every note helps make the studio faster and more practical for PE educators everywhere.',
    dialogueTurns: [
      {
        speaker: 'QuocBao',
        speakerLabel: 'Daniel',
        text: 'Have a sport unit, game idea, or export tweak you would love to see? Drop a quick note in Tab eight.'
      },
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Claire',
        text: 'Teacher feedback directly shapes new drills, visuals, and workflow upgrades in PE SmartPlan.'
      }
    ]
  },
  {
    id: 'tab_thcs_studio',
    tabId: 'tab-thcs-studio',
    stepNumber: 'Grades 6–9',
    title: 'Middle School PE Studio Guide (Grades 6–9)',
    shortTitle: 'Middle School (6–9)',
    estimatedDuration: '~55 sec',
    summary: 'Plan 45-minute Middle School lessons with technical progressions, station drills, court diagrams, and Word/PDF export.',
    monologueText:
      'Welcome to the Middle School PE Studio for Grades six through nine. Select your grade level, unit topic, and lesson number from the control panel to build a complete forty-five minute lesson plan. Each plan organizes dynamic warm-ups, progressive skill drills, station practice rotations, game applications, and formative evaluation criteria. You can customize drill timing, attach vector field formations, launch classroom slides, and export clean Word or PDF sheets ready for teaching or department review.',
    dialogueTurns: [
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Claire',
        text: 'Inside the Middle School Studio for Grades six to nine, select your grade, sport unit, and lesson number to generate a full forty-five minute plan.'
      },
      {
        speaker: 'QuocBao',
        speakerLabel: 'Daniel',
        text: 'Add tactical field formations, tune drill intensities, and export a print-ready A4 Word or PDF document in one click.'
      }
    ]
  },
  {
    id: 'tab_thpt_studio',
    tabId: 'tab-thpt-studio',
    stepNumber: 'Grades 10–12',
    title: 'High School PE Studio Guide (Grades 10–12)',
    shortTitle: 'High School (10–12)',
    estimatedDuration: '~55 sec',
    summary: 'Build elective sports lessons for Grades 10–12 with tactical small-sided games, conditioning loads, and scoring rubrics.',
    monologueText:
      'Welcome to the High School PE Studio for Grades ten through twelve. Choose your grade and elective sport—such as Basketball, Volleyball, Soccer, Badminton, or Athletics—to structure high-energy training sessions. Every plan includes sport-specific warm-ups, tactical drills, small-sided game scenarios, conditioning loads, and performance rubrics. Customize any coaching cue, insert court rotation diagrams, present tactical slides to your class, and export crisp Word or PDF plans in seconds.',
    dialogueTurns: [
      {
        speaker: 'QuocBao',
        speakerLabel: 'Daniel',
        text: 'Welcome to the High School PE Studio for Grades ten to twelve. Pick your elective sport and unit to generate tactical sessions and scoring rubrics.'
      },
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Claire',
        text: 'Customize court formations, review the A4 layout, and download Word or PDF plans—or project slides right onto your classroom screen.'
      }
    ]
  }
];

export const TAB_ID_TO_AUDIO_CHAPTER_MAP: Record<string, TabAudioGuideChapter> =
  TAB_AUDIO_GUIDE_CHAPTERS.reduce(
    (acc, ch) => {
      acc[ch.tabId] = ch;
      return acc;
    },
    {} as Record<string, TabAudioGuideChapter>
  );

export const TAB_ID_TO_AUDIO_CHAPTER_MAP_EN: Record<string, TabAudioGuideChapter> =
  TAB_AUDIO_GUIDE_CHAPTERS_EN.reduce(
    (acc, ch) => {
      acc[ch.tabId] = ch;
      return acc;
    },
    {} as Record<string, TabAudioGuideChapter>
  );

export function getIntroAudioChapters(lang: AudioGuideLang = 'vi'): IntroAudioChapter[] {
  return lang === 'en' ? INTRO_AUDIO_CHAPTERS_EN : INTRO_AUDIO_CHAPTERS;
}

export function getTabAudioGuideChapter(
  tabId: string,
  lang: AudioGuideLang = 'vi'
): TabAudioGuideChapter | undefined {
  if (lang === 'en') {
    return TAB_ID_TO_AUDIO_CHAPTER_MAP_EN[tabId] || TAB_ID_TO_AUDIO_CHAPTER_MAP[tabId];
  }
  return TAB_ID_TO_AUDIO_CHAPTER_MAP[tabId];
}

export function getIntroAudioChapter(
  chapterId: string,
  lang: AudioGuideLang = 'vi'
): AnyAudioGuideChapter | undefined {
  if (lang === 'en') {
    return (
      INTRO_AUDIO_CHAPTERS_EN.find((c) => c.id === chapterId) ||
      TAB_AUDIO_GUIDE_CHAPTERS_EN.find((c) => c.id === chapterId || c.tabId === chapterId) ||
      INTRO_AUDIO_CHAPTERS.find((c) => c.id === chapterId) ||
      TAB_AUDIO_GUIDE_CHAPTERS.find((c) => c.id === chapterId || c.tabId === chapterId) ||
      DEMO_LESSON_AUDIO_CHAPTERS.find((c) => c.id === chapterId || c.tabId === chapterId)
    );
  }
  return (
    INTRO_AUDIO_CHAPTERS.find((c) => c.id === chapterId) ||
    TAB_AUDIO_GUIDE_CHAPTERS.find((c) => c.id === chapterId || c.tabId === chapterId) ||
    DEMO_LESSON_AUDIO_CHAPTERS.find((c) => c.id === chapterId || c.tabId === chapterId)
  );
}
