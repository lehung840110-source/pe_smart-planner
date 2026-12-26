import imgAiTransformWorld from '../assets/images/ai_transform_world_1796915952863.jpg';
import imgTwoGenerationsTeachers from '../assets/images/two_generations_teachers_1796915951971.jpg';
import imgSmartWorkflowPlans from '../assets/images/smart_workflow_plans_1796915952526.jpg';
import imgSocialMediaVsGrowth from '../assets/images/social_media_vs_growth_1796915955086.jpg';
import imgInvestInTools from '../assets/images/invest_in_tools_1796915954803.jpg';
import imgDigitalTransformationEdu from '../assets/images/digital_transformation_edu_1796915956083.jpg';
import imgFounderDedicationDesk from '../assets/images/founder_dedication_desk_1796917133177.jpg';
import imgSundayCoffeePeace from '../assets/images/sunday_coffee_peace_1796917135370.jpg';
import imgTeacherFamilyEvening from '../assets/images/teacher_family_evening_1796917134804.jpg';
import imgAllInOneTechHub from '../assets/images/all_in_one_tech_hub_1796917134588.jpg';
import imgPeSpecialistField from '../assets/images/pe_specialist_field_1796917139752.jpg';
import imgFutureMultiSubjectCampus from '../assets/images/future_multi_subject_campus_1796917135190.jpg';
import { BILINGUAL_LEGACY_LIBRARY_MAP } from './marketingPostLibraryBilingual';

export type MarketingLibraryCategoryId =
  | 'all'
  | 'skeptic_debate'
  | 'sea_international_collab'
  | 'founder_story_value'
  | 'ai_digital_analysis'
  | 'intro'
  | 'basic_features'
  | 'advanced_features'
  | 'teacher_pain_points'
  | 'highlights'
  | 'digital_era'
  | 'discussion_questions'
  | 'cost_and_comparison'
  | 'trial_and_collab'
  | 'community_project'
  | 'teacher_life_business';

export interface MarketingLibraryPost {
  id: string;
  category: Exclude<MarketingLibraryCategoryId, 'all'>;
  title: string;
  angle: string;
  suggestedMedia: string;
  illustrationUrl?: string;
  illustrationCaption?: string;
  openingQuestion?: string;
  body: string;
  /** Optional hand-crafted ultra-short English primary block (top) */
  shortEn?: string;
  /** Optional hand-crafted ultra-short Vietnamese block (bottom) */
  shortVi?: string;
  /** Optional concise English-first title for bilingual mode */
  bilingualTitle?: string;
  /** Optional concise bilingual first comment (EN + VI) */
  bilingualFirstComment?: string;
  hashtags: string[];
  ctaText: string;
  firstComment?: string;
}

export type LibraryCopyFormatMode = 'bilingual_short' | 'legacy_vi';

