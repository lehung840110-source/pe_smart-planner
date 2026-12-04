export type IntroVoiceMode = 'female' | 'male' | 'dialogue';

export interface IntroDialogueTurn {
  speaker: 'MinhAnh' | 'QuocBao';
  speakerLabel: string;
  text: string;
}

export type IntroChapterId = 'overview' | 'highlights' | 'quick_guide' | 'tips';

export type TabGuideChapterId =
  | 'tab_scan'
  | 'tab_img_library'
  | 'tab_extract'
  | 'tab_library'
  | 'tab_generator'
  | 'tab_export'
  | 'tab_template_lab'
  | 'tab_feedback'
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

export const INTRO_AUDIO_SCRIPT_VERSION = 'v1';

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

export const INTRO_AUDIO_CHAPTERS: IntroAudioChapter[] = [
  {
    id: 'overview',
    order: 1,
    title: 'Giới thiệu tổng quan PE SmartPlan 2.0',
    shortTitle: '1. Tổng quan',
    estimatedDuration: '~35 giây',
    summary: 'Mục tiêu xây dựng, tác giả và triết lý soạn giáo án chuẩn GDPT 2018.',
    monologueText:
      'Xin chào quý thầy cô đến với PE SmartPlan hai chấm không, trợ lý thiết kế kế hoạch bài dạy Giáo dục Thể chất thông minh do thầy Lê Quốc Hưng, giáo viên Trường Tiểu học và Trung học cơ sở Nghĩa Hiệp xây dựng. Ứng dụng giúp thầy cô giảm tới tám mươi phần trăm thời gian soạn bài mỗi tuần, nhưng vẫn bám sát hoàn toàn Chương trình Giáo dục Phổ thông hai nghìn không trăm mười tám và chuẩn Công văn năm năm một hai. Không chỉ điền sẵn theo khuôn mẫu lặp lại, hệ thống tự động phân tích từng động tác, trò chơi và bài tập thể lực, làm rõ mục tiêu năng lực, phân hóa ba mức độ đánh giá và giảm tải phù hợp cho học sinh khuyết tật.',
    dialogueTurns: [
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Minh Anh (Nữ)',
        text: 'Chào thầy cô và chào Quốc Bảo! Hôm nay tụi mình sẽ giới thiệu nhanh PE SmartPlan hai chấm không, trợ lý soạn giáo án Giáo dục Thể chất rất được các thầy cô yêu thích.'
      },
      {
        speaker: 'QuocBao',
        speakerLabel: 'Quốc Bảo (Nam)',
        text: 'Đúng rồi Minh Anh. Ứng dụng này do thầy Lê Quốc Hưng, Trường Tiểu học và Trung học cơ sở Nghĩa Hiệp phát triển, giúp giáo viên tiết kiệm tới tám mươi phần trăm thời gian soạn bài mỗi tuần.'
      },
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Minh Anh (Nữ)',
        text: 'Điểm đặc biệt nhất là giáo án không hề lặp lại một mẫu cứng nhắc, mà phân tích sâu từng động tác, trò chơi và phân hóa rõ ba mức độ hoàn thành đúng tinh thần Công văn năm năm một hai.'
      },
      {
        speaker: 'QuocBao',
        speakerLabel: 'Quốc Bảo (Nam)',
        text: 'Chuẩn luôn! Kể cả phần giảm tải cho học sinh hòa nhập và chiến lược sáu C lấy học sinh làm trung tâm cũng được lồng ghép cực kỳ tự nhiên và chuẩn mực.'
      }
    ]
  },
  {
    id: 'highlights',
    order: 2,
    title: 'Điểm nổi bật & Tính năng đồng loạt 3 khối, 5 khối',
    shortTitle: '2. Tính năng nổi bật',
    estimatedDuration: '~40 giây',
    summary: 'Tự nhảy tiết PPCT theo tuần, chọn sửa đồng loạt 3–5 khối, kho ảnh SGK và Studio sơ đồ.',
    monologueText:
      'PE SmartPlan hai chấm không tích hợp trọn bộ phân phối chương trình ba mươi lăm tuần cho cả năm khối từ khối một đến khối năm. Khi thầy cô đổi tuần học, hệ thống tự động nhảy chính xác số tiết phân phối chương trình, tên bài sách giáo khoa và địa chỉ tích hợp tương ứng. Đặc biệt, thầy cô có thể chọn và sửa đồng loạt nhóm ba khối hoặc cả năm khối chỉ trong một thao tác, từ sinh giáo án, chỉnh sửa mục khởi động, hồi tĩnh, cho tới tìm và thay thế nội dung trên toàn bộ mười tiết trong tuần. Ngoài ra, ứng dụng còn có hơn ba trăm ảnh kỹ thuật sách giáo khoa chuẩn, Studio tự vẽ sơ đồ đội hình trực quan và thư viện lưu trữ giáo án ba mươi lăm tuần.',
    dialogueTurns: [
      {
        speaker: 'QuocBao',
        speakerLabel: 'Quốc Bảo (Nam)',
        text: 'Giáo viên thể chất tiểu học thường phải dạy cùng lúc ba khối, thậm chí cả năm khối. Vậy PE SmartPlan hai chấm không xử lý chuyện này ra sao hả Minh Anh?'
      },
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Minh Anh (Nữ)',
        text: 'Rất gọn luôn Quốc Bảo! Chỉ cần chọn tuần học, ứng dụng sẽ tự động nhảy đúng số tiết phân phối chương trình và tên bài sách giáo khoa cho tất cả các khối.'
      },
      {
        speaker: 'QuocBao',
        speakerLabel: 'Quốc Bảo (Nam)',
        text: 'Và mình còn thấy có chế độ chọn sửa đồng loạt cho ba khối hoặc cả năm khối mà không cần bấm từng khối riêng lẻ nữa.'
      },
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Minh Anh (Nữ)',
        text: 'Chính xác! Thầy cô chỉ cần một cú bấm để sinh đồng loạt, chèn nội dung khởi động hay hồi tĩnh chung, gắn hơn ba trăm ảnh kỹ thuật và vẽ sơ đồ đội hình ngay trong ứng dụng.'
      }
    ]
  },
  {
    id: 'quick_guide',
    order: 3,
    title: 'Hướng dẫn nhanh 5 bước soạn và xuất giáo án',
    shortTitle: '3. Hướng dẫn 5 bước',
    estimatedDuration: '~45 giây',
    summary: 'Quy trình 5 bước khép kín từ chọn tuần, sinh đồng loạt đến xuất file Word chuẩn A4.',
    monologueText:
      'Để soạn xong trọn bộ giáo án tuần chỉ trong vài phút, thầy cô thực hiện theo năm bước đơn giản sau. Bước một: Mở thẻ Sinh Giáo Án, chọn tuần học cần soạn và tick nhanh nhóm ba khối hoặc cả năm khối. Bước hai: Bấm Sinh đồng loạt để hệ thống tự tạo đầy đủ bốn cột hoạt động kèm tranh kỹ thuật và sơ đồ đội hình chuẩn sách giáo khoa. Bước ba: Nếu muốn bổ sung hình ảnh riêng, thầy cô vào thẻ Quét sách giáo khoa điện tử để khoanh cắt ảnh hoặc mở Studio vẽ sơ đồ đội hình. Bước bốn: Chuyển sang thẻ Xem trước và Xuất in để kiểm tra bảng lịch giảng dạy bảy cột, rà soát địa chỉ tích hợp và chỉnh sửa trực tiếp nếu cần. Bước năm: Bấm Lưu tuần và Xuất tệp Word hoặc in Pê Đê Ép khổ A bốn sắc nét để nộp Ban giám hiệu ký duyệt.',
    dialogueTurns: [
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Minh Anh (Nữ)',
        text: 'Bây giờ tụi mình đi nhanh năm bước thực hành để thầy cô làm chủ ứng dụng ngay lần đầu nhé! Bước một là mở thẻ Sinh Giáo Án, chọn tuần học và nhóm ba khối hoặc năm khối.'
      },
      {
        speaker: 'QuocBao',
        speakerLabel: 'Quốc Bảo (Nam)',
        text: 'Sang bước hai, thầy cô chỉ việc bấm nút Sinh đồng loạt. Hệ thống sẽ tự điền chuẩn bảng bốn cột, gắn ảnh động tác và sơ đồ đội hình phù hợp từng khối lớp.'
      },
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Minh Anh (Nữ)',
        text: 'Còn bước ba thì sao nhỉ? Nếu thầy cô muốn thêm tranh minh họa riêng, chỉ cần mở thẻ Quét sách giáo khoa để khoanh vùng cắt ảnh hoặc vào Studio sơ đồ để kéo thả.'
      },
      {
        speaker: 'QuocBao',
        speakerLabel: 'Quốc Bảo (Nam)',
        text: 'Cuối cùng là bước bốn và bước năm: qua thẻ Xem trước để rà soát lịch tuần bảy cột, sửa nhanh trực tiếp rồi bấm xuất file Word khổ A bốn là sẵn sàng in nộp ký duyệt ngay!'
      }
    ]
  },
  {
    id: 'tips',
    order: 4,
    title: 'Mẹo thao tác nhanh và lưu trữ an toàn',
    shortTitle: '4. Mẹo sử dụng',
    estimatedDuration: '~30 giây',
    summary: 'Lưu nháp tự động, lịch sử phiên bản, thu gọn banner và tải cẩm nang PDF.',
    monologueText:
      'Một vài mẹo nhỏ giúp thầy cô làm việc thật thảnh thơi trên PE SmartPlan hai chấm không. Mọi chỉnh sửa của thầy cô đều được tự động lưu nháp và ghi lại trong Lịch sử phiên bản, nên thầy cô luôn có thể khôi phục bản hoàn hảo nhất bất cứ lúc nào. Khi cần không gian soạn bài rộng rãi hơn, hãy bấm nút Ẩn bảng tiêu đề ở góc trên. Thầy cô cũng có thể tải trọn bộ Cẩm nang hướng dẫn sử dụng bản Pê Đê Ép ngay trên trang này hoặc dùng nút sao lưu để đồng bộ dữ liệu an toàn giữa máy tính và điện thoại. Chúc quý thầy cô có những giờ dạy Giáo dục Thể chất thật hào hứng và hiệu quả!',
    dialogueTurns: [
      {
        speaker: 'QuocBao',
        speakerLabel: 'Quốc Bảo (Nam)',
        text: 'Trước khi kết thúc, tụi mình chia sẻ thêm vài mẹo nhỏ để thầy cô thao tác thật nhàn nhé. Đầu tiên là đừng lo mất bài, vì ứng dụng tự động lưu nháp và lưu cả lịch sử phiên bản.'
      },
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Minh Anh (Nữ)',
        text: 'Thêm nữa, nếu muốn màn hình rộng rãi hơn lúc chỉnh sửa bảng giáo án, thầy cô cứ bấm nút ẩn banner phía trên và mở menu công cụ gọn bên cạnh.'
      },
      {
        speaker: 'QuocBao',
        speakerLabel: 'Quốc Bảo (Nam)',
        text: 'Thầy cô cũng có thể tải bản Pê Đê Ép Cẩm nang hướng dẫn chi tiết ngay bên dưới để xem lại bất cứ lúc nào.'
      },
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Minh Anh (Nữ)',
        text: 'Chúc quý thầy cô soạn giáo án thật nhanh, thật chuẩn và luôn có những tiết học Giáo dục Thể chất tràn đầy năng lượng!'
      }
    ]
  }
];

