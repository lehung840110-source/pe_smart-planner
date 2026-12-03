export type IntroVoiceMode = 'female' | 'male' | 'dialogue';

export interface IntroDialogueTurn {
  speaker: 'MinhAnh' | 'QuocBao';
  speakerLabel: string;
  text: string;
}

export interface IntroAudioChapter {
  id: 'overview' | 'highlights' | 'quick_guide' | 'tips';
  order: number;
  title: string;
  shortTitle: string;
  estimatedDuration: string;
  summary: string;
  monologueText: string;
  dialogueTurns: IntroDialogueTurn[];
}

export const INTRO_AUDIO_SCRIPT_VERSION = 'v1';

export const INTRO_VOICE_OPTIONS: Array<{
  id: IntroVoiceMode;
  label: string;
  persona: string;
  badge: string;
  description: string;
}> = [
  {
    id: 'female',
    label: 'Giọng Nữ (25–30 tuổi)',
    persona: 'Minh Anh',
    badge: 'Trong trẻo · Tự nhiên',
    description: 'Giọng nữ trẻ 26 tuổi, phát âm tiếng Việt rõ ràng, truyền cảm, tốc độ vừa phải dễ nghe.'
  },
  {
    id: 'male',
    label: 'Giọng Nam (25–30 tuổi)',
    persona: 'Quốc Bảo',
    badge: 'Trầm ấm · Mạch lạc',
    description: 'Giọng nam trẻ 28 tuổi, trầm ấm, tự tin, nhấn nhá rõ ý theo phong cách hướng dẫn chuyên nghiệp.'
  },
  {
    id: 'dialogue',
    label: 'Đối thoại Nam – Nữ',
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

export function getIntroAudioChapter(chapterId: string): IntroAudioChapter | undefined {
  return INTRO_AUDIO_CHAPTERS.find((c) => c.id === chapterId);
}