export const MARKETING_LIBRARY_CATEGORIES: Array<{
  id: MarketingLibraryCategoryId;
  label: string;
  shortLabel: string;
  badgeClass: string;
}> = [
  {
    id: 'all',
    label: 'Tất cả chủ đề',
    shortLabel: 'Tất cả',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
  },
  {
    id: 'skeptic_debate',
    label: 'Tranh luận · Chê & Phản biện thẳng thắn',
    shortLabel: 'Chê & Phản biện',
    badgeClass: 'bg-rose-50 text-rose-800 border-rose-300',
  },
  {
    id: 'sea_international_collab',
    label: 'Quốc tế & Đông Nam Á · Hỏi thăm & Hợp tác',
    shortLabel: 'Đông Nam Á & Hợp tác',
    badgeClass: 'bg-teal-50 text-teal-800 border-teal-300',
  },
  {
    id: 'founder_story_value',
    label: 'Tâm huyết tác giả & Giá trị cốt lõi',
    shortLabel: 'Tâm huyết & Giá trị',
    badgeClass: 'bg-amber-50 text-amber-900 border-amber-300',
  },
  {
    id: 'ai_digital_analysis',
    label: 'Phân tích AI & Chuyển đổi số',
    shortLabel: 'Phân tích AI & CĐS',
    badgeClass: 'bg-violet-50 text-violet-800 border-violet-200',
  },
  {
    id: 'intro',
    label: 'Giới thiệu ứng dụng',
    shortLabel: 'Giới thiệu',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
  },
  {
    id: 'basic_features',
    label: 'Tính năng cơ bản',
    shortLabel: 'Cơ bản',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  {
    id: 'advanced_features',
    label: 'Tính năng nâng cao',
    shortLabel: 'Nâng cao',
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  },
  {
    id: 'teacher_pain_points',
    label: 'Khó khăn khi soạn thủ công',
    shortLabel: 'Nỗi khó GV',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
  },
  {
    id: 'highlights',
    label: 'Đặc điểm nổi bật',
    shortLabel: 'Nổi bật',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  {
    id: 'digital_era',
    label: 'Thời đại công nghệ số',
    shortLabel: 'Công nghệ số',
    badgeClass: 'bg-cyan-50 text-cyan-800 border-cyan-200',
  },
  {
    id: 'discussion_questions',
    label: 'Câu hỏi gợi mở đa góc nhìn',
    shortLabel: 'Gợi mở thảo luận',
    badgeClass: 'bg-purple-50 text-purple-700 border-purple-200',
  },
  {
    id: 'cost_and_comparison',
    label: 'Phân tích chi phí & So sánh thị trường',
    shortLabel: 'Chi phí & So sánh',
    badgeClass: 'bg-orange-50 text-orange-800 border-orange-200',
  },
  {
    id: 'trial_and_collab',
    label: 'Trải nghiệm 120 ngày & Ưu đãi cộng tác',
    shortLabel: '120 ngày & Cộng tác',
    badgeClass: 'bg-teal-50 text-teal-800 border-teal-200',
  },
  {
    id: 'community_project',
    label: 'Dự án vùng khó & Lan tỏa cảm hứng',
    shortLabel: 'Dự án vùng khó',
    badgeClass: 'bg-pink-50 text-pink-800 border-pink-200',
  },
  {
    id: 'teacher_life_business',
    label: 'Chuyện đời · Chuyện nghề & Kinh tế GV',
    shortLabel: 'Chuyện đời & Kinh tế GV',
    badgeClass: 'bg-emerald-50 text-emerald-900 border-emerald-300',
  },
];

export const DEFAULT_MARKETING_LINKS = [
  'https://pe-smart-planner.vercel.app/',
  'https://giaoan2018.vercel.app/',
];

const CORE_HASHTAGS = [
  '#PeSmartPlan20',
  '#Pesmartplan',
  '#giaoantudong2018',
  '#giaoanthongminh',
  '#ungdungsoangiaoan',
  '#thietkebaidaytudong',
  '#videohoclieu',
  '#gdtc2018',
  '#pesmartapp',
];

const RAW_MARKETING_POST_LIBRARY: MarketingLibraryPost[] = [
  // ===================== 00. BÀI VIẾT TÁC GIẢ MỚI NHẤT (CÀ PHÊ CUỐI TUẦN & GIAO DIỆN MỚI) =====================
  {
    id: 'founder_sunday_coffee_clean_ui_v2',
    category: 'founder_story_value',
    title: 'Nhâm Nhi Ly Cà Phê Cuối Tuần Mà Soạn Giảng Vẫn Trôi Chảy — Giao Diện PE SmartPlan 2.0 Mới Gọn Gàng Hơn',
    bilingualTitle: 'Sip Your Weekend Coffee While Lesson Planning Flows — Meet the Cleaner PE SmartPlan 2.0 ☕',
    angle: 'Bài viết gốc tâm huyết của tác giả: chạm trực tiếp cảm giác thư giãn cuối tuần, giới thiệu giao diện mới tinh gọn theo từng khối/tuần, hướng dẫn chọn đúng thiết bị (Máy tính/iPad soạn giảng — Điện thoại xem nhanh) và kêu gọi góp ý qua quantri@smartplan.pro.vn.',
    suggestedMedia: 'Ảnh chụp giao diện PE SmartPlan 2.0 mới tinh gọn hoặc ảnh ly cà phê sáng Chủ nhật thảnh thơi',
    illustrationUrl: imgSundayCoffeePeace,
    illustrationCaption: 'PE SmartPlan 2.0 — Trả lại ngày Chủ nhật thảnh thơi! Reset, relax, remember to use it.',
    openingQuestion: 'Làm thế nào để quý thầy cô có những giây phút thư giãn sau một tuần học vất vả, nhâm nhi ly cà phê mà công việc soạn giảng vẫn trôi chảy?',
    shortEn: `☕ How can PE teachers truly unwind after a busy week, sip a warm coffee, and still keep weekly lesson planning flowing smoothly?

Meet the newly streamlined PE SmartPlan 2.0 — cleaner layout, larger readable typography, and focused single-grade/week editing:
👉 Try it free: https://pe.smartplan.pro.vn/

💻 Best on Laptop/iPad for full lesson authoring & Word/PDF export; 📱 handy on mobile for quick weekly previews before class.
📩 Feedback: quantri@smartplan.pro.vn
#PESmartPlan #SmartPlan — Reset, relax, remember to use it.`,
    shortVi: `☕ Làm thế nào để quý thầy cô có những giây phút thư giãn sau một tuần học vất vả, nhâm nhi ly cà phê mà công việc soạn giảng vẫn trôi chảy? Nếu quý thầy cô biết đến PE SmartPlan 2.0 thì nhẹ gánh biết bao!

👉 Trải nghiệm tại: https://pe.smartplan.pro.vn/
✨ Giao diện mới gọn, linh hoạt hơn rất nhiều — máy tính/iPad tối ưu cho soạn giảng, điện thoại xem nhanh bài dạy trong tuần.
📩 Góp ý cải tiến: quantri@smartplan.pro.vn — Like & chia sẻ để nhiều đồng nghiệp cùng dùng miễn phí nhé!`,
    body: `☕ Làm thế nào để quý thầy cô có những giây phút thư giãn sau một tuần học vất vả, nhâm nhi ly cà phê mà công việc soạn giảng vẫn trôi chảy? Nếu quý thầy cô biết đến ứng dụng soạn giáo án tự động PE SmartPlan 2.0 này thì hay biết mấy!

👉 Truy cập liên kết trang trải nghiệm ứng dụng tại website: https://pe.smartplan.pro.vn/

✨ Giao diện PE SmartPlan 2.0 mới trông đã gọn và linh hoạt hơn rất nhiều — mở rộng cỡ chữ dễ nhìn, tập trung đúng theo từng khối lớp và tuần học đang soạn. Hy vọng những nâng cấp này sẽ tối ưu không gian và tăng hiệu quả làm việc của quý thầy cô.

💻 Mẹo chọn thiết bị tối ưu:
• Máy tính / iPad: tối ưu nhất cho công việc soạn giảng, chỉnh sửa chi tiết và xuất giáo án Word / PDF.
• Điện thoại: thuận tiện để xem trước và truy cập nhanh nội dung cần dạy trong tuần mọi lúc mọi nơi.

📩 Mọi góp ý cải tiến của quý thầy cô xin gửi về địa chỉ email: quantri@smartplan.pro.vn
Nếu thấy hữu ích, quý thầy cô hãy Like và Chia sẻ để nhiều đồng nghiệp cùng được sử dụng miễn phí nhé! ❤️`,
    hashtags: [
      '#PESmartPlan',
      '#TraLaiNgayChuNhatThanhThoi',
      '#SmartPlan',
      '#ResetRelaxRememberToUseIt',
      '#GiaoAnGDTC',
      '#PeSmartPlan20',
    ],
    ctaText: 'Trải nghiệm ngay giao diện mới tinh gọn tại website chính thức:',
    firstComment: '👉 Trải nghiệm miễn phí PE SmartPlan 2.0 tại: https://pe.smartplan.pro.vn/\n📩 Gửi góp ý cải tiến về email: quantri@smartplan.pro.vn\n#PESmartPlan — Trả lại ngày Chủ nhật thảnh thơi! | #SmartPlan: Reset, relax, remember to use it. ☕',
    bilingualFirstComment: '👉 Try PE SmartPlan 2.0 free: https://pe.smartplan.pro.vn/ | Feedback: quantri@smartplan.pro.vn\n🇻🇳 Trải nghiệm miễn phí PE SmartPlan 2.0 tại: https://pe.smartplan.pro.vn/ — Trả lại ngày Chủ nhật thảnh thơi! ☕',
  },
  // ===================== 00A. TRANH LUẬN · CHÊ & PHẢN BIỆN THẲNG THẮN =====================
  {
    id: 'debate_01_lo_ma_day_di_vn',
    category: 'skeptic_debate',
    title: 'Phản biện thẳng: "Lo mà dạy đi, giáo án thì cái nào mà chẳng được, mất thời gian!"',
    bilingualTitle: 'Candid PE Debate: "Just Go Teach! Any Lesson Plan Works — Stop Wasting Time!" 🗣️',
    angle: 'Lấy chính câu chê gay gắt nhất làm mở bài gây chú ý cực mạnh → Đồng tình 100% ở vế "lo mà dạy ngoài sân" → Lật ngược vấn đề tinh tế: công cụ không bắt thầy cô dành thêm thời gian cho giáo án, mà sinh ra để CẮT BỎ sự mất thời gian đó!',
    suggestedMedia: 'Ảnh minh họa 2 thế hệ thầy cô GDTC trao đổi thẳng thắn trên sân trường',
    illustrationUrl: imgTwoGenerationsTeachers,
    illustrationCaption: '"Lo mà dạy đi, giáo án cái nào chẳng được!" — Nghe gắt nhưng lại đúng ở cốt lõi, chỉ khác ở cách tiết kiệm thời gian',
    openingQuestion: 'Có người góp ý thẳng: "Lo mà dạy đi, giáo án thì cái nào mà chẳng được, mất thời gian!" — Thầy cô nghe câu này thấy ĐÚNG hay SAI ạ?',
    shortEn: `A blunt comment every PE teacher has heard:
"Just go teach on the field! Any lesson plan works — stop wasting time on paperwork!"

Honestly? That statement is 100% RIGHT about what matters most: real teaching happens outdoors with students, not inside a Word document.
That’s literally WHY we built a 5-minute PE planning workspace — NOT to make teachers spend MORE time on lesson plans, but to get required paperwork, diagrams & Word exports done fast so you can focus on teaching and enjoy your weekend.

What’s your honest take — do you agree or disagree? 👇`,
    shortVi: `Có đồng nghiệp nói thẳng: "Lo mà dạy đi, giáo án thì cái nào mà chẳng được, mất thời gian!"
Nghe tưởng gắt nhưng lại ĐÚNG 100% ở vế đầu: dạy tốt ngoài sân cho học trò an toàn, vui khỏe mới là cốt lõi — không ai đánh giá thầy cô Thể dục chỉ qua xấp giấy!
Nhưng thực tế hồ sơ vẫn phải nộp, dự giờ vẫn phải có giáo án chuẩn CV 2345/5512. Công cụ không sinh ra để bắt thầy cô tốn thêm thời gian cho giáo án, mà để dọn gọn việc hồ sơ trong 5 phút cho thầy cô thực sự rảnh tay "lo mà dạy"! Thầy cô nghĩ sao ạ? 👇`,
    body: `Có một câu nói rất thẳng mà chắc chắn nhiều thầy cô Thể dục từng nghe (hoặc từng tự nghĩ trong bụng):

👉 "Lo mà dạy đi! Giáo án thì cái nào mà chẳng được, bày vẽ mất thời gian!"

Nghe qua tưởng hơi gắt, nhưng nói thật lòng: câu này ĐÚNG tới 100% ở phần cốt lõi!
Đúng là người giáo viên Thể dục giỏi hay không phải nhìn ngoài sân tập: học sinh có an toàn không, có được vận động hết mình không, có thích giờ Thể dục không — chứ không phải nhìn vào tập giáo án dày cộm cất trong tủ.

Nhưng chuyện đời đi dạy lại có một thực tế thứ hai mà ai cũng biết:
• Đầu năm, giữa kỳ, kiểm tra chuyên môn, thao giảng, dự giờ… hồ sơ giáo án chuẩn CV 2345 / 5512 vẫn là việc BẮT BUỘC phải có.
• Nếu "cái nào cũng được" kiểu tải đại file cũ trên mạng: lúc in ra lệch bảng, sai tên bài theo bộ sách, thiếu sơ đồ hoặc bị nhắc sửa lại — cuối cùng lại càng mất thời gian hơn!

Cho nên các công cụ hỗ trợ cho GV GDTC (như PE SmartPlan 2.0 của @HL PE SM2.0) KHÔNG hề sinh ra để bắt thầy cô ngồi cầu kỳ thêm với giáo án. Ngược lại, nó sinh ra vì chính câu nói "lo mà dạy đi, đừng mất thời gian vào giáo án nữa":
✅ Thay vì mất 2–3 tiếng tối Chủ nhật kẻ bảng, sửa chữ, vẽ mũi tên… thì gom gọn trong vài phút là xong bản chuẩn sạch đẹp.
✅ Xong sổ sách nhanh để thầy cô toàn tâm toàn ý lo đứng sân, giữ sức khỏe và dành buổi tối cho gia đình!

💬 Thầy cô cứ chia sẻ thẳng thắn nhé — kể cả quan điểm phản đối hay chê bai cũng cực kỳ quý: theo thầy cô, giáo án Thể dục nên tối giản tới mức nào là hợp lý nhất ạ?`,
    hashtags: [
      '#GiaoVienGDTC',
      '#TranhLuanGiaoDuc',
      '#ChuyenNgheTheDuc',
      '#GiaoAnGDTC',
      '#PESmartPlan',
      '#PeSmartPlan20',
    ],
    ctaText: 'Thầy cô cứ thử kiểm chứng xem nó giúp giảm hay làm mất thêm thời gian tại (miễn phí trải nghiệm):',
    firstComment: 'Rất mong được nghe góc nhìn thẳng thắn từ quý thầy cô — đồng tình hay phản biện đều quý! Thầy cô nào muốn tự kiểm chứng xem công cụ có thực sự rút gọn thời gian làm hồ sơ không thì dùng thử miễn phí tại: https://pe-smart-planner.vercel.app/',
    bilingualFirstComment: 'We welcome honest opinions — agree or disagree! Test for yourself whether it truly saves prep time (free): https://pe-smart-planner.vercel.app/\n🇻🇳 Rất mong nhận góp ý thẳng thắn hai chiều của thầy cô! Tự kiểm chứng bản dùng thử miễn phí tại: https://pe-smart-planner.vercel.app/',
  },
  {
    id: 'debate_02_bay_ve_du_kieu_vn',
    category: 'skeptic_debate',
    title: 'Góc phản biện: "Bày vẽ đủ kiểu sơ đồ với phần mềm — ngày xưa có cần đâu vẫn dạy tốt!"',
    bilingualTitle: '"Stop Overcomplicating PE With Diagrams & Apps — We Taught Fine Without Them!" 🤔',
    angle: 'Chạm thẳng định kiến "bày vẽ đủ kiểu, hình thức" của nhiều giáo viên thực chiến → Công nhận giá trị kinh nghiệm sân bãi → Chỉ rõ ranh giới giữa "bày vẽ hình thức" và "công cụ giúp đỡ khàn giọng, đỡ vẽ tay"',
    suggestedMedia: 'Ảnh minh họa giáo viên đứng sân dạy thực tế kết hợp công nghệ gọn nhẹ',
    illustrationUrl: imgPeSpecialistField,
    illustrationCaption: 'Không ai bắt thầy cô bày vẽ cầu kỳ — công nghệ chỉ đáng dùng khi nó giúp thầy cô NHÀN HƠN ngoài sân',
    openingQuestion: '"Bày vẽ đủ kiểu sơ đồ với công nghệ, ngày xưa bảng phấn – cái còi vẫn dạy tốt chán!" — Thầy cô đồng tình hay có góc nhìn khác ạ?',
    shortEn: `"Why overcomplicate PE with apps, diagrams, and visuals? We taught great classes with just a whistle and a clipboard!"

Fair point! A whistle, clear commands, and real coaching experience can NEVER be replaced by any app.
Tech is only worth using when it REMOVES extra work:
• Showing 45 students a clear court diagram in 10 seconds saves your voice from repeating the same setup 5 times.
• Ready-made visual drills save your sanity on sudden rainy days inside a tight classroom.

No gimmicks — only what truly makes a PE teacher’s day easier. What do you think? 👇`,
    shortVi: `"Bày vẽ đủ kiểu sơ đồ, video với phần mềm — ngày xưa chỉ cần cái còi vẫn dạy tốt chán!"
Nói thật là hoàn toàn đồng ý: cái còi, khẩu lệnh và kinh nghiệm đứng sân của người thầy KHÔNG phần mềm nào thay được!
Công nghệ chỉ đáng vứt đi nếu nó bắt giáo viên làm màu rườm rà; còn nó chỉ đáng dùng khi giúp thầy cô NHÀN HƠN thật: chiếu 1 sơ đồ 10 giây cả lớp 45 em hiểu luôn chỗ đứng (đỡ khàn cổ), hay hôm mưa to có ngay video động tác chuẩn cho các em xem trong lớp. Thầy cô thấy sao ạ? 👇`,
    body: `Mỗi lần nhắc tới phần mềm giáo án, sơ đồ đội hình hay học liệu số cho môn Thể dục, kiểu gì cũng có thầy cô lắc đầu nói rất thật:

👉 "Lại bày vẽ đủ kiểu! Ngày xưa chỉ có cái còi, sân đất với mấy cái cọc tiêu vẫn dạy học sinh chạy nhảy ngon lành, có cần vẽ vời công nghệ gì đâu!"

Nói công bằng nhé — quan điểm đó KHÔNG HỀ SAI!
Kinh nghiệm đứng sân, cách hô khẩu lệnh, cách quan sát sửa sai từng học sinh và giữ an toàn lớp học là thứ KHÔNG một phần mềm hay AI nào trên đời thay thế được. Nếu có công cụ nào bắt thầy cô phải ngồi bấm chỉnh phức tạp, làm màu chỉ để cho đẹp mắt báo cáo — thì đúng là "bày vẽ", nên bỏ ngay!

Nhưng thực tế lớp học hôm nay cũng có vài chỗ khác ngày xưa một chút:
1️⃣ Lớp đông 40–50 học sinh, sân chung nhiều lớp ồn ào: thay vì hô khàn cổ 5 lượt để xếp đội hình mới, nhiều thầy cô chỉ cần giơ sơ đồ trực quan (hoặc chiếu nhanh 10 giây) là học trò tự đứng đúng vị trí ngay.
2️⃣ Trời mưa bất chợt mà trường không có nhà đa năng: có sẵn hình ảnh động tác nét cao hoặc clip mô phỏng chuẩn kỹ thuật chiếu lên TV lớp học giúp tiết học nhẹ nhàng hơn hẳn so với cảnh ngồi chép lý thuyết.
3️⃣ Khi trường kiểm tra hồ sơ hoặc dự giờ chuyên đề: thay vì thức đêm ngồi vẽ mũi tên thủ công bằng Word cho kịp nộp, có sẵn công cụ bấm vài giây ra sơ đồ sạch đẹp — đỡ khổ cho chính mình!

👉 Tóm lại: Công cụ KHÔNG dùng để bày vẽ thêm việc. Cái gì giúp thầy cô đỡ khàn giọng, đỡ thức khuya thì dùng; cái gì rườm rà thì dẹp!

💬 Mời quý thầy cô bình luận thẳng thắn bên dưới: trong dạy Thể dục, yếu tố nào thầy cô thấy thật sự hữu ích, còn yếu tố nào đúng là "bày vẽ hình thức" nhất hiện nay ạ?`,
    hashtags: [
      '#GiaoVienTheDuc',
      '#GDTC',
      '#ChuyenNgheGDTC',
      '#GocNhinThangThan',
      '#SoDoDoiHinh',
      '#PESmartPlan',
    ],
    ctaText: 'Thầy cô cứ vào thử 1 phút và góp ý thẳng chỗ nào rườm rà để @HL PE SM2.0 cắt gọn hơn nữa tại:',
    firstComment: 'Nếu vào dùng thử thấy tính năng nào rườm rà hay "bày vẽ" không sát sân tập, thầy cô cứ chê thẳng bên dưới để đội ngũ @HL PE SM2.0 sửa gọn nhất có thể ạ! Link thử miễn phí: https://pe-smart-planner.vercel.app/',
    bilingualFirstComment: 'Tell us bluntly if anything feels unnecessary — we build to remove busywork, not add it! Free test: https://pe-smart-planner.vercel.app/\n🇻🇳 Thấy chỗ nào còn rườm rà thầy cô cứ chê thẳng để tụi mình cắt gọn nhé! Link dùng thử miễn phí: https://pe-smart-planner.vercel.app/',
  },
  {
    id: 'debate_03_giao_an_nao_chang_duoc_vn',
    category: 'skeptic_debate',
    title: 'Hỏi thật lòng: Giáo án Thể dục có thật sự "cái nào cũng được", hay chỉ mệt lúc kiểm tra & dự giờ?',
    bilingualTitle: 'Honest Poll: Does "Any PE Lesson Plan" Really Work — Or Only Until Observation Day? 👀',
    angle: 'Khảo sát thẳng thắn kiểu A/B/C chạm đúng tâm lý thực tế của giáo viên: bình thường không ai muốn mất công vì giáo án, nhưng đụng đợt kiểm tra/dự giờ lại rối → Kích thích cực nhiều bình luận tự nhiên',
    suggestedMedia: 'Ảnh minh họa thầy cô nhâm nhi cà phê sáng Chủ nhật nhẹ nhàng, không ôm đống giấy tờ',
    illustrationUrl: imgSundayCoffeePeace,
    illustrationCaption: 'Không ai muốn mất Chủ nhật cho giáo án — nhưng làm sao để vừa nhanh gọn vừa yên tâm khi kiểm tra?',
    openingQuestion: 'Hỏi thật lòng quý thầy cô GDTC: Bình thường mình có thấy giáo án "cái nào cũng được", nhưng hễ có lịch dự giờ hay kiểm tra chuyên môn là lại cuống cuồng chỉnh sửa không ạ?',
    shortEn: `Let’s be 100% honest as PE teachers 👇
On regular days, nobody wants to spend hours polishing a lesson plan — we just want to get outside and coach!
Until… sudden observation day or admin inspection arrives, and old copied templates turn into a Sunday-night formatting nightmare.

Which camp are you in?
A) Keep it ultra-minimal — real teaching happens on the court.
B) Reuse old Word files and tweak them when inspected.
C) Use a quick 5-minute tool so plans are always clean, ready, and off my mind.

Drop A, B, or C below — no judgment at all! 🙏`,
    shortVi: `Hỏi thật lòng anh em Thể dục nhé (không màu mè lý thuyết):
Bình thường đi dạy ai cũng nghĩ "giáo án cái nào chẳng được, quan trọng là đứng sân".
Nhưng tới lúc có lịch kiểm tra hồ sơ, thao giảng hay đổi bộ sách là lại đau đầu sửa từng trang Word bị vỡ bảng!
Thầy cô đang theo cách nào:
🅰️ Cực tối giản, chỉ giữ khung cơ bản nhất
🅱️ Xin/dùng lại file cũ rồi tới đợt kiểm tra mới sửa
🅲️ Dùng công cụ làm gọn 5 phút cho chuẩn sẵn cả năm, khỏi nghĩ nữa
Bình luận A, B hay C thật lòng bên dưới nhé! 👇`,
    body: `Hỏi thật lòng với nhau giữa anh em cùng đứng sân Thể dục nhé (bỏ qua hết mấy câu khẩu hiệu hoa mỹ):

Nhiều thầy cô nói thẳng:
"Giáo án Thể dục thì cái nào mà chẳng được, lên sân dạy thuộc nằm lòng rồi, ngồi gõ đi gõ lại chỉ tổ mất thời gian!"

Nghe cực kỳ đồng cảm luôn! Vì ai đứng lớp vài năm chẳng nắm chắc trình tự Khởi động – Cơ bản – Kết thúc trong đầu rồi. Bắt ngồi gõ tay lại từng ô bảng mỗi tuần đúng là vừa chán vừa mệt.

Chỉ có một khúc éo le mà hầu như ai cũng từng dính ít nhất vài lần:
• Dùng lại file cũ xin trên mạng thì sai mục tiêu theo CV 2345 / 5512 mới hoặc lệch tên bài của bộ sách trường đang dạy.
• Lúc bất ngờ có lịch dự giờ, thanh tra hay kiểm tra hồ sơ chuyên môn: mở file ra thấy bảng nhảy trang, ảnh mờ tịt, không có sơ đồ tổ chức… thế là lại thức khuya ngồi sửa trong stress!

👉 Vậy hiện tại thầy cô đang chọn cách nào cho nhẹ đầu nhất ạ?
🅰️ Tối giản hết mức có thể — miễn dạy tốt trên sân là chính.
🅱️ Dùng lại file cũ các năm trước, tới đợt kiểm tra thì thức đêm chỉnh lại sau.
🅲️ Dùng công cụ tự động lên khung chuẩn CV 2345/5512 + sơ đồ trong vài phút để hồ sơ sạch sẵn cả năm, khỏi phải bận tâm nữa!

💬 Thầy cô chọn A, B hay C cứ bình luận thật lòng bên dưới (hoặc góp ý thêm cách nào hay hơn nhé — mọi quan điểm trái chiều đều được tôn trọng tuyệt đối)! 🙏`,
    hashtags: [
      '#GiaoVienGDTC',
      '#HoiThatLong',
      '#GiaoAnTheDuc',
      '#CV2345',
      '#CV5512',
      '#PESmartPlan',
    ],
    ctaText: 'Nếu thầy cô muốn thử phương án C (làm gọn 5 phút để yên tâm cả năm) — dùng miễn phí tại:',
    firstComment: 'Cảm ơn quý thầy cô đã chia sẻ thật lòng! Thầy cô nào muốn thử nhanh phương án C (chọn Khối + Tuần, xuất Word chuẩn không vỡ bảng, có sẵn hình & sơ đồ) thì ghé dùng thử miễn phí tại: https://pe-smart-planner.vercel.app/',
    bilingualFirstComment: 'Thank you for sharing honestly! If you’d like to test Option C (5-minute clean PE plans & diagrams, free): https://pe-smart-planner.vercel.app/\n🇻🇳 Cảm ơn thầy cô đã bình luận thật lòng! Thử nhanh phương án C miễn phí tại: https://pe-smart-planner.vercel.app/',
  },
  {
    id: 'debate_04_intl_just_go_teach_en',
    category: 'skeptic_debate',
    title: 'Phản biện quốc tế (EN–VI): "Just go teach! Any PE lesson plan works — stop overcomplicating it!"',
    bilingualTitle: 'Unpopular PE Opinion: "Just Go Teach! Any Lesson Plan Works — Stop Overcomplicating It!" 🗣️🌏',
    angle: 'Bài tranh luận thẳng thắn bằng tiếng Anh (kèm tóm tắt Việt) cho cộng đồng GV Thể dục Đông Nam Á & Quốc tế: đồng tình rằng đứng sân mới là chính, công cụ chỉ nên tồn tại để xóa bỏ gánh nặng giấy tờ',
    suggestedMedia: 'Ảnh minh họa góc bàn soạn bài gọn nhẹ, đối chiếu thực tế sân tập và hồ sơ hành chính',
    illustrationUrl: imgSocialMediaVsGrowth,
    illustrationCaption: 'Agreeing with the skeptics: Good PE tools should REMOVE overcomplication, never add to it',
    openingQuestion: 'Unpopular opinion in PE: "Just focus on teaching on the field! Any lesson plan works — stop overcomplicating it with apps!" Do you agree or disagree?',
    shortEn: `Unpopular opinion I heard recently from a veteran PE teacher:
"Just go teach on the field! Any lesson plan works — stop overcomplicating PE with fancy apps and diagrams!"

Honestly? I respect that take 100%.
Great Physical Education is built on energy, safety, clear whistles, and real human connection on the court — NEVER on how pretty a document looks.

The ONLY reason a PE planning tool should exist is the exact opposite of "overcomplicating":
• Because schools STILL require weekly DLL / RPH / Modul Ajar / MOE / IB submissions.
• Because spending 3 hours every Sunday formatting tables takes energy AWAY from teaching.
• If a tool helps you finish required paperwork in 5 minutes and get back to real coaching (and your family), it’s doing its job. If it adds extra work, throw it away!

Fellow Primary, Middle & High School PE teachers across Southeast Asia — what’s your honest view? Agree, disagree, or somewhere in between? 🙏👇`,
    shortVi: `Bài phản biện tiếng Anh cực thu hút cho nhóm GV Thể dục Quốc tế & Đông Nam Á:
"Lo mà ra sân dạy đi! Giáo án nào chẳng được — đừng bày vẽ ứng dụng với sơ đồ rườm rà nữa!"
Đồng tình 100% rằng chất lượng tiết dạy nằm ngoài sân chứ không nằm trên giấy; nhưng vì nhà trường vẫn yêu cầu nộp hồ sơ hàng tuần (DLL/RPH/Modul Ajar/MOE/IB), công cụ chỉ đáng dùng khi nó CẮT BỚT việc giấy tờ xuống còn 5 phút để thầy cô thực sự rảnh tay dạy học!`,
    body: `Unpopular opinion I heard recently from a veteran PE teacher:

"Just focus on teaching on the field! Any lesson plan works — why waste time overcomplicating PE with apps and fancy diagrams?"

Honestly? I respect that viewpoint 100%.
Real Physical Education happens outdoors with active kids, clear safety cues, a loud whistle, and genuine coaching energy — NOT inside a polished Word document. No software will ever replace a caring, experienced PE teacher on the court.

Yet here is the other side many Primary, Middle, and High School PE teachers face every week:
1️⃣ Required paperwork doesn’t disappear: Whether it’s DLL (Philippines), RPH (Malaysia), Modul Ajar (Indonesia), MOE templates (Singapore), IB/PE rubrics, or local ministry plans — we still have to submit clean plans and diagrams.
2️⃣ "Overcomplicating" is when teachers are forced to juggle 5 clunky apps (Word, Excel, Canva, YouTube, PDF tools) late on Sunday night just to get through admin work.
3️⃣ A truly good PE tool should do the exact opposite: cut required paperwork down to 5 minutes so you spend LESS time at a desk and MORE energy teaching on the field (and resting with family).

If any app adds busywork, teachers SHOULD criticize it and skip it!

👉 Fellow PE teachers across Southeast Asia and worldwide: Where do you stand on this? Do you prefer ultra-minimal paper notes, reusing old files, or using a fast digital helper just to clear admin off your plate? I’d genuinely love to hear your honest (even blunt!) thoughts below. Thank you and wishing you safe, joyful classes! 🙏🌿`,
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
      '#ThaiPETeacher',
      '#PESmartPlan',
    ],
    ctaText: 'Critics welcome! Test whether our 5-minute PE workspace actually saves time (or tell us what to cut):',
    firstComment: 'Honest criticism makes tools better! If you’d like to test whether PE SmartPlan truly cuts paperwork (or tell us bluntly what feels unnecessary), you’re welcome to try it free here: https://pe-smart-planner.vercel.app/',
    bilingualFirstComment: 'Honest criticism is always welcome! Test whether PE SmartPlan truly cuts paperwork down to minutes (free): https://pe-smart-planner.vercel.app/\n🇻🇳 Rất hoan nghênh mọi góp ý thẳng thắn (kể cả lời chê)! Kiểm chứng bản dùng thử miễn phí tại: https://pe-smart-planner.vercel.app/',
  },
  // ===================== 00. QUỐC TẾ & ĐÔNG NAM Á · HỎI THĂM HÀNH CHÍNH, LỊCH SỰ & HỢP TÁC PHÁT TRIỂN =====================
  {
    id: 'sea_founder_01_why_this_app_and_market_tools_en',
    category: 'sea_international_collab',
    title: 'Lý do ra đời ứng dụng · Nhu cầu thực tế GV quốc tế & Hỏi app thị trường đang dùng (EN)',
    bilingualTitle: 'Why We Built This PE App (Real Field Needs) — What Tools Do You Use Today? 🙏🌿',
    angle: 'Nói thật lý do vì sao ứng dụng ra đời từ nỗi vất vả thật trên sân, đối chiếu nhu cầu thực tế của GV nước ngoài (không vẽ vời), hỏi thẳng ứng dụng thị trường đang dùng để cải tiến tương lai + cảm ơn & lời chúc',
    suggestedMedia: 'Ảnh minh họa góc bàn soạn bài của tác giả đồng hành cùng đồng nghiệp quốc tế',
    illustrationUrl: imgFounderDedicationDesk,
    illustrationCaption: 'Vì sao ứng dụng này ra đời? Lắng nghe nhu cầu thật & các ứng dụng thị trường GV quốc tế đang dùng',
    openingQuestion: 'What apps on the market are you currently using for PE planning & admin — and what do you wish they did better?',
    shortEn: `Hello fellow Primary, Middle & High School PE teachers! 👋

Why did we start building a dedicated app for Physical Education teachers?
Honestly, NOT to show off flashy tech — but because of real everyday struggles on the field:
• Teaching 35–50 mixed-ability students on shared courts (or sudden rainy-day indoor swaps)
• Spending Sunday nights formatting official PE paperwork (DLL / RPH / Modul Ajar / MOE / IB rubrics & fitness tracking)
• Juggling 5 separate generic apps (Word/Docs, Excel/Sheets, Canva, YouTube, messaging) just to finish ONE clear lesson with court diagrams and visual skill cues.

We want to build from real classroom needs — never guesswork.
👉 Could you kindly share which apps or software on the market you are currently using for PE planning, assessment, or admin (e.g., Google Docs, Word, Canva, iDoceo, PE Central, ClassDojo, Sworkit, or local templates)? What works great, and what still frustrates you?

Your honest feedback will directly guide how we improve this app for PE teachers in the future.
Thank you so much for your time and generosity — wishing you great health, safe & joyful classes, and peaceful rest with your loved ones! 🙏🌿`,
    shortVi: `Bài tiếng Anh chân thành giải thích rõ LÝ DO ứng dụng ra đời (từ thực tế lớp đông, trời mưa bất chợt, hồ sơ hành chính nhiều mẫu quốc gia và phải ghép 5 ứng dụng rời rạc), hỏi thầy cô nước ngoài hiện đang dùng ứng dụng nào trên thị trường để góp ý phát triển tương lai, kết thúc bằng lời cảm ơn và lời chúc sức khỏe.`,
    body: `Hello fellow Primary, Middle & High School PE teachers across Southeast Asia and around the world! 👋

I’d like to share honestly why we started creating a dedicated PE planning app — not from a corporate office guessing features on paper, but from real everyday life on the school court:

1️⃣ Real classes aren’t textbook-perfect: We teach 35–50 students with mixed abilities, limited equipment, shared courts, and sudden tropical rain that forces an instant indoor backup.
2️⃣ Real PE paperwork never stops: Weekly lesson plans, Daily Lesson Logs (DLL / RPH / Modul Ajar / MOE / IB / SHAPE formats), safety cues, differentiation notes, and student fitness assessments take hours every week.
3️⃣ Generic office apps weren’t built for PE: Most of us bounce between 5 different tools — Word or Google Docs for tables, Canva or PowerPoint to drag court arrows, Excel for fitness scores, YouTube for movement demos, and chat apps to share with colleagues.

That is the real reason this app exists: to bring lesson planning, court diagrams, visual movement cues, rainy-day backups, and clean printable exports into ONE simple workspace designed specifically for Physical Education teachers.

Because we want to build for real teachers — not just ideas on paper — may I kindly ask:
👉 Which apps or software on the market are you currently using for your PE teaching & admin work (such as Word/Google Docs, Excel/Sheets, Canva, iDoceo, PE Central, ClassDojo, Sworkit, Coach’s Eye, or local templates)?
👉 What do you love most about them, and what is still missing that you wish a future PE app would solve?

Thank you sincerely for taking a moment to share your experience and help shape a better tool for our PE community. Wishing you strong health, happy & safe classes on the court, and peaceful weekends with your family! 🙏🌿🤝`,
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
    ctaText: '🤝 Thank you for helping shape a real PE tool / Cảm ơn thầy cô góp ý phát triển:',
    firstComment: `Thank you so much for sharing which tools work best in your school! If you’d like to inspect what we’ve built so far and tell us candidly what needs to change to fit real PE teachers better, you’re always welcome here: https://pe-smart-planner.vercel.app/\n🇻🇳 Cảm ơn thầy cô đã chia sẻ những ứng dụng đang dùng — rất mong nhận góp ý thẳng thắn để hoàn thiện hơn tại: https://pe-smart-planner.vercel.app/`,
    bilingualFirstComment: `Thank you for sharing your real workflow & favorite tools! Feel free to review our work-in-progress PE workspace and tell us what to improve: https://pe-smart-planner.vercel.app/\n🇻🇳 Cảm ơn thầy cô đã chia sẻ — rất mong được lắng nghe và cải tiến cùng thầy cô tại: https://pe-smart-planner.vercel.app/`,
  },
  {
    id: 'sea_founder_02_why_and_market_tools_bilingual',
    category: 'sea_international_collab',
    title: 'Song ngữ EN–VI: Vì sao làm ứng dụng này · Nhu cầu thật & Hỏi app thị trường đang dùng',
    bilingualTitle: 'Why This PE App Exists & What Market Tools Do You Use? (Bilingual EN–VI) 🤝🌿',
    angle: 'Song ngữ EN–VI chân thành — giải thích lý do tạo app từ nhu cầu thật trên sân, hỏi ứng dụng thị trường thầy cô đang dùng để cùng phát triển tương lai, kèm cảm ơn & lời chúc',
    suggestedMedia: 'Ảnh minh họa kết nối công cụ gọn nhẹ cho giáo viên Thể dục',
    illustrationUrl: imgAllInOneTechHub,
    illustrationCaption: 'Từ nhu cầu thực tế trên sân trường đến một công cụ gọn nhẹ cho giáo viên Thể dục',
    openingQuestion: 'Which apps on the market are you currently using for PE teaching & paperwork, and what should we improve?',
    shortEn: `Warm greetings to fellow PE teachers across Southeast Asia & beyond! 🌏

Why did we build this PE app? Simply because real PE teachers juggle large classes, shared courts, rainy-day swaps, and heavy weekly paperwork across 4–5 disconnected apps (Word, Excel, Canva, YouTube…). We wanted ONE practical space built from real schoolyard needs — not guesswork.

👉 What apps on the market are you currently using for PE lessons, diagrams, or admin? Sharing what you like (or dislike) about them will truly help us build a better tool for our profession.

Thank you so much — wishing you good health, joyful classes, and peaceful weekends! 🙏🌿`,
    shortVi: `Thân chào quý thầy cô Thể dục Việt Nam và Đông Nam Á! 🌏
Lý do chúng tôi xây dựng ứng dụng này rất thực tế: giáo viên Thể dục vừa quản lý lớp đông, sân tập thay đổi theo thời tiết, vừa phải ghép 4–5 phần mềm rời rạc (Word, Excel, Canva, YouTube…) cho hồ sơ hành chính, sơ đồ đội hình và phiếu đánh giá.
👉 Hiện trên thị trường thầy cô đang sử dụng những loại ứng dụng nào cho giảng dạy & soạn thảo hành chính? Rất mong thầy cô chia sẻ trải nghiệm thực tế để giúp ứng dụng phát triển phù hợp hơn trong tương lai.
Xin chân thành cảm ơn và kính chúc quý thầy cô luôn mạnh khỏe, nhiều niềm vui trên sân tập và bình an bên gia đình! 🙏🌿`,
    body: `Warm greetings to fellow Primary, Middle & High School PE teachers! 🌏

Why did we create this PE app?
Not to invent fancy features on paper — but to solve real problems PE teachers face every week: managing large mixed-ability classes, adapting instantly when rain hits the outdoor court, preparing country-aligned paperwork (DLL, RPH, Modul Ajar, MOE, IB, GDPT 2018), and wasting hours jumping between Word, Excel, Canva, and YouTube.

👉 Which apps or software on the market are you currently using for your PE planning, assessment, or admin tasks? Sharing what works well for you — and what still feels clunky — would mean so much to help us improve this app for real teachers in the future.

Thank you warmly for your insights, and wishing you great health, energetic classes, and restful weekends! 🙏🌿

---

🇻🇳 Thân chào quý thầy cô Giáo dục Thể chất các cấp Tiểu học, THCS & THPT!
Lý do ứng dụng này ra đời hoàn toàn xuất phát từ nhu cầu thực tế của người đứng sân — không phải vẽ ra trên lý thuyết:
• Dạy lớp đông, học sinh nhiều mức thể lực, thường xuyên phải linh hoạt phương án khi trời mưa hoặc thiếu sân bãi.
• Hồ sơ hành chính, kế hoạch bài dạy, sơ đồ đội hình, phiếu kiểm tra thể lực đòi hỏi chỉn chu mỗi tuần.
• Phải chắp vá 4–5 ứng dụng rời rạc (Word, Excel, Canva, YouTube…) mà không có công cụ nào thiết kế đúng đặc thù môn Thể dục.

👉 Hiện trên thị trường thầy cô đang dùng loại ứng dụng nào để hỗ trợ soạn bài và công việc hành chính? Rất mong thầy cô chia sẻ điểm hay cũng như điểm chưa tiện của các công cụ đó để giúp chúng tôi phát triển ứng dụng ngày càng phù hợp, thiết thực hơn trong tương lai.

Xin chân thành cảm ơn quý thầy cô đã lắng nghe và đồng hành — kính chúc thầy cô thật nhiều sức khỏe, giữ mãi ngọn lửa yêu nghề và luôn bình an bên gia đình! 🙏🌿🤝`,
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
      '#GiaoVienTheDuc',
      '#PESmartPlan',
    ],
    ctaText: '🙏 Share your feedback or try the current build / Góp ý & xem bản hiện tại:',
    firstComment: `Thank you so much for every honest suggestion! Feel free to look at what we’re building and tell us what real PE teachers need next: https://pe-smart-planner.vercel.app/\n🇻🇳 Chân thành cảm ơn mọi góp ý thực tế của thầy cô — mời thầy cô xem qua bản hiện tại và góp ý thêm tại: https://pe-smart-planner.vercel.app/`,
    bilingualFirstComment: `Thank you for sharing the tools you rely on! You’re welcome to test our work-in-progress app and guide what we build next: https://pe-smart-planner.vercel.app/\n🇻🇳 Cảm ơn thầy cô đã chia sẻ — rất mong nhận góp ý để hoàn thiện ứng dụng tốt hơn tại: https://pe-smart-planner.vercel.app/`,
  },
  {
    id: 'sea_founder_03_why_and_market_tools_vn',
    category: 'sea_international_collab',
    title: 'Tâm sự người làm nghề: Lý do tạo ứng dụng từ nhu cầu thật & Hỏi thầy cô đang dùng app nào (VN)',
    bilingualTitle: 'From a Fellow PE Educator: Why We Built This App & What Tools Do You Use? (VN) 🙏',
    angle: 'Bài tiếng Việt sâu sắc, chân thành — chia sẻ lý do ra đời ứng dụng từ nỗi khó thật, hỏi các phần mềm thị trường thầy cô đang dùng để cùng cải tiến tương lai + cảm ơn & lời chúc',
    suggestedMedia: 'Ảnh minh họa giáo viên Thể dục trên sân trường và góc soạn bài gọn gàng',
    illustrationUrl: imgPeSpecialistField,
    illustrationCaption: 'Lắng nghe nhu cầu thật của người đứng sân để xây dựng công cụ đúng thực tế',
    openingQuestion: 'Hiện trên thị trường thầy cô đang dùng loại ứng dụng nào cho giảng dạy và hành chính GDTC — điều gì cần cải thiện nhất?',
    shortEn: `Built from real schoolyard life, not just ideas on paper! 🏃‍♂️
We created this app so PE teachers wouldn’t have to juggle 5 disconnected tools every Sunday night. What apps on the market are you currently using, and what would make your weekly prep truly easier?
Thank you sincerely — wishing all fellow PE teachers health, joy & peaceful weekends! 🙏🌿`,
    shortVi: `Chia sẻ thật lòng về LÝ DO ứng dụng này ra đời: không phải để vẽ ra tính năng cho đẹp, mà vì chính nỗi vất vả mỗi tuần của giáo viên Thể dục — lớp đông, sân bãi thay đổi theo thời tiết, trong khi hồ sơ giáo án, sơ đồ sân tập và theo dõi thể lực lại phải làm rời rạc trên 4–5 phần mềm khác nhau.
👉 Hiện trên thị trường thầy cô đang sử dụng loại ứng dụng nào? Thầy cô có thể chia sẻ trải nghiệm thực tế để giúp ứng dụng phát triển sát nhu cầu hơn trong tương lai không ạ?
Xin chân thành cảm ơn và kính chúc quý thầy cô luôn thật nhiều sức khỏe, vững tay nghề và bình an bên gia đình! 🙏🌿`,
    body: `Thân chào quý thầy cô Giáo dục Thể chất! 👋

Hôm nay mình muốn chia sẻ thật lòng về **lý do vì sao ứng dụng này ra đời** — không phải từ những tính năng vẽ ra trên giấy cho đẹp, mà từ chính những nhu cầu rất thật của giáo viên Thể dục cả ở Việt Nam lẫn nước ngoài:

1️⃣ Thực tế đứng sân rất khác lý thuyết: lớp 35–50 học sinh nhiều trình độ, dụng cụ giới hạn, sân tập dùng chung và những cơn mưa bất chợt cần có ngay bài tập thay thế an toàn trong lớp.
2️⃣ Hồ sơ hành chính mỗi tuần rất nhiều mẫu biểu: kế hoạch bài dạy, sơ đồ đội hình trực quan cho học sinh dễ nhìn, phiếu đánh giá thể lực, sổ theo dõi chuyên môn.
3️⃣ Hầu hết phần mềm văn phòng (Word, Excel, PowerPoint, Canva…) không thiết kế cho môn Thể dục, nên thầy cô phải tự chắp vá nhiều công cụ rời rạc và mất hàng giờ cuối tuần chỉ để căn bảng, vẽ mũi tên.

Chính vì vậy mình mới bắt tay xây dựng một không gian làm việc gọn nhẹ dành riêng cho giáo viên Thể dục — và điều mình cần nhất lúc này là lắng nghe thực tế từ quý đồng nghiệp:

👉 Hiện trên thị trường, thầy cô đang sử dụng loại ứng dụng hay phần mềm nào cho công việc soạn bài, vẽ sơ đồ, đánh giá học sinh hoặc làm hành chính?
👉 Thầy cô thấy công cụ đó hay ở điểm nào và còn thiếu điều gì để chúng tôi có thể học hỏi, phát triển ứng dụng tốt hơn và phù hợp hơn trong tương lai?

Xin gửi lời cảm ơn chân thành nhất đến quý thầy cô đã dành thời gian chia sẻ. Kính chúc quý thầy cô luôn dồi dào sức khỏe, giữ giọng khỏe, mỗi tiết dạy đều an toàn – tràn đầy tiếng cười và luôn có những ngày cuối tuần thật thảnh thơi bên gia đình! 🙏🌿🤝`,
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
      '#SingaporePE',
      '#DepEdMAPEH',
      '#GuruPJOK',
      '#CikguPJK',
      '#ThaiPETeacher',
      '#PESmartPlan',
    ],
    ctaText: '🙏 Chân thành cảm ơn & mời thầy cô xem bản phát triển hiện tại để góp ý:',
    firstComment: `Xin cảm ơn quý thầy cô đã chia sẻ những phần mềm và kinh nghiệm thực tế! Thầy cô có thể xem thử bản đang phát triển và góp ý thẳng thắn điều cần cải thiện tại đây ạ: https://pe-smart-planner.vercel.app/`,
    bilingualFirstComment: `Thank you for sharing what tools work best for your classes! Review our work-in-progress workspace here: https://pe-smart-planner.vercel.app/\n🇻🇳 Chân thành cảm ơn quý thầy cô — rất mong nhận góp ý để phát triển sát thực tế hơn tại: https://pe-smart-planner.vercel.app/`,
  },
  {
    id: 'sea_collab_01_admin_paperwork_en',
    category: 'sea_international_collab',
    title: 'Hỏi thăm GV Thể dục ĐNÁ: Khó khăn tìm công cụ hành chính & Mời hợp tác phát triển (EN)',
    bilingualTitle: 'Fellow PE Teachers in SEA: What tools help you with paperwork? Let’s connect & co-build! 🤝',
    angle: 'Hỏi thăm chân thành khó khăn tìm phần mềm soạn thảo hành chính, hỏi công cụ họ đang dùng, chúc sức khỏe & mời hợp tác phát triển — kèm bộ hashtag trường học Đông Nam Á',
    suggestedMedia: 'Ảnh minh họa góc bàn soạn giáo án gọn gàng kèm lời hỏi thăm đồng nghiệp quốc tế',
    illustrationUrl: imgFounderDedicationDesk,
    illustrationCaption: 'Lắng nghe khó khăn hồ sơ hành chính của GV Thể dục Đông Nam Á để cùng xây phần mềm phù hợp hơn',
    openingQuestion: 'What is the hardest part of finding a good tool for PE lesson plans and administrative paperwork — and what software do you currently use?',
    shortEn: `Hello fellow Primary, Middle & High School PE teachers across Southeast Asia! 👋

We spend our best energy on the court and field — yet many of us still struggle to find practical tools built specifically for PE administrative paperwork (lesson plans, court diagrams, assessment rubrics, yearly schedules & reports).

I’d truly love to learn from you:
1️⃣ What has been your biggest challenge in finding software that truly fits PE paperwork?
2️⃣ Which apps or tools are you currently using to manage your weekly admin tasks?

I’m very eager to connect, listen, and collaborate with dedicated PE educators across ASEAN so we can co-create software that genuinely fits real school workflows.

Wishing you good health, joyful classes, and peaceful weekends with your family! 🌿✨`,
    shortVi: `Chào quý thầy cô Thể dục Tiểu học, THCS & THPT khắp Đông Nam Á! Thầy cô đang gặp khó khăn gì khi tìm công cụ soạn thảo hành chính, và hiện đang dùng phần mềm nào? Rất mong được kết nối và hợp tác cùng thầy cô phát triển phần mềm phù hợp hơn — kính chúc thầy cô luôn mạnh khỏe và thật nhiều niềm vui trên sân tập! 🌿`,
    body: `Hello fellow Primary, Middle & High School PE teachers across Southeast Asia! 👋

We love being out on the court and field with our students — yet behind the scenes, many PE teachers still struggle to find practical tools designed specifically for PE administrative paperwork: weekly lesson plans, court formation diagrams, student fitness records, assessment rubrics, and end-of-term reports.

Most general office apps weren’t made for Physical Education, so we end up spending hours reformatting tables on weekends.

I would genuinely love to hear your real experience:
1️⃣ What has been your biggest difficulty when looking for tools to support PE administrative paperwork?
2️⃣ What software or apps are you currently using (Word, Excel, Google Docs, Canva, or a dedicated PE tool)?

As a fellow PE educator building tools for our profession, I sincerely hope to connect and collaborate with teachers across Southeast Asia so we can co-design software that truly fits how PE teachers work in real schools.

Wishing you great health, safe & energetic lessons, and well-deserved rest every weekend! 🌿🤝`,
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
    ctaText: '🤝 Connect & share your feedback with us / Kết nối & góp ý cùng chúng tôi:',
    firstComment: `Thank you so much for sharing your experience! If you’d like to test an early PE planning workspace we’re co-building with fellow teachers (and tell us what should be improved), you’re always welcome here: https://pe-smart-planner.vercel.app/\n🇻🇳 Cảm ơn thầy cô đã chia sẻ — rất mong được kết nối và nhận góp ý để cùng hoàn thiện công cụ phù hợp hơn tại: https://pe-smart-planner.vercel.app/`,
    bilingualFirstComment: `Thank you so much for sharing! Feel free to connect or test the early PE workspace we’re improving with teachers across SEA: https://pe-smart-planner.vercel.app/\n🇻🇳 Rất mong được kết nối, lắng nghe và hợp tác phát triển phần mềm cùng quý thầy cô tại: https://pe-smart-planner.vercel.app/`,
  },
  {
    id: 'sea_collab_02_admin_paperwork_bilingual',
    category: 'sea_international_collab',
    title: 'Bài song ngữ EN–VI: Hỏi thăm công cụ hành chính GV Thể dục ĐNÁ & Lời chúc hợp tác',
    bilingualTitle: 'PE Admin Paperwork Survey (EN–VI) — What software do you use? Wishing you well! 🌿',
    angle: 'Song ngữ EN–VI ấm áp, đăng đa quốc gia ASEAN + Việt Nam, hỏi khó khăn hành chính, hỏi phần mềm đang dùng, chúc sức khỏe & mời kết nối hợp tác',
    suggestedMedia: 'Ảnh minh họa chuyển đổi số gọn nhẹ cho GV Thể dục các cấp',
    illustrationUrl: imgSmartWorkflowPlans,
    illustrationCaption: 'Khảo sát nhẹ nhàng về công cụ hỗ trợ hành chính cho giáo viên Thể dục Đông Nam Á',
    openingQuestion: 'What software do you currently use for PE paperwork, and what do you wish it did better?',
    shortEn: `Warm greetings to all Primary, Middle & High School PE teachers across Southeast Asia! 🌏

Many of us find it surprisingly hard to find software tailored for PE administrative work (lesson plans, diagrams, rubrics & reports).
👉 What difficulties have you faced when searching for PE admin tools, and what software are you currently using?

I’d be honored to connect and collaborate with fellow teachers to build a tool that truly serves our daily school needs. Wishing you great health, inspiring classes, and peaceful evenings! 🌿🤝`,
    shortVi: `Thân chào quý thầy cô Thể dục Tiểu học, THCS & THPT khắp Việt Nam và Đông Nam Á! 🌏
Không biết thầy cô có hay gặp khó khăn khi tìm công cụ hỗ trợ soạn thảo hồ sơ hành chính, giáo án, sơ đồ sân tập không — và hiện thầy cô đang dùng phần mềm nào ạ?
Rất mong được kết nối, lắng nghe và hợp tác cùng thầy cô để phát triển một phần mềm thực sự phù hợp hơn với đặc thù môn Thể dục. Kính chúc thầy cô thật nhiều sức khỏe, luôn tràn đầy năng lượng và bình an bên gia đình! 🌿🤝`,
    body: `Warm greetings to all Primary, Middle & High School PE teachers across Southeast Asia! 🌏

Teaching on the field brings us joy, yet finding reliable tools to support PE administrative paperwork (lesson plans, court diagrams, assessment sheets, and yearly schedules) is still a real struggle for many of us.

👉 What difficulties have you experienced in finding tools for PE paperwork?
👉 Which software or apps are you currently using right now?

I sincerely hope to connect and collaborate with dedicated educators across ASEAN so we can build better-fitting software together. Wishing you good health, joyful classes, and peaceful evenings with your loved ones! 🌿✨

---

🇻🇳 Thân chào quý thầy cô Thể dục Tiểu học, THCS & THPT khắp Việt Nam và Đông Nam Á!
Đứng sân cùng học sinh luôn là niềm vui, nhưng phía sau giờ dạy, nhiều thầy cô vẫn khá vất vả khi tìm công cụ phù hợp để hỗ trợ soạn thảo hồ sơ hành chính, kế hoạch bài dạy, sơ đồ đội hình hay phiếu đánh giá.

👉 Thầy cô đang gặp khó khăn gì nhất khi tìm kiếm công cụ hỗ trợ soạn thảo hành chính?
👉 Hiện tại thầy cô đang dùng phần mềm nào để xử lý hồ sơ chuyên môn?

Rất mong được kết nối, trao đổi và hợp tác cùng quý thầy cô để phát triển phần mềm ngày càng phù hợp, thực tế và nhẹ gánh hơn cho nghề. Kính chúc quý thầy cô luôn dồi dào sức khỏe, vững tay nghề và có những ngày cuối tuần thật bình an! 🌿🤝`,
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
      '#GiaoVienTheDuc',
      '#PESmartPlan',
    ],
    ctaText: '🤝 Share your thoughts or explore our early prototype / Kết nối & góp ý:',
    firstComment: `Drop a comment or send us a message — we’d love to connect with fellow PE teachers across SEA! Early workspace link: https://pe-smart-planner.vercel.app/\n🇻🇳 Thầy cô để lại bình luận hoặc nhắn tin kết nối nhé — rất mong được đồng hành và lắng nghe góp ý tại: https://pe-smart-planner.vercel.app/`,
    bilingualFirstComment: `We’d love to connect and learn what works best for your school! Early PE workspace: https://pe-smart-planner.vercel.app/\n🇻🇳 Rất mong được kết nối hợp tác phát triển phần mềm cùng thầy cô tại: https://pe-smart-planner.vercel.app/`,
  },
  {
    id: 'sea_collab_03_admin_paperwork_vn',
    category: 'sea_international_collab',
    title: 'Hỏi thăm thầy cô GDTC Việt Nam: Khó khăn tìm công cụ hành chính & Mời hợp tác phát triển',
    bilingualTitle: 'Vietnamese PE Teachers Survey: Paperwork tools, challenges & co-development invitation 🤝',
    angle: 'Tiếng Việt gần gũi, chân thành cho cộng đồng GV Thể dục 3 cấp — hỏi khó khăn tìm công cụ hành chính, hỏi phần mềm đang dùng, lời chúc & mời hợp tác phát triển',
    suggestedMedia: 'Ảnh minh họa giáo viên Thể dục thư thái cuối tuần, giảm tải hồ sơ',
    illustrationUrl: imgSundayCoffeePeace,
    illustrationCaption: 'Lắng nghe nhu cầu hồ sơ hành chính thực tế từ thầy cô Thể dục Tiểu học, THCS & THPT',
    openingQuestion: 'Thầy cô đang gặp khó khăn gì khi tìm công cụ soạn thảo hành chính, và hiện đang dùng phần mềm nào?',
    shortEn: `Checking in with fellow PE teachers across Vietnam & Southeast Asia! 🌿
What is your biggest challenge in finding software for PE administrative paperwork, and what tools do you use today?
We’d love to connect and collaborate to build a better-fitting tool for real PE teachers — wishing you health, joy & restful weekends! 🤝`,
    shortVi: `Thân chào quý thầy cô Thể dục Tiểu học, THCS & THPT!
Hôm nay xin phép hỏi thăm chân thành:
1️⃣ Thầy cô có gặp khó khăn khi tìm kiếm công cụ hỗ trợ soạn thảo hồ sơ hành chính, giáo án, sơ đồ sân tập và kế hoạch năm học không?
2️⃣ Hiện tại thầy cô đang sử dụng phần mềm nào (Word, Excel, Canva, Google Docs hay ứng dụng riêng)?
Rất mong được kết nối và hợp tác cùng quý thầy cô để lắng nghe nhu cầu thực tế, phát triển một phần mềm thực sự phù hợp và đỡ vất vả hơn cho nghề. Kính chúc quý thầy cô luôn dồi dào sức khỏe, nhiều niềm vui trên sân tập và bình an bên gia đình! 🌿✨`,
    body: `Thân chào quý thầy cô Giáo dục Thể chất cấp Tiểu học, THCS và THPT! 👋

Trên sân tập, thầy cô luôn cháy hết mình cùng học sinh — nhưng sau giờ dạy, phần hồ sơ hành chính, kế hoạch bài dạy, sơ đồ đội hình, phiếu kiểm tra đánh giá và sổ sách chuyên môn lại thường ngốn rất nhiều thời gian buổi tối và cuối tuần.

Hôm nay mình rất muốn lắng nghe chia sẻ thực tế từ quý đồng nghiệp:
1️⃣ Thầy cô đang gặp khó khăn gì nhất trong việc tìm kiếm công cụ hỗ trợ soạn thảo hành chính đúng đặc thù môn Thể dục?
2️⃣ Hiện tại thầy cô đang sử dụng phần mềm nào để soạn bài và quản lý hồ sơ chuyên môn?

Mình thật lòng rất mong muốn được kết nối, trao đổi và hợp tác cùng quý thầy cô ở các cấp học để cùng phát triển một phần mềm thực sự phù hợp, dễ dùng và giải quyết đúng nỗi vất vả hàng ngày của giáo viên Thể dục.

Cuối cùng, xin kính chúc quý thầy cô luôn thật nhiều sức khỏe, giữ mãi ngọn lửa yêu nghề, mỗi tiết dạy đều an toàn – tràn đầy tiếng cười và luôn có những ngày cuối tuần thật nhẹ nhàng bên gia đình! 🌿🤝`,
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
      '#SingaporePE',
      '#DepEdMAPEH',
      '#GuruPJOK',
      '#CikguPJK',
      '#ThaiPETeacher',
      '#PESmartPlan',
    ],
    ctaText: '🤝 Kết nối, góp ý & trải nghiệm bản phát triển hiện tại:',
    firstComment: `Cảm ơn quý thầy cô rất nhiều vì đã dành thời gian chia sẻ! Thầy cô có thể nhắn tin trực tiếp hoặc xem qua phiên bản đang phát triển để góp ý thêm tại đây ạ: https://pe-smart-planner.vercel.app/`,
    bilingualFirstComment: `Thank you for sharing your insights! Feel free to connect & review our work-in-progress PE workspace: https://pe-smart-planner.vercel.app/\n🇻🇳 Rất mong được kết nối hợp tác phát triển phần mềm phù hợp hơn cùng thầy cô tại: https://pe-smart-planner.vercel.app/`,
  },
  {
    id: 'sea_collab_04_intl_polite_intro',
    category: 'sea_international_collab',
    title: 'Bài chào hỏi lịch sự dành cho cộng đồng GV Thể dục Quốc tế & Đông Nam Á (EN)',
    bilingualTitle: 'Polite Fellow-Teacher Intro for International & ASEAN PE Communities 🌍',
    angle: 'Phong thái khiêm tốn, lịch sự chuẩn văn hóa quốc tế khi lần đầu xuất hiện trong nhóm/cộng đồng GV Thể dục nước ngoài — không quảng cáo lộ liễu',
    suggestedMedia: 'Ảnh minh họa giáo viên Thể dục trên sân tập kết nối đồng nghiệp quốc tế',
    illustrationUrl: imgPeSpecialistField,
    illustrationCaption: 'Lời chào trân trọng từ một giáo viên Thể dục muốn kết nối cùng đồng nghiệp quốc tế',
    openingQuestion: 'Which grade levels and sports units are you teaching this term?',
    shortEn: `Hello everyone — grateful to be part of this inspiring PE community! 👋

I’m a fellow Physical Education educator from Southeast Asia who loves exchanging practical warm-ups, indoor rainy-day drills, and simpler ways to cut down weekend lesson-planning time.

No hard sales here — just hoping to learn from your classroom ideas and share helpful PE resources whenever they can save another teacher some time.

Which grade levels and sports units are you teaching this term? Wishing you a smooth, energetic week ahead! 🌿✨`,
    shortVi: `Mẫu bài chào hỏi lịch sự chuẩn quốc tế để đăng trên Fanpage/Group GV Thể dục Đông Nam Á & Quốc tế: khiêm tốn, tôn trọng đồng nghiệp, hỏi thăm khối lớp và môn họ đang dạy kèm bộ hashtag trường học Đông Nam Á.`,
    body: `Hello everyone — truly grateful to be part of this inspiring Physical Education community! 👋

I’m a fellow PE educator from Southeast Asia. Like many of you, I love being out on the court with students — and I’m always looking for practical ways to make lesson prep, court diagrams, and rainy-day backup plans faster and less stressful.

I’m here first and foremost to learn from experienced teachers across the region and share useful ideas whenever they can help a colleague save time.

If you don’t mind sharing: which grade levels (Primary, Middle, or High School) and sports units are you teaching this term?

Wishing all fellow PE teachers a safe, joyful, and energetic school week! 🌿🤝`,
    hashtags: [
      '#PrimaryPE',
      '#ElementaryPE',
      '#MiddleSchoolPE',
      '#HighSchoolPE',
      '#SEAPETeachers',
      '#ASEANTeachers',
      '#PhysicalEducation',
      '#PETeacher',
      '#PECommunity',
      '#SingaporePE',
      '#DepEdMAPEH',
      '#GuruPJOK',
      '#CikguPJK',
      '#ThaiPETeacher',
      '#GDTC',
    ],
    ctaText: '🌍 Optional colleague resource hub / Không gian học liệu đồng nghiệp:',
    firstComment: `So glad to meet fellow PE teachers across Southeast Asia! Whenever you want to swap ideas or try a free PE planning workspace we’re building with teachers, feel free to visit: https://pe-smart-planner.vercel.app/\n🇻🇳 Rất vui được kết nối cùng thầy cô Thể dục khắp Đông Nam Á tại: https://pe-smart-planner.vercel.app/`,
    bilingualFirstComment: `Grateful to connect with PE colleagues across SEA! Free teacher-built PE workspace here if helpful: https://pe-smart-planner.vercel.app/\n🇻🇳 Rất vui được kết nối và giao lưu học liệu cùng thầy cô tại: https://pe-smart-planner.vercel.app/`,
  },
  {
    id: 'sea_collab_05_intl_rainy_warmup_gift',
    category: 'sea_international_collab',
    title: 'Quà tặng GV Quốc tế: 3 bài khởi động không cần dụng cụ cho ngày mưa (EN)',
    bilingualTitle: '3 Zero-Equipment Rainy-Day PE Warm-Ups (Gift for SEA & International Teachers) 🌧️',
    angle: 'Trao giá trị thực tế trước (100% không bán hàng lộ liễu), tạo thiện cảm tự nhiên với GV Thể dục quốc tế & Đông Nam Á',
    suggestedMedia: 'Ảnh minh họa trung tâm công cụ GDTC trực quan cho lớp học ngày mưa',
    illustrationUrl: imgAllInOneTechHub,
    illustrationCaption: 'Chia sẻ 3 bài khởi động nhanh không cần dụng cụ cho tiết Thể dục ngày mưa',
    openingQuestion: 'What is your favorite 5-minute rainy-day PE activity when the outdoor court is flooded?',
    shortEn: `Rainy afternoon and no gym access? Here are 3 zero-equipment classroom PE warm-ups that take under 5 minutes and work for Primary to High School: 🌧️

1️⃣ Mirror Footwork (60s): Pairs face each other; Leader steps/balances, Partner mirrors safely in place.
2️⃣ Silent Number Freeze (90s): Hold up 1–4 fingers (1 = march, 2 = squat hold, 3 = arm circles, 4 = tree balance). Instant focus, zero shouting!
3️⃣ Desk-Safe Mobility Ladder (2 mins): Neck rolls → shoulder openers → calf raises → slow breathing reset.

What’s your go-to rainy-day PE backup activity? Wishing you smooth, joyful lessons all week! 🌿`,
    shortVi: `Bài tặng giá trị 100% bằng tiếng Anh cho GV Thể dục Quốc tế & Đông Nam Á: 3 bài khởi động ngày mưa không cần dụng cụ, cực kỳ lịch sự và dễ nhận được bình luận trao đổi tự nhiên.`,
    body: `Rainy afternoon and the outdoor court is flooded? Here are 3 zero-equipment indoor PE warm-ups that keep students safely active in under 5 minutes (Primary, Middle & High School friendly): 🌧️

1️⃣ Mirror Footwork (60 seconds): Pairs face each other with safe arm-length spacing. One leads gentle steps or balance poses while the partner mirrors smoothly.
2️⃣ Silent Number Freeze (90 seconds): Hold up 1 to 4 fingers without raising your voice (1 = brisk march, 2 = athletic stance hold, 3 = shoulder circles, 4 = single-leg balance). Kids lock in instantly!
3️⃣ Space-Safe Mobility Reset (2 minutes): Ankle rolls → hip openers → overhead stretch → calm box breathing before returning to class.

What is your favorite no-equipment rainy-day PE backup? Would love to learn new ideas from fellow teachers across Southeast Asia — wishing you a wonderful week! 🌿✨`,
    hashtags: [
      '#IndoorPE',
      '#RainyDayPE',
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
    ],
    ctaText: '🌧️ Free Rainy-Day Virtual PE Coach & Lesson Hub:',
    firstComment: `If you ever need a timed classroom-TV Virtual PE Coach or printable indoor backup lessons, we built a free web tool for fellow PE teachers here: https://pe-smart-planner.vercel.app/\n🇻🇳 Nếu thầy cô cần màn hình Giáo viên Ảo đếm giờ cho tiết ngày mưa, có thể dùng thử miễn phí tại: https://pe-smart-planner.vercel.app/`,
    bilingualFirstComment: `Need a ready-to-run Rainy-Day Virtual PE Coach on your classroom screen? Free to try here: https://pe-smart-planner.vercel.app/\n🇻🇳 Trải nghiệm miễn phí chế độ Giáo viên Ảo cho tiết Thể dục ngày mưa tại: https://pe-smart-planner.vercel.app/`,
  },
  {
    id: 'sea_collab_06_intl_weekend_prep_poll',
    category: 'sea_international_collab',
    title: 'Khảo sát nhẹ GV Quốc tế & ĐNÁ: Khâu chuẩn bị nào ngốn nhiều thời gian cuối tuần nhất? (EN)',
    bilingualTitle: 'Quick Friendly Poll for SEA PE Teachers: Which weekly prep task takes you the longest? ⏱️',
    angle: 'Bài hỏi thăm tương tác 1-chạm (A/B/C/D) siêu nhẹ nhàng, thu hút GV Thể dục khắp Đông Nam Á bình luận chia sẻ',
    suggestedMedia: 'Ảnh minh họa chuyển đổi số giáo dục nhẹ nhàng cho giáo viên',
    illustrationUrl: imgDigitalTransformationEdu,
    illustrationCaption: 'Khảo sát nhanh A/B/C/D cùng đồng nghiệp Thể dục khu vực Đông Nam Á',
    openingQuestion: 'Which weekly PE prep task takes up the most of your weekend: A, B, C, or D?',
    shortEn: `Quick friendly question for fellow Primary, Middle & High School PE teachers across Southeast Asia! ⏱️

Which prep task quietly steals the most of your Sunday afternoon?
A) Formatting weekly lesson plan tables
B) Drawing clear court & formation diagrams
C) Finding clean skill visuals or demo clips for students
D) Tracking fitness scores & administrative paperwork

Drop A, B, C, or D below — and feel free to share any time-saving tool you swear by! Wishing everyone a relaxing, well-earned weekend! ☕🌿`,
    shortVi: `Bài khảo sát tương tác nhanh A/B/C/D cho GV Thể dục các cấp ở Đông Nam Á để hỏi khâu chuẩn bị nào tốn thời gian nhất (soạn bảng giáo án, vẽ sơ đồ sân, tìm ảnh thị phạm hay hồ sơ hành chính), kèm lời chúc cuối tuần nhẹ nhàng.`,
    body: `Quick friendly poll for fellow Primary, Middle & High School PE teachers across Southeast Asia! ⏱️

We all love teaching on the field — but which behind-the-scenes prep task takes up the biggest slice of your weekend?

A) Formatting weekly PE lesson plan tables
B) Drawing clear court & rotation diagrams
C) Hunting for clean skill visuals or short demo videos
D) Updating student fitness scores & administrative paperwork

Reply with A, B, C, or D (or tell us what software saves you the most time!). We’d love to learn from fellow educators and keep building better tools for our PE community.

Wishing you peaceful classes and a truly restful weekend! ☕🌿`,
    hashtags: [
      '#PrimaryPE',
      '#MiddleSchoolPE',
      '#HighSchoolPE',
      '#SEAPETeachers',
      '#ASEANTeachers',
      '#PhysicalEducation',
      '#PETeacher',
      '#PEChat',
      '#SingaporePE',
      '#DepEdMAPEH',
      '#GuruPJOK',
      '#CikguPJK',
      '#ThaiPETeacher',
      '#GDTC',
      '#PESmartPlan',
    ],
    ctaText: '⚡ Curious how we’re cutting PE prep time? Take a look:',
    firstComment: `Thanks for voting! If A, B, or C steals your Sundays, we’ve been co-building a lightweight PE lesson & diagram workspace with fellow teachers — happy to hear your honest feedback: https://pe-smart-planner.vercel.app/\n🇻🇳 Cảm ơn thầy cô đã tham gia bình chọn — rất mong nhận góp ý để cùng cải thiện công cụ cho GV Thể dục tại: https://pe-smart-planner.vercel.app/`,
    bilingualFirstComment: `Thanks for sharing! We’re co-building a fast PE lesson, diagram & visual workspace with teachers across SEA — feedback always welcome: https://pe-smart-planner.vercel.app/\n🇻🇳 Cảm ơn thầy cô đã bình chọn — rất mong được kết nối và nhận góp ý tại: https://pe-smart-planner.vercel.app/`,
  },

  // ===================== 0. SONG NGỮ NGẮN GỌN (EN CHÍNH · VI DƯỚI · ƯU TIÊN TRẢI NGHIỆM) =====================
  {
    id: 'intl_01_try_free_now',
    category: 'intro',
    title: 'Try PE SmartPlan 2.0 Free — Built for K–12 PE Teachers',
    angle: 'Song ngữ EN chính · VI dưới — siêu ngắn, mời bấm trải nghiệm ngay',
    suggestedMedia: 'Ảnh màn hình chọn 9 quốc gia Đông Nam Á & mẫu giáo án A4 xuất Word',
    shortEn: `PE Teachers — plan your next class in 60 seconds, not all Sunday. ⚡
Pick your country, open ready-to-teach PE lessons, court diagrams & Word export — 100% free to try!

Try it now and tell us what you teach! 👇`,
    shortVi: `Thầy cô Thể dục soạn xong giáo án chỉ trong 1 phút, xuất Word chuẩn A4 kèm sơ đồ đội hình — trải nghiệm miễn phí ngay hôm nay! 👇`,
    body: `PE Teachers — plan your next class in 60 seconds, not all Sunday. ⚡
Pick your country, open ready-to-teach PE lessons, court diagrams & Word export — 100% free to try!

🇻🇳 Thầy cô Thể dục soạn xong giáo án chỉ trong 1 phút, xuất Word chuẩn A4 kèm sơ đồ đội hình — trải nghiệm miễn phí ngay hôm nay! 👇`,
    hashtags: ['#PESmartPlan', '#PETeacher', '#PhysicalEducation', '#GDTC'],
    ctaText: '👉 Try it free / Trải nghiệm ngay:',
    firstComment: `👉 Try PE SmartPlan 2.0 free right here: https://pe-smart-planner.vercel.app/\n🇻🇳 Trải nghiệm miễn phí trực tiếp tại đây: https://pe-smart-planner.vercel.app/`,
  },
  {
    id: 'intl_02_sea_curricula',
    category: 'highlights',
    title: '9 Southeast Asia & International PE Curricula in 1 App',
    angle: 'Song ngữ EN chính · VI dưới — khoe bảng chọn quốc gia Đông Nam Á & Quốc tế',
    suggestedMedia: 'Ảnh màn hình hộp thoại chọn quốc gia (Singapore, Philippines, Malaysia, Indonesia, Thailand...)',
    shortEn: `Teaching PE in Singapore, Philippines (MAPEH), Malaysia (PJPK), Indonesia (PJOK), Thailand, or an International school? 🌍
Select your country on launch and get curriculum-aligned PE lesson plans instantly!`,
    shortVi: `Hỗ trợ sẵn chương trình GDTC của 8 nước Đông Nam Á, Quốc tế (IB/SHAPE) và GDPT 2018 Việt Nam — mở lên là có ngay giáo án chuẩn để dùng thử!`,
    body: `Teaching PE in Singapore, Philippines (MAPEH), Malaysia (PJPK), Indonesia (PJOK), Thailand, or an International school? 🌍
Select your country on launch and get curriculum-aligned PE lesson plans instantly!

🇻🇳 Hỗ trợ sẵn chương trình GDTC của 8 nước Đông Nam Á, Quốc tế (IB/SHAPE) và GDPT 2018 Việt Nam — mở lên là có ngay giáo án chuẩn để dùng thử!`,
    hashtags: ['#PESmartPlan', '#MAPEH', '#PJOK', '#PJPK', '#PETeacher'],
    ctaText: '🌍 Pick your country & try now / Chọn quốc gia và thử ngay:',
    firstComment: `🌍 Which country are you teaching PE in? Try it here: https://pe-smart-planner.vercel.app/\n🇻🇳 Thầy cô chọn quốc gia và trải nghiệm ngay tại: https://pe-smart-planner.vercel.app/`,
  },
  {
    id: 'intl_03_ai_visual_video_studio',
    category: 'advanced_features',
    title: 'Create PE Movement Illustrations & Demo Videos in 1 Click',
    angle: 'Song ngữ EN chính · VI dưới — giới thiệu AI Visual & Demo Video Studio cho GV không rành prompt',
    suggestedMedia: 'Ảnh màn hình AI PE Visual & Video Studio + 1 ảnh động tác sắc nét',
    shortEn: `Need crisp PE movement posters or a 10-second skill demo video? 🎬
No complex AI prompts needed — just tap a preset in PE SmartPlan 2.0 and insert straight into your lesson!`,
    shortVi: `Cần ảnh động tác sắc nét hay video thị phạm ngắn? Chọn mẫu sẵn trong PE SmartPlan 2.0, tạo trong 1 chạm không cần biết viết câu lệnh AI!`,
    body: `Need crisp PE movement posters or a 10-second skill demo video? 🎬
No complex AI prompts needed — just tap a preset in PE SmartPlan 2.0 and insert straight into your lesson!

🇻🇳 Cần ảnh động tác sắc nét hay video thị phạm ngắn? Chọn mẫu sẵn trong PE SmartPlan 2.0, tạo trong 1 chạm không cần biết viết câu lệnh AI!`,
    hashtags: ['#PESmartPlan', '#PETeacher', '#PEClass', '#AIinEducation'],
    ctaText: '✨ Try the AI PE Studio / Trải nghiệm Studio Học liệu AI:',
    firstComment: `🎬 Try the built-in AI PE Visual & Video Studio here: https://pe-smart-planner.vercel.app/\n🇻🇳 Dùng thử ngay Studio tạo ảnh & video GDTC tại: https://pe-smart-planner.vercel.app/`,
  },
  {
    id: 'intl_04_court_diagrams',
    category: 'basic_features',
    title: 'Clean PE Court Formation Diagrams — Zero Manual Drawing',
    angle: 'Song ngữ EN chính · VI dưới — sơ đồ đội hình trực quan, xuất Word không vỡ',
    suggestedMedia: 'Ảnh chụp bảng giáo án có sơ đồ đội hình và nút Export Word',
    shortEn: `Stop dragging circles and arrows in Word. 🏟️
Drop clean PE court diagrams directly into your lesson table and export print-ready A4 Word files in one click!`,
    shortVi: `Không còn cảnh vẽ tay từng chấm tròn, mũi tên trên Word — chèn sẵn sơ đồ đội hình và xuất file A4 chuẩn in chỉ với 1 chạm!`,
    body: `Stop dragging circles and arrows in Word. 🏟️
Drop clean PE court diagrams directly into your lesson table and export print-ready A4 Word files in one click!

🇻🇳 Không còn cảnh vẽ tay từng chấm tròn, mũi tên trên Word — chèn sẵn sơ đồ đội hình và xuất file A4 chuẩn in chỉ với 1 chạm!`,
    hashtags: ['#PESmartPlan', '#PhysicalEducation', '#PETeacher', '#GDTC'],
    ctaText: '🏟️ Try court diagrams now / Thử sơ đồ đội hình ngay:',
    firstComment: `🏟️ Try instant PE court diagrams & Word export: https://pe-smart-planner.vercel.app/\n🇻🇳 Trải nghiệm sơ đồ đội hình & xuất Word chuẩn A4 tại: https://pe-smart-planner.vercel.app/`,
  },
  {
    id: 'intl_05_rainy_day_coach',
    category: 'advanced_features',
    title: 'Rainy-Day PE? Turn Your Classroom TV into a Virtual PE Coach',
    angle: 'Song ngữ EN chính · VI dưới — giải quyết nhanh tiết Thể dục ngày mưa',
    suggestedMedia: 'Ảnh chế độ Virtual PE Coach hiển thị đồng hồ đếm ngược trên màn hình',
    shortEn: `Rainy day outside? Keep your PE class active inside in 10 seconds! 🌧️📺
Open Virtual PE Coach on your classroom TV with timed desk-safe movement stations and safety cues.`,
    shortVi: `Trời mưa bất chợt? Bật ngay chế độ Giáo viên Ảo trên TV lớp học — có sẵn đồng hồ đếm giây và bài tập an toàn tại chỗ!`,
    body: `Rainy day outside? Keep your PE class active inside in 10 seconds! 🌧️📺
Open Virtual PE Coach on your classroom TV with timed desk-safe movement stations and safety cues.

🇻🇳 Trời mưa bất chợt? Bật ngay chế độ Giáo viên Ảo trên TV lớp học — có sẵn đồng hồ đếm giây và bài tập an toàn tại chỗ!`,
    hashtags: ['#PESmartPlan', '#IndoorPE', '#PETeacher', '#PhysicalEducation'],
    ctaText: '📺 Try Virtual PE Coach / Thử ngay Giáo viên Ảo ngày mưa:',
    firstComment: `🌧️ Save this for your next rainy PE day: https://pe-smart-planner.vercel.app/\n🇻🇳 Lưu lại dùng ngay cho những tiết GDTC ngày mưa: https://pe-smart-planner.vercel.app/`,
  },
  {
    id: 'intl_06_upload_own_library',
    category: 'basic_features',
    title: 'Upload Your Own PE Photos, PDFs & Word Plans to One Library',
    angle: 'Song ngữ EN chính · VI dưới — tải ảnh & tài liệu riêng lên thư viện',
    suggestedMedia: 'Ảnh màn hình thư viện Visuals Bank với nút Upload Images & Teaching Docs',
    shortEn: `Keep all your PE photos, PDFs, and Word drills in one organized workspace. 📂
Upload your own files, extract pages as visuals, and drop them right into your lesson plans!`,
    shortVi: `Tải trực tiếp ảnh động tác, file PDF và Word cá nhân vào thư viện riêng — trích xuất ảnh và chèn ngay vào giáo án chỉ trong vài giây!`,
    body: `Keep all your PE photos, PDFs, and Word drills in one organized workspace. 📂
Upload your own files, extract pages as visuals, and drop them right into your lesson plans!

🇻🇳 Tải trực tiếp ảnh động tác, file PDF và Word cá nhân vào thư viện riêng — trích xuất ảnh và chèn ngay vào giáo án chỉ trong vài giây!`,
    hashtags: ['#PESmartPlan', '#PETeacher', '#PhysicalEducation', '#EdTech'],
    ctaText: '📂 Build your PE library / Tạo thư viện học liệu ngay:',
    firstComment: `📂 Upload & organize your own PE visuals free here: https://pe-smart-planner.vercel.app/\n🇻🇳 Trải nghiệm kho ảnh & tải tài liệu riêng tại: https://pe-smart-planner.vercel.app/`,
  },
  {
    id: 'intl_07_sunday_back',
    category: 'teacher_pain_points',
    title: 'Get Your Sunday Back — Save Hours of PE Lesson Prep',
    angle: 'Song ngữ EN chính · VI dưới — cảm xúc nhẹ nhàng, trả lại Chủ nhật',
    suggestedMedia: 'Ảnh ly cà phê sáng Chủ nhật thảnh thơi (imgSundayCoffeePeace)',
    illustrationUrl: imgSundayCoffeePeace,
    illustrationCaption: 'Get your Sunday back — spend your energy on the field, not formatting tables.',
    shortEn: `You give 100% energy on the field all week. Your Sunday belongs to rest, coffee, and family. ☕
Let PE SmartPlan 2.0 handle the lesson tables in minutes!`,
    shortVi: `Cả tuần đứng sân hết mình rồi — Chủ nhật hãy dành để nghỉ ngơi bên gia đình. Giáo án cứ để PE SmartPlan 2.0 lo gọn trong vài phút! ☕`,
    body: `You give 100% energy on the field all week. Your Sunday belongs to rest, coffee, and family. ☕
Let PE SmartPlan 2.0 handle the lesson tables in minutes!

🇻🇳 Cả tuần đứng sân hết mình rồi — Chủ nhật hãy dành để nghỉ ngơi bên gia đình. Giáo án cứ để PE SmartPlan 2.0 lo gọn trong vài phút! ☕`,
    hashtags: ['#PESmartPlan', '#PETeacherLife', '#PhysicalEducation', '#GDTC'],
    ctaText: '☕ Try it in 1 minute / Dùng thử trong 1 phút:',
    firstComment: `☕ Reclaim your weekend — try PE SmartPlan 2.0 free: https://pe-smart-planner.vercel.app/\n🇻🇳 Trả lại ngày Chủ nhật thảnh thơi — trải nghiệm tại: https://pe-smart-planner.vercel.app/`,
  },
  {
    id: 'intl_08_quick_question',
    category: 'discussion_questions',
    title: 'Quick Check-In: What Takes the Most Time in Your PE Prep?',
    angle: 'Song ngữ EN chính · VI dưới — 1 câu hỏi ngắn kéo bình luận quốc tế & Việt Nam',
    suggestedMedia: 'Ảnh sân trường năng động cùng học sinh giờ Thể dục',
    shortEn: `Quick question for fellow PE teachers 👇
What slows down your weekly lesson prep the most: formatting Word tables, drawing court diagrams, or finding clear movement visuals?`,
    shortVi: `Hỏi nhanh quý thầy cô Thể dục 👇
Khâu nào tốn thời gian nhất mỗi tuần: căn bảng Word, vẽ sơ đồ đội hình hay tìm ảnh động tác sắc nét?`,
    body: `Quick question for fellow PE teachers 👇
What slows down your weekly lesson prep the most: formatting Word tables, drawing court diagrams, or finding clear movement visuals?

🇻🇳 Hỏi nhanh quý thầy cô Thể dục 👇
Khâu nào tốn thời gian nhất mỗi tuần: căn bảng Word, vẽ sơ đồ đội hình hay tìm ảnh động tác sắc nét?`,
    hashtags: ['#PETeacher', '#PhysicalEducation', '#PESmartPlan', '#GDTC'],
    ctaText: '👇 Comment below & try our shortcut / Bình luận & thử ngay:',
    firstComment: `👇 Drop your answer below — or try our 1-click solution here: https://pe-smart-planner.vercel.app/\n🇻🇳 Thầy cô để lại bình luận hoặc trải nghiệm thử giải pháp 1 chạm tại: https://pe-smart-planner.vercel.app/`,
  },

  // ===================== 1. GIỚI THIỆU ỨNG DỤNG =====================
  {
    id: 'intro_01_overview',
    category: 'intro',
    title: 'Giới thiệu tổng quan PE SmartPlan 2.0 cho cả 3 cấp học',
    angle: 'Tổng quan trọn bộ tính năng — văn phong hướng dẫn trực tiếp như bài gốc',
    suggestedMedia: 'Video quay màn hình 30–45s thao tác chọn tuần và xuất giáo án tự động',
    body: `Xin chào Quý thầy cô!

Đây là giới thiệu tổng quan về ứng dụng hỗ trợ soạn giảng chuyên biệt cho giáo viên Giáo dục thể chất #PeSmartPlan20, sử dụng trọn bộ cho cả 3 cấp học (Tiểu học, THCS, THPT). Thao tác đơn giản, chỉ cần chọn tuần, ứng dụng sẽ tự động tạo ra bộ giáo án nhiều khối lớp, đã tích hợp đầy đủ theo tinh thần Công văn 5512, Công văn 2345 và Chương trình GDPT 2018.

Ứng dụng tự động sao lưu, đồng bộ dữ liệu, chạy offline mượt mà ngay cả khi không cần kết nối mạng:
- Tính năng tạo giáo án tự động nhiều khối lớp chỉ trong vài phút.
- Tính năng quét hình ảnh, tái tạo sắc nét với chất lượng 2K–4K và quản lý thư viện hình ảnh.
- Tính năng tạo sơ đồ đội hình tự động từ hình ảnh, quản lý và vẽ sơ đồ thủ công với nhiều công cụ mạnh mẽ (dóng hàng, xoay, nhóm nhiều đối tượng, zoom, tô màu...).
- Tính năng soạn thảo, chỉnh sửa giáo án trực tiếp: thay hình ảnh, chèn sơ đồ đội hình, chỉnh sửa bảng biểu, tự động cập nhật đồng bộ SGK, SGV.
- Tính năng nâng cao tạo hình ảnh học liệu chất lượng cao, tạo video thị phạm động tác chuẩn SGV.
- Tính năng giáo viên ảo, video giới thiệu và hướng dẫn thực hiện động tác.
- Kết nối với Google Drive, xuất bản Word chuẩn in ấn và trình chiếu PowerPoint.

#Pesmartplan "trả lại ngày chủ nhật thảnh thơi"

Pesmartplan luôn hiểu sự vất vả của Quý thầy cô. Ứng dụng giúp giải quyết nhanh gọn bộ giáo án trong vòng 15 phút thay cho quý thầy cô. Hãy để dành năng lượng, tâm huyết trên mỗi giờ lên lớp thật hào hứng.`,
    hashtags: CORE_HASHTAGS,
    ctaText: 'Truy cập, trải nghiệm và đăng ký ứng dụng tại:',
    firstComment: 'Thầy cô đang dạy cấp Tiểu học, THCS hay THPT? Bình luận khối lớp để mình gửi hướng dẫn trải nghiệm nhanh nhé!',
  },
  {
    id: 'intro_02_15_minutes',
    category: 'intro',
    title: 'Giải quyết trọn bộ giáo án tuần trong 15 phút để lên lớp trọn năng lượng',
    angle: 'Tập trung vào giá trị tiết kiệm thời gian & giữ lửa sân tập',
    suggestedMedia: 'Poster giáo viên GDTC tươi cười trên sân trường kèm laptop mở PE SmartPlan',
    body: `Xin chào Quý thầy cô!

Mỗi tuần lên lớp hàng chục tiết ngoài sân nắng gió, điều Quý thầy cô cần nhất sau giờ dạy là thời gian nghỉ ngơi, hồi phục sức khỏe và chuẩn bị tinh thần thật hứng khởi cho buổi học hôm sau — chứ không phải ngồi cặm cụi gõ từng dòng giáo án đến tận khuya.

Với #PeSmartPlan20, việc chuẩn bị bộ kế hoạch bài dạy cho cả tuần nay nhẹ nhàng hơn rất nhiều:
- Chọn cấp học, chọn bộ sách và chọn tuần dạy — ứng dụng tự động khởi tạo giáo án đầy đủ tiến trình lên lớp.
- Nội dung bám sát khung năng lực, phẩm chất, mục tiêu và thiết bị dạy học theo đúng tinh thần Công văn 5512.
- Chèn sẵn hình ảnh động tác và sơ đồ đội hình trực quan, thầy cô chỉ cần rà soát và tinh chỉnh theo đặc thù sân bãi trường mình.

#Pesmartplan "trả lại ngày chủ nhật thảnh thơi"

Quý thầy cô ơi! Hãy lên lớp bằng sự tâm huyết và thật năng lượng trong mỗi giờ học vận động nhé. Giáo án cứ để #Pesmartplan lo trong vòng 15 phút.`,
    hashtags: ['#PeSmartPlan20', '#Pesmartplan', '#giaoanthechat', '#giaoantudong2018', '#giaoanthongminh', '#thietkebaidaytudong', '#gdtc2018'],
    ctaText: 'Trải nghiệm ứng dụng ngay tại:',
  },
  {
    id: 'intro_03_offline_sync',
    category: 'intro',
    title: 'Chạy offline mượt mà, tự động sao lưu & đồng bộ Google Drive',
    angle: 'Giải quyết nỗi lo mất mạng ngoài sân trường / mất file giáo án',
    suggestedMedia: 'Ảnh chụp giao diện cài đặt ứng dụng / đồng bộ Google Drive và chế độ offline',
    body: `Xin chào Quý thầy cô!

Nhiều thầy cô hay băn khoăn: "Dùng phần mềm trên mạng lỡ lúc ở trường mạng yếu, mất wifi hay đổi máy tính thì giáo án có bị mất không?"

Khi xây dựng #PeSmartPlan20, sự ổn định và an toàn dữ liệu của thầy cô luôn được đặt lên hàng đầu:
- Chạy offline mượt mà: không cần kết nối mạng vẫn mở xem, chỉnh sửa giáo án, sơ đồ đội hình và thư viện hình ảnh bình thường.
- Tự động sao lưu & đồng bộ dữ liệu: mọi thay đổi đều được lưu tự động, hạn chế tối đa cảnh làm gần xong thì mất điện hay quên bấm lưu.
- Kết nối trực tiếp Google Drive: lưu trữ gọn gàng từng tuần, từng khối lớp, mở lại trên máy tính trường hay máy cá nhân đều đồng bộ ngay.

#Pesmartplan "trả lại ngày chủ nhật thảnh thơi"

Một công cụ tốt không chỉ làm nhanh, mà phải bền bỉ và yên tâm đồng hành cùng Quý thầy cô suốt cả năm học.`,
    hashtags: ['#PeSmartPlan20', '#Pesmartplan', '#ungdungsoangiaoan', '#giaoantudong2018', '#giaoanthongminh', '#gdtc2018', '#pesmartapp'],
    ctaText: 'Quý thầy cô trải nghiệm trực tiếp tại:',
  },

  // ===================== 2. TÍNH NĂNG CƠ BẢN =====================
  {
    id: 'basic_01_auto_plan',
    category: 'basic_features',
    title: 'Tạo giáo án tự động nhiều khối lớp chuẩn Công văn 5512 chỉ với 1 lần chọn tuần',
    angle: 'Hướng dẫn rõ tính năng cốt lõi nhất của ứng dụng',
    suggestedMedia: 'Video 20s chọn Tuần → hiện bảng giáo án đầy đủ Mở đầu, Hình thành kiến thức, Luyện tập, Vận dụng',
    body: `Xin chào Quý thầy cô!

Nếu thầy cô đang phụ trách dạy từ 2 đến 5 khối lớp cùng lúc, chắc hẳn mỗi dịp cuối tuần phải mở hàng loạt file Word để sửa ngày tháng, sửa tên bài, sửa mục tiêu từng khối rất mất công.

Trên #PeSmartPlan20, quy trình tạo giáo án cơ bản được rút gọn tối đa:
- Hỗ trợ đầy đủ cả 3 cấp học: Tiểu học, THCS và THPT.
- Chỉ cần chọn đúng tuần giảng dạy, ứng dụng tự động khởi tạo trọn bộ giáo án cho nhiều khối lớp liên tiếp.
- Bố cục chuẩn tinh thần Công văn 5512 / 2345: đầy đủ Mục tiêu (Kiến thức, Năng lực, Phẩm chất), Thiết bị dạy học, Tiến trình 4 hoạt động (Mở đầu, Hình thành kiến thức, Luyện tập, Vận dụng) và định lượng thời gian, số lần hợp lý.
- Tự động đồng bộ theo chương trình, SGK và SGV GDPT 2018.

#Pesmartplan "trả lại ngày chủ nhật thảnh thơi"

Chỉ mất khoảng 15 phút để hoàn thiện bộ giáo án chuẩn chỉnh cho cả tuần, giúp Quý thầy cô nhẹ gánh hồ sơ sổ sách.`,
    hashtags: CORE_HASHTAGS,
    ctaText: 'Mời Quý thầy cô dùng thử tại:',
  },
  {
    id: 'basic_02_editor_tables',
    category: 'basic_features',
    title: 'Chỉnh sửa giáo án trực quan sau khi tạo tự động — không lo vỡ bảng biểu',
    angle: 'Khẳng định giáo án tạo ra hoàn toàn linh hoạt theo thực tế trường mình',
    suggestedMedia: 'Ảnh chụp trình soạn thảo trực tiếp: thay ảnh động tác, chèn sơ đồ, chỉnh bảng biểu',
    body: `Xin chào Quý thầy cô!

Giáo án tự động chỉ thật sự hữu ích khi thầy cô có thể chỉnh sửa lại thật thoải mái theo đúng điều kiện sân bãi, dụng cụ và trình độ học sinh của trường mình.

Trình soạn thảo tích hợp sẵn trong #PeSmartPlan20 giúp Quý thầy cô tùy biến cực kỳ nhanh gọn:
- Chỉnh sửa trực tiếp nội dung từng mục, từng dòng hoạt động của Giáo viên và Học sinh ngay trên giao diện.
- Chỉnh sửa bảng biểu gọn gàng, thêm/bớt dòng cột mà không bị xô lệch hay nhảy trang khó chịu.
- Thay thế hình ảnh động tác, chèn sơ đồ đội hình đúng vị trí chỉ bằng vài cú click chuột.
- Tự động chèn hình ảnh minh họa khớp với tên bài học trong SGK, SGV.

#Pesmartplan "trả lại ngày chủ nhật thảnh thơi"

Tự động để tiết kiệm thời gian, nhưng vẫn giữ trọn dấu ấn chuyên môn và sự linh hoạt của từng người thầy trên sân tập.`,
    hashtags: ['#PeSmartPlan20', '#Pesmartplan', '#giaoanthongminh', '#ungdungsoangiaoan', '#thietkebaidaytudong', '#gdtc2018', '#pesmartapp'],
    ctaText: 'Truy cập và trải nghiệm ngay tại:',
  },
  {
    id: 'basic_03_scan_2k_4k',
    category: 'basic_features',
    title: 'Quét hình ảnh, tái tạo chất lượng 2K–4K & quản lý thư viện hình ảnh GDTC',
    angle: 'Giải quyết nỗi khổ ảnh chụp SGK mờ, nhòe, nghiêng khi in hoặc chiếu',
    suggestedMedia: 'Ảnh so sánh Trước/Sau: trang SGK chụp mờ → hình minh họa động tác tái tạo sắc nét 4K',
    body: `Xin chào Quý thầy cô!

Thầy cô đã bao giờ chụp lại một động tác trong sách giáo khoa để chèn vào giáo án hay bài trình chiếu, nhưng khi phóng to lên màn hình TV lại bị mờ nhòe, tối góc hoặc dính bóng chữ chưa ạ?

Tính năng quét và quản lý thư viện hình ảnh trên #PeSmartPlan20 giải quyết gọn vấn đề này:
- Quét trực tiếp hình ảnh động tác từ sách hoặc ảnh có sẵn và tái tạo lại rõ nét với độ phân giải 2K–4K.
- Nền sạch sẽ, tư thế và góc khớp động tác rõ ràng, in ra giáo án hay chiếu lên màn hình lớn đều sắc nét.
- Quản lý thư viện hình ảnh khoa học theo từng chủ đề, khối lớp — cần bài nào là gọi ra chèn ngay, không phải lưu lộn xộn hàng trăm file ảnh trên máy tính.

#Pesmartplan "trả lại ngày chủ nhật thảnh thơi"

Hình ảnh rõ nét giúp học sinh quan sát đúng ngay từ lần đầu, thầy cô cũng đỡ phải làm mẫu lặp lại quá nhiều lần ngoài trời nắng.`,
    hashtags: ['#PeSmartPlan20', '#Pesmartplan', '#videohoclieu', '#giaoanthongminh', '#gdtc2018', '#pesmartapp'],
    ctaText: 'Khám phá tính năng ngay tại:',
  },
  {
    id: 'basic_04_ppt_drive',
    category: 'basic_features',
    title: 'Xuất Word chuẩn in ấn, tạo bài trình chiếu PowerPoint & lưu thẳng Google Drive',
    angle: 'Hoàn thiện khâu cuối: từ giáo án đến bài giảng trình chiếu trên lớp',
    suggestedMedia: 'Ảnh slide PowerPoint GDTC gọn đẹp + nút xuất Word và kết nối Google Drive',
    body: `Xin chào Quý thầy cô!

Soạn xong giáo án chỉ là bước đầu — nhiều tiết hội giảng, thao giảng hay những ngày trời mưa dạy trong lớp, thầy cô còn cần thêm bài trình chiếu PowerPoint thật sinh động và file Word sạch đẹp để nộp tổ chuyên môn.

Trên #PeSmartPlan20, tất cả được kết nối liền mạch trong một quy trình duy nhất:
- Xuất giáo án ra file Word (.docx) chuẩn khổ giấy, căn lề, bảng biểu ngay ngắn sẵn sàng in ấn hoặc nộp duyệt điện tử.
- Tự động dựng bài trình chiếu PowerPoint (.pptx) từ chính giáo án đã soạn, kèm sẵn hình ảnh động tác và sơ đồ đội hình.
- Kết nối trực tiếp với Google Drive để đồng bộ, chia sẻ nhanh trong tổ chuyên môn hoặc mở chiếu ở bất kỳ phòng học nào.

#Pesmartplan "trả lại ngày chủ nhật thảnh thơi"

Chỉ một lần chuẩn bị, thầy cô có đủ cả giáo án giấy, bài trình chiếu lớp học và bản lưu trữ đám mây an toàn.`,
    hashtags: ['#PeSmartPlan20', '#Pesmartplan', '#giaoantudong2018', '#thietkebaidaytudong', '#ungdungsoangiaoan', '#gdtc2018', '#pesmartapp'],
    ctaText: 'Đăng ký và trải nghiệm tại:',
  },

  // ===================== 3. TÍNH NĂNG NÂNG CAO =====================
  {
    id: 'adv_01_diagram_studio',
    category: 'advanced_features',
    title: 'Tạo sơ đồ đội hình tự động từ hình ảnh & bộ công cụ vẽ sơ đồ chuyên sâu',
    angle: 'Điểm ăn tiền đặc trưng nhất dành riêng cho môn GDTC',
    suggestedMedia: 'Video 20s thao tác kéo thả, dóng hàng, xoay, nhóm đối tượng và tô màu trong trình vẽ sơ đồ',
    body: `Xin chào Quý thầy cô!

Với giáo viên Giáo dục thể chất, sơ đồ đội hình tập luyện và tổ chức trò chơi là "linh hồn" của giáo án. Thế nhưng vẽ sơ đồ bằng các hình khối rời rạc trên Word lại cực kỳ mất thời gian.

#PeSmartPlan20 trang bị riêng một bộ công cụ sơ đồ đội hình mạnh mẽ cho thầy cô:
- Tự động tạo sơ đồ đội hình từ hình ảnh tham chiếu chỉ trong tích tắc.
- Kho ký hiệu chuẩn sân tập GDTC: giáo viên, hàng ngang, hàng dọc, vòng tròn, mũi tên di chuyển, chóp nón, bóng, rổ, vạch xuất phát – đích...
- Bộ công cụ chỉnh sửa thủ công chuyên nghiệp: dóng hàng đối tượng thẳng tắp, xoay góc chính xác, nhóm nhiều đối tượng để di chuyển cùng lúc, phóng to/thu nhỏ (zoom), tô màu phân biệt đội chơi.
- Lưu vào thư viện sơ đồ riêng để tái sử dụng cho nhiều tiết dạy khác nhau.

#Pesmartplan "trả lại ngày chủ nhật thảnh thơi"

Sơ đồ rõ ràng, đẹp mắt không chỉ giúp giáo án chuyên nghiệp hơn mà còn giúp học sinh nhìn là hiểu ngay vị trí đứng và đường chạy.`,
    hashtags: CORE_HASHTAGS,
    ctaText: 'Thử ngay bộ công cụ vẽ sơ đồ tại:',
  },
  {
    id: 'adv_02_video_hoc_lieu',
    category: 'advanced_features',
    title: 'Tạo video học liệu thị phạm động tác & trò chơi vận động chuẩn SGV',
    angle: 'Tính năng nâng cao nổi bật: sản xuất học liệu video Full HD/4K chuẩn sư phạm',
    suggestedMedia: 'Đoạn video ngắn 12–15s thị phạm trò chơi Trao gậy tiếp sức hoặc động tác thể dục có giọng GV',
    body: `Xin chào Quý thầy cô!

Điểm nâng cấp rất tâm đắc trên #PeSmartPlan20 chính là Phòng sản xuất Học liệu số — hỗ trợ thầy cô tạo hình ảnh chất lượng cao và video thị phạm động tác sát theo Sách giáo viên GDTC.

Video học liệu được thiết kế bám sát thực tế giảng dạy:
- Phân biệt rõ bài thị phạm kỹ thuật (lượt 1 làm chậm phân tích từng pha, lượt 2 thực hiện liền mạch tốc độ thực tế) và trò chơi vận động (tốc độ nhanh nhẹn, phản xạ chuẩn luật chơi).
- Tùy chỉnh độ phân giải sắc nét Full HD 1080p / 4K, thời lượng linh hoạt đến 15–30 giây và cự ly sân bãi thực tế (6–10m, 10–15m).
- Tích hợp sẵn giọng đọc khẩu lệnh Giáo viên (giọng Thầy / giọng Cô) và nhạc nền thể thao sôi nổi.

#Pesmartplan "trả lại ngày chủ nhật thảnh thơi"

Thầy cô có thể chiếu ngay trước giờ tập hoặc gửi trước cho học sinh tự quan sát ở nhà — tiết dạy vừa sinh động vừa đạt hiệu quả kỹ thuật cao hơn hẳn.`,
    hashtags: ['#PeSmartPlan20', '#Pesmartplan', '#videohoclieu', '#giaoanthongminh', '#thietkebaidaytudong', '#gdtc2018', '#pesmartapp'],
    ctaText: 'Trải nghiệm tạo học liệu số tại:',
  },
  {
    id: 'adv_03_virtual_teacher',
    category: 'advanced_features',
    title: 'Giáo viên ảo, video giới thiệu bài học & hướng dẫn thực hiện động tác',
    angle: 'Hỗ trợ truyền đạt khẩu lệnh và hướng dẫn trực quan cho các tiết hội giảng, học liệu số',
    suggestedMedia: 'Clip ngắn tính năng giáo viên ảo giới thiệu mục tiêu bài học và hướng dẫn động tác',
    body: `Xin chào Quý thầy cô!

Khi chuẩn bị các tiết dạy chuyên đề, thao giảng hay xây dựng kho học liệu số của nhà trường, một đoạn video giới thiệu bài học ngắn gọn có giọng hướng dẫn chuẩn xác luôn tạo ấn tượng rất tốt với cả học sinh lẫn đồng nghiệp dự giờ.

Trên #PeSmartPlan20, thầy cô có sẵn tính năng nâng cao:
- Giáo viên ảo giới thiệu tên bài học, mục tiêu cần đạt và lưu ý an toàn trước khi ra sân tập.
- Video hướng dẫn thực hiện từng động tác, kèm nhịp hô khẩu lệnh dứt khoát, rõ ràng.
- Dễ dàng kết hợp trực tiếp vào bài trình chiếu PowerPoint hoặc chia sẻ lên nhóm lớp để học sinh ôn tập thêm tại nhà.

#Pesmartplan "trả lại ngày chủ nhật thảnh thơi"

Ứng dụng công nghệ đúng chỗ sẽ giúp mỗi giờ học thể chất trở nên trực quan, hiện đại và hấp dẫn hơn với các em học sinh.`,
    hashtags: ['#PeSmartPlan20', '#Pesmartplan', '#videohoclieu', '#giaoanthongminh', '#ungdungsoangiaoan', '#gdtc2018', '#pesmartapp'],
    ctaText: 'Mời Quý thầy cô trải nghiệm tại:',
  },
  {
    id: 'adv_04_auto_sync_curriculum',
    category: 'advanced_features',
    title: 'Tự động cập nhật, đồng bộ chương trình SGK – SGV & tự chèn hình ảnh đúng bài',
    angle: 'Giảm công sức tra cứu chéo giữa phân phối chương trình, SGK và kho ảnh',
    suggestedMedia: 'Ảnh màn hình chọn bộ sách Kết nối tri thức / Chân trời sáng tạo / Cánh Diều → tự khớp bài và ảnh',
    body: `Xin chào Quý thầy cô!

Một trong những khâu tốn nhiều công sức thầm lặng nhất khi soạn giáo án GDPT 2018 là phải mở cùng lúc 3–4 tài liệu: Phân phối chương trình, Sách giáo khoa, Sách giáo viên rồi lại lật tìm hình minh họa cho khớp đúng tiết dạy.

#PeSmartPlan20 tự động hóa trọn gói khâu kết nối dữ liệu này:
- Tự động cập nhật và đồng bộ cấu trúc bài học theo đúng chương trình, SGK, SGV của từng khối lớp.
- Khi thầy cô chọn tuần hoặc đổi bài dạy, hệ thống tự động đối chiếu mục tiêu, yêu cầu cần đạt, trò chơi bổ trợ và tự chèn hình ảnh động tác tương ứng.
- Mọi chỉnh sửa cá nhân vẫn được giữ lại và đồng bộ xuyên suốt giữa giáo án, thư viện ảnh và bài trình chiếu.

#Pesmartplan "trả lại ngày chủ nhật thảnh thơi"

Bớt đi những thao tác tra cứu lặp đi lặp lại để thầy cô có thêm thời gian sáng tạo các trò chơi vận động thật vui cho học trò.`,
    hashtags: CORE_HASHTAGS,
    ctaText: 'Trải nghiệm sự tiện lợi ngay tại:',
  },

  // ===================== 4. KHÓ KHĂN KHI CHỈNH SỬA THỦ CÔNG =====================
  {
    id: 'pain_01_word_tables',
    category: 'teacher_pain_points',
    title: 'Nỗi ám ảnh "vỡ khung bảng biểu" khi chỉnh sửa giáo án thủ công trên Word',
    angle: 'Chạm đúng trải nghiệm quen thuộc 100% giáo viên từng gặp',
    suggestedMedia: 'Ảnh vui/so sánh cảnh bảng Word bị nhảy trang vỡ cột vs giao diện bảng ngay ngắn của PE SmartPlan',
    body: `Xin chào Quý thầy cô!

Không biết Quý thầy cô có từng gặp cảnh này chưa:
Giáo án đã soạn gần xong, chỉ muốn chèn thêm một tấm ảnh động tác hoặc thêm 2 dòng hoạt động luyện tập... thế là cả bảng biểu trên Word bị đẩy xuống trang sau, cột Giáo viên – Học sinh lệch hẳn đi, mất thêm 30 phút chỉ để kéo lại từng đường kẻ!

Chỉnh sửa giáo án thủ công thường khiến thầy cô mất sức vào những việc rất vụn vặt:
- Căn chỉnh lại bảng biểu, phông chữ, cỡ chữ mỗi lần copy từ bài cũ sang bài mới.
- Chèn hình ảnh vào là chữ nhảy lung tung, ảnh bị co méo hoặc che mất nội dung.
- Phải rà lại từng số tuần, ngày soạn, ngày dạy cho cả 4–5 khối lớp dễ dẫn đến nhầm sót.

Đó chính là lý do #PeSmartPlan20 ra đời: tự động tạo giáo án chuẩn cấu trúc, chỉnh sửa bảng biểu và thay hình ảnh trực tiếp mà không lo vỡ khung, xuất Word chuẩn đẹp chỉ trong 15 phút.

#Pesmartplan "trả lại ngày chủ nhật thảnh thơi"

Thầy cô hãy để dành thời gian và sức khỏe cho sân tập, còn việc căn chỉnh sổ sách hãy để ứng dụng gánh giúp nhé!`,
    hashtags: ['#PeSmartPlan20', '#Pesmartplan', '#giaoantudong2018', '#giaoanthongminh', '#ungdungsoangiaoan', '#gdtc2018'],
    ctaText: 'Trải nghiệm miễn phí ngay tại:',
    openingQuestion: 'Quý thầy cô mất bao lâu mỗi tuần chỉ để căn chỉnh lại bảng biểu và hình ảnh trên Word?',
  },
  {
    id: 'pain_02_multi_grades',
    category: 'teacher_pain_points',
    title: 'Dạy nhiều khối lớp cùng lúc: nỗi vất vả ít ai thấy của giáo viên GDTC',
    angle: 'Đồng cảm sâu sắc với đặc thù môn chuyên dạy liên khối',
    suggestedMedia: 'Poster bảng thời khóa biểu nhiều khối 1–5 / 6–9 kèm đồng hồ 15 phút xử lý gọn trên PE SmartPlan',
    body: `Xin chào Quý thầy cô!

Nhiều người ngoài ngành cứ nghĩ dạy Thể dục chỉ cần ra sân thổi còi là xong. Nhưng chỉ người trong nghề mới hiểu: một giáo viên GDTC thường dạy phủ kín từ 3 đến 5 khối lớp, mỗi tuần phải hoàn thiện hàng loạt giáo án khác nhau, chưa kể hồ sơ kiểm tra, kế hoạch hội khỏe, sân bãi, dụng cụ.

Nếu làm hoàn toàn thủ công từng bài:
- Riêng việc tổng hợp lại mục tiêu năng lực đặc thù, năng lực chung, phẩm chất cho từng khối đã chiếm trọn buổi tối.
- Dễ rơi vào cảnh "râu ông nọ cắm cằm bà kia" khi chỉnh sửa vội giáo án cũ.
- Cuối tuần đáng lẽ là lúc nghỉ ngơi thì lại ôm máy tính từ sáng đến tối.

Với #PeSmartPlan20, thầy cô chỉ cần chọn tuần — ứng dụng tự động tạo đồng loạt bộ giáo án nhiều khối lớp cho cả 3 cấp học, bám sát Công văn 5512, đồng bộ sẵn SGK – SGV và hình ảnh.

#Pesmartplan "trả lại ngày chủ nhật thảnh thơi"

Pesmartplan luôn hiểu sự vất vả của Quý thầy cô. Giải quyết gọn bộ giáo án trong 15 phút để mỗi sáng thứ Hai lên lớp đều tràn đầy năng lượng!`,
    hashtags: CORE_HASHTAGS,
    ctaText: 'Truy cập và đăng ký trải nghiệm tại:',
  },
  {
    id: 'pain_03_manual_diagrams',
    category: 'teacher_pain_points',
    title: 'Khổ nhất khi soạn giáo án GDTC thủ công: vẽ sơ đồ đội hình bằng hình tròn, mũi tên rời',
    angle: 'Đánh trúng nỗi đau kỹ thuật đặc trưng riêng của môn Thể dục',
    suggestedMedia: 'Ảnh so sánh sơ đồ vẽ tay bằng dấu X/O lộn xộn vs sơ đồ đội hình căn chỉnh thẳng tắp trên PE SmartPlan',
    body: `Xin chào Quý thầy cô!

Nói đến khâu "ngại" nhất khi tự chỉnh sửa giáo án GDTC thủ công, chắc chắn nhiều thầy cô sẽ gọi tên ngay: vẽ sơ đồ đội hình!

Làm thủ công trên Word thường gặp đủ thứ bất tiện:
- Kéo từng dấu X, từng hình tròn, từng mũi tên — căn thẳng hàng rất mỏi mắt.
- Lỡ bấm nhầm một phím Enter là cả chục hình vẽ trôi tuột mỗi thứ một nơi.
- Muốn đổi từ đội hình 4 hàng ngang sang vòng tròn hay đường chạy tiếp sức lại phải ngồi vẽ lại từ đầu.

Trên #PeSmartPlan20, công việc này trở nên nhẹ tênh:
- Tự động tạo sơ đồ đội hình từ hình ảnh chỉ trong vài giây.
- Tự do tùy chỉnh với bộ công cụ chuyên biệt: dóng hàng tự động, xoay góc, nhóm nhiều đối tượng thành một khối, zoom chi tiết và tô màu phân biệt đội chơi.
- Chèn thẳng vào giáo án và bài trình chiếu, không bao giờ bị xô lệch.

#Pesmartplan "trả lại ngày chủ nhật thảnh thơi"

Nhẹ việc vẽ vời thủ công để thầy cô tập trung tổ chức đội hình thật khoa học và an toàn ngoài sân tập.`,
    hashtags: ['#PeSmartPlan20', '#Pesmartplan', '#thietkebaidaytudong', '#giaoanthongminh', '#ungdungsoangiaoan', '#gdtc2018', '#pesmartapp'],
    ctaText: 'Thử ngay trình tạo sơ đồ đội hình tại:',
  },
  {
    id: 'pain_04_sunday_back',
    category: 'teacher_pain_points',
    title: 'Đừng để những ngày Chủ nhật trôi qua bên màn hình máy tính',
    angle: 'Cảm xúc, nhân văn, gắn liền khẩu hiệu thương hiệu của tác giả',
    suggestedMedia: 'Ảnh sân trường nắng đẹp hoặc gia đình cuối tuần bình yên kèm thông điệp Trả lại ngày Chủ nhật thảnh thơi',
    body: `Xin chào Quý thầy cô!

Cả tuần dạy ngoài sân nắng gió, hô khẩu lệnh đến khản cả giọng, đôi chân đứng suốt mấy tiếng đồng hồ mỗi ngày... Vậy mà cứ đến chiều thứ Bảy, ngày Chủ nhật, nhiều thầy cô vẫn phải ngồi trước màn hình máy tính chỉnh sửa từng trang giáo án, tìm từng tấm ảnh minh họa cho kịp đầu tuần.

Sự tâm huyết của người thầy nên được dồn vào những giờ dạy sinh động cùng học trò, chứ không nên bị bào mòn bởi những thao tác giấy tờ lặp đi lặp lại.

#PeSmartPlan20 được tạo ra với một mong muốn rất giản dị:
#Pesmartplan "trả lại ngày chủ nhật thảnh thơi"

- Giải quyết nhanh gọn bộ giáo án tuần chuẩn Công văn 5512 chỉ trong khoảng 15 phút.
- Tích hợp sẵn thư viện ảnh 2K–4K, sơ đồ đội hình, video học liệu và xuất PowerPoint tiện lợi.
- Tự động sao lưu, dùng mượt cả khi offline.

Chúc Quý thầy cô luôn giữ được sức khỏe, niềm vui và thật nhiều năng lượng tích cực trên mỗi giờ lên lớp!`,
    hashtags: ['#PeSmartPlan20', '#Pesmartplan', '#giaoanthechat', '#giaoantudong2018', '#giaoanthongminh', '#gdtc2018'],
    ctaText: 'Trải nghiệm ứng dụng cùng đồng nghiệp tại:',
  },

  // ===================== 5. ĐẶC ĐIỂM NỔI BẬT =====================
  {
    id: 'high_01_specialized_pe',
    category: 'highlights',
    title: 'Vì sao PE SmartPlan 2.0 khác biệt so với các công cụ soạn giáo án chung chung?',
    angle: 'Khẳng định tính chuyên sâu 100% cho môn GDTC',
    suggestedMedia: 'Infographic 5 điểm chuyên biệt dành riêng cho giáo viên GDTC trên PE SmartPlan 2.0',
    body: `Xin chào Quý thầy cô!

Hiện nay có rất nhiều công cụ hỗ trợ soạn văn bản, nhưng giáo viên Giáo dục thể chất dùng thử thường thấy "thiếu trước hụt sau" — vì môn học của chúng ta có đặc thù hoàn toàn khác: cần định lượng vận động, đội hình tập luyện, hình ảnh động tác chuẩn khớp và trò chơi vận động ngoài sân.

Những đặc điểm nổi bật làm nên sự khác biệt của #PeSmartPlan20:
- Thiết kế CHUYÊN BIỆT 100% cho môn GDTC đủ 3 cấp học (Tiểu học, THCS, THPT) theo Chương trình 2018 và Công văn 5512.
- Có riêng trình vẽ & tạo sơ đồ đội hình tự động với đủ công cụ dóng hàng, xoay, nhóm đối tượng, tô màu.
- Có riêng tính năng quét, tái tạo hình ảnh động tác 2K–4K và dựng video thị phạm chuẩn Sách giáo viên.
- Tự động chèn hình ảnh đúng bài, xuất cả Word lẫn PowerPoint và kết nối Google Drive.
- Chạy offline mượt mà, tự động sao lưu không lo mất dữ liệu.

#Pesmartplan "trả lại ngày chủ nhật thảnh thơi"

Đúng nghề, đúng việc, đúng nhu cầu thực tế của thầy cô trên sân tập!`,
    hashtags: CORE_HASHTAGS,
    ctaText: 'Trải nghiệm trọn bộ tính năng tại:',
  },
  {
    id: 'high_02_all_in_one',
    category: 'highlights',
    title: 'Tất cả trong 1 ứng dụng: Giáo án + Sơ đồ + Ảnh 4K + Video học liệu + PowerPoint',
    angle: 'Nhấn mạnh hệ sinh thái khép kín giúp không phải chuyển qua lại 5–6 phần mềm',
    suggestedMedia: 'Sơ đồ 6 biểu tượng tính năng hội tụ trong 1 màn hình laptop PE SmartPlan 2.0',
    body: `Xin chào Quý thầy cô!

Trước đây, để chuẩn bị trọn vẹn một tiết dạy GDTC chất lượng, thầy cô thường phải mở cùng lúc đủ thứ công cụ: Word để gõ bài, Paint hoặc PowerPoint để vẽ sơ đồ, Google để tìm ảnh, phần mềm cắt ghép để làm video, rồi tự tải lên Drive lưu trữ...

Giờ đây, toàn bộ quy trình đó đã gói gọn ngay trong #PeSmartPlan20:
1. Tạo giáo án tự động nhiều khối lớp chuẩn Công văn 5512.
2. Soạn thảo, chỉnh sửa bảng biểu, thay ảnh và chèn sơ đồ trực tiếp.
3. Quét, nâng nét ảnh 2K–4K và lưu vào thư viện hình ảnh riêng.
4. Tạo sơ đồ đội hình tự động hoặc chỉnh sửa thủ công chuyên nghiệp.
5. Tạo video học liệu thị phạm động tác & giáo viên ảo hướng dẫn.
6. Xuất Word, tạo slide PowerPoint và đồng bộ thẳng lên Google Drive.

#Pesmartplan "trả lại ngày chủ nhật thảnh thơi"

Gọn nhẹ trên một nền tảng duy nhất — tiết kiệm tối đa thời gian và công sức cho Quý thầy cô!`,
    hashtags: CORE_HASHTAGS,
    ctaText: 'Truy cập và trải nghiệm ngay tại:',
  },
  {
    id: 'high_03_easy_for_everyone',
    category: 'highlights',
    title: 'Không rành công nghệ vẫn dùng mượt sau 5 phút làm quen',
    angle: 'Xóa bỏ tâm lý ngại phần mềm phức tạp ở giáo viên lâu năm',
    suggestedMedia: 'Ảnh giao diện tiếng Việt trực quan với các bước 1–2–3 rõ ràng',
    body: `Xin chào Quý thầy cô!

Có nhiều thầy cô tâm sự thật lòng: "Mình dạy thể chất quen vận động ngoài sân, không rành tin học lắm nên ngại dùng phần mềm mới vì sợ rối và khó thao tác."

Khi phát triển #PeSmartPlan20, tiêu chí quan trọng nhất là ai cũng có thể dùng được ngay:
- Giao diện tiếng Việt hoàn toàn, nút chức năng rõ ràng từng bước.
- Chỉ cần chọn cấp học và chọn tuần là đã có ngay bộ giáo án hoàn chỉnh.
- Các thao tác thay ảnh, chèn sơ đồ, căn chỉnh bảng biểu đều trực quan bằng chuột, không cần nhớ công thức hay kỹ thuật phức tạp.
- Tự động sao lưu liên tục, chạy offline ổn định nên thầy cô cứ yên tâm bấm thử mà không sợ hỏng dữ liệu.

#Pesmartplan "trả lại ngày chủ nhật thảnh thơi"

Công nghệ sinh ra là để phục vụ thầy cô đơn giản hơn — chứ không phải làm khó thầy cô thêm!`,
    hashtags: ['#PeSmartPlan20', '#Pesmartplan', '#ungdungsoangiaoan', '#giaoanthongminh', '#giaoantudong2018', '#gdtc2018', '#pesmartapp'],
    ctaText: 'Mời Quý thầy cô vào trải nghiệm thử tại:',
  },

  // ===================== 6. SỰ CẦN THIẾT TRONG THỜI ĐẠI CÔNG NGHỆ SỐ =====================
  {
    id: 'digital_01_visual_pe',
    category: 'digital_era',
    title: 'Chuyển đổi số môn Giáo dục thể chất: Dạy trực quan hơn, học sinh hứng thú hơn',
    angle: 'Kết nối xu hướng chuyển đổi số giáo dục với thực tế sân tập GDTC',
    suggestedMedia: 'Ảnh lớp học xem video thị phạm trên màn hình / TV trước khi ra sân thực hành',
    body: `Xin chào Quý thầy cô!

Trong thời đại công nghệ số, chuyển đổi số trong môn Giáo dục thể chất không có nghĩa là cho học sinh ngồi xem màn hình thay cho vận động — mà là dùng công nghệ để học sinh HIỂU NHANH HƠN và VẬN ĐỘNG HIỆU QUẢ HƠN.

Khi thầy cô ứng dụng #PeSmartPlan20 vào giảng dạy:
- Hình ảnh động tác được tái tạo 2K–4K sắc nét, sơ đồ đội hình trực quan giúp học sinh nắm ngay đội hình và luật chơi chỉ trong 1–2 phút.
- Video học liệu thị phạm chuẩn SGV (phân tích chậm → liền mạch tốc độ thực tế) giúp các em nhìn rõ biên độ tay chân, hạn chế tập sai kỹ thuật.
- Hồ sơ giáo án, bài trình chiếu PowerPoint và kho học liệu được số hóa, đồng bộ Google Drive gọn gàng, sẵn sàng cho các đợt kiểm tra và sinh hoạt chuyên môn.

#Pesmartplan "trả lại ngày chủ nhật thảnh thơi"

Đổi mới từ những công cụ thiết thực nhất sẽ giúp vị thế môn Giáo dục thể chất ngày càng chuyên nghiệp và hiện đại hơn.`,
    hashtags: ['#PeSmartPlan20', '#Pesmartplan', '#videohoclieu', '#giaoanthongminh', '#thietkebaidaytudong', '#gdtc2018', '#pesmartapp'],
    ctaText: 'Cùng chuyển đổi số nhẹ nhàng tại:',
  },
  {
    id: 'digital_02_tech_empowers_teacher',
    category: 'digital_era',
    title: 'Công nghệ không thay thế người thầy — công nghệ giải phóng người thầy khỏi việc giấy tờ',
    angle: 'Góc nhìn sâu sắc, truyền cảm hứng về vai trò của AI và ứng dụng số trong nghề giáo',
    suggestedMedia: 'Ảnh thầy cô GDTC tận tình uốn nắn động tác cho học sinh ngoài sân trường',
    body: `Xin chào Quý thầy cô!

Trong kỷ nguyên số, không máy móc nào có thể thay thế ánh mắt khích lệ của thầy cô trên sân tập, tiếng còi dứt khoát truyền năng lượng hay bàn tay kịp thời đỡ một học trò tập bật nhảy.

Nhưng công nghệ hoàn toàn có thể làm thay thầy cô những phần việc tiêu tốn thời gian sau giờ lên lớp:
- Tự động tổng hợp giáo án chuẩn Công văn 5512 cho nhiều khối lớp.
- Tự động dựng sơ đồ đội hình, chuẩn hóa bảng biểu và quản lý kho hình ảnh 2K–4K.
- Hỗ trợ tạo video thị phạm, giáo viên ảo hướng dẫn động tác và bài trình chiếu PowerPoint đồng bộ Google Drive.

Khi phần giấy tờ được rút ngắn xuống còn 15 phút nhờ #PeSmartPlan20, thầy cô có trọn vẹn sức lực và sự sáng tạo để chăm chút cho từng tiết vận động thật chất lượng.

#Pesmartplan "trả lại ngày chủ nhật thảnh thơi"

Hãy để công nghệ làm trợ lý thầm lặng, còn sân trường rực rỡ tiếng cười vẫn luôn là nơi tỏa sáng của Quý thầy cô!`,
    hashtags: CORE_HASHTAGS,
    ctaText: 'Trải nghiệm trợ lý soạn giảng GDTC tại:',
  },
  {
    id: 'digital_03_save_class_time',
    category: 'digital_era',
    title: 'Tăng thời gian vận động thực tế trên sân nhờ học liệu trực quan thời đại số',
    angle: 'Lợi ích trực tiếp cho chất lượng tiết học 35–45 phút',
    suggestedMedia: 'Ảnh học sinh hào hứng chạy tiếp sức trên sân trường sau khi xem sơ đồ đội hình rõ ràng',
    body: `Xin chào Quý thầy cô!

Một tiết Giáo dục thể chất chỉ có 35 đến 45 phút. Nếu thầy cô mất quá nhiều thời gian giải thích miệng đội hình hay làm mẫu lặp lại nhiều lần cho từng hàng nhìn rõ, thời gian vận động thực tế của các em sẽ bị thu hẹp đi đáng kể.

Ứng dụng học liệu số từ #PeSmartPlan20 mang lại thay đổi rất rõ rệt:
- Chỉ cần 1 phút chiếu sơ đồ đội hình sắc nét hoặc đoạn video thị phạm chuẩn SGV có sẵn giọng hướng dẫn, cả lớp lập tức hiểu rõ cách đứng, đường chạy và luật chơi.
- Học sinh nắm đúng kỹ thuật ngay từ đầu, thầy cô dành nhiều thời gian hơn để quan sát, sửa sai cá nhân và tổ chức thi đua sôi nổi.
- Đặc biệt hữu ích cho các tiết dạy chuyên đề, tiết hội giảng hoặc những ngày thời tiết xấu phải dạy kết hợp trong lớp.

#Pesmartplan "trả lại ngày chủ nhật thảnh thơi"

Công nghệ khi đi đúng vào chuyên môn sẽ tạo ra giá trị thực chất cho từng phút trên sân tập.`,
    hashtags: ['#PeSmartPlan20', '#Pesmartplan', '#videohoclieu', '#giaoanthechat', '#giaoanthongminh', '#gdtc2018', '#pesmartapp'],
    ctaText: 'Khám phá kho công cụ học liệu tại:',
  },

  // ===================== 7. CÂU HỎI GỢI MỞ ĐA GÓC NHÌN =====================
  {
    id: 'ask_01_sunday_hours',
    category: 'discussion_questions',
    title: 'Góc nhìn thời gian: Ngày Chủ nhật của thầy cô đang dành bao nhiêu tiếng cho giáo án?',
    angle: 'Câu hỏi gợi mở tự nhiên kéo bình luận đồng cảm từ cộng đồng GV',
    suggestedMedia: 'Poster tối giản câu hỏi lớn: "Ngày Chủ nhật của thầy cô mất mấy tiếng để soạn giáo án?"',
    openingQuestion: 'Trung bình mỗi tuần, Quý thầy cô mất bao nhiêu tiếng để hoàn thiện và chỉnh sửa đủ bộ giáo án cho các khối lớp mình dạy?',
    body: `Xin chào Quý thầy cô!

Cuối tuần rồi, cho phép #Pesmartplan hỏi thăm đồng nghiệp một câu nhỏ nhé:
Trung bình mỗi tuần, Quý thầy cô đang dành bao nhiêu tiếng để soạn, căn chỉnh bảng biểu, vẽ sơ đồ đội hình và chèn hình ảnh cho bộ giáo án các khối lớp mình dạy ạ?

- Dưới 1 tiếng (đã có bộ mẫu chuẩn hoặc dùng công cụ hỗ trợ)
- Từ 2 – 3 tiếng mỗi tối Chủ nhật
- Có tuần nhiều khối lớp hoặc sắp kiểm tra chuyên môn là làm gần như cả ngày!

Nhiều thầy cô chia sẻ rằng điều tốn thời gian nhất không phải là ý tưởng dạy học, mà là những thao tác chỉnh sửa thủ công lặp đi lặp lại trên Word. Nếu bộ giáo án tuần được xử lý gọn trong khoảng 15 phút để thầy cô có trọn ngày Chủ nhật bên gia đình, thầy cô sẽ dành khoảng thời gian dư ra đó cho việc gì đầu tiên ạ?

Mời Quý thầy cô chia sẻ góc nhìn ở phần bình luận nhé!

#Pesmartplan "trả lại ngày chủ nhật thảnh thơi"`,
    hashtags: ['#PeSmartPlan20', '#Pesmartplan', '#giaoanthechat', '#giaoantudong2018', '#gdtc2018'],
    ctaText: 'Thầy cô muốn thử rút ngắn thời gian soạn bài xuống 15 phút có thể ghé trải nghiệm tại:',
    firstComment: 'Thầy cô bình luận con số thời gian thực tế của mình để xem anh em GDTC mình ai "cày" giáo án lâu nhất nhé!',
  },
  {
    id: 'ask_02_hardest_step',
    category: 'discussion_questions',
    title: 'Góc nhìn thao tác: Khâu nào tốn công nhất khi tự làm giáo án GDTC?',
    angle: 'Khảo sát 4 lựa chọn giúp thầy cô dễ bình luận bằng số 1–2–3–4',
    suggestedMedia: 'Ảnh trắc nghiệm 4 ô vuông A/B/C/D vui nhộn về các khâu soạn giáo án GDTC',
    openingQuestion: 'Trong 4 khâu làm giáo án GDTC dưới đây, khâu nào khiến Quý thầy cô "ngại" và tốn thời gian nhất?',
    body: `Xin chào Quý thầy cô!

Trong tất cả các khâu chuẩn bị hồ sơ dạy học môn Giáo dục thể chất, đâu là phần khiến Quý thầy cô tốn công nhất khi chỉnh sửa thủ công ạ?

1. Căn chỉnh bảng biểu, mục tiêu năng lực – phẩm chất chuẩn Công văn 5512 cho nhiều khối lớp.
2. Vẽ sơ đồ đội hình tập luyện, mũi tên di chuyển và bố trí sân chơi.
3. Tìm kiếm, chụp và xử lý hình ảnh động tác sắc nét để chèn vào giáo án, PowerPoint.
4. Chuẩn bị video thị phạm động tác, trò chơi vận động trực quan cho học sinh xem mẫu.

Thầy cô hãy bình luận con số (1, 2, 3 hoặc 4) mà mình thấy "đau đầu" nhất nhé! Mọi góp ý thực tế của thầy cô đều là nguồn cảm hứng để #PeSmartPlan20 hoàn thiện tính năng sát với công việc hằng ngày hơn nữa.

#Pesmartplan "trả lại ngày chủ nhật thảnh thơi"`,
    hashtags: ['#PeSmartPlan20', '#Pesmartplan', '#giaoanthongminh', '#ungdungsoangiaoan', '#thietkebaidaytudong', '#gdtc2018'],
    ctaText: 'Cả 4 khâu trên hiện đều đã được tích hợp sẵn tại:',
  },
  {
    id: 'ask_03_video_impact',
    category: 'discussion_questions',
    title: 'Góc nhìn học sinh: Xem video thị phạm chuẩn SGV trước khi tập có giúp các em nhớ nhanh hơn?',
    angle: 'Thảo luận chuyên môn sư phạm về vai trò trực quan trong giờ vận động',
    suggestedMedia: 'Ảnh học sinh chăm chú xem clip thị phạm động tác rồi hào hứng tập theo ngoài sân',
    openingQuestion: 'Theo Quý thầy cô, khi học sinh được xem video thị phạm chuẩn (làm chậm phân tích → tốc độ thật) trước khi ra sân, hiệu quả tiếp thu thay đổi thế nào?',
    body: `Xin chào Quý thầy cô!

Học sinh ngày nay tiếp thu thông tin qua hình ảnh và video chuyển động cực kỳ nhanh. Trong các tiết dạy động tác mới hoặc trò chơi vận động phức tạp, bên cạnh việc thầy cô trực tiếp làm mẫu trên sân, nhiều thầy cô bắt đầu kết hợp chiếu thêm video thị phạm ngắn có phân tích chậm và giọng hướng dẫn.

Theo góc nhìn chuyên môn của Quý thầy cô:
- Cách kết hợp này giúp học sinh nắm đúng biên độ động tác và luật chơi nhanh hơn bao nhiêu phần trăm?
- Với những động tác kỹ thuật khó (nhảy xa, ném bóng, bài thể dục liên hoàn, trao gậy tiếp sức...), thầy cô thích trình chiếu theo kiểu làm chậm tách pha hay tốc độ thực tế ngay từ đầu hơn?

Rất mong nhận được chia sẻ kinh nghiệm thực tế từ Quý thầy cô cả 3 cấp học ở phần bình luận ạ!

#Pesmartplan "trả lại ngày chủ nhật thảnh thơi"`,
    hashtags: ['#PeSmartPlan20', '#Pesmartplan', '#videohoclieu', '#giaoanthechat', '#gdtc2018', '#pesmartapp'],
    ctaText: 'Thầy cô quan tâm công cụ tự tạo video thị phạm chuẩn SGV có thể xem thử tại:',
  },
  {
    id: 'ask_04_team_sync',
    category: 'discussion_questions',
    title: 'Góc nhìn tổ chuyên môn: Đồng bộ giáo án & kho học liệu chung trên Google Drive',
    angle: 'Góc nhìn của Tổ trưởng chuyên môn / nhóm giáo viên cùng trường',
    suggestedMedia: 'Ảnh nhóm giáo viên GDTC trao đổi chuyên môn vui vẻ bên laptop và kho Google Drive chung',
    openingQuestion: 'Ở trường Quý thầy cô, tổ GDTC đang lưu trữ và chia sẻ giáo án, hình ảnh, sơ đồ đội hình chung theo cách nào?',
    body: `Xin chào Quý thầy cô!

Mỗi dịp sinh hoạt tổ chuyên môn hay phân công dạy thay, dạy ghép khối, việc thống nhất định dạng giáo án và chia sẻ kho hình ảnh, sơ đồ đội hình giữa các thầy cô trong tổ là điều rất quan trọng.

Quý thầy cô cho #Pesmartplan hỏi thăm chút kinh nghiệm nhé:
- Ở trường thầy cô, tổ GDTC đang dùng chung một kho học liệu trên Google Drive hay mỗi thầy cô tự lưu riêng trên máy tính cá nhân?
- Theo thầy cô, nếu cả tổ cùng dùng một nền tảng đồng bộ sẵn chương trình SGK – SGV, kho hình ảnh 2K–4K, thư viện sơ đồ đội hình và xuất được ngay cả Word lẫn PowerPoint, thì việc xây dựng kế hoạch giảng dạy của tổ sẽ thuận lợi hơn ở điểm nào nhất?

Mời các thầy cô Tổ trưởng và đồng nghiệp cùng chia sẻ cách làm hay của trường mình nhé!

#Pesmartplan "trả lại ngày chủ nhật thảnh thơi"`,
    hashtags: ['#PeSmartPlan20', '#Pesmartplan', '#giaoantudong2018', '#giaoanthongminh', '#ungdungsoangiaoan', '#gdtc2018'],
    ctaText: 'Trải nghiệm tính năng đồng bộ Google Drive và kho học liệu tại:',
  },
  {
    id: 'ask_05_habit_vs_tech',
    category: 'discussion_questions',
    title: 'Góc nhìn đổi mới: Giữ thói quen soạn tay quen thuộc hay để công nghệ gánh bớt giấy tờ?',
    angle: 'Câu hỏi mở hai chiều tôn trọng lựa chọn của giáo viên, khơi gợi suy nghĩ tích cực',
    suggestedMedia: 'Ảnh bàn làm việc ngăn nắp với laptop mở giáo án và ly trà nóng thư thái',
    openingQuestion: 'Thầy cô thuộc "phe" thích tự tay gõ từng dòng cho quen mắt, hay sẵn sàng để ứng dụng thông minh tạo khung chuẩn trong 15 phút rồi mình chỉ tập trung tinh chỉnh?',
    body: `Xin chào Quý thầy cô!

Khi nói chuyện với nhiều đồng nghiệp GDTC, mình nhận thấy có hai góc nhìn rất thú vị:
- Góc nhìn 1: Thích tự tay gõ từng dòng trên Word từ đầu vì đã quen tay nhiều năm, cảm thấy yên tâm khi tự kiểm soát từng câu chữ.
- Góc nhìn 2: Để ứng dụng tự động tạo sẵn khung chuẩn Công văn 5512, chèn sẵn hình ảnh, sơ đồ đội hình trong 15 phút — sau đó thầy cô dành thời gian đọc kỹ và chỉnh sửa những điểm đặc thù theo học sinh trường mình.

Cá nhân thầy cô đang nghiêng về cách làm nào hơn ạ? Điều gì khiến thầy cô tin tưởng nhất khi quyết định thử một ứng dụng hỗ trợ soạn giáo án mới (dễ dùng, chạy offline ổn định, chuẩn SGK – SGV, hay có thể chỉnh sửa tự do sau khi tạo)?

Rất vui được lắng nghe ý kiến chân thành từ Quý thầy cô!

#Pesmartplan "trả lại ngày chủ nhật thảnh thơi"`,
    hashtags: ['#PeSmartPlan20', '#Pesmartplan', '#giaoanthongminh', '#ungdungsoangiaoan', '#thietkebaidaytudong', '#gdtc2018'],
    ctaText: 'Quý thầy cô có thể trải nghiệm thử cả hai sự chủ động (tự động + tùy chỉnh thoải mái) tại:',
  },
  {
    id: 'ask_06_rainy_day_class',
    category: 'discussion_questions',
    title: 'Góc nhìn tình huống thực tế: Trời mưa dạy GDTC trong lớp, thầy cô tổ chức thế nào cho sôi nổi?',
    angle: 'Chủ đề thực tế 100% GV GDTC quan tâm — kết nối tự nhiên với PowerPoint & Video học liệu',
    suggestedMedia: 'Ảnh sân trường mưa nhẹ và màn hình lớp học trình chiếu sơ đồ trò chơi + video động tác',
    openingQuestion: 'Những hôm trời mưa bất chợt hoặc nắng gắt không ra sân được, thầy cô thường "chữa cháy" tiết GDTC trong lớp học bằng cách nào để học sinh vẫn hào hứng?',
    body: `Xin chào Quý thầy cô!

Có một "đặc sản" mà giáo viên Giáo dục thể chất nào cũng từng gặp: vừa soạn bài ra sân thật kỹ thì trời đổ mưa to, hoặc giữa trưa nắng gắt phải đưa cả lớp vào phòng học!

Những lúc như vậy, Quý thầy cô thường tổ chức hoạt động gì trong lớp để các em vừa vui, vừa không bị mất mạch kiến thức bài học ạ?
- Trình chiếu PowerPoint phân tích kỹ thuật động tác và luật trò chơi vận động?
- Cho học sinh xem video thị phạm chuẩn SGV kết hợp tập mô phỏng nhịp nhàng tại chỗ?
- Tổ chức đố vui nhận diện sơ đồ đội hình và tình huống phạm quy trên màn hình?

Mời Quý thầy cô chia sẻ những "bí kíp dạy tiết trời mưa" hay nhất của mình ở bình luận để đồng nghiệp cả nước cùng học hỏi nhé!

#Pesmartplan "trả lại ngày chủ nhật thảnh thơi"`,
    hashtags: ['#PeSmartPlan20', '#Pesmartplan', '#giaoanthechat', '#videohoclieu', '#giaoanthongminh', '#gdtc2018', '#pesmartapp'],
    ctaText: 'Thầy cô cần tạo nhanh bài trình chiếu PPT và video thị phạm cho tiết học trong lớp có thể dùng ngay tại:',
  },

  // ===================== 8. PHÂN TÍCH CHI PHÍ & SO SÁNH THỊ TRƯỜNG =====================
  {
    id: 'cost_01_1m_static_vs_smartplan',
    category: 'cost_and_comparison',
    title: 'Cùng mức chi phí ~1 triệu đồng: Mua bộ giáo án Word đơn điệu lặp lại hay sở hữu bộ công cụ sáng tạo?',
    angle: 'Phân tích thẳng thắn, thực tế giá trị đồng tiền của giáo viên khi đứng trước 2 lựa chọn',
    suggestedMedia: 'Ảnh so sánh 2 cột: Trái "Bộ file Word mẫu ~1 triệu (cứng nhắc, lặp lại)" vs Phải "PE SmartPlan 2.0 (bộ công cụ sáng tạo trọn gói + 120 ngày trải nghiệm miễn phí)"',
    openingQuestion: 'Cùng bỏ ra khoảng 1 triệu đồng, Quý thầy cô chọn mua một tập giáo án mẫu rập khuôn hay sở hữu cả một bộ công cụ giúp mình tự do sáng tạo suốt nhiều năm?',
    body: `Xin chào Quý thầy cô!

Trên thị trường hiện nay, để mua đủ bộ giáo án mẫu các khối lớp (Tiểu học, THCS hoặc THPT), nhiều thầy cô phải bỏ ra mức chi phí dao động quanh 1 triệu đồng — nhưng thực tế khi tải về dùng lại gặp không ít bất cập:
- Nội dung đơn điệu, rập khuôn, hàng nghìn người dùng giống hệt nhau từ câu chữ đến trò chơi.
- Là file Word tĩnh nên mỗi khi đổi sân bãi, đổi đối tượng học sinh hay chèn thêm hình ảnh đều phải tự ngồi sửa tay, rất dễ vỡ bảng biểu.
- Không có công cụ vẽ sơ đồ đội hình, không có kho hình ảnh 2K–4K, không có video thị phạm hay bài trình chiếu PowerPoint đồng bộ.
- Sang năm đổi khối dạy, đổi bộ sách hoặc cập nhật theo công văn mới lại phải tốn tiền mua thêm bộ khác!

Trong khi đó, #PeSmartPlan20 không bán cho thầy cô "những trang giáo án đóng khung lặp đi lặp lại", mà trao tận tay một bộ công cụ sáng tạo toàn diện cho cả 3 cấp học:
- Tự động khởi tạo giáo án chuẩn Công văn 5512 trong 15 phút, nhưng thầy cô toàn quyền chỉnh sửa bảng biểu, thay ảnh, chèn sơ đồ đội hình theo phong cách riêng.
- Quét & tái tạo hình ảnh 2K–4K, tự vẽ sơ đồ đội hình chuyên nghiệp (dóng hàng, xoay, nhóm đối tượng, tô màu).
- Tự biên tập kịch bản, thu âm chính giọng nói của thầy cô để tạo video thị phạm nhiều phân cảnh dài sắc nét, xuất Word & PowerPoint và đồng bộ Google Drive.
- Đặc biệt: Miễn phí đăng ký trải nghiệm lên đến 120 ngày để thầy cô dùng thật, kiểm chứng thật trước khi quyết định!

#Pesmartplan "trả lại ngày chủ nhật thảnh thơi"

Đầu tư đúng công cụ không chỉ giúp tiết kiệm chi phí, công sức mà còn giúp Quý thầy cô ngày càng sáng tạo và chủ động hơn trong từng tiết dạy.`,
    hashtags: CORE_HASHTAGS,
    ctaText: 'Đăng ký trải nghiệm miễn phí 120 ngày ngay tại:',
    firstComment: 'Thầy cô nào từng mua giáo án mẫu về mà vẫn phải ngồi sửa lại gần hết thì chia sẻ cảm nhận cùng đồng nghiệp nhé!',
  },
  {
    id: 'cost_02_multiple_apps_breakdown',
    category: 'cost_and_comparison',
    title: 'Thử cộng chi phí khi phải dùng rời rạc nhiều ứng dụng trên thị trường so với 1 nền tảng PE SmartPlan',
    angle: 'Bài toán tài chính minh bạch giúp thầy cô nhìn rõ khoản chi ẩn mỗi tháng',
    suggestedMedia: 'Infographic phép cộng chi phí 4–5 công cụ rời rạc mỗi tháng vs 1 ứng dụng PE SmartPlan 2.0 gọn nhẹ',
    body: `Xin chào Quý thầy cô!

Nhiều thầy cô tâm sự rằng muốn ứng dụng công nghệ vào dạy GDTC nhưng nhìn bảng giá các phần mềm trên thị trường lại thấy quá tốn kém. Thử làm một phép tính nhỏ nhé:
- Thuê 1 công cụ AI viết nội dung giáo án: ~500.000đ/tháng (vẫn phải tự nhắc cấu trúc Công văn 5512 từng lần, không có sẵn khung GDTC).
- Thuê 1 công cụ thiết kế ảnh / trình chiếu slide: ~150.000đ – 300.000đ/tháng (không có ký hiệu đội hình sân tập GDTC).
- Thuê 1 công cụ tạo video & lồng tiếng AI riêng: ~400.000đ – 700.000đ/tháng (khó bám chuẩn động tác Sách giáo viên).
- Mua thêm bộ giáo án mẫu Word đóng sẵn: ~800.000đ – 1.000.000đ/năm.

Cộng lại có thể lên tới vài triệu đồng mỗi năm, chưa kể công sức phải copy qua lại giữa 4–5 phần mềm khác nhau, mất mạng là không làm việc được!

Giải pháp với #PeSmartPlan20 gói gọn tất cả nhu cầu chuyên môn của giáo viên GDTC vào MỘT ứng dụng duy nhất:
- Tạo giáo án tự động 3 cấp học chuẩn Công văn 5512, tự động sao lưu và chạy offline mượt mà.
- Tích hợp sẵn quét ảnh 2K–4K, trình vẽ sơ đồ đội hình tự động & thủ công, tạo video học liệu có giọng thật của thầy cô, xuất Word/PowerPoint và kết nối Google Drive.
- Mở đăng ký trải nghiệm miễn phí 120 ngày để mọi thầy cô đều dễ dàng tiếp cận mà không phải đắn đo chi phí ban đầu.

#Pesmartplan "trả lại ngày chủ nhật thảnh thơi"

Tiết kiệm chi phí, tiết kiệm công sức và quan trọng nhất là giải phóng thời gian quý báu cho Quý thầy cô!`,
    hashtags: ['#PeSmartPlan20', '#Pesmartplan', '#giaoanthongminh', '#ungdungsoangiaoan', '#giaoantudong2018', '#gdtc2018', '#pesmartapp'],
    ctaText: 'Trải nghiệm miễn phí trọn vẹn 120 ngày tại:',
  },
  {
    id: 'cost_03_market_limitations',
    category: 'cost_and_comparison',
    title: '5 hạn chế của các ứng dụng soạn giáo án đại trà mà chỉ giáo viên GDTC mới thấy rõ',
    angle: 'Phân tích khách quan khoảng trống thị trường & điểm PE SmartPlan làm tốt hơn hẳn',
    suggestedMedia: 'Checklist 5 hạng mục so sánh "Ứng dụng đại trà" vs "PE SmartPlan 2.0 chuyên biệt GDTC"',
    body: `Xin chào Quý thầy cô!

Không thiếu ứng dụng hỗ trợ soạn giáo án trên thị trường, nhưng khi giáo viên Giáo dục thể chất mang vào dùng thực tế thường gặp 5 hạn chế rất rõ:

1. Chỉ tạo văn bản chữ khô khan: Không hiểu định lượng vận động, số lần lặp lại, cự ly sân bãi hay luật trò chơi vận động trong Sách giáo viên GDTC.
2. Không có trình vẽ sơ đồ đội hình chuyên sâu: Các công cụ khác không thể tự tạo sơ đồ từ ảnh, cũng không có bộ công cụ dóng hàng, xoay, nhóm đối tượng, zoom, tô màu ký hiệu sân tập.
3. Không xử lý được hình ảnh động tác sắc nét: Phải tự tìm ảnh rời rạc trên mạng, ảnh mờ nhòe khi in hoặc chiếu TV, thiếu kho thư viện quản lý theo từng khối lớp.
4. Không hỗ trợ làm video học liệu theo kịch bản riêng & lồng giọng thật GV: Khó cắt ghép nhiều phân cảnh đúng trình tự sư phạm (chậm phân tích → thực hiện thực tế) hay đưa chính giọng hô khẩu lệnh của thầy cô vào video.
5. Phụ thuộc hoàn toàn vào Internet: Ra sân trường hoặc về vùng sóng yếu là không mở được dữ liệu, dễ mất bài khi rớt mạng.

#PeSmartPlan20 được xây dựng để khắc phục trọn vẹn cả 5 hạn chế trên — đồng bộ 3 cấp học, chạy offline mượt mà, tự động sao lưu và trao quyền sáng tạo tối đa cho Quý thầy cô.

#Pesmartplan "trả lại ngày chủ nhật thảnh thơi"`,
    hashtags: CORE_HASHTAGS,
    ctaText: 'Đăng ký kiểm chứng miễn phí 120 ngày tại:',
  },
  {
    id: 'cost_04_creativity_not_copying',
    category: 'cost_and_comparison',
    title: 'Giáo án mua sẵn chỉ giúp "chép lại" — PE SmartPlan giúp thầy cô sáng tạo hơn mỗi giờ lên lớp',
    angle: 'Nâng tầm giá trị sáng tạo & bản sắc sư phạm của từng giáo viên',
    suggestedMedia: 'Ảnh giáo viên đang tự chỉnh sơ đồ đội hình & thu âm giọng mình vào video thị phạm trên PE SmartPlan',
    body: `Xin chào Quý thầy cô!

Mỗi ngôi trường có một diện tích sân bãi khác nhau, mỗi lớp học trò lại có thể lực và sở thích vận động khác nhau. Nếu dùng những bộ giáo án mẫu đơn điệu bán sẵn giá gần 1 triệu đồng, tiết dạy rất dễ rơi vào lối mòn nhàm chán, lặp đi lặp lại từ năm này qua năm khác.

Triết lý của #PeSmartPlan20 hoàn toàn khác: giải phóng thầy cô khỏi phần khung lặp lại để thầy cô có thời gian SÁNG TẠO hơn!
- Phần khung chuẩn Công văn 5512, mục tiêu, phân phối chương trình, SGK – SGV được tự động hóa gọn trong 15 phút.
- Từ nền tảng chuẩn đó, thầy cô thỏa sức biến tấu: tự vẽ sơ đồ trò chơi mới bằng bộ công cụ kéo-thả, dóng hàng, tô màu; tự quét và nâng nét hình ảnh 2K–4K; tự viết kịch bản từng phân cảnh, thu âm chính giọng nói truyền cảm hứng của mình để dựng video học liệu dài trình chiếu trước lớp.

Khi giáo viên được trao đúng bộ công cụ sáng tạo, mỗi giờ học Giáo dục thể chất sẽ luôn mới mẻ, hào hứng và mang đậm dấu ấn riêng của người thầy!

#Pesmartplan "trả lại ngày chủ nhật thảnh thơi"`,
    hashtags: ['#PeSmartPlan20', '#Pesmartplan', '#thietkebaidaytudong', '#videohoclieu', '#giaoanthongminh', '#gdtc2018', '#pesmartapp'],
    ctaText: 'Mở khóa sáng tạo miễn phí 120 ngày tại:',
  },

  // ===================== 9. TRẢI NGHIỆM 120 NGÀY & ƯU ĐÃI CỘNG TÁC =====================
  {
    id: 'collab_01_free_120_days',
    category: 'trial_and_collab',
    title: 'Miễn phí đăng ký trải nghiệm 120 ngày — dùng trọn một học kỳ để tự kiểm chứng!',
    angle: 'Xóa bỏ mọi rào cản do dự: không quảng cáo suông, mời thầy cô dùng thực tế suốt 4 tháng',
    suggestedMedia: 'Poster nổi bật con số "120 NGÀY MIỄN PHÍ TRẢI NGHIỆM" kèm lịch học kỳ và giao diện PE SmartPlan 2.0',
    body: `Xin chào Quý thầy cô!

Thay vì nói thật hay rồi yêu cầu thầy cô trả phí ngay khi chưa biết ứng dụng có hợp với mình hay không, #PeSmartPlan20 dành tặng chương trình MIỄN PHÍ ĐĂNG KÝ TRẢI NGHIỆM 120 NGÀY (trọn vẹn 4 tháng — gần trọn một học kỳ!).

Trong 120 ngày trải nghiệm miễn phí này, Quý thầy cô có thể trực tiếp kiểm chứng trên chính các tiết dạy hằng tuần của mình:
- Tạo giáo án tự động nhiều khối lớp cho cả 3 cấp học chuẩn Công văn 5512 trong 15 phút.
- Tự do chỉnh sửa bảng biểu, thay hình ảnh, vẽ sơ đồ đội hình tự động & thủ công.
- Quét tái tạo ảnh 2K–4K, tạo video học liệu lồng giọng thật thầy cô, xuất Word & PowerPoint và đồng bộ Google Drive.
- Chạy offline mượt mà ngay cả khi không có kết nối mạng.

Chỉ khi thầy cô thực sự thấy công việc nhẹ nhàng hơn, ngày Chủ nhật thảnh thơi hơn và tiết dạy sinh động hơn thì mới cân nhắc đồng hành lâu dài!

#Pesmartplan "trả lại ngày chủ nhật thảnh thơi"`,
    hashtags: ['#PeSmartPlan20', '#Pesmartplan', '#giaoantudong2018', '#giaoanthongminh', '#ungdungsoangiaoan', '#gdtc2018', '#pesmartapp'],
    ctaText: 'Đăng ký nhận ngay 120 ngày trải nghiệm miễn phí tại:',
    firstComment: 'Thầy cô đăng ký gặp bất kỳ vướng mắc nào trong bước làm quen cứ bình luận hoặc nhắn tin, mình hỗ trợ tận tình nhé!',
  },
  {
    id: 'collab_02_partner_invitation',
    category: 'trial_and_collab',
    title: 'Mời Quý thầy cô cộng tác cùng phát triển PE SmartPlan 2.0 — Chung tay vì cộng đồng GDTC',
    angle: 'Lời mời chân thành tới giáo viên tâm huyết, tổ trưởng chuyên môn, giáo viên cốt cán',
    suggestedMedia: 'Poster "CỘNG TÁC CÙNG PHÁT TRIỂN PE SMARTPLAN 2.0" — kết nối mạng lưới giáo viên GDTC 3 miền',
    body: `Xin chào Quý thầy cô!

Để một ứng dụng dành cho giáo viên Giáo dục thể chất ngày càng chuẩn xác, sát thực tế sân tập ở mọi vùng miền, không ai hiểu rõ hơn chính Quý thầy cô đang ngày ngày đứng lớp.

#PeSmartPlan20 trân trọng mời Quý thầy cô tâm huyết, các Tổ trưởng chuyên môn và giáo viên cốt cán cùng cộng tác phát triển hệ sinh thái học liệu GDTC với nhiều ưu đãi thiết thực:
- Đồng hành chuyên môn: Đóng góp ý kiến hoàn thiện giáo án, sơ đồ đội hình, ngân hàng trò chơi vận động và video thị phạm chuẩn SGV.
- Lan tỏa tới đồng nghiệp: Giới thiệu chương trình trải nghiệm miễn phí 120 ngày đến tổ chuyên môn, cụm trường và hội nhóm giáo viên GDTC.
- Quyền lợi & ưu đãi cộng tác viên:
  + Tặng gói sử dụng nâng cao & gia hạn dài hạn miễn phí toàn bộ tính năng.
  + Chính sách tri ân – chia sẻ quyền lợi minh bạch, hấp dẫn khi đồng hành lan tỏa ứng dụng.
  + Ghi nhận dấu ấn đóng góp chuyên môn và ưu tiên phát triển tính năng theo đúng nhu cầu thực tế của nhà trường thầy cô.

#Pesmartplan "trả lại ngày chủ nhật thảnh thơi"

Rất mong được đồng hành cùng Quý thầy cô để xây dựng một công cụ thực sự do người dạy GDTC góp sức, vì cộng đồng giáo viên GDTC Việt Nam!`,
    hashtags: ['#PeSmartPlan20', '#Pesmartplan', '#giaoanthechat', '#giaoanthongminh', '#gdtc2018', '#pesmartapp'],
    ctaText: 'Quý thầy cô quan tâm đăng ký trải nghiệm & tìm hiểu cộng tác tại:',
    firstComment: 'Thầy cô muốn đăng ký làm cộng tác viên chuyên môn hoặc lan tỏa tại địa phương hãy bình luận "Cộng tác" để mình gửi thông tin chi tiết nhé!',
  },
  {
    id: 'collab_03_department_benefits',
    category: 'trial_and_collab',
    title: 'Ưu đãi đặc biệt dành cho Tổ chuyên môn, Cụm trường & Thầy cô cộng tác phát triển học liệu',
    angle: 'Nhắm tới nhóm Tổ chuyên môn GDTC đăng ký dùng chung & cộng tác đóng góp học liệu',
    suggestedMedia: 'Ảnh tổ chuyên môn GDTC họp bàn cùng laptop & bộ học liệu đồng bộ trên Google Drive',
    body: `Xin chào Quý thầy cô Tổ trưởng và thành viên Tổ Giáo dục thể chất!

Khi cả tổ chuyên môn cùng sử dụng chung một chuẩn giáo án, cùng chia sẻ kho sơ đồ đội hình, kho hình ảnh 2K–4K và video thị phạm trên Google Drive, công việc sinh hoạt tổ và dự giờ trao đổi kinh nghiệm trở nên đồng bộ và nhẹ nhàng hơn rất nhiều.

Hiện tại, #PeSmartPlan20 đang có chính sách ưu đãi rất tốt cho:
- Đăng ký trải nghiệm miễn phí 120 ngày cho tất cả giáo viên trong tổ cùng dùng thử và đánh giá thực tế.
- Ưu đãi cộng tác & đồng hành theo tổ/nhóm trường: Hỗ trợ hướng dẫn sử dụng trực tiếp, tặng thêm thời hạn sử dụng gói nâng cao và quyền ưu tiên tiếp cận các tính năng tạo học liệu số mới nhất.
- Cộng tác đóng góp sáng kiến: Thầy cô chia sẻ mẫu sơ đồ đẹp, kịch bản trò chơi hay hoặc video hướng dẫn thực tế sẽ được tri ân nâng cấp tài khoản và vinh danh cùng cộng đồng.

#Pesmartplan "trả lại ngày chủ nhật thảnh thơi"

Cùng nhau kết nối để mỗi tổ chuyên môn GDTC đều có một kho học liệu số hiện đại, dùng bền vững nhiều năm học!`,
    hashtags: CORE_HASHTAGS,
    ctaText: 'Đăng ký trải nghiệm 120 ngày cho cả tổ chuyên môn tại:',
  },
  {
    id: 'collab_04_why_try_today',
    category: 'trial_and_collab',
    title: 'Trải nghiệm miễn phí 120 ngày không mất gì — chỉ được thêm hàng chục ngày Chủ nhật thảnh thơi',
    angle: 'Nhẹ nhàng, không ép buộc, khuyến khích thầy cô tự thử chỉ trong 15 phút cuối tuần này',
    suggestedMedia: 'Poster ấm áp: ly cà phê sáng Chủ nhật bên chiếc laptop gọn nhẹ với chữ "120 ngày trải nghiệm miễn phí"',
    body: `Xin chào Quý thầy cô!

Cuối tuần này, thay vì tiếp tục vật lộn nhiều giờ với những trang Word lặp đi lặp lại, thầy cô thử dành đúng 15 phút mở #PeSmartPlan20 lên trải nghiệm nhé!

Vì sao thầy cô nên thử ngay hôm nay?
- Đăng ký miễn phí trải nghiệm trọn vẹn 120 ngày — không ràng buộc, không phải trả tiền mua bộ giáo án mẫu gần 1 triệu đồng trước khi biết có hợp tay hay không.
- Chỉ cần chọn đúng khối lớp và tuần dạy tuần tới, tự tay xem bảng giáo án chuẩn Công văn 5512, thử kéo thả 1 sơ đồ đội hình và xuất thử file Word/PowerPoint.
- Thử thu âm chính giọng nói của mình vào một đoạn video thị phạm ngắn để mang lên lớp chiếu cho học sinh tuần tới xem phản ứng hào hứng của các em ra sao!

Nếu thấy hợp, thầy cô đã có ngay một người bạn đồng hành tin cậy suốt năm học — còn nếu muốn góp ý thêm tính năng, đội ngũ phát triển luôn sẵn sàng lắng nghe và nâng cấp cùng thầy cô.

#Pesmartplan "trả lại ngày chủ nhật thảnh thơi"`,
    hashtags: ['#PeSmartPlan20', '#Pesmartplan', '#giaoantudong2018', '#giaoanthongminh', '#thietkebaidaytudong', '#gdtc2018'],
    ctaText: 'Bắt đầu 120 ngày trải nghiệm miễn phí ngay tại:',
  },

  // ===================== 10. DỰ ÁN VÙNG KHÓ & TRUYỀN CẢM HỨNG =====================
  {
    id: 'comm_01_equipment_donation',
    category: 'community_project',
    title: 'Dự án cộng đồng #Pesmartplan: Chung tay tặng thiết bị tập luyện cho các điểm trường vùng khó khăn',
    angle: 'Sứ mệnh nhân văn gắn kết phát triển ứng dụng với sẻ chia cơ sở vật chất vùng khó',
    suggestedMedia: 'Ảnh trẻ em vùng cao vui vẻ chơi bóng / nhảy dây trên sân trường đất nắng ấm kèm biểu trưng dự án cộng đồng PE SmartPlan',
    body: `Xin chào Quý thầy cô!

Bên cạnh mục tiêu giúp thầy cô soạn giảng nhàn hơn và sáng tạo hơn, #PeSmartPlan20 còn ấp ủ một dự án cộng đồng đầy ý nghĩa mà chúng mình rất mong được đồng hành lâu dài cùng Quý thầy cô trên cả nước:

DỰ ÁN "TIẾP SỨC SÂN TẬP — TẶNG THIẾT BỊ TẬP LUYỆN CHO VÙNG KHÓ KHĂN"

Ở nhiều điểm trường vùng cao, vùng sâu, vùng còn nhiều thiếu thốn về cơ sở vật chất, các thầy cô GDTC vẫn ngày ngày tận tụy lên lớp với những quả bóng đã cũ, dây nhảy tự buộc hay vạch sân kẻ bằng cành cây — nhưng ánh mắt hào hứng của học trò thì chưa bao giờ tắt.

Chính từ sự đồng hành và cộng tác của Quý thầy cô cùng #PeSmartPlan20, chúng mình xây dựng quỹ dự án để:
- Trích nguồn lực trao tặng các bộ thiết bị tập luyện thiết thực: bóng đá, bóng chuyền, dây nhảy, chóp nón, cầu đá, gậy tiếp sức, còi tập... gửi trực tiếp tới các trường còn khó khăn về cơ sở vật chất.
- Kết nối các thầy cô trên cả nước cùng đề cử đúng điểm trường, đúng nhu cầu dụng cụ thực tế nhất.

Mỗi lượt trải nghiệm, mỗi sự cộng tác và lan tỏa của Quý thầy cô không chỉ giúp công việc của chính mình nhẹ nhàng hơn, mà còn góp thêm một quả bóng, một sợi dây nhảy mang niềm vui vận động đến với học trò vùng khó!

#Pesmartplan "trả lại ngày chủ nhật thảnh thơi"`,
    hashtags: ['#PeSmartPlan20', '#Pesmartplan', '#giaoanthechat', '#gdtc2018', '#pesmartapp', '#truyencamhungGDTC'],
    ctaText: 'Đồng hành cùng cộng đồng PE SmartPlan tại:',
    firstComment: 'Thầy cô biết điểm trường vùng sâu, vùng xa nào đang thiếu dụng cụ tập luyện GDTC hãy bình luận hoặc nhắn tin giới thiệu để dự án ghi nhận nhé!',
  },
  {
    id: 'comm_02_inspire_photo_video',
    category: 'community_project',
    title: 'Phát động chia sẻ hình ảnh & video truyền cảm hứng: "Thiếu dụng cụ nhưng chưa bao giờ thiếu tâm huyết!"',
    angle: 'Thúc đẩy giáo viên đăng ảnh/video thực tế trong điều kiện thiếu thốn để lan tỏa năng lượng & nhận hỗ trợ',
    suggestedMedia: 'Poster kêu gọi gửi ảnh/video giờ học GDTC mộc mạc, rực rỡ nụ cười học trò ở các sân trường thiếu thốn',
    openingQuestion: 'Thầy cô có tấm ảnh hay đoạn video ngắn nào ghi lại giờ học GDTC thật vui dù sân bãi, dụng cụ ở trường còn nhiều thiếu thốn không ạ?',
    body: `Xin chào Quý thầy cô!

Có những thước phim không cần sân cỏ nhân tạo hiện đại hay nhà thi đấu khang trang vẫn khiến bất kỳ ai xem cũng phải xúc động — đó là hình ảnh thầy cô Giáo dục thể chất tận tâm tổ chức trò chơi cho học trò trên khoảng sân nhỏ còn nắng bụi, với những dụng cụ tự chế giản dị nhưng đầy ắp tiếng cười!

#PeSmartPlan20 phát động góc chia sẻ HÌNH ẢNH & VIDEO TRUYỀN CẢM HỨNG DẠY HỌC GDTC TRONG ĐIỀU KIỆN THIẾU THỐN:
- Mời Quý thầy cô mạnh dạn đăng tải hình ảnh hoặc đoạn video ngắn (15–60 giây) về một tiết học vận động đáng nhớ, một mẹo sáng tạo dụng cụ dạy học tự làm, hay nụ cười rạng rỡ của học trò trường mình.
- Đừng ngại sân trường nhỏ hay thiết bị còn đơn sơ — chính sự sáng tạo và lòng yêu nghề của thầy cô trong hoàn cảnh khó khăn mới là ngọn lửa truyền cảm hứng đẹp nhất cho đồng nghiệp cả nước!
- Những câu chuyện chân thực từ các điểm trường thiếu thốn cũng sẽ được ưu tiên kết nối trong dự án trao tặng thiết bị tập luyện của cộng đồng #Pesmartplan và nhận quà tri ân tài khoản nâng cao.

Hãy cùng đăng ảnh/video hoặc gửi câu chuyện ngay dưới phần bình luận để lan tỏa năng lượng tích cực của nghề giáo GDTC thầy cô nhé!

#Pesmartplan "trả lại ngày chủ nhật thảnh thơi"`,
    hashtags: ['#PeSmartPlan20', '#Pesmartplan', '#giaoanthechat', '#truyencamhungGDTC', '#gdtc2018', '#pesmartapp'],
    ctaText: 'Cùng kết nối cộng đồng & trải nghiệm miễn phí 120 ngày tại:',
    firstComment: 'Thầy cô thả ngay 1 bức ảnh hoặc clip ngắn giờ học đầy năng lượng của lớp mình kèm tên trường/tỉnh ở đây để mọi người cùng thả tim tiếp lửa nhé!',
  },
  {
    id: 'comm_03_nominate_schools',
    category: 'community_project',
    title: 'Kêu gọi đề cử điểm trường vùng khó cần bổ sung dụng cụ tập luyện GDTC',
    angle: 'Bài viết kêu gọi hành động cụ thể, tăng tương tác mạnh và xây dựng niềm tin cộng đồng',
    suggestedMedia: 'Ảnh minh họa các bộ dụng cụ thể chất cơ bản (bóng, dây nhảy, chóp nón, cầu đá, gậy tiếp sức) sẵn sàng gửi tặng',
    openingQuestion: 'Ở địa phương thầy cô công tác, có điểm trường nào học sinh rất ham vận động nhưng đang thiếu bóng, dây nhảy, chóp nón hay dụng cụ tập cơ bản không ạ?',
    body: `Xin chào Quý thầy cô!

Trong hành trình xây dựng #PeSmartPlan20, chúng mình luôn tin rằng công nghệ chỉ thật sự có ý nghĩa khi mang lại giá trị ấm áp ngoài đời thực.

Hôm nay, mình xin mở bài viết này để lắng nghe và ghi nhận đề cử từ chính Quý thầy cô trên khắp mọi miền:
- Trường hoặc điểm trường lẻ nào đang còn thiếu thốn thiết bị tập luyện môn Giáo dục thể chất?
- Các em học sinh ở đó đang cần thiết thực nhất những dụng cụ nào (bóng đá, bóng chuyền, dây nhảy thể dục, cầu đá, chóp nón, gậy chạy tiếp sức...)?
- Thầy cô có thể đính kèm thêm 1–2 hình ảnh hoặc đoạn video ngắn ghi lại sân tập và giờ học của các em để lan tỏa câu chuyện tới cộng đồng.

Mọi đề cử chân thực sẽ được tổng hợp vào danh sách Dự án tặng thiết bị tập luyện cho vùng khó khăn của cộng đồng #Pesmartplan để từng bước trao gửi đúng nơi, đúng nhu cầu nhất.

Rất mong Quý thầy cô chia sẻ bài viết này để thông tin đến được với những ngôi trường thực sự cần tiếp sức!

#Pesmartplan "trả lại ngày chủ nhật thảnh thơi"`,
    hashtags: ['#PeSmartPlan20', '#Pesmartplan', '#giaoanthechat', '#truyencamhungGDTC', '#gdtc2018'],
    ctaText: 'Tìm hiểu thêm về ứng dụng & hành trình cộng đồng tại:',
  },
  {
    id: 'comm_04_creative_with_less',
    category: 'community_project',
    title: 'Câu hỏi gợi mở: Khi cơ sở vật chất còn thiếu thốn, sáng kiến nào của thầy cô khiến học trò vẫn mê giờ Thể dục?',
    angle: 'Tôn vinh trí tuệ và sự sáng tạo của giáo viên GDTC vùng khó, kéo bình luận chia sẻ kinh nghiệm quý',
    suggestedMedia: 'Ảnh đồ dùng dạy học tự làm sáng tạo trên sân trường (chai nước làm chóp nón, vạch phấn tự kẻ, trò chơi dân gian)',
    openingQuestion: 'Khi sân bãi còn chật hoặc thiếu dụng cụ tập luyện, thầy cô đã sáng tạo cách tổ chức hay làm đồ dùng dạy học nào khiến học trò vẫn hào hứng hết mình?',
    body: `Xin chào Quý thầy cô!

Dạy Giáo dục thể chất ở nơi có đủ sân bãi, đủ bóng, đủ xà đệm đã cần nhiều tâm huyết — dạy ở những nơi cơ sở vật chất còn thiếu thốn lại càng đòi hỏi sự sáng tạo phi thường của người thầy.

Có thầy cô tận dụng chai nhựa làm cọc tiêu chạy zíc zắc, có thầy cô vẽ phấn tổ chức trò chơi dân gian cực kỳ sôi động, có thầy cô dùng điện thoại hoặc máy chiếu mở video thị phạm giúp học trò hiểu nhanh động tác ngay cả khi trời mưa không có nhà đa năng...

Hôm nay, #Pesmartplan rất muốn mở một "góc chia sẻ sáng kiến sân tập":
- Thầy cô hãy kể lại một sáng kiến dạy học hoặc đăng 1 tấm ảnh/video giờ học đáng nhớ trong điều kiện còn nhiều thiếu thốn ở trường mình nhé!
- Mỗi chia sẻ của thầy cô vừa giúp hàng trăm đồng nghiệp vùng khó khác có thêm ý tưởng hay, vừa góp phần lan tỏa tình yêu nghề Giáo dục thể chất đến với xã hội.

Và đừng quên, về phần hồ sơ giáo án, sơ đồ, học liệu số — hãy để #PeSmartPlan20 (miễn phí trải nghiệm 120 ngày) gánh bớt để thầy cô có thêm thời gian chăm chút cho học trò!

#Pesmartplan "trả lại ngày chủ nhật thảnh thơi"`,
    hashtags: ['#PeSmartPlan20', '#Pesmartplan', '#giaoanthechat', '#truyencamhungGDTC', '#giaoanthongminh', '#gdtc2018'],
    ctaText: 'Đăng ký miễn phí 120 ngày trải nghiệm bộ công cụ sáng tạo tại:',
    firstComment: 'Mình rất mong được đọc những sáng kiến "tự chế dụng cụ" cực đỉnh của Quý thầy cô ở phần bình luận ạ!',
  },

  // ===================== 11. PHÂN TÍCH SẮC SẢO VỀ AI & CHUYỂN ĐỔI SỐ (KÈM ẢNH MINH HỌA) =====================
  {
    id: 'ai_01_world_changing_replacement',
    category: 'ai_digital_analysis',
    title: 'AI đang thay đổi toàn bộ thế giới & thay thế nhiều ngành nghề — Vị thế của người giáo viên nằm ở đâu?',
    angle: 'Phân tích sắc sảo làn sóng AI toàn cầu: AI không thay thế người thầy, nhưng người biết dùng AI sẽ bỏ xa người đứng ngoài cuộc',
    suggestedMedia: 'Ảnh minh họa sẵn có bên trên: Giáo viên GDTC làm chủ thiết bị số giữa sân tập năng động cùng học trò',
    illustrationUrl: imgAiTransformWorld,
    illustrationCaption: 'Người thầy giữ trọn trái tim sư phạm trên sân tập, còn công nghệ AI đóng vai trò cánh tay đắc lực.',
    openingQuestion: 'Khi AI đã có thể viết báo cáo, thiết kế đồ họa, dựng video chỉ trong vài giây, điều gì khiến vai trò của người giáo viên vẫn không thể thay thế?',
    body: `Xin chào Quý thầy cô!

Chưa bao giờ thế giới thay đổi chóng mặt như hai năm trở lại đây. Công nghệ AI không còn là câu chuyện viễn tưởng trên báo đài nữa — nó đang trực tiếp tái định hình hầu hết mọi lĩnh vực: từ kế toán, biên tập, thiết kế, lập trình cho đến phân tích dữ liệu. Những công việc lặp đi lặp lại theo khuôn mẫu cũ đang dần bị tự động hóa với tốc độ đáng kinh ngạc.

Vậy trong giáo dục — đặc biệt là môn Giáo dục thể chất — AI có thay thế được con người không?

Câu trả lời là KHÔNG, nhưng có một thực tế rất sắc lạnh mà mỗi chúng ta cần thẳng thắn đối diện:
- AI không thể thay thế tiếng còi giòn giã trên sân trường, ánh mắt khích lệ học trò rụt rè hay bàn tay sửa tư thế kịp thời để đảm bảo an toàn cho các em.
- Thế nhưng, một giáo viên biết làm chủ công nghệ AI sẽ hoàn thành giáo án, kế hoạch dạy học, sơ đồ đội hình và video học liệu nhanh gấp 5–10 lần, sáng tạo hơn và bài bản hơn rất nhiều so với cách làm thủ công truyền thống.
- Nói cách khác: AI không thay thế giáo viên — nhưng giáo viên biết ứng dụng công nghệ sẽ nhanh chóng dẫn đầu, còn sự trì trệ sẽ khiến người đứng ngoài cuộc ngày càng kiệt sức.

Đó là lý do #PeSmartPlan20 ra đời: để công nghệ đảm nhận toàn bộ phần kỹ thuật tốn thời gian (khởi tạo giáo án chuẩn Công văn 5512 trong 15 phút, vẽ sơ đồ đội hình, quét ảnh 2K–4K, dựng video học liệu có giọng thật của thầy cô), còn Quý thầy cô giữ trọn vai trò truyền cảm hứng cho học trò!

#Pesmartplan "trả lại ngày chủ nhật thảnh thơi"`,
    hashtags: ['#PeSmartPlan20', '#Pesmartplan', '#chuyendoisogiaoduc', '#AItronggiaoduc', '#giaoanthongminh', '#gdtc2018', '#pesmartapp'],
    ctaText: 'Chủ động làm chủ công nghệ với 120 ngày trải nghiệm miễn phí tại:',
    firstComment: 'Theo Quý thầy cô, phần việc nào trong nghề giáo nên giao cho AI hỗ trợ ngay, và phần việc nào mãi mãi phải thuộc về trái tim người thầy?',
  },
  {
    id: 'ai_02_two_generations_gap',
    category: 'ai_digital_analysis',
    title: 'Hai thế hệ giáo viên trong kỷ nguyên số: Thầy cô lớn tuổi ngại đổi mới — Giáo viên trẻ nhanh công nghệ nhưng thiếu kinh nghiệm',
    angle: 'Phân tích tâm lý sâu sắc hai thế hệ nhà giáo & cách công cụ chuyên biệt hóa giải khoảng cách này',
    suggestedMedia: 'Ảnh minh họa sẵn có bên trên: Thầy giáo giàu kinh nghiệm cùng cô giáo trẻ trao đổi chuyên môn bên laptop',
    illustrationUrl: imgTwoGenerationsTeachers,
    illustrationCaption: 'Khi kinh nghiệm sư phạm dày dặn gặp gỡ công cụ số tinh gọn, cả hai thế hệ giáo viên đều bứt phá.',
    openingQuestion: 'Ở tổ chuyên môn của thầy cô hiện nay, sự kết hợp giữa kinh nghiệm của thầy cô lâu năm và sự nhạy bén công nghệ của thầy cô trẻ đang diễn ra như thế nào ạ?',
    body: `Xin chào Quý thầy cô!

Quan sát thực tế ở nhiều nhà trường hiện nay, có một bức tranh hai chiều rất đáng suy ngẫm trong tiến trình chuyển đổi số:

1. Với một bộ phận thầy cô lớn tuổi, nhiều năm đứng lớp:
Thầy cô sở hữu "kho báu" vô giá về kinh nghiệm sư phạm, cách quản lý lớp học trên sân bãi và thấu hiểu tâm lý từng lứa tuổi học trò. Thế nhưng, không ít thầy cô lại mang tâm lý chậm thay đổi, e ngại phần mềm mới vì sợ thao tác rắc rối, sợ bấm nhầm mất hết dữ liệu, nên vẫn chấp nhận cặm cụi gõ tay và căn chỉnh từng bảng biểu suốt nhiều giờ.

2. Với nhiều giáo viên trẻ mới ra trường:
Các bạn trẻ thích ứng công nghệ rất nhanh, sử dụng máy tính, điện thoại và mạng xã hội thành thạo. Tuy nhiên, khi bắt tay vào xây dựng kế hoạch dạy học chuẩn Công văn 5512, phân bổ định lượng vận động phù hợp thể lực từng khối lớp hay tổ chức đội hình khoa học lại dễ lúng túng vì chưa tích lũy đủ kinh nghiệm thực chiến.

Một ứng dụng giáo dục tốt không được phép bỏ rơi thế hệ nào! #PeSmartPlan20 được thiết kế như một chiếc cầu nối cho cả hai thế hệ:
- Với thầy cô lớn tuổi: Thao tác cực kỳ đơn giản, chỉ cần chọn tuần là có ngay bộ giáo án chuẩn, tự động sao lưu, chạy offline ổn định — không còn nỗi lo mất bài hay phức tạp.
- Với giáo viên trẻ: Tích hợp sẵn nền tảng chuẩn Công văn 5512, đồng bộ SGK – SGV 3 cấp học, kho sơ đồ đội hình và công cụ làm video học liệu — giúp rút ngắn hàng năm trời tự mò mẫm để tự tin sáng tạo ngay trên sân tập.

#Pesmartplan "trả lại ngày chủ nhật thảnh thơi"`,
    hashtags: ['#PeSmartPlan20', '#Pesmartplan', '#chuyendoisogiaoduc', '#giaoanthechat', '#giaoanthongminh', '#gdtc2018', '#pesmartapp'],
    ctaText: 'Trải nghiệm giao diện thân thiện cho mọi thế hệ thầy cô (miễn phí 120 ngày) tại:',
    firstComment: 'Thầy cô thấy điều gì khiến các đồng nghiệp lớn tuổi dễ mở lòng nhất khi tiếp cận một phần mềm hỗ trợ giảng dạy mới?',
  },
  {
    id: 'ai_03_speed_admin_and_plans',
    category: 'ai_digital_analysis',
    title: 'Áp lực đa nhiệm của giáo viên hiện đại: Văn bản hành chính, kế hoạch công tác, kế hoạch dạy học & sản phẩm số đòi hỏi tốc độ',
    angle: 'Phân tích thực tế khối lượng công việc tăng gấp nhiều lần — giải pháp chuẩn hóa quy trình làm việc tốc độ cao',
    suggestedMedia: 'Ảnh minh họa sẵn có bên trên: Bàn làm việc chuyển hóa từ chồng hồ sơ dày cộp sang không gian số gọn nhẹ',
    illustrationUrl: imgSmartWorkflowPlans,
    illustrationCaption: 'Từ chồng giấy tờ chất cao đến quy trình số hóa tinh gọn — giải phóng thời gian cho chuyên môn và cuộc sống.',
    openingQuestion: 'Ngoài giờ trực tiếp đứng lớp, đầu việc nào (kế hoạch dạy học, hồ sơ hành chính, kế hoạch công tác, làm slide/video...) đang chiếm nhiều thời gian của thầy cô nhất mỗi tuần?',
    body: `Xin chào Quý thầy cô!

Nghề giáo hôm nay đã khác xa 10 năm trước. Ngoài thời gian trực tiếp giảng dạy trên sân, mỗi thầy cô phải gánh vác cùng lúc rất nhiều đầu việc đòi hỏi vừa nhanh chóng, vừa chỉn chu, vừa đáp ứng đúng yêu cầu chuyên môn lẫn nhu cầu cá nhân:
- Xây dựng kế hoạch dạy học hằng tuần cho nhiều khối lớp bám sát Công văn 5512.
- Hoàn thiện văn bản hành chính, kế hoạch công tác tổ chuyên môn, sổ sách và báo cáo tiến độ.
- Thiết kế các sản phẩm học liệu trực quan: sơ đồ sân bãi, hình ảnh minh họa động tác sắc nét, bài trình chiếu PowerPoint và video hướng dẫn cho tiết dạy thao giảng, dự giờ.

Nếu tất cả những việc đó vẫn xử lý bằng cách gõ tay rời rạc, chắp vá từ file Word cũ năm này sang năm khác, thì dù thầy cô có chăm chỉ đến đâu cũng rất dễ rơi vào vòng xoáy quá tải, thiếu ngủ và không còn thời gian chăm sóc sức khỏe hay gia đình.

Người làm việc thông minh trong thời đại số không cố làm nhanh hơn bằng cách thức khuya hơn — mà chọn đúng hệ thống tự động hóa để rút gọn 80% khâu lặp lại!
Với #PeSmartPlan20:
- Khởi tạo trọn bộ kế hoạch bài dạy 3 cấp học chuẩn 5512 trong 15 phút, toàn quyền chỉnh sửa bảng biểu theo thực tế nhà trường.
- Thiết kế ngay sơ đồ đội hình chuyên nghiệp, quét ảnh 2K–4K, tạo video học liệu và xuất PowerPoint đồng bộ Google Drive chỉ trong một nền tảng duy nhất.

#Pesmartplan "trả lại ngày chủ nhật thảnh thơi"`,
    hashtags: ['#PeSmartPlan20', '#Pesmartplan', '#kehoachdayhoc', '#chuyendoisogiaoduc', '#giaoantudong2018', '#thietkebaidaytudong', '#gdtc2018'],
    ctaText: 'Rút gọn hàng giờ hồ sơ xuống còn 15 phút với 120 ngày dùng thử miễn phí tại:',
  },
  {
    id: 'ai_04_social_media_paradox',
    category: 'ai_digital_analysis',
    title: 'Nghịch lý đáng suy ngẫm: Dành hàng giờ lướt mạng xã hội thiếu tư duy, nhưng lại ngại dành 15 phút đổi mới cách dạy học!',
    angle: 'Góc nhìn sắc sảo, thẳng thắn nhưng đầy thiện chí — thức tỉnh thói quen sử dụng thời gian số của người làm nghề',
    suggestedMedia: 'Ảnh minh họa sẵn có bên trên: Sự đối lập giữa việc lướt điện thoại thụ động và chủ động sáng tạo bài giảng số',
    illustrationUrl: imgSocialMediaVsGrowth,
    illustrationCaption: 'Cùng là thời gian trước màn hình: một bên để thời gian trôi vô định, một bên biến công nghệ thành đòn bẩy nghề nghiệp.',
    openingQuestion: 'Thầy cô có bao giờ giật mình khi kiểm tra mục "Thời gian sử dụng màn hình" trên điện thoại và thấy mình đã lướt mạng xã hội hàng giờ mỗi ngày chưa ạ?',
    body: `Xin chào Quý thầy cô!

Hôm nay xin phép chia sẻ một góc nhìn hơi thẳng thắn một chút, nhưng có lẽ rất nhiều người trong chúng ta sẽ thấy thấp thoáng bóng dáng mình trong đó.

Một nghịch lý rất phổ biến trong thời đại hiện nay là:
- Nhiều người sẵn sàng dành 2 đến 3 tiếng mỗi tối để lướt hết video ngắn này sang bài đăng giải trí khác trên mạng xã hội — tiếp nhận hàng trăm thông tin vụn vặt, thiếu chiều sâu tư duy, để rồi khuya muộn lại mệt mỏi, trống rỗng và than "không có thời gian".
- Thế nhưng, khi được gợi ý dành ra đúng 15 phút để làm quen một công cụ công nghệ mới phục vụ trực tiếp cho công việc giảng dạy, nâng cao tay nghề và tiết kiệm hàng trăm giờ lao động mỗi năm, không ít thầy cô lại chần chừ: "Thôi khó lắm", "Mình không rành máy tính đâu", "Cứ làm cách cũ cho lành"!

Công nghệ không có lỗi — sự khác biệt nằm ở việc ta đang để công nghệ dẫn dắt mình một cách thụ động, hay ta đang chủ động biến công nghệ thành trợ thủ đắc lực cho sự nghiệp của mình!

Chỉ cần đổi 15 phút lướt mạng vô định tối nay sang trải nghiệm #PeSmartPlan20 (đang mở miễn phí đăng ký trải nghiệm 120 ngày), thầy cô sẽ thấy mình hoàn toàn có thể làm chủ giáo án tự động, vẽ sơ đồ đội hình đẹp mắt và tự tay dựng những video bài giảng đầy tự hào mang chính giọng nói của mình.

Đừng để sự quen thuộc của thói quen cũ giữ chân mình lại phía sau thời đại, Quý thầy cô nhé!

#Pesmartplan "trả lại ngày chủ nhật thảnh thơi"`,
    hashtags: ['#PeSmartPlan20', '#Pesmartplan', '#tuduyso', '#chuyendoisogiaoduc', '#giaoanthongminh', '#gdtc2018', '#pesmartapp'],
    ctaText: 'Đổi 15 phút hôm nay để làm chủ công nghệ dạy học (miễn phí 120 ngày) tại:',
    firstComment: 'Một thay đổi nhỏ trong thói quen dùng điện thoại, máy tính mỗi tối có thể tạo ra bước ngoặt rất lớn cho cả năm học. Thầy cô nghĩ sao về góc nhìn này ạ?',
  },
  {
    id: 'ai_05_mindset_invest_tools',
    category: 'ai_digital_analysis',
    title: 'Ngại đầu tư công cụ hữu ích — cái giá vô hình của tư duy "tiết kiệm sai chỗ" trong thời đại chuyển đổi số',
    angle: 'Phân tích sắc bén tâm lý ngại chi phí cho công cụ tốt nhưng lại mất gấp nhiều lần về thời gian, sức khỏe & chất lượng bài dạy',
    suggestedMedia: 'Ảnh minh họa sẵn có bên trên: Cây cầu số nối từ đảo hồ sơ giấy cũ kỹ sang ngôi trường thể chất hiện đại',
    illustrationUrl: imgInvestInTools,
    illustrationCaption: 'Đầu tư đúng công cụ không phải là chi phí mất đi — mà là cây cầu đưa người thầy sang một chuẩn mực nghề nghiệp mới.',
    openingQuestion: 'Giữa việc bỏ tiền mua những tập giáo án mẫu rập khuôn giá ~1 triệu đồng và việc đầu tư tìm một bộ công cụ giúp mình tự do sáng tạo, thầy cô đánh giá lựa chọn nào bền vững hơn?',
    body: `Xin chào Quý thầy cô!

Có một rào cản tâm lý rất phổ biến khiến quá trình ứng dụng công nghệ trong giáo dục diễn ra chậm hơn kỳ vọng: nhiều thầy cô ngại đầu tư chi phí và công sức để tìm kiếm những công cụ thực sự hữu ích cho nghề nghiệp của mình.

Chúng ta thường sẵn sàng chi tiền cho những thứ tiêu hao nhanh ngoài cuộc sống, hoặc mua vội những tập giáo án Word mẫu đơn điệu giá gần 1 triệu đồng chỉ để đối phó trước mắt — nhưng lại đắn đo rất lâu trước một công cụ chuyên sâu giúp nâng cấp năng lực bản thân lâu dài.

Hãy thử nhìn vào "cái giá vô hình" khi từ chối công cụ tốt:
- Mất hàng trăm giờ mỗi năm ngồi sửa tay bảng biểu, tìm ảnh mờ trên mạng, cắt ghép thủ công.
- Đánh đổi sức khỏe, giấc ngủ và những ngày Chủ nhật trọn vẹn bên gia đình.
- Giờ dạy dễ rơi vào lối mòn nhàm chán, thiếu tư liệu trực quan, khó tạo hứng thú cho thế hệ học sinh lớn lên cùng màn hình số.
- Chậm nhịp so với xu hướng chuyển đổi số mạnh mẽ đang diễn ra tại các trường học trên cả nước.

Hiểu rất rõ nỗi băn khoăn ban đầu đó của Quý thầy cô, #PeSmartPlan20 không yêu cầu thầy cô phải đặt niềm tin mù quáng:
- Tặng ngay 120 ngày đăng ký trải nghiệm miễn phí trọn vẹn để thầy cô dùng thực tế trên chính giáo án trường mình.
- Trao trọn bộ công cụ sáng tạo (giáo án chuẩn 5512, sơ đồ đội hình, ảnh 2K–4K, video giọng thật GV, PowerPoint, Google Drive, chạy offline) thay vì bán những trang chữ rập khuôn.

Đầu tư cho công cụ đúng chính là khoản đầu tư khôn ngoan nhất cho thời gian, sức khỏe và giá trị của người thầy!

#Pesmartplan "trả lại ngày chủ nhật thảnh thơi"`,
    hashtags: ['#PeSmartPlan20', '#Pesmartplan', '#dautucongcu', '#chuyendoisogiaoduc', '#giaoanthongminh', '#ungdungsoangiaoan', '#gdtc2018'],
    ctaText: 'Trải nghiệm không rủi ro suốt 120 ngày miễn phí tại:',
  },
  {
    id: 'ai_06_real_digital_transformation',
    category: 'ai_digital_analysis',
    title: 'Chuyển đổi số giáo dục: Đừng để dừng ở khẩu hiệu — hãy đo bằng chất lượng từng giờ lên lớp!',
    angle: 'Bài bình luận tầm nhìn nâng tầm chất lượng giáo dục nhờ chuyển đổi số thực chất trong bộ môn GDTC',
    suggestedMedia: 'Ảnh minh họa sẵn có bên trên: Giờ học GDTC hiện đại kết hợp màn hình trình chiếu sơ đồ đội hình trực quan trên sân tập',
    illustrationUrl: imgDigitalTransformationEdu,
    illustrationCaption: 'Chuyển đổi số thực chất là khi công nghệ giúp học trò hiểu nhanh hơn, hào hứng vận động hơn và người thầy nhẹ gánh hơn.',
    openingQuestion: 'Theo Quý thầy cô, dấu hiệu rõ ràng nhất cho thấy việc chuyển đổi số ở một nhà trường đang đi vào thực chất chứ không chỉ là hình thức là gì ạ?',
    body: `Xin chào Quý thầy cô!

"Chuyển đổi số trong giáo dục" là cụm từ được nhắc đến rất nhiều trong mọi hội nghị, chuyên đề và kế hoạch năm học. Nhưng nếu thẳng thắn nhìn lại, chuyển đổi số sẽ mãi chỉ là khẩu hiệu nếu nó chỉ dừng ở việc đổi từ nộp giấy sang nộp file PDF, hay chụp vài tấm ảnh minh họa cho đẹp báo cáo.

Chuyển đổi số thực chất phải tạo ra sự thay đổi đo đếm được trên hai thước đo cốt lõi của chất lượng giáo dục:

Thứ nhất — Giải phóng sức lao động trí óc cho người thầy:
Giáo viên không còn bị chôn vùi trong văn bản hành chính, kế hoạch dạy học lặp đi lặp lại hay chỉnh sửa định dạng thủ công. Công cụ số chuẩn hóa phần nền tảng trong vài phút để thầy cô dồn toàn bộ tư duy cho việc thiết kế hoạt động dạy học sáng tạo và quan tâm sát sao từng học sinh.

Thứ hai — Nâng tầm trải nghiệm học tập của học sinh:
Trong môn Giáo dục thể chất, thay vì chỉ nghe mô tả bằng lời khó hình dung, các em được quan sát sơ đồ đội hình trực quan, hình ảnh động tác chuẩn xác 2K–4K và xem video thị phạm mang chính giọng nói thân quen của thầy cô mình trước khi bước vào thực hành. Học trò hiểu nhanh hơn, tập đúng kỹ thuật hơn, an toàn hơn và hào hứng hơn gấp nhiều lần!

Khi mỗi thầy cô mạnh dạn thay đổi từ chính chiếc laptop và bài giảng hằng tuần của mình cùng #PeSmartPlan20, chất lượng giáo dục sẽ chuyển mình một cách bền vững và đầy tự hào.

#Pesmartplan "trả lại ngày chủ nhật thảnh thơi"`,
    hashtags: ['#PeSmartPlan20', '#Pesmartplan', '#chuyendoisogiaoduc', '#nangtamgiaoduc', '#giaoanthechat', '#videohoclieu', '#gdtc2018', '#pesmartapp'],
    ctaText: 'Cùng kiến tạo giờ học GDTC hiện đại — đăng ký miễn phí 120 ngày tại:',
    firstComment: 'Mỗi giờ học trực quan, tràn đầy năng lượng chính là minh chứng đẹp nhất cho chuyển đổi số giáo dục. Thầy cô hãy chia sẻ trải nghiệm ứng dụng công nghệ trong giờ dạy của mình nhé!',
  },

  // ===================== 12. TÂM HUYẾT TÁC GIẢ & GIÁ TRỊ CỐT LÕI (KÈM ẢNH MINH HỌA) =====================
  {
    id: 'story_01_thousand_iterations',
    category: 'founder_story_value',
    title: 'Đằng sau 15 phút thảnh thơi của thầy cô là hàng ngàn lần chỉnh sửa thầm lặng của tác giả PE SmartPlan',
    angle: 'Câu chuyện chân thực về tâm huyết, công sức bền bỉ tạo nên ứng dụng — tạo niềm tin và sự đồng cảm sâu sắc',
    suggestedMedia: 'Ảnh minh họa sẵn có bên trên: Tác giả miệt mài bên bàn làm việc đêm khuya cùng bản vẽ sơ đồ sân tập và laptop',
    illustrationUrl: imgFounderDedicationDesk,
    illustrationCaption: 'Không phải vài ngày làm cho có — mỗi tính năng gọn gàng trên PE SmartPlan là kết tinh của hàng ngàn lần thử và sửa.',
    openingQuestion: 'Có bao giờ thầy cô tò mò đằng sau một cú bấm chuột xuất xong bộ giáo án chuẩn 5512 là bao nhiêu đêm thức trắng và hàng ngàn lần chỉnh sửa không ạ?',
    body: `Xin chào Quý thầy cô!

Nhiều người nhìn vào #PeSmartPlan20 và ngạc nhiên: "Sao thao tác đơn giản thế, chỉ chọn tuần là ra đủ giáo án, sơ đồ, ảnh 2K–4K và cả video học liệu?"

Ít ai biết rằng, để làm ra được sự "đơn giản trong 15 phút" cho Quý thầy cô hôm nay, ứng dụng này hoàn toàn không phải sản phẩm làm vội trong vài ngày! Đằng sau mỗi nút bấm là một hành trình dài với hàng trăm đêm miệt mài và hàng ngàn lần chỉnh sửa, đập đi xây lại từng chi tiết nhỏ nhất:
- Chỉnh từng cột, từng dòng bảng biểu để khi xuất sang Word giữ chuẩn Công văn 5512, không bị nhảy trang hay vỡ khung.
- Thử đi thử lại hàng trăm lần tỷ lệ sân bãi, vị trí vạch chuẩn bị – vạch xuất phát, khoảng cách cự ly trong sơ đồ đội hình và video học liệu để bám đúng tinh thần Sách giáo viên.
- Lắng nghe từng góp ý chân thành của đồng nghiệp để bổ sung chế độ chạy offline mượt mà, tự động sao lưu dữ liệu và tính năng thu âm chính giọng nói của thầy cô đưa vào video thị phạm.

Giải pháp mà tác giả muốn gửi trọn tới Quý thầy cô rất giản dị: những gì khó nhất, phức tạp nhất, lặp đi lặp lại nhất — hãy để tác giả và công nghệ gánh hết. Còn Quý thầy cô chỉ cần 15 phút chọn lọc, sáng tạo theo học sinh trường mình và giữ trọn ngọn lửa nhiệt huyết mỗi giờ lên lớp!

#Pesmartplan "trả lại ngày chủ nhật thảnh thơi"`,
    hashtags: ['#PeSmartPlan20', '#Pesmartplan', '#tamhuyetnghegiao', '#giaoanthechat', '#giaoanthongminh', '#gdtc2018', '#pesmartapp'],
    ctaText: 'Trải nghiệm trọn vẹn thành quả tâm huyết này (miễn phí 120 ngày) tại:',
    firstComment: 'Mỗi góp ý thực tế của Quý thầy cô đều là động lực để PE SmartPlan tiếp tục hoàn thiện tốt hơn từng ngày. Thầy cô muốn ứng dụng nâng cấp thêm tính năng nào nữa cứ bình luận nhé!',
  },
  {
    id: 'story_02_sunday_coffee_recharge',
    category: 'founder_story_value',
    title: 'Giá trị lớn nhất của PE SmartPlan là ly cà phê sáng Chủ nhật thảnh thơi để thầy cô tái tạo năng lượng cho tuần mới',
    angle: 'Chạm đúng cảm xúc sâu kín của giáo viên sau một tuần nắng gió trên sân tập — đưa giải pháp lấy lại cuối tuần',
    suggestedMedia: 'Ảnh minh họa sẵn có bên trên: Giáo viên thư thái thưởng thức ly cà phê sáng Chủ nhật dưới tán cây xanh nắng ấm',
    illustrationUrl: imgSundayCoffeePeace,
    illustrationCaption: 'Sáng Chủ nhật xứng đáng dành cho ly cà phê thơm và khoảng nghỉ tái tạo năng lượng — không phải những giờ gõ Word mệt nhoài.',
    openingQuestion: 'Đã bao lâu rồi Quý thầy cô chưa có một sáng Chủ nhật thật sự thảnh thơi ngồi nhâm nhi ly cà phê mà không phải thấp thỏm nghĩ đến bộ giáo án tuần tới?',
    body: `Xin chào Quý thầy cô!

Cả tuần đứng sân dưới nắng gió, hô khẩu lệnh khàn cả giọng, thị phạm từng động tác và trông chừng an toàn cho hàng trăm học sinh — nghề Giáo dục thể chất tiêu hao sức lực nhiều hơn bất kỳ ai ngoài ngành có thể hình dung.

Thế nhưng, ngày Chủ nhật đáng lẽ phải là lúc thầy cô được nghỉ ngơi, uống một ly cà phê sáng trong nắng sớm, đọc vài trang sách hay tập một buổi thể thao nhẹ để tái tạo năng lượng cho tuần dạy mới — thì nhiều thầy cô lại phải giam mình trước màn hình máy tính từ sáng đến chiều chỉ để cặm cụi gõ và chỉnh sửa giáo án!

Đó chính là lý do slogan #Pesmartplan "trả lại ngày chủ nhật thảnh thơi" ra đời — không phải một câu khẩu hiệu cho hay, mà là GIÁ TRỊ LỚN NHẤT tác giả hướng tới:
- Giải pháp rõ ràng cho cuối tuần của thầy cô: Chỉ cần 15 phút chọn tuần và khối lớp trên #PeSmartPlan20, hệ thống tự động hoàn thiện bộ giáo án chuẩn Công văn 5512, chèn sẵn sơ đồ đội hình và hình ảnh 2K–4K.
- Thầy cô rà soát nhanh, điều chỉnh vài ý sáng tạo riêng cho lớp mình, xuất file Word/PPT đồng bộ Google Drive rồi gập máy lại.
- Phần còn lại của ngày Chủ nhật thuộc trọn về thầy cô! Khi người thầy được nghỉ ngơi và nạp đầy năng lượng, chính các em học sinh sẽ là người được hưởng lợi nhiều nhất trong từng giờ học tuần mới.

#Pesmartplan "trả lại ngày chủ nhật thảnh thơi"`,
    hashtags: ['#PeSmartPlan20', '#Pesmartplan', '#chunhatthanhthoi', '#giaoanthechat', '#giaoantudong2018', '#gdtc2018', '#pesmartapp'],
    ctaText: 'Lấy lại sáng Chủ nhật thảnh thơi ngay tuần này (miễn phí trải nghiệm 120 ngày) tại:',
    firstComment: 'Chủ nhật tuần này thầy cô dự định dành thời gian cho việc gì khi không còn phải thức khuya soạn giáo án nữa ạ?',
  },
  {
    id: 'story_03_family_time_restored',
    category: 'founder_story_value',
    title: 'Công nghệ thực sự có ý nghĩa khi trả lại cho thầy cô những buổi tối ấm áp bên gia đình',
    angle: 'Giá trị nhân văn gia đình — giải pháp chấm dứt cảnh tối về vẫn cặm cụi chỉnh sửa giáo án bên bàn máy tính',
    suggestedMedia: 'Ảnh minh họa sẵn có bên trên: Gia đình thầy giáo quây quần đọc sách, cười nói ấm áp bên mâm trái cây buổi tối',
    illustrationUrl: imgTeacherFamilyEvening,
    illustrationCaption: 'Chiếc laptop được gập gọn trên kệ — để buổi tối thuộc trọn về tiếng cười của vợ chồng và con trẻ.',
    openingQuestion: 'Có bao nhiêu buổi tối thầy cô muốn ngồi chơi cùng con, trò chuyện cùng gia đình nhưng đành hẹn "để bố/mẹ sửa nốt cái giáo án đã"?',
    body: `Xin chào Quý thầy cô!

Một hình ảnh rất quen thuộc trong nhiều gia đình có bố hoặc mẹ làm giáo viên: cơm tối vừa xong, các con háo hức rủ bố mẹ đọc truyện hay chơi cùng, nhưng người thầy lại đành quay về bàn làm việc, dán mắt vào màn hình máy tính để sửa từng bảng biểu giáo án, cắt ghép ảnh minh họa đến tận khuya.

Con cái lớn lên từng ngày, cha mẹ mỗi năm thêm tuổi — những buổi tối quây quần bên gia đình là thứ một khi trôi qua sẽ không bao giờ mua lại được!

Tác giả xây dựng #PeSmartPlan20 với một niềm tin rất nhân văn: công nghệ không phải để con người làm việc nhiều hơn, mà để con người sống trọn vẹn hơn với những người thân yêu của mình.
Giải pháp thực tế để thầy cô không phải mang việc về nhà mỗi tối:
- Tận dụng ngay 15 phút trống tiết ở trường (ứng dụng chạy offline cực mượt, không cần Wi-Fi, tự động sao lưu) để khởi tạo và tinh chỉnh xong giáo án cả tuần.
- Kho sơ đồ đội hình, ảnh sắc nét 2K–4K và học liệu video được quản lý gọn gàng, cần là chèn ngay, không tốn hàng giờ lục tìm trên mạng.
- Khi bước chân về đến cửa nhà, công việc giáo án đã hoàn tất chỉn chu — để buổi tối chỉ còn tiếng cười đầm ấm bên mâm cơm và vòng tay gia đình!

#Pesmartplan "trả lại ngày chủ nhật thảnh thơi"`,
    hashtags: ['#PeSmartPlan20', '#Pesmartplan', '#giadinh', '#giaoanthechat', '#giaoanthongminh', '#ungdungsoangiaoan', '#gdtc2018'],
    ctaText: 'Để công nghệ gánh bớt việc sổ sách — trải nghiệm miễn phí 120 ngày tại:',
    firstComment: 'Gửi lời chúc tới Quý thầy cô luôn có thật nhiều buổi tối bình yên, trọn vẹn bên gia đình sau mỗi ngày cống hiến hết mình trên sân tập!',
  },
  {
    id: 'story_04_cost_per_lesson_analysis',
    category: 'founder_story_value',
    title: 'Bài toán chi phí cho 1 giáo án tự làm hoàn chỉnh: Tự thuê rời rạc nhiều công cụ AI vs. Tích hợp trọn gói trên PE SmartPlan',
    angle: 'Phân tích định lượng sắc sảo chi phí thực tế cho 1 giáo án tự làm (tiền thuê AI + ảnh + video + công sức) và giải pháp tất cả-trong-một',
    suggestedMedia: 'Ảnh minh họa sẵn có bên trên: 5 mô-đun công nghệ (soạn thảo, ảnh 4K, video, thu âm, sơ đồ) hội tụ vào 1 nền tảng duy nhất',
    illustrationUrl: imgAllInOneTechHub,
    illustrationCaption: 'Thay vì trả phí và xoay xở giữa 4–5 công cụ AI rời rạc, mọi công nghệ mạnh mẽ nhất được hợp nhất trên một nền tảng duy nhất.',
    openingQuestion: 'Thầy cô đã bao giờ thử tính chi phí thật sự (cả tiền thuê các phần mềm AI lẫn số giờ công sức) để tự làm trọn vẹn 1 giáo án hiện đại kèm ảnh 4K, sơ đồ và video thị phạm chưa ạ?',
    body: `Xin chào Quý thầy cô!

Để làm ra một bộ giáo án chất lượng cao theo chuẩn mới hiện nay không còn chỉ là đánh vài trang chữ Word. Nếu thầy cô tự mày mò làm thủ công kết hợp thuê các công cụ AI rời rạc trên thị trường, hãy thử bóc tách bài toán chi phí cho từng tuần dạy:
- Công cụ AI viết và chỉnh sửa nội dung giáo án: ~500.000đ/tháng (nhưng vẫn phải viết câu lệnh nhắc cấu trúc 5512 và chỉnh lại định lượng GDTC từng bài).
- Công cụ thiết kế hình ảnh, nâng nét 2K–4K và vẽ sơ đồ đội hình: ~200.000đ – 350.000đ/tháng.
- Công cụ tạo video AI & tách ghép âm thanh, lồng tiếng thuyết minh: ~500.000đ – 1.000.000đ/tháng (nhưng rất khó kiểm soát động tác chuẩn Sách giáo viên).
- Chưa kể 4–6 giờ đồng hồ mỗi tuần tự copy qua lại giữa 4–5 ứng dụng, căn chỉnh Word, dựng slide PowerPoint!

Tính ra chi phí cho mỗi bộ giáo án tự làm rời rạc vừa đắt đỏ về tiền bạc, vừa ngốn khổng lồ công sức!

Giải pháp đột phá của #PeSmartPlan20 là tích hợp những công nghệ mạnh mẽ nhất vào CÙNG MỘT ỨNG DỤNG DUY NHẤT:
- Tạo giáo án tự động 3 cấp học chuẩn 5512 và chỉnh sửa bảng biểu trực tiếp.
- Quét & tái tạo ảnh 2K–4K, vẽ sơ đồ đội hình tự động & thủ công đầy đủ công cụ căn chỉnh.
- Tự biên tập kịch bản từng phân cảnh, thu âm trực tiếp chính giọng thầy cô để dựng video học liệu dài sắc nét.
- Xuất Word, trình chiếu PowerPoint, đồng bộ Google Drive và chạy offline mượt mà — đặc biệt tặng ngay 120 ngày đăng ký trải nghiệm miễn phí để thầy cô tự mình kiểm chứng hiệu quả kinh tế vượt trội!

#Pesmartplan "trả lại ngày chủ nhật thảnh thơi"`,
    hashtags: ['#PeSmartPlan20', '#Pesmartplan', '#baitoanchiphi', '#congngheAI', '#giaoanthongminh', '#videohoclieu', '#gdtc2018', '#pesmartapp'],
    ctaText: 'Trải nghiệm trọn bộ công nghệ AI tích hợp (miễn phí 120 ngày) tại:',
  },
  {
    id: 'story_05_built_for_pe_teachers',
    category: 'founder_story_value',
    title: 'Vì sao PE SmartPlan là giải pháp "đo ni đóng giày" dành riêng cho Giáo viên Giáo dục thể chất?',
    angle: 'Khẳng định giá trị chuyên sâu cho đặc thù môn GDTC mà không một ứng dụng đại trà nào đáp ứng nổi',
    suggestedMedia: 'Ảnh minh họa sẵn có bên trên: Thầy giáo GDTC năng động cầm bảng sơ đồ đội hình cùng học sinh tập luyện trên sân nắng đẹp',
    illustrationUrl: imgPeSpecialistField,
    illustrationCaption: 'Môn Giáo dục thể chất có ngôn ngữ riêng: định lượng vận động, cự ly sân bãi, sơ đồ đội hình và nhịp khẩu lệnh.',
    openingQuestion: 'Điều gì ở môn Giáo dục thể chất khiến các phần mềm soạn giáo án đại trà ngoài thị trường thường "bó tay" khi áp dụng thực tế ạ?',
    body: `Xin chào Quý thầy cô!

Giáo viên Giáo dục thể chất có những đặc thù nghề nghiệp mà chỉ người đứng sân mới hiểu thấu:
- Giáo án không chỉ có chữ mà phải chặt chẽ từng phút khởi động, cơ bản, hồi tĩnh; rõ số lần lặp lại, cự ly chạy, luật trò chơi và biện pháp đảm bảo an toàn.
- Hình ảnh động tác phải rõ nét từng tư thế chân tay, sơ đồ đội hình phải phân rõ hướng di chuyển, cọc tiêu, vị trí giáo viên quan sát.
- Dạy học chủ yếu ngoài sân bãi nắng gió, nhiều nơi không có mạng Wi-Fi ổn định, cần một công cụ mở lên là chạy offline mượt mà ngay lập tức.

Các ứng dụng soạn giáo án chung chung trên thị trường chỉ giải quyết bề nổi phần văn bản, để mặc giáo viên GDTC tự xoay xở phần khó nhất là sơ đồ, hình ảnh kỹ thuật và video thị phạm.

Đó là lý do #PeSmartPlan20 được tác giả đầu tư công sức xây dựng chuyên biệt ngay từ gốc dành riêng cho Giáo viên GDTC cả 3 cấp học:
- Đồng bộ chuẩn chương trình GDPT 2018, SGK – SGV và tinh thần Công văn 5512.
- Tích hợp trình tạo sơ đồ đội hình chuyên sâu (tự động từ ảnh + vẽ thủ công dóng hàng, xoay, nhóm, tô màu).
- Kho ảnh 2K–4K và studio tạo video học liệu dài nhiều phân cảnh, cho phép lồng chính giọng hô khẩu lệnh thân quen của thầy cô.
- Tự động sao lưu, chạy offline không cần mạng và kết nối Google Drive, trình chiếu PowerPoint gọn nhẹ.

Khi công cụ hiểu đúng nghề của thầy cô, từng tiết dạy trên sân sẽ trở nên chuyên nghiệp và đầy hứng khởi hơn bao giờ hết!

#Pesmartplan "trả lại ngày chủ nhật thảnh thơi"`,
    hashtags: ['#PeSmartPlan20', '#Pesmartplan', '#giaoanthechat', '#gdtc2018', '#thietkebaidaytudong', '#giaoanthongminh', '#pesmartapp'],
    ctaText: 'Đăng ký trải nghiệm miễn phí 120 ngày giải pháp dành riêng cho GV GDTC tại:',
  },
  {
    id: 'story_06_future_multi_subject_vision',
    category: 'founder_story_value',
    title: 'Khởi đầu trọn tâm huyết cho Giáo viên GDTC — và tầm nhìn mở rộng hệ sinh thái cho các bộ môn khác trong tương lai',
    angle: 'Chia sẻ tầm nhìn dài hạn đầy tự hào: từ tiên phong ở môn đặc thù nhất là GDTC vươn tới hỗ trợ toàn diện giáo viên Việt Nam',
    suggestedMedia: 'Ảnh minh họa sẵn có bên trên: Ngôi trường tương lai rạng rỡ bình minh kết nối sân thể chất với các lớp học đa bộ môn',
    illustrationUrl: imgFutureMultiSubjectCampus,
    illustrationCaption: 'Bắt đầu từ nền móng vững chắc ở bộ môn GDTC, mở đường cho một hệ sinh thái trợ lý dạy học số toàn diện các bộ môn trong tương lai.',
    openingQuestion: 'Nếu những tiện ích thông minh như trên PE SmartPlan trong tương lai được mở rộng cho cả các bộ môn khác trong nhà trường, thầy cô kỳ vọng sự thay đổi lớn nhất sẽ là gì ạ?',
    body: `Xin chào Quý thầy cô!

Khi bắt tay vào xây dựng #PeSmartPlan20, nhiều đồng nghiệp từng hỏi tác giả: "Tại sao lại chọn bắt đầu từ Giáo dục thể chất — bộ môn đòi hỏi nhiều sơ đồ đội hình, hình ảnh kỹ thuật và học liệu vận động phức tạp nhất?"

Câu trả lời rất đơn giản: bởi vì nếu chúng ta giải quyết trọn vẹn và xuất sắc bài toán số hóa cho bộ môn đặc thù nhất là Giáo dục thể chất — từ giáo án chuẩn 5512 3 cấp học, vẽ sơ đồ trực quan, nâng nét ảnh 2K–4K, tạo video thị phạm lồng giọng thật giáo viên cho tới chạy offline mượt mà — thì đó sẽ là nền móng công nghệ vững chắc nhất!

Giải pháp hôm nay và tầm nhìn ngày mai của hành trình SmartPlan:
- Hiện tại: Tập trung 100% tâm huyết tối ưu hoàn hảo cho Quý thầy cô Giáo dục thể chất trên cả nước (mở miễn phí đăng ký trải nghiệm 120 ngày, ưu đãi cộng tác phát triển và dự án cộng đồng tặng thiết bị tập luyện cho vùng khó khăn).
- Tương lai: Từng bước nhân rộng mô hình tích hợp đa công nghệ mạnh mẽ trên một nền tảng này sang các bộ môn khác trong nhà trường — để không chỉ giáo viên GDTC mà mọi thầy cô giáo Việt Nam đều có một bộ công cụ sáng tạo, tiết kiệm chi phí, tiết kiệm thời gian và được trả lại những ngày Chủ nhật thảnh thơi bên gia đình!

Sự trải nghiệm, góp ý và đồng hành của Quý thầy cô GDTC hôm nay chính là những viên gạch đầu tiên vô cùng quý giá cho tầm nhìn giáo dục số ấy.

#Pesmartplan "trả lại ngày chủ nhật thảnh thơi"`,
    hashtags: ['#PeSmartPlan20', '#Pesmartplan', '#tamnhingiaoduc', '#chuyendoisogiaoduc', '#giaoanthongminh', '#gdtc2018', '#pesmartapp'],
    ctaText: 'Trở thành những thầy cô tiên phong đồng hành & trải nghiệm miễn phí 120 ngày tại:',
    firstComment: 'Thầy cô có người thân hay đồng nghiệp dạy bộ môn khác cũng đang vất vả với giáo án và học liệu số không ạ? Chia sẻ bài viết này để cùng lan tỏa tầm nhìn chuyển đổi số thiết thực nhé!',
  },
  {
    id: 'life_01_passion_needs_stable_income',
    category: 'teacher_life_business',
    title: 'Thật tâm mà nói: chỉ có tâm huyết với nghề thôi là chưa đủ — thầy cô cũng cần kinh tế vững vàng!',
    angle: 'Chạm đúng tâm tư thật của giáo viên GDTC: ủng hộ thầy cô vừa cống hiến nghề giáo, vừa xây kênh & kinh doanh ổn định đời sống',
    suggestedMedia: 'Ảnh minh họa sẵn có bên trên: Ly cà phê cuối tuần yên bình bên cửa sổ đầy nắng — tiếp năng lượng cho hành trình nghề & đời',
    illustrationUrl: imgSundayCoffeePeace,
    illustrationCaption: 'Có thực mới vực được đạo — đời sống kinh tế vững vàng chính là điểm tựa để ngọn lửa yêu nghề cháy thật lâu.',
    openingQuestion: 'Thầy cô nào ngoài giờ lên sân đang bền bỉ xây kênh chia sẻ hoặc kinh doanh thêm để chăm lo cho gia đình không ạ?',
    body: `Thật tâm mà nói, để đi đường dài với nghề giáo, chỉ có tâm huyết thôi là chưa đủ.

Sau những giờ đứng sân nắng gió, cất chiếc còi vào túi, quý thầy cô cũng là những người trụ cột gia đình — cũng cần có thu nhập tốt, có kinh tế vững vàng để yên tâm sống trọn với nghề.

Vì vậy, thật sự rất trân trọng và ủng hộ những thầy cô dám bước ra khỏi vùng an toàn: vừa dạy học hết mình, vừa bền bỉ xây kênh chia sẻ giá trị, vừa kinh doanh thêm để chăm lo cho gia đình đủ đầy hơn. Có thực mới vực được đạo, đời sống ổn định thì ngọn lửa yêu nghề mới cháy được thật lâu!

Chúc quý thầy cô luôn thật nhiều sức khỏe để tiếp tục cống hiến trên sân tập — và chúc các thầy cô đang xây kênh, khởi nghiệp hay kinh doanh thêm ngày càng thuận lợi, hồng phát! ❤️

👇 Thầy cô nào đang có kênh chia sẻ hay trang cá nhân khởi nghiệp, cứ mạnh dạn thả nhẹ một lời chào bên dưới để anh chị em đồng nghiệp ghé thăm, thả tim và tiếp sức cho nhau nhé!`,
    hashtags: ['#GVGDTCChuyenDoiChuyenNghe', '#GiaoVienTheDuc', '#TamSuNgheGiao', '#ThayCoKhoiNghiep', '#DongNghiepGanKet', '#YeuNgheYeuDoi'],
    ctaText: 'Cùng kết nối và giảm tải việc soạn giáo án để có thêm thời gian cho gia đình & phát triển bản thân tại:',
    firstComment: 'Chúc các thầy cô luôn giữ vững sức khỏe và kinh doanh hồng phát! Thầy cô cần công cụ hỗ trợ soạn giáo án GDTC nhanh gọn (đang tặng 120 ngày miễn phí) để có thêm thời gian xây kênh thì ghé trải nghiệm tại: https://pe-smart-planner.vercel.app/',
  },
  {
    id: 'life_02_building_channel_and_side_business',
    category: 'teacher_life_business',
    title: 'Giáo viên thời đại mới: Vừa giữ trọn nhiệt huyết trên sân, vừa tự tin xây kênh chia sẻ giá trị',
    angle: 'Khích lệ giáo viên GDTC tận dụng mạng xã hội và công nghệ để mở rộng cơ hội nghề nghiệp và nguồn thu nhập chính đáng',
    suggestedMedia: 'Ảnh minh họa sẵn có bên trên: So sánh thời gian lướt mạng thụ động với thời gian dùng công nghệ để phát triển bản thân & xây kênh',
    illustrationUrl: imgSocialMediaVsGrowth,
    illustrationCaption: 'Vừa đứng lớp tận tâm, vừa làm chủ công nghệ để xây dựng thương hiệu cá nhân và nguồn thu nhập bền vững.',
    openingQuestion: 'Theo thầy cô, giáo viên GDTC có lợi thế gì rất riêng khi bắt đầu xây kênh chia sẻ thể thao, sức khỏe hay kinh doanh online ạ?',
    body: `Thật lòng mà nói, yêu nghề và tâm huyết là điều đáng quý nhất, nhưng để giữ lửa nghề được lâu dài thì quý thầy cô cũng rất cần một nền kinh tế vững vàng.

Giáo viên Giáo dục thể chất chúng ta thực ra có rất nhiều lợi thế tuyệt vời mà ít ai để ý: năng lượng tích cực, giọng nói khỏe khoắn, hiểu sâu về rèn luyện sức khỏe, dinh dưỡng vận động và quen giao tiếp gần gũi trước đám đông.

Vừa hết mình với từng tiết dạy trên sân, vừa nỗ lực xây kênh chia sẻ kiến thức rèn luyện hoặc kinh doanh thêm những sản phẩm tử tế để đảm bảo đời sống — đó là bản lĩnh rất đáng trân trọng của giáo viên thời đại mới!

Kính chúc quý thầy cô thật nhiều sức khỏe để tiếp tục cống hiến cho học trò, và chúc công việc kinh doanh, xây kênh của thầy cô ngày càng rực rỡ, thành công! 🌱✨`,
    hashtags: ['#GVGDTC', '#ChuyenDoiChuyenNghe', '#GiaoVienHienDai', '#XayKenhGiaoVien', '#TiepLuaNgheGiao', '#ChucThayCoThanhCong'],
    ctaText: 'Giảm gánh nặng giấy tờ giáo án (miễn phí 120 ngày) để dành thời gian xây kênh & chăm lo đời sống tại:',
    firstComment: 'Thầy cô nào đang ấp ủ làm kênh chia sẻ thể thao hoặc kinh doanh thêm cùng thả ❤️ động viên nhau nhé! Cần giảm thời gian soạn giáo án chuẩn CV 2345/5512 thì thử bộ công cụ miễn phí 120 ngày ở đây ạ: https://pe-smart-planner.vercel.app/',
  },
  {
    id: 'life_03_authentic_group_welcome',
    category: 'teacher_life_business',
    title: 'Ở đây chỉ có tình yêu mộc mạc và chân tình — Ngôi nhà chung "GV GDTC chuyện đời - chuyện nghề"',
    angle: 'Bài ghim chào mừng & lời mời ấm áp quy tụ những thầy cô GDTC thật cùng tần số, không spam bán hàng làm loãng cộng đồng',
    suggestedMedia: 'Ảnh minh họa sẵn có bên trên: Thầy giáo GDTC cười rạng rỡ cùng học sinh trên sân trường nắng đẹp',
    illustrationUrl: imgPeSpecialistField,
    illustrationCaption: 'Một cộng đồng sạch sẽ, chân tình — nơi thầy cô GDTC trên mọi miền Tổ quốc sẻ chia chuyện đời, chuyện nghề và tiếp sức cho nhau.',
    openingQuestion: 'Thầy cô đang công tác tại tỉnh/thành nào và dạy cấp học nào ạ? Cùng gửi một lời chào làm quen dưới bài viết nhé!',
    body: `Xin chào quý thầy cô trên mọi miền Tổ quốc!

Có bao giờ thầy cô vào một hội nhóm rất đông nhưng lướt mãi chỉ thấy bài quảng cáo, còn chuyện thật của anh chị em đứng sân thì trôi mất đâu hết không?

Đó là lý do chúng ta cần một góc nhỏ thật sạch và ấm áp — nơi chỉ có tình yêu mộc mạc và chân tình:
- Chia sẻ chuyện đời, chuyện nghề, những khoảnh khắc dễ thương bên học trò.
- Trao đổi chuyên môn GDTC thực tế, hỗ trợ nhau khi cần thiết và cập nhật các giải pháp công nghệ giúp nhẹ bớt gánh nặng sổ sách.
- Chung tay lan tỏa những chương trình, dự án nhỏ ý nghĩa cho học sinh và tiếp thêm thật nhiều năng lượng cho mỗi giờ lên lớp.
- Để giữ bảng tin luôn sạch sẽ, nhóm không đăng bài bán hàng trực tiếp — nhưng với quý thầy cô thật đang khởi nghiệp, kinh doanh thêm, anh chị em sẽ luôn nhiệt tình ghé trang cá nhân tương tác và ủng hộ nhau hết mình!

Rất vui được chào đón quý thầy cô cùng tâm huyết và chung tần số chia sẻ! 🤝❤️`,
    hashtags: ['#GVGDTCChuyenDoiChuyenNghe', '#GiaoVienGDTC', '#TinhYeuMocMacChanTinh', '#CongDongGiaoVien', '#DongNghiepYeuNghe'],
    ctaText: 'Cùng khám phá bộ trợ lý soạn giáo án & học liệu GDTC dành riêng cho cộng đồng thầy cô tại:',
    firstComment: 'Cảm ơn quý thầy cô đã ghé đọc! Hãy để lại tên + cấp học đang giảng dạy bên dưới để anh chị em đồng nghiệp trên cả nước cùng kết nối nhé ạ 🙏',
  },
  {
    id: 'life_04_health_after_sun_and_whistle',
    category: 'teacher_life_business',
    title: 'Sau những giờ đứng nắng khản giọng: sức khỏe và bình yên gia đình của thầy cô mới là gốc của nghề',
    angle: 'Đồng cảm sâu sắc với vất vả đặc thù của GV GDTC và nhắc nhở giữ gìn sức khỏe, giảm áp lực giấy tờ buổi tối',
    suggestedMedia: 'Ảnh minh họa sẵn có bên trên: Bữa cơm và buổi tối ấm áp bên gia đình của thầy cô giáo sau giờ làm việc',
    illustrationUrl: imgTeacherFamilyEvening,
    illustrationCaption: 'Thầy cô có khỏe, gia đình có ấm êm thì từng tiết học ngoài sân mới tràn đầy sinh khí cho học trò.',
    openingQuestion: 'Sau một ngày dạy 4–5 tiết ngoài sân nắng gió, điều đầu tiên giúp thầy cô hồi lại năng lượng vào buổi tối là gì ạ?',
    body: `Người ngoài nhìn vào thường nghĩ dạy Thể dục nhàn lắm — chỉ ra sân thổi còi cho học sinh chạy nhảy.

Chỉ những ai khoác trên mình bộ đồ thể thao đứng giữa sân nắng trưa tháng 5 hay gió lạnh đầu đông mới hiểu: về tới nhà là khản đặc cổ họng, rã rời đôi chân, vậy mà tối đến vẫn còn cả xấp kế hoạch bài dạy, bảng biểu, hình minh họa chờ chỉnh sửa.

Thật tâm mong quý thầy cô luôn biết thương lấy sức khỏe của chính mình: uống đủ nước, giữ ấm cổ họng, tận dụng công nghệ để giảm bớt việc thủ công mỗi tối và dành trọn thời gian nghỉ ngơi bên người thân.

Vì thầy cô có khỏe mạnh, tinh thần có an vui, kinh tế gia đình có ổn định thì mới đủ sức bền để đồng hành cùng bao thế hệ học trò trên sân tập! Chúc quý thầy cô một buổi tối thật nhẹ nhàng và bình an! 🌿`,
    hashtags: ['#GVGDTCChuyenDoiChuyenNghe', '#SucKhoeGiaoVien', '#TamSuGiaoVienTheDuc', '#GiaDinhLaDiemTua', '#TraLaiNgayChuNhatThanhThoi'],
    ctaText: 'Giảm bớt 80% thời gian chỉnh sửa giáo án buổi tối (dùng thử miễn phí 120 ngày) tại:',
    firstComment: 'Gửi ngàn lời chúc sức khỏe tới quý thầy cô GDTC trên mọi miền đất nước! Thầy cô nào muốn trải nghiệm trợ lý soạn giáo án xuất Word không vỡ bảng để tối được nghỉ sớm thì xem tại: https://pe-smart-planner.vercel.app/',
  },
  {
    id: 'life_05_quality_over_quantity_community',
    category: 'teacher_life_business',
    title: 'Ít mà chất: Vì sao 100 thầy cô cùng tâm huyết quý hơn cả chục nghìn thành viên im lặng?',
    angle: 'Chia sẻ triết lý xây dựng cộng đồng đồng nghiệp chất lượng, tương tác thật, giúp nhau cùng tiến bộ trong nghề và cuộc sống',
    suggestedMedia: 'Ảnh minh họa sẵn có bên trên: Hai thế hệ giáo viên cùng trao đổi chuyên môn thân tình và ứng dụng công nghệ mới',
    illustrationUrl: imgTwoGenerationsTeachers,
    illustrationCaption: 'Chất lượng kết nối không nằm ở con số đông đúc, mà ở việc khi một thầy cô cần giúp, luôn có đồng nghiệp thật lòng lên tiếng.',
    openingQuestion: 'Khi tham gia một nhóm giáo viên, điều gì khiến thầy cô muốn ở lại và tương tác mỗi ngày nhất ạ?',
    body: `Nhiều người hay hỏi: xây một cộng đồng giáo viên thì cần bao nhiêu nghìn thành viên mới gọi là thành công?

Nhưng làm nghề lâu năm mới thấm một điều rất giản dị: một nhóm chỉ cần vài chục đến vài trăm thầy cô thật sự đang đứng lớp, cùng tâm huyết, cùng tần số chia sẻ — khi ai đó hỏi một mẹo dạy ngày mưa, một sơ đồ đội hình hay kể một niềm vui nhỏ với học trò đều nhận lại những lời góp ý ấm áp, chân thành — thì giá trị hơn gấp trăm lần một nhóm cả chục nghìn người nhưng toàn tin rao vặt và sự im lặng.

Ít mà chất, chậm mà chắc, chân tình mà bền lâu. Cảm ơn những người đồng nghiệp luôn giữ trọn sự tử tế, sẵn sàng thả một trái tim, để lại một lời cảm ơn và tiếp thêm động lực cho nhau mỗi ngày! ❤️`,
    hashtags: ['#GVGDTCChuyenDoiChuyenNghe', '#CongDongChatLuong', '#DongNghiepChanTinh', '#GiaoVienGDTC', '#KetNoiGiaoVien'],
    ctaText: 'Trải nghiệm bộ công cụ hỗ trợ chuyên môn được xây từ tâm huyết cộng đồng GV GDTC tại:',
    firstComment: 'Cảm ơn quý thầy cô luôn giữ lửa tương tác chân thành! Nếu thấy bài viết đúng tâm trạng, thầy cô thả nhẹ 1 ❤️ để lan tỏa tới nhiều đồng nghiệp cùng tần số nhé!',
  },
  {
    id: 'life_06_free_time_to_grow_economy',
    category: 'teacher_life_business',
    title: 'Tiết kiệm 5 giờ soạn giáo án mỗi tuần để làm gì? Để chăm sức khỏe, gần gia đình và mở thêm nguồn thu nhập!',
    angle: 'Kết nối tự nhiên giữa công cụ AI tiết kiệm thời gian và mục tiêu rất thật của giáo viên: có thêm quỹ thời gian xây kênh, kinh doanh và sống khỏe',
    suggestedMedia: 'Ảnh minh họa sẵn có bên trên: Quy trình soạn giáo án thông minh gọn nhẹ giúp giải phóng quỹ thời gian cuối tuần của giáo viên',
    illustrationUrl: imgSmartWorkflowPlans,
    illustrationCaption: 'Công nghệ không thay thế người thầy — công nghệ trả lại quỹ thời gian quý giá để thầy cô chăm lo sức khỏe, gia đình và kinh tế.',
    openingQuestion: 'Nếu mỗi tuần thầy cô có thêm trọn vẹn 5 giờ thảnh thơi không phải thức khuya kẻ bảng giáo án, thầy cô sẽ ưu tiên dành thời gian đó cho việc gì nhất ạ?',
    body: `Thầy cô có từng tính thử: mỗi tuần chúng ta mất bao nhiêu tiếng đồng hồ chỉ để căn chỉnh lại từng đường kẻ bảng Word, tìm ảnh động tác SGK bị mờ rồi vẽ tay từng mũi tên đội hình?

Ít nhất là 4 đến 6 tiếng mỗi tuần — đúng vào buổi tối mệt nhoài hoặc ngày Chủ nhật quý giá nhất!

Công nghệ sinh ra không phải để làm màu, mà để giải phóng những công việc lặp đi lặp lại ấy. Khi việc soạn Kế hoạch bài dạy chuẩn CV 2345/5512, chèn ảnh nét và dựng sơ đồ đội hình chỉ còn tốn vài phút với #PeSmartPlan20, thầy cô sẽ lấy lại được hàng giờ mỗi tuần để:
- Chơi thể thao, ngủ sớm và giữ gìn sức khỏe cho những tiết đứng sân.
- Ăn bữa cơm trọn vẹn, đưa con đi chơi ngày cuối tuần.
- Có thêm thời gian quay video xây kênh, học kỹ năng mới hoặc chăm chút công việc kinh doanh thêm để nâng cao thu nhập gia đình!

#Pesmartplan "trả lại ngày chủ nhật thảnh thơi" — tặng sẵn 120 ngày trải nghiệm miễn phí để thầy cô tự mình cảm nhận sự nhẹ nhõm này nhé!`,
    hashtags: ['#PeSmartPlan20', '#Pesmartplan', '#GVGDTCChuyenDoiChuyenNghe', '#ThayCoKhoiNghiep', '#TietKiemThoiGian', '#TraLaiNgayChuNhatThanhThoi'],
    ctaText: 'Nhận ngay 120 ngày trải nghiệm miễn phí để giải phóng thời gian mỗi tuần tại:',
    firstComment: 'Thời gian là tài sản quý nhất của thầy cô! Bấm dùng thử miễn phí 120 ngày không cần thẻ, không thu phí ẩn tại: https://pe-smart-planner.vercel.app/',
  },
];

