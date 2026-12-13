/**
 * Built-in International Physical Education Academic Glossary (EN -> Plain Vietnamese)
 * Helps Vietnamese PE teachers instantly understand international PE curriculum terminology
 * (Singapore MOE, Philippines DepEd MATATAG MAPEH, Malaysia PJPK, Indonesia PJOK, IB, SHAPE)
 * in plain, everyday PE schoolyard Vietnamese — 100% offline, instant, zero API quota.
 */

export type PeGlossaryCategory = 'movement' | 'games' | 'pedagogy' | 'science';

export interface PeAcademicTerm {
  id: string;
  term: string;
  category: PeGlossaryCategory;
  /** Exact case-insensitive word/phrase patterns to detect on screen or inside selected text */
  patterns: string[];
  /** Concise Vietnamese PE equivalent */
  viShort: string;
  /** Plain-language explanation for Vietnamese PE teachers */
  viExplain: string;
  /** Concrete PE class example */
  example: string;
}

export const PE_GLOSSARY_CATEGORY_META: Record<
  PeGlossaryCategory,
  { label: string; shortLabel: string; badgeClass: string }
> = {
  movement: {
    label: 'Kỹ năng vận động & Cơ thể',
    shortLabel: 'Vận động',
    badgeClass: 'bg-sky-500/20 text-sky-200 border-sky-400/30',
  },
  games: {
    label: 'Trò chơi & Chiến thuật sân bãi',
    shortLabel: 'Trò chơi',
    badgeClass: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/30',
  },
  pedagogy: {
    label: 'Phương pháp dạy & Đánh giá',
    shortLabel: 'Sư phạm',
    badgeClass: 'bg-amber-500/20 text-amber-200 border-amber-400/30',
  },
  science: {
    label: 'Thể lực & Khung Quốc tế',
    shortLabel: 'Thể lực / Khung',
    badgeClass: 'bg-violet-500/20 text-violet-200 border-violet-400/30',
  },
};

