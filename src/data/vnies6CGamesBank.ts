/**
 * Official Reference Data from:
 * "Tài liệu hướng dẫn Phương pháp dạy học môn Giáo dục thể chất cấp Tiểu học theo Chiến lược 6C"
 * Viện Khoa học Giáo dục Việt Nam (VNIES) & Dự án Năng động cùng thể thao (Nike Việt Nam), 2021 (144 trang).
 * Nhóm tác giả: Lê Anh Vinh, Lý Quốc Biên, Nguyễn Mạnh Tuấn, Nguyễn Đức Quang,
 * Đỗ Đức Lân, Nguyễn Thu Huyền, Bùi Thị Diển, Đào Văn Toàn.
 */

export const VNIES_6C_HANDBOOK_META = {
  title: 'Tài liệu hướng dẫn Phương pháp dạy học môn GDTC cấp Tiểu học theo Chiến lược 6C',
  publisher: 'Viện Khoa học Giáo dục Việt Nam (VNIES) & Dự án Năng động cùng thể thao (Nike Việt Nam)',
  authors: 'Lê Anh Vinh, Lý Quốc Biên, Nguyễn Mạnh Tuấn, Nguyễn Đức Quang, Đỗ Đức Lân, Nguyễn Thu Huyền, Bùi Thị Diển, Đào Văn Toàn',
  totalPages: 144,
  totalGames: 40,
  pdfUrl: '/assets/aistudio/Sach-6CS-Nike-2021_ad143e49.pdf',
  goldenRule: 'Nói ít, thực hành nhiều: thời gian GV hướng dẫn < 20% tiết học, thời gian HS hoạt động > 80% thời lượng (tr. 17).'
} as const;

export type Vnies6CGameCategory =
  | 'opening'
  | 'dhdn'
  | 'bai_the_duc'
  | 'tu_the_knvd'
  | 'the_thao_tu_chon'
  | 'cooldown';

export interface Vnies6CGameItem {
  id: string;
  name: string;
  category: Vnies6CGameCategory;
  categoryLabel: string;
  minGrade: number;
  maxGrade: number;
  duration: string;
  pageRef: number;
  purpose: string;
  equipment: string;
  howToPlay: string;
  sixCHighlights: Array<{
    cKey: 'Confidence' | 'Contribution' | 'Celebration' | 'Choice' | 'Clear/Concise' | 'Connection';
    label: string;
    technique: string;
  }>;
  lifeApplication: string;
}

export const VNIES_6C_CATEGORY_META: Record<
  Vnies6CGameCategory,
  { label: string; shortLabel: string; duration: string; count: number }
> = {
  opening: {
    label: '4.4.1. Trò chơi Hoạt động Mở đầu',
    shortLabel: 'Mở đầu',
    duration: '3–4 phút',
    count: 5
  },
  dhdn: {
    label: '4.4.2.1. Đội hình đội ngũ',
    shortLabel: 'Đội hình đội ngũ',
    duration: '8–10 phút',
    count: 4
  },
  bai_the_duc: {
    label: '4.4.2.2. Bài tập thể dục',
    shortLabel: 'Bài tập thể dục',
    duration: '8–10 phút',
    count: 4
  },
  tu_the_knvd: {
    label: '4.4.2.3. Tư thế & Kĩ năng vận động cơ bản',
    shortLabel: 'Tư thế & KNVĐ',
    duration: '2–4 phút',
    count: 8
  },
  the_thao_tu_chon: {
    label: '4.4.2.4. Thể thao tự chọn (Bóng rổ, Bóng đá, Đá cầu, Chạy)',
    shortLabel: 'Thể thao tự chọn',
    duration: '8–10 phút',
    count: 15
  },
  cooldown: {
    label: '4.4.3. Trò chơi Thả lỏng, Hồi tĩnh',
    shortLabel: 'Thả lỏng – Hồi tĩnh',
    duration: '2–3 phút',
    count: 4
  }
};

export interface Vnies6CPhaseGuide {
  phaseId: 'hd1' | 'hd2' | 'hd3' | 'hd4';
  title: string;
  durationHint: string;
  pageRef: string;
  key6C: string[];
  techniques: string[];
}

export const VNIES_6C_PHASE_GUIDES: Vnies6CPhaseGuide[] = [
  {
    phaseId: 'hd1',
    title: 'HĐ1: Mở đầu',
    durationHint: '5–6 phút (hoặc lồng ghép 10 phút đầu tiết)',
    pageRef: 'tr. 28–29',
    key6C: ['Connection (Gắn kết)', 'Confidence (Tự tin)', 'Contribution (Đóng góp)'],
    techniques: [
      'Dùng khẩu lệnh "hô – ứng; hỏi – đáp" khuấy động ("Vỗ tay 1 lần/2 lần", "Tay đâu tay đâu?", "Ai muốn chơi trò chơi?") tạo không khí gắn kết.',
      'Giao lưu gần gũi: hỏi thăm sức khỏe, tâm trạng, gọi tên HS để các em thấy được quan tâm.',
      'Tổ chức trò chơi tập thể làm nóng (Mèo đuổi chuột, Tín hiệu đèn giao thông, Tránh chướng ngại vật…), động viên HS chưa tốt và giao HS tự điều hành khi đã quen.'
    ]
  },
  {
    phaseId: 'hd2',
    title: 'HĐ2: Hình thành kiến thức mới',
    durationHint: '8–9 phút (nói < 20%, thực hành > 80%)',
    pageRef: 'tr. 30–31',
    key6C: ['Clear/Concise (Rõ ràng/Súc tích)', 'Choice (Lựa chọn)', 'Confidence (Tự tin)', 'Celebration (Công nhận)'],
    techniques: [
      'Để HS tự quan sát tranh SGK, tự khám phá và thử thực hiện động tác theo ý hiểu trước; sau đó GV mới khái quát hóa ngắn gọn trọng tâm kỹ thuật.',
      'Tổ chức chuỗi câu hỏi – đáp gợi mở ("Em đã làm bằng cách nào?") giúp HS tự tin, rút ngắn thời gian giảng giải.',
      'Công nhận, khen ngợi có chủ đích từng đóng góp tốt của cá nhân và tổ ngay sau phần khám phá/trình diễn.'
    ]
  },
  {
    phaseId: 'hd3',
    title: 'HĐ3: Tập luyện & Trò chơi vận động',
    durationHint: '18–19 phút (> 80% thời lượng vận động)',
    pageRef: 'tr. 32–33, 40–47',
    key6C: ['Contribution (Đóng góp)', 'Choice (Lựa chọn)', 'Confidence (Tự tin)', 'Celebration (Công nhận)', 'Connection (Gắn kết)'],
    techniques: [
      'Sắp xếp xen kẽ HS tập tốt với HS tập chưa tốt để hỗ trợ lẫn nhau; không để bất kì HS nào đứng ngoài cuộc.',
      'Giao "việc chung": chuẩn bị dụng cụ, xếp marker/nấm, làm tổ trưởng, trọng tài giám sát, quản trò.',
      'Trao quyền lựa chọn chiến thuật đội, cách vượt chướng ngại vật (nhảy, bước, vòng, chui), cự ly phù hợp thể trạng.',
      'GV cùng tham gia chơi hoặc đi gần đập tay khen ngợi ("Tốt lắm", "Rất giỏi"); phân tích vì sao đội thắng và động viên đội chưa thắng.'
    ]
  },
  {
    phaseId: 'hd4',
    title: 'HĐ4: Vận dụng, mở rộng & Hồi tĩnh',
    durationHint: '4–5 phút',
    pageRef: 'tr. 34, 39, 132–139',
    key6C: ['Choice (Lựa chọn)', 'Connection (Gắn kết)', 'Celebration (Công nhận)'],
    techniques: [
      'Lồng ghép trò chơi hồi tĩnh nhẹ nhàng (Bóng xì hơi, Chim bay cò bay, Phép lịch sự, Chim đầu đàn) đưa cơ thể về trạng thái thư giãn.',
      'Xây dựng câu hỏi/tình huống giả định đời sống; để HS tự lựa chọn hình thức, thời gian, địa điểm tự tập ngoài giờ (cùng bạn giờ ra chơi hoặc bố mẹ, anh chị em ở nhà).',
      'Tạo điều kiện để HS tự nhận xét và nhận xét bạn; GV dùng lời nói thân thiện, vui vẻ, công nhận nỗ lực của cả lớp.'
    ]
  }
];

