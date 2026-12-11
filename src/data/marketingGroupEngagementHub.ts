export type GroupEngagementChannel = 'facebook' | 'zalo';

export interface GroupReplyScenario {
  id: string;
  categoryLabel: string;
  triggerExample: string;
  keywords: string[];
  pureHelpful: string;
  valueWithLink: string;
  zaloShort: string;
}

export interface GroupValuePostTemplate {
  id: string;
  badge: string;
  title: string;
  benefitSummary: string;
  recommendedChannel: 'both' | 'facebook' | 'zalo';
  facebookContent: string;
  facebookFirstComment: string;
  zaloContent: string;
  hashtags: string[];
}

export interface ColleagueInviteTemplate {
  id: string;
  title: string;
  channel: 'email' | 'messenger_zalo';
  emailSubject: string;
  messageBody: string;
}

export interface TrackedCommunityGroup {
  id: string;
  name: string;
  platform: GroupEngagementChannel;
  url: string;
  memberLabel: string;
  todayRepliesCount: number;
  lastActiveDateStr: string;
  lastPostSharedAtMs: number;
  notes: string;
}

export interface SentColleagueInviteLog {
  id: string;
  recipientName: string;
  recipientContact: string;
  channel: 'email' | 'messenger' | 'zalo';
  sentAtMs: number;
}

const COMMUNITY_GROUPS_STORAGE_KEY = 'pe_smartplan_fb_zalo_groups_v1';
const DAILY_PRESENCE_STORAGE_KEY = 'pe_smartplan_daily_presence_v1';
const INVITE_LOG_STORAGE_KEY = 'pe_smartplan_colleague_invites_v1';