export const MARKETING_POST_LIBRARY: MarketingLibraryPost[] = RAW_MARKETING_POST_LIBRARY.map(
  (post) => {
    const mapped = BILINGUAL_LEGACY_LIBRARY_MAP[post.id];
    if (!mapped) return post;
    return {
      ...post,
      bilingualTitle: mapped.title,
      shortEn: post.shortEn || mapped.shortEn,
      shortVi: post.shortVi || mapped.shortVi,
      bilingualFirstComment: mapped.firstComment,
    };
  }
);

const CATEGORY_BILINGUAL_EN_HOOKS: Record<Exclude<MarketingLibraryCategoryId, 'all'>, string> = {
  skeptic_debate:
    'Honest PE debate: "Just go teach on the field — stop wasting time on lesson plans!" 🗣️\nWe agree 100% that teaching comes first — that’s why paperwork should take 5 minutes, not 3 hours!',
  sea_international_collab:
    'Warm greetings to fellow Primary, Middle & High School PE teachers across Southeast Asia! 🌿\nWe’d love to hear what tools you use for PE paperwork and connect to build better software together!',
  intro:
    'Meet PE SmartPlan 2.0 — ready-to-teach K–12 PE lesson plans, court diagrams, and 1-click Word export. ⚡\nTry it free right in your browser!',
  basic_features:
    'Prep cleaner PE lessons in minutes: ready-made court diagrams, crisp movement visuals & instant A4 Word export. ✅\nOpen it and feel the speed today!',
  advanced_features:
    'Upgrade every PE class with AI movement visuals, demo videos & a Rainy-Day Virtual PE Coach. 🎬\nOne tap, zero complex setup — try it now!',
  teacher_pain_points:
    'Spend less time fixing Word tables and drawing arrows — save your energy for the field and your weekend. ☕\nTry the faster PE workflow today!',
  highlights:
    'Built exclusively for Physical Education teachers across Southeast Asia, Vietnam & International schools. 🌍\nAll your lessons, diagrams & visuals in one fast studio!',
  digital_era:
    'Bring visual clarity to every PE lesson so students learn skills faster and stay active longer. 🏃‍♂️\nExperience modern PE planning in 1 click!',
  discussion_questions:
    'Quick question for fellow PE teachers 👇\nWhat helps you save the most time in weekly PE prep? Share your tip and try our free workspace!',
  cost_and_comparison:
    'One simple PE workspace instead of juggling 5 separate apps — lesson plans, diagrams, visuals & Word export all included. ⚡\nTry it free and compare for yourself!',
  trial_and_collab:
    'Free to try — open PE SmartPlan 2.0, test real lessons, diagrams & exports with zero risk. 🎉\nTell us what feature you love most!',
  community_project:
    'Every PE teacher brings heart to the playground — even with simple equipment. ❤️\nShare your favorite active game and join our growing PE community!',
  ai_digital_analysis:
    'Smart AI tools should save PE teachers hours, not add complexity. ⚡\nTry 1-click lesson planning & PE visuals built specifically for real coaches!',
  founder_story_value:
    'Built by PE educators to give teachers back their peaceful Sundays and joyful classes. ☕\nTry PE SmartPlan 2.0 today and feel the difference!',
  teacher_life_business:
    'Teach with full energy on the field, then go home on time with zero late-night lesson formatting. 🌿\nLet PE SmartPlan 2.0 lighten your weekly prep!',
};