export const VNIES_6C_GAMES_BANK: Vnies6CGameItem[] = [
  // ==================== 4.4.1. MỞ ĐẦU (5 trò chơi) ====================
  {
    id: 'vnies_open_1',
    name: 'Tránh chướng ngại vật',
    category: 'opening',
    categoryLabel: 'Mở đầu',
    minGrade: 1,
    maxGrade: 5,
    duration: '3–4 phút',
    pageRef: 48,
    purpose: 'Bổ trợ khởi động, chuyển cơ thể sang trạng thái vận động; rèn quan sát và phản xạ; tạo không khí vui vẻ.',
    equipment: 'Kẻ vòng tròn rộng an toàn, 2–3 quả bóng nhựa hoặc bóng đá nhỏ.',
    howToPlay: 'Cả lớp đứng trong vòng tròn; 2–3 bạn đứng ngoài lăn/tung nhẹ bóng vào trong. Các bạn trong vòng tròn quan sát, di chuyển khéo léo tránh để bóng chạm người.',
    sixCHighlights: [
      { cKey: 'Choice', label: 'Lựa chọn', technique: 'HS ngoài chọn tung hoặc lăn nhẹ; HS trong tự do chọn cách đi, nhảy, ngồi, bò tránh bóng trong vòng tròn.' },
      { cKey: 'Connection', label: 'Gắn kết', technique: 'GV trực tiếp tham gia chơi cùng HS làm người tung bóng hoặc tránh bóng.' },
      { cKey: 'Celebration', label: 'Công nhận', technique: 'Tuyên dương cụ thể HS có cách di chuyển đa dạng, sáng tạo khi tránh bóng.' },
      { cKey: 'Confidence', label: 'Tự tin', technique: 'Khi quen, giao HS tự tổ chức điều hành và tự đánh giá kết quả chơi.' }
    ],
    lifeApplication: 'Ý thức và kĩ năng phòng tránh tai nạn thương tích, xử lí chướng ngại vật khi di chuyển hằng ngày.'
  },
  {
    id: 'vnies_open_2',
    name: 'Di chuyển tránh bóng',
    category: 'opening',
    categoryLabel: 'Mở đầu',
    minGrade: 1,
    maxGrade: 5,
    duration: '3–4 phút',
    pageRef: 51,
    purpose: 'Khởi tạo sự linh hoạt, phối hợp toàn thân và rèn phản xạ khi gặp chướng ngại vật, dụng cụ bóng.',
    equipment: 'Kẻ 2 vạch giới hạn cách nhau 20–25m, 6–8 quả bóng chuyền hơi, 8–10 nấm nhỏ.',
    howToPlay: 'HS chạy nhanh từ vạch xuất phát sang đích; dọc 2 bên có các bạn lăn bóng ngang qua, HS phải quan sát né tránh hoặc bật nhảy để bóng không chạm người.',
    sixCHighlights: [
      { cKey: 'Clear/Concise', label: 'Rõ ràng/Súc tích', technique: 'Kết hợp hướng dẫn ngắn gọn và cho HS tập thử ngay để rút ngắn thời gian nói.' },
      { cKey: 'Choice', label: 'Lựa chọn', technique: 'HS tự chọn vai người chạy tránh bóng, người lăn bóng hay trọng tài.' },
      { cKey: 'Celebration', label: 'Công nhận', technique: 'Mời HS thực hiện tốt chia sẻ kinh nghiệm vượt bóng cho cả lớp công nhận và học hỏi.' },
      { cKey: 'Connection', label: 'Gắn kết', technique: 'GV tham gia chơi cùng và hướng dẫn trực tiếp kĩ năng di chuyển né bóng.' }
    ],
    lifeApplication: 'Tăng cường phản xạ và ý thức đảm bảo an toàn cho bản thân và người khác trong đời sống.'
  },
  {
    id: 'vnies_open_3',
    name: 'Em chấp hành luật giao thông',
    category: 'opening',
    categoryLabel: 'Mở đầu',
    minGrade: 1,
    maxGrade: 5,
    duration: '3–4 phút',
    pageRef: 54,
    purpose: 'Tạo không khí sôi nổi; rèn tập trung, phản xạ tay và làm quen tín hiệu đèn giao thông cơ bản.',
    equipment: '3 lá cờ xanh, đỏ, vàng làm tiêu lệnh.',
    howToPlay: 'TTCB 2 tay gập vuông trước ngực. Đèn xanh: 2 tay quay nhanh đuổi nhau; Đèn vàng: quay chậm lại; Đèn đỏ: dừng trước ngực ngay theo khẩu lệnh/cờ.',
    sixCHighlights: [
      { cKey: 'Clear/Concise', label: 'Rõ ràng/Súc tích', technique: 'Dùng câu hỏi đáp ngắn về 3 màu đèn giao thông thay vì giảng luật một chiều.' },
      { cKey: 'Confidence', label: 'Tự tin', technique: 'Mời HS phản ứng còn chậm lên thực hiện lại với khẩu lệnh chậm hơn để các em thấy "em có thể làm được".' },
      { cKey: 'Connection', label: 'Gắn kết', technique: 'Hỏi đáp giao lưu vui nhộn, khi quen giao HS làm quản trò.' }
    ],
    lifeApplication: 'Tích hợp ATGT: chấp hành nghiêm chỉnh tín hiệu đèn khi tham gia giao thông đường bộ.'
  },
  {
    id: 'vnies_open_4',
    name: 'Zombie',
    category: 'opening',
    categoryLabel: 'Mở đầu',
    minGrade: 1,
    maxGrade: 5,
    duration: '3–4 phút',
    pageRef: 57,
    purpose: 'Bổ trợ khởi động; rèn quan sát, phản xạ, kĩ năng di chuyển không gian hẹp và tự tin giao tiếp.',
    equipment: 'Kẻ vòng tròn phù hợp sĩ số lớp trên sân bằng phẳng an toàn.',
    howToPlay: '2–3 bạn làm Zombie đứng trong vòng tròn (chỉ được bước tối đa 2 bước mỗi lượt chạm); các bạn còn lại di chuyển tránh bị chạm. Ai bị chạm hoặc ra ngoài vòng tròn đổi vai làm Zombie.',
    sixCHighlights: [
      { cKey: 'Contribution', label: 'Đóng góp', technique: 'Sắp xếp để mọi HS tối thiểu 1 lần được làm Zombie và người tránh Zombie.' },
      { cKey: 'Choice', label: 'Lựa chọn', technique: 'Gợi mở HS chọn cách đi, nhảy, ngồi, bò tránh Zombie an toàn.' },
      { cKey: 'Connection', label: 'Gắn kết', technique: 'GV trực tiếp chơi cùng với vai Zombie hoặc người tránh Zombie.' },
      { cKey: 'Celebration', label: 'Công nhận', technique: 'Khen ngợi cụ thể những HS có mẹo di chuyển sáng tạo trong giới hạn 2 bước.' }
    ],
    lifeApplication: 'Kĩ năng xử lí tình huống di chuyển an toàn trong không gian hẹp, phòng tránh va chạm.'
  },
  {
    id: 'vnies_open_5',
    name: 'Nhận biết các con vật',
    category: 'opening',
    categoryLabel: 'Mở đầu',
    minGrade: 1,
    maxGrade: 5,
    duration: '3–4 phút',
    pageRef: 60,
    purpose: 'Bổ trợ khởi động; rèn quan sát, phản xạ nhanh, sự sáng tạo và tự tin giao tiếp nhóm.',
    equipment: 'Kẻ 4 vòng tròn trên sân an toàn.',
    howToPlay: 'Chia 3–4 đội; khi GV nêu tên 1 con vật (tiếng Việt hoặc tiếng Anh), các đội cùng mô phỏng đủ 3 yếu tố: hình dáng, động tác và tiếng kêu đặc trưng.',
    sixCHighlights: [
      { cKey: 'Clear/Concise', label: 'Rõ ràng/Súc tích', technique: 'Dẫn dắt bằng câu đố ngắn vui nhộn về các con vật quen thuộc.' },
      { cKey: 'Choice', label: 'Lựa chọn', technique: 'Các đội tự bầu đội trưởng, chọn tên đội và tự phân công ai làm hình dáng/động tác/tiếng kêu; đội thắng chọn thử thách vui cho đội cuối.' },
      { cKey: 'Confidence', label: 'Tự tin', technique: 'Mời đội còn lúng túng thực hiện lại với con vật quen thuộc để tạo cảm giác thành công.' },
      { cKey: 'Celebration', label: 'Công nhận', technique: 'Tuyên dương cách phân công nhóm sáng tạo và động tác mô phỏng đẹp.' }
    ],
    lifeApplication: 'Tích hợp ngoại ngữ và giáo dục tình yêu, ý thức bảo vệ các loài động vật.'
  },

  // ==================== 4.4.2.1. ĐỘI HÌNH ĐỘI NGŨ (4 trò chơi) ====================
  {
    id: 'vnies_dhdn_1',
    name: 'Số chẵn, số lẻ',
    category: 'dhdn',
    categoryLabel: 'Đội hình đội ngũ',
    minGrade: 1,
    maxGrade: 5,
    duration: '8–10 phút',
    pageRef: 63,
    purpose: 'Rèn phản xạ, tập trung chú ý và củng cố kĩ năng điểm số trong các đội hình vòng tròn, hàng dọc, hàng ngang.',
    equipment: 'Phấn, nấm giới hạn.',
    howToPlay: 'Cả lớp điểm số từ 1 đến hết; số lẻ giơ tay trái, số chẵn giơ tay phải. Lượt sau đổi người bắt đầu hoặc đảo quy ước tay trái/tay phải.',
    sixCHighlights: [
      { cKey: 'Contribution', label: 'Đóng góp', technique: 'Phân công HS làm trọng tài giám sát phát hiện lỗi đưa nhầm tay hoặc chưa đến lượt.' },
      { cKey: 'Confidence', label: 'Tự tin', technique: 'Động viên HS mạnh dạn hô to, giơ tay nhanh, dứt khoát không rụt rè.' },
      { cKey: 'Celebration', label: 'Công nhận', technique: 'Tuyên dương đội thực hiện đều, nhanh, đúng luật và cá nhân tập trung xuất sắc.' }
    ],
    lifeApplication: 'Vận dụng kĩ năng xếp hàng ngay ngắn, giữ khoảng cách trật tự nơi công cộng.'
  },
  {
    id: 'vnies_dhdn_2',
    name: 'Đi tìm bội của 3',
    category: 'dhdn',
    categoryLabel: 'Đội hình đội ngũ',
    minGrade: 3,
    maxGrade: 5,
    duration: '8–10 phút',
    pageRef: 65,
    purpose: 'Rèn tác phong nhanh nhẹn, tập trung, ghi nhớ và hô to số trong điểm số kết hợp tư duy Toán học.',
    equipment: 'Đội hình vòng tròn quay mặt vào trong.',
    howToPlay: 'Điểm số theo chiều kim đồng hồ quanh vòng tròn; gặp số chia hết cho 3 (3, 6, 9, 12, 15…) thì không đọc số mà hô to "Yes".',
    sixCHighlights: [
      { cKey: 'Clear/Concise', label: 'Rõ ràng/Súc tích', technique: 'Hỏi ngắn HS số chia hết cho 3 hô gì rồi cho chơi thử luôn.' },
      { cKey: 'Contribution', label: 'Đóng góp', technique: 'Cử HS làm tốt chia sẻ mẹo nhẩm nhanh bội của 3 cho cả lớp.' },
      { cKey: 'Choice', label: 'Lựa chọn', technique: 'HS xung phong làm quản trò, trọng tài và tự chọn người bắt đầu.' }
    ],
    lifeApplication: 'Củng cố kĩ năng điểm số ĐHĐN và tư duy tính nhẩm bội số trong môn Toán.'
  },
  {
    id: 'vnies_dhdn_3',
    name: 'Kết bạn',
    category: 'dhdn',
    categoryLabel: 'Đội hình đội ngũ',
    minGrade: 1,
    maxGrade: 5,
    duration: '8–10 phút',
    pageRef: 67,
    purpose: 'Củng cố kĩ năng tập hợp nhóm, hàng; rèn tác phong kỉ luật, nhanh nhẹn, khẩn trương và đoàn kết.',
    equipment: 'Sân an toàn, kẻ vòng tròn, loa đài/nhạc (nếu có).',
    howToPlay: 'Cả lớp đi vòng tròn hát vỗ tay. Quản trò hô "Kết bạn, kết bạn!" – HS đáp "Kết mấy, kết mấy!" – quản trò hô "Kết ba / Kết năm / Cả lớp!", sau 3–5 giây phải nắm tay tạo nhóm đúng số lượng.',
    sixCHighlights: [
      { cKey: 'Contribution', label: 'Đóng góp', technique: 'Phân công HS làm trọng tài và luân phiên làm quản trò.' },
      { cKey: 'Confidence', label: 'Tự tin', technique: 'Khuyến khích HS mạnh dạn đứng giữa vòng tròn hô khẩu lệnh rõ ràng.' },
      { cKey: 'Connection', label: 'Gắn kết', technique: 'Tăng tinh thần đoàn kết, hòa đồng nhanh chóng tìm bạn ghép nhóm.' }
    ],
    lifeApplication: 'Biết đoàn kết, giao lưu, phối hợp nhanh nhẹn trong sinh hoạt nhóm tập thể.'
  },
  {
    id: 'vnies_dhdn_4',
    name: 'Gọi số đá bóng trúng cầu môn',
    category: 'dhdn',
    categoryLabel: 'Đội hình đội ngũ',
    minGrade: 1,
    maxGrade: 5,
    duration: '8–10 phút',
    pageRef: 69,
    purpose: 'Rèn phản xạ khi điểm số ĐHĐN, sự nhanh nhẹn khéo léo và phối hợp đồng đội.',
    equipment: '20 áo tập 2 màu, 1–2 quả bóng, 18–20 nấm thấp, cầu môn.',
    howToPlay: 'Hai đội xếp hàng ngang điểm số và nhớ số mình. GV thả bóng ra giữa và gọi 1 hoặc nhiều số; bạn mang số đó của 2 đội chạy lên tranh bóng đá vào cầu môn.',
    sixCHighlights: [
      { cKey: 'Choice', label: 'Lựa chọn', technique: 'Các đội tự bầu đội trưởng, tự chọn số và vị trí đứng theo chiến thuật.' },
      { cKey: 'Confidence', label: 'Tự tin', technique: 'Tình huống đối kháng vừa sức giúp HS mạnh dạn thể hiện năng lực.' },
      { cKey: 'Connection', label: 'Gắn kết', technique: 'Cả đội bàn bạc thống nhất chiến thuật và cổ vũ hỗ trợ đồng đội.' }
    ],
    lifeApplication: 'Tăng khả năng tập trung nghe hiệu lệnh và phối hợp vận động linh hoạt.'
  },

  // ==================== 4.4.2.2. BÀI TẬP THỂ DỤC (4 trò chơi) ====================
  {
    id: 'vnies_btd_1',
    name: 'Chuyền bóng nhanh (Bài thể dục)',
    category: 'bai_the_duc',
    categoryLabel: 'Bài tập thể dục',
    minGrade: 1,
    maxGrade: 5,
    duration: '8–10 phút',
    pageRef: 71,
    purpose: 'Bổ trợ các động tác tay vai, lưng bụng của Bài thể dục; rèn nhanh nhẹn, khéo léo và tinh thần tập thể.',
    equipment: '2–4 quả bóng, sân bằng phẳng kẻ vạch 2–4 hàng dọc.',
    howToPlay: 'HS đứng chân rộng bằng vai, ngửa người chuyền bóng qua đầu bằng 2 tay từ đầu hàng xuống cuối hàng, rồi chuyển sang trái, sang phải, qua hai chân; bạn cuối chạy lên giơ cao bóng hô "Xong!".',
    sixCHighlights: [
      { cKey: 'Contribution', label: 'Đóng góp', technique: 'Phân công HS làm trọng tài giám sát lỗi chuyền trước lệnh hoặc lăn bóng.' },
      { cKey: 'Choice', label: 'Lựa chọn', technique: 'HS tự bầu đội trưởng và tự sắp xếp đội hình phù hợp chiều cao/tốc độ.' },
      { cKey: 'Celebration', label: 'Công nhận', technique: 'Khen ngợi cả sự cố gắng của đội chưa thắng và cá nhân biết cổ vũ bạn.' }
    ],
    lifeApplication: 'Vận dụng sự khéo léo khi mang vác, chuyển đồ vật và tinh thần vượt khó tập thể.'
  },
  {
    id: 'vnies_btd_2',
    name: 'Ai nhớ tốt hơn',
    category: 'bai_the_duc',
    categoryLabel: 'Bài tập thể dục',
    minGrade: 1,
    maxGrade: 5,
    duration: '8–10 phút',
    pageRef: 74,
    purpose: 'Bổ trợ Bài thể dục phát triển chung; giúp HS ghi nhớ tên động tác, số nhịp (1–8) và chuẩn hóa tư thế.',
    equipment: 'Sân bằng phẳng, tranh ảnh các động tác thể dục cơ bản.',
    howToPlay: 'GV hoặc quản trò đọc số nhịp (1..8) hoặc chỉ tranh minh họa; HS/tổ được gọi đọc đúng tên động tác và thực hiện chuẩn tư thế tương ứng.',
    sixCHighlights: [
      { cKey: 'Contribution', label: 'Đóng góp', technique: 'Linh hoạt cử HS luân phiên lên đố bạn hoặc thực hiện mẫu.' },
      { cKey: 'Confidence', label: 'Tự tin', technique: 'Luân phiên gọi HS chơi, nhận xét và góp ý chỉnh kỹ thuật cho bạn.' },
      { cKey: 'Choice', label: 'Lựa chọn', technique: 'Các tổ tự chọn đại diện thi đua theo hình thức nhóm hoặc cặp đôi.' },
      { cKey: 'Connection', label: 'Gắn kết', technique: 'Chia cặp đôi cùng ôn đố nhau, tạo không khí đoàn kết.' }
    ],
    lifeApplication: 'Rèn trí nhớ vận động và khả năng ghi nhớ có hệ thống trong học tập.'
  },
  {
    id: 'vnies_btd_3',
    name: 'Đoán tên động tác',
    category: 'bai_the_duc',
    categoryLabel: 'Bài tập thể dục',
    minGrade: 1,
    maxGrade: 5,
    duration: '8–10 phút',
    pageRef: 76,
    purpose: 'Bổ trợ Bài thể dục; củng cố nhận diện tên động tác (mức cơ bản) và từng nhịp động tác (mức nâng cao).',
    equipment: 'Sân rộng bằng phẳng, tranh ảnh các động tác thể dục.',
    howToPlay: 'GV hoặc đại diện tổ thực hiện 1 nhịp hoặc cả động tác; tổ/cặp đôi đối diện quan sát đoán nhanh tên động tác hoặc số nhịp tương ứng.',
    sixCHighlights: [
      { cKey: 'Contribution', label: 'Đóng góp', technique: 'Tổ chức luân phiên tập thể → tổ → cặp đôi để mọi HS đều được thể hiện.' },
      { cKey: 'Confidence', label: 'Tự tin', technique: 'Động viên HS mạnh dạn trình diễn trước lớp và nêu quan điểm nhận xét.' },
      { cKey: 'Choice', label: 'Lựa chọn', technique: 'HS tự chọn bạn chơi cùng và chọn đội/cặp mình muốn góp ý.' }
    ],
    lifeApplication: 'Tăng cường khả năng quan sát, ghi nhớ và tự tin bày tỏ quan điểm cá nhân.'
  },
  {
    id: 'vnies_btd_4',
    name: 'Đố bạn',
    category: 'bai_the_duc',
    categoryLabel: 'Bài tập thể dục',
    minGrade: 1,
    maxGrade: 5,
    duration: '8–10 phút',
    pageRef: 78,
    purpose: 'Củng cố tư thế cơ bản (Lớp 1–2) và các động tác bài thể dục (Lớp 3–5) qua mô tả bằng lời và làm mẫu.',
    equipment: 'Sân bằng phẳng, còi, tranh ảnh động tác thể dục.',
    howToPlay: 'GV hoặc HS khá đố các bạn làm theo động tác, hoặc mô tả bằng lời ("2 tay chếch chữ V, 2 chân rộng hơn vai…") để bạn không nhìn tranh tự thực hiện đúng.',
    sixCHighlights: [
      { cKey: 'Contribution', label: 'Đóng góp', technique: 'Mời HS khá lên làm mẫu hoặc nhìn tranh diễn giải bằng lời cho bạn thực hiện.' },
      { cKey: 'Connection', label: 'Gắn kết', technique: 'Chơi theo cặp đôi (1 người tả lời – 1 người thực hiện) giúp hiểu ý nhau hơn.' },
      { cKey: 'Confidence', label: 'Tự tin', technique: 'Khuyến khích HS xung phong lên thi đua mô tả và thực hiện.' }
    ],
    lifeApplication: 'Phát triển khả năng diễn đạt rõ ràng để người khác hiểu và làm theo.'
  },

  // ==================== 4.4.2.3. TƯ THẾ & KNVĐ CƠ BẢN (8 trò chơi) ====================
  {
    id: 'vnies_knvd_1',
    name: 'Kiến tha mồi',
    category: 'tu_the_knvd',
    categoryLabel: 'Tư thế & KNVĐ cơ bản',
    minGrade: 1,
    maxGrade: 5,
    duration: '2–4 phút',
    pageRef: 80,
    purpose: 'Tăng cường thể lực; rèn di chuyển bò, trườn, thay đổi tư thế và sự khéo léo.',
    equipment: '2 vạch song song cách 3–4m, 4 giỏ nhựa, đồ vật nhỏ kẹp dây đeo cổ.',
    howToPlay: 'HS chạy nhanh lên lấy mồi kẹp vào dây đeo cổ rồi bắt buộc bò bằng 2 tay 2 chân quay về thả vào giỏ và trao dây cho bạn kế tiếp.',
    sixCHighlights: [
      { cKey: 'Confidence', label: 'Tự tin', technique: 'Động viên HS thể hiện năng lực di chuyển bò nhanh nhẹn, khéo léo.' },
      { cKey: 'Connection', label: 'Gắn kết', technique: '2 đội chơi – 2 đội cổ vũ nhiệt tình, gắn kết toàn lớp với GV.' },
      { cKey: 'Celebration', label: 'Công nhận', technique: 'Ghi nhận thành quả, tinh thần cố gắng và giao HS tự tổ chức khi đã quen.' }
    ],
    lifeApplication: 'Giáo dục ý thức chăm chỉ lao động và phối hợp vận động bò, trườn an toàn.'
  },
  {
    id: 'vnies_knvd_2',
    name: 'Giúp mẹ việc nhà',
    category: 'tu_the_knvd',
    categoryLabel: 'Tư thế & KNVĐ cơ bản',
    minGrade: 1,
    maxGrade: 5,
    duration: '2–4 phút',
    pageRef: 83,
    purpose: 'Tăng thể lực, bật chụm 2 chân, nhảy qua xà, di chuyển khéo léo; giáo dục ý thức giúp đỡ bố mẹ.',
    equipment: '4 giỏ nhựa, thảm/vòng tròn trung tâm chứa đồ vật gia đình, 12 nấm thấp, 12–16 nấm cao, 6–8 xà ngang.',
    howToPlay: 'Từ 4 góc, HS chạy bật chụm 2 chân qua nấm thấp, nhảy qua xà đến thảm nhặt 1 đồ vật (Lớp 4–5 nhặt theo chủ đề) mang về bỏ giỏ, đập tay bạn tiếp theo.',
    sixCHighlights: [
      { cKey: 'Contribution', label: 'Đóng góp', technique: 'Phân công HS luân phiên chơi và làm trọng tài giám sát.' },
      { cKey: 'Confidence', label: 'Tự tin', technique: 'Các bạn chờ lượt hô to cổ vũ giúp bạn đang chạy dùng hết sức thể hiện.' }
    ],
    lifeApplication: 'Giáo dục ý thức giúp bố mẹ việc nhà phù hợp lứa tuổi và nhận biết đồ dùng gia đình.'
  },
  {
    id: 'vnies_knvd_3',
    name: 'Giành cờ chiến thắng',
    category: 'tu_the_knvd',
    categoryLabel: 'Tư thế & KNVĐ cơ bản',
    minGrade: 1,
    maxGrade: 5,
    duration: '2–4 phút',
    pageRef: 86,
    purpose: 'Rèn chạy nhanh, sự linh hoạt, thông minh xử lí tình huống và tinh thần đồng đội.',
    equipment: '20 áo tập 2 màu, vạch giới hạn cách 12–15m, vòng tròn giữa sân cắm cờ.',
    howToPlay: 'Hai đội điểm số đứng đối diện. GV gọi số nào, 2 bạn mang số đó chạy lên giành cờ mang về; bạn không cầm cờ đuổi vỗ nhẹ bạn cầm cờ trước khi về vạch.',
    sixCHighlights: [
      { cKey: 'Choice', label: 'Lựa chọn', technique: 'Đội tự bầu đội trưởng, chọn số và bố trí vị trí đứng theo chiến thuật.' },
      { cKey: 'Confidence', label: 'Tự tin', technique: 'Tình huống đối kháng kích thích HS mạnh dạn thể hiện tốc độ và sự khéo léo.' },
      { cKey: 'Connection', label: 'Gắn kết', technique: 'Bàn bạc phối hợp và cổ vũ hỗ trợ đồng đội giành cờ.' }
    ],
    lifeApplication: 'Rèn tập trung chú ý hiệu lệnh và phản xạ linh hoạt giải quyết tình huống.'
  },
  {
    id: 'vnies_knvd_4',
    name: 'Tiếp sức chuyển đồ vật',
    category: 'tu_the_knvd',
    categoryLabel: 'Tư thế & KNVĐ cơ bản',
    minGrade: 4,
    maxGrade: 5,
    duration: '2–4 phút',
    pageRef: 88,
    purpose: 'Rèn sức nhanh, sự khéo léo khi đổi đồ vật chạy tiếp sức và hợp tác đồng đội.',
    equipment: 'Áo chiến thuật 2–4 màu, bóng và mẩu gỗ/hộp vuông, vạch xuất phát – vòng tròn (6–8m) – ô vuông (2–3m).',
    howToPlay: 'HS số 1 mặc áo chạy chuyển bóng lên ô vuông, mang mẩu gỗ về vòng tròn rồi chạy về đập tay bạn số 2. Bạn số 2 làm ngược lại (Lớp 5 có thể chuyển 2 vật).',
    sixCHighlights: [
      { cKey: 'Contribution', label: 'Đóng góp', technique: 'Mọi thành viên đều có lượt thi đấu đóng góp vào kết quả chung + phân công trọng tài.' },
      { cKey: 'Connection', label: 'Gắn kết', technique: 'Sắp xếp HS vận động tốt phối hợp xen kẽ cùng HS vận động còn hạn chế.' }
    ],
    lifeApplication: 'Hợp tác trong nhóm, phối hợp nhịp nhàng khi chuyển đồ vật ở trường và nhà.'
  },
  {
    id: 'vnies_knvd_5',
    name: 'Mèo đuổi chuột',
    category: 'tu_the_knvd',
    categoryLabel: 'Tư thế & KNVĐ cơ bản',
    minGrade: 1,
    maxGrade: 3,
    duration: '2–4 phút',
    pageRef: 90,
    purpose: 'Rèn sự khéo léo, nhanh nhẹn di chuyển luồn lách kết hợp đồng dao vui tươi.',
    equipment: 'Sân bằng phẳng an toàn (có thể thêm mũ mèo, chuột tăng hứng thú).',
    howToPlay: 'Cả lớp nắm tay thành vòng tròn giơ cao làm "lỗ hổng", đọc vần thơ "Mèo đuổi chuột… Trốn đâu cho thoát!". Chuột chạy luồn qua lỗ hổng, Mèo đuổi theo đúng lỗ hổng chuột chạy.',
    sixCHighlights: [
      { cKey: 'Confidence', label: 'Tự tin', technique: 'Luân phiên đóng vai mèo, chuột và mời HS đã biết chơi lên hướng dẫn lại cho cả lớp.' },
      { cKey: 'Celebration', label: 'Công nhận', technique: 'Tuyên dương những bạn khéo léo, linh hoạt ở cả hai vai mèo và chuột.' }
    ],
    lifeApplication: 'Vận dụng di chuyển khéo léo, an toàn khi gặp chướng ngại vật.'
  },
  {
    id: 'vnies_knvd_6',
    name: 'Chim về tổ',
    category: 'tu_the_knvd',
    categoryLabel: 'Tư thế & KNVĐ cơ bản',
    minGrade: 1,
    maxGrade: 5,
    duration: '2–4 phút',
    pageRef: 93,
    purpose: 'Rèn kĩ năng chạy nhanh, ứng biến linh hoạt, chú ý hiệu lệnh và hòa nhập tập thể.',
    equipment: 'Đài/nhạc, vẽ 2 vòng tròn đồng tâm trên sân.',
    howToPlay: 'Mỗi nhóm 3 bạn (2 bạn nắm tay làm tổ, 1 bạn làm chim), ở giữa có 3–5 chim chưa có tổ. Hô "Mùa xuân": chim bay vào vòng trong; hô "Mùa đông": tất cả chim chạy nhanh về các tổ.',
    sixCHighlights: [
      { cKey: 'Connection', label: 'Gắn kết', technique: 'GV tham gia chơi cùng HS, cả lớp cổ vũ sôi nổi vui vẻ.' },
      { cKey: 'Choice', label: 'Lựa chọn', technique: 'Các em tự lựa chọn tổ để chạy về trong mỗi lượt chơi.' }
    ],
    lifeApplication: 'Chú ý lắng nghe lời nói và phản ứng kịp thời phù hợp hoàn cảnh.'
  },
  {
    id: 'vnies_knvd_7',
    name: 'Đi qua suối',
    category: 'tu_the_knvd',
    categoryLabel: 'Tư thế & KNVĐ cơ bản',
    minGrade: 1,
    maxGrade: 5,
    duration: '2–4 phút',
    pageRef: 95,
    purpose: 'Rèn kĩ năng đi, bật nhảy giữ thăng bằng, cẩn thận và tự chọn phương án vượt chướng ngại vật.',
    equipment: '2 vạch cách nhau 8–12m làm bờ suối, các vòng tròn lớn nhỏ giả làm đá nổi.',
    howToPlay: 'HS bước hoặc nhảy vào các vòng tròn (đá nổi) sang bờ bên kia không trượt ra ngoài; qua đích hô to "Qua!" để bạn tiếp theo đi.',
    sixCHighlights: [
      { cKey: 'Confidence', label: 'Tự tin', technique: 'Khuyến khích HS mạnh dạn bước hoặc bật nhảy vượt qua các viên đá về đích.' },
      { cKey: 'Choice', label: 'Lựa chọn', technique: 'HS tự lựa chọn vòng tròn và bước đi/bật nhảy phù hợp sải chân (không bắt buộc giẫm đủ mọi vòng).' },
      { cKey: 'Clear/Concise', label: 'Rõ ràng/Súc tích', technique: 'Hướng dẫn ngắn gọn gắn ngay với hình ảnh viên gạch, ổ gà trên đường đi học.' }
    ],
    lifeApplication: 'Kĩ năng bước tránh gạch đá, ổ gà, vũng nước an toàn trên đường đi học.'
  },
  {
    id: 'vnies_knvd_8',
    name: 'Ong về tổ',
    category: 'tu_the_knvd',
    categoryLabel: 'Tư thế & KNVĐ cơ bản',
    minGrade: 1,
    maxGrade: 5,
    duration: '2–4 phút',
    pageRef: 97,
    purpose: 'Rèn chạy dích dắc khéo léo, phát triển sức nhanh, sức mạnh, tính kiên trì và phối hợp đồng đội.',
    equipment: '5 giỏ nhựa, nhiều bóng nhỏ, 16 nấm nhỏ, vạch xuất phát và vòng tròn đích ở tâm.',
    howToPlay: '4 đội xếp hàng dọc ở 4 hướng; từng bạn chạy dích dắc qua nấm đến giỏ trung tâm lấy 1 quả bóng, chạy thẳng về thả vào giỏ đội mình cho bạn tiếp theo.',
    sixCHighlights: [
      { cKey: 'Contribution', label: 'Đóng góp', technique: 'Phân công HS làm trọng tài; GV đi từng tổ động viên giao lưu.' },
      { cKey: 'Connection', label: 'Gắn kết', technique: 'Đề cao tinh thần đoàn kết, cổ vũ phối hợp trong suốt lượt chơi.' }
    ],
    lifeApplication: 'Ý thức chăm chỉ làm việc nhà phù hợp khả năng giúp đỡ bố mẹ.'
  },

  // ==================== 4.4.2.4. THỂ THAO TỰ CHỌN (15 trò chơi) ====================
  {
    id: 'vnies_tt_1',
    name: 'Tung bóng vào rổ',
    category: 'the_thao_tu_chon',
    categoryLabel: 'Thể thao tự chọn · Bóng rổ',
    minGrade: 1,
    maxGrade: 5,
    duration: '8–10 phút',
    pageRef: 99,
    purpose: 'Tạo cảm giác bóng với tay; bổ trợ tung, chuyền, ném bóng vào rổ trong môn Bóng rổ.',
    equipment: '4 giỏ nhựa, ~20 quả bóng nhựa/bóng rổ, 2 vạch cách nhau 3–4m có điểm dừng.',
    howToPlay: 'HS chạy đến giỏ bóng, đứng sau điểm dừng tung bóng vào giỏ đích rồi chạy về chạm tay bạn kế tiếp.',
    sixCHighlights: [
      { cKey: 'Celebration', label: 'Công nhận', technique: 'Khen ngay "Tốt lắm", "Rất giỏi" và tiến lại gần đập tay với HS ném trúng.' },
      { cKey: 'Clear/Concise', label: 'Rõ ràng/Súc tích', technique: 'Nói ngắn gọn cách chơi, không phân tích kỹ thuật quá sâu để HS thoải mái tung/ném/đẩy vào giỏ.' },
      { cKey: 'Choice', label: 'Lựa chọn', technique: 'Điều chỉnh giỏ to/nhỏ, khoảng cách xa/gần phù hợp từng khối lớp.' }
    ],
    lifeApplication: 'Rèn cảm giác bóng với tay và sự khéo léo cho môn Bóng rổ.'
  },
  {
    id: 'vnies_tt_2',
    name: 'Lăn bóng bằng tay',
    category: 'the_thao_tu_chon',
    categoryLabel: 'Thể thao tự chọn · Bóng rổ',
    minGrade: 1,
    maxGrade: 5,
    duration: '8–10 phút',
    pageRef: 102,
    purpose: 'Rèn đổi hướng di chuyển, phối hợp chân – tay – thân người và cảm giác tay dẫn bóng rổ.',
    equipment: '2–4 quả bóng rổ, 5 cọc/marker cách nhau 50–70cm.',
    howToPlay: 'HS hạ thấp trọng tâm dùng tay thuận lăn bóng dích dắc qua 5 marker (Lớp 1–3 lăn thẳng) rồi vòng về trao bạn kế tiếp.',
    sixCHighlights: [
      { cKey: 'Contribution', label: 'Đóng góp', technique: 'Cho HS cùng tham gia xếp marker, kẻ vạch giới hạn tạo sự hào hứng.' },
      { cKey: 'Choice', label: 'Lựa chọn', technique: 'Đội trưởng chọn chiến thuật sắp xếp bạn kĩ thuật tốt đi đầu hoặc xen kẽ hỗ trợ bạn chưa tốt.' }
    ],
    lifeApplication: 'Tạo cảm giác bóng với tay và đổi hướng linh hoạt trong Bóng rổ.'
  },
  {
    id: 'vnies_tt_3',
    name: 'Ai nhanh và khéo hơn',
    category: 'the_thao_tu_chon',
    categoryLabel: 'Thể thao tự chọn · Bóng đá',
    minGrade: 4,
    maxGrade: 5,
    duration: '8–10 phút',
    pageRef: 105,
    purpose: 'Tạo cảm giác bóng với chân; rèn dẫn bóng, dừng bóng và đá bóng vào cầu môn.',
    equipment: 'Bóng đá, 2 cầu gôn nhỏ 80x120cm cách vạch đích 2–3m.',
    howToPlay: 'HS dùng chân dẫn bóng đến vạch đích dừng lại, sút vào cầu gôn rồi chạy về đập tay bạn kế tiếp.',
    sixCHighlights: [
      { cKey: 'Confidence', label: 'Tự tin', technique: 'Mời HS kỹ thuật tốt chia sẻ bí quyết sút trúng để các bạn chưa sút vào bớt lo lắng, tự tin hơn.' },
      { cKey: 'Connection', label: 'Gắn kết', technique: 'Hướng dẫn đội chờ cổ vũ theo nhịp, gọi tên/biệt danh bạn và quan sát rút kinh nghiệm.' }
    ],
    lifeApplication: 'Phát triển kĩ năng dẫn và đá bóng chính xác trong môn Bóng đá.'
  },
  {
    id: 'vnies_tt_4',
    name: 'Dẫn bóng dích dắc ném rổ',
    category: 'the_thao_tu_chon',
    categoryLabel: 'Thể thao tự chọn · Bóng rổ',
    minGrade: 1,
    maxGrade: 5,
    duration: '8–10 phút',
    pageRef: 108,
    purpose: 'Rèn dẫn bóng dích dắc qua cọc kết hợp ném bóng vào rổ và tinh thần đồng đội.',
    equipment: 'Bóng rổ, cột rổ, 5 cọc thẳng hàng trên đoạn đường 10m.',
    howToPlay: 'HS dẫn bóng dích dắc qua 5 cọc đến vạch ném rổ (cách cột 1,5–2m), ném rổ rồi nhặt bóng chạy về chuyền cho bạn tiếp theo.',
    sixCHighlights: [
      { cKey: 'Celebration', label: 'Công nhận', technique: 'Trọng tài HS hô to điểm số bạn ném vào; GV khen ngợi cả bạn trọng tài nhặt bóng đóng góp cho đội.' },
      { cKey: 'Connection', label: 'Gắn kết', technique: 'Đội cổ vũ được lựa chọn đội đang chơi để cổ vũ hoặc thách đấu tăng hào hứng.' }
    ],
    lifeApplication: 'Hoàn thiện dẫn bóng và ném rổ tự tin khi tập luyện, thi đấu Bóng rổ.'
  },
  {
    id: 'vnies_tt_5',
    name: 'Dẫn bóng tiếp sức',
    category: 'the_thao_tu_chon',
    categoryLabel: 'Thể thao tự chọn · Bóng rổ',
    minGrade: 1,
    maxGrade: 5,
    duration: '8–10 phút',
    pageRef: 110,
    purpose: 'Rèn dẫn bóng vòng cọc kết hợp gọi tên chuyền bóng chính xác trong Bóng rổ.',
    equipment: 'Bóng rổ, cọc đích, vạch xuất phát và vạch chuyền cách nhau 2m.',
    howToPlay: 'HS dẫn bóng vòng qua cọc đích, quay về tới vạch giới hạn thì gọi to tên bạn phía trước và chuyền bóng.',
    sixCHighlights: [
      { cKey: 'Clear/Concise', label: 'Rõ ràng/Súc tích', technique: 'Dùng câu hỏi dẫn ngắn ("Để dẫn bóng về đích nhanh phải làm thế nào?") thay phân tích dài.' },
      { cKey: 'Confidence', label: 'Tự tin', technique: 'GV đến gần, đi cạnh động viên và làm mẫu nhỏ giúp HS còn rụt rè hoàn thành nhanh nhất.' }
    ],
    lifeApplication: 'Vận dụng dẫn và chuyền bóng vào thi đấu Bóng rổ hoặc vui chơi ngoài giờ.'
  },
  {
    id: 'vnies_tt_6',
    name: 'Kẹp bóng nhanh',
    category: 'the_thao_tu_chon',
    categoryLabel: 'Thể thao tự chọn · Bóng rổ',
    minGrade: 4,
    maxGrade: 5,
    duration: '8–10 phút',
    pageRef: 112,
    purpose: 'Rèn giữ bóng, sức mạnh bật nhảy chân, phối hợp và trao bóng trong Bóng rổ.',
    equipment: 'Bóng rổ, cọc, phấn, áo tập, 2 vạch cách nhau 10m.',
    howToPlay: 'Mỗi đội chia đôi đứng 2 đầu đối diện. HS dùng đầu gối kẹp bóng bật nhanh qua vạch trao bạn đối diện rồi chạy xuống cuối hàng.',
    sixCHighlights: [
      { cKey: 'Clear/Concise', label: 'Rõ ràng/Súc tích', technique: 'Gọi 1–2 HS nhanh nhẹn lên làm mẫu thay vì giảng dài, vừa súc tích vừa tạo cơ hội đóng góp.' },
      { cKey: 'Confidence', label: 'Tự tin', technique: 'Mời HS chơi tốt chia sẻ kinh nghiệm kẹp bóng chắc cho cả lớp.' }
    ],
    lifeApplication: 'Rèn sự nhanh nhẹn, khéo léo và tính kiên trì trong học GDTC.'
  },
  {
    id: 'vnies_tt_7',
    name: 'Gọi tên bắt bóng',
    category: 'the_thao_tu_chon',
    categoryLabel: 'Thể thao tự chọn · Bóng rổ',
    minGrade: 1,
    maxGrade: 5,
    duration: '8–10 phút',
    pageRef: 114,
    purpose: 'Rèn phản xạ nhanh, tập trung chú ý và di chuyển bắt bóng trên cao trong Bóng rổ.',
    equipment: 'Sân an toàn, 1–3 quả bóng rổ.',
    howToPlay: 'Đứng vòng tròn, người ở giữa tung bóng cao >2m và gọi tên/số 1 bạn; bạn được gọi chạy nhanh vào bắt bóng sau 1 lần nảy (Lớp 1–3 có thể 2 lần nảy) rồi đổi vị trí.',
    sixCHighlights: [
      { cKey: 'Choice', label: 'Lựa chọn', technique: 'HS chủ động chọn vòng tròn rộng hay hẹp để điều chỉnh độ khó vừa sức.' },
      { cKey: 'Connection', label: 'Gắn kết', technique: 'GV tham gia chơi cùng vòng tròn, khi thua cũng chịu hình phạt vui như HS.' }
    ],
    lifeApplication: 'Tăng phản xạ tranh bắt bóng và khả năng tập trung trong học tập.'
  },
  {
    id: 'vnies_tt_8',
    name: 'Phát cầu trúng đích',
    category: 'the_thao_tu_chon',
    categoryLabel: 'Thể thao tự chọn · Đá cầu',
    minGrade: 4,
    maxGrade: 5,
    duration: '8–10 phút',
    pageRef: 116,
    purpose: 'Bổ trợ Đá cầu; rèn sự khéo léo bàn chân, chạy dích dắc và phát cầu trúng đích.',
    equipment: '3 marker, giỏ cầu đá, thùng xốp 1m x 1m làm đích cách vạch phát 2m.',
    howToPlay: 'HS chạy dích dắc qua 3 marker đến vạch phát cầu, cầm cầu phát bằng chân vào thùng đích rồi chạy về đập tay bạn kế tiếp.',
    sixCHighlights: [
      { cKey: 'Confidence', label: 'Tự tin', technique: 'Dành thời gian cho đội họp chiến thuật, bố trí bạn phát tốt đứng đầu tạo tự tin cho cả đội.' },
      { cKey: 'Choice', label: 'Lựa chọn', technique: 'Đội chọn thi hết lượt cả hàng hoặc thi tính thời gian 2–3 phút.' },
      { cKey: 'Celebration', label: 'Công nhận', technique: 'GV tiến lại đập tay khen "Tốt lắm" khi trúng đích và đến gần hướng dẫn nhẹ nhàng bạn còn lo lắng.' }
    ],
    lifeApplication: 'Tạo cảm giác chân tiếp xúc cầu, vui chơi lành mạnh giờ ra chơi và nghỉ hè.'
  },
  {
    id: 'vnies_tt_9',
    name: 'Chạy tiếp sức',
    category: 'the_thao_tu_chon',
    categoryLabel: 'Thể thao tự chọn · Chạy / Tốc độ',
    minGrade: 1,
    maxGrade: 5,
    duration: '8–10 phút',
    pageRef: 118,
    purpose: 'Rèn sức nhanh, khéo léo vòng mốc và phối hợp trao tín gậy trong chạy ngắn, bóng đá, bóng rổ.',
    equipment: 'Nấm cao mốc cách 10–15m, tín gậy (khối nhỏ thay bằng khăn vải).',
    howToPlay: 'HS số 1 cầm tín gậy chạy vòng qua mốc đích quay về trao gậy cho bạn số 2 lần lượt đến hết hàng.',
    sixCHighlights: [
      { cKey: 'Connection', label: 'Gắn kết', technique: 'Đội chờ chọn đội đang chạy để cổ vũ, thậm chí thách đấu tăng hào hứng.' },
      { cKey: 'Choice', label: 'Lựa chọn', technique: 'Trao quyền chọn đội chơi, quãng đường dài/ngắn và số lượt phù hợp sức.' }
    ],
    lifeApplication: 'Biết phối hợp đồng đội nhịp nhàng trong học tập và sinh hoạt.'
  },
  {
    id: 'vnies_tt_10',
    name: 'Vượt rào, đá bóng trúng đích',
    category: 'the_thao_tu_chon',
    categoryLabel: 'Thể thao tự chọn · Bóng đá',
    minGrade: 1,
    maxGrade: 5,
    duration: '8–10 phút',
    pageRef: 120,
    purpose: 'Rèn chạy phối hợp bật nhảy vượt rào an toàn và sút bóng trúng cầu gôn.',
    equipment: '3–4 rào mềm cao 0,3–0,5m (dễ đổ an toàn), bóng đá, cầu gôn 1m x 1m.',
    howToPlay: 'HS ôm bóng chạy nhảy qua các rào đến vạch đích, đặt bóng sút vào gôn rồi chạy vòng về vỗ vào bóng bạn kế tiếp.',
    sixCHighlights: [
      { cKey: 'Clear/Concise', label: 'Rõ ràng/Súc tích', technique: 'Giải thích ngắn kết hợp mời 1–2 HS thực hành trải nghiệm ngay.' },
      { cKey: 'Contribution', label: 'Đóng góp', technique: 'HS cùng tham gia chuẩn bị rào, nấm và làm trọng tài.' },
      { cKey: 'Confidence', label: 'Tự tin', technique: 'Đặt độ cao rào vừa tầm thử thách để HS tự tin chinh phục.' }
    ],
    lifeApplication: 'Kĩ năng vượt qua chướng ngại vật an toàn, tự tin trong đời sống.'
  },
  {
    id: 'vnies_tt_11',
    name: 'Giành bóng nhanh',
    category: 'the_thao_tu_chon',
    categoryLabel: 'Thể thao tự chọn · Bóng đá',
    minGrade: 1,
    maxGrade: 5,
    duration: '8–10 phút',
    pageRef: 122,
    purpose: 'Rèn phản xạ nhanh theo hiệu lệnh và sự tập trung chú ý bổ trợ môn Bóng đá.',
    equipment: 'Nấm thấp, bóng đặt giữa 2 vạch song song cách nhau 2–3m.',
    howToPlay: 'Từng cặp đối diện đứng sau 2 vạch; GV hô "đầu, vai, gối, hông…" thì chạm tay vào bộ phận đó; nghe tiếng còi lập tức chạy lên ôm bóng về vạch.',
    sixCHighlights: [
      { cKey: 'Choice', label: 'Lựa chọn', technique: 'HS tự chọn cặp thi đấu và có thể chọn khoảng cách xa hơn để tăng thử thách.' },
      { cKey: 'Connection', label: 'Gắn kết', technique: 'GV đi từng cặp động viên cả bạn làm tốt lẫn bạn chưa tốt.' }
    ],
    lifeApplication: 'Tập trung lắng nghe hiệu lệnh và phản xạ mang/giữ đồ vật nhanh nhẹn.'
  },
  {
    id: 'vnies_tt_12',
    name: 'Bật nhanh, lăn bóng trúng đích',
    category: 'the_thao_tu_chon',
    categoryLabel: 'Thể thao tự chọn · Bóng rổ',
    minGrade: 1,
    maxGrade: 5,
    duration: '8–10 phút',
    pageRef: 124,
    purpose: 'Rèn bật nhảy chụm – tách chân qua vòng kết hợp lăn bóng trúng đích bổ trợ Bóng rổ.',
    equipment: '10 vòng tròn nhựa xếp ô số 1–10, 10 bóng rổ đặt trên nấm làm đích, bóng lăn.',
    howToPlay: 'HS ôm bóng bật chụm/tách chân lần lượt qua 10 vòng, đến vòng 10 lăn bóng trúng các quả bóng trên nấm rồi chạy về đập tay bạn kế tiếp.',
    sixCHighlights: [
      { cKey: 'Contribution', label: 'Đóng góp', technique: 'HS cùng tham gia xếp vòng tròn, đặt nấm/bóng và làm trọng tài.' },
      { cKey: 'Choice', label: 'Lựa chọn', technique: 'Đội tự chọn thứ tự thi đấu theo chiến thuật; đội ngoài chọn đội cổ vũ.' }
    ],
    lifeApplication: 'Biết điều chỉnh lực tay và kĩ thuật bật nhảy hợp lí trong vận động.'
  },
  {
    id: 'vnies_tt_13',
    name: 'Dẫn bóng nhanh bằng hai tay',
    category: 'the_thao_tu_chon',
    categoryLabel: 'Thể thao tự chọn · Bóng rổ',
    minGrade: 4,
    maxGrade: 5,
    duration: '8–10 phút',
    pageRef: 126,
    purpose: 'Rèn cảm giác cả hai tay, phối hợp vận động và dẫn bóng rổ linh hoạt.',
    equipment: 'Bóng rổ (1–2 quả/đội), cọc mốc cách vạch xuất phát 10m.',
    howToPlay: 'HS dẫn 2 quả bóng cùng lúc bằng 2 tay (hoặc 1 bóng đổi tay luân phiên) vòng qua cọc đích rồi ôm bóng chạy về trao bạn số 2.',
    sixCHighlights: [
      { cKey: 'Clear/Concise', label: 'Rõ ràng/Súc tích', technique: 'Mời HS nhanh nhẹn làm mẫu để chỉ dẫn ngắn gọn và tạo cơ hội đóng góp.' },
      { cKey: 'Confidence', label: 'Tự tin', technique: 'Mời bạn dẫn bóng tốt chia sẻ bí quyết kiểm soát 2 bóng cho cả lớp.' }
    ],
    lifeApplication: 'Sử dụng lực và phối hợp hai tay linh hoạt trong môn Bóng rổ.'
  },
  {
    id: 'vnies_tt_14',
    name: 'Dẫn bóng, xếp cờ carô',
    category: 'the_thao_tu_chon',
    categoryLabel: 'Thể thao tự chọn · Bóng đá',
    minGrade: 4,
    maxGrade: 5,
    duration: '8–10 phút',
    pageRef: 128,
    purpose: 'Kết hợp kĩ thuật dẫn bóng bằng chân với tư duy chiến thuật đồng đội xếp 3 nấm thẳng hàng.',
    equipment: 'Bóng đá, 6 vòng tròn (3x3 hoặc 3x2) ở đích, 6 nấm 2 màu xanh/đỏ.',
    howToPlay: 'Từng bạn 2 đội dẫn bóng lên đích dừng bóng, đặt 1 nấm màu đội mình vào ô vòng tròn sao cho tạo thành 3 nấm thẳng hàng (ngang, dọc, chéo) trước.',
    sixCHighlights: [
      { cKey: 'Clear/Concise', label: 'Rõ ràng/Súc tích', technique: 'Hỏi mở "Các em biết chơi cờ carô chưa? Bạn nào hướng dẫn cách xếp nấm?" để vào chơi ngay.' },
      { cKey: 'Choice', label: 'Lựa chọn', technique: 'Các tổ tự bầu đội trưởng giỏi cờ carô bàn chiến thuật giúp cả tổ tự tin, gắn kết.' }
    ],
    lifeApplication: 'Kết hợp vận động thể chất với tư duy chiến thuật và hợp tác nhóm.'
  },
  {
    id: 'vnies_tt_15',
    name: 'Chuyền bóng nhanh (Bóng đá)',
    category: 'the_thao_tu_chon',
    categoryLabel: 'Thể thao tự chọn · Bóng đá',
    minGrade: 1,
    maxGrade: 5,
    duration: '8–10 phút',
    pageRef: 130,
    purpose: 'Rèn dẫn bóng, dừng bóng và chuyền bóng chính xác bằng chân trong môn Bóng đá.',
    equipment: 'Bóng đá, áo tập, 2 vạch cách nhau 10–12m.',
    howToPlay: 'Mỗi đội chia 2 nhóm đứng đối diện 2 đầu. Bạn đầu hàng dẫn bóng lên vạch, chuyền cho bạn đối diện rồi chạy sang cuối hàng bên kia; bạn nhận dừng bóng hô to số đường chuyền.',
    sixCHighlights: [
      { cKey: 'Clear/Concise', label: 'Rõ ràng/Súc tích', technique: 'Mời HS nhanh nhẹn làm mẫu để chỉ dẫn ngắn gọn và tăng cơ hội đóng góp.' },
      { cKey: 'Connection', label: 'Gắn kết', technique: 'Mời HS chia sẻ khó khăn khi dừng/chuyền bóng để GV và bạn làm tốt hỗ trợ kịp thời.' }
    ],
    lifeApplication: 'Nâng cao khả năng dừng, chuyền bóng và hỗ trợ đồng đội trong thi đấu.'
  },

  // ==================== 4.4.3. THẢ LỎNG, HỒI TĨNH (4 trò chơi) ====================
  {
    id: 'vnies_cool_1',
    name: 'Bóng xì hơi',
    category: 'cooldown',
    categoryLabel: 'Thả lỏng – Hồi tĩnh',
    minGrade: 1,
    maxGrade: 5,
    duration: '2–3 phút',
    pageRef: 132,
    purpose: 'Rèn kĩ năng hít thở sâu và thả lỏng toàn thân khi thở ra sau vận động.',
    equipment: 'Đội hình vòng tròn giãn cách 1 dang tay.',
    howToPlay: 'Từ tư thế ngồi xổm, theo lệnh HS hít thật sâu từ từ đứng dậy vươn 2 tay cao; khi "xì hơi" thì phát tiếng "xì…" thả lỏng tự nhiên, hạ tay, lắc mềm thân người từ từ ngồi xuống.',
    sixCHighlights: [
      { cKey: 'Connection', label: 'Gắn kết', technique: 'GV tham gia chơi cùng và để HS nhận xét ngược lại tư thế thả lỏng của GV.' },
      { cKey: 'Celebration', label: 'Công nhận', technique: 'HS tự nhận xét, khen bạn đứng cạnh tập hít thở thả lỏng đúng yêu cầu.' }
    ],
    lifeApplication: 'Vận dụng hít thở sâu thả lỏng toàn thân khi cơ thể mệt mỏi, căng thẳng.'
  },
  {
    id: 'vnies_cool_2',
    name: 'Chim bay, cò bay',
    category: 'cooldown',
    categoryLabel: 'Thả lỏng – Hồi tĩnh',
    minGrade: 1,
    maxGrade: 5,
    duration: '2–3 phút',
    pageRef: 134,
    purpose: 'Thả lỏng nhẹ nhàng cuối tiết; phân biệt con vật/đồ vật biết bay – không biết bay, tạo không khí vui vẻ.',
    equipment: 'Đội hình vòng tròn giãn cách 1 dang tay.',
    howToPlay: 'Quản trò hô tên con vật/đồ vật ("Chim bay", "Bàn bay"…); nếu bay được thì HS hô "Bay!" và đưa 2 tay vươn cao thả lỏng; không bay được thì hô "Không bay!" đứng yên.',
    sixCHighlights: [
      { cKey: 'Clear/Concise', label: 'Rõ ràng/Súc tích', technique: 'Dùng câu đố nhanh để HS tự nêu ví dụ vật biết bay rồi vào chơi ngay.' },
      { cKey: 'Contribution', label: 'Đóng góp', technique: 'Giao HS lên làm quản trò điều khiển cả lớp, tăng sự tự tin.' }
    ],
    lifeApplication: 'Mở rộng hiểu biết tự nhiên gần gũi và thư giãn tinh thần sau vận động.'
  },
  {
    id: 'vnies_cool_3',
    name: 'Phép lịch sự',
    category: 'cooldown',
    categoryLabel: 'Thả lỏng – Hồi tĩnh',
    minGrade: 1,
    maxGrade: 5,
    duration: '2–3 phút',
    pageRef: 136,
    purpose: 'Thả lỏng cơ thể qua các động tác nhẹ nhàng kết hợp rèn phản xạ chú ý và phép lịch sự.',
    equipment: 'Còi, đội hình vòng tròn.',
    howToPlay: 'Chỉ thực hiện động tác thả lỏng (vươn tay, rũ chân, lắc vai…) khi khẩu lệnh có cụm từ "Xin mời…"; không có từ "Xin mời" thì đứng yên không làm theo.',
    sixCHighlights: [
      { cKey: 'Connection', label: 'Gắn kết', technique: 'Quan tâm nhắc nhẹ nhàng, vui vẻ với HS còn nhầm để tạo sự gần gũi.' },
      { cKey: 'Contribution', label: 'Đóng góp', technique: 'Mời HS nhanh nhẹn làm quản trò sáng tạo thêm các động tác thả lỏng toàn thân.' }
    ],
    lifeApplication: 'Giáo dục phép lịch sự giao tiếp với thầy cô, người lớn và bạn bè.'
  },
  {
    id: 'vnies_cool_4',
    name: 'Chim đầu đàn',
    category: 'cooldown',
    categoryLabel: 'Thả lỏng – Hồi tĩnh',
    minGrade: 1,
    maxGrade: 5,
    duration: '2–3 phút',
    pageRef: 138,
    purpose: 'Thả lỏng toàn bộ cơ thể kết hợp rèn khả năng quan sát, phán đoán và sự tập trung.',
    equipment: 'Đội hình vòng tròn, khăn bịt mắt cho 1 bạn đứng giữa.',
    howToPlay: '1 bạn làm "Chim đầu đàn" kín đáo đổi các động tác thả lỏng (vẫy tay, rũ chân, xoay vai…), cả lớp làm theo; bạn đứng giữa mở khăn quan sát tìm ra ai là Chim đầu đàn.',
    sixCHighlights: [
      { cKey: 'Celebration', label: 'Công nhận', technique: 'Mời HS làm tốt chia sẻ bí quyết quan sát/đổi động tác để bạn bè công nhận và học hỏi.' },
      { cKey: 'Confidence', label: 'Tự tin', technique: 'Động viên bạn tìm người chỉ huy mạnh dạn quay đổi hướng phán đoán.' }
    ],
    lifeApplication: 'Rèn óc quan sát, tư duy phán đoán và thả lỏng nhẹ nhàng cuối buổi tập.'
  }
];