export const GROUP_REPLY_SCENARIOS: GroupReplyScenario[] = [
  {
    id: 'rep_ask_lesson_plan',
    categoryLabel: 'Thành viên xin giáo án tuần / học kỳ',
    triggerExample: 'Thầy cô nào có giáo án GDTC lớp 3 / lớp 5 / THCS tuần này cho em xin tham khảo với ạ!',
    keywords: ['xin giáo án', 'giáo án tuần', 'kế hoạch bài dạy', 'khbd', 'cv 2345', 'cv 5512', 'tuần'],
    pureHelpful:
      'Mình vừa soạn xong phần tuần này nè thầy/cô ơi! Khi soạn bài tuần này thầy/cô nhớ chú ý tách rõ phần Khởi động chung – Khởi động chuyên môn và lồng thêm địa chỉ tích hợp KNS/BVMT theo đúng CV 2345/5512 để lúc nộp tổ chuyên môn đỡ phải sửa lại nhé. Thầy/cô đang dạy bộ sách Kết nối hay Chân trời vậy ạ?',
    valueWithLink:
      'Thầy/cô đang cần gấp thì ghé thử bộ công cụ PE SmartPlan 2.0 này nhé — có sẵn đủ 35 tuần chuẩn CV 2345 / 5512, chọn đúng Khối & Tuần là ra khung bảng gọn đẹp không bị vỡ trang, sửa trực tiếp theo sân bãi trường mình rồi xuất Word in luôn (đang tặng 120 ngày dùng thử miễn phí): {{APP_LINK}} — Chúc thầy/cô soạn bài thật nhẹ nhàng ạ!',
    zaloShort:
      'Em gửi thầy/cô link công cụ tạo nhanh giáo án tuần chuẩn CV 2345/5512 xuất Word không vỡ bảng (đang miễn phí 120 ngày trải nghiệm): {{APP_LINK}} — Thầy/cô chọn đúng khối + tuần là dùng được luôn ạ 🙏',
  },
  {
    id: 'rep_broken_word_table',
    categoryLabel: 'Than phiền Word vỡ bảng, nhảy trang',
    triggerExample: 'Có ai như em không, sửa mấy dòng giáo án trên Word mà bảng nó nhảy trang, xô lệch hết cột phát nản!',
    keywords: ['vỡ bảng', 'nhảy trang', 'căn lề', 'word', 'lệch cột', 'chỉnh sửa', 'khung bảng'],
    pureHelpful:
      'Đồng cảm sâu sắc luôn thầy/cô ơi! Mẹo nhanh trên Word là thầy/cô bôi đen toàn bảng → Table Properties → tắt "Specify height" từng dòng và bật "Allow row to break across pages", đồng thời khóa cột cố định (Fixed Column Width) thì sẽ đỡ nhảy trang hơn nhiều lắm ạ.',
    valueWithLink:
      'Nỗi khổ chung của anh em GDTC mình đó thầy/cô! Trước mình cũng thức tới 11h đêm kéo từng đường kẻ Word, sau chuyển sang soạn trực tiếp trên PE SmartPlan 2.0 thì thêm/bớt dòng hay chèn ảnh động tác xong xuất .DOCX nó tự khóa khung chuẩn A4 không hề xô lệch. Đang có 120 ngày miễn phí, thầy/cô thử 1 bài cho đỡ vất vả nhé: {{APP_LINK}}',
    zaloShort:
      'Trước em cũng hay bị vỡ bảng Word giống thầy/cô! Giờ em sửa thẳng trên {{APP_LINK}} rồi xuất file .docx là khung bảng chuẩn A4 luôn không bị lệch cột (đang miễn phí 120 ngày đó ạ) 😊',
  },
  {
    id: 'rep_ask_diagrams_images',
    categoryLabel: 'Cần sơ đồ đội hình & hình động tác SGK',
    triggerExample: 'Thầy cô hay vẽ sơ đồ đội hình bằng phần mềm gì cho đẹp ạ? Hình trong SGK em chụp lại bị mờ quá.',
    keywords: ['sơ đồ', 'đội hình', 'hình ảnh', 'động tác', 'sgk', 'mờ', 'vẽ'],
    pureHelpful:
      'Nếu vẽ tay trên Word thì thầy/cô gom tất cả hình khối + mũi tên lại rồi bấm Group (Ctrl+G) và chọn Wrap Text = "In Line with Text" thì lúc gõ chữ sơ đồ sẽ không bị chạy lung tung nhé. Còn hình SGK nên scan phẳng hoặc tăng tương phản nhẹ trước khi chèn sẽ rõ nét hơn hẳn.',
    valueWithLink:
      'Thầy/cô thử dùng Xưởng Sơ Đồ Đội Hình & Kho ảnh động tác SGK 2K–4K tích hợp sẵn trong PE SmartPlan 2.0 xem sao nhé — kéo thả hàng học sinh, cọc tiêu, mũi tên siêu nhanh, thậm chí xuất được cả Video sơ đồ chuyển động chiếu cho học sinh xem trước khi ra sân luôn! Đang mở miễn phí 120 ngày tại: {{APP_LINK}}',
    zaloShort:
      'Thầy/cô vào {{APP_LINK}} có sẵn Xưởng vẽ sơ đồ đội hình kéo-thả + kho ảnh động tác SGK nét cao 2K–4K, xuất ảnh dán vào Word cực đẹp mà lại đang miễn phí 120 ngày dùng thử ạ 🎯',
  },
  {
    id: 'rep_rainy_day_pe',
    categoryLabel: 'Hỏi cách dạy GDTC ngày trời mưa',
    triggerExample: 'Trời mưa to quá mà trường không có nhà đa năng, thầy cô cho học sinh làm gì trong lớp cho vui ạ?',
    keywords: ['mưa', 'trời mưa', 'trong lớp', 'nhà đa năng', 'tại chỗ', 'trò chơi'],
    pureHelpful:
      'Ngày mưa dạy trong lớp thầy/cô có thể cho các con khởi động tại chỗ kết hợp trò chơi phản xạ nhanh như "Bão thổi – Cây nghiêng", "Làm theo lời nói – không làm theo hành động" hoặc thi đố vui luật thể thao chia tổ, vừa an toàn vừa rộn ràng cả lớp luôn ạ!',
    valueWithLink:
      'Ngày mưa dạy trong lớp thầy/cô thử chiếu Video hướng dẫn động tác / Giáo viên Ảo hoặc video sơ đồ bài tập từ PE SmartPlan 2.0 lên TV lớp học để các con tập theo nhịp cực kỳ hào hứng luôn! Thầy/cô xem thử miễn phí 120 ngày tại {{APP_LINK}} nhé, có cả kho trò chơi vận động theo từng khối nữa ạ 🌧️⚽',
    zaloShort:
      'Trời mưa dạy trong lớp thầy/cô mở {{APP_LINK}} chiếu mục Học liệu Video / Sơ đồ chuyển động lên TV cho các con tập tại chỗ theo nhịp rất mê luôn ạ (đang miễn phí 120 ngày) ☔',
  },
  {
    id: 'rep_warmup_games',
    categoryLabel: 'Xin ý tưởng trò chơi khởi động đầu giờ',
    triggerExample: 'Thầy cô chia sẻ giúp em vài trò chơi khởi động mới lạ cho học sinh tiểu học đỡ nhàm chán với ạ!',
    keywords: ['trò chơi', 'khởi động', 'vui nhộn', 'học sinh', 'chạy tiếp sức', 'vận động'],
    pureHelpful:
      'Thầy/cô thử đổi gió bằng trò "Đèn xanh – Đèn đỏ – Đèn vàng" (đèn xanh chạy bước nhỏ, đèn vàng nhún tại chỗ, đèn đỏ đứng tượng 1 chân giữ thăng bằng) hoặc "Chuyền bóng tiếp sức qua đầu – qua chân" trong 4 phút đầu giờ nhé, học sinh tiểu học mê tít luôn!',
    valueWithLink:
      'Mình hay lấy gợi ý trò chơi khởi động + sơ đồ tổ chức sân bãi ngay trong kho học liệu PE SmartPlan 2.0 (phân sẵn theo từng khối lớp 1–5 và THCS, có cả sơ đồ chuyển động mô phỏng rõ ràng cho học sinh nhìn 1 lần là hiểu luật). Thầy/cô tham khảo miễn phí 120 ngày ở đây nha: {{APP_LINK}} 🏃‍♂️✨',
    zaloShort:
      'Em hay dùng kho trò chơi vận động kèm sơ đồ sân tập sẵn trong {{APP_LINK}}, phân theo từng khối rất dễ tổ chức, thầy/cô ghé xem thử nhé (miễn phí 120 ngày ạ) 🏃‍♀️',
  },
  {
    id: 'rep_weekend_tired',
    categoryLabel: 'Chia sẻ cảm xúc mệt mỏi cuối tuần / đứng nắng',
    triggerExample: 'Cả tuần đứng sân nắng rát họng, cuối tuần lại ôm máy tính soạn hồ sơ giáo án tới khuya, thương nghề quá!',
    keywords: ['mệt', 'cuối tuần', 'chủ nhật', 'nắng', 'khuya', 'soạn bài', 'hồ sơ', 'đồng cảm'],
    pureHelpful:
      'Thương quý thầy cô GDTC mình lắm luôn — ban ngày phơi nắng thổi còi rát cổ, tối về lại căng mắt làm sổ sách. Thầy/cô nhớ uống nhiều nước ấm giữ giọng và tranh thủ nghỉ ngơi sớm lấy sức cho tuần mới nhé, sức khỏe mình tốt thì học trò mới vui được ạ ❤️',
    valueWithLink:
      'Thấu hiểu cảnh cuối tuần ôm máy tính soạn bài lắm thầy/cô ơi! Thầy/cô thử giảm tải khâu sổ sách bằng PE SmartPlan 2.0 xem sao (soạn xong giáo án cả tuần chỉ tầm 15 phút, để dành sáng Chủ nhật uống ly cà phê bên gia đình). Đang mở miễn phí 120 ngày trải nghiệm tại {{APP_LINK}} — Chúc thầy/cô cuối tuần thật thảnh thơi nhé ☕❤️',
    zaloShort:
      'Thương thầy/cô quá, nhớ giữ sức khỏe nhé ạ! Khâu giáo án tuần thầy/cô thử dùng {{APP_LINK}} (miễn phí 120 ngày) cho đỡ thức khuya kẻ bảng, dành cuối tuần nghỉ ngơi bên gia đình ạ ❤️',
  },
  {
    id: 'rep_older_teacher_tech',
    categoryLabel: 'GV lớn tuổi / ngại công nghệ hỏi về AI',
    triggerExample: 'Giờ AI phát triển nhanh quá mà mình lớn tuổi, ngại mày mò công cụ mới, không biết bắt đầu từ đâu.',
    keywords: ['lớn tuổi', 'ai', 'công nghệ', 'chuyển đổi số', 'khó', 'bắt đầu'],
    pureHelpful:
      'Thầy/cô đừng ngại nhé! Kinh nghiệm đứng sân, cách quan sát và điều chỉnh kỹ thuật cho học sinh của thầy/cô là thứ không công nghệ nào thay thế được. Mình chỉ cần dùng công nghệ làm phần gõ bảng, định dạng giấy tờ cho đỡ mỏi mắt thôi, mỗi tuần thử 1 chút là quen ngay ạ 🙏',
    valueWithLink:
      'Dạ thầy/cô cứ yên tâm, bây giờ có công cụ làm riêng bằng tiếng Việt cực đơn giản cho giáo viên GDTC như PE SmartPlan 2.0 rồi ạ — có nút phóng to chữ, chỉ cần chọn đúng Khối và Tuần là ra giáo án chuẩn, không cần học câu lệnh AI phức tạp gì đâu. Thầy/cô thử miễn phí 120 ngày tại {{APP_LINK}} xem có dễ dùng không nhé! ❤️',
    zaloShort:
      'Thầy/cô thử công cụ tiếng Việt làm riêng cho GV GDTC tại {{APP_LINK}} nhé, chỉ cần chọn Khối + Tuần là ra giáo án luôn, cực dễ dùng kể cả trên điện thoại ạ 🙏',
  },
  {
    id: 'rep_poor_facilities',
    categoryLabel: 'Chia sẻ hoàn cảnh trường thiếu sân bãi / dụng cụ',
    triggerExample: 'Trường vùng khó sân đất nhỏ, thiếu bóng và cọc tiêu nên mỗi lần dạy phải tự chế dụng cụ cho các em.',
    keywords: ['thiếu thốn', 'vùng khó', 'sân đất', 'dụng cụ', 'thiết bị', 'vùng cao', 'tự chế'],
    pureHelpful:
      'Trân trọng và khâm phục tấm lòng yêu nghề của thầy/cô quá! Trong điều kiện thiếu dụng cụ mà các con vẫn được vận động vui vẻ thế này thực sự rất truyền cảm hứng cho đồng nghiệp cả nước. Chúc thầy/cô và các em học sinh luôn thật nhiều sức khỏe và niềm vui trên sân tập ạ ❤️🙏',
    valueWithLink:
      'Cảm phục tinh thần vượt khó của thầy/cô quá ạ! Nhân tiện chia sẻ thêm: cộng đồng PE SmartPlan đang có chương trình kết nối các câu chuyện sân tập truyền cảm hứng và dự án đồng hành tặng thiết bị tập luyện cho trường vùng khó khăn, đồng thời tặng miễn phí công cụ hỗ trợ giảng dạy tại {{APP_LINK}} (và Fanpage {{FANPAGE_LINK}}). Thầy/cô ghé kết nối cùng anh em nhé! ❤️',
    zaloShort:
      'Khâm phục tâm huyết của thầy/cô quá ạ ❤️ Cộng đồng PE SmartPlan ({{FANPAGE_LINK}}) đang có chương trình lan tỏa hình ảnh sân tập vượt khó & tặng thiết bị tập luyện, mời thầy/cô kết nối cùng mọi người nhé!',
  },
];

