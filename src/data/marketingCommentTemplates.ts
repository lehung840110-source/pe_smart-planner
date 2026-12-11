export type CommentAngleId =
  | 'skeptic_verify'
  | 'features_deep'
  | 'older_busy_teacher'
  | 'engagement_poll'
  | 'cost_comparison';

export interface CommentAngleMeta {
  id: CommentAngleId;
  label: string;
  shortLabel: string;
  badgeClass: string;
  description: string;
}

export const COMMENT_ANGLE_META: CommentAngleMeta[] = [
  {
    id: 'skeptic_verify',
    label: 'Hỏi thẳng: "Có đúng như bài đăng?"',
    shortLabel: 'Kiểm chứng thật',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
    description: 'Giải tỏa nghi ngại thực tế, chứng minh miễn phí 120 ngày & không thu phí ẩn',
  },
  {
    id: 'features_deep',
    label: 'Hỏi sâu: "Ứng dụng làm được những gì?"',
    shortLabel: 'Chi tiết tính năng',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
    description: 'Làm rõ chỉnh sửa không vỡ bảng, ảnh 2K–4K, sơ đồ đội hình, video học liệu, offline',
  },
  {
    id: 'older_busy_teacher',
    label: 'Góc nhìn GV lớn tuổi / bận rộn / dùng ĐT',
    shortLabel: 'Dễ dùng mọi lứa tuổi',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    description: 'Trấn an thầy cô ngại công nghệ, thao tác 15 phút xong cả tuần',
  },
  {
    id: 'engagement_poll',
    label: 'Gợi mở Like · Thả tim · Chia sẻ · Comment',
    shortLabel: 'Kích tương tác',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    description: 'Câu hỏi khảo sát vui, kêu gọi thả tim, comment khối lớp & chia sẻ cho tổ chuyên môn',
  },
  {
    id: 'cost_comparison',
    label: 'So sánh chi phí & Giá trị cộng đồng',
    shortLabel: 'Chi phí & Giá trị',
    badgeClass: 'bg-purple-50 text-purple-700 border-purple-200',
    description: 'So sánh với mua mẫu 1 triệu tĩnh, nhấn mạnh bộ công cụ sáng tạo & tặng thiết bị vùng khó',
  },
];

export interface ExtendedCommentPair {
  id: string;
  angle: CommentAngleId;
  title: string;
  teacherPersona: string;
  teacherQuestion: string;
  pageReply: string;
  pinnedFanpageComment?: string;
  keywords: string[];
}

