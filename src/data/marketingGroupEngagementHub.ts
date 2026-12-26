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
  {
    id: 'rep_intl_polite_cold_comment_class',
    categoryLabel: '🌍 Quốc tế: Bình luận lịch sự trên bài chia sẻ tiết dạy / sân tập',
    triggerExample: 'Great PE session with my Grade 5 / secondary students today! Fun relay and teamwork drills on the field.',
    keywords: ['pe class', 'physed', 'students', 'drill', 'warm up', 'primary pe', 'high school pe', 'mapeh', 'pjok', 'lesson'],
    pureHelpful:
      'Hello from a fellow PE teacher in Vietnam! 👋 Apologies for jumping into your post — I just wanted to say your students look super engaged and well-organized out there. How long do you usually spend on the warm-up transition before starting the main drill?',
    valueWithLink:
      'Hi there! Apologies for dropping in out of the blue — I’m a fellow PE teacher from Vietnam and really admire the energy in your class! 🙌 On a side note, I recently built a free visual PE lesson-plan & formation-diagram web tool for K–12 teachers across Southeast Asia (works for Primary, Middle & High School). If it’s ever helpful for your weekly prep, you’re warmly welcome to try it free here: {{APP_LINK}} — and please feel free to ignore or remove this if links aren’t appropriate here. Wishing you and your students a wonderful week! 🙏',
    zaloShort:
      'Hi fellow PE teacher! 👋 Apologies for jumping in — love your PE session! I built a small free PE lesson-plan & formation-diagram tool for ASEAN teachers ({{APP_LINK}}). No pressure at all, just sharing teacher-to-teacher. Have a great week ahead! 🙏',
  },
  {
    id: 'rep_intl_polite_lesson_plan_help',
    categoryLabel: '🌍 Quốc tế: Khi GV nước ngoài hỏi xin giáo án / sơ đồ đội hình',
    triggerExample: 'Does anyone have a clean template for PE lesson plans or simple movement diagrams for primary/secondary?',
    keywords: ['template', 'lesson plan', 'diagram', 'formation', 'resources', 'prep', 'worksheet', 'curriculum'],
    pureHelpful:
      'Hi! Fellow PE teacher here 👋 One layout trick that saves me hours every week is splitting every lesson into 3 visual blocks: 5-min Activation (with simple cone arrows), 20-min Skill Progression (3 key cues max), and 10-min Small-Sided Game. Happy to share how I structure mine for Primary or Secondary if you’d like!',
    valueWithLink:
      'Hello! Apologies for chiming in unexpectedly — as a fellow PE teacher, I used to spend every Sunday night formatting tables and drawing drill arrows too. I put together a free browser tool (PE SmartPlan) that lets you build K–12 PE lesson plans, drag-and-drop formation diagrams, and export clean Word/PDF sheets in minutes: {{APP_LINK}}. Totally free to try and happy to remove this comment if links aren’t allowed. Hope it saves you some weekend prep time! 😊',
    zaloShort:
      'Hi! Fellow PE teacher sharing a quick free helper: I made {{APP_LINK}} to generate clean K–12 PE lesson plans & drag-and-drop drill diagrams (exports cleanly to Word). Hope it helps lighten your prep! 🙏',
  },
  {
    id: 'rep_intl_polite_rainy_indoor',
    categoryLabel: '🌍 Quốc tế: Đồng cảm khi GV quốc tế hỏi dạy ngày mưa / lớp hẹp',
    triggerExample: 'Rainy week again and no indoor gym! Any quick classroom PE ideas for elementary or middle school?',
    keywords: ['rainy', 'indoor', 'no gym', 'classroom pe', 'small space', 'rain', 'weather'],
    pureHelpful:
      'Sending empathy from Vietnam — rainy season without a gym is every PE teacher’s real test! 🌧️ Two zero-equipment favorites that work safely between desks are "Mirror Reaction" (students mirror slow-to-fast upper-body cues) and "Silent Sports Charades" by team rows. Wishing you dry courts soon!',
    valueWithLink:
      'Hi fellow PE teacher! Sorry for jumping in — rainy days without an indoor gym are so tough! We often run 15-minute desk-safe mobility + visual skill breakdowns on the classroom screen so students still learn proper form. If you ever need quick visual movement diagrams or animated drill cues for rainy days, I made a free tool for PE teachers here: {{APP_LINK}} (feel free to skip if not needed). Wishing you sunny weather soon! ☀️',
    zaloShort:
      'Rainy days with no gym are tough! Sending fellow PE teacher support 🌧️ If visual drill diagrams on the classroom TV ever help, here’s a free tool I built for PE teachers: {{APP_LINK}} — hope the sun comes back soon!',
  },
  {
    id: 'rep_intl_polite_feedback_ask',
    categoryLabel: '🌍 Quốc tế: Mở lời cực lịch sự xin góp ý đồng nghiệp (không gây phản cảm)',
    triggerExample: 'Looking for new EdTech or AI tools that actually help Physical Education teachers.',
    keywords: ['ai', 'edtech', 'tool', 'app', 'software', 'feedback', 'southeast asia', 'asean'],
    pureHelpful:
      'Great topic! Most EdTech tools are designed for desk subjects and forget that PE teachers work outdoors on courts and fields. The best ones for us are simple visual tools that save Sunday paperwork so we can focus on students.',
    valueWithLink:
      'Hello! Please excuse the sudden comment — I’m a PE teacher from Vietnam who built a small passion project specifically for K–12 PE teachers (lesson plans, formation diagram studio & animated drills) because most AI tools ignore Physical Education. I’m hoping to make it genuinely useful for colleagues across Southeast Asia & internationally, so if you ever have 2 minutes to peek and share honest feedback, I’d be truly grateful: {{APP_LINK}}. Thank you kindly! 🙏',
    zaloShort:
      'Hi! Excuse the sudden message — I’m a PE teacher in Vietnam building a free K–12 PE lesson & diagram tool ({{APP_LINK}}) and would genuinely love honest feedback from international PE colleagues whenever you have a spare minute. Thank you! 🙏',
  },
  {
    id: 'rep_skeptic_lo_ma_day_vn',
    categoryLabel: '🔥 Phản biện bình luận chê: "Lo mà dạy đi, giáo án nào chẳng được, bày vẽ mất thời gian!"',
    triggerExample: 'Lo mà dạy đi, giáo án thì cái nào mà chẳng được, mất thời gian. Bày vẽ đủ kiểu hình thức!',
    keywords: [
      'lo mà dạy',
      'bày vẽ',
      'mất thời gian',
      'cái nào chẳng được',
      'cái nào cũng được',
      'vẽ vời',
      'hình thức',
      'rườm rà',
      'tốn thời gian',
      'cần gì phần mềm',
      'làm màu',
    ],
    pureHelpful:
      'Thầy/cô nói rất thẳng và thực sự ĐÚNG ở cốt lõi ạ! Dạy tốt ngoài sân cho học trò an toàn, vui khỏe mới là quan trọng nhất — không ai muốn ngồi ôm máy tính gõ giáo án mất thời gian cả. Thực ra mục tiêu của mấy công cụ gọn nhẹ không phải để "bày vẽ" thêm, mà ngược lại: để xử lý cho xong thật nhanh phần sổ sách bắt buộc, trả lại thời gian cho thầy cô lo đứng sân và nghỉ ngơi thôi ạ! Chúc thầy/cô luôn nhiều sức khỏe nhé 🙏',
    valueWithLink:
      'Cảm ơn góp ý cực kỳ thẳng thắn của thầy/cô — thật lòng là đồng ý 100% vế "lo mà dạy ngoài sân mới là chính"! 🙌 Cũng chính vì ghét cảnh phải ngồi bày vẽ, kẻ bảng Word hàng tiếng đồng hồ cho hồ sơ bắt buộc nên đội ngũ @HL PE SM2.0 mới làm PE SmartPlan để rút gọn phần giáo án xuống còn vài phút là xong bản chuẩn CV 2345/5512, đỡ mất thời gian của thầy cô. Thầy/cô rảnh cứ vào xem thử 1 phút ({{APP_LINK}}), thấy chỗ nào còn rườm rà cứ góp ý thẳng để tụi mình cắt gọn tiếp nhé ạ! 🙏',
    zaloShort:
      'Đồng ý 100% với thầy/cô là đứng sân dạy tốt mới là chính ạ! 🙌 Công cụ này không làm để bày vẽ thêm, mà để dọn gọn phần hồ sơ bắt buộc trong 5 phút đỡ mất thời gian thầy cô thôi ({{APP_LINK}}). Chỗ nào còn rườm rà thầy/cô cứ góp ý thẳng nhé ạ! 🙏',
  },
  {
    id: 'rep_skeptic_just_teach_en',
    categoryLabel: '🌍 Phản biện bình luận chê (EN): "Just go teach! Stop overcomplicating PE lesson plans!"',
    triggerExample: 'Just focus on teaching on the field! Any lesson plan works — stop wasting time and overcomplicating PE with apps.',
    keywords: [
      'waste of time',
      'overcomplicating',
      'overcomplicate',
      'just teach',
      'any lesson plan',
      'unnecessary',
      'too much paperwork',
      'old school',
      'fancy app',
      'gimmick',
    ],
    pureHelpful:
      'Totally respect your point — and honestly, you’re 100% right! Real PE happens on the field with students, never inside a document. The only reason any tool is worth touching is if it REMOVES busywork so required school admin takes 5 minutes instead of eating up your Sunday. Wishing you great classes out there! 🙌',
    valueWithLink:
      'Fair point — and I genuinely agree 100% that teaching on the field comes first! 🙌 We actually built PE SmartPlan for the exact opposite of overcomplicating: schools still require weekly plans & diagrams, so we wanted a 5-minute shortcut to clear paperwork fast and get back to coaching. If you ever want to test whether it actually saves time (or bluntly tell us what to cut), feel free to peek here: {{APP_LINK}} — zero pressure, and thank you for keeping it real! 🙏',
    zaloShort:
      '100% agree — real PE happens on the field, not in Word docs! 🙌 This tool only exists to clear required weekly paperwork in 5 minutes instead of hours ({{APP_LINK}}). Always welcome blunt feedback on what to simplify! 🙏',
  },
];