function buildConciseViSnippet(post: MarketingLibraryPost): string {
  if (post.shortVi?.trim()) return post.shortVi.trim();
  const baseLine = (post.openingQuestion || post.title || '').trim();
  const cleanTitle = baseLine.length > 130 ? `${baseLine.slice(0, 127).trim()}...` : baseLine;
  return `${cleanTitle}\nTrải nghiệm nhanh giáo án GDTC, sơ đồ đội hình & học liệu AI chỉ trong 1 phút!`;
}

export function getDisplayLibraryTitle(
  post: MarketingLibraryPost,
  mode: LibraryCopyFormatMode = 'bilingual_short'
): string {
  if (mode === 'legacy_vi') return post.title;
  return post.bilingualTitle || post.title;
}

export function getDisplayLibraryFirstComment(
  post: MarketingLibraryPost,
  ctaLink = DEFAULT_MARKETING_LINKS[0],
  mode: LibraryCopyFormatMode = 'bilingual_short'
): string {
  const cleanLink = (ctaLink || DEFAULT_MARKETING_LINKS[0]).trim();
  if (mode === 'legacy_vi') {
    return post.firstComment || `${post.ctaText}\n${cleanLink}`;
  }
  if (post.bilingualFirstComment) {
    return post.bilingualFirstComment.replace(/https:\/\/pe-smart-planner\.vercel\.app\//g, cleanLink);
  }
  if (post.firstComment && post.firstComment.includes('🇻🇳')) {
    return post.firstComment.replace(/https:\/\/pe-smart-planner\.vercel\.app\//g, cleanLink);
  }
  return `👉 Try PE SmartPlan 2.0 free here: ${cleanLink}\n🇻🇳 Trải nghiệm miễn phí ngay tại: ${cleanLink}`;
}

export function buildBilingualShortBody(post: MarketingLibraryPost): string {
  const enBlock = (post.shortEn || CATEGORY_BILINGUAL_EN_HOOKS[post.category] || CATEGORY_BILINGUAL_EN_HOOKS.intro).trim();
  const viBlock = buildConciseViSnippet(post);
  return `${enBlock}\n\n🇻🇳 ${viBlock}`;
}

export function formatLibraryPostForCopy(
  post: MarketingLibraryPost,
  ctaLink: string,
  includeHashtags = true,
  includeLink = true,
  mode: LibraryCopyFormatMode = 'bilingual_short'
): string {
  const cleanLink = (ctaLink || DEFAULT_MARKETING_LINKS[0]).trim();
  const mainBody = mode === 'legacy_vi' ? post.body.trim() : buildBilingualShortBody(post);
  const blocks: string[] = [mainBody];

  if (includeHashtags) {
    const tags =
      mode === 'legacy_vi' ||
      post.category === 'sea_international_collab' ||
      post.category === 'skeptic_debate'
        ? post.hashtags
        : Array.from(
            new Set([
              '#PESmartPlan',
              '#PETeacher',
              '#PhysicalEducation',
              ...(post.hashtags || []).filter((h) => !/#pesmartplan/i.test(h)).slice(0, 2),
            ])
          ).slice(0, 5);
    if (tags.length > 0) {
      blocks.push(tags.join(' '));
    }
  }
  if (includeLink && cleanLink) {
    const ctaLine =
      mode === 'legacy_vi' ||
      post.category === 'sea_international_collab' ||
      post.category === 'skeptic_debate'
        ? post.ctaText
        : '👉 Try it free / Trải nghiệm ngay:';
    blocks.push(`${ctaLine}\n${cleanLink}`);
  }
  return blocks.join('\n\n');
}