export const TAB_AUDIO_GUIDE_CHAPTERS: TabAudioGuideChapter[] = [
  {
    id: 'tab_scan',
    tabId: 'tab-scan',
    stepNumber: '1',
    title: 'Hướng dẫn thao tác Tab 1: Quét & Bóc Tách Ảnh SGK',
    shortTitle: 'Tab 1 · Quét SGK',
    estimatedDuration: '~35 giây',
    summary: 'Tải file PDF/ảnh sách giáo khoa, khoanh vùng cắt động tác và phân đúng 6 nhóm ảnh.',
    monologueText:
      'Chào thầy cô đến với Tab một, Quét và Bóc tách ảnh sách giáo khoa. Để bổ sung tranh minh họa mới, thầy cô làm theo ba bước gọn nhẹ sau. Bước một: Bấm chọn tệp Pê Đê Ép sách giáo khoa điện tử hoặc tải ảnh trang sách lên màn hình. Bước hai: Dùng chuột hoặc ngón tay khoanh trực tiếp khung hình động tác cần lấy, sau đó đặt tên động tác và chọn đúng khối lớp cùng phân loại trong sáu thư mục như Khởi động, Hình thành kiến thức, Luyện tập, Trò chơi hay Hồi tĩnh. Bước ba: Bấm lưu vào kho ảnh, hoặc dùng nút làm sạch nền thông minh để ảnh sắc nét trước khi tự động gắn vào giáo án.',
    dialogueTurns: [
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Minh Anh (Nữ)',
        text: 'Chào thầy cô! Ở Tab một Quét sách giáo khoa này, nếu muốn tự cắt thêm tranh động tác riêng thì thao tác ra sao hả Quốc Bảo?'
      },
      {
        speaker: 'QuocBao',
        speakerLabel: 'Quốc Bảo (Nam)',
        text: 'Rất đơn giản Minh Anh! Bước một, thầy cô tải trang ảnh hoặc file Pê Đê Ép sách giáo khoa lên. Bước hai, kéo khung khoanh đúng hình động tác muốn cắt.'
      },
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Minh Anh (Nữ)',
        text: 'Nhớ chọn đúng khối lớp và một trong sáu nhóm phân loại như Khởi động, Luyện tập hay Trò chơi để lúc sinh giáo án hệ thống ghép chuẩn xác nhé thầy cô.'
      },
      {
        speaker: 'QuocBao',
        speakerLabel: 'Quốc Bảo (Nam)',
        text: 'Cuối cùng bấm Lưu ảnh là tranh sẽ vào thẳng Thư viện ảnh, sẵn sàng chèn vào mọi tiết dạy luôn!'
      }
    ]
  },
  {
    id: 'tab_img_library',
    tabId: 'tab-img-library',
    stepNumber: '2',
    title: 'Hướng dẫn thao tác Tab 2: Thư Viện Ảnh SGK',
    shortTitle: 'Tab 2 · Thư viện Ảnh',
    estimatedDuration: '~35 giây',
    summary: 'Lọc ảnh theo khối lớp và phân mục, tìm kiếm nhanh, tải ảnh mới hoặc dọn ảnh thừa.',
    monologueText:
      'Đây là Tab hai, Thư viện ảnh sách giáo khoa với hơn ba trăm hình ảnh kỹ thuật chuẩn đã phân sẵn cho năm khối. Để tìm ảnh nhanh, thầy cô chọn bộ lọc theo Khối lớp từ Khối một đến Khối năm, lọc theo nhóm hoạt động hoặc gõ tên động tác vào ô tìm kiếm phía trên. Thầy cô có thể bấm tải lên ảnh mới từ máy tính, điện thoại, chỉnh sửa lại tên gọi và thẻ phân loại, hoặc xóa những ảnh không dùng nữa. Mọi ảnh thầy cô thêm vào đây đều được lưu an toàn và tự động gợi ý khi soạn giáo án ở Tab năm.',
    dialogueTurns: [
      {
        speaker: 'QuocBao',
        speakerLabel: 'Quốc Bảo (Nam)',
        text: 'Tab hai này là kho báu tranh kỹ thuật với hơn ba trăm ảnh sẵn cho cả năm khối rồi. Thầy cô tìm nhanh bằng cách nào cho đỡ phải cuộn dài nhỉ?'
      },
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Minh Anh (Nữ)',
        text: 'Thầy cô chỉ cần bấm lọc đúng Khối lớp ở thanh trên cùng, chọn nhóm hoạt động như Khởi động hay Trò chơi, hoặc gõ vài chữ tên động tác vào ô tìm kiếm là hiện ra ngay.'
      },
      {
        speaker: 'QuocBao',
        speakerLabel: 'Quốc Bảo (Nam)',
        text: 'Thầy cô cũng có thể tải thêm ảnh riêng từ điện thoại, sửa lại tên thẻ hoặc xóa bớt ảnh trùng ngay trên từng khung hình.'
      },
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Minh Anh (Nữ)',
        text: 'Mọi thay đổi đều đồng bộ tức thì sang phần sinh giáo án, rất gọn và dễ quản lý!'
      }
    ]
  },
  {
    id: 'tab_extract',
    tabId: 'tab-extract',
    stepNumber: '3',
    title: 'Hướng dẫn thao tác Tab 3: Giáo Án Mẫu & Sửa Trực Tiếp',
    shortTitle: 'Tab 3 · Giáo án Mẫu',
    estimatedDuration: '~35 giây',
    summary: 'Mở giáo án chuẩn theo khối, tinh chỉnh từng hoạt động mẫu và lưu thành chuẩn riêng của bạn.',
    monologueText:
      'Chào thầy cô đến với Tab ba, Giáo án mẫu và sửa trực tiếp. Đây là nơi thầy cô xem và tùy biến bộ khung mẫu chuẩn Công văn năm năm một hai trước khi sinh bài hàng loạt. Thầy cô hãy chọn khối lớp hoặc nạp một tệp giáo án mẫu Word, Pê Đê Ép của nhà trường vào hệ thống. Sau đó, bấm trực tiếp vào từng ô nội dung hoạt động của giáo viên và học sinh để chỉnh sửa câu chữ theo phong cách riêng của mình. Khi ưng ý, bấm lưu mẫu để các tuần sau hệ thống kế thừa đúng định dạng và cách diễn đạt mà thầy cô mong muốn.',
    dialogueTurns: [
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Minh Anh (Nữ)',
        text: 'Nhiều thầy cô muốn giáo án mang đúng dấu ấn câu chữ và quy chuẩn riêng của trường mình. Tab ba Giáo án mẫu này giải quyết đúng nhu cầu đó luôn!'
      },
      {
        speaker: 'QuocBao',
        speakerLabel: 'Quốc Bảo (Nam)',
        text: 'Đúng vậy! Thầy cô chỉ cần mở bộ mẫu theo khối hoặc nạp file mẫu sẵn có của trường, rồi bấm trực tiếp vào từng ô cột để sửa lời dẫn của giáo viên và học sinh.'
      },
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Minh Anh (Nữ)',
        text: 'Sửa xong thầy cô nhớ bấm Lưu lại nhé, các tuần sau khi sinh giáo án hệ thống sẽ tự động kế thừa cấu trúc và lời văn chuẩn ấy.'
      }
    ]
  },
  {
    id: 'tab_library',
    tabId: 'tab-library',
    stepNumber: '4',
    title: 'Hướng dẫn thao tác Tab 4: Thư Viện Kịch Bản Giảng Dạy',
    shortTitle: 'Tab 4 · Kịch bản',
    estimatedDuration: '~35 giây',
    summary: 'Tra cứu, thêm mới và chỉnh sửa kịch bản khởi động, trò chơi vận động, hồi tĩnh dùng lại nhiều lần.',
    monologueText:
      'Đây là Tab bốn, Thư viện kịch bản giảng dạy dùng chung. Tại đây lưu sẵn các kịch bản chi tiết cho phần Khởi động, Trò chơi vận động, Bài tập thể lực và Hồi tĩnh để thầy cô tái sử dụng xuyên suốt cả năm học. Thầy cô có thể lọc theo loại hoạt động hoặc khối lớp, bấm vào nút thêm kịch bản mới để nhập các trò chơi sở trường của mình, hoặc sửa trực tiếp luật chơi, đội hình và định lượng thời gian. Mỗi khi chỉnh sửa xong, kịch bản mới sẽ sẵn sàng để chèn nhanh vào giáo án ở Tab năm và Tab sáu.',
    dialogueTurns: [
      {
        speaker: 'QuocBao',
        speakerLabel: 'Quốc Bảo (Nam)',
        text: 'Trong giờ Thể chất có rất nhiều trò chơi vận động và bài khởi động quen thuộc lặp lại giữa các khối. Tab bốn Thư viện kịch bản giúp ích thế nào hả Minh Anh?'
      },
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Minh Anh (Nữ)',
        text: 'Thay vì gõ đi gõ lại mỗi tuần, thầy cô chỉ cần lưu sẵn trò chơi, bài khởi động hay bài hồi tĩnh tâm đắc vào đây một lần duy nhất.'
      },
      {
        speaker: 'QuocBao',
        speakerLabel: 'Quốc Bảo (Nam)',
        text: 'Thầy cô có thể lọc nhanh theo nhóm, bấm Thêm kịch bản mới hoặc sửa trực tiếp luật chơi và thời lượng ngay tại chỗ, rồi gọi ra chèn vào giáo án chỉ bằng một chạm!'
      }
    ]
  },
  {
    id: 'tab_generator',
    tabId: 'tab-generator',
    stepNumber: '5',
    title: 'Hướng dẫn thao tác Tab 5: Sinh Giáo Án Tuần Mới',
    shortTitle: 'Tab 5 · Sinh Giáo án',
    estimatedDuration: '~45 giây',
    summary: 'Chọn tuần tự nhảy tiết PPCT, tick đồng loạt 3 khối hoặc 5 khối, sinh bài và sửa nhanh hàng loạt.',
    monologueText:
      'Chào thầy cô đến với Tab năm, trái tim của ứng dụng — Sinh Giáo Án Tuần Mới. Để soạn nhanh trọn tuần, thầy cô làm đúng ba bước sau. Bước một: Chọn Tuần học từ tuần một đến tuần ba mươi lăm ở thanh trên cùng; hệ thống sẽ tự động nhảy chính xác số tiết phân phối chương trình và tên bài sách giáo khoa cho tất cả các khối. Bước hai: Bấm nút chọn nhanh nhóm ba khối hoặc cả năm khối mà thầy cô đang giảng dạy, rồi bấm nút Sinh đồng loạt để tạo đầy đủ bảng bốn cột kèm ảnh kỹ thuật và sơ đồ đội hình. Bước ba: Nếu cần sửa chung phần khởi động, hồi tĩnh hoặc tìm và thay thế từ ngữ cho nhiều khối cùng lúc, hãy mở khung Chỉnh sửa đồng loạt ngay bên dưới rồi chuyển sang Tab sáu để xuất bản in.',
    dialogueTurns: [
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Minh Anh (Nữ)',
        text: 'Tab năm Sinh Giáo Án là nơi thầy cô thao tác nhiều nhất mỗi tuần. Điểm sướng nhất ở bản mới này là gì Quốc Bảo nhỉ?'
      },
      {
        speaker: 'QuocBao',
        speakerLabel: 'Quốc Bảo (Nam)',
        text: 'Thứ nhất là chỉ cần chọn Tuần học, ứng dụng tự động nhảy đúng số tiết phân phối chương trình và tên bài của cả năm khối, không lo lệch tiết.'
      },
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Minh Anh (Nữ)',
        text: 'Thứ hai là có nút tick chọn nhanh ba khối hoặc cả năm khối, bấm một lần Sinh đồng loạt là ra đủ toàn bộ mười tiết trong tuần kèm ảnh động tác và sơ đồ!'
      },
      {
        speaker: 'QuocBao',
        speakerLabel: 'Quốc Bảo (Nam)',
        text: 'Và nếu muốn sửa chung phần khởi động hay thay thế cụm từ trên nhiều khối một lúc, thầy cô chỉ việc dùng bảng Sửa đồng loạt ngay trong tab này là xong gọn!'
      }
    ]
  },
  {
    id: 'tab_export',
    tabId: 'tab-export',
    stepNumber: '6',
    title: 'Hướng dẫn thao tác Tab 6: Xem Trước, Xuất Word & In A4',
    shortTitle: 'Tab 6 · Xem & In Word',
    estimatedDuration: '~40 giây',
    summary: 'Rà soát bảng lịch tuần 7 cột, sửa trực tiếp trên bản xem trước, lưu thư viện và xuất Word/PDF A4.',
    monologueText:
      'Đây là Tab sáu, Xem trước, Xuất tệp Word và In khổ A bốn. Tại đây thầy cô sẽ nhìn thấy toàn bộ giáo án hoàn chỉnh giống hệt bản in nộp Ban giám hiệu, bao gồm bảng kế hoạch dạy học chung bảy cột và chi tiết từng tiết dạy. Thầy cô có thể bấm thẳng vào bất kỳ đoạn chữ, ảnh minh họa hay sơ đồ nào để chỉnh sửa trực tiếp, đổi ảnh khác hoặc vẽ lại sơ đồ đội hình ngay trên bản xem trước. Khi đã ưng ý, đừng quên bấm Lưu vào Thư viện ba mươi lăm tuần để lưu trữ lâu dài, sau đó bấm Xuất tệp Word hoặc In Pê Đê Ép khổ A bốn chuẩn căn lề.',
    dialogueTurns: [
      {
        speaker: 'QuocBao',
        speakerLabel: 'Quốc Bảo (Nam)',
        text: 'Sau khi sinh bài ở Tab năm xong, sang Tab sáu Xem và In Word này thầy cô cần chú ý ba nút quan trọng nhất nào Minh Anh?'
      },
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Minh Anh (Nữ)',
        text: 'Đầu tiên là thầy cô có thể bấm trực tiếp lên bảng xem trước để sửa nhanh câu chữ, đổi ảnh kỹ thuật hoặc chỉnh lại lịch tuần bảy cột ngay tại chỗ.'
      },
      {
        speaker: 'QuocBao',
        speakerLabel: 'Quốc Bảo (Nam)',
        text: 'Thứ hai là bấm nút Lưu tuần để cất giáo án gọn gàng vào Thư viện ba mươi lăm tuần, cần mở lại hay đối chiếu rất tiện.'
      },
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Minh Anh (Nữ)',
        text: 'Và cuối cùng là bấm Xuất file Word hoặc In Pê Đê Ép khổ A bốn sắc nét để gửi ký duyệt ngay lập tức!'
      }
    ]
  },
  {
    id: 'tab_template_lab',
    tabId: 'tab-template-lab',
    stepNumber: '7',
    title: 'Hướng dẫn thao tác Tab 7: Thử Nghiệm Mẫu Giáo Án Riêng',
    shortTitle: 'Tab 7 · Thử mẫu riêng',
    estimatedDuration: '~35 giây',
    summary: 'Tải giáo án Word/PDF của trường để phân tích cấu trúc bố cục và áp dụng thử không ảnh hưởng bản gốc.',
    monologueText:
      'Chào thầy cô đến với Tab bảy, Phòng thử nghiệm mẫu giáo án riêng. Nếu tổ chuyên môn hoặc nhà trường có biểu mẫu trình bày giáo án đặc thù khác với mẫu mặc định, thầy cô hãy tải tệp Word hoặc Pê Đê Ép mẫu của trường vào đây. Hệ thống sẽ tự động đọc hiểu cấu trúc tiêu đề, số cột bảng và bố cục ký duyệt để tạo thành một bản thiết kế mẫu mới của riêng bạn. Thầy cô có thể xem thử kết quả ngay trên màn hình và bấm Áp dụng mẫu này cho toàn ứng dụng mà hoàn toàn không làm ảnh hưởng đến dữ liệu giáo án cũ.',
    dialogueTurns: [
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Minh Anh (Nữ)',
        text: 'Quốc Bảo ơi, nếu trường của thầy cô yêu cầu khung bảng hay tiêu đề giáo án hơi khác một chút thì Tab bảy này giúp được gì?'
      },
      {
        speaker: 'QuocBao',
        speakerLabel: 'Quốc Bảo (Nam)',
        text: 'Quá chuẩn luôn Minh Anh! Thầy cô chỉ cần tải một file giáo án mẫu Word hoặc Pê Đê Ép của trường vào Tab bảy này.'
      },
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Minh Anh (Nữ)',
        text: 'Hệ thống sẽ tự động phân tích bố cục cột và khung ký duyệt để thầy cô xem thử trực tiếp. Ưng ý rồi mới bấm Áp dụng, rất an toàn vì không làm hỏng bản gốc!'
      }
    ]
  },
  {
    id: 'tab_feedback',
    tabId: 'tab-feedback',
    stepNumber: '8',
    title: 'Hướng dẫn thao tác Tab 8: Đánh Giá & Góp Ý',
    shortTitle: 'Tab 8 · Góp ý',
    estimatedDuration: '~30 giây',
    summary: 'Đánh giá mức độ hài lòng, gửi báo lỗi nhanh hoặc đề xuất tính năng mới trực tiếp tới tác giả.',
    monologueText:
      'Đây là Tab tám, Đánh giá và Góp ý gửi trực tiếp tới tác giả Lê Quốc Hưng. Nếu trong quá trình soạn giảng thầy cô gặp bất kỳ lỗi nhỏ nào, thiếu hình ảnh động tác, hay muốn đề xuất thêm tính năng mới cho bộ môn Giáo dục Thể chất, hãy chọn mức đánh giá sao, nhập ngắn gọn nội dung góp ý rồi bấm Gửi phản hồi. Mọi ý kiến đóng góp của thầy cô đều được ghi nhận để nâng cấp PE SmartPlan ngày càng thông minh và sát thực tế giảng dạy hơn. Cảm ơn quý thầy cô đã đồng hành!',
    dialogueTurns: [
      {
        speaker: 'QuocBao',
        speakerLabel: 'Quốc Bảo (Nam)',
        text: 'Cuối cùng là Tab tám Đánh giá và Góp ý. Trong quá trình sử dụng, nếu thầy cô muốn đề xuất thêm tính năng hay báo lỗi nhỏ thì cứ gửi ngay tại đây.'
      },
      {
        speaker: 'MinhAnh',
        speakerLabel: 'Minh Anh (Nữ)',
        text: 'Thầy cô chỉ cần chọn số sao đánh giá, viết vài dòng góp ý hoặc mô tả nhu cầu rồi bấm Gửi phản hồi là thông tin sẽ tới thẳng tác giả Lê Quốc Hưng để sớm cập nhật trong bản tiếp theo.'
      },
      {
        speaker: 'QuocBao',
        speakerLabel: 'Quốc Bảo (Nam)',
        text: 'Chúc quý thầy cô sử dụng PE SmartPlan thật thuận tay và tiết kiệm thật nhiều thời gian soạn bài!'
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

export const TAB_ID_TO_AUDIO_CHAPTER_MAP: Record<string, TabAudioGuideChapter> =
  TAB_AUDIO_GUIDE_CHAPTERS.reduce(
    (acc, ch) => {
      acc[ch.tabId] = ch;
      return acc;
    },
    {} as Record<string, TabAudioGuideChapter>
  );

export function getTabAudioGuideChapter(tabId: string): TabAudioGuideChapter | undefined {
  return TAB_ID_TO_AUDIO_CHAPTER_MAP[tabId];
}

export function getIntroAudioChapter(chapterId: string): AnyAudioGuideChapter | undefined {
  return (
    INTRO_AUDIO_CHAPTERS.find((c) => c.id === chapterId) ||
    TAB_AUDIO_GUIDE_CHAPTERS.find((c) => c.id === chapterId || c.tabId === chapterId) ||
    DEMO_LESSON_AUDIO_CHAPTERS.find((c) => c.id === chapterId || c.tabId === chapterId)
  );
}