export const GROUP_VALUE_POST_TEMPLATES: GroupValuePostTemplate[] = [
  {
    id: 'val_post_0_sunday_coffee_new_ui',
    badge: 'Bài tâm huyết tác giả · Giao diện mới',
    title: 'Nhâm Nhi Ly Cà Phê Cuối Tuần Mà Soạn Giảng Vẫn Trôi Chảy — PE SmartPlan 2.0 Mới',
    benefitSummary: 'Mở đầu gần gũi về cuối tuần thư giãn + giới thiệu giao diện mới gọn gàng & link pe.smartplan.pro.vn',
    recommendedChannel: 'both',
    facebookContent: `☕ Làm thế nào để quý thầy cô có những giây phút thư giãn sau một tuần học vất vả, nhâm nhi ly cà phê mà công việc soạn giảng vẫn trôi chảy? Nếu quý thầy cô biết đến ứng dụng soạn giáo án tự động PE SmartPlan 2.0 này thì hay biết mấy!

👉 Truy cập liên kết trang trải nghiệm ứng dụng tại website: https://pe.smartplan.pro.vn/

✨ Giao diện PE SmartPlan 2.0 trông đã gọn và linh hoạt hơn rất nhiều. Hy vọng những nâng cấp này sẽ tối ưu không gian và tăng khả năng làm việc của quý thầy cô.

💻 Mẹo dùng hiệu quả:
- Máy tính / iPad: tối ưu nhất cho công việc soạn giảng và xuất giáo án.
- Điện thoại: thuận tiện để xem trước, truy cập nhanh nội dung cần dạy cho tuần.

📩 Mọi góp ý cải tiến của quý thầy cô xin gửi về địa chỉ email: quantri@smartplan.pro.vn
Nếu thấy hữu ích, thầy cô hãy Like và Chia sẻ để nhiều đồng nghiệp được sử dụng miễn phí nhé! ❤️

#PESmartPlan — Trả lại ngày Chủ nhật thảnh thơi!
#SmartPlan — Reset, relax, remember to use it.`,
    facebookFirstComment: `👉 Trải nghiệm miễn phí PE SmartPlan 2.0 tại: https://pe.smartplan.pro.vn/\n📩 Mọi góp ý cải tiến xin gửi về: quantri@smartplan.pro.vn\nChúc quý thầy cô một cuối tuần thật thảnh thơi bên ly cà phê! ☕❤️`,
    zaloContent: `☕ Làm thế nào để quý thầy cô có những giây phút thư giãn cuối tuần, nhâm nhi ly cà phê mà công việc soạn giảng vẫn trôi chảy?
👉 Mời quý thầy cô trải nghiệm phiên bản giao diện mới gọn gàng hơn của PE SmartPlan 2.0 tại: https://pe.smartplan.pro.vn/
- Máy tính / iPad: tối ưu cho công việc soạn giảng & xuất Word/PDF.
- Điện thoại: xem trước và truy cập nhanh bài dạy trong tuần.
📩 Góp ý cải tiến xin gửi về: quantri@smartplan.pro.vn
#PESmartPlan — Trả lại ngày Chủ nhật thảnh thơi! ☕❤️`,
    hashtags: ['#PESmartPlan', '#TraLaiNgayChuNhatThanhThoi', '#SmartPlan', '#GiaoAnGDTC'],
  },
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
  {
    id: 'val_post_7_intl_polite_intro',
    badge: '🌍 Quốc tế & ĐNÁ · Lịch sự, tôn trọng cộng đồng',
    title: '[EN · Lịch sự] Fellow PE Teacher Sharing a Free Lesson Plan & Drill Diagram Tool (ASEAN K–12)',
    benefitSummary: 'Bài đăng tiếng Anh lịch sự, khiêm tốn cho nhóm GV Thể dục quốc tế / Đông Nam Á (không phản cảm)',
    recommendedChannel: 'facebook',
    facebookContent: `Hello fellow PE teachers across Southeast Asia & around the world! 👋

Apologies in advance if this is a bit sudden — I’m a Physical Education teacher from Vietnam. Like many of us teaching Primary, Middle, and High School PE, I love being out on the court with students, but I used to spend every Sunday evening wrestling with Word tables and hand-drawing formation arrows.

Over the past year, I built a simple, visual web tool called PE SmartPlan specifically for PE teachers to:
• Draft structured K–12 PE lesson plans in minutes (clean Word/PDF export)
• Drag-and-drop court/field formation diagrams & animated movement demos
• Save prep time for rainy-day indoor lessons and weekly units

It’s free to try — I’d be genuinely honored to hear honest feedback from colleagues in Singapore, the Philippines, Malaysia, Indonesia, Thailand, and beyond so we can make it even better for real PE teachers.

(I’ll leave the link gently in the first comment to keep the feed clean — moderators, please feel free to remove if not allowed. Wishing everyone a joyful, energetic week on the field! 🙏🏃‍♂️)`,
    facebookFirstComment: `🙏 Thank you for letting me share! You can try PE SmartPlan free here (supports English & Vietnamese, works on desktop & mobile): {{APP_LINK}}\n💬 Which grade levels do you teach (Primary, Middle, or High School)? I’d love to learn what prep task takes up most of your time!`,
    zaloContent: `Hello fellow PE teachers! 👋 Apologies for dropping in — I’m a PE teacher from Vietnam sharing a free K–12 PE lesson-plan & formation-diagram tool I built to save Sunday prep time: {{APP_LINK}}. Would truly appreciate any honest feedback from fellow teachers! 🙏`,
    hashtags: [
      '#PETeacher',
      '#PhysicalEducation',
      '#PrimaryPE',
      '#MiddleSchoolPE',
      '#HighSchoolPE',
      '#SEAPETeachers',
      '#ASEANTeachers',
      '#MAPEHTeacher',
      '#GuruPJOK',
      '#CikguPJK',
    ],
  },
  {
    id: 'val_post_8_intl_rainy_warmup_gift',
    badge: '🌍 Quốc tế · Trao giá trị trước (3 mẹo sân tập)',
    title: '[EN · Trao giá trị] 3 Zero-Equipment PE Warm-Ups (Primary–High School) + Free Diagram Helper',
    benefitSummary: 'Tặng 3 hoạt động khởi động dùng được ngay cho GV quốc tế rồi mới chia sẻ nhẹ link ở bình luận #1',
    recommendedChannel: 'facebook',
    facebookContent: `Greetings fellow PE & Sports teachers! 🏃‍♀️☀️

Hope your week on the court is going smoothly! Sharing 3 quick zero-equipment warm-ups that work well across Primary, Middle, and High School classes (even in tight spaces or rainy days):

1️⃣ Traffic Light Balance (Primary): Green = light jog, Yellow = quick skips, Red = freeze on 1 foot for 3 seconds.
2️⃣ Mirror Footwork (Middle School): Pairs face each other 2m apart — Partner A leads lateral shuffles for 20s, Partner B mirrors without crossing feet.
3️⃣ Whistle Grouping + Core Hold (High School): Light jog around the perimeter; blow the whistle and call a number (e.g., "4!") — groups form instantly and hold a 10-second plank together.

What’s your go-to 3-minute warm-up when you have zero cones or balls ready? Drop yours below so we can all learn from each other! 👇

(P.S. If anyone ever needs a quick free tool to sketch formation diagrams or clean PE lesson tables, I’ll drop a fellow-teacher link quietly in the first comment.)`,
    facebookFirstComment: `🎯 Free visual PE formation diagram & K–12 lesson planner (built by a PE teacher): {{APP_LINK}}\nFeel free to try it anytime — wishing all teachers a healthy, voice-saving week! 🙏`,
    zaloContent: `3 quick zero-equipment PE warm-ups for Primary–High School:\n1) Traffic Light Balance\n2) Mirror Footwork\n3) Whistle Grouping + 10s Plank\nFree PE diagram & lesson planner helper for fellow teachers: {{APP_LINK}} 🏃‍♂️`,
    hashtags: [
      '#PhysEd',
      '#PETeacher',
      '#PrimaryPE',
      '#SecondaryPE',
      '#HighSchoolPE',
      '#SEAPETeachers',
      '#SingaporePE',
      '#DepEdMAPEH',
      '#PendidikanJasmani',
    ],
  },
  {
    id: 'val_post_9_intl_question_poll',
    badge: '🌍 Quốc tế · Hỏi thăm nhẹ nhàng kéo bình luận',
    title: '[EN · Khảo sát nhẹ] Fellow PE Teachers in Southeast Asia: What Takes Most of Your Prep Time?',
    benefitSummary: 'Mở cuộc trò chuyện cực tự nhiên với GV quốc tế (100% lịch sự, không bán hàng, dễ kết bạn đồng nghiệp)',
    recommendedChannel: 'facebook',
    facebookContent: `Quick friendly question for fellow Primary, Middle, and High School PE teachers across Southeast Asia! 🌏🤝

Between outdoor classes, sports days, and school duties, which paperwork task takes up the most of your weekend right now?

A) Writing & formatting weekly PE lesson plans
B) Drawing clear drill / formation diagrams for students
C) Planning backup indoor lessons for sudden heavy rain
D) Tracking student fitness assessments

I’m a PE teacher in Vietnam working on free digital resources to make PE teachers’ weekends a little lighter, so I’d genuinely love to hear what’s toughest at your school. Thank you so much for sharing! 🙏`,
    facebookFirstComment: `Thank you to everyone who replies! 🙏 If you’d like to see the free K–12 PE lesson & diagram workspace I’m building based on teachers’ feedback, here it is: {{APP_LINK}} (always happy to adapt it to your local curriculum!).`,
    zaloContent: `Friendly question for fellow PE teachers: Which takes up more of your weekend — formatting PE lesson plans, drawing drill diagrams, or planning rainy-day indoor classes? Would love to hear your thoughts! 🙏`,
    hashtags: [
      '#SEAPETeachers',
      '#ASEANTeachers',
      '#PETeacher',
      '#PhysicalEducation',
      '#PrimaryPE',
      '#MiddleSchoolPE',
      '#HighSchoolPE',
      '#ThaiPETeacher',
      '#GuruPJOK',
    ],
  },
  {
    id: 'val_post_10_intl_admin_paperwork_collab',
    badge: '🌍 Quốc tế · Hỏi thăm khó khăn hành chính & Mời hợp tác',
    title: '[EN · Lắng nghe & Hợp tác] What Software Do You Use for PE Admin & Lesson Paperwork?',
    benefitSummary: 'Hỏi chân thành về khó khăn tìm công cụ soạn thảo hành chính, phần mềm đang dùng, ngỏ ý kết nối hợp tác phát triển & gửi lời chúc ấm áp',
    recommendedChannel: 'facebook',
    facebookContent: `Hello fellow PE teachers across Primary, Middle, and High Schools in Southeast Asia! 👋🌏

One thing many PE teachers quietly struggle with is administrative paperwork — weekly lesson plans, curriculum mapping, drill/formation diagrams, fitness tracking, and term reports. Most general education tools are built for classroom subjects, so finding software that truly fits Physical Education can be surprisingly difficult.

I’d genuinely love to learn from colleagues in your school:
1️⃣ What is the hardest part for you when searching for tools to handle PE lesson planning & administrative paperwork?
2️⃣ Which software or apps are you currently using (Word, Excel, Google Docs, Canva, or a school platform), and what do you wish they did better?

As a PE teacher from Vietnam who is building a dedicated digital workspace for PE educators, I truly hope to connect and collaborate with fellow teachers across Southeast Asia so we can co-design software that genuinely fits real PE teaching needs.

Wishing you, your colleagues, and your students good health, sunny courts, and peaceful, paperwork-free weekends ahead! 🙏☀️🏃‍♂️`,
    facebookFirstComment: `🤝 Thank you so much for sharing your experience! If you’d like to connect or take a look at the early PE workspace we’re developing together with teachers, feel free to reply here or check it out anytime: {{APP_LINK}} — every suggestion from your school context is deeply appreciated!`,
    zaloContent: `Hello fellow PE teachers! 👋 Curious to learn from your school: what difficulties do you face finding tools for PE administrative & lesson paperwork, and which software are you currently using? I’d truly love to connect and collaborate to build a tool that fits PE teachers better. Wishing you good health and peaceful weekends ahead! 🙏`,
    hashtags: [
      '#PrimaryPE',
      '#MiddleSchoolPE',
      '#HighSchoolPE',
      '#SEAPETeachers',
      '#ASEANTeachers',
      '#PETeacher',
      '#PhysicalEducation',
      '#SingaporePE',
      '#DepEdMAPEH',
      '#GuruPJOK',
      '#CikguPJK',
      '#ThaiPETeacher',
    ],
  },
  {
    id: 'val_post_11_bilingual_sea_tools_survey',
    badge: '🌏 Song ngữ EN–VI · Hỏi phần mềm đang dùng & Kết nối hợp tác',
    title: '[Song ngữ EN · VI] Hỏi Thăm Công Cụ Soạn Thảo Hành Chính GV Thể Dục & Mong Muốn Hợp Tác Phát Triển',
    benefitSummary: 'Bài song ngữ Anh – Việt cực lịch sự, dễ tiếp cận cả GV Đông Nam Á lẫn GV trường quốc tế tại Việt Nam',
    recommendedChannel: 'both',
    facebookContent: `Hello fellow PE teachers in Southeast Asia! 🌏
Do you find it difficult to search for software designed specifically for PE administrative paperwork (lesson plans, formation diagrams, fitness records)? What tools are you currently using at your school?
I would truly love to connect and collaborate with fellow teachers to develop a tool that fits real PE workflows even better. Wishing you great health, joyful classes, and relaxing weekends! 🙏☀️

🇻🇳 Chào quý thầy cô Giáo dục thể chất các cấp Tiểu học, THCS và THPT!
Thực tế đa số phần mềm hiện nay đều thiết kế cho các môn văn hóa, nên việc tìm một công cụ hỗ trợ soạn thảo hồ sơ hành chính, giáo án, sơ đồ đội hình và theo dõi thể lực riêng cho giáo viên Thể dục vẫn còn rất nhiều khó khăn.
Thầy cô hiện đang dùng phần mềm nào (Word, Excel, Canva, Google Docs...) và thấy bất tiện nhất ở khâu nào ạ?
Mình rất mong được lắng nghe, kết nối và hợp tác cùng quý thầy cô để hoàn thiện một phần mềm thật sự gọn nhẹ và phù hợp hơn với đặc thù nghề Thể dục của chúng ta.
Kính chúc quý thầy cô luôn dồi dào sức khỏe, sân tập luôn rộn ràng tiếng cười và có thật nhiều ngày cuối tuần thảnh thơi bên gia đình! ❤️🏃‍♂️`,
    facebookFirstComment: `🤝 Rất mong được kết nối và nhận góp ý trực tiếp từ quý thầy cô! / Truly grateful to connect and co-develop with fellow PE teachers: {{APP_LINK}} 🙏`,
    zaloContent: `Chào quý thầy cô GDTC! 👋 Thầy cô hiện đang dùng phần mềm nào để soạn giáo án và hồ sơ hành chính bộ môn, có gặp khó khăn khi tìm công cụ phù hợp cho môn Thể dục không ạ? Mình rất mong được kết nối và hợp tác cùng thầy cô để hoàn thiện phần mềm sát thực tế hơn. Chúc quý thầy cô luôn khỏe mạnh, giảng dạy vui vẻ và cuối tuần thật thảnh thơi! ❤️`,
    hashtags: [
      '#PrimaryPE',
      '#MiddleSchoolPE',
      '#HighSchoolPE',
      '#SEAPETeachers',
      '#ASEANTeachers',
      '#PETeacher',
      '#GDTC',
      '#SingaporePE',
      '#DepEdMAPEH',
      '#GuruPJOK',
      '#CikguPJK',
      '#ThaiPETeacher',
    ],
  },
  {
    id: 'val_post_12_vn_hanh_chinh_hop_tac',
    badge: '🇻🇳 Đồng nghiệp VN · Lắng nghe & Hợp tác phát triển phần mềm',
    title: '[VN · Chân thành] Thầy Cô Đang Dùng Phần Mềm Nào Để Soạn Hồ Sơ Hành Chính GDTC? Mong Được Kết Nối Hợp Tác',
    benefitSummary: 'Hỏi thăm chân thành nỗi khó tìm công cụ soạn thảo hành chính, khảo sát phần mềm đang dùng, mời đồng hành góp ý phát triển & lời chúc ấm áp',
    recommendedChannel: 'both',
    facebookContent: `Chào quý thầy cô Giáo dục thể chất các cấp Tiểu học, THCS và THPT! 👋🏃‍♂️

Bên cạnh giờ đứng sân nắng gió, công việc soạn thảo hành chính của giáo viên Thể dục mình cũng không hề ít: từ kế hoạch bài dạy, lịch báo giảng, sổ theo dõi thể lực, vẽ sơ đồ đội hình cho tới báo cáo hội khỏe, thi đấu... Thế nhưng tìm được một công cụ hỗ trợ đúng đặc thù môn Thể dục lại rất khó vì hầu hết phần mềm đều làm cho các môn học trong lớp.

Mình rất muốn hỏi thăm thực tế từ quý thầy cô:
1️⃣ Thầy cô có gặp khó khăn khi tìm công cụ hỗ trợ soạn thảo hồ sơ, giáo án hành chính cho môn GDTC không?
2️⃣ Hiện tại thầy cô đang dùng phần mềm nào (Word, Excel, Canva, AI...) và khâu nào khiến thầy cô tốn thời gian nhất mỗi tuần?

Bản thân mình cũng là người trong nghề nên rất mong muốn được kết nối, lắng nghe và hợp tác cùng quý thầy cô ở các trường để cùng xây dựng một phần mềm hỗ trợ thật sự sát thực tế, dễ dùng và giảm tải tối đa sổ sách cho anh em GDTC.

Cuối bài, xin kính chúc quý thầy cô luôn thật nhiều sức khỏe, giữ giọng khỏe, tràn đầy năng lượng trên sân tập và có những ngày cuối tuần thật bình an, thảnh thơi bên gia đình! ❤️🙏`,
    facebookFirstComment: `🤝 Cảm ơn quý thầy cô đã chia sẻ góc nhìn thực tế! Thầy cô nào muốn trải nghiệm trước bản thử nghiệm và góp ý cùng phát triển phần mềm phù hợp hơn thì nhắn mình hoặc xem tại đây nhé: {{APP_LINK}} ❤️`,
    zaloContent: `Chào quý thầy cô GDTC! 👋
Mình muốn hỏi thăm chút thực tế: hiện tại thầy cô đang dùng phần mềm nào để soạn giáo án và hồ sơ hành chính môn Thể dục, có thấy khó tìm công cụ phù hợp cho đặc thù bộ môn mình không ạ?
Mình rất mong được kết nối và hợp tác cùng quý thầy cô để phát triển phần mềm ngày càng phù hợp, gọn nhẹ hơn cho anh em trong nghề.
Kính chúc quý thầy cô luôn dồi dào sức khỏe, công tác tốt và cuối tuần thật thảnh thơi bên gia đình! ❤️🙏`,
    hashtags: [
      '#GDTC',
      '#GiaoVienGDTC',
      '#PrimaryPE',
      '#MiddleSchoolPE',
      '#HighSchoolPE',
      '#SEAPETeachers',
      '#ASEANTeachers',
      '#PETeacher',
    ],
  },
  {
    id: 'val_post_13_intl_why_app_and_market_tools_en',
    badge: '🌍 International · Founder Why & Market Tools Survey',
    title: '[EN · Authentic] Why We Built This PE App (Real Field Needs) — What Market Apps Do You Use? 🙏',
    benefitSummary: 'Nói thật lý do tạo ứng dụng từ nhu cầu thực tế của GV nước ngoài (lớp đông, trời mưa, 5 app rời rạc, hồ sơ theo từng nước), hỏi ứng dụng thị trường họ đang dùng để cải tiến tương lai + cảm ơn & lời chúc',
    recommendedChannel: 'facebook',
    facebookContent: `Hello fellow Primary, Middle & High School PE teachers across Southeast Asia and around the world! 👋

I’d like to share honestly why we started building a dedicated PE app — not from a tech office guessing features on paper, but from real everyday life on the school court:

1️⃣ Real classes aren’t textbook-perfect: We manage 35–50 mixed-ability students, shared courts, limited equipment, and sudden rain requiring instant safe indoor swaps.
2️⃣ Real PE paperwork never stops: Country-aligned lesson plans (DLL / RPH / Modul Ajar / MOE / IB / SHAPE), court diagrams, safety cues, and student fitness assessments eat up our weekends.
3️⃣ Generic office apps weren’t made for PE: Most of us juggle 5 separate tools (Word/Docs, Excel/Sheets, Canva/PowerPoint, YouTube, chat apps) just to prepare one clear lesson.

Because we want to keep building for real needs — never guesswork — may I kindly ask:
👉 Which apps or software on the market are you currently using for PE planning, diagrams, assessment, or admin (e.g., Google Docs, Word, Excel, Canva, iDoceo, PE Central, ClassDojo, Sworkit, or local templates)?
👉 What do you love about them, and what is still missing that you wish a future PE app would solve?

Thank you so much for sharing your real experience to help us build a better tool for our PE community. Wishing you great health, joyful & safe classes, and peaceful weekends with your loved ones! 🙏🌿🤝`,
    facebookFirstComment: `🙏 Thank you sincerely for every honest comment! If you’d like to test what we’ve built so far and tell us candidly what should be improved for real schools, you’re always welcome here: {{APP_LINK}}`,
    zaloContent: `Hello fellow PE teachers! 👋
We built a dedicated PE workspace from real schoolyard struggles (large classes, rainy-day swaps, heavy paperwork & juggling 5 separate apps).
Could you kindly share which apps on the market you currently use for PE planning or admin, so we can learn and improve this tool for the future?
Thank you so much — wishing you good health, joyful classes & restful weekends! 🙏🌿`,
    hashtags: [
      '#PrimaryPE',
      '#ElementaryPE',
      '#MiddleSchoolPE',
      '#HighSchoolPE',
      '#SEAPETeachers',
      '#ASEANTeachers',
      '#PhysicalEducation',
      '#PETeacher',
      '#SingaporePE',
      '#DepEdMAPEH',
      '#GuruPJOK',
      '#CikguPJK',
      '#ThaiPETeacher',
      '#GDTC',
      '#PESmartPlan',
    ],
  },
  {
    id: 'val_post_14_bilingual_why_and_market_tools',
    badge: '🌏 Song ngữ EN–VI · Lý do ra đời & Hỏi ứng dụng thị trường',
    title: '[EN–VI] Lý Do Ra Đời Ứng Dụng Từ Nhu Cầu Thật · Thầy Cô Đang Dùng Ứng Dụng Nào Trên Thị Trường?',
    benefitSummary: 'Bài song ngữ chân thành giải thích lý do làm ứng dụng từ nhu cầu thực tế trên sân, hỏi thẳng ứng dụng thị trường đang dùng để học hỏi phát triển tương lai + cảm ơn & lời chúc',
    recommendedChannel: 'both',
    facebookContent: `Warm greetings to fellow Primary, Middle & High School PE teachers! 🌏

Why did we build this PE app? Not to draw fancy features on paper — but because real PE teachers juggle large classes, shared courts, sudden rainy days, country-specific paperwork (DLL, RPH, Modul Ajar, MOE, IB, GDPT 2018), and 4–5 disconnected apps every week.

👉 Which apps on the market are you currently using for PE lessons, diagrams, or admin? Sharing what works well (and what still feels clunky) will help us build a much better tool for the future.
Thank you warmly — wishing you good health, joyful classes, and peaceful weekends! 🙏🌿

---

🇻🇳 Thân chào quý thầy cô Giáo dục Thể chất các cấp Tiểu học, THCS & THPT!
Lý do ứng dụng này ra đời hoàn toàn xuất phát từ nhu cầu thực tế của người đứng sân — không phải vẽ ra trên giấy:
• Dạy lớp đông, học sinh nhiều mức thể lực, thường xuyên cần phương án thay thế khi trời mưa hoặc thiếu sân bãi.
• Hồ sơ hành chính, giáo án, sơ đồ sân tập và theo dõi thể lực mất nhiều giờ mỗi tuần vì phải chắp vá 4–5 phần mềm rời rạc (Word, Excel, Canva, YouTube…).

👉 Hiện trên thị trường thầy cô đang dùng loại ứng dụng nào? Rất mong thầy cô chia sẻ để giúp ứng dụng phát triển sát thực tế và tốt hơn trong tương lai.
Xin chân thành cảm ơn và kính chúc quý thầy cô luôn dồi dào sức khỏe, vững tay nghề và bình an bên gia đình! 🙏🌿🤝`,
    facebookFirstComment: `🙏 Thank you for sharing your real tools & feedback! Explore our current build & share what we should improve next: {{APP_LINK}}\n🇻🇳 Chân thành cảm ơn mọi chia sẻ của thầy cô — mời thầy cô xem qua bản hiện tại và góp ý thêm tại: {{APP_LINK}}`,
    zaloContent: `Thân chào quý thầy cô GDTC! 🌏
Ứng dụng này ra đời từ nhu cầu thực tế của người đứng sân (lớp đông, đổi phương án khi trời mưa, giảm cảnh chắp vá 4–5 phần mềm Word/Excel/Canva cho hồ sơ hành chính).
👉 Hiện trên thị trường thầy cô đang dùng loại ứng dụng nào có thể chia sẻ để giúp ứng dụng phát triển tốt hơn trong tương lai không ạ?
Xin chân thành cảm ơn và kính chúc thầy cô thật nhiều sức khỏe, bình an! 🙏🌿`,
    hashtags: [
      '#PrimaryPE',
      '#MiddleSchoolPE',
      '#HighSchoolPE',
      '#SEAPETeachers',
      '#ASEANTeachers',
      '#PhysicalEducation',
      '#PETeacher',
      '#SingaporePE',
      '#DepEdMAPEH',
      '#GuruPJOK',
      '#CikguPJK',
      '#ThaiPETeacher',
      '#GDTC',
      '#PESmartPlan',
    ],
  },
  {
    id: 'val_post_15_vn_why_and_market_tools',
    badge: '🇻🇳 Tâm sự người làm nghề · Nhu cầu thật & Góp ý tương lai',
    title: '[VN · Tâm sự] Vì Sao Ứng Dụng Này Ra Đời? Thầy Cô Đang Dùng Ứng Dụng Nào Trên Thị Trường?',
    benefitSummary: 'Tâm sự chân thành lý do tạo app từ nỗi vất vả thật trên sân, hỏi ứng dụng thị trường thầy cô đang dùng để cùng cải tiến tương lai + lời cảm ơn & lời chúc ấm áp',
    recommendedChannel: 'both',
    facebookContent: `Thân chào quý thầy cô Giáo dục Thể chất Tiểu học, THCS & THPT! 👋

Hôm nay mình muốn chia sẻ thật lòng về lý do vì sao ứng dụng này ra đời — không phải vẽ ra tính năng cho đẹp, mà từ chính những nhu cầu thực tế hằng ngày của người đứng sân:
1️⃣ Lớp đông 35–50 học sinh, sân tập dùng chung, trời mưa bất chợt cần có ngay bài tập thay thế an toàn.
2️⃣ Hồ sơ hành chính, giáo án, sơ đồ đội hình trực quan và phiếu theo dõi thể lực ngốn hàng giờ cuối tuần.
3️⃣ Phần mềm văn phòng (Word, Excel, Canva…) không sinh ra cho môn Thể dục nên thầy cô phải tự chắp vá nhiều công cụ rời rạc.

👉 Hiện trên thị trường thầy cô đang dùng loại ứng dụng nào để hỗ trợ giảng dạy và làm hồ sơ hành chính? Thầy cô có thể chia sẻ điểm hay cũng như điều còn bất tiện để giúp chúng tôi phát triển ứng dụng phù hợp hơn trong tương lai không ạ?

Xin chân thành cảm ơn quý thầy cô đã lắng nghe và chia sẻ. Kính chúc thầy cô luôn mạnh khỏe, giữ giọng khỏe, mỗi tiết dạy đều an toàn – nhiều niềm vui và cuối tuần thật thảnh thơi bên gia đình! 🙏🌿🤝`,
    facebookFirstComment: `🙏 Chân thành cảm ơn mọi chia sẻ quý báu của quý thầy cô! Mời thầy cô xem qua bản hiện tại và góp ý thẳng thắn những gì cần cải thiện thêm tại: {{APP_LINK}}`,
    zaloContent: `Thân chào quý thầy cô GDTC! 👋
Lý do mình làm ứng dụng này không phải vẽ ra cho đẹp, mà vì muốn giảm bớt cảnh chắp vá Word/Excel/Canva và đỡ tốn cuối tuần cho hồ sơ hành chính môn Thể dục.
👉 Hiện trên thị trường thầy cô đang dùng loại ứng dụng nào có thể chia sẻ để giúp ứng dụng phát triển sát nhu cầu hơn trong tương lai không ạ?
Xin chân thành cảm ơn và kính chúc quý thầy cô luôn dồi dào sức khỏe, bình an! 🙏🌿`,
    hashtags: [
      '#GDTC',
      '#GiaoVienTheDuc',
      '#PrimaryPE',
      '#MiddleSchoolPE',
      '#HighSchoolPE',
      '#SEAPETeachers',
      '#ASEANTeachers',
      '#PhysicalEducation',
      '#PETeacher',
      '#PESmartPlan',
    ],
  },
  {
    id: 'val_post_16_debate_lo_ma_day_vn',
    badge: '🔥 Tranh luận · Chê & Phản biện thẳng (Tương tác rất cao)',
    title: '[Tranh luận] "Lo mà dạy đi, giáo án thì cái nào mà chẳng được, mất thời gian!" — ĐÚNG hay SAI?',
    benefitSummary: 'Mở đầu bằng đúng câu chê gay gắt ngoài đời → Đồng cảm 100% rồi lật ngược nhẹ nhàng: công cụ sinh ra để CẮT BỚT thời gian làm hồ sơ, không phải vẽ thêm việc',
    recommendedChannel: 'both',
    facebookContent: `Có câu nói cực thẳng mà nhiều thầy cô Thể dục từng nghe (hoặc tự nghĩ trong bụng):

👉 "Lo mà dạy đi! Giáo án thì cái nào mà chẳng được, bày vẽ mất thời gian!"

Nói thật lòng nhé: câu này ĐÚNG 100% ở vế đầu!
Dạy giỏi hay không nhìn ngoài sân tập — học sinh có an toàn, có hào hứng vận động không — chứ không nằm trên tập giấy cất trong tủ.

Nhưng thực tế đi dạy lại có vế thứ hai: hồ sơ chuẩn CV 2345 / 5512, lịch kiểm tra chuyên môn, thao giảng, dự giờ… vẫn BẮT BUỘC phải nộp. Dùng đại file cũ trên mạng thì lúc in lệch bảng, sai tên bài, cuối cùng lại tốn thời gian ngồi sửa còn mệt hơn!

Chính vì đồng ý với câu "lo mà dạy đi, đừng tốn thời gian vào giáo án nữa", các công cụ gọn nhẹ cho GV GDTC mới ra đời để gom việc sổ sách từ 2–3 tiếng xuống còn vài phút — để thầy cô thực sự rảnh tay đứng sân và nghỉ ngơi cuối tuần!

💬 Thầy cô cứ chia sẻ thẳng thắn (đồng tình hay chê bai đều quý ạ): theo thầy cô, giáo án Thể dục nên tối giản tới mức nào là hợp lý nhất? (Link kiểm chứng công cụ miễn phí mình để dưới bình luận #1 cho gọn bài nhóm nhé 👇)`,
    facebookFirstComment: `💬 Rất mong nghe góc nhìn thẳng thắn từ quý thầy cô! Thầy cô nào muốn tự kiểm chứng xem công cụ có thật sự giúp giảm mất thời gian hay không thì dùng thử miễn phí tại: {{APP_LINK}} (thấy chỗ nào rườm rà cứ góp ý thẳng để đội ngũ @HL PE SM2.0 cắt gọn ạ!)`,
    zaloContent: `Hỏi thật lòng quý thầy cô trong nhóm: Có ý kiến bảo "Lo mà dạy đi, giáo án thì cái nào chẳng được, bày vẽ mất thời gian!"
Nghe tưởng gắt nhưng đúng 100% vế đầu — đứng sân dạy học trò vẫn là chính! Chỉ vì hồ sơ CV 2345/5512 vẫn bắt buộc phải có nên mới cần công cụ làm gọn trong 5 phút để đỡ tốn cuối tuần thôi ạ: {{APP_LINK}}
Thầy cô nghĩ sao về quan điểm này ạ? 👇`,
    hashtags: ['#GiaoVienGDTC', '#TranhLuanGiaoDuc', '#ChuyenNgheTheDuc', '#PESmartPlan'],
  },
  {
    id: 'val_post_17_debate_bay_ve_vn',
    badge: '🔥 Phản biện thực chiến · Không màu mè hình thức',
    title: '[Phản biện] "Bày vẽ đủ kiểu sơ đồ với công nghệ — ngày xưa chỉ cần cái còi vẫn dạy tốt!"',
    benefitSummary: 'Chạm thẳng nỗi ngại "bày vẽ hình thức", tôn trọng kinh nghiệm sân bãi và chỉ rõ công nghệ chỉ đáng dùng khi giúp thầy cô đỡ khàn cổ & đỡ thức khuya',
    recommendedChannel: 'both',
    facebookContent: `Nhiều thầy cô thực chiến nói rất thẳng:
👉 "Bày vẽ đủ kiểu sơ đồ với phần mềm, ngày xưa có mỗi cái còi với sân đất vẫn dạy học sinh chạy nhảy ngon lành!"

Hoàn toàn đồng ý: cái còi, khẩu lệnh và kinh nghiệm đứng sân của thầy cô KHÔNG phần mềm nào thay được! Nếu công cụ nào bắt thầy cô làm màu rườm rà thì đúng là "bày vẽ", nên bỏ ngay.

Công nghệ chỉ đáng dùng đúng 3 lúc nó giúp mình NHÀN HƠN thật sự:
1️⃣ Lớp đông 45–50 em: chiếu nhanh 1 sơ đồ trực quan 10 giây, cả lớp hiểu luôn chỗ đứng — đỡ khàn giọng hô đi hô lại.
2️⃣ Trời mưa to không có nhà đa năng: mở hình động tác nét cao / clip chuẩn lên TV lớp học cho các em học kỹ thuật tại chỗ nhẹ nhàng.
3️⃣ Có lịch dự giờ / kiểm tra hồ sơ: bấm vài giây ra sơ đồ sạch đẹp chèn vào Word chuẩn, khỏi thức đêm vẽ tay từng mũi tên!

💬 Theo thầy cô, trong dạy GDTC hiện nay, thứ gì thật sự hữu ích, còn thứ gì đúng là "bày vẽ hình thức" nên cắt bỏ nhất ạ? Bình luận chia sẻ thật lòng nhé! 👇`,
    facebookFirstComment: `🎯 Thầy cô cứ vào kiểm chứng bản miễn phí tại {{APP_LINK}} — chỗ nào thấy còn rườm rà hay "bày vẽ" cứ bình luận góp ý thẳng để @HL PE SM2.0 tinh gọn tối đa cho anh em đứng sân nhé!`,
    zaloContent: `Có ý kiến bảo: "Bày vẽ đủ kiểu sơ đồ với công nghệ, ngày xưa chỉ cần cái còi vẫn dạy tốt!"
Thật ra hoàn toàn đúng nếu công nghệ làm rườm rà thêm việc — nó chỉ đáng dùng khi giúp thầy cô đỡ khàn giọng xếp đội hình, có học liệu dạy ngày mưa và đỡ thức đêm vẽ tay khi dự giờ thôi ạ!
Thầy cô rảnh kiểm chứng bản miễn phí tại {{APP_LINK}} rồi góp ý thẳng chỗ nào cần cắt gọn nhé 🙏`,
    hashtags: ['#GiaoVienTheDuc', '#GDTC', '#GocNhinThangThan', '#SoDoDoiHinh', '#PESmartPlan'],
  },
  {
    id: 'val_post_18_debate_just_teach_en',
    badge: '🌍 International Debate · Candid & Disarming (EN)',
    title: '[EN · Debate] Unpopular PE Opinion: "Just Go Teach! Any Lesson Plan Works — Stop Overcomplicating It!"',
    benefitSummary: 'Bài tranh luận tiếng Anh cực hút tương tác trên nhóm GV Thể dục Quốc tế & Đông Nam Á — đồng tình với người thực chiến và chốt gọn triết lý cắt giảm giấy tờ',
    recommendedChannel: 'facebook',
    facebookContent: `Unpopular opinion I heard recently from a veteran PE teacher:
"Just go teach on the field! Any lesson plan works — stop wasting time overcomplicating PE with apps and fancy diagrams!"

Honestly? I respect that take 100%.
Great Physical Education comes from energy, safety, clear whistles, and real coaching on the court — NEVER from a pretty Word document.

The ONLY reason any PE planning tool should exist is the exact opposite of overcomplicating:
• Schools still require weekly paperwork (DLL / RPH / Modul Ajar / MOE / IB templates).
• Spending 3 hours every Sunday formatting tables takes energy AWAY from real teaching.
• If a tool clears required admin in 5 minutes so you can focus on students and rest on weekends, keep it. If it adds busywork, ditch it!

Fellow Primary, Middle & High School PE teachers across Southeast Asia — what’s your honest view? Agree, disagree, or somewhere in between? 👇🙏`,
    facebookFirstComment: `🗣️ Honest criticism is always welcome! If you’d like to test whether our 5-minute PE workspace actually removes busywork (or tell us bluntly what to cut), feel free to try it free here: {{APP_LINK}}`,
    zaloContent: `Unpopular PE opinion: "Just go teach! Any lesson plan works — stop overcomplicating PE with apps!"
Honestly 100% agree that teaching on the field comes first — which is why paperwork should take 5 minutes, not 3 hours every Sunday. What’s your take? (Free test & honest feedback welcome: {{APP_LINK}})`,
    hashtags: [
      '#PETeacher',
      '#PhysicalEducation',
      '#PrimaryPE',
      '#MiddleSchoolPE',
      '#HighSchoolPE',
      '#SEAPETeachers',
      '#ASEANTeachers',
      '#SingaporePE',
      '#DepEdMAPEH',
      '#GuruPJOK',
      '#CikguPJK',
      '#PESmartPlan',
    ],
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
@HL PE SM2.0 — Đội ngũ phát triển PE SmartPlan 2.0`,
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
  {
    id: 'inv_intl_polite_intro',
    title: '🌍 [English] Lời chào lịch sự gửi đồng nghiệp GV Thể dục quốc tế (Email / Messenger)',
    channel: 'email',
    emailSubject: 'Hello from a fellow PE teacher — sharing a free K–12 PE lesson & diagram tool',
    messageBody: `Dear {{NAME}},

Please excuse this unexpected message — I came across your inspiring Physical Education work and wanted to say hello as a fellow PE teacher from Vietnam.

Because most education software overlooks Physical Education, I built a free browser workspace called PE SmartPlan 2.0 to help Primary, Middle, and High School PE teachers spend less time on Sunday paperwork and more time enjoying teaching:
- Clean K–12 PE lesson plan builder (exports neatly to Word/PDF)
- Drag-and-drop court/field formation diagram studio & animated drill demos
- Works smoothly on desktop & mobile, with English and Vietnamese support

There is no obligation at all — if you ever have a spare moment to explore it or share a quick suggestion from your teaching context, I would be deeply appreciative:
👉 {{APP_LINK}}

Thank you kindly for your time, and wishing you and your students a healthy, energetic school term!

Warm regards,
@HL PE SM2.0 — PE SmartPlan 2.0 Development Team`,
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
