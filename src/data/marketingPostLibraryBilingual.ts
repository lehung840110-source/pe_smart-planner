export interface BilingualLibraryPostCopy {
  title: string;
  shortEn: string;
  shortVi: string;
  firstComment: string;
}

const APP_LINK = 'https://pe-smart-planner.vercel.app/';

/**
 * Tailored ultra-short bilingual conversions (English primary on top · concise Vietnamese below)
 * for all 57 pre-existing posts in MARKETING_POST_LIBRARY.
 * Focused on immediate experience & scannability (50–95 words total, zero long analysis).
 */
export const BILINGUAL_LEGACY_LIBRARY_MAP: Record<string, BilingualLibraryPostCopy> = {
  // ===================== 1. INTRO =====================
  intro_01_overview: {
    title: 'PE SmartPlan 2.0 — All-in-One K–12 PE Lesson Studio',
    shortEn: `Plan K–12 PE lessons in minutes — complete with court diagrams, 4K movement visuals, and clean Word export. ⚡
Works smoothly offline and online. Try it free today!`,
    shortVi: `Soạn trọn bộ giáo án GDTC 3 cấp học trong vài phút — kèm sơ đồ đội hình, ảnh sắc nét và xuất Word chuẩn in. Trải nghiệm miễn phí ngay!`,
    firstComment: `👉 Try PE SmartPlan 2.0 free here: ${APP_LINK}\n🇻🇳 Trải nghiệm miễn phí trực tiếp tại đây: ${APP_LINK}`,
  },
  intro_02_15_minutes: {
    title: 'Finish Your Whole Week of PE Lessons in 15 Minutes',
    shortEn: `Save your energy for the field, not late-night lesson typing. 🏃‍♂️
Pick your grade & week in PE SmartPlan 2.0 and finish your weekly prep in 15 minutes!`,
    shortVi: `Để dành năng lượng cho sân tập thay vì thức khuya soạn bài — chọn tuần và hoàn tất giáo án GDTC chỉ trong 15 phút!`,
    firstComment: `⚡ Test the 15-minute PE workflow free: ${APP_LINK}\n🇻🇳 Dùng thử ngay quy trình soạn bài 15 phút tại: ${APP_LINK}`,
  },
  intro_03_offline_sync: {
    title: 'Works Offline on the Field · Auto-Syncs When Online',
    shortEn: `Weak school Wi-Fi? No problem. 📶
PE SmartPlan 2.0 runs smoothly offline on your laptop or phone and backs up safely to Google Drive!`,
    shortVi: `Chạy mượt ngay cả khi không có mạng, tự động sao lưu an toàn và đồng bộ Google Drive. Mở lên dùng thử ngay!`,
    firstComment: `📶 Try offline-ready PE planning here: ${APP_LINK}\n🇻🇳 Trải nghiệm soạn giáo án chạy offline mượt mà tại: ${APP_LINK}`,
  },

  // ===================== 2. BASIC FEATURES =====================
  basic_01_auto_plan: {
    title: '1-Click Multi-Grade PE Lesson Plans by Week',
    shortEn: `Teaching 3–5 different grades every week? ⚡
Select your week once and generate structured, ready-to-teach PE plans across grades in seconds!`,
    shortVi: `Dạy nhiều khối lớp cùng lúc? Chỉ cần chọn tuần 1 lần để tạo ngay bộ giáo án GDTC đầy đủ, sẵn sàng lên lớp!`,
    firstComment: `⚡ Pick your grade & week to test it now: ${APP_LINK}\n🇻🇳 Chọn khối và tuần để trải nghiệm tạo bài tự động tại: ${APP_LINK}`,
  },
  basic_02_editor_tables: {
    title: 'Edit PE Lesson Tables Directly — Zero Broken Formatting',
    shortEn: `Swap visuals, drop in court diagrams, and tweak any drill right inside the lesson table — no messy Word shifts! ✅
Try editing a live lesson now.`,
    shortVi: `Chỉnh sửa trực tiếp nội dung, thay ảnh và chèn sơ đồ ngay trên bảng giáo án — tuyệt đối không lo vỡ khung bảng!`,
    firstComment: `✅ Try the live PE lesson editor free: ${APP_LINK}\n🇻🇳 Thử chỉnh sửa trực tiếp trên bảng giáo án tại: ${APP_LINK}`,
  },
  basic_03_scan_2k_4k: {
    title: 'Scan & Upscale PE Movement Photos to Crisp 2K–4K',
    shortEn: `Tired of blurry textbook movement photos? 📸
Scan and enhance your PE illustrations up to crisp 2K–4K and organize them in your own library!`,
    shortVi: `Quét và tái tạo hình ảnh động tác sắc nét chuẩn 2K–4K, lưu gọn trong thư viện riêng để chèn vào bài trong 1 chạm!`,
    firstComment: `📸 Try the PE Visuals Bank & 4K enhancer: ${APP_LINK}\n🇻🇳 Trải nghiệm kho ảnh và nâng nét 2K–4K tại: ${APP_LINK}`,
  },
  basic_04_ppt_drive: {
    title: '1-Click A4 Word Export, PowerPoint & Google Drive Sync',
    shortEn: `One click to print-ready A4 Word (.DOC), classroom slides, and instant Google Drive backup. 📄
Test the clean export yourself today!`,
    shortVi: `Xuất Word chuẩn in A4, tạo bài trình chiếu và lưu thẳng Google Drive chỉ với 1 chạm. Bấm tải thử ngay!`,
    firstComment: `📄 Download a sample Word PE plan in 1 click: ${APP_LINK}\n🇻🇳 Bấm xuất thử 1 file Word chuẩn in A4 tại: ${APP_LINK}`,
  },

  // ===================== 3. ADVANCED FEATURES =====================
  adv_01_diagram_studio: {
    title: 'Instant Court Formation Diagrams & Tactical Drawing Studio',
    shortEn: `Build crisp PE court formations in seconds — align cones, arrows, and student lines effortlessly, then drop straight into your plan! 🏟️`,
    shortVi: `Tạo nhanh sơ đồ đội hình tập luyện trực quan, dóng hàng – xoay – tô màu mượt mà rồi chèn thẳng vào giáo án!`,
    firstComment: `🏟️ Try the PE Court Diagram Studio free: ${APP_LINK}\n🇻🇳 Dùng thử Studio vẽ sơ đồ đội hình tại: ${APP_LINK}`,
  },
  adv_02_video_hoc_lieu: {
    title: 'AI Movement Demo Videos for Clearer PE Classes',
    shortEn: `Show students crisp movement demos before practice starts. 🎬
Generate short PE skill videos in 1 tap — no editing skills needed!`,
    shortVi: `Tạo nhanh video thị phạm động tác trực quan để học sinh xem là hiểu và tập đúng ngay trên sân!`,
    firstComment: `🎬 Try the AI PE Video Studio here: ${APP_LINK}\n🇻🇳 Trải nghiệm tạo video học liệu GDTC tại: ${APP_LINK}`,
  },
  adv_03_virtual_teacher: {
    title: 'Virtual PE Coach — Guided Movement Demos on Classroom TV',
    shortEn: `Project timed warm-ups and guided movement cues right on your classroom TV or smartboard. 📺
Save your voice and keep every student moving!`,
    shortVi: `Bật Giáo viên Ảo chiếu ngay lên TV lớp học — có đồng hồ đếm nhịp và hướng dẫn động tác trực quan, giảm khản giọng!`,
    firstComment: `📺 Open Virtual PE Coach mode now: ${APP_LINK}\n🇻🇳 Trải nghiệm ngay chế độ Giáo viên Ảo tại: ${APP_LINK}`,
  },
  adv_04_auto_sync_curriculum: {
    title: 'Auto-Matched Visuals & Curriculum Sync Across Every Grade',
    shortEn: `No more hunting through folders for the right skill image. ✨
Select your lesson unit and PE SmartPlan automatically matches visuals and diagrams for you!`,
    shortVi: `Chọn đúng bài học là ứng dụng tự đồng bộ chương trình và gợi ý sẵn hình ảnh, sơ đồ khớp từng hoạt động!`,
    firstComment: `✨ Experience auto-matched PE lessons here: ${APP_LINK}\n🇻🇳 Thử ngay tính năng tự đồng bộ học liệu theo bài tại: ${APP_LINK}`,
  },

  // ===================== 4. TEACHER PAIN POINTS =====================
  pain_01_word_tables: {
    title: 'No More Broken Word Tables When Editing PE Plans',
    shortEn: `Add one photo in Word and the entire lesson table explodes? 😅
Switch to PE SmartPlan 2.0 — clean columns, locked layout, print-ready every single time!`,
    shortVi: `Chèn 1 tấm ảnh vào Word là nhảy trang vỡ bảng? Dùng PE SmartPlan 2.0 để chèn ảnh – sơ đồ thoải mái mà xuất Word vẫn thẳng tắp!`,
    firstComment: `✅ Test our zero-break Word export free: ${APP_LINK}\n🇻🇳 Thử xuất Word không vỡ bảng ngay tại: ${APP_LINK}`,
  },
  pain_02_multi_grades: {
    title: 'Teaching 5 Grades at Once? Prep Smarter, Not Harder',
    shortEn: `Switching between Grade 1 and Grade 5 all day is tough enough. 💪
Let PE SmartPlan 2.0 organize every grade's weekly plan in one clean dashboard!`,
    shortVi: `Dạy 4–5 khối lớp mỗi tuần đã đủ vất vả — để PE SmartPlan 2.0 sắp xếp trọn bộ giáo án từng khối gọn gàng trong 1 màn hình!`,
    firstComment: `💪 Try multi-grade PE planning free: ${APP_LINK}\n🇻🇳 Trải nghiệm quản lý giáo án nhiều khối lớp tại: ${APP_LINK}`,
  },
  pain_03_manual_diagrams: {
    title: 'Stop Drawing PE Diagrams One Circle & Arrow at a Time',
    shortEn: `Still dragging tiny circles and arrows manually in Word? ⏱️
Drop ready-made PE court formations into your lesson in 3 seconds flat!`,
    shortVi: `Đừng tốn cả tiếng vẽ tay từng vòng tròn, mũi tên nữa — chọn và chèn sơ đồ đội hình chuẩn đẹp chỉ trong 3 giây!`,
    firstComment: `🏟️ Try 3-second PE court diagrams here: ${APP_LINK}\n🇻🇳 Thử chèn sơ đồ đội hình 3 giây tại: ${APP_LINK}`,
  },
  pain_04_sunday_back: {
    title: 'Keep Your Sunday Off the Laptop Screen',
    shortEn: `Sunday is for family, coffee, and recharging — not formatting lesson tables until midnight. ☕
Finish your PE prep in 15 minutes with PE SmartPlan 2.0!`,
    shortVi: `Đừng để ngày Chủ nhật trôi qua bên màn hình máy tính — soạn gọn giáo án trong 15 phút để thảnh thơi bên gia đình! ☕`,
    firstComment: `☕ Try PE SmartPlan 2.0 free today: ${APP_LINK}\n🇻🇳 Trả lại ngày Chủ nhật thảnh thơi — trải nghiệm tại: ${APP_LINK}`,
  },

  // ===================== 5. HIGHLIGHTS =====================
  high_01_specialized_pe: {
    title: 'Built Exclusively for PE Teachers — Not Generic Text Tools',
    shortEn: `Generic AI tools only spit out plain text. ⚡
PE SmartPlan 2.0 is built specifically for PE: court diagrams, movement visuals, warm-up cues & ready-to-print tables!`,
    shortVi: `Khác với công cụ đại trà chỉ ra chữ thô, PE SmartPlan 2.0 thiết kế riêng cho môn Thể dục với sơ đồ đội hình, ảnh động tác và bảng giáo án chuẩn!`,
    firstComment: `⚡ See the PE-specific difference yourself: ${APP_LINK}\n🇻🇳 Mở trải nghiệm ngay công cụ chuyên biệt cho GV GDTC tại: ${APP_LINK}`,
  },
  high_02_all_in_one: {
    title: '5 PE Tools Combined in 1 Fast Workspace',
    shortEn: `Lesson planner + Court diagrams + 4K PE visuals + Demo videos + Word export — all inside one simple tab. 🎯
Open it and try everything free!`,
    shortVi: `Giáo án + Sơ đồ đội hình + Kho ảnh 4K + Video học liệu + Xuất Word — tất cả gọn trong 1 ứng dụng duy nhất!`,
    firstComment: `🎯 Try the all-in-one PE workspace here: ${APP_LINK}\n🇻🇳 Trải nghiệm trọn bộ 5 trong 1 ngay tại: ${APP_LINK}`,
  },
  high_03_easy_for_everyone: {
    title: 'Not Tech-Savvy? You’ll Master It in 5 Minutes',
    shortEn: `Zero complicated prompts or tech setup. 👌
Just pick your country, grade, and unit — even busy teachers feel right at home in 5 minutes!`,
    shortVi: `Không rành công nghệ vẫn dùng mượt sau 5 phút — thao tác bấm chọn trực quan, không cần viết câu lệnh phức tạp!`,
    firstComment: `👌 Try how easy it is right now: ${APP_LINK}\n🇻🇳 Bấm vào dùng thử ngay — cực dễ thao tác tại: ${APP_LINK}`,
  },

  // ===================== 6. DIGITAL ERA =====================
  digital_01_visual_pe: {
    title: 'More Visual PE Classes · Faster Student Learning',
    shortEn: `One crisp movement visual beats 5 minutes of shouting over a noisy gym. 📣
Show clear skill pictures & diagrams so students jump straight into action!`,
    shortVi: `Dạy Thể dục trực quan bằng hình ảnh và sơ đồ rõ nét giúp học sinh hiểu ngay động tác và hào hứng tập luyện hơn!`,
    firstComment: `📣 Try visual PE lessons today: ${APP_LINK}\n🇻🇳 Trải nghiệm kho học liệu GDTC trực quan tại: ${APP_LINK}`,
  },
  digital_02_tech_empowers_teacher: {
    title: 'Tech Won’t Replace PE Teachers — It Frees You From Paperwork',
    shortEn: `No app can replace your whistle, energy, and heart on the field. ❤️
Let smart tools handle the paperwork so you can focus 100% on your students!`,
    shortVi: `Công nghệ không thay thế người thầy — công nghệ gánh bớt giấy tờ để thầy cô dành trọn tâm huyết trên sân tập! ❤️`,
    firstComment: `❤️ Try a lighter PE prep workflow here: ${APP_LINK}\n🇻🇳 Trải nghiệm trợ lý giảm tải giấy tờ cho GV GDTC tại: ${APP_LINK}`,
  },
  digital_03_save_class_time: {
    title: 'Less Explaining · More Active Movement Time on the Court',
    shortEn: `Show a quick visual cue or court diagram upfront and give your class 10 extra minutes of real movement! 🏃‍♀️
Try ready-to-show PE visuals now.`,
    shortVi: `Học liệu trực quan giúp rút ngắn thời gian giảng giải, tăng thêm thời gian vận động thực tế cho học sinh trên sân!`,
    firstComment: `🏃‍♀️ Browse ready-to-show PE visuals here: ${APP_LINK}\n🇻🇳 Xem và dùng thử học liệu trực quan tại: ${APP_LINK}`,
  },

  // ===================== 7. DISCUSSION QUESTIONS =====================
  ask_01_sunday_hours: {
    title: 'Quick Poll: How Many Sunday Hours Go to Lesson Prep?',
    shortEn: `Honest check-in for PE teachers 👇
How many hours do you spend preparing lesson plans each Sunday: under 1 hour, 2–3 hours, or half the day?`,
    shortVi: `Hỏi nhanh thầy cô 👇 Mỗi Chủ nhật thầy cô đang tốn bao nhiêu tiếng để soạn và chỉnh giáo án GDTC?`,
    firstComment: `⏱️ Cut that down to 15 minutes — try it free: ${APP_LINK}\n🇻🇳 Thử rút gọn xuống còn 15 phút ngay tại: ${APP_LINK}`,
  },
  ask_02_hardest_step: {
    title: 'Which PE Prep Step Takes You the Longest?',
    shortEn: `PE teachers — which step slows you down most? 👇
1️⃣ Formatting Word tables
2️⃣ Drawing court diagrams
3️⃣ Finding clear movement visuals`,
    shortVi: `Khâu nào tốn công nhất khi soạn giáo án GDTC? 1️⃣ Căn bảng Word · 2️⃣ Vẽ sơ đồ đội hình · 3️⃣ Tìm ảnh động tác nét? 👇`,
    firstComment: `⚡ Solve all 3 in one place — try it here: ${APP_LINK}\n🇻🇳 Giải quyết gọn cả 3 khâu trong 1 chạm tại: ${APP_LINK}`,
  },
  ask_03_video_impact: {
    title: 'Do Short Demo Videos Help Students Learn Skills Faster?',
    shortEn: `Have you tried showing a 10-second skill demo video before practice? 🎬
Share your experience below — students usually nail the form twice as fast!`,
    shortVi: `Cho học sinh xem video thị phạm ngắn trước khi tập có giúp các em nhớ động tác nhanh hơn không ạ? Thầy cô chia sẻ cảm nhận nhé! 🎬`,
    firstComment: `🎬 Try our built-in PE Demo Video Studio: ${APP_LINK}\n🇻🇳 Dùng thử công cụ tạo video thị phạm tại: ${APP_LINK}`,
  },
  ask_04_team_sync: {
    title: 'How Does Your PE Department Share Lesson Plans?',
    shortEn: `How does your PE team share lesson plans and drills — USB drives, chat groups, or cloud folders? 📂
Try 1-click Google Drive sync in PE SmartPlan 2.0!`,
    shortVi: `Tổ chuyên môn trường thầy cô đang chia sẻ giáo án và kho ảnh chung bằng cách nào? Thử đồng bộ Google Drive 1 chạm ngay!`,
    firstComment: `📂 Try clean cloud backup & sharing here: ${APP_LINK}\n🇻🇳 Trải nghiệm đồng bộ và chia sẻ nhanh tại: ${APP_LINK}`,
  },
  ask_05_habit_vs_tech: {
    title: 'Manual Word Typing vs. 1-Click Smart PE Planning?',
    shortEn: `Still sticking with manual Word templates, or ready to test a faster PE workspace? ⚡
Open PE SmartPlan 2.0 for 2 minutes and see how it feels!`,
    shortVi: `Giữ thói quen soạn tay quen thuộc hay thử để công nghệ gánh bớt giấy tờ? Mở dùng thử 2 phút để tự cảm nhận nhé! ⚡`,
    firstComment: `⚡ Take a 2-minute hands-on test drive: ${APP_LINK}\n🇻🇳 Dành 2 phút trải nghiệm trực tiếp tại: ${APP_LINK}`,
  },
  ask_06_rainy_day_class: {
    title: 'Rainy Day PE: How Do You Keep Your Class Energized?',
    shortEn: `Sudden rain before PE period! 🌧️
What’s your favorite indoor classroom activity? Share below — or try our instant Virtual PE Coach TV mode!`,
    shortVi: `Trời mưa bất chợt phải dạy GDTC trong lớp, thầy cô hay tổ chức hoạt động gì cho sôi nổi? Thử ngay chế độ Giáo viên Ảo chiếu TV!`,
    firstComment: `🌧️ Try Rainy-Day Virtual PE Coach free: ${APP_LINK}\n🇻🇳 Dùng thử ngay Giáo viên Ảo ngày mưa tại: ${APP_LINK}`,
  },

  // ===================== 8. COST & COMPARISON =====================
  cost_01_1m_static_vs_smartplan: {
    title: 'Static Copy-Paste Word Files vs. An Interactive PE Studio',
    shortEn: `Static Word files lock you into rigid, outdated pages.
An interactive PE studio lets you customize lessons, swap diagrams & create fresh visuals anytime — try it free first! ⚡`,
    shortVi: `Thay vì dùng mãi file Word tĩnh khô cứng, hãy trải nghiệm không gian soạn bài linh hoạt tự tạo sơ đồ, ảnh nét và xuất Word theo ý mình!`,
    firstComment: `⚡ Experience the interactive PE studio free: ${APP_LINK}\n🇻🇳 Trải nghiệm trực tiếp sự khác biệt ngay tại: ${APP_LINK}`,
  },
  cost_02_multiple_apps_breakdown: {
    title: 'Replace 4 Separate Tools With 1 Simple PE Workspace',
    shortEn: `Why juggle separate apps for Word tables, diagram drawing, image upscaling, and video demos? 🎯
Test everything combined inside PE SmartPlan 2.0!`,
    shortVi: `Thay vì mở rời rạc 4–5 phần mềm tốn công, mọi công cụ cho GV Thể dục đã gộp gọn trong PE SmartPlan 2.0!`,
    firstComment: `🎯 Try all tools in one workspace free: ${APP_LINK}\n🇻🇳 Dùng thử trọn bộ công cụ gộp 1 chạm tại: ${APP_LINK}`,
  },
  cost_03_market_limitations: {
    title: 'Why Generic Lesson Apps Don’t Fit PE Teachers',
    shortEn: `Generic lesson apps forget what PE actually needs: court layouts, spacing cues, safety checks & movement visuals. 🏟️
Try a tool built 100% for PE!`,
    shortVi: `Phần mềm soạn bài đại trà thiếu hẳn sơ đồ sân tập và ảnh động tác — thử ngay công cụ làm riêng 100% cho môn Thể dục!`,
    firstComment: `🏟️ Try PE SmartPlan 2.0 free right here: ${APP_LINK}\n🇻🇳 Trải nghiệm công cụ chuyên biệt cho GDTC tại: ${APP_LINK}`,
  },
  cost_04_creativity_not_copying: {
    title: 'Don’t Just Copy Lessons — Make Every Class Your Own',
    shortEn: `Great PE classes match your own court, gear, and students. ✨
Customize any unit, diagram, or game in seconds with PE SmartPlan 2.0!`,
    shortVi: `Mỗi sân trường và lớp học mỗi khác — tự do tùy biến bài dạy, sơ đồ và trò chơi theo đúng phong cách của thầy cô chỉ trong vài giây!`,
    firstComment: `✨ Customize your first PE lesson free: ${APP_LINK}\n🇻🇳 Tự tay tùy biến tiết dạy đầu tiên ngay tại: ${APP_LINK}`,
  },

  // ===================== 9. TRIAL & COLLAB =====================
  collab_01_free_120_days: {
    title: 'Try PE SmartPlan 2.0 Free — Test It on Real Classes!',
    shortEn: `Don’t just read about it — open it and test a real lesson plan today! 🎉
Free to try with zero risk. Pick your country or grade and go!`,
    shortVi: `Trăm nghe không bằng một lần tự bấm thử — mở ngay PE SmartPlan 2.0 trải nghiệm miễn phí trọn vẹn các tính năng ngay hôm nay! 🎉`,
    firstComment: `🎉 Start your free experience right here: ${APP_LINK}\n🇻🇳 Bấm trải nghiệm miễn phí ngay tại: ${APP_LINK}`,
  },
  collab_02_partner_invitation: {
    title: 'Join Us in Building Better Tools for PE Teachers Worldwide',
    shortEn: `Passionate about Physical Education? 🤝
Try PE SmartPlan 2.0 and share your ideas — we’re building this together with real PE teachers across Southeast Asia & beyond!`,
    shortVi: `Mời quý thầy cô tâm huyết cùng trải nghiệm và góp ý phát triển PE SmartPlan 2.0 vì cộng đồng Giáo viên Thể dục! 🤝`,
    firstComment: `🤝 Try the app & share your feedback here: ${APP_LINK}\n🇻🇳 Trải nghiệm và đồng hành cùng PE SmartPlan tại: ${APP_LINK}`,
  },
  collab_03_department_benefits: {
    title: 'Share With Your PE Department — Faster Prep for the Whole Team',
    shortEn: `Tag a fellow PE teacher who deserves a lighter week! 🙌
Try PE SmartPlan 2.0 together and keep your whole PE department synced and stress-free.`,
    shortVi: `Gửi tặng đồng nghiệp cùng tổ chuyên môn — cùng trải nghiệm PE SmartPlan 2.0 để cả tổ soạn bài nhẹ nhàng hơn mỗi tuần! 🙌`,
    firstComment: `🙌 Share this direct link with your PE team: ${APP_LINK}\n🇻🇳 Gửi ngay link trải nghiệm cho tổ chuyên môn: ${APP_LINK}`,
  },
  collab_04_why_try_today: {
    title: '2 Minutes to Try · Hours Saved Every Single Week',
    shortEn: `Zero cost to try, 2 minutes to explore, and hours saved every week of the school year. ⚡
Click in and export your first clean PE lesson today!`,
    shortVi: `Mất đúng 2 phút dùng thử miễn phí, tiết kiệm hàng giờ soạn giáo án mỗi tuần suốt cả năm học. Bấm thử ngay hôm nay! ⚡`,
    firstComment: `⚡ Try PE SmartPlan 2.0 in 2 minutes: ${APP_LINK}\n🇻🇳 Dành 2 phút trải nghiệm ngay tại: ${APP_LINK}`,
  },

  // ===================== 10. COMMUNITY PROJECT =====================
  comm_01_equipment_donation: {
    title: 'Community Heart: Supporting Rural Schools With PE Gear',
    shortEn: `Every child deserves joyful movement — even in under-resourced schools. ❤️
Join our PE community project sharing equipment and creative low-gear games!`,
    shortVi: `Chung tay lan tỏa niềm vui vận động và hỗ trợ dụng cụ tập luyện cho học sinh các điểm trường vùng khó khăn. ❤️`,
    firstComment: `❤️ Follow & join our PE community journey: ${APP_LINK}\n🇻🇳 Cùng đồng hành và lan tỏa yêu thương tại: ${APP_LINK}`,
  },
  comm_02_inspire_photo_video: {
    title: 'Simple Gear · Endless Heart on the School Playground',
    shortEn: `Simple cones, big smiles, unforgettable PE memories. 🌟
Share a favorite moment from your school playground in the comments!`,
    shortVi: `Thiếu dụng cụ nhưng chưa bao giờ thiếu tâm huyết! Mời thầy cô chia sẻ một khoảnh khắc đẹp trên sân tập dưới bình luận nhé! 🌟`,
    firstComment: `🌟 Drop a photo or story from your PE class below!\n🇻🇳 Mời thầy cô chia sẻ khoảnh khắc sân tập đáng nhớ bên dưới nhé!`,
  },
  comm_03_nominate_schools: {
    title: 'Know a School That Needs Basic PE Equipment?',
    shortEn: `Know a rural school where students would love extra balls, jump ropes, or cones? 🏀
Comment below to help connect them with our PE community!`,
    shortVi: `Thầy cô biết điểm trường vùng khó nào đang cần thêm bóng, dây nhảy, dụng cụ tập GDTC không? Bình luận đề cử bên dưới nhé! 🏀`,
    firstComment: `🏀 Comment school details below to connect with our community.\n🇻🇳 Thầy cô để lại tên điểm trường ở bình luận để cộng đồng cùng kết nối nhé!`,
  },
  comm_04_creative_with_less: {
    title: 'Best PE Game You Can Play With Zero Equipment?',
    shortEn: `No balls, no cones, just pure energy! 🏃‍♂️
What’s your #1 zero-equipment PE game that students always beg to play again?`,
    shortVi: `Không cần nhiều dụng cụ, trò chơi vận động nào của thầy cô khiến học trò lúc nào cũng mê tít? Chia sẻ cùng đồng nghiệp nhé! 🏃‍♂️`,
    firstComment: `🏃‍♂️ Share your go-to game below — or grab fresh ideas here: ${APP_LINK}\n🇻🇳 Bình luận trò chơi tủ của thầy cô hoặc xem thêm gợi ý tại: ${APP_LINK}`,
  },

  // ===================== 11. AI & DIGITAL ANALYSIS (SHORTENED TO EXPERIENCE-FIRST) =====================
  ai_01_world_changing_replacement: {
    title: 'AI Handles Paperwork · Teachers Lead the Playground',
    shortEn: `AI is changing every profession — and for PE teachers, it’s here to handle the boring tables while you inspire kids on the field! ⚡
Try it hands-on today.`,
    shortVi: `AI không thay thế thầy cô Thể dục — AI lo phần bảng biểu giấy tờ để thầy cô toàn tâm truyền lửa trên sân tập. Thử ngay nhé! ⚡`,
    firstComment: `⚡ Try AI built specifically for PE teachers: ${APP_LINK}\n🇻🇳 Trải nghiệm trợ lý AI thiết kế riêng cho GV GDTC tại: ${APP_LINK}`,
  },
  ai_02_two_generations_gap: {
    title: 'Easy for Veteran Teachers · Fast for New PE Coaches',
    shortEn: `Whether you’ve taught PE for 20 years or just started this semester, PE SmartPlan 2.0 feels effortless in minutes. 🤝
Open and try a lesson now!`,
    shortVi: `Thầy cô nhiều kinh nghiệm dễ thao tác, giáo viên trẻ có ngay khung chuẩn bài bản — cả hai thế hệ đều dùng mượt sau vài phút! 🤝`,
    firstComment: `🤝 Experience the simple PE workspace here: ${APP_LINK}\n🇻🇳 Mở trải nghiệm giao diện cực dễ dùng tại: ${APP_LINK}`,
  },
  ai_03_speed_admin_and_plans: {
    title: 'Too Many School Tasks? Speed Up Your PE Prep First',
    shortEn: `Between classes, reports, and school events, every saved hour matters. ⏱️
Cut your weekly PE planning time down to minutes — try it free!`,
    shortVi: `Giữa bộn bề sổ sách và giờ đứng sân, hãy để PE SmartPlan 2.0 rút ngắn việc soạn giáo án xuống chỉ còn vài phút! ⏱️`,
    firstComment: `⏱️ Save hours every week — try it free: ${APP_LINK}\n🇻🇳 Bấm trải nghiệm ngay để nhẹ việc mỗi tuần tại: ${APP_LINK}`,
  },
  ai_04_social_media_paradox: {
    title: 'Spend 3 Minutes Testing a Tool That Saves You Hours',
    shortEn: `Pause the scroll for 3 minutes — test PE SmartPlan 2.0 once and reclaim your entire Sunday evening! ⚡`,
    shortVi: `Dành đúng 3 phút bấm thử PE SmartPlan 2.0 hôm nay để tiết kiệm hàng chục tiếng soạn bài cả năm học! ⚡`,
    firstComment: `⚡ Take a 3-minute test drive right here: ${APP_LINK}\n🇻🇳 Dành 3 phút trải nghiệm ngay tại: ${APP_LINK}`,
  },
  ai_05_mindset_invest_tools: {
    title: 'Right Tools Save Your Time, Voice & Energy',
    shortEn: `Your time and health are worth far more than hours of manual formatting. 💪
Experience a smoother PE workflow — free to try right now!`,
    shortVi: `Thời gian và sức khỏe của thầy cô luôn quý giá nhất — thử ngay công cụ giúp soạn giáo án nhẹ tênh chỉ trong vài phút! 💪`,
    firstComment: `💪 Try PE SmartPlan 2.0 free today: ${APP_LINK}\n🇻🇳 Trải nghiệm công cụ tiết kiệm thời gian ngay tại: ${APP_LINK}`,
  },
  ai_06_real_digital_transformation: {
    title: 'Real Digital PE Starts With Better, Easier Daily Classes',
    shortEn: `Digital education doesn’t have to be complicated. ✨
Cleaner lessons, sharper movement visuals, and happier classes — try it in 1 click!`,
    shortVi: `Chuyển đổi số đơn giản là giáo án gọn hơn, hình ảnh nét hơn và giờ lên lớp hứng khởi hơn. Thử ngay trong 1 chạm! ✨`,
    firstComment: `✨ Experience simple digital PE tools here: ${APP_LINK}\n🇻🇳 Trải nghiệm chuyển đổi số GDTC dễ dùng tại: ${APP_LINK}`,
  },

  // ===================== 12. FOUNDER STORY & VALUE =====================
  story_01_thousand_iterations: {
    title: 'Crafted With Care So Your Lesson Prep Feels Effortless',
    shortEn: `Every button in PE SmartPlan 2.0 was refined so PE teachers can open, click, and walk out to the field ready. 🙌
Give it a try today!`,
    shortVi: `Từng chi tiết nhỏ trong PE SmartPlan 2.0 đều được chăm chút để thầy cô mở lên là soạn xong nhanh gọn. Mời thầy cô trải nghiệm! 🙌`,
    firstComment: `🙌 Try PE SmartPlan 2.0 free here: ${APP_LINK}\n🇻🇳 Trải nghiệm trực tiếp thành quả tâm huyết tại: ${APP_LINK}`,
  },
  story_02_sunday_coffee_recharge: {
    title: 'The Best Feature? A Peaceful Sunday Morning Coffee ☕',
    shortEn: `Forget staring at blank lesson tables on Sunday morning. ☕
Finish prep fast on Friday, sip your coffee in peace, and start Monday energized!`,
    shortVi: `Giá trị lớn nhất là sáng Chủ nhật được thong thả bên ly cà phê tái tạo năng lượng — giáo án để PE SmartPlan 2.0 lo gọn! ☕`,
    firstComment: `☕ Reclaim your Sunday coffee — try it free: ${APP_LINK}\n🇻🇳 Trải nghiệm để giữ trọn sáng Chủ nhật thảnh thơi tại: ${APP_LINK}`,
  },
  story_03_family_time_restored: {
    title: 'Close the Laptop Early · Spend Evenings With Family ❤️',
    shortEn: `Good teacher tools give you back dinner time and laughter with your family — not more screen time. ❤️
Try PE SmartPlan 2.0 tonight!`,
    shortVi: `Công nghệ ý nghĩa nhất khi giúp thầy cô đóng máy tính sớm hơn để trọn vẹn bữa cơm tối bên gia đình. ❤️`,
    firstComment: `❤️ Try faster PE planning tonight: ${APP_LINK}\n🇻🇳 Trải nghiệm soạn bài nhanh để nghỉ sớm tại: ${APP_LINK}`,
  },
  story_04_cost_per_lesson_analysis: {
    title: 'Everything You Need for a Complete PE Lesson — In One Click',
    shortEn: `Lesson plan + court diagram + crisp visual + Word export — all ready in one simple workspace, free to test right now! ⚡`,
    shortVi: `Giáo án + sơ đồ đội hình + hình minh họa + xuất Word chuẩn — tất cả trọn gói trong 1 nền tảng, mở lên dùng thử ngay! ⚡`,
    firstComment: `⚡ Try the complete PE lesson studio here: ${APP_LINK}\n🇻🇳 Trải nghiệm trọn gói công cụ GDTC tại: ${APP_LINK}`,
  },
  story_05_built_for_pe_teachers: {
    title: 'Tailor-Made for Physical Education Teachers',
    shortEn: `From warm-up lines to cool-down cues, every detail speaks the real language of PE teachers. 🏅
Open it and feel the difference!`,
    shortVi: `Từ khởi động, chia đội hình đến trò chơi vận động — mọi chi tiết đều "đo ni đóng giày" cho thầy cô Thể dục! 🏅`,
    firstComment: `🏅 Try the PE-first workspace free: ${APP_LINK}\n🇻🇳 Trải nghiệm không gian thiết kế riêng cho GV GDTC tại: ${APP_LINK}`,
  },
  story_06_future_multi_subject_vision: {
    title: 'Growing Stronger Every Week With PE Teachers Worldwide 🌍',
    shortEn: `Now supporting Southeast Asian & International PE curricula alongside Vietnam — and getting faster every week! 🌍
Try the newest version today.`,
    shortVi: `Liên tục nâng cấp với chương trình Đông Nam Á, Quốc tế và Việt Nam — mở trải nghiệm phiên bản mới nhất ngay hôm nay! 🌍`,
    firstComment: `🌍 Explore the latest version right here: ${APP_LINK}\n🇻🇳 Trải nghiệm ngay phiên bản mới nhất tại: ${APP_LINK}`,
  },

  // ===================== 13. TEACHER LIFE & COMMUNITY =====================
  life_01_passion_needs_stable_income: {
    title: 'Keep Your Passion Strong & Your Life Balanced 🌿',
    shortEn: `Teaching PE takes real heart — and saving hours on weekly paperwork gives you more room for health, family, and personal growth. 🌿`,
    shortVi: `Giữ lửa nghề giáo và chăm lo tốt cuộc sống gia đình — để công nghệ san sẻ bớt việc giấy tờ mỗi tuần cho thầy cô nhé! 🌿`,
    firstComment: `🌿 Free up your weekly hours — try it here: ${APP_LINK}\n🇻🇳 Tiết kiệm thời gian soạn bài mỗi tuần tại: ${APP_LINK}`,
  },
  life_02_building_channel_and_side_business: {
    title: 'Modern PE Teachers: Active on the Field & Confident Online 📱',
    shortEn: `Love sharing PE drills, sports tips, or healthy living online? 📱
Save hours on lesson prep so you have more time to create and share!`,
    shortVi: `Vừa hết mình trên sân tập vừa tự tin chia sẻ giá trị tích cực — rút gọn giờ soạn bài để có thêm thời gian sáng tạo nhé thầy cô! 📱`,
    firstComment: `📱 Try faster PE prep & visual tools here: ${APP_LINK}\n🇻🇳 Trải nghiệm bộ công cụ hỗ trợ nhanh gọn tại: ${APP_LINK}`,
  },
  life_03_authentic_group_welcome: {
    title: 'Welcome Fellow PE Teachers — Real Stories, Real Support ❤️',
    shortEn: `A warm space for PE teachers to swap drills, share playground smiles, and cheer each other on every week! ❤️
Drop a quick hello below!`,
    shortVi: `Ngôi nhà chung chân tình để quý thầy cô Thể dục chia sẻ mẹo dạy hay, chuyện sân tập và tiếp thêm năng lượng cho nhau! ❤️`,
    firstComment: `👋 Say hello & tell us what grade you teach!\n🇻🇳 Mời thầy cô để lại lời chào và khối lớp đang dạy nhé!`,
  },
  life_04_health_after_sun_and_whistle: {
    title: 'After Hours in the Sun — Rest Your Voice & Recharge 🌿',
    shortEn: `Stand in the sun with a whistle all day? Drink water, rest your voice, and skip the late-night table formatting tonight! 🌿`,
    shortVi: `Sau cả ngày đứng nắng khản giọng, thầy cô nhớ giữ gìn sức khỏe — đừng thức khuya kẻ bảng nữa, để công nghệ gánh giúp nhé! 🌿`,
    firstComment: `🌿 Wishing every PE teacher good health! Try faster prep here: ${APP_LINK}\n🇻🇳 Chúc quý thầy cô thật nhiều sức khỏe! Dùng thử trợ lý soạn bài tại: ${APP_LINK}`,
  },
  life_05_quality_over_quantity_community: {
    title: 'Real PE Colleagues Who Actually Help Each Other ❤️',
    shortEn: `Nothing beats a genuine community of PE teachers sharing real tips that work tomorrow morning on the court. ❤️
Tag a colleague who inspires you!`,
    shortVi: `Quý nhất là một cộng đồng đồng nghiệp chân thành, sẵn sàng chia sẻ mẹo hay để cùng nhau lên lớp vui hơn mỗi ngày! ❤️`,
    firstComment: `❤️ Drop a heart for awesome PE teachers everywhere!\n🇻🇳 Thả ❤️ gửi tặng những người đồng nghiệp luôn hết mình trên sân tập nhé!`,
  },
  life_06_free_time_to_grow_economy: {
    title: 'Save 5 Hours Every Week — Invest It in What Matters Most ⏰',
    shortEn: `What would you do with 5 extra hours every week? Sleep better, train, enjoy family, or start a new passion project! ⏰
Try PE SmartPlan 2.0 free today.`,
    shortVi: `Tiết kiệm 5 giờ soạn giáo án mỗi tuần để chăm sức khỏe, bên gia đình và làm thêm điều mình yêu thích. Bấm trải nghiệm ngay! ⏰`,
    firstComment: `⏰ Take back 5 hours a week — try it free: ${APP_LINK}\n🇻🇳 Bắt đầu tiết kiệm 5 giờ mỗi tuần ngay tại: ${APP_LINK}`,
  },
};