export const GROUP_VALUE_POST_TEMPLATES: GroupValuePostTemplate[] = [
  {
    id: 'val_post_1_word_table',
    badge: 'Mẹo thực chiến · Rất dễ được lưu & share',
    title: '3 Mẹo Sửa Giáo Án GDTC Không Lo Vỡ Bảng Word + Công Cụ Miễn Phí 120 Ngày',
    benefitSummary: 'Trao mẹo Word dùng được ngay + tặng link công cụ tự khóa khung CV 2345/5512',
    recommendedChannel: 'both',
    facebookContent: `Chào quý thầy cô trong nhóm! 🏃‍♂️

Chắc không ít thầy cô GDTC từng "đau đầu" vì cứ thêm vài dòng hoạt động hoặc chèn sơ đồ đội hình vào giáo án Word là bảng biểu bị nhảy trang, lệch cột tứ tung.

Mình chia sẻ nhanh 3 mẹo nhỏ giúp xử lý cực gọn:
1️⃣ Khóa độ rộng cột (AutoFit → Fixed Column Width) trước khi chèn hình ảnh động tác.
2️⃣ Đặt chế độ ảnh là "In Line with Text" để ảnh không chạy nhảy khi gõ thêm chữ.
3️⃣ Nếu muốn nhàn hẳn không phải căn lề thủ công: hiện có công cụ trực quan dành riêng cho GV GDTC giúp sửa trực tiếp từng dòng hoạt động, tự khớp ảnh SGK nét cao và xuất file Word A4 chuẩn CV 2345 / 5512 (đang tặng 120 ngày trải nghiệm miễn phí).

Thầy cô nào hay gặp lỗi nhảy bảng thì lưu bài lại dùng nhé! Mình để sẵn đường dẫn trải nghiệm miễn phí ở bình luận #1 bên dưới để tránh trôi bài nhóm 👇`,
    facebookFirstComment: `👉 Đường dẫn trải nghiệm miễn phí 120 ngày PE SmartPlan 2.0 dành cho quý thầy cô: {{APP_LINK}}\n📌 Trang chia sẻ học liệu & sơ đồ miễn phí hàng tuần: {{FANPAGE_LINK}}\nThầy cô đang dạy khối nào cứ bình luận bên dưới để anh em hỗ trợ thêm nhé! ❤️`,
    zaloContent: `Chào quý thầy cô trong nhóm! 🏃‍♂️
Chia sẻ nhanh mẹo nhỏ giúp soạn giáo án GDTC không bị nhảy trang, vỡ bảng khi chèn hình/sơ đồ:
✅ Khóa cột cố định (Fixed Column Width) & đặt ảnh ở chế độ In Line with Text.
✅ Hoặc dùng công cụ trực quan làm riêng cho GV GDTC (tự gộp bảng chuẩn CV 2345/5512, chèn ảnh SGK nét 2K–4K, xuất Word in A4 ngay — đang tặng 120 ngày trải nghiệm miễn phí):
👉 {{APP_LINK}}
Chúc quý thầy cô tuần mới lên lớp nhiều năng lượng và cuối tuần thật thảnh thơi ạ! ☕❤️`,
    hashtags: ['#GiaoVienGDTC', '#GiaoAnGDTC', '#MeoWordKhongVoBang', '#PESmartPlan'],
  },
  {
    id: 'val_post_2_warmup_games',
    badge: 'Tài liệu sân tập · Tương tác cực cao',
    title: 'Chia Sẻ 5 Trò Chơi Khởi Động 3 Phút Khiến Học Sinh Mê Tít + Kho Sơ Đồ Chuyển Động',
    benefitSummary: 'Tặng 5 trò chơi áp dụng ngay ngày mai + link xem sơ đồ sân tập trực quan',
    recommendedChannel: 'both',
    facebookContent: `Gửi quý thầy cô đồng nghiệp 5 trò chơi khởi động 3 phút cực dễ tổ chức (không cần nhiều dụng cụ, áp dụng được ngay ngày mai) 👇

1️⃣ Đèn Xanh – Đèn Đỏ – Đèn Vàng: Xanh chạy bước nhỏ, Vàng nhún tại chỗ, Đỏ đứng tượng thăng bằng 1 chân.
2️⃣ Bão Thổi – Cây Nghiêng: Cả lớp làm hàng cây nghiêng trái/phải/cúi thấp theo hô lệnh tốc độ tăng dần.
3️⃣ Tiếp Sức Chuyền Nón / Gậy Mini: Chia 4 hàng dọc cự ly 8–10m, rèn phản xạ trao tay cực vui.
4️⃣ Phản Xạ Ngược: Thầy hô "Ngồi" thì "Đứng", hô "Giơ tay phải" thì giơ tay trái — cười vang cả sân!
5️⃣ Vòng Tròn Số Đếm: Chạy nhẹ vòng tròn, nghe còi hô "Số 4!" là lập tức kết nhóm 4 bạn.

Thầy cô nào cần hình sơ đồ đội hình & video sơ đồ chuyển động mô phỏng để chiếu cho học sinh dễ hiểu luật thì xem ở bình luận #1 nhé (miễn phí trải nghiệm 120 ngày)!
💬 Nhóm mình thầy cô hay dùng trò khởi động nào "tủ" nhất? Chia sẻ thêm bên dưới cho mọi người cùng học hỏi nha! ❤️`,
    facebookFirstComment: `🎯 Xem kho sơ đồ đội hình, video sơ đồ chuyển động & giáo án GDTC 35 tuần (miễn phí 120 ngày): {{APP_LINK}}\n📌 Theo dõi thêm tài liệu GDTC hàng tuần tại: {{FANPAGE_LINK}}`,
    zaloContent: `Gửi quý thầy cô 5 trò khởi động 3 phút cực vui áp dụng ngay ngày mai:
1. Đèn xanh (chạy bước nhỏ) – Đèn vàng (nhún) – Đèn đỏ (đứng tượng 1 chân)
2. Bão thổi – Cây nghiêng theo tốc độ hô
3. Tiếp sức cự ly ngắn 8–10m theo 4 hàng
4. Phản xạ ngược (hô đứng thì ngồi, hô trái thì phải)
5. Vòng tròn kết nhóm theo tiếng còi

📌 Thầy cô cần sơ đồ đội hình & video mô phỏng chuyển động + giáo án 35 tuần (đang miễn phí 120 ngày) ghé link này nhé: {{APP_LINK}} 🏃‍♂️✨`,
    hashtags: ['#TroChoiVanDong', '#KhoiDongGDTC', '#SoDoDoiHinh', '#PESmartPlan'],
  },
  {
    id: 'val_post_3_rainy_day',
    badge: 'Gỡ rối tức thì · Dạy GDTC ngày mưa',
    title: 'Gợi Ý 1 Tiết Dạy GDTC Ngày Mưa Trong Lớp Học Vừa An Toàn Vừa Sôi Nổi',
    benefitSummary: 'Giải pháp dạy trong lớp khi trời mưa + link trải nghiệm Giáo viên Ảo & Video học liệu',
    recommendedChannel: 'both',
    facebookContent: `Mùa mưa tới, nỗi lo lớn nhất của anh em GDTC ở các trường chưa có nhà đa năng là: "Dạy gì trong lớp học chật bàn ghế mà học sinh vẫn hứng thú và đảm bảo mục tiêu bài học?" 🌧️

Mình gợi ý nhanh cấu trúc 35 phút dạy trong lớp siêu gọn:
✅ 5 phút đầu: Khởi động khớp cổ tay – vai – hông tại chỗ giữa hai dãy bàn.
✅ 15 phút trọng tâm: Chiếu hình ảnh động tác chuẩn SGK (nét cao) hoặc Video / Giáo viên Ảo hướng dẫn kỹ thuật động tác lên TV lớp học để các con quan sát đúng biên độ trước, tập mô phỏng nhịp chậm tại chỗ.
✅ 10 phút vận động nhẹ & luật thi đấu: Thi đố vui luật thể thao theo tổ + trò chơi phản xạ tay không va chạm.
✅ 5 phút thả lỏng & dặn dò luyện tập tại nhà.

Mình để link kho học liệu hình ảnh 2K–4K & Giáo viên Ảo dùng miễn phí 120 ngày dưới bình luận #1 để thầy cô lưu lại phòng hôm trời mưa bất chợt nhé! 👇`,
    facebookFirstComment: `☔ Kho ảnh động tác SGK 2K–4K, Giáo viên Ảo & Video học liệu GDTC (trải nghiệm miễn phí 120 ngày): {{APP_LINK}}\n📌 Fanpage cập nhật thêm tài liệu dạy học GDTC: {{FANPAGE_LINK}}`,
    zaloContent: `🌧️ Gợi ý nhanh 1 tiết GDTC ngày mưa dạy ngay trong lớp học:
- 5p: Khởi động khớp tại chỗ giữa dãy bàn
- 15p: Chiếu hình ảnh động tác SGK nét cao / Video Giáo viên Ảo lên TV cho HS tập nhịp chậm
- 10p: Thi đố vui luật thể thao + trò chơi phản xạ tại chỗ
- 5p: Thả lỏng

👉 Thầy cô lưu sẵn link kho học liệu Video & hình ảnh SGK nét 2K–4K (đang miễn phí 120 ngày) phòng hôm trời mưa nhé: {{APP_LINK}} ❤️`,
    hashtags: ['#DayGDTCNgayMua', '#HocLieuSoGDTC', '#GiaoVienAo', '#PESmartPlan'],
  },
  {
    id: 'val_post_4_sunday_coffee',
    badge: 'Chạm cảm xúc · Kéo thảo luận tự nhiên',
    title: 'Thử Thách "Trả Lại Ngày Chủ Nhật Thảnh Thơi" Cho Quý Thầy Cô GDTC',
    benefitSummary: 'Khơi gợi thảo luận cuối tuần + giới thiệu giải pháp rút ngắn thời gian soạn bài',
    recommendedChannel: 'both',
    facebookContent: `Chào buổi sáng quý thầy cô đồng nghiệp! ☕☀️

Cả tuần chạy hết sân trường, phơi nắng, thổi còi, giữ kỷ luật cho hàng trăm học sinh — lẽ ra sáng Chủ nhật phải là lúc thầy cô ngồi nhâm nhi ly cà phê, chơi cùng con cái để tái tạo năng lượng cho tuần mới.

Ấy vậy mà rất nhiều thầy cô vẫn phải ngồi cặm cụi chỉnh sửa bảng giáo án, tìm từng hình động tác, vẽ từng mũi tên đội hình đến tận tối muộn.

Mình vừa áp dụng cách gom toàn bộ khâu soạn giáo án – chèn ảnh SGK – vẽ sơ đồ vào chung 1 công cụ trực quan, rút gọn từ 3 tiếng xuống còn tầm 15 phút là xong sạch tuần mới, đúng chuẩn CV 2345 / 5512.

💬 Cuối tuần này thầy cô đã soạn xong giáo án tuần tới chưa? Hay vẫn đang "chiến đấu" với file Word? Bình luận chia sẻ bên dưới cho vui nhé — thầy cô nào muốn dùng thử miễn phí 120 ngày công cụ mình đang dùng thì xem ở bình luận #1 nha! 👇`,
    facebookFirstComment: `☕ Link trải nghiệm miễn phí 120 ngày để "trả lại ngày Chủ nhật thảnh thơi": {{APP_LINK}}\n❤️ Theo dõi Fanpage cộng đồng GDTC: {{FANPAGE_LINK}}`,
    zaloContent: `Chúc quý thầy cô trong nhóm một ngày cuối tuần thật thảnh thơi bên gia đình! ☕❤️
Thầy cô nào vẫn đang phải ngồi chỉnh giáo án tuần mới thì thử bộ công cụ làm riêng cho GV GDTC này nhé — chọn Khối + Tuần, chỉnh trực quan không vỡ bảng, có sẵn hình SGK & sơ đồ, rút gọn còn ~15 phút (đang miễn phí 120 ngày trải nghiệm):
👉 {{APP_LINK}}`,
    hashtags: ['#TraLaiNgayChuNhatThanhThoi', '#GiaoVienTheChat', '#ChuyenDoiSoGiaoDuc', '#PESmartPlan'],
  },
  {
    id: 'val_post_5_charity_rural',
    badge: 'Cộng đồng nhân văn · Lan tỏa mạnh',
    title: 'Lan Tỏa Hình Ảnh Sân Tập Vượt Khó & Đồng Hành Quỹ Tặng Thiết Bị Tập Luyện',
    benefitSummary: 'Kêu gọi giáo viên chia sẻ ảnh/video sân tập thực tế + kết nối quỹ tặng dụng cụ',
    recommendedChannel: 'both',
    facebookContent: `Gửi lời chào trân trọng tới các thầy cô GDTC đang bám trường, bám sân ở khắp mọi miền! ❤️

Ở nhiều trường vùng sâu, vùng xa hay trường còn thiếu thốn cơ sở vật chất, sân đất nhỏ, thiếu quả bóng hay bộ cọc tiêu — nhưng tiếng cười của học trò trong giờ Thể dục vẫn rộn ràng nhờ sự sáng tạo và tâm huyết của quý thầy cô.

Cộng đồng PE SmartPlan đang phát động chuyên mục **"Khoảnh khắc sân tập truyền cảm hứng"** kết hợp dự án **trích nguồn lực & kết nối tặng thiết bị tập luyện cơ bản** (bóng, còi, dây nhảy, cọc tiêu...) cho các trường còn khó khăn về cơ sở vật chất.

👉 Quý thầy cô đừng ngần ngại chia sẻ hình ảnh hoặc đoạn clip ngắn về giờ dạy thực tế của trường mình ngay dưới phần bình luận nhé! Mỗi lượt chia sẻ là thêm một nhịp cầu kết nối yêu thương cho học trò vùng khó. (Thông tin dự án & công cụ hỗ trợ giáo án miễn phí 120 ngày mình để ở bình luận #1 ạ 👇)`,
    facebookFirstComment: `🤝 Kết nối Fanpage dự án cộng đồng & tặng thiết bị tập luyện GDTC: {{FANPAGE_LINK}}\n🎁 Tặng 120 ngày trải nghiệm miễn phí bộ công cụ soạn giảng PE SmartPlan 2.0: {{APP_LINK}}`,
    zaloContent: `❤️ Chào quý thầy cô! Cộng đồng PE SmartPlan đang lan tỏa chuyên mục "Khoảnh khắc sân tập truyền cảm hứng" & dự án đồng hành tặng thiết bị tập luyện (bóng, còi, dây nhảy, cọc tiêu...) cho các trường vùng khó khăn.
Thầy cô có ảnh/video giờ dạy thực tế đừng ngại chia sẻ để cùng kết nối yêu thương nhé!
📌 Fanpage dự án: {{FANPAGE_LINK}}
🎁 Bộ công cụ giáo án GDTC miễn phí 120 ngày: {{APP_LINK}}`,
    hashtags: ['#SanTapTruyenCamHung', '#TangThietBiTapLuyen', '#CongDongGDTC', '#PESmartPlan'],
  },
  {
    id: 'val_post_6_zalo_monday_cheer',
    badge: 'Chuyên biệt cho nhóm Zalo · Gọn nhẹ 1 chạm',
    title: 'Tin Nhắn Đầu Tuần Chúc Năng Lượng + Link Tra Cứu PPCT & Mẫu Giáo Án 35 Tuần',
    benefitSummary: 'Tin ngắn thân thiện gửi đầu tuần trong nhóm Zalo tổ chuyên môn / nhóm tỉnh',
    recommendedChannel: 'zalo',
    facebookContent: `Chúc quý thầy cô GDTC một tuần mới thật nhiều sức khỏe, giữ giọng khỏe, sân tập rộn ràng tiếng cười của học trò! ☀️🏃‍♀️

Đầu tuần mình gửi tặng lại link tra cứu nhanh phân phối chương trình 35 tuần, hình ảnh động tác SGK nét cao và bộ công cụ chỉnh sửa giáo án chuẩn CV 2345 / 5512 (trải nghiệm miễn phí 120 ngày) ở bình luận #1 cho thầy cô nào cần dùng gấp nhé!`,
    facebookFirstComment: `🔗 Tra cứu PPCT 35 tuần & trải nghiệm miễn phí 120 ngày tại: {{APP_LINK}}\n📌 Theo dõi Fanpage nhận thêm sơ đồ & học liệu mỗi tuần: {{FANPAGE_LINK}}`,
    zaloContent: `☀️ Chúc quý thầy cô trong nhóm một tuần mới thật nhiều sức khỏe, nắng đẹp và tiết dạy đầy năng lượng!
Gửi tặng thầy cô link tra cứu nhanh PPCT 35 tuần, kho ảnh động tác SGK nét 2K–4K & soạn giáo án chuẩn CV 2345 / 5512 (đang tặng 120 ngày dùng thử miễn phí):
👉 {{APP_LINK}}
Thầy cô cần hỗ trợ khối nào cứ nhắn lên nhóm để anh em chia sẻ thêm nhé! 🏃‍♂️💙`,
    hashtags: ['#ChaoTuanMoi', '#GiaoVienGDTC', '#PESmartPlan'],
  },
];