export const CURATED_EXTENDED_COMMENTS: ExtendedCommentPair[] = [
  {
    id: 'cmt_verify_real_1',
    angle: 'skeptic_verify',
    title: 'Có đúng như bài viết đăng không hay chỉ quảng cáo?',
    teacherPersona: 'Thầy Hùng – GV GDTC Tiểu học (thắc mắc thực tế)',
    teacherQuestion:
      'Thấy bài viết chia sẻ hay quá mà không biết thực tế dùng có đúng như quảng cáo không ạ? Trước em có thử vài chỗ toàn bắt nạp tiền trước hoặc tải về file Word bị nhảy trang, vỡ bảng tùm lum.',
    pageReply:
      'Dạ hoàn toàn dễ hiểu nỗi lo của thầy ạ! Vì vậy PE SmartPlan mở hẳn 120 ngày trải nghiệm miễn phí (không cần thẻ, không thu phí ẩn) để quý thầy cô tự tay vào tạo thử giáo án tuần mình đang dạy, bấm chỉnh bảng, chèn hình rồi xuất file Word A4 kiểm chứng trực tiếp.\n\nNếu thầy thấy đúng như bài viết chia sẻ, cho Fanpage xin 1 thả ❤️ và chia sẻ cho tổ chuyên môn cùng dùng thử nhé! Link trải nghiệm ngay: {{LINK}}',
    keywords: ['đúng', 'quảng cáo', 'vỡ bảng', 'word', 'miễn phí', '120 ngày', 'chỉnh sửa'],
  },
  {
    id: 'cmt_verify_table_2',
    angle: 'skeptic_verify',
    title: 'Xuất file Word ra có bị nhảy trang hay lệch cột không?',
    teacherPersona: 'Cô Lan – Tổ trưởng chuyên môn GDTC',
    teacherQuestion:
      'Cho mình hỏi thật: lúc chỉnh sửa thêm bớt dòng hoạt động của giáo viên và học sinh rồi xuất ra Word để in nộp BGH thì bảng biểu có bị xô lệch hay phải căn lề lại từ đầu không ạ?',
    pageReply:
      'Dạ đây chính là điểm mà tác giả PE SmartPlan chỉnh sửa hàng nghìn lần để xử lý triệt để đó cô ạ! Mọi bảng kế hoạch bài dạy (CV 2345 Tiểu học & CV 5512 THCS/THPT) đều được khóa khung chuẩn khổ giấy A4, tự động gộp ô gọn gàng nên cô thêm/bớt dòng hay chèn thêm ảnh động tác, sơ đồ đội hình xong xuất .DOCX là in nộp được luôn, không phải ngồi kéo lại từng đường kẻ.\n\nCô thử tạo ngay 1 tiết bất kỳ tại {{LINK}} rồi bình luận cảm nhận bên dưới để các thầy cô khác cùng tham khảo nhé! ❤️',
    keywords: ['bảng', 'vỡ bảng', 'word', 'chỉnh sửa', 'căn lề', 'cv 2345', 'cv 5512', 'in'],
  },
  {
    id: 'cmt_feat_overview_1',
    angle: 'features_deep',
    title: 'Tóm tắt nhanh: Ứng dụng làm được những gì cho GV GDTC?',
    teacherPersona: 'Thầy Minh – GV GDTC THCS',
    teacherQuestion:
      'Mình mới biết đến trang lần đầu. Admin cho hỏi cụ thể PE SmartPlan 2.0 làm được những gì ạ? Chỉ soạn giáo án thôi hay có kèm hình ảnh, sơ đồ với video minh họa không?',
    pageReply:
      'Dạ cảm ơn thầy đã quan tâm! PE SmartPlan 2.0 là bộ công cụ trọn gói dành riêng cho giáo viên GDTC cả 3 cấp (Tiểu học – THCS – THPT) gồm:\n✅ Tự động sinh giáo án theo tuần/học kỳ chuẩn CV 2345 & CV 5512, chỉnh sửa trực quan không vỡ bảng.\n✅ Quét & tái tạo hình ảnh động tác SGK sắc nét 2K–4K, tự chèn khớp đúng tên bài.\n✅ Xưởng vẽ sơ đồ đội hình & tạo Video sơ đồ chuyển động chuyên nghiệp.\n✅ Tạo Video học liệu & Giáo viên Ảo hướng dẫn động tác cho tiết trời mưa/dạy lớp.\n✅ Chạy mượt cả khi Offline và đồng bộ Google Drive, xuất PPT trình chiếu.\n\nThầy đang dạy khối nào comment bên dưới để Fanpage gửi hướng dẫn nhanh đúng cấp học nhé! Trải nghiệm miễn phí 120 ngày tại: {{LINK}}',
    pinnedFanpageComment:
      '📌 GÓC GIẢI ĐÁP NHANH CHO QUÝ THẦY CÔ MỚI XEM BÀI:\n\n❓ Ứng dụng làm được những gì?\n1️⃣ Tạo & chỉnh sửa giáo án GDTC cả 3 cấp chuẩn CV 2345 / 5512, xuất Word A4 không lo vỡ bảng.\n2️⃣ Kho hình ảnh động tác SGK 2K–4K & Xưởng vẽ sơ đồ đội hình, video sơ đồ chuyển động.\n3️⃣ Giáo viên Ảo & Video minh họa bài tập, chạy mượt cả khi Offline.\n\n❓ Có đúng miễn phí trải nghiệm không?\n👉 Tặng ngay 120 ngày đăng ký trải nghiệm miễn phí để thầy cô tự kiểm chứng thực tế!\n\n💬 Thầy cô đang dạy Khối mấy? Hãy thả ❤️ và comment số khối bên dưới (hoặc chia sẻ về tường lưu dùng dần) để Fanpage gửi mẹo tạo trọn bộ tuần mới chỉ trong 15 phút nhé!\n🔗 Trải nghiệm ngay: {{LINK}}',
    keywords: ['tính năng', 'làm được gì', 'sơ đồ', 'hình ảnh', 'video', 'offline', 'giáo án'],
  },
  {
    id: 'cmt_feat_diagram_2',
    angle: 'features_deep',
    title: 'Hỏi về chèn sơ đồ đội hình & hình ảnh động tác SGK',
    teacherPersona: 'Cô Thảo – GV GDTC lớp 1–5',
    teacherQuestion:
      'Mình ngại nhất là ngồi vẽ mấy cái sơ đồ đội hình hàng ngang, vòng tròn, chạy tiếp sức trên Word vì cứ gõ thêm chữ là hình chạy lung tung. Trên ứng dụng có tự vẽ sơ đồ với tự khớp hình SGK không ạ?',
    pageReply:
      'Dạ có luôn cô Thảo ơi! Trên PE SmartPlan cô chỉ cần chọn tên bài là hệ thống tự đối chiếu và chèn đúng hình ảnh động tác trong SGK/SGV sắc nét 2K–4K. Ngoài ra còn có Xưởng Sơ Đồ Đội Hình kéo-thả trực quan (có sẵn mũi tên, cọc tiêu, giáo viên, hàng học sinh, đóng khung không xô lệch) và tạo được cả Video sơ đồ chuyển động để chiếu cho học sinh xem trước khi ra sân!\n\nCô bấm trải nghiệm miễn phí tại {{LINK}} — nếu thấy tiện thì thả tim và tag đồng nghiệp trong tổ cùng biết nha cô! 💙',
    keywords: ['sơ đồ', 'đội hình', 'hình ảnh', 'sgk', 'động tác', 'vẽ', 'chèn'],
  },
  {
    id: 'cmt_feat_offline_3',
    angle: 'features_deep',
    title: 'Sân trường không có Wi-Fi / 4G có mở dùng được không?',
    teacherPersona: 'Thầy Tuấn – GV vùng cao',
    teacherQuestion:
      'Trường mình ở xa, nhiều lúc ra sân hoặc về nhà mạng yếu chập chờn thì ứng dụng có bị mất bài đang soạn không ạ?',
    pageReply:
      'Dạ hoàn toàn yên tâm thầy Tuấn nhé! PE SmartPlan 2.0 hỗ trợ cài đặt dùng Offline ngay trên máy tính/điện thoại, tự động sao lưu cục bộ từng thao tác và chỉ cần có mạng lại là tự đồng bộ lên Google Drive / Cloud an toàn. Dạy ở vùng sóng yếu vẫn soạn bài và mở trình chiếu mượt mà ạ!\n\nThầy lưu lại link dùng thử miễn phí 120 ngày nhé: {{LINK}} ❤️',
    keywords: ['offline', 'mạng', 'wifi', 'vùng cao', 'sao lưu', 'đồng bộ'],
  },
  {
    id: 'cmt_older_1',
    angle: 'older_busy_teacher',
    title: 'Thầy cô lớn tuổi không rành công nghệ có tự làm được không?',
    teacherPersona: 'Thầy Sơn – 52 tuổi, GV GDTC 25 năm đứng lớp',
    teacherQuestion:
      'Mình lớn tuổi rồi, mắt kém mà thao tác tin học cũng không nhanh như các bạn trẻ. Không biết ứng dụng này có rườm rà, nhiều bước khó nhớ không?',
    pageReply:
      'Dạ thưa thầy Sơn, đây chính là trăn trở lớn nhất của tác giả khi xây dựng PE SmartPlan ạ! Giao diện được thiết kế hoàn toàn bằng tiếng Việt rõ chữ (có cả chế độ phóng to chữ), thầy chỉ cần chọn ĐÚNG 2 bước: Chọn Khối + Chọn Tuần là bộ giáo án hiện ra ngay, cần sửa dòng nào bấm thẳng vào dòng đó như gõ tin nhắn vậy.\n\nCàng thầy cô có nhiều năm kinh nghiệm sân bãi mà kết hợp thêm công cụ hỗ trợ giấy tờ này thì càng nhàn và chất lượng chuyên môn càng tuyệt vời ạ! Kính mời thầy trải nghiệm tại {{LINK}} 🙏❤️',
    keywords: ['lớn tuổi', 'tin học', 'khó', 'dễ dùng', 'thao tác', 'công nghệ'],
  },
  {
    id: 'cmt_older_phone_2',
    angle: 'older_busy_teacher',
    title: 'Không mang laptop, dùng trên điện thoại có ổn không?',
    teacherPersona: 'Cô Hương – GV GDTC kiêm Tổng phụ trách',
    teacherQuestion:
      'Ban ngày ở trường chạy hết tiết này sang tiết khác, tối về con nhỏ bận lắm. Ứng dụng có mở xem và chỉnh nhanh trên điện thoại được không ạ?',
    pageReply:
      'Dạ mở trực tiếp trên điện thoại Chrome/Safari cực tiện luôn cô Hương ạ! Cô có thể tranh thủ giờ ra chơi xem nhanh giáo án, chỉnh sửa mục tiêu hoặc tạo video minh họa ngay trên điện thoại, tối về mở máy tính ra là mọi dữ liệu đã đồng bộ sẵn để xuất Word in ngay.\n\nCô thử mở trên điện thoại tại {{LINK}} rồi cho Fanpage xin 1 ❤️ ủng hộ tinh thần "trả lại ngày Chủ nhật thảnh thơi" nhé!',
    keywords: ['điện thoại', 'bận', 'chủ nhật', 'đồng bộ', 'nhanh'],
  },
  {
    id: 'cmt_poll_sunday_1',
    angle: 'engagement_poll',
    title: 'Bình luận khảo sát vui kích thích Like · Thả tim · Chia sẻ',
    teacherPersona: 'Bình luận mở rộng của Fanpage (Ghim đầu bài)',
    teacherQuestion:
      '💬 HỎI NHỎ QUÝ THẦY CÔ GDTC MỘT CHÚT NHA:\nCuối tuần này thầy cô muốn dành sáng Chủ nhật để:\n❤️ Thả TIM: Uống cốc cà phê thảnh thơi bên gia đình, nạp năng lượng cho tuần mới\n😆 Thả HAHA: Ngồi cặm cụi kẻ bảng, căn lề, chèn ảnh giáo án tới khuya\n\n👉 Thầy cô đang dạy khối nào? Comment số khối (ví dụ: "Khối 3", "THCS", "THPT") bên dưới để Fanpage gửi hướng dẫn soạn trọn bộ giáo án 1 tuần chỉ mất 15 phút nhé!',
    pageReply:
      'Cảm ơn quý thầy cô đã tương tác nhiệt tình! Ai chọn ❤️ "Chủ nhật thảnh thơi" thì bấm ngay {{LINK}} để nhận 120 ngày trải nghiệm miễn phí trọn bộ công cụ PE SmartPlan 2.0 nhé. Chia sẻ bài viết này cho đồng nghiệp cùng tổ để cả nhóm cùng nhàn hơn ạ! ☕✨',
    pinnedFanpageComment:
      '💬 KHẢO SÁT NHỎ CÙNG QUÝ THẦY CÔ GDTC:\nMỗi tuần thầy cô đang tốn bao nhiêu tiếng để chỉnh sửa bảng biểu, căn lề và tìm ảnh động tác chèn vào giáo án?\n\n👉 Thả ❤️ nếu thầy cô muốn "trả lại ngày Chủ nhật thảnh thơi"!\n👉 Comment Khối lớp đang dạy bên dưới (Tiểu học / THCS / THPT) — Fanpage sẽ trả lời chi tiết cách tạo giáo án đúng chuẩn CV 2345 / 5512 chỉ trong 15 phút.\n👉 Chia sẻ bài viết về trang cá nhân để lưu lại khi cần dùng nhé!\n🔗 Dùng thử miễn phí 120 ngày: {{LINK}}',
    keywords: ['chủ nhật', 'cà phê', 'tương tác', 'like', 'thả tim', 'chia sẻ', 'khảo sát'],
  },
  {
    id: 'cmt_poll_reality_2',
    angle: 'engagement_poll',
    title: 'Đặt câu hỏi gợi mở nỗi khó thực tế của giáo viên sân bãi',
    teacherPersona: 'Bình luận mở rộng tạo thảo luận đồng nghiệp',
    teacherQuestion:
      '🎯 ĐỐ THẦY CÔ GDTC: Trong 4 khâu soạn bài sau đây, khâu nào khiến thầy cô "ngán" nhất?\n1️⃣ Căn chỉnh bảng biểu Word hay bị vỡ khung, nhảy trang\n2️⃣ Tìm & cắt ghép hình ảnh động tác SGK mờ nhòe\n3️⃣ Vẽ sơ đồ đội hình bằng hình khối trên Word\n4️⃣ Chỉnh sửa giáo án sao cho khớp điều kiện sân bãi thực tế của trường\n\nComment con số của thầy cô bên dưới để cùng xem đồng nghiệp cả nước có chung nỗi niềm không nhé! 👇',
    pageReply:
      'Đọc bình luận của quý thầy cô mà thấy đồng cảm quá ạ — đa số thầy cô đều vướng từ 2 đến cả 4 mục trên! Đó cũng là lý do PE SmartPlan 2.0 ra đời để gánh trọn cả 4 khâu này trên cùng 1 ứng dụng duy nhất.\n\nQuý thầy cô trải nghiệm thử miễn phí 120 ngày tại {{LINK}} và nhớ chia sẻ cho đồng nghiệp cùng đỡ vất vả nhé! ❤️',
    keywords: ['khó khăn', 'bảng biểu', 'sơ đồ', 'hình ảnh', 'sân bãi', 'tương tác'],
  },
  {
    id: 'cmt_cost_1',
    angle: 'cost_comparison',
    title: 'So sánh với việc mua bộ giáo án sẵn giá ~1 triệu trên thị trường',
    teacherPersona: 'Thầy Nam – GV GDTC THPT',
    teacherQuestion:
      'Ngoài thị trường thấy bán sẵn bộ giáo án Word tầm gần 1 triệu đồng. Dùng PE SmartPlan thì có điểm gì hơn mà mình nên chuyển sang ạ?',
    pageReply:
      'Dạ câu hỏi quá hay và rất thực tế thầy Nam ạ! Bộ giáo án bán sẵn (~1 triệu) thường là file cứng cố định, nội dung lặp lại giống nhau ở mọi trường, muốn sửa cho hợp sân bãi trường mình hay thêm hình/sơ đồ rất dễ vỡ bảng — và cũng không có công cụ vẽ sơ đồ hay tạo video học liệu.\n\nCòn PE SmartPlan 2.0 cung cấp cả một bộ công cụ sáng tạo tích hợp AI (soạn & sửa trực quan không vỡ bảng + ảnh 2K–4K + sơ đồ đội hình + video chuyển động + tặng 120 ngày trải nghiệm miễn phí + chương trình cộng tác & quỹ tặng thiết bị tập luyện cho trường vùng khó khăn).\n\nThầy cứ trải nghiệm miễn phí trước tại {{LINK}} để tự so sánh giá trị thực tế nhé! ❤️',
    keywords: ['chi phí', '1 triệu', 'so sánh', 'mẫu giáo án', 'thiết bị', 'vùng khó', 'cộng tác'],
  },
];

export function buildSmartExtendedCommentsForPost(
  postTitle: string,
  postContent: string,
  attachLink: string
): ExtendedCommentPair[] {
  const cleanLink = (attachLink || 'https://pe-smart-planner.vercel.app/').trim();
  const haystack = `${postTitle} ${postContent}`.toLowerCase();

  const scored = CURATED_EXTENDED_COMMENTS.map((item, idx) => {
    let score = 0;
    for (const kw of item.keywords) {
      if (haystack.includes(kw.toLowerCase())) {
        score += 3;
      }
    }
    // Slight preference to include diverse angles at top
    if (item.angle === 'skeptic_verify' || item.angle === 'engagement_poll') {
      score += 1;
    }
    return { item, score, idx };
  });

  scored.sort((a, b) => b.score - a.score || a.idx - b.idx);

  return scored.map(({ item }) => ({
    ...item,
    teacherQuestion: item.teacherQuestion.replace(/\{\{LINK\}\}/g, cleanLink),
    pageReply: item.pageReply.replace(/\{\{LINK\}\}/g, cleanLink),
    pinnedFanpageComment: item.pinnedFanpageComment
      ? item.pinnedFanpageComment.replace(/\{\{LINK\}\}/g, cleanLink)
      : undefined,
  }));
}