export const PE_ACADEMIC_GLOSSARY: PeAcademicTerm[] = [
  // ===================== 1. MOVEMENT & MOTOR SKILLS =====================
  {
    id: 'fms',
    term: 'Fundamental Movement Skills (FMS)',
    category: 'movement',
    patterns: ['fundamental movement skills', 'fundamental movement', 'fms'],
    viShort: 'Kỹ năng vận động cơ bản (nền tảng)',
    viExplain:
      'Nhóm các động tác gốc mà học sinh tiểu học cần thành thạo trước khi chơi thể thao chuyên sâu, gồm 3 nhóm: di chuyển, giữ thăng bằng và điều khiển dụng cụ.',
    example: 'VD: Chạy, nhảy lò cò, giữ thăng bằng 1 chân, ném và bắt bóng.',
  },
  {
    id: 'locomotor',
    term: 'Locomotor Skills',
    category: 'movement',
    patterns: ['locomotor skills', 'locomotor'],
    viShort: 'Kỹ năng di chuyển cơ thể',
    viExplain:
      'Các động tác đưa toàn bộ cơ thể dịch chuyển từ vị trí này sang vị trí khác trên sân (hay bị Google Dịch nhầm thành "đầu máy").',
    example: 'VD: Đi thường, chạy, nhảy dây, bật nhảy 2 chân, nhảy lò cò, bước trượt ngang, phi ngựa.',
  },
  {
    id: 'non-locomotor',
    term: 'Non-Locomotor / Stability Skills',
    category: 'movement',
    patterns: ['non-locomotor', 'non locomotor', 'axial skills', 'stability skills'],
    viShort: 'Kỹ năng vận động tại chỗ & thăng bằng',
    viExplain:
      'Các động tác xoay, gập, duỗi, vươn, nghiêng hoặc giữ thăng bằng mà không cần di chuyển vị trí khỏi chỗ đứng.',
    example: 'VD: Đứng thăng bằng 1 chân, xoay khớp, gập thân, lăn người, chống đẩy giữ thân thẳng.',
  },
  {
    id: 'manipulative',
    term: 'Manipulative Skills',
    category: 'movement',
    patterns: ['manipulative skills', 'manipulative', 'object control'],
    viShort: 'Kỹ năng điều khiển dụng cụ / bóng',
    viExplain:
      'Các động tác dùng tay, chân hoặc vợt để tác động và kiểm soát đồ vật (hay bị dịch máy nhầm là "kỹ năng thao túng").',
    example: 'VD: Ném bóng, bắt bóng, đá bóng, dẫn bóng, đánh cầu lông, tâng cầu.',
  },
  {
    id: 'spatial-awareness',
    term: 'Spatial Awareness',
    category: 'movement',
    patterns: ['spatial awareness', 'personal space', 'general space'],
    viShort: 'Nhận thức không gian sân tập',
    viExplain:
      'Khả năng học sinh biết mình đang đứng ở đâu so với bạn bè, đường biên và dụng cụ để di chuyển không va chạm nhau.',
    example: 'VD: Chạy tự do trong sân rộng mà không đụng vai bạn (giữ "khoảng không cá nhân").',
  },
  {
    id: 'agility',
    term: 'Agility',
    category: 'movement',
    patterns: ['agility'],
    viShort: 'Sự nhanh nhẹn & đổi hướng linh hoạt',
    viExplain:
      'Khả năng tăng tốc, phanh lại và đổi hướng di chuyển thật nhanh mà vẫn giữ được thăng bằng cơ thể.',
    example: 'VD: Chạy luồn cọc zíc-zắc, chạy con thoi nhặt bóng, né người khi chơi đuổi bắt.',
  },
  {
    id: 'coordination',
    term: 'Coordination / Bilateral Coordination',
    category: 'movement',
    patterns: ['bilateral coordination', 'hand-eye coordination', 'coordination'],
    viShort: 'Khả năng phối hợp vận động',
    viExplain:
      'Sự kết hợp nhịp nhàng giữa tay – chân – mắt cùng lúc để thực hiện động tác mượt mà, đúng nhịp.',
    example: 'VD: Phối hợp đánh tay khi chạy, vừa nhìn bóng vừa đưa tay ra bắt, nhảy bật tách – chụm chân.',
  },
  {
    id: 'proprioception',
    term: 'Proprioception / Kinesthetic Awareness',
    category: 'movement',
    patterns: ['proprioception', 'kinesthetic', 'kinaesthetic'],
    viShort: 'Cảm giác cơ thể & cảm nhận động tác',
    viExplain:
      'Khả năng tự cảm nhận vị trí tay chân và tư thế của mình ngay cả khi không nhìn xuống gương hay mặt đất.',
    example: 'VD: Nhắm mắt đứng 1 chân vẫn giữ thăng bằng, hoặc tự biết lưng mình đang thẳng hay cong.',
  },
  {
    id: 'core-stability',
    term: 'Core / Core Stability',
    category: 'movement',
    patterns: ['core stability', 'core strength', 'core'],
    viShort: 'Cơ trọng tâm (bụng – lưng dưới – hông)',
    viExplain:
      'Nhóm cơ vùng giữa thân người giúp giữ cột sống vững chắc, truyền lực tốt và chống chấn thương khi chạy nhảy.',
    example: 'VD: Tư thế Plank (chống khuỷu tay thẳng người), gập bụng, giữ thân thẳng khi bật nhảy.',
  },
  {
    id: 'posture-alignment',
    term: 'Posture & Body Alignment',
    category: 'movement',
    patterns: ['body alignment', 'alignment', 'posture'],
    viShort: 'Tư thế chuẩn & sự thẳng hàng cơ thể',
    viExplain:
      'Cách sắp xếp đầu, vai, lưng, hông và đầu gối đúng trục tự nhiên để động tác đẹp, khỏe và tránh đau khớp.',
    example: 'VD: Khi tiếp đất, đầu gối hơi khuỵu hướng thẳng mũi chân (không chụm gối vào trong).',
  },
  {
    id: 'mobility-flexibility',
    term: 'Mobility & Flexibility',
    category: 'movement',
    patterns: ['mobility', 'flexibility'],
    viShort: 'Độ linh hoạt khớp & độ mềm dẻo cơ',
    viExplain:
      'Flexibility là độ dẻo giãn của cơ bắp; Mobility là khả năng cử động khớp trơn tru trong toàn bộ biên độ vận động.',
    example: 'VD: Xoay khớp vai rộng (mobility), ngồi gập thân chạm mũi chân (flexibility).',
  },
  {
    id: 'dynamic-static',
    term: 'Dynamic vs. Static Stretching',
    category: 'movement',
    patterns: ['dynamic stretching', 'static stretching', 'dynamic warm-up', 'dynamic', 'static'],
    viShort: 'Giãn cơ động (khởi động) & Giãn cơ tĩnh (thả lỏng)',
    viExplain:
      'Dynamic là kéo giãn kết hợp chuyển động nhẹ dùng ở phần Khởi động để làm nóng cơ; Static là giữ nguyên tư thế kéo giãn 15–30 giây ở phần Thả lỏng cuối tiết.',
    example: 'VD: Đá lăng chân, bước chùng gối xoay thân (Dynamic); đứng ép dẻo đùi giữ 20 giây (Static).',
  },
  {
    id: 'stride-cadence-pacing',
    term: 'Stride, Cadence & Pacing',
    category: 'movement',
    patterns: ['cadence', 'stride', 'pacing'],
    viShort: 'Độ dài bước chạy, Tần số bước & Phân phối sức',
    viExplain:
      'Stride là độ dài sải chân; Cadence là số bước chân mỗi phút (tần số bước); Pacing là biết chia đều tốc độ để không bị hụt hơi sớm.',
    example: 'VD: Chạy bền 400m giữ nhịp thở đều (pacing), không chạy nước rút hết sức ngay 50m đầu.',
  },
  {
    id: 'flexion-extension',
    term: 'Flexion & Extension',
    category: 'movement',
    patterns: ['flexion', 'extension'],
    viShort: 'Gập khớp (Flexion) & Duỗi khớp (Extension)',
    viExplain:
      'Thuật ngữ giải phẫu vận động cơ bản: Flexion là thu hẹp góc khớp (co/gập tay, khuỵu gối); Extension là mở rộng góc khớp (duỗi thẳng tay/chân).',
    example: 'VD: Khuỵu gối lấy đà (knee flexion) rồi bật mạnh duỗi thẳng chân (knee extension).',
  },
  {
    id: 'plyometrics',
    term: 'Plyometrics',
    category: 'movement',
    patterns: ['plyometric', 'plyometrics'],
    viShort: 'Bài tập sức mạnh bật nhảy',
    viExplain:
      'Các bài tập bật nhảy liên tục tận dụng lực đàn hồi của cơ bắp để tăng sức bật, tốc độ và sự bùng nổ.',
    example: 'VD: Bật cóc, nhảy qua vạch/rào thấp liên tiếp, nhảy bật cao tại chỗ.',
  },

  // ===================== 2. GAMES & TACTICS =====================
  {
    id: 'invasion-games',
    term: 'Invasion Games',
    category: 'games',
    patterns: ['invasion games', 'invasion game', 'invasion'],
    viShort: 'Trò chơi đối kháng xâm nhập sân',
    viExplain:
      'Nhóm môn thể thao mà hai đội cùng tranh quyền kiểm soát bóng và tiến vào phần sân đối phương để ghi điểm (hay bị dịch máy nhầm là "trò chơi xâm lược").',
    example: 'VD: Bóng đá, bóng rổ, bóng ném, bóng chuyền hơi biến thể, cướp cờ, ném bóng vào vùng đích.',
  },
  {
    id: 'net-wall-games',
    term: 'Net / Wall Games',
    category: 'games',
    patterns: ['net/wall', 'net and wall', 'net-wall'],
    viShort: 'Nhóm môn đánh qua lưới hoặc vào tường',
    viExplain:
      'Các môn hai bên đứng cách nhau bởi tấm lưới (hoặc cùng đánh vào tường), mục tiêu đưa bóng/cầu sang sân đối phương sao cho khó đỡ nhất.',
    example: 'VD: Cầu lông, bóng chuyền, đá cầu, bóng bàn, ném bắt qua lưới.',
  },
  {
    id: 'striking-fielding',
    term: 'Striking & Fielding Games',
    category: 'games',
    patterns: ['striking and fielding', 'striking/fielding', 'striking & fielding', 'fielding', 'striking'],
    viShort: 'Nhóm trò chơi Đánh bóng – Bắt/Phòng thủ',
    viExplain:
      'Một đội thực hiện đánh hoặc đá bóng đi xa để chạy ghi điểm, đội còn lại dàn quân trên sân bắt bóng và chuyền về chặn đối thủ.',
    example: 'VD: Bóng chày mềm (T-ball), đá bóng chạy gôn (Kickball), đánh bóng ném đích.',
  },
  {
    id: 'target-games',
    term: 'Target Games',
    category: 'games',
    patterns: ['target games', 'target game'],
    viShort: 'Trò chơi ném / đưa bóng trúng mục tiêu',
    viExplain:
      'Nhóm trò chơi rèn sự chính xác, điều chỉnh lực và hướng để đưa bóng, vòng hoặc cầu trúng vào ô điểm cố định.',
    example: 'VD: Ném bóng trúng đích, bowling mini, ném vòng vào cọc, đá bóng trúng mục tiêu.',
  },
  {
    id: 'small-sided-games',
    term: 'Small-Sided Games (SSG)',
    category: 'games',
    patterns: ['small-sided games', 'small-sided', 'small sided', 'ssg'],
    viShort: 'Trò chơi thi đấu thu nhỏ ít người (3v3, 4v4)',
    viExplain:
      'Chia sân nhỏ và giảm số người mỗi đội thay vì đá 11v11, giúp TẤT CẢ học sinh đều được chạm bóng nhiều và tham gia tích cực.',
    example: 'VD: Chia lớp thành 4 sân nhỏ đá bóng 4 đấu 4 trong 5 phút thay vì 1 sân lớn đứng chờ bóng.',
  },
  {
    id: 'tgfu',
    term: 'TGfU (Teaching Games for Understanding)',
    category: 'games',
    patterns: ['tgfu', 'teaching games for understanding', 'game-based'],
    viShort: 'Dạy trò chơi theo hướng hiểu chiến thuật',
    viExplain:
      'Phương pháp quốc tế rất phổ biến: cho học sinh chơi trò chơi thu nhỏ TRƯỚC để tự hiểu "tại sao cần chuyền/di chuyển", sau đó mới tách ra tập kỹ thuật rồi quay lại chơi.',
    example: 'VD: Cho chơi 3v3 giữ bóng → HS thấy khó chuyền → GV dừng lại hướng dẫn kỹ thuật chuyền → chơi lại tốt hơn hẳn.',
  },
  {
    id: 'tactical-awareness',
    term: 'Tactical Awareness',
    category: 'games',
    patterns: ['tactical awareness', 'tactical'],
    viShort: 'Tư duy chiến thuật trên sân',
    viExplain:
      'Khả năng quan sát tình huống và chọn cách xử lý thông minh: lúc nào nên chuyền, lúc nào dẫn bóng, đứng ở đâu để nhận bóng thoáng nhất.',
    example: 'VD: Học sinh biết di chuyển ra khoảng trống thay vì chạy túm tụm lại một chỗ quanh quả bóng.',
  },
  {
    id: 'possession-transition',
    term: 'Possession & Transition',
    category: 'games',
    patterns: ['possession', 'transition', 'off-the-ball'],
    viShort: 'Giữ bóng (Possession) & Chuyển trạng thái (Transition)',
    viExplain:
      'Possession là đội giữ được quyền kiểm soát bóng; Transition là khoảnh khắc đổi nhanh từ tấn công sang phòng thủ (hoặc ngược lại) ngay khi mất/cướp được bóng; Off-the-ball là di chuyển khi không cầm bóng.',
    example: 'VD: Vừa chuyền bóng xong phải chạy chỗ ngay (off-the-ball); vừa mất bóng phải lùi về kèm người ngay (transition).',
  },
  {
    id: 'circuit-station',
    term: 'Circuit Training & Station Rotation',
    category: 'games',
    patterns: ['station rotation', 'circuit training', 'circuit', 'station'],
    viShort: 'Tập luyện theo trạm (luân phiên các góc tập)',
    viExplain:
      'Chia sân thành 4–6 trạm bài tập khác nhau; mỗi nhóm tập ở 1 trạm trong 1–2 phút rồi nghe còi xoay vòng sang trạm tiếp theo. Rất hiệu quả khi lớp đông và ít dụng cụ.',
    example: 'VD: Trạm 1 nhảy dây, Trạm 2 bật ô, Trạm 3 chuyền bóng tường, Trạm 4 giữ thăng bằng — xoay vòng sau mỗi 90 giây.',
  },

  // ===================== 3. PEDAGOGY & ASSESSMENT =====================
  {
    id: 'differentiation',
    term: 'Differentiation',
    category: 'pedagogy',
    patterns: ['differentiation', 'differentiated'],
    viShort: 'Phân hóa theo trình độ học sinh',
    viExplain:
      'Điều chỉnh độ khó, khoảng cách, cỡ bóng hoặc luật chơi ngay trong cùng một tiết để học sinh yếu làm được và học sinh khá giỏi vẫn có thử thách.',
    example: 'VD: Ném bóng vào rổ — HS mới tập đứng gần 2m dùng bóng nhẹ; HS giỏi đứng xa 4m và có người cản.',
  },
  {
    id: 'scaffolding',
    term: 'Scaffolding & Progression',
    category: 'pedagogy',
    patterns: ['scaffolding', 'progression'],
    viShort: 'Dẫn dắt từng bước từ dễ đến khó',
    viExplain:
      'Chia nhỏ kỹ năng thành các bậc tăng dần (tại chỗ → di chuyển chậm → kết hợp trò chơi) để học sinh tiến bộ chắc chắn (Google hay dịch nhầm Scaffolding là "giàn giáo").',
    example: 'VD: Bước 1: Tự tung bắt bóng → Bước 2: Chuyền đôi khoảng cách 2m → Bước 3: Chuyền kết hợp di chuyển.',
  },
  {
    id: 'emerging-proficient-advanced',
    term: 'Emerging · Proficient · Advanced',
    category: 'pedagogy',
    patterns: ['emerging', 'proficient', 'advanced', 'mastery'],
    viShort: '3 mức độ năng lực: Mới bắt đầu · Đạt chuẩn · Nâng cao',
    viExplain:
      'Thang phân loại mức đạt của học sinh trong giáo án quốc tế (tương đương Chưa hoàn thành / Hoàn thành / Hoàn thành tốt ở Việt Nam). Mastery là mức làm chủ thành thạo.',
    example: 'VD: Emerging (cần hỗ trợ), Proficient (thực hiện đúng nhịp kỹ thuật), Advanced (vận dụng linh hoạt khi thi đấu).',
  },
  {
    id: 'teaching-cues',
    term: 'Teaching Cues / Movement Cues',
    category: 'pedagogy',
    patterns: ['teaching cues', 'movement cues', 'cues', 'cue'],
    viShort: 'Từ khóa khẩu lệnh gợi nhớ động tác',
    viExplain:
      'Những cụm từ cực ngắn 2–4 chữ giáo viên hô to trên sân để học sinh nhớ ngay kỹ thuật chuẩn mà không cần giảng dài dòng.',
    example: 'VD: "Mắt nhìn bóng – Tay tạo phễu – Ôm vào ngực!" hoặc "Khuỵu gối – Vung tay – Tiếp đất êm!".',
  },
  {
    id: 'formative-summative-rubric',
    term: 'Formative / Summative Assessment & Rubric',
    category: 'pedagogy',
    patterns: ['formative assessment', 'summative assessment', 'formative', 'summative', 'rubric', 'peer assessment', 'self-assessment'],
    viShort: 'Đánh giá thường xuyên, Định kỳ & Bảng tiêu chí (Rubric)',
    viExplain:
      'Formative là quan sát, sửa sai ngay trong giờ học (đánh giá thường xuyên); Summative là kiểm tra chốt cuối chủ đề/học kỳ; Rubric là bảng mô tả rõ các mức điểm để chấm công bằng.',
    example: 'VD: Cuối giờ cho HS tự giơ ngón tay cái tự đánh giá (Self-assessment) hoặc 2 bạn chấm chéo nhau theo bảng tiêu chí (Peer assessment + Rubric).',
  },
  {
    id: 'debrief-reflection',
    term: 'Cool-Down, Debrief & Reflection',
    category: 'pedagogy',
    patterns: ['cool-down', 'cool down', 'debrief', 'reflection'],
    viShort: 'Thả lỏng hồi tĩnh & Tổng kết – Tự nhận xét cuối tiết',
    viExplain:
      'Cool-down là thả lỏng hạ nhịp tim; Debrief là 2–3 phút giáo viên đặt câu hỏi gợi mở để học sinh tự đúc kết bài học và thái độ chơi đẹp (Reflection).',
    example: 'VD: "Hôm nay đội nào phối hợp tốt nhất? Nhờ bí quyết gì mà đội con chuyền bóng ít bị mất?"',
  },
  {
    id: 'inclusion-adaptive',
    term: 'Inclusive PE / Adaptive PE',
    category: 'pedagogy',
    patterns: ['inclusive pe', 'adaptive pe', 'inclusion', 'adaptive'],
    viShort: 'GDTC hòa nhập (hỗ trợ HS đặc biệt / thể lực yếu)',
    viExplain:
      'Cách điều chỉnh hoạt động để học sinh khuyết tật, học sinh sức khỏe yếu hoặc nhút nhát đều được tham gia an toàn và vui vẻ cùng cả lớp.',
    example: 'VD: Cho phép bóng nảy 1 lần trước khi bắt, dùng bóng xốp mềm nhẹ hơn, hoặc giao vai trò trọng tài/đếm điểm luân phiên.',
  },
  {
    id: 'physical-literacy',
    term: 'Physical Literacy',
    category: 'pedagogy',
    patterns: ['physical literacy'],
    viShort: 'Năng lực & Văn hóa vận động suốt đời',
    viExplain:
      'Không chỉ là tập cho khỏe trong tiết học, mà giúp học sinh có đủ động lực, sự tự tin, kỹ năng và hiểu biết để yêu thích vận động cả đời.',
    example: 'VD: Học sinh biết tự chọn môn thể thao phù hợp và chủ động tập luyện ngoài giờ học.',
  },
  {
    id: 'strand-competency',
    term: 'Strand, Domain & Competency',
    category: 'pedagogy',
    patterns: ['strand', 'competency', 'competencies', 'learning outcome', 'learning outcomes', 'skill exploration'],
    viShort: 'Mạch nội dung (Strand), Năng lực (Competency) & Yêu cầu cần đạt',
    viExplain:
      'Strand là mạch nội dung lớn của chương trình (như Mạch Vận động cơ bản, Mạch Thể thao, Mạch Sức khỏe); Learning Outcomes là Yêu cầu cần đạt sau tiết học.',
    example: 'VD: Mạch kiến thức Thể thao tự chọn → Yêu cầu cần đạt: Thực hiện được động tác chuyền bóng bằng 2 tay trước ngực.',
  },
  {
    id: 'warm-up-safety',
    term: 'Warm-Up & Safety Protocol',
    category: 'pedagogy',
    patterns: ['warm-up', 'warm up', 'safety protocol', 'safety notes'],
    viShort: 'Khởi động & Quy tắc an toàn sân tập',
    viExplain:
      'Warm-up là làm nóng cơ khớp, tăng dần nhịp tim trước khi vào bài chính; Safety Protocol là các bước kiểm tra sân bãi, giày dép, khoảng cách và quy định dừng ngay khi nghe còi.',
    example: 'VD: Kiểm tra mặt sân khô ráo, không đá sỏi; quy ước "1 tiếng còi dài = dừng đứng yên, đặt bóng xuống chân".',
  },

  // ===================== 4. EXERCISE SCIENCE & INTERNATIONAL FRAMEWORKS =====================
  {
    id: 'rpe',
    term: 'RPE (Rate of Perceived Exertion)',
    category: 'science',
    patterns: ['rate of perceived exertion', 'rpe'],
    viShort: 'Thang tự cảm nhận mức độ mệt (1–10)',
    viExplain:
      'Cách cực dễ để học sinh tự đo lượng vận động mà không cần máy đo nhịp tim: 1–3 là rất nhẹ, 4–6 là vừa sức (nói chuyện được), 7–8 là khá mệt (thở gấp), 9–10 là gắng sức tối đa.',
    example: 'VD: Sau bài chạy, GV hỏi: "Cả lớp giơ ngón tay cho thầy biết mức độ mệt RPE của mình từ 1 đến 10!"',
  },
  {
    id: 'fitt',
    term: 'FITT Principle',
    category: 'science',
    patterns: ['fitt principle', 'fitt'],
    viShort: 'Nguyên tắc lập kế hoạch tập luyện F.I.T.T',
    viExplain:
      '4 yếu tố chỉnh lượng vận động trong GDTC quốc tế: F (Frequency – số buổi/tuần), I (Intensity – độ nặng/nhẹ), T (Time – thời gian tập), T (Type – loại hình bài tập).',
    example: 'VD: Tập chạy bền 3 buổi/tuần (F), mức vừa sức RPE 5–6 (I), mỗi lần 20 phút (T), chạy bộ/nhảy dây (T).',
  },
  {
    id: 'mvpa',
    term: 'MVPA (Moderate-to-Vigorous Physical Activity)',
    category: 'science',
    patterns: ['mvpa', 'moderate-to-vigorous'],
    viShort: 'Thời gian vận động mức trung bình đến mạnh',
    viExplain:
      'Tiêu chuẩn quốc tế khuyến nghị học sinh nên vận động tích cực ít nhất 50% thời lượng tiết GDTC (hạn chế để học sinh xếp hàng đứng chờ quá lâu).',
    example: 'VD: Thiết kế chia nhiều nhóm nhỏ tập cùng lúc để tăng MVPA thay vì xếp 1 hàng dài 35 em chờ từng em lên tập.',
  },
  {
    id: 'aerobic-endurance',
    term: 'Aerobic / Cardiovascular Endurance',
    category: 'science',
    patterns: ['cardiovascular endurance', 'aerobic', 'anaerobic', 'endurance'],
    viShort: 'Sức bền tim mạch – hô hấp (ưa khí / yếm khí)',
    viExplain:
      'Aerobic là vận động nhịp nhàng kéo dài cần nhiều oxy (chạy bền, nhảy dây đều nhịp) giúp tim phổi khỏe; Anaerobic là bứt tốc ngắn cực mạnh trong vài giây (chạy 30m, bật xa).',
    example: 'VD: Chạy bền 5 phút rèn sức bền tim mạch (Aerobic); chạy nước rút 30m rèn sức nhanh (Anaerobic).',
  },
  {
    id: 'sea-moe',
    term: 'Singapore MOE PE & 21CC',
    category: 'science',
    patterns: ['singapore moe', '21cc', 'moe pe'],
    viShort: 'Chương trình GDTC Bộ Giáo dục Singapore',
    viExplain:
      'Khung GDTC chuẩn Singapore tập trung vào 3 trụ cột: Kỹ năng vận động, Sức khỏe an toàn và Hoạt động ngoài trời, gắn với Năng lực thế kỷ 21 (21CC).',
    example: 'VD: Giáo án Singapore luôn nhấn mạnh kỹ năng làm việc nhóm, tự quản lý sức khỏe và kỹ năng ứng xử trên sân.',
  },
  {
    id: 'sea-mapeh',
    term: 'Philippines DepEd MATATAG / MAPEH',
    category: 'science',
    patterns: ['matatag', 'mapeh', 'deped'],
    viShort: 'Chương trình GDTC mới của Bộ GD Philippines',
    viExplain:
      'MAPEH là cụm môn tích hợp Âm nhạc – Mỹ thuật – Thể chất – Sức khỏe (Music, Arts, PE, Health); MATATAG là chương trình cải cách mới nhất tinh gọn và chú trọng thực hành.',
    example: 'VD: Giáo án Philippines thường gắn vận động với trò chơi dân gian (Laro ng Lahi) và giáo dục sức khỏe.',
  },
  {
    id: 'sea-pjpk-pjok',
    term: 'Malaysia PJPK & Indonesia PJOK (Kurikulum Merdeka)',
    category: 'science',
    patterns: ['pjpk', 'pjok', 'kurikulum merdeka', 'kpm'],
    viShort: 'Tên môn GDTC chính thức của Malaysia & Indonesia',
    viExplain:
      'PJPK (Pendidikan Jasmani & Pendidikan Kesihatan) là môn GDTC & Sức khỏe của Malaysia; PJOK (Pendidikan Jasmani, Olahraga & Kesehatan) là môn GDTC thuộc Chương trình Tự chủ Kurikulum Merdeka của Indonesia.',
    example: 'VD: Dùng để đối chiếu phân phối chương trình GDTC chuẩn trong khu vực Đông Nam Á.',
  },
  {
    id: 'ib-shape',
    term: 'IB PYP / MYP & SHAPE America',
    category: 'science',
    patterns: ['ib pyp', 'ib myp', 'shape america', 'shape'],
    viShort: 'Chuẩn GDTC Trường Quốc tế (IB & Hoa Kỳ)',
    viExplain:
      'IB PYP (Tiểu học) và IB MYP (THCS) là chương trình Tú tài Quốc tế dạy theo hướng truy vấn (Inquiry); SHAPE America là bộ chuẩn GDTC quốc gia hàng đầu của Mỹ.',
    example: 'VD: Giáo án chuẩn IB thường có câu hỏi định hướng để học sinh tự khám phá kỹ thuật và suy ngẫm cuối buổi.',
  },
];

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const COMPILED_TERM_REGEXES: Array<{ item: PeAcademicTerm; regexes: RegExp[] }> =
  PE_ACADEMIC_GLOSSARY.map((item) => ({
    item,
    regexes: item.patterns.map((p) => new RegExp(`\\b${escapeRegex(p)}\\b`, 'i')),
  }));