export const COLLEAGUE_INVITE_TEMPLATES: ColleagueInviteTemplate[] = [
  {
    id: 'inv_email_120days',
    title: 'Thư mời trải nghiệm miễn phí 120 ngày (Chuyên nghiệp · Trang trọng)',
    channel: 'email',
    emailSubject: 'Mời thầy/cô {{NAME}} trải nghiệm miễn phí 120 ngày bộ công cụ Giáo án & Học liệu GDTC',
    messageBody: `Kính gửi thầy/cô {{NAME}},

Là đồng nghiệp cùng giảng dạy môn Giáo dục thể chất, tôi rất thấu hiểu nỗi vất vả mỗi tuần khi vừa đứng sân ngoài trời vừa phải thức khuya căn chỉnh bảng biểu Word, tìm hình ảnh động tác SGK và vẽ sơ đồ đội hình.

Tôi trân trọng gửi tặng thầy/cô quyền trải nghiệm miễn phí 120 ngày ứng dụng PE SmartPlan 2.0 — bộ công cụ thiết kế dành riêng cho giáo viên GDTC (cả 3 cấp Tiểu học CV 2345, THCS & THPT CV 5512):
- Chỉnh sửa giáo án trực quan, xuất file Word A4 chuẩn đẹp không bị vỡ bảng hay nhảy trang.
- Kho hình ảnh động tác SGK sắc nét 2K–4K, Xưởng vẽ sơ đồ đội hình & tạo Video sơ đồ chuyển động.
- Hỗ trợ chạy Offline trên sân trường và đồng bộ Google Drive an toàn.

👉 Thầy/cô trải nghiệm miễn phí ngay tại: {{APP_LINK}}
👉 Kết nối Fanpage cộng đồng chia sẻ tài liệu & dự án tặng thiết bị tập luyện vùng khó: {{FANPAGE_LINK}}

Kính chúc thầy/cô luôn mạnh khỏe, công tác tốt và có thật nhiều ngày Chủ nhật thảnh thơi bên gia đình!

Trân trọng,
Lê Quốc Hưng – Tác giả PE SmartPlan 2.0`,
  },
  {
    id: 'inv_msg_friendly',
    title: 'Tin nhắn Messenger / Zalo thân mật gửi đồng nghiệp quen biết',
    channel: 'messenger_zalo',
    emailSubject: 'Chia sẻ công cụ soạn giáo án GDTC miễn phí 120 ngày',
    messageBody: `Chào thầy/cô {{NAME}} ạ! 👋
Mình vừa hoàn thiện ứng dụng PE SmartPlan 2.0 làm riêng cho anh em giáo viên GDTC (chỉnh giáo án không vỡ bảng Word, có sẵn ảnh động tác SGK nét cao, xưởng vẽ sơ đồ đội hình & video minh họa, chạy được cả Offline).
Hiện đang mở tặng 120 ngày dùng thử miễn phí 100%, mời thầy/cô ghé trải nghiệm góp ý giúp mình nhé:
👉 Ứng dụng: {{APP_LINK}}
👉 Fanpage chia sẻ học liệu: {{FANPAGE_LINK}}
Cảm ơn thầy/cô nhiều, chúc thầy/cô tuần mới lên lớp nhiều năng lượng ạ! ❤️`,
  },
  {
    id: 'inv_msg_fanpage_follow',
    title: 'Lời mời theo dõi Fanpage nhận sơ đồ & trò chơi khởi động hàng tuần',
    channel: 'messenger_zalo',
    emailSubject: 'Mời thầy/cô theo dõi Fanpage học liệu GDTC miễn phí',
    messageBody: `Chào thầy/cô {{NAME}}! 🏃‍♂️
Mình mới lập Fanpage cộng đồng PE SmartPlan chia sẻ miễn phí sơ đồ đội hình, video chuyển động, trò chơi khởi động và mẹo soạn giáo án GDTC chuẩn CV 2345 / 5512 hàng tuần.
Mời thầy/cô ghé bấm Theo dõi Fanpage để tiện cập nhật tài liệu mới nhất nhé:
📌 {{FANPAGE_LINK}}
🎁 Link dùng thử ứng dụng miễn phí 120 ngày: {{APP_LINK}}
Cảm ơn thầy/cô đã ủng hộ ạ! 🙏❤️`,
  },
];