/**
 * Picks domain-matched & grade-appropriate VNIES–Nike 6C games for any lesson across Weeks 1–35 (Grades 1–5).
 */
export function suggestVnies6CGamesForLesson(params: {
  grade: number;
  topic?: string;
  title?: string;
  week?: number;
  lessonNum?: number;
}): {
  openingGame: Vnies6CGameItem;
  practiceGame: Vnies6CGameItem;
  cooldownGame: Vnies6CGameItem;
} {
  const grade = Math.max(1, Math.min(5, Number(params.grade) || 1));
  const seed = Math.abs((Number(params.week) || 1) * 7 + (Number(params.lessonNum) || 1) * 3 + grade);
  const corpus = `${params.topic || ''} ${params.title || ''}`.toLowerCase();

  let domainCat: Vnies6CGameCategory = 'tu_the_knvd';
  if (/đội hình|đội ngũ|hàng dọc|hàng ngang|quay trái|quay phải|quay sau|đi đều|biến đổi đội hình/i.test(corpus)) {
    domainCat = 'dhdn';
  } else if (/bài thể dục|vươn thở|động tác tay|động tác chân|động tác lườn|động tác bụng|vặn mình|toàn thân|điều hòa|điều hoà|với gậy|với vòng/i.test(corpus)) {
    domainCat = 'bai_the_duc';
  } else if (/bóng rổ|bóng đá|đá cầu|thể thao tự chọn|dẫn bóng|ném rổ|chuyền bóng|bắt bóng/i.test(corpus)) {
    domainCat = 'the_thao_tu_chon';
  }

  const openingPool = VNIES_6C_GAMES_BANK.filter(
    (g) => g.category === 'opening' && grade >= g.minGrade && grade <= g.maxGrade
  );
  const practicePool = VNIES_6C_GAMES_BANK.filter(
    (g) => g.category === domainCat && grade >= g.minGrade && grade <= g.maxGrade
  );
  const cooldownPool = VNIES_6C_GAMES_BANK.filter(
    (g) => g.category === 'cooldown' && grade >= g.minGrade && grade <= g.maxGrade
  );

  const openingGame = openingPool[seed % openingPool.length] || VNIES_6C_GAMES_BANK[0];
  const practiceGame =
    practicePool[seed % practicePool.length] ||
    VNIES_6C_GAMES_BANK.find((g) => g.category === 'tu_the_knvd')!;
  const cooldownGame = cooldownPool[(seed + grade) % cooldownPool.length] || VNIES_6C_GAMES_BANK[VNIES_6C_GAMES_BANK.length - 1];

  return { openingGame, practiceGame, cooldownGame };
}