/** Finds all international PE academic terms mentioned inside any text passage */
export function findAcademicTermsInText(text: string, maxResults = 16): PeAcademicTerm[] {
  const clean = (text || '').trim();
  if (!clean) return [];
  const found: PeAcademicTerm[] = [];
  const seen = new Set<string>();
  for (const entry of COMPILED_TERM_REGEXES) {
    if (seen.has(entry.item.id)) continue;
    if (entry.regexes.some((re) => re.test(clean))) {
      seen.add(entry.item.id);
      found.push(entry.item);
      if (found.length >= maxResults) break;
    }
  }
  return found;
}

/** Checks if a short user query directly matches one specific academic term */
export function findExactAcademicTerm(text: string): PeAcademicTerm | null {
  const norm = (text || '').trim().toLowerCase().replace(/[.:,;!?]+$/g, '');
  if (!norm || norm.length > 60) return null;
  for (const item of PE_ACADEMIC_GLOSSARY) {
    if (
      item.term.toLowerCase() === norm ||
      item.patterns.some((p) => p.toLowerCase() === norm)
    ) {
      return item;
    }
  }
  return null;
}

/** Scans the visible app DOM (excluding the translator UI itself) for academic PE terms on screen */
export function scanVisibleScreenForAcademicTerms(): PeAcademicTerm[] {
  if (typeof document === 'undefined') return [];
  const root = document.querySelector('main') || document.body;
  if (!root) return [];

  const chunks: string[] = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      const parent = node.parentElement;
      if (!parent) return NodeFilter.FILTER_REJECT;
      if (
        parent.closest(
          '[data-pe-translator-ui="true"], [data-pe-inline-vi="true"], script, style, noscript, svg'
        )
      ) {
        return NodeFilter.FILTER_REJECT;
      }
      const txt = (node.textContent || '').trim();
      if (txt.length < 3) return NodeFilter.FILTER_SKIP;
      return NodeFilter.FILTER_ACCEPT;
    },
  });

  let totalLen = 0;
  let current = walker.nextNode();
  while (current && totalLen < 45000) {
    const txt = (current.textContent || '').trim();
    chunks.push(txt);
    totalLen += txt.length + 1;
    current = walker.nextNode();
  }

  return findAcademicTermsInText(chunks.join(' \n '), 40);
}