export function matchCuratedGroupReply(
  memberPost: string,
  appLink: string,
  fanpageLink: string
): { scenarioTitle: string; pureHelpful: string; valueWithLink: string; zaloShort: string } {
  const cleanApp = (appLink || 'https://pe-smart-planner.vercel.app/').trim();
  const cleanPage = (fanpageLink || 'https://www.facebook.com/').trim();
  const text = (memberPost || '').toLowerCase();

  let best = GROUP_REPLY_SCENARIOS[0];
  let bestScore = -1;
  for (const s of GROUP_REPLY_SCENARIOS) {
    let score = 0;
    for (const kw of s.keywords) {
      if (text.includes(kw.toLowerCase())) score += 3;
    }
    if (score > bestScore) {
      bestScore = score;
      best = s;
    }
  }

  const fill = (t: string) =>
    t.replace(/\{\{APP_LINK\}\}/g, cleanApp).replace(/\{\{FANPAGE_LINK\}\}/g, cleanPage);

  return {
    scenarioTitle: best.categoryLabel,
    pureHelpful: fill(best.pureHelpful),
    valueWithLink: fill(best.valueWithLink),
    zaloShort: fill(best.zaloShort),
  };
}

const DEFAULT_OWN_TRACKED_GROUP: TrackedCommunityGroup = {
  id: 'own_fb_group_1439037848220116',
  name: '⭐ Nhóm riêng: GV GDTC chuyện đời - chuyện nghề',
  platform: 'facebook',
  url: 'https://www.facebook.com/groups/1439037848220116',
  memberLabel: 'Nhóm chính chủ của tôi',
  todayRepliesCount: 0,
  lastActiveDateStr: '',
  lastPostSharedAtMs: 0,
  notes: 'Nhóm cộng đồng riêng sạch 100% không bán hàng do mình quản trị',
};

export function loadTrackedCommunityGroups(): TrackedCommunityGroup[] {
  try {
    const raw = localStorage.getItem(COMMUNITY_GROUPS_STORAGE_KEY);
    if (!raw) return [DEFAULT_OWN_TRACKED_GROUP];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return [DEFAULT_OWN_TRACKED_GROUP];
    const hasOwn = parsed.some((g: any) => String(g?.url || '').includes('1439037848220116'));
    return hasOwn ? parsed : [DEFAULT_OWN_TRACKED_GROUP, ...parsed];
  } catch {
    return [DEFAULT_OWN_TRACKED_GROUP];
  }
}

export function saveTrackedCommunityGroups(groups: TrackedCommunityGroup[]): void {
  try {
    localStorage.setItem(COMMUNITY_GROUPS_STORAGE_KEY, JSON.stringify(groups.slice(0, 80)));
  } catch {}
}

export interface DailyPresenceStats {
  dateStr: string;
  repliesCopied: number;
  valuePostsShared: number;
  invitesSent: number;
}

function getTodayVnDateStr(): string {
  const vn = new Date(Date.now() + 7 * 60 * 60 * 1000);
  const y = vn.getUTCFullYear();
  const m = String(vn.getUTCMonth() + 1).padStart(2, '0');
  const d = String(vn.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function loadDailyPresenceStats(): DailyPresenceStats {
  const today = getTodayVnDateStr();
  try {
    const raw = localStorage.getItem(DAILY_PRESENCE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.dateStr === today) {
        return {
          dateStr: today,
          repliesCopied: Number(parsed.repliesCopied) || 0,
          valuePostsShared: Number(parsed.valuePostsShared) || 0,
          invitesSent: Number(parsed.invitesSent) || 0,
        };
      }
    }
  } catch {}
  return { dateStr: today, repliesCopied: 0, valuePostsShared: 0, invitesSent: 0 };
}

export function bumpDailyPresenceStat(field: 'repliesCopied' | 'valuePostsShared' | 'invitesSent'): DailyPresenceStats {
  const cur = loadDailyPresenceStats();
  const next: DailyPresenceStats = {
    ...cur,
    [field]: cur[field] + 1,
  };
  try {
    localStorage.setItem(DAILY_PRESENCE_STORAGE_KEY, JSON.stringify(next));
  } catch {}
  return next;
}

export function loadSentColleagueInvites(): SentColleagueInviteLog[] {
  try {
    const raw = localStorage.getItem(INVITE_LOG_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function appendSentColleagueInvite(entry: Omit<SentColleagueInviteLog, 'id' | 'sentAtMs'>): SentColleagueInviteLog[] {
  const cur = loadSentColleagueInvites();
  const next: SentColleagueInviteLog[] = [
    {
      ...entry,
      id: `inv_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      sentAtMs: Date.now(),
    },
    ...cur,
  ].slice(0, 120);
  try {
    localStorage.setItem(INVITE_LOG_STORAGE_KEY, JSON.stringify(next));
  } catch {}
  return next;
}
